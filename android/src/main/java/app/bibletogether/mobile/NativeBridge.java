package app.bibletogether.mobile;

import android.content.Context;
import android.webkit.JavascriptInterface;
import java.lang.ref.WeakReference;

/**
 * window.BibleTogetherNative — the only JavaScript bridge, exposed solely to
 * the bundled local origin (https://app.bibletogether.local): MainActivity
 * keeps every remote page out of the WebView, so no remote script can reach
 * this object. String in / string out, per the web contract:
 *
 *   isNative()                       -> "true"
 *   getNotificationPermission()      -> "granted" | "denied" | "default"
 *   requestNotificationPermission()  -> state before the request; the system
 *                                       prompt (API 33+) is shown async
 *   showNotification(json)           -> "true" if posted now, else "false"
 *      {id?: number|string, title, body, url}   url = local path, e.g. "/journeys/3"
 *   scheduleDaily(json)              -> "true" if stored + alarm armed
 *      {time: "HH:MM", lang: "en"|"ar", items: [{date, title, body, url}]}
 *   cancelDaily()                    -> "true"
 *
 * Malformed payloads return "false" and change nothing. Methods run on the
 * WebView bridge thread; only the permission prompt hops to the UI thread.
 */
public final class NativeBridge {
    private final WeakReference<MainActivity> activity;
    private final Context app;

    NativeBridge(MainActivity activity) {
        this.activity = new WeakReference<>(activity);
        this.app = activity.getApplicationContext();
    }

    @JavascriptInterface
    public String isNative() { return "true"; }

    @JavascriptInterface
    public String getNotificationPermission() {
        return NotificationPoster.permissionState(app);
    }

    @JavascriptInterface
    public String requestNotificationPermission() {
        String state = NotificationPoster.permissionState(app);
        MainActivity a = activity.get();
        if (a != null) a.runOnUiThread(a::requestNotificationPermissionFromBridge);
        return state;
    }

    @JavascriptInterface
    public String showNotification(String json) {
        BridgePayload.ShowRequest req = BridgePayload.parseShow(json);
        if (req == null) return "false";
        boolean posted = NotificationPoster.post(app, NotificationPoster.CHANNEL_UPDATES,
            BridgePayload.notificationId(req.id), req.title, req.body, req.path);
        return posted ? "true" : "false";
    }

    @JavascriptInterface
    public String scheduleDaily(String json) {
        BridgePayload.DailyRequest req = BridgePayload.parseDaily(json);
        if (req == null) return "false";
        new DailyScheduleStore(app).save(req);
        return DailyScheduler.scheduleFresh(app) ? "true" : "false";
    }

    @JavascriptInterface
    public String cancelDaily() {
        DailyScheduler.cancel(app);
        return "true";
    }
}
