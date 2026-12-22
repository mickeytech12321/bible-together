package app.bibletogether.mobile;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import java.time.Instant;
import java.time.ZoneId;

/**
 * Daily calendar alarm, mirroring ReminderScheduler: wall-clock one-shot
 * renewed on delivery/reboot/time changes, exact when permitted with an
 * independent inexact backup, generation + per-day record against duplicates.
 */
final class DailyScheduler {
    static final String FIRE = "app.bibletogether.mobile.DAILY_CALENDAR";
    static final String DUE = "due";
    static final String GENERATION = "generation";
    private static final int EXACT_ID = 111;
    private static final int BACKUP_ID = 112;

    private DailyScheduler() {}

    static boolean canExact(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        return am != null && (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms());
    }

    private static PendingIntent intent(Context c, int id, long due, long generation, int flags) {
        Intent i = new Intent(c, ReminderReceiver.class).setAction(FIRE);
        i.putExtra(DUE, due).putExtra(GENERATION, generation);
        return PendingIntent.getBroadcast(c, id, i, flags | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void cancelAlarms(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (am == null) return;
        for (int id : new int[]{EXACT_ID, BACKUP_ID}) {
            PendingIntent p = intent(c, id, 0, 0, PendingIntent.FLAG_NO_CREATE);
            if (p != null) { am.cancel(p); p.cancel(); }
        }
    }

    static void cancel(Context c) {
        cancelAlarms(c);
        DailyScheduleStore s = new DailyScheduleStore(c);
        s.clear();
        s.schedule(0, s.generation() + 1, ZoneId.systemDefault().getId(), false);
    }

    static boolean scheduleFresh(Context c) {
        DailyScheduleStore s = new DailyScheduleStore(c);
        if (!s.enabled()) { cancelAlarms(c); return false; }
        ZoneId zone = ZoneId.systemDefault();
        long due = ReminderTime.next(Instant.now(), zone, s.hour(), s.minute(), s.lastDate()).toEpochMilli();
        return program(c, due, s.generation() + 1, zone);
    }

    /** Re-arm after reopening, reboot or permission changes, keeping an existing due time. */
    static boolean restore(Context c) {
        DailyScheduleStore s = new DailyScheduleStore(c);
        if (!s.enabled()) { cancelAlarms(c); return false; }
        ZoneId zone = ZoneId.systemDefault();
        long due = s.scheduledAt();
        Instant now = Instant.now();
        if (due <= 0 || !zone.getId().equals(s.zone()) ||
            (due <= now.toEpochMilli() && !ReminderTime.eligible(due, due, now, zone, s.lastDate()))) {
            return scheduleFresh(c);
        }
        return program(c, due, s.generation() + 1, zone);
    }

    private static boolean program(Context c, long due, long generation, ZoneId zone) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        DailyScheduleStore s = new DailyScheduleStore(c);
        cancelAlarms(c);
        if (am == null) { s.schedule(0, generation, zone.getId(), false); return false; }
        boolean exact = canExact(c);
        long when = Math.max(due, System.currentTimeMillis() + 1000);
        // Persist before registering. Generation invalidates broadcasts from any old schedule.
        s.schedule(due, generation, zone.getId(), exact);
        if (exact) {
            try {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when,
                    intent(c, EXACT_ID, due, generation, PendingIntent.FLAG_UPDATE_CURRENT));
            } catch (RuntimeException e) {
                exact = false;
                s.schedule(due, generation, zone.getId(), false);
            }
        }
        try {
            // If exact permission is later revoked, the independent inexact backup remains.
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when,
                intent(c, BACKUP_ID, due, generation, PendingIntent.FLAG_UPDATE_CURRENT));
            return true;
        } catch (RuntimeException e) {
            if (exact) return true;
            s.schedule(0, generation, zone.getId(), false);
            return false;
        }
    }
}
