package al.atlas.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.net.Uri;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.net.URLEncoder;

/**
 * Dërgon PDF ose tekst direkt në bisedën WhatsApp të një numri.
 * pkg = paketa e zgjedhur (p.sh. com.whatsapp.w4b për Business),
 *       "ask" = pyet çdo herë (shfaq zgjedhësin e Android-it),
 *       bosh = e para që gjendet.
 */
@CapacitorPlugin(name = "WhatsAppShare")
public class WhatsAppSharePlugin extends Plugin {

    private static final String[] PACKAGES = {
        "com.whatsapp.w4b",
        "com.whatsapp",
        "com.whatsapp.plus",
        "com.gbwhatsapp",
        "com.yowhatsapp"
    };

    private boolean installed(String p) {
        try {
            getContext().getPackageManager().getPackageInfo(p, 0);
            return true;
        } catch (PackageManager.NameNotFoundException e) {
            return false;
        }
    }

    private String firstInstalled() {
        for (String p : PACKAGES) if (installed(p)) return p;
        return null;
    }

    /** Lista e WhatsApp-eve të instaluara: [{pkg, label}] */
    @PluginMethod
    public void listApps(PluginCall call) {
        PackageManager pm = getContext().getPackageManager();
        JSArray arr = new JSArray();
        for (String p : PACKAGES) {
            try {
                ApplicationInfo ai = pm.getApplicationInfo(p, 0);
                JSObject o = new JSObject();
                o.put("pkg", p);
                o.put("label", String.valueOf(pm.getApplicationLabel(ai)));
                arr.put(o);
            } catch (PackageManager.NameNotFoundException ignored) { }
        }
        JSObject r = new JSObject();
        r.put("apps", arr);
        call.resolve(r);
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject r = new JSObject();
        r.put("available", firstInstalled() != null);
        call.resolve(r);
    }

    /** Zgjedh paketën: e kërkuara nëse është e instaluar, "ask" = null, përndryshe e para. */
    private String resolvePkg(String wanted) {
        if ("ask".equals(wanted)) return null;
        if (wanted != null && !wanted.isEmpty() && installed(wanted)) return wanted;
        return firstInstalled();
    }

    private void start(PluginCall call, Intent intent, String pkg, boolean ask) {
        try {
            if (ask) {
                Intent chooser = Intent.createChooser(intent, "Dërgo me…");
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                getActivity().startActivity(chooser);
            } else {
                getActivity().startActivity(intent);
            }
            JSObject r = new JSObject();
            r.put("app", ask ? "ask" : pkg);
            call.resolve(r);
        } catch (ActivityNotFoundException e) {
            call.reject("WhatsApp nuk u hap", "WHATSAPP_NOT_INSTALLED");
        }
    }

    @PluginMethod
    public void shareFile(PluginCall call) {
        String name = call.getString("name");
        String phone = call.getString("phone", "");
        String text = call.getString("text", "");
        String wanted = call.getString("pkg", "");

        if (name == null) { call.reject("Mungon emri i skedarit"); return; }
        File file = new File(getContext().getCacheDir(), name);
        if (!file.exists()) { call.reject("Skedari nuk u gjet"); return; }

        boolean ask = "ask".equals(wanted);
        String pkg = resolvePkg(wanted);
        if (!ask && pkg == null) { call.reject("WhatsApp nuk është i instaluar", "WHATSAPP_NOT_INSTALLED"); return; }

        Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
        Intent intent = new Intent(Intent.ACTION_SEND);
        intent.setType("application/pdf");
        if (!ask) intent.setPackage(pkg);
        intent.putExtra(Intent.EXTRA_STREAM, uri);
        if (!text.isEmpty()) intent.putExtra(Intent.EXTRA_TEXT, text);
        if (phone != null && phone.length() >= 8) intent.putExtra("jid", phone + "@s.whatsapp.net");
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        start(call, intent, pkg, ask);
    }

    /** Hap bisedën me numrin dhe mesazhin e shkruar gati (pa skedar). */
    @PluginMethod
    public void sendText(PluginCall call) {
        String phone = call.getString("phone", "");
        String text = call.getString("text", "");
        String wanted = call.getString("pkg", "");
        boolean ask = "ask".equals(wanted);
        String pkg = resolvePkg(wanted);
        if (!ask && pkg == null) { call.reject("WhatsApp nuk është i instaluar", "WHATSAPP_NOT_INSTALLED"); return; }

        Intent intent;
        if (ask) {
            // Zgjedhësi i Android-it tregon edhe kopjen "Dual / Klon" të WhatsApp-it
            intent = new Intent(Intent.ACTION_SEND);
            intent.setType("text/plain");
            intent.putExtra(Intent.EXTRA_TEXT, text);
            if (phone != null && phone.length() >= 8) intent.putExtra("jid", phone + "@s.whatsapp.net");
        } else {
            String url;
            try {
                url = "https://api.whatsapp.com/send?phone=" + (phone == null ? "" : phone) + "&text=" + URLEncoder.encode(text, "UTF-8");
            } catch (Exception e) {
                call.reject("Gabim në tekst");
                return;
            }
            intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            intent.setPackage(pkg);
        }
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        start(call, intent, pkg, ask);
    }
}
