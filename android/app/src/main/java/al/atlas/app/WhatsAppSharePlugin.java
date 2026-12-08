package al.atlas.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;

/**
 * Dërgon një skedar (PDF) direkt në bisedën WhatsApp të një numri.
 * Provon me radhë: WhatsApp, WhatsApp Business, WhatsApp Plus / GB / YO.
 */
@CapacitorPlugin(name = "WhatsAppShare")
public class WhatsAppSharePlugin extends Plugin {

    private static final String[] PACKAGES = {
        "com.whatsapp",
        "com.whatsapp.w4b",
        "com.whatsapp.plus",
        "com.gbwhatsapp",
        "com.yowhatsapp"
    };

    private String findInstalled() {
        PackageManager pm = getContext().getPackageManager();
        for (String p : PACKAGES) {
            try {
                pm.getPackageInfo(p, 0);
                return p;
            } catch (PackageManager.NameNotFoundException ignored) { }
        }
        return null;
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        JSObject r = new JSObject();
        r.put("available", findInstalled() != null);
        call.resolve(r);
    }

    @PluginMethod
    public void shareFile(PluginCall call) {
        String name = call.getString("name");      // emri i skedarit në cache
        String phone = call.getString("phone", ""); // vetëm shifra, p.sh. 355691234567
        String text = call.getString("text", "");

        if (name == null) { call.reject("Mungon emri i skedarit"); return; }
        File file = new File(getContext().getCacheDir(), name);
        if (!file.exists()) { call.reject("Skedari nuk u gjet"); return; }

        String pkg = findInstalled();
        if (pkg == null) { call.reject("WhatsApp nuk është i instaluar", "WHATSAPP_NOT_INSTALLED"); return; }

        Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);

        Intent intent = new Intent(Intent.ACTION_SEND);
        intent.setType("application/pdf");
        intent.setPackage(pkg);
        intent.putExtra(Intent.EXTRA_STREAM, uri);
        if (!text.isEmpty()) intent.putExtra(Intent.EXTRA_TEXT, text);
        if (phone != null && phone.length() >= 8) {
            // Hap direkt bisedën me këtë numër
            intent.putExtra("jid", phone + "@s.whatsapp.net");
        }
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);

        try {
            getActivity().startActivity(intent);
            JSObject r = new JSObject();
            r.put("app", pkg);
            call.resolve(r);
        } catch (ActivityNotFoundException e) {
            call.reject("WhatsApp nuk u hap", "WHATSAPP_NOT_INSTALLED");
        }
    }
}
