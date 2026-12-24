# Implementation status — V2.4.0 in production (updated 2026-12-24)

Current release: **V2.4.0** (`package.json` version 2.4.0), shipped to
production on 2026-12-23 at https://bible-together-by-m1ckey.vercel.app.
This page supersedes the 20 December 2026 status that previously stood
here; that day's testing record is kept in docs/testing-v2.1.0.md.

## What V2.4.0 shipped (2026-12-23)

V2.4.0 was a web-first batch, **not** the guest-first/sharing release
originally planned under that number (see docs/roadmap-v2.2-v2.4.md —
guest-first and sharing are still unbuilt). It contains:

- Daily calendar / Synaxarium notifications with a user-chosen time
  (default 8am): Coptic date, feast/fast, Synaxarium commemoration and
  the day's Gospel. On the web these arrive while the app is open or on
  open — true Web Push (VAPID keys + a sender) is **not built**. In the
  Android APK the daily notification is scheduled locally on the phone
  (AlarmManager, 30 days ahead, renewed on app open, no Firebase); it
  is **awaiting Mickey's phone test** before it is called verified on a
  real device.
- Completed group reading journey: create/share, daily plan, offline
  completion sync, members' progress shown non-competitively (join
  order, never percent-sorted, no leaderboard) and a once-daily
  encouragement per member with notification.
- Synaxarium expanded to 121 commemorations on 114 of 365 days, all
  Coptic months covered, with short original EN/AR summaries. The full
  daily Synaxarium text is still not bundled — no safely open licensed
  dataset was found (docs/synaxarium-sources.md); the calendar links
  out to St-Takla for the full text.
- Calendar corrections with date-pinning tests (Nativity stays on
  7 January, Paramoun of the Theophany, Jonah / Lazarus Saturday /
  Thomas Sunday, upcoming fasts with start/end dates), a home "today
  in the Church calendar" card, and a notifications page with
  journey-progress and daily-calendar preferences.

Verified at ship time (2026-12-23): 106/106 unit tests, lint, build,
Android JVM tests, and production calendar content; signed-out access
to the notifications page redirects to login. Native phone
notifications remain unverified until Mickey's device checklist.

## Shipped before V2.4.0

- V1.1.0–V2.1.0 (auth/security, library/search, offline Bible and sync,
  Coptic calendar/Synaxarium/daily readings, group discussions and
  notifications, licensed English audio, standalone Android app,
  comprehensive testing) and V2.2.0 (Arabic-aware verse search, library
  JSON export/import) and V2.3.0 (structured daily readings, fasting
  guidance, Synaxarium expansion) all shipped on 2026-12-20 and were
  production-verified; see docs/testing-v2.1.0.md for that day's
  record. The Bible dataset is 71,238 rights-cleared Arabic and English
  verse records (docs/bible-content.md); Arabic Prayer of Manasseh is
  unavailable pending rights clearance.

## Backend and deployment reality

- Production and preview **share one Supabase project**
  (`tcqhxcivhomxqgpzjsxy`); preview/production separation is still
  pending a decision (free-plan project limit, Pro upgrade, or another
  org). Do not treat a preview deployment as isolated from production
  data.
- Auth hardening is applied (site URL and redirect allow list set,
  password minimum length 10, reauthentication on password change,
  security notification emails). Leaked-password protection and
  session timebox/inactivity limits are Supabase Pro-plan gated and
  remain off; Turnstile captcha still awaits keys.
- The CI workflow file is ready but cannot be added: the GitHub App
  installed on the repo cannot write `.github/workflows` files. CI is
  therefore **not running** on pushes.
- English chapter audio streams the freely licensed World English
  Bible from eBible.org. Arabic audio uses device text-to-speech plus
  an external link; licensed Arabic streaming still awaits a Faith
  Comes By Hearing / Digital Bible Platform agreement.
- The Android APK installs in place over the previous build (same
  signing certificate); a Play Store release still needs Mickey's own
  release keystore and `assetlinks.json`.

## Still open (as of 2026-12-24)

- Guest-first mode and verse sharing — unbuilt.
- Preview/production Supabase separation — undecided.
- True Web Push (VAPID + sender) — not built; web notifications work
  only while the app is open or on open.
- Licensed full Synaxarium/Katameros dataset and licensed Arabic audio
  — pending rights agreements; no text expansion until then.
- CI workflow — blocked by the GitHub App's workflows permission.
- Turnstile keys; Supabase Pro decision (leaked-password protection,
  session limits).
- Mickey's phone test of the V2.4.0 APK native notifications.
- Verified verse-to-verse alignment across editions requires a
  reviewed mapping dataset; parallel columns keep separate reference
  numbering until then. Never represent a chapter completion as proof
  of reading.
