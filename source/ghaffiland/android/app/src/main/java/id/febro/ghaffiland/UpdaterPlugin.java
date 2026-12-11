package id.febro.ghaffiland;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * In-app updates for GhaffiLand.
 * apply(): downloads a new web bundle (the whole game as a zip), checks its SHA-256, unpacks it into the app's own
 * storage and points the app at it, so a new version needs no reinstall. Installing a new APK resets to the built-in copy.
 * installApk(): downloads a new APK and opens Android's installer (only needed when the Android part changes).
 * Only files from play.febro.id/GhaffiLand are accepted.
 */
@CapacitorPlugin(name = "Updater")
public class UpdaterPlugin extends Plugin {
    private static final String ORIGIN = "https://play.febro.id/GhaffiLand/";
    private static final String PREFS = "GhaffiUpdater";
    private static final String CAP_PREFS = "CapWebViewSettings";   // com.getcapacitor.plugin.WebView.WEBVIEW_PREFS_NAME
    private static final String CAP_PATH = "serverBasePath";        // com.getcapacitor.plugin.WebView.CAP_SERVER_PATH

    @PluginMethod
    public void info(PluginCall call) {
        JSObject r = new JSObject();
        SharedPreferences cap = getContext().getSharedPreferences(CAP_PREFS, Activity.MODE_PRIVATE);
        String path = cap.getString(CAP_PATH, "");
        String bundle = getContext().getSharedPreferences(PREFS, Activity.MODE_PRIVATE).getString("bundle", "");
        r.put("bundle", path == null || path.isEmpty() || !new File(path, "index.html").exists() ? "builtin" : bundle);
        call.resolve(r);
    }

    @PluginMethod
    public void apply(PluginCall call) {
        String url = call.getString("url", ""), sha = call.getString("sha256", ""), version = call.getString("version", "");
        if (!url.startsWith(ORIGIN) || !url.endsWith(".zip") || sha.length() != 64 || !version.matches("[0-9.]{1,20}")) { call.reject("bad update"); return; }
        new Thread(() -> {
            File tmp = new File(getContext().getCacheDir(), "update.zip");
            File root = new File(getContext().getFilesDir(), "bundles");
            File dir = new File(root, version);
            try {
                download(url, tmp, "progress");
                if (!sha.equalsIgnoreCase(sha256(tmp))) throw new Exception("checksum");
                deleteTree(dir); dir.mkdirs();
                unzip(tmp, dir);
                if (!new File(dir, "index.html").exists()) throw new Exception("no index.html");
                getContext().getSharedPreferences(CAP_PREFS, Activity.MODE_PRIVATE).edit().putString(CAP_PATH, dir.getAbsolutePath()).commit();
                getContext().getSharedPreferences(PREFS, Activity.MODE_PRIVATE).edit().putString("bundle", version).commit();
                File[] old = root.listFiles();
                if (old != null) for (File f : old) if (!f.getName().equals(version)) deleteTree(f);   // keep only the new one
                JSObject r = new JSObject(); r.put("version", version); call.resolve(r);
                getActivity().runOnUiThread(() -> bridge.setServerBasePath(dir.getAbsolutePath()));   // reloads into the new version
            } catch (Exception e) {
                deleteTree(dir);
                call.reject("update failed: " + e.getMessage());
            } finally { tmp.delete(); }
        }).start();
    }

    /** Back to the copy inside the APK (for a broken download or a parent who wants the original). */
    @PluginMethod
    public void reset(PluginCall call) {
        getContext().getSharedPreferences(CAP_PREFS, Activity.MODE_PRIVATE).edit().putString(CAP_PATH, "").commit();
        getContext().getSharedPreferences(PREFS, Activity.MODE_PRIVATE).edit().remove("bundle").commit();
        call.resolve();
        getActivity().runOnUiThread(() -> bridge.setServerAssetPath("public"));
    }

    @PluginMethod
    public void installApk(PluginCall call) {
        String url = call.getString("url", ""), sha = call.getString("sha256", "");
        if (!url.startsWith(ORIGIN) || !url.endsWith(".apk") || sha.length() != 64) { call.reject("bad update"); return; }
        if (Build.VERSION.SDK_INT >= 26 && !getContext().getPackageManager().canRequestPackageInstalls()) {
            // Android asks once: allow GhaffiLand to install its own updates
            Intent s = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            s.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); getContext().startActivity(s);
            JSObject r = new JSObject(); r.put("needsPermission", true); call.resolve(r); return;
        }
        new Thread(() -> {
            File dir = new File(getContext().getCacheDir(), "apk"); dir.mkdirs();
            File apk = new File(dir, "GhaffiLand-update.apk");
            try {
                download(url, apk, "progress");
                if (!sha.equalsIgnoreCase(sha256(apk))) throw new Exception("checksum");
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(uri, "application/vnd.android.package-archive");
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                JSObject r = new JSObject(); r.put("started", true); call.resolve(r);
            } catch (Exception e) { call.reject("download failed: " + e.getMessage()); }
        }).start();
    }

    private void download(String url, File to, String event) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000); c.setReadTimeout(30000); c.setInstanceFollowRedirects(false);
        if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
        long total = c.getContentLengthLong(), got = 0; int last = -1;
        try (InputStream in = new BufferedInputStream(c.getInputStream()); OutputStream out = new FileOutputStream(to)) {
            byte[] buf = new byte[65536]; int n;
            while ((n = in.read(buf)) > 0) {
                out.write(buf, 0, n); got += n;
                int pct = total > 0 ? (int) (got * 100 / total) : -1;
                if (pct != last && pct % 5 == 0) { last = pct; JSObject p = new JSObject(); p.put("percent", pct); notifyListeners(event, p); }
            }
        } finally { c.disconnect(); }
    }
    private static String sha256(File f) throws Exception {
        MessageDigest d = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(f)) { byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) d.update(b, 0, n); }
        StringBuilder s = new StringBuilder(); for (byte x : d.digest()) s.append(String.format("%02x", x)); return s.toString();
    }
    private static void unzip(File zip, File dir) throws Exception {
        String base = dir.getCanonicalPath() + File.separator;
        try (ZipInputStream z = new ZipInputStream(new BufferedInputStream(new FileInputStream(zip)))) {
            ZipEntry e; byte[] b = new byte[65536];
            while ((e = z.getNextEntry()) != null) {
                File out = new File(dir, e.getName());
                if (!out.getCanonicalPath().startsWith(base)) throw new Exception("bad zip entry");   // no "../" escapes
                if (e.isDirectory()) { out.mkdirs(); continue; }
                out.getParentFile().mkdirs();
                try (OutputStream o = new FileOutputStream(out)) { int n; while ((n = z.read(b)) > 0) o.write(b, 0, n); }
            }
        }
    }
    private static void deleteTree(File f) {
        if (f == null || !f.exists()) return;
        File[] kids = f.listFiles(); if (kids != null) for (File k : kids) deleteTree(k);
        f.delete();
    }
}
