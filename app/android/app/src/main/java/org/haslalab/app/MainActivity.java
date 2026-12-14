package org.haslalab.app;

import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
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
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        final Bridge b = getBridge();
        if (b != null) {
            b.setWebViewClient(new Client(b));
            /* a large system font size still enlarges the text, but at most by 15 %: beyond that the screens were laid
               out for a phone and their rows ran past its edge */
            android.webkit.WebSettings ws = b.getWebView().getSettings();
            ws.setTextZoom(Math.min(ws.getTextZoom(), 115));
        }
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
