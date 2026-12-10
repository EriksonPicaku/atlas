package al.atlas.app;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.view.ViewGroup;
import android.webkit.WebView;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;

import com.getcapacitor.BridgeActivity;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

public class MainActivity extends BridgeActivity {

    static final String SHARED_FILE = "shared_invoice.pdf";
    private static String pendingName = null;

    static synchronized String takePending() {
        String n = pendingName;
        pendingName = null;
        return n;
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Plugin-et tona duhet regjistruar para super.onCreate()
        registerPlugin(WhatsAppSharePlugin.class);
        registerPlugin(BiometricPlugin.class);
        registerPlugin(WidgetPlugin.class);
        registerPlugin(SharePlugin.class);
        super.onCreate(savedInstanceState);

        // E njëjta sjellje në çdo version Android: app-i vizaton vetë hapësirat
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        WebView webView = getBridge().getWebView();
        ViewCompat.setOnApplyWindowInsetsListener(webView, (v, windowInsets) -> {
            // Shiriti i statusit lart, shiriti i navigimit poshtë
            Insets bars = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            // Tastiera: kur hapet, faqja tkurret sa lartësia e saj
            Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());

            ViewGroup.MarginLayoutParams mlp = (ViewGroup.MarginLayoutParams) v.getLayoutParams();
            mlp.leftMargin = bars.left;
            mlp.rightMargin = bars.right;
            mlp.topMargin = bars.top;
            mlp.bottomMargin = Math.max(bars.bottom, ime.bottom);
            v.setLayoutParams(mlp);
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(webView);

        handleSharedPdf(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleSharedPdf(intent);
    }

    /** Ruan PDF-në e ndarë në cache dhe njofton faqen që ta lexojë. */
    @SuppressWarnings("deprecation")
    private void handleSharedPdf(Intent in) {
        if (in == null) return;
        String act = in.getAction();
        Uri uri = null;
        if (Intent.ACTION_SEND.equals(act)) uri = in.getParcelableExtra(Intent.EXTRA_STREAM);
        else if (Intent.ACTION_VIEW.equals(act)) uri = in.getData();
        if (uri == null) return;
        try (InputStream is = getContentResolver().openInputStream(uri);
             OutputStream os = new FileOutputStream(new File(getCacheDir(), SHARED_FILE))) {
            if (is == null) return;
            byte[] buf = new byte[16384];
            int n;
            while ((n = is.read(buf)) > 0) os.write(buf, 0, n);
        } catch (Exception e) {
            return;
        }
        String name = "fatura.pdf";
        try (Cursor c = getContentResolver().query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst()) name = c.getString(0);
        } catch (Exception ignored) { }
        synchronized (MainActivity.class) { pendingName = name; }
        setIntent(new Intent(Intent.ACTION_MAIN));
        if (getBridge() != null) getBridge().triggerWindowJSEvent("atlasShared");
    }
}
