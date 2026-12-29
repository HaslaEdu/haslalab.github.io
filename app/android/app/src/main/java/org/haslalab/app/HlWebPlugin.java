package org.haslalab.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.MimeTypeMap;
import android.webkit.WebSettings;
import androidx.activity.result.ActivityResult;
import androidx.browser.customtabs.CustomTabColorSchemeParams;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Collections;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * window.Capacitor.Plugins.HlWeb: sign-in and downloads without leaving the app (app-bridge.js).
 *  - signIn({url, title, close}) → {url} (the org.haslalab.app://oauth/callback address) or {cancelled:true}: the
 *    provider's sign-in page in a screen of the app (SignInActivity)
 *  - sheet({url}) → {} once closed: the page in a sheet that slides over the app (a Custom Tab). Google signs in only in
 *    a real browser, so its page is shown this way; Chrome is preferred, since it can draw the sheet
 *  - download({url}) and save({name, mime, data}): a file into the phone's Downloads/HaslaLab; "download" events carry
 *    {id, state: start | progress | done | failed, name, percent, uri, mime}
 *  - open({uri, mime}): the file in the phone's viewer
 * A link to a file that the page follows by itself, in any of its frames, is downloaded the same way (shouldOverrideLoad);
 * Capacitor would hand it to the phone's browser.
 */
@CapacitorPlugin(name = "HlWeb")
public class HlWebPlugin extends Plugin {

    static final String FOLDER = "HaslaLab";
    private static final Pattern FILE = Pattern.compile("\\.(pdf|zip|docx?|xlsx?|pptx?|hwpx?)$", Pattern.CASE_INSENSITIVE);
    private static final Pattern NAMED = Pattern.compile("filename=\"?([^\";]+)\"?", Pattern.CASE_INSENSITIVE);

    private final ExecutorService pool = Executors.newFixedThreadPool(3);
    private final AtomicInteger ids = new AtomicInteger();
    private final Set<String> running = Collections.newSetFromMap(new ConcurrentHashMap<>());

    static boolean isFile(Uri u) {
        String s = u.getScheme(), p = u.getPath();
        return ("https".equalsIgnoreCase(s) || "http".equalsIgnoreCase(s)) && p != null && FILE.matcher(p).find();
    }

    @Override
    public Boolean shouldOverrideLoad(Uri url) {
        if (url == null || !isFile(url)) return null;
        fetch(url.toString());
        return true;
    }

    /* ── sign-in ── */

    @PluginMethod
    public void signIn(PluginCall call) {
        String url = call.getString("url", "");
        if (url == null || !url.startsWith("https://")) { call.reject("bad_url"); return; }
        Intent i = new Intent(getContext(), SignInActivity.class);
        i.putExtra(SignInActivity.EXTRA_URL, url);
        i.putExtra(SignInActivity.EXTRA_TITLE, call.getString("title", "HaslaLab"));
        i.putExtra(SignInActivity.EXTRA_CLOSE, call.getString("close", "Close"));
        startActivityForResult(call, i, "signedIn");
    }

    @ActivityCallback
    private void signedIn(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent d = result.getData();
        String back = d == null ? null : d.getStringExtra(SignInActivity.EXTRA_URL);
        JSObject out = new JSObject();
        if (result.getResultCode() == Activity.RESULT_OK && back != null) out.put("url", back);
        else out.put("cancelled", true);
        call.resolve(out);
    }

    @PluginMethod
    public void sheet(PluginCall call) {
        String url = call.getString("url", "");
        if (url == null || !url.startsWith("https://")) { call.reject("bad_url"); return; }
        int h = getActivity().getWindow().getDecorView().getHeight();
        CustomTabsIntent.Builder b = new CustomTabsIntent.Builder()
            .setShowTitle(true)
            .setShareState(CustomTabsIntent.SHARE_STATE_OFF)
            .setDefaultColorSchemeParams(new CustomTabColorSchemeParams.Builder().setToolbarColor(Color.WHITE).build());
        if (h > 0) b.setInitialActivityHeightPx((int) (h * 0.88f), CustomTabsIntent.ACTIVITY_HEIGHT_ADJUSTABLE).setToolbarCornerRadiusDp(16);
        CustomTabsIntent tab = b.build();
        String chrome = CustomTabsClient.getPackageName(getContext(), Collections.singletonList("com.android.chrome"), true);
        if (chrome != null) tab.intent.setPackage(chrome);
        tab.intent.setData(Uri.parse(url));
        try {
            startActivityForResult(call, tab.intent, "sheetClosed");
        } catch (ActivityNotFoundException e) {
            call.reject("no_browser");
        }
    }

    @ActivityCallback
    private void sheetClosed(PluginCall call, ActivityResult result) {
        if (call != null) call.resolve();
    }

    /* ── files ── */

    @PluginMethod
    public void download(PluginCall call) {
        Uri u = Uri.parse(call.getString("url", ""));
        if (!"https".equalsIgnoreCase(u.getScheme()) && !"http".equalsIgnoreCase(u.getScheme())) { call.reject("bad_url"); return; }
        fetch(u.toString());
        call.resolve();
    }

    @PluginMethod
    public void save(PluginCall call) {
        String name = clean(call.getString("name", "HaslaLab")), mime = call.getString("mime", ""), data = call.getString("data", "");
        int id = ids.incrementAndGet();
        pool.execute(() -> {
            File tmp = null;
            try {
                tmp = File.createTempFile("save", null, getContext().getCacheDir());
                try (OutputStream o = new FileOutputStream(tmp)) { o.write(Base64.decode(data, Base64.DEFAULT)); }
                String m = mime == null || mime.isEmpty() ? mimeOf(name) : mime;
                Uri uri = keep(tmp, name, m);
                tell(id, "done", name, 100, uri, m, null);
                call.resolve();
            } catch (Exception e) {
                tell(id, "failed", name, 0, null, null, null);
                call.reject("save_failed");
            } finally {
                if (tmp != null) tmp.delete();
            }
        });
    }

    @PluginMethod
    public void open(PluginCall call) {
        Uri uri = Uri.parse(call.getString("uri", ""));
        if (!"content".equals(uri.getScheme())) { call.reject("bad_uri"); return; }
        Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, call.getString("mime", "application/pdf")).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try {
            getActivity().startActivity(i);
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("no_viewer", "no_viewer");
        }
    }

    private void tell(int id, String state, String name, int percent, Uri uri, String mime, String url) {
        JSObject o = new JSObject();
        o.put("id", id);
        o.put("state", state);
        o.put("name", name);
        o.put("percent", percent);
        if (uri != null) o.put("uri", uri.toString());
        if (mime != null) o.put("mime", mime);
        if (url != null) o.put("url", url);
        notifyListeners("download", o);
    }

    void fetch(String url) {
        if (!running.add(url)) return; // a second tap while the file is on its way
        int id = ids.incrementAndGet();
        String agent = "";
        try { agent = WebSettings.getDefaultUserAgent(getContext()); } catch (Exception e) { /* no web view provider */ }
        final String ua = agent;
        pool.execute(() -> {
            String name = clean(Uri.parse(url).getLastPathSegment());
            File tmp = null;
            HttpURLConnection c = null;
            tell(id, "start", name, -1, null, null, url);
            try {
                c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(15000);
                c.setReadTimeout(30000);
                if (!ua.isEmpty()) c.setRequestProperty("User-Agent", ua);
                if (c.getResponseCode() != 200) throw new IOException("status " + c.getResponseCode());
                String type = String.valueOf(c.getContentType()).split(";")[0].trim().toLowerCase(Locale.ROOT);
                if (type.startsWith("text/html")) throw new IOException("a page, not a file");
                Matcher m = NAMED.matcher(String.valueOf(c.getHeaderField("Content-Disposition")));
                if (m.find()) name = clean(m.group(1));
                long size = c.getContentLengthLong(), got = 0;
                tmp = File.createTempFile("get", null, getContext().getCacheDir());
                int last = -1;
                try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(tmp)) {
                    byte[] buf = new byte[65536];
                    for (int n; (n = in.read(buf)) > 0; ) {
                        out.write(buf, 0, n);
                        got += n;
                        int pc = size > 0 ? (int) (got * 100 / size) : -1;
                        if (pc >= last + 5) { last = pc; tell(id, "progress", name, pc, null, null, null); }
                    }
                }
                if (got == 0 || (size > 0 && got != size)) throw new IOException("cut off");
                String mime = mimeOf(name);
                Uri uri = keep(tmp, name, mime);
                tell(id, "done", name, 100, uri, mime, null);
            } catch (Exception e) {
                tell(id, "failed", name, 0, null, null, url);
            } finally {
                if (c != null) c.disconnect();
                if (tmp != null) tmp.delete();
                running.remove(url);
            }
        });
    }

    static String clean(String name) {
        String n = name == null ? "" : name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim();
        if (n.length() > 150) { int dot = n.lastIndexOf('.'); n = dot > 0 && n.length() - dot < 8 ? n.substring(0, 140) + n.substring(dot) : n.substring(0, 150); }
        return n.isEmpty() || n.startsWith(".") ? "HaslaLab" + n : n;
    }

    private static String mimeOf(String name) {
        int dot = name.lastIndexOf('.');
        String m = dot < 0 ? null : MimeTypeMap.getSingleton().getMimeTypeFromExtension(name.substring(dot + 1).toLowerCase(Locale.ROOT));
        return m == null ? "application/octet-stream" : m;
    }

    /* Downloads/HaslaLab. The same file downloaded again is the copy already there. Before Android 10 the shared folder
       needs a storage permission, so the file goes to the app's own folder instead */
    private Uri keep(File from, String name, String mime) throws IOException {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            File dir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (dir == null) throw new IOException("no storage");
            File to = new File(dir, name);
            try (OutputStream out = new FileOutputStream(to)) { copy(from, out); }
            return FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", to);
        }
        ContentResolver r = getContext().getContentResolver();
        Uri all = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
        String folder = Environment.DIRECTORY_DOWNLOADS + "/" + FOLDER;
        try (Cursor q = r.query(all, new String[] { MediaStore.Downloads._ID }, MediaStore.Downloads.DISPLAY_NAME + "=? AND " + MediaStore.Downloads.SIZE + "=? AND "
            + MediaStore.Downloads.RELATIVE_PATH + "=?", new String[] { name, String.valueOf(from.length()), folder + "/" }, null)) {
            if (q != null && q.moveToFirst()) {
                Uri had = Uri.withAppendedPath(all, String.valueOf(q.getLong(0)));
                try (InputStream in = r.openInputStream(had); InputStream mine = new FileInputStream(from)) {
                    if (in != null && same(in, mine)) return had;
                } catch (IOException e) { /* deleted outside the app: saved again below */ }
            }
        }
        ContentValues v = new ContentValues();
        v.put(MediaStore.Downloads.DISPLAY_NAME, name);
        v.put(MediaStore.Downloads.MIME_TYPE, mime);
        v.put(MediaStore.Downloads.RELATIVE_PATH, folder);
        v.put(MediaStore.Downloads.IS_PENDING, 1);
        Uri uri = r.insert(all, v);
        if (uri == null) throw new IOException("no storage");
        try (OutputStream out = r.openOutputStream(uri)) {
            if (out == null) throw new IOException("no storage");
            copy(from, out);
        } catch (IOException e) {
            r.delete(uri, null, null);
            throw e;
        }
        v.clear();
        v.put(MediaStore.Downloads.IS_PENDING, 0);
        r.update(uri, v, null, null);
        return uri;
    }

    private static void copy(File from, OutputStream out) throws IOException {
        try (InputStream in = new FileInputStream(from)) {
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n);
        }
    }

    private static boolean same(InputStream a, InputStream b) throws IOException {
        InputStream x = new java.io.BufferedInputStream(a, 65536), y = new java.io.BufferedInputStream(b, 65536);
        for (int i; (i = x.read()) >= 0; ) if (i != y.read()) return false;
        return y.read() < 0;
    }
}
