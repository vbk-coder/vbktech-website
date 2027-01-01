/* VSmart Store — 100% Offline-First Service Worker (v150)
 * Upload alongside index.html & xlsx.full.min.js at https://vbktech.in/app/
 * - Precaches app shell + local SheetJS so Excel (.xlsx/.xls) & CSV work 100% OFFLINE!
 * - HTML navigation: Network-First with Offline Cache Fallback
 * - Local xlsx.full.min.js: Cache-First (instant offline load)
 * - Supabase API calls: Network-Only (never serve stale DB data across accounts)
 */
const CACHE_NAME = 'vsmart-store-v187-v1';
const STORAGE_CACHE = 'vbk-storage-v1';
const CORE_ASSETS = ['./', './index.html', './xlsx.full.min.js'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(CORE_ASSETS.map((u) => cache.add(u).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== STORAGE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = req.url || '';
  // Cache public Storage files (product/chat images) to cut egress. API/Auth/DB stays network-only.
  if (/\/storage\/v1\/object\/public\//.test(url)) {
    event.respondWith(
      caches.open(STORAGE_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
        return res;
      })
    );
    return;
  }
  if (/supabase\.co|googleapis\.com|generativelanguage/i.test(url)) return;

  // Local SheetJS: Cache-First for instant 100% offline Excel import/export
  if (/xlsx\.full\.min\.js/i.test(url)) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match('./xlsx.full.min.js')))
    );
    return;
  }

  // App HTML: Network-First with Offline Cache Fallback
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
  }
});
