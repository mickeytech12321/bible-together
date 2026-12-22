package app.bibletogether.mobile;

import android.content.Context;
import android.content.SharedPreferences;
import java.time.LocalDate;
import java.util.List;

/**
 * Device-local storage for the daily calendar notification: the web app sends
 * upcoming days' Synaxarium/feasts content via scheduleDaily(), and the alarm
 * receiver reads today's item from here — no network or session needed.
 */
final class DailyScheduleStore {
    private final SharedPreferences p;
    DailyScheduleStore(Context c) { p = c.getSharedPreferences("daily_calendar", Context.MODE_PRIVATE); }

    boolean enabled() { return p.getBoolean("enabled", false); }
    int hour() { return p.getInt("hour", 8); }
    int minute() { return p.getInt("minute", 0); }
    String language() { return p.getString("lang", "en"); }
    long scheduledAt() { return p.getLong("scheduled_at", 0); }
    long generation() { return p.getLong("generation", 0); }
    String zone() { return p.getString("zone", ""); }
    String lastDate() { return p.getString("last_date", ""); }
    boolean exact() { return p.getBoolean("exact", false); }

    List<BridgePayload.Item> items() {
        return BridgePayload.itemsFromJson(p.getString("items", "[]"));
    }
    int itemCount() { return items().size(); }

    /** Replace the whole schedule; past-dated items are pruned on the way in. */
    void save(BridgePayload.DailyRequest req) {
        List<BridgePayload.Item> kept =
            BridgePayload.prune(req.items, LocalDate.now().toString());
        p.edit().putBoolean("enabled", true).putInt("hour", req.hour).putInt("minute", req.minute)
            .putString("lang", req.lang)
            .putString("items", BridgePayload.itemsToJson(kept)).commit();
    }

    void clear() {
        p.edit().putBoolean("enabled", false).putString("items", "[]").commit();
    }

    void schedule(long when, long generation, String zone, boolean exact) {
        p.edit().putLong("scheduled_at", when).putLong("generation", generation).putString("zone", zone)
            .putBoolean("exact", exact).commit();
    }

    void delivered(String date) {
        // Also prune elapsed items so the payload cannot grow stale forever.
        List<BridgePayload.Item> kept = BridgePayload.prune(items(), date);
        p.edit().putString("last_date", date)
            .putString("items", BridgePayload.itemsToJson(kept)).commit();
    }
}
