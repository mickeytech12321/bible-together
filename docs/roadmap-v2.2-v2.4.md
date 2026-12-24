# Bible Together Roadmap — V2.2.0 to V2.4.0

Defined 2026-12-20 after the original roadmap (V1.1.0–V2.1.0) shipped.
Status updated 2026-12-24: all three versions below have shipped, but
V2.4.0 shipped as a different batch than planned (see its section).
The vision is unchanged: spiritual growth without competitive rankings.

## V2.2.0 — Search and library depth — shipped 2026-12-20
- Arabic-aware verse search: diacritic-insensitive, alef/ya/ta-marbuta
  normalization on both the query and the text, backed by a trigram index;
  canonical-order results across the Coptic canon.
- Personal library export/import: download bookmarks, highlights and notes
  as JSON; import them back (duplicates skipped) — your library is yours.

## V2.3.0 — Daily readings and Synaxarium depth — shipped 2026-12-20
- Expanded Synaxarium commemorations (more days covered, EN/AR).
- Structured daily readings: psalm and gospel suggestions for Vespers,
  Matins and Liturgy by day type, alongside the Katameros link.
- Fasting guidance notes for each fast (what is customary, with care not to
  present guidance as medical advice).

## V2.4.0 — shipped 2026-12-23 as a web-first batch (not guest-first)
What actually shipped under V2.4.0:

- Daily calendar / Synaxarium notifications with a user-chosen time
  (web while open/on open; locally scheduled native notifications in
  the Android APK, awaiting Mickey's phone test).
- Completed group reading journey with non-competitive members'
  progress and once-daily encouragement.
- Synaxarium at 121 commemorations on 114 of 365 days (original EN/AR
  summaries; full text still pending a licensed dataset).
- Calendar corrections with date-pinning tests.

The originally planned V2.4.0 scope below is **still unbuilt** and has
not been assigned to a new version yet:

- Guests can bookmark, highlight and take notes locally; signing in imports
  them into the account library.
- Share a verse as a designed image or text.
- Bookmark collections (simple named lists).

## Carried decisions (outside version scope, still open 2026-12-24)
- Preview/production Supabase separation (both currently share project
  `tcqhxcivhomxqgpzjsxy`).
- CI workflow (blocked: the GitHub App cannot write
  `.github/workflows` files).
- Turnstile captcha (needs keys), Supabase Pro for leaked-password
  protection and session limits.
- True Web Push (VAPID keys + sender) — web notifications currently
  work only while the app is open or on open.
- Licensed Arabic audio streaming (Faith Comes By Hearing agreement)
  and a licensed full Synaxarium/Katameros dataset.
- Android release keystore + Play Store listing.
