# Bible Together Roadmap — V2.2.0 to V2.4.0

Defined 2026-12-20 after the original roadmap (V1.1.0–V2.1.0) shipped.
The vision is unchanged: spiritual growth without competitive rankings.

## V2.2.0 — Search and library depth
- Arabic-aware verse search: diacritic-insensitive, alef/ya/ta-marbuta
  normalization on both the query and the text, backed by a trigram index;
  canonical-order results across the Coptic canon.
- Personal library export/import: download bookmarks, highlights and notes
  as JSON; import them back (duplicates skipped) — your library is yours.

## V2.3.0 — Daily readings and Synaxarium depth
- Expanded Synaxarium commemorations (more days covered, EN/AR).
- Structured daily readings: psalm and gospel suggestions for Vespers,
  Matins and Liturgy by day type, alongside the Katameros link.
- Fasting guidance notes for each fast (what is customary, with care not to
  present guidance as medical advice).

## V2.4.0 — Guest-first and sharing
- Guests can bookmark, highlight and take notes locally; signing in imports
  them into the account library.
- Share a verse as a designed image or text.
- Bookmark collections (simple named lists).

## Carried decisions (outside version scope)
- Preview/production Supabase separation.
- CI workflow (needs GitHub workflows permission).
- Turnstile captcha (needs keys), Supabase Pro for leaked-password
  protection and session limits.
- Licensed Arabic audio streaming (Faith Comes By Hearing agreement).
- Android release keystore + Play Store listing.
