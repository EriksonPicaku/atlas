package al.atlas.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** PDF-ja që i ndahet Atlas-it nga WhatsApp / email ("Share" ose "Hap me"). */
@CapacitorPlugin(name = "AtlasShare")
public class SharePlugin extends Plugin {
    @PluginMethod
    public void take(PluginCall call) {
        String name = MainActivity.takePending();
        JSObject r = new JSObject();
        if (name != null) {
            r.put("name", name);
            r.put("path", MainActivity.SHARED_FILE);
        }
        call.resolve(r);
    }
}
