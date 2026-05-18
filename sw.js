// ===== Service Worker - Comda Expense Portal =====
// Bumping CACHE_VERSION will force clients to refresh cached assets.
const CACHE_VERSION = 'comda-expense-v1';

const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-192-maskable.png',
  './icons/icon-512-maskable.png',
  './icons/icon-180-apple.png',
  './icons/favicon-32.png',
  './icons/favicon-16.png',
  // External libs the app needs to work fully offline
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;500;600;700;800&family=Frank+Ruhl+Libre:wght@500;700;900&display=swap'
];

// Install: pre-cache core assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => {
      // Use addAll with individual catches so a single failure doesn't abort install
      return Promise.all(
        ASSETS.map((url) =>
          cache.add(url).catch((err) => console.warn('[SW] Skip cache:', url, err))
        )
      );
    }).then(() => self.skipWaiting())
  );
});

// Activate: clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch: cache-first for known assets, network-first for everything else with cache fallback
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Only handle GET
  if (req.method !== 'GET') return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;

      return fetch(req)
        .then((res) => {
          // Cache successful responses for same-origin and CDN scripts/fonts
          if (res && res.status === 200 && (
            req.url.startsWith(self.location.origin) ||
            req.url.includes('cdnjs.cloudflare.com') ||
            req.url.includes('fonts.googleapis.com') ||
            req.url.includes('fonts.gstatic.com')
          )) {
            const clone = res.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => {
          // Offline fallback: return index for navigation requests
          if (req.mode === 'navigate') {
            return caches.match('./index.html');
          }
        });
    })
  );
});
