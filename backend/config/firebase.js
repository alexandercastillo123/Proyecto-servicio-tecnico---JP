const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

/**
 * Firebase Admin SDK (FCM) configuration.
 *
 * Credentials are resolved, in order, from:
 *   1. FIREBASE_SERVICE_ACCOUNT_JSON  (full JSON string, recommended for deploys)
 *   2. FIREBASE_SERVICE_ACCOUNT_PATH  (path to a service account JSON file)
 *   3. backend/serviceAccountKey.json (legacy default, git-ignored)
 *   4. FIREBASE_PROJECT_ID + Application Default Credentials
 *      (GOOGLE_APPLICATION_CREDENTIALS pointing to the JSON file)
 *
 * No credential is committed to the repository.
 */

let firebaseApp = null;
let initializationAttempted = false;

const loadServiceAccount = () => {
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
        return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    }

    const filePath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH
        || path.join(__dirname, '..', 'serviceAccountKey.json');

    if (fs.existsSync(filePath)) {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }

    return null;
};

const initialize = () => {
    if (initializationAttempted) return firebaseApp;
    initializationAttempted = true;

    try {
        // Reuse the default app if something else already initialized it.
        if (admin.apps.length) {
            firebaseApp = admin.apps[0];
            console.log('✅ Firebase Admin SDK reutilizado (app existente)');
            return firebaseApp;
        }

        const serviceAccount = loadServiceAccount();

        if (serviceAccount) {
            firebaseApp = admin.initializeApp({
                credential: admin.credential.cert(serviceAccount)
            });
            console.log('✅ Firebase Admin SDK inicializado correctamente');
            return firebaseApp;
        }

        if (process.env.FIREBASE_PROJECT_ID) {
            // Uses Application Default Credentials (GOOGLE_APPLICATION_CREDENTIALS).
            firebaseApp = admin.initializeApp({
                projectId: process.env.FIREBASE_PROJECT_ID
            });
            console.log('✅ Firebase Admin SDK inicializado con Application Default Credentials');
            return firebaseApp;
        }

        console.warn('⚠️ Credenciales de Firebase no encontradas. Las notificaciones push estarán desactivadas.');
        return null;
    } catch (error) {
        console.error('❌ Error al inicializar Firebase Admin SDK:', error.message);
        firebaseApp = null;
        return null;
    }
};

initialize();

const isReady = () => Boolean(firebaseApp);

/**
 * Send one FCM push notification.
 * Returns true when FCM accepted the message, false otherwise.
 */
const sendPushNotification = async (token, title, body, data = {}) => {
    if (!firebaseApp) {
        console.warn('⚠️ No se pudo enviar push: Firebase no está inicializado.');
        return false;
    }

    if (!token) return false;

    try {
        // FCM requires every value in `data` to be a string.
        const stringData = Object.fromEntries(
            Object.entries(data).map(([key, value]) => [key, String(value)])
        );

        const message = {
            token,
            notification: { title, body },
            data: stringData,
            android: {
                notification: {
                    channelId: 'high_importance_channel',
                    clickAction: 'FLUTTER_NOTIFICATION_CLICK'
                }
            },
            apns: {
                payload: {
                    aps: { sound: 'default', badge: 1 }
                }
            }
        };

        const response = await admin.messaging().send(message);
        console.log('✅ Push enviado:', response);
        return true;
    } catch (error) {
        const code = error?.code || '';
        if (/registration-token-not-registered|invalid-registration-token|invalid-argument/.test(code)) {
            // The device token is stale; it should be removed from user_device_tokens.
            console.warn(`⚠️ Token FCM inválido o expirado (${code}): ${token}`);
        } else {
            console.error('❌ Error enviando push notification:', error.message || error);
        }
        return false;
    }
};

module.exports = {
    admin,
    sendPushNotification,
    isReady
};
