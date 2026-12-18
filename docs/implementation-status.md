# Implementation status

## Implemented
- Responsive React + Vite + TypeScript application shell and route navigation.
- Arabic/English UI copy, persisted language toggle and RTL/LTR layout.
- Dashboard, groups, journeys, Bible reader, reflections, notifications, settings and email auth screens.
- Supabase client uses only URL and publishable key.
- PWA manifest and service worker configuration.
- Profile foundation migration with RLS, applied and verified on isolated development project.
- Bible content unavailable state; no fabricated scripture.

## Pending / not verified
- Group and journey CRUD, invites, participants, progress, social content and notifications.
- Coptic Orthodox canon metadata and licensed translation import pipeline.
- IndexedDB offline queue and conflict-safe synchronization.
- Realtime authorization, push, storage policies and edge functions.
- Full tests and production build. Dependency installation was blocked by npm registry DNS; run npm ci, npm run typecheck, npm test and npm run build when network access is restored.
- Profile provisioning trigger and password recovery UI.

## Development Supabase
Project ref: tcqhxcivhomxqgpzjsxy; region eu-central-1; URL https://tcqhxcivhomxqgpzjsxy.supabase.co. Use .env.example. Never expose a service-role key in the browser.