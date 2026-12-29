package org.haslalab.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.provider.MediaStore;
import android.webkit.WebView;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import androidx.test.uiautomator.UiDevice;
import java.io.File;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.TimeUnit;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

/** Papers download and sign-in opens without leaving the app. Runs on an emulator: Actions → Android app → Run workflow
 *  with "device_test". Uses the live site and the providers' real pages; it signs nobody in. */
@RunWith(AndroidJUnit4.class)
public class InAppTest {

    private static final String PDF = "https://haslalab-pdf.haslalab.workers.dev/pdf/", APP = "org.haslalab.app";
    private final Instrumentation in = InstrumentationRegistry.getInstrumentation();
    private final Context ctx = in.getTargetContext();
    private final UiDevice phone = UiDevice.getInstance(in);
    private MainActivity main;

    @Before
    public void open() throws Exception {
        phone.executeShellCommand("pm grant " + APP + " android.permission.POST_NOTIFICATIONS");
        Intent i = new Intent(ctx, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        main = (MainActivity) in.startActivitySync(i);
        until("window.HL_APP&&document.querySelector('.app-start .as-btn')?1:0", 90);
        Thread.sleep(2500);
    }

    private String js(String code) throws Exception {
        BlockingQueue<String> q = new ArrayBlockingQueue<>(1);
        WebView w = main.getBridge().getWebView();
        in.runOnMainSync(() -> w.evaluateJavascript(code, v -> q.offer(String.valueOf(v))));
        String v = q.poll(20, TimeUnit.SECONDS);
        return v == null ? "timeout" : v;
    }

    private void until(String code, int seconds) throws Exception {
        String v = "";
        for (int i = 0; i < seconds * 2; i++) { v = js(code); if (v.equals("1") || v.equals("true")) return; Thread.sleep(500); }
        shot("stuck");
        throw new AssertionError(code + " → " + v + " · page: " + js("JSON.stringify({at:location.hash,got:window.gotOauth,err:window.oauthErr,kept:!!localStorage.getItem('hlAppOauth')})"));
    }

    private void shot(String name) {
        File d = new File(ctx.getFilesDir(), "shots");
        d.mkdirs();
        phone.takeScreenshot(new File(d, name + ".png"));
    }

    private void saved(String name) {
        try (Cursor c = ctx.getContentResolver().query(MediaStore.Downloads.EXTERNAL_CONTENT_URI, new String[] { "_size", "relative_path" }, "_display_name=?", new String[] { name }, null)) {
            assertTrue(name + " is in Downloads", c != null && c.moveToFirst());
            assertTrue("size", c.getLong(0) > 0);
            assertEquals("Download/HaslaLab/", c.getString(1));
            assertEquals("one copy", 1, c.getCount());
        }
    }

    private void downloaded(String name) throws Exception {
        until("document.querySelector('#hlDl [data-d=open]')&&document.querySelector('#hlDl small').textContent==='" + name + "'?1:0", 60);
        assertEquals("still in the app", APP, phone.getCurrentPackageName());
        saved(name);
    }

    @Test
    public void papersDownloadInTheApp() throws Exception {
        /* a paper's link on a page, as the archive draws it */
        js("(function(){var a=document.createElement('a');a.href='" + PDF + "IPhO_1984_T1_EN.pdf';a.target='_blank';a.rel='noopener';document.body.append(a);a.click();})()");
        downloaded("IPhO_1984_T1_EN.pdf");
        shot("download");
        /* the same one again is not a second copy */
        js("document.querySelector('#hlDl').remove();Capacitor.Plugins.HlWeb.download({url:'" + PDF + "IPhO_1984_T1_EN.pdf'});1");
        downloaded("IPhO_1984_T1_EN.pdf");
        /* a link inside one of the site's frames (practice, the workshop) */
        js("(function(){var f=document.createElement('iframe');f.id='tf';f.src='terms.html';document.body.append(f);f.onload=function(){window.tfOk=1;};})()");
        until("window.tfOk?1:0", 40);
        js("(function(){var d=document.getElementById('tf').contentDocument,a=d.createElement('a');a.href='" + PDF + "IPhO_1971_T1_EN.pdf';a.target='_blank';d.body.append(a);a.click();})()");
        downloaded("IPhO_1971_T1_EN.pdf");
        /* the page moving to a file by itself: the native side catches it */
        js("location.href='" + PDF + "IPhO_1970_T1_EN.pdf'");
        downloaded("IPhO_1970_T1_EN.pdf");
        /* a file the page made */
        js("(function(){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['hello'],{type:'text/plain'}));a.download='made-here.txt';a.click();URL.revokeObjectURL(a.href);})()");
        downloaded("made-here.txt");
        /* a file that is not there says so */
        js("Capacitor.Plugins.HlWeb.download({url:'" + PDF + "No_Such_Paper.pdf'});1");
        until("document.querySelector('#hlDl [data-d=web]')?1:0", 40);
        shot("download-failed");
    }

    @Test
    public void signInStaysInTheApp() throws Exception {
        js("window.addEventListener('haslaedu:oauth-desktop',function(e){window.gotOauth=e.detail;e.stopImmediatePropagation();},true);1");
        for (String p : new String[] { "kakao", "naver", "github", "discord" }) {
            Instrumentation.ActivityMonitor mon = in.addMonitor(SignInActivity.class.getName(), null, false);
            js("window.gotOauth=null;HL_APP.oauth('" + p + "').catch(function(e){window.oauthErr=String(e&&e.code||e);});1");
            Activity a = in.waitForMonitorWithTimeout(mon, 30000);
            in.removeMonitor(mon);
            assertTrue(p + " opened a screen of the app, error " + js("window.oauthErr"), a != null);
            Thread.sleep(9000);
            assertEquals(APP, phone.getCurrentPackageName());
            shot("signin-" + p);
            WebView w = find(a.getWindow().getDecorView());
            String[] at = new String[1];
            in.runOnMainSync(() -> at[0] = w.getUrl());
            assertTrue(p + " shows its own page: " + at[0], at[0] != null && at[0].contains(p));
            /* the way back, with a code the server never gave: only the page's side is checked */
            String state = js("JSON.parse(localStorage.getItem('hlAppOauth')).s").replace("\"", "");
            in.runOnMainSync(() -> w.evaluateJavascript("location.href='org.haslalab.app://oauth/callback?state=" + state + "&code=test-code'", null));
            android.util.Log.i("InAppTest", p + " sent back, state " + state);
            until("'" + p + "'&&window.gotOauth&&window.gotOauth.code==='test-code'&&!window.gotOauth.error?1:0", 20);
            android.util.Log.i("InAppTest", p + " came back");
        }
        js("HL_APP.oauth('google');1");
        Thread.sleep(12000);
        shot("signin-google");
    }

    private static WebView find(android.view.View v) {
        if (v instanceof WebView) return (WebView) v;
        if (v instanceof android.view.ViewGroup) for (int i = 0; i < ((android.view.ViewGroup) v).getChildCount(); i++) {
            WebView w = find(((android.view.ViewGroup) v).getChildAt(i));
            if (w != null) return w;
        }
        return null;
    }
}
