package org.haslalab.app;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * window.Capacitor.Plugins.HlCamera.capture({hint, labels:[close, album, light, shutter]}) → {path, focusY} or
 * {cancelled:true}: the photo search's native camera (ScanCameraActivity). The page reads the picture through
 * Capacitor.convertFileSrc(path).
 */
@CapacitorPlugin(name = "HlCamera", permissions = { @Permission(alias = "camera", strings = { Manifest.permission.CAMERA }) })
public class HlCameraPlugin extends Plugin {

    @PluginMethod
    public void capture(PluginCall call) {
        if (getPermissionState("camera") != PermissionState.GRANTED) { requestPermissionForAlias("camera", call, "permitted"); return; }
        open(call);
    }

    @PermissionCallback
    private void permitted(PluginCall call) {
        if (getPermissionState("camera") == PermissionState.GRANTED) open(call);
        else call.reject("camera_denied", "camera_denied");
    }

    private void open(PluginCall call) {
        Intent i = new Intent(getContext(), ScanCameraActivity.class);
        String hint = call.getString("hint", "");
        i.putExtra(ScanCameraActivity.EXTRA_HINT, hint);
        JSArray labels = call.getArray("labels");
        if (labels != null && labels.length() >= 4) {
            String[] l = new String[4];
            for (int k = 0; k < 4; k++) l[k] = labels.optString(k, "");
            i.putExtra(ScanCameraActivity.EXTRA_LABELS, l);
        }
        startActivityForResult(call, i, "shot");
    }

    @ActivityCallback
    private void shot(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent d = result.getData();
        JSObject out = new JSObject();
        if (result.getResultCode() != Activity.RESULT_OK || d == null || d.getStringExtra(ScanCameraActivity.EXTRA_PATH) == null) {
            out.put("cancelled", true);
            if (d != null && d.getStringExtra("error") != null) out.put("error", d.getStringExtra("error"));
            call.resolve(out);
            return;
        }
        out.put("path", d.getStringExtra(ScanCameraActivity.EXTRA_PATH));
        out.put("focusY", d.getFloatExtra(ScanCameraActivity.EXTRA_FOCUS, 0.43f));
        call.resolve(out);
    }
}
