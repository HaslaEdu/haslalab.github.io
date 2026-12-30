package org.haslalab.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.PickVisualMediaRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.camera.core.Camera;
import androidx.camera.core.CameraSelector;
import androidx.camera.core.FocusMeteringAction;
import androidx.camera.core.ImageCapture;
import androidx.camera.core.ImageCaptureException;
import androidx.camera.core.MeteringPoint;
import androidx.camera.core.Preview;
import androidx.camera.core.resolutionselector.AspectRatioStrategy;
import androidx.camera.core.resolutionselector.ResolutionSelector;
import androidx.camera.core.resolutionselector.ResolutionStrategy;
import androidx.camera.lifecycle.ProcessCameraProvider;
import androidx.camera.view.PreviewView;
import androidx.core.content.ContextCompat;
import com.google.common.util.concurrent.ListenableFuture;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.concurrent.TimeUnit;

/**
 * The photo search's camera (scan.js, through HlCameraPlugin): the phone's own camera pipeline (CameraX, the main back
 * lens, still capture at the highest resolution with the quality-first mode), so the picture is as sharp as the phone's
 * camera app, not a frame of a web video stream. The whole picture is on screen, with no frame to aim: the page is
 * photographed whole and scan.js cuts its problems out. Tap to focus, a light for dim rooms, the album, the shutter.
 * Returns the JPEG's path.
 */
public class ScanCameraActivity extends AppCompatActivity {

    public static final String EXTRA_PATH = "path";
    public static final String EXTRA_HINT = "hint";
    public static final String EXTRA_LABELS = "labels";

    private PreviewView preview;
    private ImageCapture capture;
    private Camera camera;
    private boolean torch = false, busy = false;
    private TextView torchBtn;
    private ActivityResultLauncher<PickVisualMediaRequest> pick;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().getDecorView().setBackgroundColor(Color.BLACK);
        String[] labels = getIntent().getStringArrayExtra(EXTRA_LABELS);
        if (labels == null || labels.length < 4) labels = new String[] {"Close", "Album", "Light", "Take photo"};
        String hint = getIntent().getStringExtra(EXTRA_HINT);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        preview = new PreviewView(this);
        preview.setScaleType(PreviewView.ScaleType.FIT_CENTER);
        preview.setImplementationMode(PreviewView.ImplementationMode.COMPATIBLE);
        root.addView(preview, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        /* the hint above the bar */
        if (hint != null && !hint.isEmpty()) {
            TextView pill = text(hint, 15);
            pill.setBackground(round(0xB8000000, dp(8)));
            pill.setPadding(dp(14), dp(8), dp(14), dp(8));
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER_HORIZONTAL | Gravity.BOTTOM);
            lp.leftMargin = lp.rightMargin = dp(16);
            lp.bottomMargin = dp(76 + 12 + 28 + 14);   /* the bar's height and a little air */
            root.addView(pill, lp);
        }

        /* ✕ */
        TextView close = text("✕", 26);
        close.setContentDescription(labels[0]);
        close.setPadding(dp(18), dp(14), dp(18), dp(14));
        close.setOnClickListener(v -> { setResult(Activity.RESULT_CANCELED); finish(); });
        root.addView(close, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP | Gravity.START));

        /* the bar: album, shutter, light */
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setPadding(dp(24), dp(12), dp(24), dp(28));
        bar.setBackgroundColor(0x99000000);
        TextView album = chip(labels[1]);
        album.setOnClickListener(v -> pick.launch(new PickVisualMediaRequest.Builder()
            .setMediaType(ActivityResultContracts.PickVisualMedia.ImageOnly.INSTANCE).build()));
        View shutter = new View(this);
        GradientDrawable ring = new GradientDrawable();
        ring.setShape(GradientDrawable.OVAL);
        ring.setColor(Color.WHITE);
        ring.setStroke(dp(5), 0xFF8A8A8E);
        shutter.setBackground(ring);
        shutter.setContentDescription(labels[3]);
        shutter.setOnClickListener(v -> shoot());
        torchBtn = chip(labels[2]);
        torchBtn.setOnClickListener(v -> {
            torch = !torch;
            if (camera != null && camera.getCameraInfo().hasFlashUnit()) camera.getCameraControl().enableTorch(torch);
            torchBtn.setBackground(round(torch ? 0xFFFFD43B : 0x33FFFFFF, dp(12)));
            torchBtn.setTextColor(torch ? Color.BLACK : Color.WHITE);
        });
        LinearLayout.LayoutParams side = new LinearLayout.LayoutParams(0, dp(52), 1f);
        LinearLayout.LayoutParams mid = new LinearLayout.LayoutParams(dp(76), dp(76));
        mid.leftMargin = dp(18); mid.rightMargin = dp(18);
        bar.addView(album, side);
        bar.addView(shutter, mid);
        bar.addView(torchBtn, side);
        root.addView(bar, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM));
        setContentView(root);
        /* clear of the status bar and the navigation bar (Android 15 draws apps edge to edge) */
        androidx.core.view.ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
            androidx.core.graphics.Insets b = insets.getInsets(androidx.core.view.WindowInsetsCompat.Type.systemBars()
                | androidx.core.view.WindowInsetsCompat.Type.displayCutout());
            v.setPadding(b.left, b.top, b.right, b.bottom);
            return androidx.core.view.WindowInsetsCompat.CONSUMED;
        });

        /* tap to focus (and to expose for) that spot */
        preview.setOnTouchListener((v, e) -> {
            if (e.getAction() != MotionEvent.ACTION_UP || camera == null) return true;
            MeteringPoint p = preview.getMeteringPointFactory().createPoint(e.getX(), e.getY());
            camera.getCameraControl().startFocusAndMetering(new FocusMeteringAction.Builder(p).setAutoCancelDuration(4, TimeUnit.SECONDS).build());
            v.performClick();
            return true;
        });

        pick = registerForActivityResult(new ActivityResultContracts.PickVisualMedia(), uri -> { if (uri != null) fromAlbum(uri); });
        start();
    }

    private void start() {
        ListenableFuture<ProcessCameraProvider> future = ProcessCameraProvider.getInstance(this);
        future.addListener(() -> {
            try {
                ProcessCameraProvider provider = future.get();
                /* the largest 4:3 still the sensor gives (the whole sensor, all of it on screen) */
                ResolutionSelector best = new ResolutionSelector.Builder()
                    .setAspectRatioStrategy(AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY)
                    .setResolutionStrategy(ResolutionStrategy.HIGHEST_AVAILABLE_STRATEGY)
                    .build();
                Preview p = new Preview.Builder()
                    .setResolutionSelector(new ResolutionSelector.Builder()
                        .setAspectRatioStrategy(AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY).build())
                    .build();
                p.setSurfaceProvider(preview.getSurfaceProvider());
                capture = new ImageCapture.Builder()
                    .setCaptureMode(ImageCapture.CAPTURE_MODE_MAXIMIZE_QUALITY)
                    .setResolutionSelector(best)
                    .setJpegQuality(95)
                    .build();
                provider.unbindAll();
                camera = provider.bindToLifecycle(this, CameraSelector.DEFAULT_BACK_CAMERA, p, capture);
                if (!camera.getCameraInfo().hasFlashUnit()) torchBtn.setVisibility(View.INVISIBLE);
            } catch (Exception e) {
                setResult(Activity.RESULT_CANCELED, new Intent().putExtra("error", "camera"));
                finish();
            }
        }, ContextCompat.getMainExecutor(this));
    }

    private void shoot() {
        if (busy || capture == null) return;
        busy = true;
        File out = new File(getCacheDir(), "scan-" + System.currentTimeMillis() + ".jpg");
        clearOld();
        preview.animate().alpha(0.3f).setDuration(80).withEndAction(() -> preview.animate().alpha(1f).setDuration(160));
        capture.takePicture(new ImageCapture.OutputFileOptions.Builder(out).build(), ContextCompat.getMainExecutor(this),
            new ImageCapture.OnImageSavedCallback() {
                @Override public void onImageSaved(@NonNull ImageCapture.OutputFileResults r) { done(out); }
                @Override public void onError(@NonNull ImageCaptureException e) { busy = false; }
            });
    }

    private void fromAlbum(Uri uri) {
        File out = new File(getCacheDir(), "scan-" + System.currentTimeMillis() + ".jpg");
        clearOld();
        try (InputStream in = getContentResolver().openInputStream(uri); OutputStream o = new FileOutputStream(out)) {
            if (in == null) return;
            byte[] buf = new byte[64 * 1024];
            int n;
            while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
        } catch (Exception e) { return; }
        done(out);
    }

    private void done(File f) {
        setResult(Activity.RESULT_OK, new Intent().putExtra(EXTRA_PATH, f.getAbsolutePath()));
        finish();
    }

    /* only the latest few pictures stay in the app's cache */
    private void clearOld() {
        File[] old = getCacheDir().listFiles((d, n) -> n.startsWith("scan-") && n.endsWith(".jpg"));
        if (old == null) return;
        long now = System.currentTimeMillis();
        for (File o : old) if (now - o.lastModified() > 10 * 60 * 1000) o.delete();
    }

    private int dp(int v) { return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics())); }

    private TextView text(String s, int sp) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextColor(Color.WHITE);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setGravity(Gravity.CENTER);
        return t;
    }

    private TextView chip(String s) {
        TextView t = text(s, 14);
        t.setBackground(round(0x33FFFFFF, dp(12)));
        return t;
    }

    private static GradientDrawable round(int color, int r) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(r);
        return g;
    }
}
