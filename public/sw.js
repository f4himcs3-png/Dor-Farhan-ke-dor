/* Service Worker for দৌড় ফারহান দৌড় (relative ./ paths for PWA & Capacitor compatibility) */
const CACHE_PREFIX = 'farhan-runner-';
const CACHE_VERSION = /*__CACHE_VERSION__*/'v1';
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;
const FONT_CACHE_NAME = `${CACHE_PREFIX}fonts-v1`;

// Core app shell & offline voice clips precached on install
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './assets/aistudio/ammu_start.mp3_be5faab0.wav',
  './assets/aistudio/ammu_close.mp3_b292f5a3.wav',
  './assets/aistudio/ammu_caught.mp3_452bfc18.wav',
  './assets/aistudio/farhan_start.mp3_8035c31c.wav',
  './assets/aistudio/farhan_stumble.mp3_3b333fb0.wav',
  './assets/aistudio/farhan_caught.mp3_012fec45.wav',
];

// Populated automatically by Vite closeBundle with hashed dist/ JS, CSS, models & textures
const BUILD_ASSETS = /*__BUILD_ASSETS__*/[];

const PRECACHE_URLS = Array.from(new Set([...CORE_ASSETS, ...BUILD_ASSETS]));

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.allSettled(
        PRECACHE_URLS.map(async (url) => {
          try {
            const req = new Request(url, { cache: 'reload' });
            const res = await fetch(req);
            if (res && res.ok && res.status === 200) {
              await cache.put(url, res);
            }
          } catch {
            // Skip any optional asset that fails without blocking SW install
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME && key !== FONT_CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    void self.skipWaiting();
  }
});

function isFontHost(url) {
  return url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
}

function isDevPath(pathname) {
  return (
    pathname.includes('/@vite') ||
    pathname.includes('/@fs') ||
    pathname.includes('/@react-refresh') ||
    pathname.includes('/node_modules/')
  );
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (isDevPath(url.pathname)) return;

  // Cache Google Fonts so Bangla typography renders cleanly offline after first visit
  if (isFontHost(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(FONT_CACHE_NAME);
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res && (res.status === 200 || res.type === 'opaque')) {
            await cache.put(req, res.clone());
          }
          return res;
        } catch {
          return cached || Response.error();
        }
      })(),
    );
    return;
  }

  // Only handle same-origin app requests beyond fonts
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first with offline index.html fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const res = await fetch(req);
          if (res && res.ok && res.status === 200) {
            await cache.put('./index.html', res.clone());
          }
          return res;
        } catch {
          const cachedIndex = (await cache.match('./index.html')) || (await cache.match('./'));
          return cachedIndex || Response.error();
        }
      })(),
    );
    return;
  }

  // Static assets (JS, CSS, WAV voice clips, icons, GLB models, textures): cache-first
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const res = await fetch(req);
        // Only cache full 200 responses (skip 206 partial media range responses)
        if (res && res.ok && res.status === 200) {
          await cache.put(req, res.clone());
        }
        return res;
      } catch {
        return Response.error();
      }
    })(),
  );
});
