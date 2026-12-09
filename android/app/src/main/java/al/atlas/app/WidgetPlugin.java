package al.atlas.app;

import android.content.Context;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** App-i i dërgon widget-it të dhënat e reja (JSON). */
@CapacitorPlugin(name = "AtlasWidget")
public class WidgetPlugin extends Plugin {
    @PluginMethod
    public void update(PluginCall call) {
        String json = call.getString("json", "{}");
        getContext().getSharedPreferences(AtlasWidget.PREFS, Context.MODE_PRIVATE)
            .edit().putString("data", json).apply();
        AtlasWidget.refresh(getContext());
        call.resolve();
    }
}
