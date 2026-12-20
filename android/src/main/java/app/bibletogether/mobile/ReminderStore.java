package app.bibletogether.mobile;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.Locale;

final class ReminderStore {
    private final SharedPreferences p;
    ReminderStore(Context c) { p = c.getSharedPreferences("daily_reading_reminder", Context.MODE_PRIVATE); }
    boolean enabled() { return p.getBoolean("enabled", false); }
    int hour() { return p.getInt("hour", 20); }
    int minute() { return p.getInt("minute", 0); }
    String language() { return p.getString("lang", Locale.getDefault().getLanguage().equals("ar") ? "ar" : "en"); }
    long scheduledAt() { return p.getLong("scheduled_at", 0); }
    long generation() { return p.getLong("generation", 0); }
    String zone() { return p.getString("zone", ""); }
    String lastDate() { return p.getString("last_date", ""); }
    boolean exact() { return p.getBoolean("exact", false); }
    void configure(boolean enabled, int hour, int minute, String language) {
        if (hour < 0 || hour > 23 || minute < 0 || minute > 59) throw new IllegalArgumentException("Invalid time");
        p.edit().putBoolean("enabled", enabled).putInt("hour", hour).putInt("minute", minute)
            .putString("lang", "ar".equals(language) ? "ar" : "en").commit();
    }
    void schedule(long when, long generation, String zone, boolean exact) {
        p.edit().putLong("scheduled_at", when).putLong("generation", generation).putString("zone", zone)
            .putBoolean("exact", exact).commit();
    }
    void delivered(String date) { p.edit().putString("last_date", date).commit(); }
}
