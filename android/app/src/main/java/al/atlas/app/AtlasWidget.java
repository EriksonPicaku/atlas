package al.atlas.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Widget-i i ekranit kryesor: shuma për t'u mbledhur + punët e sotme.
 * Të dhënat i shkruan app-i (WidgetPlugin) për 7 ditët e ardhshme,
 * kështu që "sot" del saktë edhe kur app-i nuk hapet për disa ditë.
 */
public class AtlasWidget extends AppWidgetProvider {

    static final String PREFS = "atlas_widget";
    private static final int[] JOB_IDS = { R.id.w_job1, R.id.w_job2, R.id.w_job3 };

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        updateAll(ctx, mgr, ids);
    }

    static void refresh(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, AtlasWidget.class));
        if (ids != null && ids.length > 0) updateAll(ctx, mgr, ids);
    }

    static void updateAll(Context ctx, AppWidgetManager mgr, int[] ids) {
        SharedPreferences sp = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String raw = sp.getString("data", null);
        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());

        for (int id : ids) {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_atlas);
            Intent open = new Intent(ctx, MainActivity.class);
            open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pi = PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            v.setOnClickPendingIntent(R.id.w_root, pi);

            String due = "—", dueSub = "Hap Atlas një herë", todayLine = "Sot";
            String[] jobs = new String[0];
            try {
                if (raw != null) {
                    JSONObject d = new JSONObject(raw);
                    due = d.optString("due", "—");
                    int overdue = d.optInt("overdue", 0);
                    dueSub = overdue > 0 ? overdue + " me vonesë" : d.optString("dueSub", "");
                    JSONObject days = d.optJSONObject("days");
                    JSONObject t = days != null ? days.optJSONObject(today) : null;
                    if (t != null) {
                        todayLine = t.optString("label", "Sot");
                        JSONArray arr = t.optJSONArray("items");
                        if (arr != null) {
                            jobs = new String[arr.length()];
                            for (int i = 0; i < arr.length(); i++) jobs[i] = arr.optString(i);
                        }
                    } else {
                        todayLine = "Sot: asnjë punë";
                    }
                }
            } catch (Exception ignored) { }

            v.setTextViewText(R.id.w_due, due);
            v.setTextViewText(R.id.w_due_sub, dueSub);
            v.setTextViewText(R.id.w_today, todayLine);
            for (int i = 0; i < JOB_IDS.length; i++) {
                if (i < jobs.length) {
                    v.setTextViewText(JOB_IDS[i], "• " + jobs[i]);
                    v.setViewVisibility(JOB_IDS[i], View.VISIBLE);
                } else {
                    v.setViewVisibility(JOB_IDS[i], View.GONE);
                }
            }
            mgr.updateAppWidget(id, v);
        }
    }
}
