package org.haslalab.app;

import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import java.net.URISyntaxException;

/**
 * Sign-in with Kakao, NAVER, GitHub or Discord in a screen of the app (HlWebPlugin.signIn): the provider's own page under
 * a bar with a close button and the site's address, so the member can see whose page asks for the password. The page is
 * separate from the app's own web view and has no access to it. It ends when the community server sends the browser to
 * org.haslalab.app://oauth/callback. A page's link to another app (KakaoTalk, the NAVER app) opens that app.
 */
public class SignInActivity extends AppCompatActivity {

    public static final String EXTRA_URL = "url", EXTRA_TITLE = "title", EXTRA_CLOSE = "close";

    private WebView web;
    private TextView host;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        EdgeToEdge.enable(this);
        float d = getResources().getDisplayMetrics().density;
        getWindow().getDecorView().setBackgroundColor(Color.WHITE);
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView()).setAppearanceLightStatusBars(true);
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView()).setAppearanceLightNavigationBars(true);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.WHITE);
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, in) -> {
            Insets bars = in.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            Insets ime = in.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
            return WindowInsetsCompat.CONSUMED;
        });

        LinearLayout bar = new LinearLayout(this);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        TextView close = new TextView(this);
        close.setText("✕");
        close.setTextColor(0xFF1F1835);
        close.setTextSize(20);
        close.setGravity(Gravity.CENTER);
        close.setContentDescription(getIntent().getStringExtra(EXTRA_CLOSE));
        close.setOnClickListener(v -> { setResult(RESULT_CANCELED); finish(); });
        bar.addView(close, new LinearLayout.LayoutParams((int) (56 * d), (int) (56 * d)));
        LinearLayout names = new LinearLayout(this);
        names.setOrientation(LinearLayout.VERTICAL);
        TextView title = new TextView(this);
        title.setText(getIntent().getStringExtra(EXTRA_TITLE));
        title.setTextColor(0xFF1F1835);
        title.setTextSize(16);
        title.setTypeface(title.getTypeface(), android.graphics.Typeface.BOLD);
        host = new TextView(this);
        host.setTextColor(0xFF657187);
        host.setTextSize(12);
        names.addView(title);
        names.addView(host);
        bar.addView(names, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1));
        root.addView(bar, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, (int) (56 * d)));

        ProgressBar load = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        root.addView(load, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, (int) (3 * d)));

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView v, int p) {
                load.setProgress(p);
                load.setVisibility(p >= 100 ? View.INVISIBLE : View.VISIBLE);
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return follow(r.getUrl()); }

            @Override
            public void onPageStarted(WebView v, String url, Bitmap icon) { host.setText(Uri.parse(url).getHost()); }
        });
        root.addView(web, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1));
        setContentView(root);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (web.canGoBack()) { web.goBack(); return; }
                setResult(RESULT_CANCELED);
                finish();
            }
        });
        if (state == null || web.restoreState(state) == null) web.loadUrl(getIntent().getStringExtra(EXTRA_URL));
    }

    /* true: the address is dealt with here, and the page does not load it */
    private boolean follow(Uri u) {
        String scheme = String.valueOf(u.getScheme()).toLowerCase(java.util.Locale.ROOT);
        if (scheme.equals("https") || scheme.equals("http")) return false;
        if (scheme.equals("org.haslalab.app")) {
            setResult(RESULT_OK, new Intent().putExtra(EXTRA_URL, u.toString()));
            finish();
            return true;
        }
        if (scheme.equals("about") || scheme.equals("data") || scheme.equals("blob")) return false;
        if (scheme.equals("javascript") || scheme.equals("file") || scheme.equals("content")) return true;
        Intent i;
        try {
            i = scheme.equals("intent") ? Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME) : new Intent(Intent.ACTION_VIEW, u);
        } catch (URISyntaxException e) {
            return true;
        }
        /* only what a browser may start: another app's public screens, never a named one or this app's own */
        i.addCategory(Intent.CATEGORY_BROWSABLE);
        i.setComponent(null);
        i.setSelector(null);
        i.setFlags(0);
        String fallback = i.getStringExtra("browser_fallback_url");
        try {
            startActivity(i);
        } catch (ActivityNotFoundException | SecurityException e) {
            if (fallback != null && fallback.startsWith("https://")) web.loadUrl(fallback);
        }
        return true;
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        ((ViewGroup) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
