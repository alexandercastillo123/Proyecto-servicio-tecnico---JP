import 'dart:convert';
import 'dart:io';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:permission_handler/permission_handler.dart';

import 'package:servicio_tecnico_app/firebase_options.dart';

import '../router/app_router.dart';
import 'notification_service.dart';

/// Manejador de mensajes con la app en segundo plano o cerrada.
/// Debe ser una función top-level (no método de clase) y tener @pragma.
@pragma('vm:entry-point')
Future<void> firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  await FirebaseService.initializeForBackground();
  debugPrint('📩 Push en background/terminated: ${message.messageId}');
  // Los mensajes con bloque `notification` los muestra el sistema automáticamente.
  // Solo necesitamos crear una notificación local para mensajes data-only.
  if (message.notification == null && message.data.isNotEmpty) {
    await FirebaseService.showDataNotification(message.data);
  }
}

class FirebaseService {
  static final FirebaseMessaging _messaging = FirebaseMessaging.instance;
  static final NotificationService _notificationService = NotificationService();
  static final FlutterLocalNotificationsPlugin _localNotifications =
      FlutterLocalNotificationsPlugin();

  static bool _initialized = false;
  static bool _refreshListenerAttached = false;
  static bool _appReady = false;
  static RemoteMessage? _pendingMessage;
  static Map<String, dynamic>? _pendingNavigationData;

  static const String channelId = 'high_importance_channel';

  static Future<void> initialize() async {
    try {
      if (Firebase.apps.isEmpty) {
        await Firebase.initializeApp(
          options: DefaultFirebaseOptions.currentPlatform,
        );
      }
      _initialized = true;

      await _requestNotificationPermission();
      await _setupLocalNotifications();

      // Muestra el banner también con la app en primer plano.
      await _messaging.setForegroundNotificationPresentationOptions(
        alert: true,
        badge: true,
        sound: true,
      );

      FirebaseMessaging.onMessage.listen(_onForegroundMessage);

      FirebaseMessaging.onMessageOpenedApp.listen((message) {
        if (_appReady) {
          _navigateFromData(message.data);
        } else {
          _pendingMessage = message;
        }
      });

      // Usuario tocó la notificación cuando la app estaba cerrada (cold start).
      final initialMessage = await _messaging.getInitialMessage();
      if (initialMessage != null) _pendingMessage = initialMessage;

      if (kDebugMode) debugPrint('✅ Firebase Messaging inicializado');
    } catch (e) {
      _initialized = false;
      debugPrint('❌ Error inicializando Firebase: $e');
    }
  }

  /// Inicialización mínima dentro del isolate de background (sin listeners de UI).
  static Future<void> initializeForBackground() async {
    if (Firebase.apps.isEmpty) {
      await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);
    }
    await _setupLocalNotifications();
  }

  /// Llamar justo después de runApp(): permite navegar si llegó un push en cold start.
  static void markAppReady() {
    _appReady = true;
    final message = _pendingMessage;
    if (message != null) {
      _pendingMessage = null;
      _navigateFromData(message.data);
    }

    final data = _pendingNavigationData;
    if (data != null) {
      _pendingNavigationData = null;
      _navigateFromData(data);
    }
  }

  static Future<void> _requestNotificationPermission() async {
    if (Platform.isAndroid) {
      final status = await Permission.notification.status;
      if (status.isDenied) {
        await Permission.notification.request();
      }
    }

    final settings = await _messaging.requestPermission(
      alert: true,
      badge: true,
      sound: true,
      provisional: false,
    );

    if (kDebugMode) {
      debugPrint('🔔 Permiso de notificaciones: ${settings.authorizationStatus}');
    }
  }

  static Future<void> _setupLocalNotifications() async {
    const androidSettings =
        AndroidInitializationSettings('@mipmap/ic_launcher');
    const iosSettings = DarwinInitializationSettings(
      requestAlertPermission: true,
      requestBadgePermission: true,
      requestSoundPermission: true,
    );

    await _localNotifications.initialize(
      const InitializationSettings(android: androidSettings, iOS: iosSettings),
      onDidReceiveNotificationResponse: (response) {
        if (response.payload == null) return;
        try {
          final decoded = jsonDecode(response.payload!);
          if (decoded is Map<String, dynamic>) {
            final data = decoded.map((k, v) => MapEntry(k, v.toString()));
            if (_appReady) {
              _navigateFromData(data);
            } else {
              _pendingNavigationData = data;
            }
          }
        } catch (_) {}
      },
    );

    const channel = AndroidNotificationChannel(
      channelId,
      'Notificaciones J&P',
      description: 'Citas, chat y actualizaciones de pedidos',
      importance: Importance.high,
    );

    await _localNotifications
        .resolvePlatformSpecificImplementation<
            AndroidFlutterLocalNotificationsPlugin>()
        ?.createNotificationChannel(channel);
  }

  static Future<void> _onForegroundMessage(RemoteMessage message) async {
    if (kDebugMode) {
      debugPrint('📩 Push en foreground: ${message.notification?.title}');
    }

    // En iOS basta con setForegroundNotificationPresentationOptions.
    // En Android FCM no muestra el banner con la app abierta: lo hacemos nosotros.
    if (Platform.isAndroid) {
      final data = Map<String, dynamic>.from(message.data);
      if (message.notification?.title != null) {
        data['title'] = message.notification!.title;
      }
      if (message.notification?.body != null) {
        data['body'] = message.notification!.body;
      }
      await showDataNotification(data);
    } else if (message.notification == null && message.data.isNotEmpty) {
      await showDataNotification(message.data);
    }
  }

  /// Muestra un aviso local para mensajes que no traen bloque `notification`.
  static Future<void> showDataNotification(Map<String, dynamic> data) async {
    final title = data['title']?.toString() ?? 'Servicio Técnico J&P';
    final body = data['body']?.toString() ?? 'Tienes una novedad en tu cuenta.';

    const androidDetails = AndroidNotificationDetails(
      channelId,
      'Notificaciones J&P',
      channelDescription: 'Citas, chat y actualizaciones de pedidos',
      importance: Importance.high,
      priority: Priority.high,
    );
    const iosDetails = DarwinNotificationDetails();
    const details = NotificationDetails(
      android: androidDetails,
      iOS: iosDetails,
    );

    await _localNotifications.show(
      DateTime.now().millisecondsSinceEpoch.remainder(100000),
      title,
      body,
      details,
      payload: jsonEncode(data),
    );
  }

  static void _navigateFromData(Map<String, dynamic> data) {
    final type = data['type']?.toString();

    // Marca la notificación como leída en el historial (si hay sesión activa).
    final notificationId = int.tryParse(data['notificationId']?.toString() ?? '');
    if (notificationId != null) {
      _notificationService.markAsRead(notificationId).catchError((_) {});
    }

    String target = '/notifications';
    if (type == 'chat') {
      target = '/chat';
    } else if (type == 'appointment' || type == 'offer') {
      final appointmentId = data['appointmentId']?.toString();
      if (appointmentId != null) {
        target = '/appointment-details/$appointmentId';
      }
    }

    appRouter.go(target);
  }

  /// Registra el token FCM en el backend. Llamar después del login y al iniciar
  /// la app si ya hay sesión guardada. El registro es idempotente (UPSERT).
  static Future<void> setupToken() async {
    if (!_initialized) return;

    try {
      final token = await _messaging.getToken();
      if (token == null) {
        if (kDebugMode) debugPrint('⚠️ No se obtuvo token FCM');
        return;
      }

      final platform = Platform.isAndroid ? 'android' : 'ios';
      final response =
          await _notificationService.registerToken(token, platform);

      if (kDebugMode) {
        debugPrint('🔑 FCM token registrado en backend: ${response.success}');
      }

      if (!_refreshListenerAttached) {
        _refreshListenerAttached = true;
        _messaging.onTokenRefresh.listen((newToken) {
          _notificationService.registerToken(newToken, platform).catchError((_) {});
        });
      }
    } catch (e) {
      if (kDebugMode) debugPrint('❌ Error registrando token FCM: $e');
    }
  }

  /// Quita el token del backend al cerrar sesión.
  static Future<void> deleteToken() async {
    try {
      final token = await _messaging.getToken();
      if (token != null) {
        await _notificationService.removeToken(token);
      }
      await _messaging.deleteToken();
    } catch (e) {
      if (kDebugMode) debugPrint('❌ Error eliminando token FCM: $e');
    }
  }
}
