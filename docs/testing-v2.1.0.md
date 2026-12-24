# Bible Together V2.1.0 — Comprehensive Testing Report

Date: 2026-12-20. Scope: integration, security and regression testing across
V1.1.0–V2.0.0 (web + Android).

> Historical record, kept as written. It no longer describes the current
> release: V2.2.0 and V2.3.0 shipped later on 2026-12-20 and V2.4.0
> shipped to production on 2026-12-23 (106/106 unit tests, lint, build
> and Android JVM tests verified at ship time; APK native notifications
> still await Mickey's phone test). Current state as of 2026-12-24 is
> in docs/implementation-status.md.

## Automated suites

| Suite | Result |
| --- | --- |
| Unit tests (Vitest, 11 files) | 58 passed |
| Playwright e2e, local build (desktop + mobile) | 24 passed |
| Black-box suite against production | 22 passed |
| Android JVM tests (ReminderTime, AssetPaths) | passed |
| Lint (ESLint) + typecheck/build | clean |

Unit coverage areas: edition selection, library helpers and offline queue
merges, friendly-error mapping, Coptic calendar math (conversions, Pascha
2025–2027, fast boundaries, leap-year Nasie), discussion sorting and
notification preferences, audio map (1,189 chapters) and TTS voice picking,
auth return-path safety, offline cache merging.

## Security testing

Two disposable production accounts (created for the test, deleted afterwards)
verified row-level security end to end — 19/19 checks passed:

- A user cannot read, edit, or insert another user's bookmarks, notes,
  profile (without a shared group), or notifications.
- A non-member cannot post reflections into a group; a non-manager cannot
  pin reflections through the RPC.
- Anonymous access is denied (401) on library and profile tables while
  public Bible text remains readable.
- `delete_my_account` is blocked while the user owns a group and succeeds
  afterwards; the deleted account can no longer sign in.

Other checks:

- Supabase security advisors: one remaining lint —
  `auth_leaked_password_protection` (Pro-plan gated, tracked separately).
- Production security headers verified: CSP (including `media-src` for the
  licensed audio host), HSTS, X-Content-Type-Options, X-Frame-Options,
  Referrer-Policy, Permissions-Policy, COOP.
- No unhinted `profiles(*)` embeds remain in the codebase (the V1.1.0
  PGRST201 regression guard).
- Direct dependencies checked against the OSV vulnerability database:
  0 known vulnerabilities across 13 production dependencies.
  (`npm audit` itself is blocked by this environment's registry policy;
  OSV was used instead.)

## Integration testing (production, signed in)

Consolidated pass over dashboard, reflections (publish, comment, reaction,
pin/unpin), notifications preferences, group discussions and activity,
journeys, reader library cycle (bookmark/highlight/note create + remove),
search, offline downloads page, and the Coptic calendar — all passed on
2026-12-20. The test reflection was removed server-side afterwards because
the Delete button's native confirmation dialog cannot be driven by browser
automation (the same known limitation as V1.5.0).

## Known limitations carried forward

- Preview deployments still share the production Supabase backend
  (separation pending a separate decision).
- CI workflow file exists but cannot be pushed until the GitHub App is
  granted workflows permission.
- Turnstile captcha awaits keys; leaked-password protection and session
  limits await a Supabase Pro upgrade.
- The reflection Delete button's native confirmation dialog cannot be
  exercised by browser automation; the underlying permissions are covered
  by the RLS checks above.
- Android release signing awaits the owner's release keystore; the shipped
  test APK uses a temporary test key.
