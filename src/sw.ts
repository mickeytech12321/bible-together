// Bible Together service worker (vite-plugin-pwa injectManifest).
//
// Why hand-written instead of generateSW/workbox imports: workbox-* packages
// are only transitive deps of vite-plugin-pwa (not in package.json), so
// importing them here would rely on hoisting. This file uses only the
// precache manifest the plugin injects (self.__WB_MANIFEST) plus plain
// Cache Storage, and adds the notificationclick handler generateSW cannot
// express. Behavior preserved from the old generateSW config:
//   - precache of build assets, autoUpdate (skipWaiting + clients.claim)
//   - ebible.org chapter mp3s: CacheFirst, max 60 entries (30-day expiry is
//     approximated by the entry cap; Cache Storage has no per-entry TTL)
// Plus: notificationclick focuses/opens the target url, and a `push` handler
// ready for a future VAPID sender (none exists yet — see notifications.ts).

interface PrecacheEntry { url: string; revision?: string | null }

// Minimal SW typings: tsconfig uses the DOM lib (no WebWorker lib), so the
// handful of service-worker globals used here are declared locally.
interface SwClient {
  url: string;
  focus(): Promise<unknown>;
  navigate?(url: string): Promise<unknown>;
}
interface SwEvent {
  waitUntil(promise: Promise<unknown>): void;
  respondWith?(promise: Promise<Response>): void;
  request?: Request;
  notification?: { close(): void; data?: { url?: string } };
  // message events: {type}; push events: {json(), text()}
  data?: { type?: string; json?: () => unknown; text?: () => string } | null;
}
declare const self: {
  __WB_MANIFEST: PrecacheEntry[];
  location: { origin: string };
  skipWaiting(): Promise<void>;
  clients: {
    claim(): Promise<void>;
    matchAll(options?: { type?: string; includeUncontrolled?: boolean }): Promise<SwClient[]>;
    openWindow(url: string): Promise<unknown>;
  };
  registration: {
    showNotification(title: string, options?: NotificationOptions): Promise<void>;
  };
  addEventListener(type: string, listener: (event: SwEvent) => void): void;
};

const manifest: PrecacheEntry[] = self.__WB_MANIFEST || [];
const precacheUrls = Array.from(new Set(
  manifest.map((entry) => (entry.url.startsWith('/') ? entry.url : '/' + entry.url)),
));
if (!precacheUrls.includes('/index.html')) precacheUrls.push('/index.html');

// Cache name changes whenever the precache set/revisions change, so activate
// can drop the previous build's cache (autoUpdate semantics).
const fingerprint = manifest.map((e) => e.url + '@' + (e.revision || '')).join('|');
let hash = 5381;
for (let i = 0; i < fingerprint.length; i++) hash = ((hash << 5) + hash + fingerprint.charCodeAt(i)) >>> 0;
const PRECACHE = 'bt-precache-' + hash.toString(36);
const AUDIO_CACHE = 'chapter-audio';
const AUDIO_MAX_ENTRIES = 60;
const AUDIO_PATTERN = /^https:\/\/ebible\.org\/.*\.mp3$/;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(PRECACHE);
    // allSettled: one missing asset must not block the whole SW install.
    await Promise.allSettled(precacheUrls.map((url) => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(
      names.filter((name) => name !== PRECACHE && name !== AUDIO_CACHE)
        .map((name) => caches.delete(name)),
    );
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting();
});

async function trimCache(cache: Cache, maxEntries: number): Promise<void> {
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - maxEntries))) {
    await cache.delete(key);
  }
}

async function audioCacheFirst(request: Request): Promise<Response> {
  const cache = await caches.open(AUDIO_CACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') {
    await cache.put(request, response.clone());
    await trimCache(cache, AUDIO_MAX_ENTRIES);
  }
  return response;
}

async function navigationHandler(request: Request): Promise<Response> {
  try {
    return await fetch(request);
  } catch {
    const cache = await caches.open(PRECACHE);
    const shell = await cache.match('/index.html');
    if (shell) return shell;
    throw new Error('Offline and no cached app shell');
  }
}

async function sameOriginHandler(request: Request): Promise<Response> {
  const cache = await caches.open(PRECACHE);
  const hit = await cache.match(request, { ignoreSearch: true });
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok && request.method === 'GET') {
    // Runtime-cache static assets only; never API/auth responses.
    const path = new URL(request.url).pathname;
    if (/\.(?:js|css|svg|png|jpg|jpeg|webp|ico|woff2?|webmanifest)$/.test(path)) {
      await cache.put(request, response.clone());
    }
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (!request || request.method !== 'GET' || !event.respondWith) return;
  if (AUDIO_PATTERN.test(request.url)) {
    event.respondWith(audioCacheFirst(request));
    return;
  }
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Supabase etc.: network as-is
  if (request.mode === 'navigate') {
    event.respondWith(navigationHandler(request));
    return;
  }
  event.respondWith(sameOriginHandler(request));
});

// Clicking a notification focuses an open app window and navigates it to the
// target route, or opens a new window when the app is closed.
self.addEventListener('notificationclick', (event) => {
  event.notification?.close();
  const target = new URL(event.notification?.data?.url || '/notifications', self.location.origin).href;
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clients) {
      if (new URL(client.url).origin === self.location.origin) {
        await client.focus();
        if (client.navigate) {
          try { await client.navigate(target); } catch { /* already there */ }
        }
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});

// Ready for a future Web Push sender (VAPID keys + server sender do not exist
// yet). Payload shape expected: JSON {title, body, url}.
self.addEventListener('push', (event) => {
  let title = 'Bible Together';
  let body = '';
  let url = '/notifications';
  try {
    const payload = event.data?.json?.() as
      { title?: string; body?: string; url?: string } | undefined;
    if (payload) {
      title = payload.title || title;
      body = payload.body || body;
      url = payload.url || url;
    }
  } catch { /* non-JSON push: show the generic title */ }
  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon: '/pwa-192.svg',
    badge: '/pwa-192.svg',
    data: { url },
  }));
});
