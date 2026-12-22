package com.jjaem.chimeradefense;

import android.app.Activity;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.*;
import java.io.*;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView game;
    private PlayStore store;

    private static boolean local(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getAuthority());
    }

    private static String mime(String path) {
        if (path.endsWith(".js")) return "text/javascript";
        if (path.endsWith(".json")) return "application/json";
        if (path.endsWith(".webmanifest")) return "application/manifest+json";
        if (path.endsWith(".woff2")) return "font/woff2";
        if (path.endsWith(".ogg")) return "audio/ogg";
        String type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(
            path.substring(path.lastIndexOf('.') + 1));
        return type == null ? "application/octet-stream" : type;
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        game = new WebView(this);
        setContentView(game);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        game.setWebChromeClient(new WebChromeClient());
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !local(request.getUrl());
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!local(uri)) return null; // Firebase HTTPS requests
                String path = uri.getPath();
                try {
                    if (path == null || !path.startsWith("/") || path.contains("..") || path.contains("\\"))
                        throw new FileNotFoundException();
                    String name = path.equals("/") ? "index.html" : path.substring(1);
                    return new WebResourceResponse(mime(name), null, getAssets().open("game/" + name));
                } catch (IOException ex) {
                    return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                        Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
                }
            }
        });
        if (androidx.webkit.WebViewFeature.isFeatureSupported(androidx.webkit.WebViewFeature.WEB_MESSAGE_LISTENER)) {
            store = new PlayStore(this);
            androidx.webkit.WebViewCompat.addWebMessageListener(game, "ChimeraPlay",
                Collections.singleton("https://" + HOST), (view, msg, origin, main, reply) -> {
                    if (main && local(origin)) store.command(msg.getData(), reply);
                });
        }
        game.loadUrl("https://" + HOST + "/index.html");
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override protected void onPause() { if (store != null) store.pause(); game.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); game.onResume(); if (store != null) store.resume(); }
    @Override protected void onDestroy() { if (store != null) store.close(); game.destroy(); super.onDestroy(); }
}
