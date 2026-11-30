import 'dart:io';
import 'package:flutter/material.dart';
import 'package:servicio_tecnico_app/core/services/camera_service.dart';
import 'package:servicio_tecnico_app/core/services/local_cache_service.dart';
import 'package:provider/provider.dart';
import 'core/theme/app_theme.dart';
import 'core/router/app_router.dart';
import 'core/providers/auth_provider.dart';
import 'core/providers/theme_provider.dart';
import 'core/providers/realtime_provider.dart';
import 'core/services/firebase_service.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:servicio_tecnico_app/core/services/api_service.dart';

Future<void> main() async {
  HttpOverrides.global = MyHttpOverrides();
  WidgetsFlutterBinding.ensureInitialized();

  // Inicializar Hive para caché local
  await LocalCacheService.init();

  // Pre-iniciacion de uso de la camara
  await CameraService().initialize();

  // Inicializar Firebase para notificaciones push (también con la app cerrada)
  await FirebaseService.initialize();
  FirebaseMessaging.onBackgroundMessage(firebaseMessagingBackgroundHandler);

  // Si ya hay sesión guardada, registra el token FCM al arrancar.
  if (ApiService().getToken() != null) {
    await FirebaseService.setupToken();
  }

  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthProvider()),
        ChangeNotifierProvider(create: (_) => ThemeProvider()),
        // Mantiene la suscripción de tiempo real viva durante toda la sesión.
        ChangeNotifierProvider(create: (_) => RealtimeProvider()..bootstrap()),
      ],
      child: const MyApp(),
    ),
  );

  // Si la app se abrió tocando una notificación con la app cerrada, navegamos
  // ya con el router montado.
  WidgetsBinding.instance.addPostFrameCallback((_) {
    FirebaseService.markAppReady();
  });
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    final themeProvider = context.watch<ThemeProvider>();
    return MaterialApp.router(
      title: 'Servicio Técnico J&P',
      theme: AppTheme.lightTheme,
      darkTheme: AppTheme.darkTheme,
      themeMode: themeProvider.themeMode,
      routerConfig: appRouter,
      debugShowCheckedModeBanner: false,
    );
  }
}

class MyHttpOverrides extends HttpOverrides {
  @override
  HttpClient createHttpClient(SecurityContext? context) {
    return super.createHttpClient(context)
      ..badCertificateCallback =
          (X509Certificate cert, String host, int port) => true;
  }
}
