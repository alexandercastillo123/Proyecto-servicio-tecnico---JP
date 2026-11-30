/**
 * notification.service.js
 * Single Responsibility: Orchestrate in-app notifications and push notifications.
 * Delegates all DB access to notification.repository.js
 */
const notificationRepo = require('../repository/notification.repository');
const { sendPushNotification } = require('../config/firebase');
const { getIO } = require('../config/socketManager');

/**
 * Emits the new notification to the connected device (real-time while the app is open).
 * FCM covers the case where the app is in background or terminated.
 */
const emitRealtime = (userId, notificationId, title, message, type, data) => {
    try {
        getIO().to(`user_${userId}`).emit('notification_received', {
            id: notificationId,
            title,
            message,
            type,
            relatedId: data?.related_id ?? data?.relatedId ?? data?.appointmentId ?? data?.orderId ?? null,
            data,
            created_at: new Date().toISOString()
        });
    } catch (_) {
        // Socket.IO not initialized yet — FCM and the in-app list still work.
    }
};

/**
 * Creates an in-app notification and attempts to send a push notification.
 * Respects per-user push_enabled + notification type settings.
 */
const createNotification = async (userId, title, message, type, data = {}) => {
    try {
        // 1. Persist in-app notification
        const notificationId = await notificationRepo.insert(userId, title, message, type, data);

        // 2. Notify the open app immediately (no need to wait for FCM)
        emitRealtime(userId, notificationId, title, message, type, data);

        // 3. Check push settings
        const settings = await notificationRepo.getSettingsForPush(userId);

        if (settings && !settings.push_enabled) return true;

        let shouldSendPush = true;
        if (settings) {
            if (type === 'chat' && !settings.chat_notifications) shouldSendPush = false;
            if ((type === 'appointment' || type === 'offer') && !settings.appointment_reminders) shouldSendPush = false;
            if (type === 'order' && !settings.order_updates) shouldSendPush = false;
        }

        if (shouldSendPush) {
            // 4. Get FCM tokens and fan out push
            const tokens = await notificationRepo.getFCMTokens(userId);
            if (tokens.length > 0) {
                const results = await Promise.allSettled(
                    tokens.map(t => sendPushNotification(t.fcm_token, title, message, {
                        ...data, type, notificationId: notificationId.toString()
                    }))
                );
                const failed = results.filter(r => r.status === 'rejected' || r.value === false).length;
                if (failed > 0) {
                    console.warn(`[notification.service] ${failed} de ${tokens.length} pushes no se entregaron`);
                }
            }
        }

        return true;
    } catch (error) {
        console.error('[notification.service] Error creating notification:', error.message);
        return false;
    }
};

const notifyOrderStatus = async (userId, orderId, status, productName) => {
    const MSG_MAP = {
        confirmed: `Pedido Confirmado: Tu pedido de "${productName}" ha sido aceptado.`,
        shipped:   `Pedido en Camino: Tu pedido de "${productName}" ya está en camino.`,
        delivered: `Pedido Entregado: Tu pedido de "${productName}" ha sido entregado.`,
        cancelled: `Pedido Cancelado: Tu pedido de "${productName}" ha sido cancelado.`
    };
    const msg = MSG_MAP[status];
    if (msg) {
        return createNotification(userId, 'Actualización de Pedido', msg, 'order',
            { orderId: orderId.toString(), status });
    }
    return true;
};

module.exports = { createNotification, notifyOrderStatus };
