/* VSmart Store — Offline-First Service Worker (v119)
 * Upload alongside VSmart_Store_v119.html (as index.html) at https://vbktech.in/app/sw.js
 * - HTML navigation: Network-First with Offline Cache Fallback (opens offline!)
 * - Static CDN assets (e.g., SheetJS): Stale-While-Revalidate
 * - Supabase API calls: Network-Only (never serve stale cross-session DB responses)
 */
const CACHE_NAME = 'vsmart-store-v119-v1';
const CORE_ASSETS = ['./', './index.html'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = req.url || '';
  if (/supabase\.co|googleapis\.com|generativelanguage/i.test(url)) return;
  if (req.mode === 'navigate' || /index\.html($|\?)/i.test(url)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }
  if (/cdn\.sheetjs\.com/i.test(url)) {
    event.respondWith(
      caches.match(req).then((hit) => {
        const net = fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    );
  }
});
