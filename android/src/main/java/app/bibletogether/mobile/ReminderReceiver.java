package app.bibletogether.mobile;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import java.time.Instant;
import java.time.ZoneId;

public final class ReminderReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        ReminderStore s = new ReminderStore(c);
        if (!s.enabled()) return;
        String action = i.getAction();
        if (ReminderScheduler.FIRE.equals(action)) {
            long due = i.getLongExtra(ReminderScheduler.DUE, -1);
            long generation = i.getLongExtra(ReminderScheduler.GENERATION, -1);
            if (generation != s.generation() || due != s.scheduledAt()) return;
            Instant now = Instant.now();
            ZoneId zone = ZoneId.systemDefault();
            if (ReminderTime.eligible(s.scheduledAt(), due, now, zone, s.lastDate())) {
                // Commit delivery date only when OS notification can actually be posted.
                if (ReminderNotifications.post(c, s.language(), false)) s.delivered(ReminderTime.date(now, zone));
            }
            ReminderScheduler.scheduleFresh(c);
        } else if (Intent.ACTION_BOOT_COMPLETED.equals(action)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
                || Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
                || "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED".equals(action)) {
            if (Intent.ACTION_TIME_CHANGED.equals(action) || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
                ReminderScheduler.scheduleFresh(c);
            } else {
                ReminderScheduler.restore(c);
            }
        }
    }
}
