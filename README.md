# Bible Together
Read together. Grow together.

Bilingual English/Arabic Coptic Orthodox Bible-reading PWA for groups of friends, built with React, Vite, TypeScript, Supabase, Tailwind, TanStack Query, Dexie and vite-plugin-pwa. Dark/light/system appearance and RTL are supported.

## Run locally
1. Copy .env.example to .env.local and enter the isolated project's URL and publishable key only.
2. Run `npm ci`, then `npm run dev`.
3. Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`. For browser QA, install Playwright Chromium with `npx playwright install chromium`, then run `npm run test:e2e` (or set `BT_CHROMIUM_PATH` to an installed Chromium). Set `BT_E2E_URL` to test an existing deployment. In a restricted local CI environment, `BT_E2E_API_BRIDGE=1` uses curl with the configured HTTPS trust to forward only public Bible GET requests against real Supabase content; it is not a production feature or a mock.

## Database and deployment
For a new isolated Supabase project apply the SQL migrations in filename order. The original profile migration was applied via the management API under version 20261218172337, while the Git filename has the earlier generated timestamp. Never blindly reapply or repair history on an existing project. The subsequent migration filenames match the development database versions. See docs/bible-content.md for licensed text import. Run tests/rls.sql as database administrator in an isolated development project; it uses synthetic fixtures and rolls back.

In Vercel import this private repo, select Vite, output dist, build npm run build, and set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY for Preview and Production. SPA rewrites are included. Test preview before promoting. Configure Supabase Auth Site URL and explicit allowed redirect URLs for the selected HTTPS preview hostname and /onboarding and /auth/reset-password; for production, use the approved production hostname only. Review SMTP/email delivery before launch. Approved production URL: https://bible-together-by-m1ckey.vercel.app. Preserve unrelated projects and backup existing data before schema changes. Use platform-managed backups or scheduled encrypted database exports, and test restore to an isolated project.

## Known limitations
Read docs/implementation-status.md. The isolated project contains 71,238 rights-cleared Arabic and English verse records; see docs/bible-content.md. Arabic Prayer of Manasseh is unavailable pending rights clearance. Parallel columns retain separate reference numbering until verified verse mapping exists. Never place service role secrets in Vite environment variables.
