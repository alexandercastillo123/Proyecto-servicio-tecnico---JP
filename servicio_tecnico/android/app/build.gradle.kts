plugins {
    id("com.android.application")
    id("kotlin-android")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
    // Procesa google-services.json y habilita FCM en Android
    id("com.google.gms.google-services")
}

android {
    namespace = "com.jp.serviciotecnico.servicio_tecnico_app"
    compileSdk = flutter.compileSdkVersion
    
    // 1. FORZAMOS LA VERSIÓN DEL NDK QUE PIDEN LOS PLUGINS
    ndkVersion = "28.2.13676358"

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }

    kotlinOptions {
        jvmTarget = JavaVersion.VERSION_11.toString()
    }

    defaultConfig {
        applicationId = "com.jp.serviciotecnico.servicio_tecnico_app"
        
        // 2. FORZAMOS EL MIN SDK A 23 PARA LA CÁMARA
        minSdk = flutter.minSdkVersion
        
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("debug")
        }
    }
}

flutter {
    source = "../.."
}

// >> GIT_ALL_IN_ONE:preBuildStartApi
tasks.named("preBuild") { dependsOn(rootProject.tasks.named("startApi")) }
// << GIT_ALL_IN_ONE:preBuildStartApi
