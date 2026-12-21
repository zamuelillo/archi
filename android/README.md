# Vértice Arquitectura para Android (APK de prueba)

Envuelve la web de `../app` (pantalla inicial, Requisitos y Arquitectura) en un `WebView`. Funciona en **modo demostración**: los datos se guardan en el propio móvil (almacenamiento del `WebView`), no en una carpeta compartida. Sirve para que un arquitecto pruebe la herramienta solo; la presencia («También aquí») y el trabajo a varias manos solo se ven con varias pestañas en el mismo navegador o en el escritorio.

- La web se sirve desde los recursos del APK en `https://appassets.androidplatform.net/assets/www/` (`WebViewAssetLoader`), así los módulos ES y el almacenamiento local funcionan como en un navegador.
- Las descargas de la web (SVG, PNG, Markdown, Excel, CSV, `.vertice`) se guardan en la carpeta **Descargas** del móvil. Lo hace `res/raw/puente.js`, inyectado en cada página, con `MainActivity.Puente`.
- Los enlaces a otros sitios se abren en el navegador del móvil. Abrir ficheros (CSV, `.vertice`) usa el selector de Android.
- La app respeta las barras del sistema (estado, navegación, recorte de la cámara y teclado) desde Android 11: `MainActivity.ajustarBarras` deja su hueco, con el color de fondo de la app en claro u oscuro.
- Android 10 o posterior.

## Compilar

Requisitos: JDK 17 o posterior y el SDK de Android con `platforms;android-35` y `build-tools;35.0.0`.

```
cd android
echo "sdk.dir=/ruta/al/android-sdk" > local.properties
./gradlew assembleDebug
```

El APK queda en `app/build/outputs/apk/debug/app-debug.apk` (firmado con la clave de depuración de la máquina que compila: para instalar uno compilado en otra máquina hay que desinstalar antes el anterior). La copia de `../app` a los recursos la hace la tarea `copiarWeb` en cada compilación.

## Instalar

Pasa el APK al móvil, ábrelo y permite «instalar aplicaciones de origen desconocido» para la aplicación con la que lo abras.
