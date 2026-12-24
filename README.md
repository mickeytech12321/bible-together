# Bible Together
Read together. Grow together.

Bilingual English/Arabic Coptic Orthodox Bible-reading PWA for groups of friends, built with React, Vite, TypeScript, Supabase, Tailwind, TanStack Query, Dexie and vite-plugin-pwa. Dark/light/system appearance and RTL are supported. There is also a standalone Android APK bundling the same web app (see android/README.md).

## Current status (2026-12-24)
Version **2.4.0**, shipped to production on 2026-12-23: daily calendar/Synaxarium notifications with a chosen time (locally scheduled native notifications in the APK, awaiting a phone test; true Web Push is not built), the completed group reading journey with non-competitive progress and daily encouragement, and a Synaxarium of 121 commemorations on 114 of 365 days with original EN/AR summaries. Guest-first mode and verse sharing are still unbuilt. See docs/implementation-status.md for the full current state and docs/roadmap-v2.2-v2.4.md for what shipped under each version.

## Run locally
1. Copy .env.example to .env.local and enter the isolated project's URL and publishable key only.
2. Run `npm ci`, then `npm run dev`.
3. Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`. For browser QA, install Playwright Chromium with `npx playwright install chromium`, then run `npm run test:e2e` (or set `BT_CHROMIUM_PATH` to an installed Chromium). Set `BT_E2E_URL` to test an existing deployment. In a restricted local CI environment, `BT_E2E_API_BRIDGE=1` uses curl with the configured HTTPS trust to forward only public Bible GET requests against real Supabase content; it is not a production feature or a mock.

## Database and deployment
For a new isolated Supabase project apply the SQL migrations in filename order. The original profile migration was applied via the management API under version 20261218172337, while the Git filename has the earlier generated timestamp. Never blindly reapply or repair history on an existing project. The subsequent migration filenames match the development database versions. See docs/bible-content.md for licensed text import. Run tests/rls.sql as database administrator in an isolated development project; it uses synthetic fixtures and rolls back.

In Vercel import this private repo, select Vite, output dist, build npm run build, and set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY for Preview and Production (as of 2026-12-24 both point at the same Supabase project, `tcqhxcivhomxqgpzjsxy` — see Known limitations). SPA rewrites are included. Test preview before promoting, remembering preview writes reach the production database. Configure Supabase Auth Site URL and explicit allowed redirect URLs for the selected HTTPS preview hostname and /onboarding and /auth/reset-password; for production, use the approved production hostname only. Review SMTP/email delivery before launch. Approved production URL: https://bible-together-by-m1ckey.vercel.app. Preserve unrelated projects and backup existing data before schema changes. Use platform-managed backups or scheduled encrypted database exports, and test restore to an isolated project.

## Known limitations
Read docs/implementation-status.md. Production and preview currently share one Supabase project (`tcqhxcivhomxqgpzjsxy`), so a preview deployment is not isolated from production data; separation is still pending. The project contains 71,238 rights-cleared Arabic and English verse records; see docs/bible-content.md. Arabic Prayer of Manasseh is unavailable pending rights clearance, licensed Arabic audio streaming and the full Synaxarium/Katameros text await rights agreements (docs/synaxarium-sources.md), and the CI workflow cannot be added until the GitHub App is granted workflows permission. Parallel columns retain separate reference numbering until verified verse mapping exists. Never place service role secrets in Vite environment variables.
