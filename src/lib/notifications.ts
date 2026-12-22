// Web notifications for Bible Together.
//
// Honest limits (read before promising more):
// - This module uses the browser Notification API only. A notification can be
//   shown while the app/PWA is open (or recently open, via the service worker
//   registration). It cannot wake a closed browser.
// - True Web Push (delivery while the app is closed) needs VAPID server keys
//   plus a push sender service that reads `push_subscriptions` and sends to
//   each endpoint. The table exists, but there is no sender and no VAPID keys
//   are available to this build, so no credentials are invented here. The
//   service worker (src/sw.ts) already has a `push` handler ready for the day
//   a sender exists; remaining steps are listed in the worker report.
// - The daily calendar reminder below is a client-side timer: it fires while
//   the app is open, and catches up once on open if today's time has passed.
//   Background tabs throttle timers, so we re-check on visibilitychange.
//   On Android the native bridge (src/lib/nativeBridge.ts) schedules real
//   OS notifications instead.
import {dailyCalendarContent} from './dailyCalendar';
import type {Lang} from './preferences';

export type NotificationKind =
  | 'comment' | 'reaction' | 'mention' | 'reflection_new' | 'reflection_published'
  | 'journey_started' | 'journey_paused' | 'journey_active' | 'journey_completed'
  | 'chapter_completed' | 'book_completed'
  | 'journey_progress' | 'journey_milestone' | 'journey_member_finished'
  | 'journey_encouragement' | 'daily_calendar';

export interface NotificationMetadata {
  scheduled_date?: string;
  pct?: number;
  done?: number;
  total?: number;
  url?: string;
  [key: string]: unknown;
}

export interface NotificationRow {
  id: string;
  user_id?: string;
  kind: string;
  created_at: string;
  read_at: string | null;
  group_id?: string | null;
  reflection_id?: string | null;
  journey_id?: string | null;
  actor_id?: string | null;
  chapter_id?: string | null;
  metadata?: NotificationMetadata | null;
  dedupe_key?: string | null;
}

/** notification_prefs jsonb, extended. Unknown keys are preserved on save. */
export interface NotificationPrefsExt {
  comments?: boolean;
  reactions?: boolean;
  mentions?: boolean;
  reflections?: boolean;
  journeys?: boolean;
  journeyProgress?: boolean;
  dailyCalendar?: boolean;
  /** 'HH:MM' local time for the daily calendar reminder. */
  dailyTime?: string;
  [key: string]: unknown;
}

export type BoolPrefKey =
  | 'comments' | 'reactions' | 'mentions' | 'reflections' | 'journeys'
  | 'journeyProgress' | 'dailyCalendar';

export const DEFAULT_DAILY_TIME = '08:00';
export const DAILY_STORAGE_KEY = 'bt-last-daily-notification-date';

/** Validate an 'HH:MM' string; anything else falls back to the default. */
export function normalizeDailyTime(value: unknown): string {
  if (typeof value === 'string') {
    const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
    if (m) return `${m[1]}:${m[2]}`;
  }
  return DEFAULT_DAILY_TIME;
}

/** Boolean prefs default to true (matches data.ts prefEnabled semantics). */
export function prefBool(prefs: NotificationPrefsExt | null | undefined, key: BoolPrefKey): boolean {
  return prefs?.[key] !== false;
}

export interface ResolvedPrefs {
  comments: boolean; reactions: boolean; mentions: boolean; reflections: boolean;
  journeys: boolean; journeyProgress: boolean; dailyCalendar: boolean; dailyTime: string;
}

export function resolvePrefs(prefs: NotificationPrefsExt | null | undefined): ResolvedPrefs {
  return {
    comments: prefBool(prefs, 'comments'),
    reactions: prefBool(prefs, 'reactions'),
    mentions: prefBool(prefs, 'mentions'),
    reflections: prefBool(prefs, 'reflections'),
    journeys: prefBool(prefs, 'journeys'),
    journeyProgress: prefBool(prefs, 'journeyProgress'),
    dailyCalendar: prefBool(prefs, 'dailyCalendar'),
    dailyTime: normalizeDailyTime(prefs?.dailyTime),
  };
}

/** Merge a patch into stored prefs, preserving keys this build doesn't know. */
export function mergePrefs(
  existing: NotificationPrefsExt | null | undefined,
  patch: Partial<NotificationPrefsExt>,
): NotificationPrefsExt {
  const next: NotificationPrefsExt = {...(existing || {}), ...patch};
  if ('dailyTime' in patch) next.dailyTime = normalizeDailyTime(patch.dailyTime);
  return next;
}

export interface NotificationText { title: string; body: string; url: string }

function rowUrl(row: NotificationRow): string {
  const metaUrl = row.metadata?.url;
  if (typeof metaUrl === 'string' && metaUrl.startsWith('/')) return metaUrl;
  if (row.kind === 'daily_calendar') return '/calendar';
  if (row.reflection_id) return '/reflections/' + row.reflection_id;
  if (row.journey_id) return '/journeys/' + row.journey_id;
  if (row.chapter_id) return '/read/' + row.chapter_id;
  if (row.group_id) return '/groups/' + row.group_id;
  return '/notifications';
}

function progressDetail(row: NotificationRow, lang: Lang): string {
  const m = row.metadata || {};
  const parts: string[] = [];
  if (typeof m.done === 'number' && typeof m.total === 'number' && m.total > 0) {
    parts.push(lang === 'ar' ? `${m.done} من ${m.total}` : `${m.done} of ${m.total}`);
  }
  if (typeof m.pct === 'number') parts.push(`${Math.round(m.pct)}%`);
  if (row.chapter_id) parts.push(row.chapter_id);
  if (typeof m.scheduled_date === 'string' && m.scheduled_date) parts.push(m.scheduled_date);
  return parts.join(' · ');
}

/**
 * Human text for every notification kind, EN/AR.
 * `actorName` is the display name of row.actor_id when the caller resolved it.
 */
export function notificationText(
  row: NotificationRow,
  lang: Lang,
  actorName?: string | null,
): NotificationText {
  const ar = lang === 'ar';
  const name = actorName?.trim() || (ar ? 'عضو' : 'A member');
  const hasActor = !!actorName?.trim();
  const detail = progressDetail(row, lang);
  const withDetail = (body: string) => (detail ? `${body} (${detail})` : body);
  const url = rowUrl(row);
  const make = (title: string, body: string): NotificationText => ({title, body, url});

  switch (row.kind) {
    case 'comment':
      return make(
        ar ? 'تعليق جديد' : 'New comment',
        hasActor
          ? (ar ? `علّق ${name} على تأملك.` : `${name} commented on your reflection.`)
          : (ar ? 'تعليق جديد على تأملك.' : 'New comment on your reflection.'),
      );
    case 'reaction':
      return make(
        ar ? 'تشجيع جديد' : 'New encouragement',
        hasActor
          ? (ar ? `شجّعك ${name}.` : `${name} encouraged you.`)
          : (ar ? 'تلقيت تشجيعًا جديدًا.' : 'You received a new encouragement.'),
      );
    case 'mention':
      return make(
        ar ? 'تمت الإشارة إليك' : 'You were mentioned',
        hasActor
          ? (ar ? `أشار إليك ${name}.` : `${name} mentioned you.`)
          : (ar ? 'أشار إليك أحد الأعضاء.' : 'A member mentioned you.'),
      );
    case 'reflection_new':
    case 'reflection_published':
      return make(
        ar ? 'تأمل جديد' : 'New reflection',
        hasActor
          ? (ar ? `شارك ${name} تأملًا جديدًا في مجموعتك.` : `${name} shared a new reflection in your group.`)
          : (ar ? 'تأمل جديد في مجموعتك.' : 'New reflection in your group.'),
      );
    case 'journey_started':
      return make(
        ar ? 'بدأت رحلة جديدة' : 'Journey started',
        withDetail(ar ? 'بدأت رحلة قراءة جديدة في مجموعتك.' : 'A new reading journey started in your group.'),
      );
    case 'journey_paused':
      return make(
        ar ? 'توقفت الرحلة مؤقتًا' : 'Journey paused',
        withDetail(ar ? 'توقفت رحلة القراءة مؤقتًا.' : 'The reading journey was paused.'),
      );
    case 'journey_active':
      return make(
        ar ? 'استؤنفت الرحلة' : 'Journey resumed',
        withDetail(ar ? 'استؤنفت رحلة القراءة. أكمل من حيث توقفت.' : 'The reading journey resumed. Pick up where you left off.'),
      );
    case 'journey_completed':
      return make(
        ar ? 'انتهت الرحلة' : 'Journey finished',
        withDetail(ar ? 'أكملت مجموعتك رحلة القراءة. أحسنتم!' : 'Your group finished the reading journey. Well done!'),
      );
    case 'chapter_completed':
      return make(
        ar ? 'اكتمل إصحاح' : 'Chapter complete',
        withDetail(hasActor
          ? (ar ? `سجّل ${name} إكمال إصحاح.` : `${name} marked a chapter complete.`)
          : (ar ? 'سجّلت إكمال إصحاح.' : 'A chapter was marked complete.')),
      );
    case 'book_completed':
      return make(
        ar ? 'اكتمل سفر' : 'Book complete',
        withDetail(hasActor
          ? (ar ? `أكمل ${name} سفرًا كاملًا.` : `${name} completed a whole book.`)
          : (ar ? 'اكتمل سفر كامل.' : 'A whole book was completed.')),
      );
    case 'journey_progress':
      return make(
        ar ? 'تقدم في الرحلة' : 'Journey progress',
        withDetail(hasActor
          ? (ar ? `أحرز ${name} تقدمًا في رحلة القراءة.` : `${name} made progress in the reading journey.`)
          : (ar ? 'هناك تقدم جديد في رحلة القراءة.' : 'There is new progress in the reading journey.')),
      );
    case 'journey_milestone':
      return make(
        ar ? 'إنجاز في الرحلة' : 'Journey milestone',
        withDetail(hasActor
          ? (ar ? `وصل ${name} إلى محطة جديدة في الرحلة.` : `${name} reached a new milestone in the journey.`)
          : (ar ? 'وصلت الرحلة إلى محطة جديدة.' : 'The journey reached a new milestone.')),
      );
    case 'journey_member_finished':
      return make(
        ar ? 'عضو أنهى الرحلة' : 'Member finished',
        withDetail(hasActor
          ? (ar ? `أنهى ${name} رحلة القراءة بالكامل.` : `${name} finished the whole reading journey.`)
          : (ar ? 'أنهى أحد الأعضاء رحلة القراءة بالكامل.' : 'A member finished the whole reading journey.')),
      );
    case 'journey_encouragement':
      return make(
        ar ? 'كلمة تشجيع' : 'Encouragement',
        hasActor
          ? (ar ? `أرسل لك ${name} كلمة تشجيع. واصل القراءة!` : `${name} sent you encouragement. Keep reading!`)
          : (ar ? 'أرسل لك أحد الأعضاء كلمة تشجيع. واصل القراءة!' : 'A member sent you encouragement. Keep reading!'),
      );
    case 'daily_calendar':
      return make(
        ar ? 'تقويم اليوم' : "Today's calendar",
        withDetail(ar
          ? 'افتح تقويم اليوم: الأعياد والأصوام وقراءات اليوم.'
          : "Open today's calendar: feasts, fasts and today's readings."),
      );
    default:
      return make(
        ar ? 'إشعار جديد' : 'New notification',
        withDetail(ar ? 'لديك إشعار جديد في Bible Together.' : 'You have a new notification in Bible Together.'),
      );
  }
}

// ---------------------------------------------------------------------------
// Daily reminder timing (pure helpers, unit-tested)
// ---------------------------------------------------------------------------

/** Local 'YYYY-MM-DD' key (not UTC — the reminder is a local-time promise). */
export function localDateKey(d: Date): string {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function atTime(day: Date, dailyTime: string): Date {
  const [h, m] = normalizeDailyTime(dailyTime).split(':').map(Number);
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d;
}

/** Next moment strictly after `now` at which the daily reminder should fire. */
export function nextDailyAt(now: Date, dailyTime: string): Date {
  const today = atTime(now, dailyTime);
  if (today.getTime() > now.getTime()) return today;
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow;
}

export function nextDailyDelayMs(now: Date, dailyTime: string): number {
  return Math.max(0, nextDailyAt(now, dailyTime).getTime() - now.getTime());
}

/**
 * Catch-up rule for app open: today's time has passed and we have not shown
 * today's reminder yet (dedupe by local date key in localStorage).
 */
export function isDailyDue(now: Date, dailyTime: string, lastShownDateKey: string | null): boolean {
  if (lastShownDateKey === localDateKey(now)) return false;
  return now.getTime() >= atTime(now, dailyTime).getTime();
}

function readLastDaily(): string | null {
  try { return localStorage.getItem(DAILY_STORAGE_KEY); } catch { return null; }
}
function writeLastDaily(key: string): void {
  try { localStorage.setItem(DAILY_STORAGE_KEY, key); } catch { /* private mode */ }
}

// ---------------------------------------------------------------------------
// Browser Notification API
// ---------------------------------------------------------------------------

export type PermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export function browserNotificationPermission(): PermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function ensureBrowserPermission(): Promise<PermissionState> {
  if (browserNotificationPermission() === 'unsupported') return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/**
 * Show a browser notification. Prefers the service-worker registration (so the
 * SW notificationclick handler can focus/open `url`); falls back to the plain
 * Notification constructor. Returns false when permission is not granted or
 * notifications are unsupported — never throws.
 */
export async function showBrowserNotification(
  title: string,
  body: string,
  url = '/notifications',
  tag?: string,
): Promise<boolean> {
  if (browserNotificationPermission() !== 'granted') return false;
  const options: NotificationOptions = {
    body,
    icon: '/pwa-192.svg',
    badge: '/pwa-192.svg',
    tag: tag || undefined,
    data: {url},
  };
  try {
    if ('serviceWorker' in navigator) {
      // serviceWorker.ready never resolves when no SW is registered (dev),
      // so race it against a short timeout and fall through to the fallback.
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
      ]);
      if (reg) {
        await reg.showNotification(title, options);
        return true;
      }
    }
  } catch { /* fall through to constructor */ }
  try {
    const n = new Notification(title, options);
    n.onclick = () => {
      try { window.focus(); } catch { /* noop */ }
      window.location.assign(url);
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

/** Convenience for the realtime wiring: row -> browser notification. */
export async function showBrowserNotificationForRow(
  row: NotificationRow,
  lang: Lang,
  actorName?: string | null,
): Promise<boolean> {
  const text = notificationText(row, lang, actorName);
  return showBrowserNotification(text.title, text.body, text.url, row.dedupe_key || row.id);
}

// ---------------------------------------------------------------------------
// Client-side daily scheduling while the app is open
// ---------------------------------------------------------------------------

let dailyTimer: ReturnType<typeof setTimeout> | null = null;
let dailyVisibilityHandler: (() => void) | null = null;

export function cancelDailyWhileOpen(): void {
  if (dailyTimer !== null) { clearTimeout(dailyTimer); dailyTimer = null; }
  if (dailyVisibilityHandler && typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', dailyVisibilityHandler);
    dailyVisibilityHandler = null;
  }
}

async function fireDaily(lang: Lang): Promise<void> {
  const now = new Date();
  const key = localDateKey(now);
  if (readLastDaily() === key) return;
  let title: string, body: string, url = '/calendar';
  try {
    const content = dailyCalendarContent(now, lang) as {title: string; body: string; url?: string};
    title = content.title; body = content.body; url = content.url || url;
  } catch {
    const text = notificationText(
      {id: 'daily-' + key, kind: 'daily_calendar', created_at: now.toISOString(), read_at: null},
      lang,
    );
    title = text.title; body = text.body; url = text.url;
  }
  const shown = await showBrowserNotification(title, body, url, 'daily-calendar-' + key);
  // Only mark as shown when it actually displayed, so granting permission
  // later the same day can still catch up on the next schedule call.
  if (shown) writeLastDaily(key);
}

/**
 * Schedule the daily calendar reminder for as long as the app stays open.
 * Calling again replaces the previous schedule. Returns a cancel function.
 * No-op (and cancels any prior schedule) when the pref is off.
 */
export function scheduleDailyWhileOpen(
  prefs: NotificationPrefsExt | null | undefined,
  lang: Lang,
): () => void {
  cancelDailyWhileOpen();
  const resolved = resolvePrefs(prefs);
  if (!resolved.dailyCalendar) return () => {};
  if (typeof window === 'undefined') return () => {};

  const arm = () => {
    const delay = nextDailyDelayMs(new Date(), resolved.dailyTime);
    dailyTimer = setTimeout(() => {
      void fireDaily(lang).finally(arm);
    }, Math.min(delay, 2_147_483_647));
  };

  // Catch up once on open if today's time already passed.
  if (isDailyDue(new Date(), resolved.dailyTime, readLastDaily())) {
    void fireDaily(lang);
  }
  arm();

  // Background tabs throttle setTimeout; re-check when the app is visible again.
  dailyVisibilityHandler = () => {
    if (document.visibilityState !== 'visible') return;
    if (isDailyDue(new Date(), resolved.dailyTime, readLastDaily())) void fireDaily(lang);
  };
  document.addEventListener('visibilitychange', dailyVisibilityHandler);

  return cancelDailyWhileOpen;
}
