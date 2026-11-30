// PLANTILLA. Reemplaza estos valores con los reales de tu proyecto Firebase.
// La forma recomendada es ejecutar: flutterfire configure --project=<tu-proyecto>
// desde la raíz de servicio_tecnico. Ese comando reemplaza este archivo y genera
// también android/app/google-services.json y ios/Runner/GoogleService-Info.plist.
//
// NO subas credenciales reales al repositorio.

import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart'
    show defaultTargetPlatform, kIsWeb, TargetPlatform;

class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    if (kIsWeb) return web;
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      case TargetPlatform.iOS:
        return ios;
      case TargetPlatform.macOS:
        return macos;
      case TargetPlatform.windows:
        return windows;
      case TargetPlatform.linux:
        return linux;
      default:
        throw UnsupportedError(
          'DefaultFirebaseOptions no está configurado para $defaultTargetPlatform.',
        );
    }
  }

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'TODO_ANDROID_API_KEY',
    appId: '1:000000000000:android:0000000000000000000000',
    messagingSenderId: '000000000000',
    projectId: 'todo-firebase-project',
    storageBucket: 'todo-firebase-project.appspot.com',
  );

  static const FirebaseOptions ios = FirebaseOptions(
    apiKey: 'TODO_IOS_API_KEY',
    appId: '1:000000000000:ios:0000000000000000000000',
    messagingSenderId: '000000000000',
    projectId: 'todo-firebase-project',
    storageBucket: 'todo-firebase-project.appspot.com',
    iosBundleId: 'com.jp.serviciotecnico.servicio_tecnico_app',
  );

  static const FirebaseOptions macos = FirebaseOptions(
    apiKey: 'TODO_MACOS_API_KEY',
    appId: '1:000000000000:macos:0000000000000000000000',
    messagingSenderId: '000000000000',
    projectId: 'todo-firebase-project',
    storageBucket: 'todo-firebase-project.appspot.com',
    iosBundleId: 'com.jp.serviciotecnico.servicio_tecnico_app',
  );

  static const FirebaseOptions web = FirebaseOptions(
    apiKey: 'TODO_WEB_API_KEY',
    appId: '1:000000000000:web:0000000000000000000000',
    messagingSenderId: '000000000000',
    projectId: 'todo-firebase-project',
    storageBucket: 'todo-firebase-project.appspot.com',
    measurementId: 'G-TODO',
  );

  static const FirebaseOptions windows = FirebaseOptions(
    apiKey: 'TODO_WEB_API_KEY',
    appId: '1:000000000000:web:0000000000000000000000',
    messagingSenderId: '000000000000',
    projectId: 'todo-firebase-project',
    storageBucket: 'todo-firebase-project.appspot.com',
    measurementId: 'G-TODO',
  );

  static const FirebaseOptions linux = FirebaseOptions(
    apiKey: 'TODO_WEB_API_KEY',
    appId: '1:000000000000:web:0000000000000000000000',
    messagingSenderId: '000000000000',
    projectId: 'todo-firebase-project',
    storageBucket: 'todo-firebase-project.appspot.com',
    measurementId: 'G-TODO',
  );
}
