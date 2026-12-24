// Typed wrapper around the Android WebView bridge (worker D).
//
// Bridge contract — window.BibleTogetherNative, all string-in/string-out for
// WebView safety:
//   isNative(): 'true'
//   requestNotificationPermission()
//   showNotification(jsonString {id,title,body,url})
//   scheduleDaily(jsonString {time:'HH:MM',lang,items:[{date,title,body,url}]})
//   cancelDaily()
//   getNotificationPermission(): 'granted'|'denied'|'default'
//
// Every function here is a safe no-op on the plain web (returns false /
// 'unsupported'), so callers never need to branch on platform themselves.
import {nextDailyContents} from './dailyCalendar';
import {
  browserNotificationPermission,
  cancelDailyWhileOpen,
  ensureBrowserPermission,
  localDateKey,
  normalizeDailyTime,
  resolvePrefs,
  scheduleDailyWhileOpen,
  showBrowserNotification,
  type NotificationPrefsExt,
  type PermissionState,
} from './notifications';
import type {Lang} from './preferences';

export interface BibleTogetherNativeBridge {
  isNative(): string;
  requestNotificationPermission(): string | void;
  showNotification(json: string): string | void;
  scheduleDaily(json: string): string | void;
  cancelDaily(): string | void;
  getNotificationPermission(): string;
}

declare global {
  interface Window {
    BibleTogetherNative?: BibleTogetherNativeBridge;
  }
}

function bridge(): BibleTogetherNativeBridge | null {
  try {
    if (typeof window === 'undefined') return null;
    const b = window.BibleTogetherNative;
    if (!b || typeof b.isNative !== 'function') return null;
    // Contract says the string 'true'; tolerate a boolean just in case.
    const flag: unknown = b.isNative();
    return flag === 'true' || flag === true ? b : null;
  } catch {
    return null;
  }
}

export function isNativeApp(): boolean {
  return bridge() !== null;
}

function asPermission(value: unknown): PermissionState {
  return value === 'granted' || value === 'denied' || value === 'default' ? value : 'default';
}

/** Native permission state, or 'unsupported' on the web. */
export function nativePermission(): PermissionState {
  const b = bridge();
  if (!b) return 'unsupported';
  try {
    return asPermission(b.getNotificationPermission());
  } catch {
    return 'default';
  }
}

/**
 * Ask the OS for notification permission via the bridge. Android shows its
 * dialog asynchronously, so after triggering the request we poll the status
 * briefly and resolve with whatever it settles on.
 */
export async function requestNativePermission(): Promise<PermissionState> {
  const b = bridge();
  if (!b) return 'unsupported';
  try {
    const immediate = b.requestNotificationPermission();
    if (immediate === 'granted' || immediate === 'denied') return immediate;
  } catch { /* fall through to polling */ }
  for (let i = 0; i < 20; i++) {
    const status = nativePermission();
    if (status !== 'default') return status;
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  return nativePermission();
}

export interface NativeNotificationInput {
  id?: string;
  title: string;
  body: string;
  url?: string;
}

/** Show an OS notification through the bridge. False on web / on failure. */
export function showNativeNotification(input: NativeNotificationInput): boolean {
  const b = bridge();
  if (!b) return false;
  try {
    b.showNotification(JSON.stringify({
      id: input.id || 'bt-' + Date.now(),
      title: input.title,
      body: input.body,
      url: input.url || '/notifications',
    }));
    return true;
  } catch {
    return false;
  }
}

export function cancelNativeDaily(): boolean {
  const b = bridge();
  if (!b) return false;
  try {
    b.cancelDaily();
    return true;
  } catch {
    return false;
  }
}

interface DailyItem { date: string; title: string; body: string; url: string }

function normalizeDailyItems(raw: unknown): DailyItem[] {
  if (!Array.isArray(raw)) return [];
  const items: DailyItem[] = [];
  for (const entry of raw as Array<Record<string, unknown>>) {
    if (!entry || typeof entry.title !== 'string' || typeof entry.body !== 'string') continue;
    const rawDate = entry.date;
    const date = rawDate instanceof Date
      ? localDateKey(rawDate)
      : typeof rawDate === 'string' ? rawDate.slice(0, 10) : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    items.push({
      date,
      title: entry.title,
      body: entry.body,
      url: typeof entry.url === 'string' && entry.url ? entry.url : '/calendar',
    });
  }
  return items;
}

/**
 * Hand the next 30 days of daily-calendar content to the Android scheduler.
 * When the pref is off this cancels the native schedule instead.
 * Returns true when the native bridge handled it (false on web).
 */
export function scheduleNativeDaily(
  prefs: NotificationPrefsExt | null | undefined,
  lang: Lang,
  days = 30,
): boolean {
  const b = bridge();
  if (!b) return false;
  const resolved = resolvePrefs(prefs);
  if (!resolved.dailyCalendar) return cancelNativeDaily();
  try {
    const items = normalizeDailyItems(nextDailyContents(new Date(), days, lang));
    b.scheduleDaily(JSON.stringify({
      time: normalizeDailyTime(resolved.dailyTime),
      lang,
      items,
    }));
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Unified helpers for the coordinator / pages: native when present, else web.
// ---------------------------------------------------------------------------

export function notificationPermission(): PermissionState {
  return isNativeApp() ? nativePermission() : browserNotificationPermission();
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  return isNativeApp() ? requestNativePermission() : ensureBrowserPermission();
}

/** Show a notification on whichever surface is available. */
export async function showNotification(input: NativeNotificationInput): Promise<boolean> {
  if (showNativeNotification(input)) return true;
  return showBrowserNotification(input.title, input.body, input.url || '/notifications', input.id);
}

/**
 * Apply the daily-calendar schedule on the right surface: native OS schedule
 * in the Android app, client-side timer while open on the web.
 * Returns a cancel function for the web timer (no-op for native).
 */
export function scheduleDaily(
  prefs: NotificationPrefsExt | null | undefined,
  lang: Lang,
): () => void {
  if (isNativeApp()) {
    scheduleNativeDaily(prefs, lang);
    // Native schedule must survive page unmounts; only an explicit pref-off
    // (scheduleNativeDaily) or cancelDaily() clears it.
    return () => {};
  }
  return scheduleDailyWhileOpen(prefs, lang);
}

export function cancelDaily(): void {
  cancelNativeDaily();
  cancelDailyWhileOpen();
}
