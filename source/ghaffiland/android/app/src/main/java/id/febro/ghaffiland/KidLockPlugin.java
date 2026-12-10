package id.febro.ghaffiland;

import android.app.ActivityManager;
import android.content.Context;
import android.content.pm.PackageInfo;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Child lock: pins GhaffiLand to the screen (Android "screen pinning"), so a child cannot leave the app. */
@CapacitorPlugin(name = "KidLock")
public class KidLockPlugin extends Plugin {
    @PluginMethod
    public void setLocked(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("locked", false));
        getActivity().runOnUiThread(() -> {
            try {
                if (on) getActivity().startLockTask(); else getActivity().stopLockTask();
            } catch (Exception ignored) { }
            JSObject r = new JSObject();
            r.put("locked", on);
            call.resolve(r);
        });
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        ActivityManager am = (ActivityManager) getContext().getSystemService(Context.ACTIVITY_SERVICE);
        r.put("locked", am != null && am.getLockTaskModeState() != ActivityManager.LOCK_TASK_MODE_NONE);
        try {
            PackageInfo p = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            r.put("version", p.versionName);
            r.put("versionCode", Build.VERSION.SDK_INT >= 28 ? (int) p.getLongVersionCode() : p.versionCode);
        } catch (Exception e) { r.put("version", "?"); r.put("versionCode", 0); }
        call.resolve(r);
    }
}
