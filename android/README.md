# Bible Together Android v1.0.0

A native Android shell for the existing bilingual Bible Together production site:
https://bible-together-by-m1ckey.vercel.app/

Package: `app.bibletogether.mobile`. Android 8.0+ (API 26), target Android 15 (API 35).
It preserves the live web app and its account/session storage in Android WebView;
the native toolbar opens a standalone reminder screen even when offline. First
load of the web app needs connectivity; previously cached PWA data use Android
WebView's web storage/service worker support. Native reminders do not depend on
the web process, a Supabase session, Web Push, or the network.

## Daily reminders
1. Open the APK and tap **Reminder**. Enable **Remind me every day**.
2. Tap the time, choose hour/minute, and select the notification language.
3. Save. Grant Android notification permission (Android 13+).
4. On Android 12+, tap **Allow precise reminders** if offered and grant the
   Alarms & reminders special access. Without it, Android may delay the
   inexact alarm. A permission decline does not cause a false exact-time claim.
5. Tap **Send test notification** to check the notification channel.
6. Close the app normally; the daily Android alarm continues to run. Tapping the
   notification opens the Bible library. A new time replaces the old schedule.

Alarms are local wall-clock one-shots, renewed on delivery, reboot, time-zone
or device-clock changes and app upgrade. A generation and per-day delivery
record reject stale and duplicate broadcasts. When exact notification timing is
allowed, a separate inexact fallback remains available if access is revoked.
The system is not guaranteed to deliver alerts after force-stop, in restrictive
OEM battery modes, when notifications are disabled, or before first unlock
after reboot. Android can delay inexact alarms. No persistent foreground service
or background network polling is used. Notification preferences are device-local.

## Security
Only the exact production HTTPS host runs in the WebView; other HTTP(S) links
open externally. No JavaScript bridge, file/content URL access, cleartext,
or WebView debugging. The native settings/receiver are not exported. The APK
contains no Supabase secrets. Existing production database data is not altered.
Email verification and recovery links may open in a separate browser; Android
verified App Links and full multi-account auth remain to be verified.

## Test and build
Requires Java 21 JDK (compiler + jar modules), Android SDK platform 35,
build-tools 35.0.0, zip, and the private signing keystore.
```bash
bash android/scripts/test.sh
export ANDROID_HOME=/path/to/android-sdk
export BT_ANDROID_KEYSTORE=/private/path/bible-together.p12
# Enter BT_ANDROID_STORE_PASS securely, without putting the value in commands or Git.
export BT_ANDROID_KEY_ALIAS=bible-together
bash android/scripts/build.sh
```
The signing material must never be committed or included in a source archive.
Keep the same signing key securely backed up to install future updates over
v1.0.0. Increase manifest versionCode and versionName for each release.

## Verified
- 15/15 JVM scheduling assertions, including DST gap/overlap, local time,
  duplicate/stale/early alarm rejection.
- Compiled Android resources/manifest, Java classes and DEX.
- APK aligned and verified with Android APK signing v2 and v3.
- Manifest inspection confirms notification/alarm/reboot permissions, API 26
  minimum, API 35 target, non-exported reminder components.

Physical-device validation remains pending: permission prompts, actual
notification posting at the configured time while backgrounded, exact-access
revocation, reboot/unlock, OEM battery policies, and device WebView auth/offline.
Test workflow: send a test notification, set a time 2 minutes ahead and close
the app normally, confirm one alert, update time and test again, reboot and
confirm daily scheduling. Do not use force-stop as a normal close test.
