package app.bibletogether.mobile;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;

/**
 * Posts real phone notifications for the web app: the daily Synaxarium /
 * feasts / calendar notification and journey/social updates. Tapping one
 * opens MainActivity with a local path extra (validated by BridgePayload).
 */
final class NotificationPoster {
    static final String CHANNEL_DAILY = "daily_calendar";
    static final String CHANNEL_UPDATES = "updates";
    static final int DAILY_ID = 10;
    private static final String BRIDGE_PREFS = "native_bridge";
    private static final String KEY_PERM_REQUESTED = "notification_permission_requested";

    private NotificationPoster() {}

    static void createChannels(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel daily = new NotificationChannel(CHANNEL_DAILY,
            c.getString(R.string.daily_channel), NotificationManager.IMPORTANCE_DEFAULT);
        daily.setDescription(c.getString(R.string.daily_channel_description));
        nm.createNotificationChannel(daily);
        NotificationChannel updates = new NotificationChannel(CHANNEL_UPDATES,
            c.getString(R.string.updates_channel), NotificationManager.IMPORTANCE_DEFAULT);
        updates.setDescription(c.getString(R.string.updates_channel_description));
        nm.createNotificationChannel(updates);
    }

    static void markPermissionRequested(Context c) {
        prefs(c).edit().putBoolean(KEY_PERM_REQUESTED, true).apply();
    }

    /** Bridge contract: "granted" | "denied" | "default" (never asked yet). */
    static String permissionState(Context c) {
        if (Build.VERSION.SDK_INT >= 33) {
            if (c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                    == PackageManager.PERMISSION_GRANTED) return "granted";
            return prefs(c).getBoolean(KEY_PERM_REQUESTED, false) ? "denied" : "default";
        }
        // No runtime permission before Android 13; the app-level toggle decides.
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        return nm != null && nm.areNotificationsEnabled() ? "granted" : "denied";
    }

    static boolean allowed(Context c, String channelId) {
        createChannels(c);
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) return false;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null || !nm.areNotificationsEnabled()) return false;
        NotificationChannel ch = nm.getNotificationChannel(channelId);
        return ch != null && ch.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    /** Post now; returns false (nothing shown) when permission/channel blocks it. */
    static boolean post(Context c, String channelId, int id, String title, String body, String path) {
        if (!allowed(c, channelId)) return false;
        String safePath = BridgePayload.sanitizePath(path,
            CHANNEL_DAILY.equals(channelId) ? "/calendar" : "/notifications");
        Intent open = new Intent(c, MainActivity.class).setAction(MainActivity.OPEN_PATH)
            .putExtra(MainActivity.EXTRA_PATH, safePath)
            // PendingIntent identity ignores extras; the data URI keeps each
            // notification's tap target distinct.
            .setData(Uri.parse("bibletogether://open" + safePath))
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap = PendingIntent.getActivity(c, id, open,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(c, channelId)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new Notification.BigTextStyle().bigText(body))
            .setContentIntent(tap).setAutoCancel(true)
            .setCategory(CHANNEL_DAILY.equals(channelId)
                ? Notification.CATEGORY_REMINDER : Notification.CATEGORY_SOCIAL)
            .setVisibility(Notification.VISIBILITY_PRIVATE).setShowWhen(true).build();
        try {
            c.getSystemService(NotificationManager.class).notify(id, n);
            return true;
        } catch (RuntimeException e) { return false; }
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(BRIDGE_PREFS, Context.MODE_PRIVATE);
    }
}
