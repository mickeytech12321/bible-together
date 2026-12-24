-- V2.6.0 Web Push readiness: subscription metadata + dedupe tracking.
-- Client subscribes only once VITE_VAPID_PUBLIC_KEY is configured and a
-- sender exists; until then this is inert.
alter table public.push_subscriptions
  add column if not exists lang text not null default 'en',
  add column if not exists user_agent text,
  add column if not exists updated_at timestamptz not null default now();
grant select on public.push_subscriptions to authenticated;
alter table public.notifications
  add column if not exists pushed_at timestamptz;

notify pgrst, 'reload schema';
