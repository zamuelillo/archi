package io.github.zamuelillo.archi;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

/* Vértice (módulos Requisitos y Arquitectura) en modo demostración: la web de app/ se sirve desde los recursos
   del APK en https://appassets.androidplatform.net/ (mismo origen para los módulos ES y el almacenamiento local). */
public class MainActivity extends Activity {
    private static final String ORIGEN = "https://appassets.androidplatform.net";
    private static final String INICIO = ORIGEN + "/assets/www/inicio.html";
    private static final int ELEGIR_FICHERO = 1;

    private WebView web;
    private WebViewAssetLoader recursos;
    private ValueCallback<Uri[]> alElegir;
    private String puente = "";

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        puente = leerPuente();
        web = new WebView(this);
        FrameLayout marco = new FrameLayout(this);
        marco.addView(web);
        setContentView(marco);
        ajustarBarras(marco);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);

        recursos = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addDocumentStartJavaScript(web, puente, Collections.singleton(ORIGEN));
        }
        web.addJavascriptInterface(new Puente(), "VerticeAndroid");

        web.setWebViewClient(new WebViewClientCompat() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return recursos.shouldInterceptRequest(r.getUrl());
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (ORIGEN.equals(u.getScheme() + "://" + u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* sin navegador */ }
                return true;
            }
            @Override
            public void onPageFinished(WebView v, String url) {
                if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) v.evaluateJavascript(puente, null);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (alElegir != null) alElegir.onReceiveValue(null);
                alElegir = cb;
                try { startActivityForResult(p.createIntent(), ELEGIR_FICHERO); }
                catch (Exception e) { alElegir = null; return false; }
                return true;
            }
        });

        if (estado != null) web.restoreState(estado); else web.loadUrl(INICIO);
    }

    @Override
    protected void onActivityResult(int peticion, int resultado, Intent datos) {
        if (peticion == ELEGIR_FICHERO && alElegir != null) {
            alElegir.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultado, datos));
            alElegir = null;
            return;
        }
        super.onActivityResult(peticion, resultado, datos);
    }

    @Override
    protected void onSaveInstanceState(Bundle estado) { super.onSaveInstanceState(estado); web.saveState(estado); }

    /* Android 15 dibuja la app bajo las barras del sistema: el marco deja el hueco de la barra de estado,
       la de navegación, el recorte de la cámara y el teclado. Desde Android 11 se hace igual en todas las versiones. */
    private void ajustarBarras(View marco) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setDecorFitsSystemWindows(false);
            getWindow().setStatusBarColor(Color.TRANSPARENT);
            getWindow().setNavigationBarColor(Color.TRANSPARENT);
            marco.setOnApplyWindowInsetsListener((v, i) -> {
                Insets b = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(b.left, b.top, b.right, b.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        pintarBarras(marco);
    }
    /* Fondo de las barras con el color de la app (claro u oscuro) e iconos que se vean sobre él. */
    private void pintarBarras(View marco) {
        boolean noche = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        marco.setBackgroundColor(noche ? 0xFF0E1514 : 0xFFEEF2F2);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            int claras = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            getWindow().getInsetsController().setSystemBarsAppearance(noche ? 0 : claras, claras);
        }
    }
    @Override
    public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); pintarBarras((View) web.getParent()); }

    @Override
    public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }

    private String leerPuente() {
        try (InputStream in = getResources().openRawResource(R.raw.puente)) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (Exception e) { return ""; }
    }

    /* Lo que la página puede pedir a Android: guardar una descarga en la carpeta Descargas. */
    private class Puente {
        @JavascriptInterface
        public void guardar(String base64, String nombre, String tipo) {
            try {
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                ContentValues v = new ContentValues();
                v.put(MediaStore.Downloads.DISPLAY_NAME, nombre.replaceAll("[\\\\/:*?\"<>|]", "_"));
                v.put(MediaStore.Downloads.MIME_TYPE, tipo.split(";")[0].trim());   // sin «;charset=…»
                v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (u == null) throw new IllegalStateException("no se pudo crear el fichero");
                try (OutputStream out = getContentResolver().openOutputStream(u)) { out.write(bytes); }
                avisar("Guardado en Descargas: " + nombre);
            } catch (Exception e) { avisar("No se pudo guardar " + nombre + ": " + e.getMessage()); }
        }
        @JavascriptInterface
        public void error(String mensaje) { avisar("No se pudo descargar: " + mensaje); }
    }

    private void avisar(String m) { runOnUiThread(() -> Toast.makeText(this, m, Toast.LENGTH_LONG).show()); }
}
