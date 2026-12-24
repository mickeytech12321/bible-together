# Bible Together Android v2.4.0

A standalone native Android app for Bible Together. The full bilingual web app
is bundled inside the APK and served to the WebView from a local virtual
origin (`https://app.bibletogether.local`), so the app opens and reads offline
from first launch — no first-load network dependency. Accounts, groups,
journeys and sync talk to the same Supabase backend as the website; downloaded
Bible translations and the library sync queue work exactly as on the web.

Package: `app.bibletogether.mobile`. Android 8.0+ (API 26), target Android 15
(API 35), versionCode 26100. Deep links to
`https://bible-together-by-m1ckey.vercel.app/...` and `bibletogether://...`
open the matching screen in the app (`bibletogether://calendar`,
`bibletogether:///journeys/<id>`, `/notifications`, …). Native daily reminders
and the daily calendar notification do not depend on the web process, a
Supabase session, Web Push/Firebase, or the network — they are local
AlarmManager schedules fed by the web app through a JS bridge.

## Building

1. Build the web app first: `npm ci && npm run build` (with the production
   `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local`).
2. Set `ANDROID_HOME`, `BT_ANDROID_KEYSTORE`, `BT_ANDROID_STORE_PASS`
   (and optionally `BT_ANDROID_KEY_ALIAS`, `WEB_DIST`).
3. Run `bash android/scripts/build.sh`. It runs the JVM unit tests, bundles
   `dist/` into the APK assets with a Content-Security-Policy meta tag, and
   signs + verifies the APK.

For a Play Store release, use your own release keystore and add an
`assetlinks.json` (package + release SHA-256 fingerprint) at
`https://bible-together-by-m1ckey.vercel.app/.well-known/assetlinks.json`,
then set `android:autoVerify="true"` on the VIEW intent filter.

## Native notifications (JS bridge)

The bundled web app talks to Android through `window.BibleTogetherNative`
(string in / string out). It exists only inside the APK — feature-detect it:

```js
const native = window.BibleTogetherNative;
if (native?.isNative() === "true") { /* … */ }
```

| Method | Returns | Behaviour |
|---|---|---|
| `isNative()` | `"true"` | Bridge present (APK only). |
| `getNotificationPermission()` | `"granted" \| "denied" \| "default"` | `default` = never asked (Android 13+); before Android 13 it reflects the app notification toggle. |
| `requestNotificationPermission()` | state before the request | Shows the Android 13+ `POST_NOTIFICATIONS` prompt asynchronously; poll `getNotificationPermission()` afterwards. No-op when already granted / pre-13. |
| `showNotification(json)` | `"true"` if posted | `{id?, title, body, url}` — posts a real phone notification now on the **updates** channel (journey/social). Same `id` replaces the previous notification. Tap opens `url` in the app. |
| `scheduleDaily(json)` | `"true"` if stored + armed | `{time: "HH:MM", lang: "en"\|"ar", items: [{date: "YYYY-MM-DD", title, body, url}]}` — stores the items on-device and arms a daily alarm at `time` (device wall clock). Re-calling replaces time/language/items; send fresh items whenever the app runs. |
| `cancelDaily()` | `"true"` | Cancels the daily calendar alarm and clears stored items. |

`url` must be a local relative path (`/calendar`, `/notifications`,
`/journeys/<id>`); anything else (absolute/protocol-relative URLs, backslashes)
falls back to `/notifications` (updates) or `/calendar` (daily). Malformed
JSON returns `"false"` and changes nothing. Titles/bodies are capped
(200/1000 chars), items at 400 days, one item per date (last wins).

### Daily calendar flow
1. Web app (user opted in) calls `requestNotificationPermission()`, then
   `scheduleDaily(...)` with upcoming days' Synaxarium/feasts/readings content.
2. At the chosen time the alarm fires — app closed, offline, signed out, all
   fine — and posts that date's item on the **daily_calendar** channel.
   Tap opens the item's `url` (usually `/calendar`).
3. If that date has no stored item (items exhausted / never sent), a generic
   EN/AR "Today in the Church calendar" notification is posted instead, so
   the daily rhythm never silently stops. The next day is re-armed either way.
4. The schedule survives reboot, app upgrade, time-zone and clock changes
   (re-armed by the same receiver as the reading reminder). Exact alarm when
   the Alarms & reminders access is granted, inexact backup otherwise.
5. The native **Reminder** screen shows the daily calendar status (time,
   language, days of content ready); it is managed from the web app's
   notification settings, not edited natively.

Permission steps for the user: allow notifications when prompted (Android
13+), optionally grant **Alarms & reminders** precise access for exact timing,
and keep the `daily_calendar` / `updates` channels enabled in Android
notification settings. Honest limits: force-stopping the app, restrictive OEM
battery modes, disabled notifications/channels, or a locked device before
first unlock after reboot can prevent or delay delivery; inexact alarms may
be delayed by Android. There is no Firebase/FCM — nothing is pushed from a
server, so journey/social notifications appear only while the app is running
(or when it next syncs), unlike the locally scheduled daily notification.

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
Only the bundled local origin runs in the WebView; production-site links are
mapped to the same screen locally, other HTTP(S) links open externally, and
remote subframes are blocked — so the `BibleTogetherNative` JS bridge is
reachable only by the bundled app, never by a remote page. Bridge payloads are
validated natively (local paths only, size caps). No file/content URL access, cleartext,
or WebView debugging. The native settings/receiver are not exported. The APK
contains no Supabase secrets. Existing production database data is not altered.
Email verification and recovery links may open in a separate browser; Android
verified App Links and full multi-account auth remain to be verified.

## Test and build
Requires a JDK with compiler + jar modules (17 or 21 both work; set
`JAVA_HOME` or put `java` on PATH), Android SDK platform 35,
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

> Signing continuity (v2.4.0): _placeholder — coordinator to fill in which
> keystore signs the v2.4.0 APK and whether it installs over the previous
> test APK (`build/Bible-Together-v2.0.0-test.apk`, temporary test key) or
> requires uninstall/reinstall. Do not commit the keystore or its password._

## Verified
- 15/15 JVM scheduling assertions, including DST gap/overlap, local time,
  duplicate/stale/early alarm rejection; 44/44 bridge-payload assertions
  (URL validation, payload parsing/dedupe, fallback, next-alarm).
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


## Signing secrets (GitHub Actions)

The APK is built by `.github/workflows/build-apk.yml` (manual dispatch).
Signing material lives only in GitHub Actions repository secrets, never in
the repo: `ANDROID_KEYSTORE_BASE64` (PKCS12 keystore, base64),
`ANDROID_KEYSTORE_PASSWORD`, alias `bible-together` (also stored as
`ANDROID_KEY_ALIAS`). Web build secrets: `VITE_SUPABASE_URL`,
`VITE_SUPABASE_PUBLISHABLE_KEY`. Any maintainer/AI can rebuild by running
the workflow; secret values cannot be read back from GitHub, so keep an
offline backup of the keystore + password. This key replaced the old test
key whose password was never recorded, so v2.6.1 requires uninstalling the
old APK once before installing.
