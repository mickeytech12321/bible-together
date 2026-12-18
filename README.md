# Bible Together

Read together. Grow together.

A bilingual Arabic/English Coptic Orthodox Bible reading PWA for groups of friends.

## Status

Development foundation in progress. See `docs/implementation-status.md` for implemented and pending work.

## Stack

React, Vite, TypeScript, Tailwind CSS, Supabase, React Router, TanStack Query, i18next, Dexie, and vite-plugin-pwa.

## Local development

1. Copy `.env.example` to `.env.local`.
2. Fill in the Supabase project URL and publishable key.
3. Run `npm ci` and `npm run dev`.

Never put a Supabase service-role key in the frontend.
