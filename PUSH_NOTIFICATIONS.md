# Notificaciones Push (Firebase Cloud Messaging)

Objetivo: que citas, chat y pedidos lleguen **en tiempo real incluso con la app cerrada**.
Socket.io cubre la app abierta; FCM cubre segundo plano y *terminated*.

> No se ejecutó ningún comando (`npm`, `flutter`, emulador) al hacer estos cambios.

## Cómo funciona

1. La app obtiene un token FCM y lo envía a `POST /api/notifications/token` con el JWT del usuario.
   El backend lo guarda en `user_device_tokens` (UPSERT por token).
2. Cuando ocurre un evento (nueva cita, cambio de estado, mensaje, oferta, pedido), el backend llama a
   `notificationService.createNotification(...)`:
   - guarda la notificación en `notifications`;
   - emite `notification_received` por Socket.io si la app está abierta;
   - respeta `notification_settings` (`push_enabled`, `chat_notifications`, `appointment_reminders`, `order_updates`);
   - envía el push FCM a **todos** los tokens del usuario.
3. FCM muestra la notificación en la bandeja del sistema aunque la app esté cerrada.
4. Al tocarla, la app navega:
   - `chat` → `/chat`
   - `appointment` / `offer` con `appointmentId` → `/appointment-details/:id`
   - resto → `/notifications`
   Además marca la notificación como leída si hay sesión activa.

## Configuración Firebase (necesaria una sola vez)

### 1. Proyecto Firebase
- Crea un proyecto en https://console.firebase.google.com.
- Añade una app Android con package: `com.jp.serviciotecnico.servicio_tecnico_app`.
- Añade una app iOS con bundle id: `com.jp.serviciotecnico.servicio_tecnico_app` (si aplica).

### 2. App Flutter
```bash
cd servicio_tecnico
flutterfire configure --project=<id-del-proyecto>
```
Esto genera/actualiza:
- `lib/firebase_options.dart` (reemplaza la plantilla con valores reales),
- `android/app/google-services.json`,
- `ios/Runner/GoogleService-Info.plist` (y hay que añadirlo al target Runner en Xcode).

Si no usas FlutterFire CLI, copia manualmente `google-services.json` a `android/app/` y rellena
`lib/firebase_options.dart` con los valores del archivo. Los archivos de credenciales están en `.gitignore`.

### 3. Backend
Obtén la cuenta de servicio: *Firebase Console → Project settings → Service accounts → Generate new private key*.

Elige **una** de estas opciones en `backend/.env`:

```env
# A) JSON en una sola línea (recomendado para deploy)
FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}

# B) Ruta al archivo descargado
FIREBASE_SERVICE_ACCOUNT_PATH=C:/ruta/serviceAccountKey.json

# C) Application Default Credentials
GOOGLE_APPLICATION_CREDENTIALS=C:/ruta/serviceAccountKey.json
FIREBASE_PROJECT_ID=tu-proyecto
```

Si no hay credenciales, el backend sigue funcionando y solo desactiva el envío de pushes
(verás `⚠️ Credenciales de Firebase no encontradas`).

### 4. Dependencias
En `pubspec.yaml` se añadió `flutter_local_notifications`. Cuando decidas ejecutar:
```bash
cd servicio_tecnico && flutter pub get
cd ../backend && npm install
```

## Cambios aplicados en código

**Backend**
- `config/firebase.js`: inicialización flexible (JSON/path/ADC), payload FCM con canales Android/iOS,
  conversión de `data` a strings (obligatorio en FCM) y manejo de tokens expirados.
- `services/notification.service.js`: emite también `notification_received` por Socket.io y usa
  `Promise.allSettled` para que un token fallido no detenga los demás.
- `routes/notifications.routes.js`: añadido `DELETE /api/notifications/token/:token`
  (antes el logout de Flutter daba 404 al querer borrar el token).
- `.env.example`: nuevas variables de Firebase.

**Flutter**
- `lib/firebase_options.dart`: plantilla (rellenar con `flutterfire configure`).
- `core/services/firebase_service.dart`: init con opciones, permisos Android 13+/iOS, canal de alta
  prioridad, banner en foreground, background handler, `getInitialMessage`, `onMessageOpenedApp`,
  registro/renovación/borrado de token y navegación por tipo de notificación.
- `main.dart`: registra el handler de background, sincroniza el token al arrancar con sesión guardada
  y marca el router listo para navegaciones *cold start*.
- `core/providers/auth_provider.dart`: `await` en el registro del token.
- Android: plugin `google-services`, meta-data del canal y `POST_NOTIFICATIONS` (ya estaba).

## Prueba manual (cuando vuelvas a ejecutar)

1. Inicia backend con las credenciales de Firebase configuradas; busca `✅ Firebase Admin SDK inicializado`.
2. Inicia la app, haz login y confirma en el log `🔑 FCM token registrado en backend: true`.
3. Verifica en MySQL:
   ```sql
   SELECT user_id, platform, fcm_token FROM user_device_tokens;
   ```
4. Cierra la app (deslizar para matarla) y desde otro usuario crea una cita/envía un mensaje.
5. Debe aparecer la notificación del sistema. Al tocarla se abre la pantalla correspondiente.

## Troubleshooting

- **No llega nada con la app cerrada**: revisa que el token esté en `user_device_tokens`, que
  `push_enabled = 1` en `notification_settings` y que las credenciales del backend sean las correctas.
- **`FirebaseOptions` con valores TODO**: ejecuta `flutterfire configure`.
- **`google-services.json not found` / plugin error**: el archivo debe estar en `android/app/` y el
  plugin `com.google.gms.google-services` aplicado en `android/app/build.gradle.kts`.
- **En Android 13+ no aparece**: aceptar el permiso `POST_NOTIFICATIONS` (se pide al iniciar).
- **Llega en foreground pero no en background**: revisa el background handler y que el payload incluya
  `notification` (el backend lo envía); los mensajes data-only usan notificación local.
