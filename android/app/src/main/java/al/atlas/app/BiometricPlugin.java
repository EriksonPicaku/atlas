package al.atlas.app;

import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Hapja e app-it me gjurmë gishti / fytyrë (BiometricPrompt i Android-it). */
@CapacitorPlugin(name = "AtlasBiometric")
public class BiometricPlugin extends Plugin {

    private static final int AUTH = BiometricManager.Authenticators.BIOMETRIC_WEAK;

    @PluginMethod
    public void isAvailable(PluginCall call) {
        int r = BiometricManager.from(getContext()).canAuthenticate(AUTH);
        JSObject o = new JSObject();
        o.put("available", r == BiometricManager.BIOMETRIC_SUCCESS);
        call.resolve(o);
    }

    @PluginMethod
    public void authenticate(PluginCall call) {
        String title = call.getString("title", "Atlas");
        getActivity().runOnUiThread(() -> {
            try {
                BiometricPrompt prompt = new BiometricPrompt((FragmentActivity) getActivity(),
                    ContextCompat.getMainExecutor(getContext()),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                            JSObject o = new JSObject();
                            o.put("success", true);
                            call.resolve(o);
                        }

                        @Override
                        public void onAuthenticationError(int code, CharSequence msg) {
                            JSObject o = new JSObject();
                            o.put("success", false);
                            o.put("error", String.valueOf(msg));
                            call.resolve(o);
                        }
                    });
                BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle(title)
                    .setSubtitle("Vendos gishtin për të hapur")
                    .setNegativeButtonText("Përdor PIN")
                    .setAllowedAuthenticators(AUTH)
                    .build();
                prompt.authenticate(info);
            } catch (Exception e) {
                JSObject o = new JSObject();
                o.put("success", false);
                o.put("error", e.getMessage());
                call.resolve(o);
            }
        });
    }
}
