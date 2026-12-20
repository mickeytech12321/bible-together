package app.bibletogether.mobile;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.os.Build;
import java.util.Locale;

final class ReminderNotifications {
    static final String CHANNEL = "daily_reading";
    private ReminderNotifications() {}
    static void createChannel(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel channel = new NotificationChannel(CHANNEL, c.getString(R.string.reminder_channel),
            NotificationManager.IMPORTANCE_DEFAULT);
        channel.setDescription(c.getString(R.string.reminder_channel_description));
        nm.createNotificationChannel(channel);
    }
    static boolean allowed(Context c) {
        createChannel(c);
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null || !nm.areNotificationsEnabled()) return false;
        NotificationChannel ch = nm.getNotificationChannel(CHANNEL);
        return ch != null && ch.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }
    static boolean post(Context c, String lang, boolean test) {
        if (!allowed(c)) return false;
        Configuration cfg = new Configuration(c.getResources().getConfiguration());
        cfg.setLocale(Locale.forLanguageTag("ar".equals(lang) ? "ar" : "en"));
        Context localized = c.createConfigurationContext(cfg);
        Intent open = new Intent(c, MainActivity.class).setAction(MainActivity.OPEN_BIBLE)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap = PendingIntent.getActivity(c, test ? 202 : 201, open,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(c, CHANNEL)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(localized.getString(test ? R.string.test_title : R.string.notification_title))
            .setContentText(localized.getString(test ? R.string.test_body : R.string.notification_body))
            .setStyle(new Notification.BigTextStyle().bigText(localized.getString(test ? R.string.test_body : R.string.notification_body)))
            .setContentIntent(tap).setAutoCancel(true).setCategory(Notification.CATEGORY_REMINDER)
            .setVisibility(Notification.VISIBILITY_PRIVATE).setShowWhen(true).build();
        try {
            c.getSystemService(NotificationManager.class).notify(test ? 2 : 1, n);
            return true;
        } catch (RuntimeException e) { return false; }
    }
}
