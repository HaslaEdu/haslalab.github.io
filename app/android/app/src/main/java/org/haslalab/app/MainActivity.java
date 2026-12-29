package org.haslalab.app;

import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.view.View;
import androidx.activity.EdgeToEdge;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * The app runs the site's own code from the app (assets/public, copied from the site by app/tools/bundle.mjs) at the
 * origin https://haslalab.org, so sign-in, storage and the API work as on the web.
 *  - a file in the app: served from the app (the screens, scripts, styles, icons work offline)
 *  - a data file (.json) in the app: fetched fresh from haslalab.org, the app's copy when there is no connection
 *  - anything else on haslalab.org (the archive's texts, figures, PDFs, simulators): from the network
 */
public class MainActivity extends BridgeActivity {

    private static final String HOST = "haslalab.org";
    private final Map<String, Boolean> bundled = new ConcurrentHashMap<>();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        /* the photo search's native camera (HlCameraPlugin, ScanCameraActivity) */
        registerPlugin(HlCameraPlugin.class);
        /* sign-in and downloads inside the app (HlWebPlugin, SignInActivity) */
        registerPlugin(HlWebPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        keepOutOfSystemBars();
        final Bridge b = getBridge();
        if (b != null) {
            b.setWebViewClient(new Client(b));
            /* a large system font size still enlarges the text, but at most by 15 %: beyond that the screens were laid
               out for a phone and their rows ran past its edge */
            android.webkit.WebSettings ws = b.getWebView().getSettings();
            ws.setTextZoom(Math.min(ws.getTextZoom(), 115));
            /* a file the server sends as an attachment, whatever its address looks like */
            b.getWebView().setDownloadListener((url, ua, disposition, mime, size) -> {
                com.getcapacitor.PluginHandle h = b.getPlugin("HlWeb");
                if (h != null && url.startsWith("https://")) ((HlWebPlugin) h.getInstance()).fetch(url);
            });
        }
    }

    /* The screens are laid out between the status bar and the navigation bar, whatever the phone (the WebView does not
       report those bars to the page on every Android version, so the page cannot keep its menu clear of them itself).
       The bars sit on the app's dark purple, with light icons; with the keyboard up, the screen ends above it.
       Capacitor's own handling is off (capacitor.config.json, SystemBars.insetsHandling "disable"). */
    private void keepOutOfSystemBars() {
        getWindow().getDecorView().setBackgroundColor(0xFF1F1835);
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView()).setAppearanceLightStatusBars(false);
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView()).setAppearanceLightNavigationBars(false);
        View content = findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(content, (v, insets) -> {
            Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(content);
    }

    private boolean inApp(String path) {
        if (path == null || path.isEmpty() || path.equals("/")) return true;
        if (path.startsWith("/_capacitor_")) return true;
        return bundled.computeIfAbsent(path, p -> {
            AssetManager am = getAssets();
            try (InputStream in = am.open("public" + p)) {
                return true;
            } catch (IOException e) {
                return false;
            }
        });
    }

    private class Client extends BridgeWebViewClient {

        Client(Bridge bridge) {
            super(bridge);
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri u = request.getUrl();
            if (!HOST.equalsIgnoreCase(u.getHost())) return super.shouldInterceptRequest(view, request);
            String path = u.getPath();
            if (!inApp(path)) return null; // the WebView fetches it from haslalab.org
            if ("GET".equals(request.getMethod()) && path != null && path.endsWith(".json")) {
                WebResourceResponse fresh = fetch(u);
                if (fresh != null) return fresh;
            }
            return super.shouldInterceptRequest(view, request);
        }

        private WebResourceResponse fetch(Uri u) {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(u.toString()).openConnection();
                c.setConnectTimeout(4000);
                c.setReadTimeout(8000);
                c.setRequestProperty("Accept", "application/json");
                int code = c.getResponseCode();
                if (code != 200) {
                    c.disconnect();
                    return null;
                }
                Map<String, String> headers = new HashMap<>();
                headers.put("Cache-Control", "no-cache");
                return new WebResourceResponse("application/json", "utf-8", 200, "OK", headers, c.getInputStream());
            } catch (IOException e) {
                return null;
            }
        }
    }
}
