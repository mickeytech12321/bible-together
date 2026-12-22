package app.bibletogether.mobile;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import java.time.Instant;
import java.time.ZoneId;

/**
 * Handles both local alarms — the reading reminder and the daily calendar
 * (Synaxarium/feasts) notification — plus reboot / upgrade / clock changes
 * that must re-arm them. Not exported; only our own PendingIntents and the
 * system broadcasts declared in the manifest reach it.
 */
public final class ReminderReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        String action = i.getAction();
        if (ReminderScheduler.FIRE.equals(action)) {
            fireReminder(c, i);
        } else if (DailyScheduler.FIRE.equals(action)) {
            fireDaily(c, i);
        } else if (Intent.ACTION_BOOT_COMPLETED.equals(action)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
                || Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
                || "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED".equals(action)) {
            if (Intent.ACTION_TIME_CHANGED.equals(action) || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
                ReminderScheduler.scheduleFresh(c);
                DailyScheduler.scheduleFresh(c);
            } else {
                ReminderScheduler.restore(c);
                DailyScheduler.restore(c);
            }
        }
    }

    private void fireReminder(Context c, Intent i) {
        ReminderStore s = new ReminderStore(c);
        if (!s.enabled()) return;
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
    }

    private void fireDaily(Context c, Intent i) {
        DailyScheduleStore s = new DailyScheduleStore(c);
        if (!s.enabled()) return;
        long due = i.getLongExtra(DailyScheduler.DUE, -1);
        long generation = i.getLongExtra(DailyScheduler.GENERATION, -1);
        if (generation != s.generation() || due != s.scheduledAt()) return;
        Instant now = Instant.now();
        ZoneId zone = ZoneId.systemDefault();
        if (ReminderTime.eligible(s.scheduledAt(), due, now, zone, s.lastDate())) {
            String today = ReminderTime.date(now, zone);
            BridgePayload.Item item = BridgePayload.itemFor(s.items(), today);
            String lang = s.language();
            boolean posted = item != null
                ? NotificationPoster.post(c, NotificationPoster.CHANNEL_DAILY,
                    NotificationPoster.DAILY_ID, item.title, item.body, item.path)
                : NotificationPoster.post(c, NotificationPoster.CHANNEL_DAILY,
                    NotificationPoster.DAILY_ID, BridgePayload.fallbackTitle(lang),
                    BridgePayload.fallbackBody(lang), "/calendar");
            // Commit delivery date only when actually posted; either way the
            // next day is armed below (fresh generation kills the backup).
            if (posted) s.delivered(today);
        }
        DailyScheduler.scheduleFresh(c);
    }
}
