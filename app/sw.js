/* VSmart Store — 100% Offline-First Service Worker (v150)
 * Upload alongside index.html & xlsx.full.min.js at https://vbktech.in/app/
 * - Precaches app shell + local SheetJS so Excel (.xlsx/.xls) & CSV work 100% OFFLINE!
 * - HTML navigation: Network-First with Offline Cache Fallback
 * - Local xlsx.full.min.js: Cache-First (instant offline load)
 * - Supabase API calls: Network-Only (never serve stale DB data across accounts)
 */
const CACHE_NAME = 'vsmart-store-v188-v1';
const STORAGE_CACHE = 'vbk-storage-v2';
const STORAGE_CACHE_MAX = 200;
async function trimStorageCache(cache) {
  try {
    const keys = await cache.keys();
    if (keys.length > STORAGE_CACHE_MAX) {
      await Promise.all(keys.slice(0, keys.length - STORAGE_CACHE_MAX).map((k) => cache.delete(k)));
    }
  } catch (_) {}
}
function isCacheableProductImage(url) {
  // Only public product images. Never cache secret_vault/photo_vault/bank_qr/stock_bills/chat.
  return /\/storage\/v1\/object\/public\/[^/]+\/[^/]+\/(products|product_images)\//.test(url);
}

const CORE_ASSETS = ['./', './index.html']; // xlsx lazy-loaded on first Excel use, then cached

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
  // Cache ONLY public product images to cut egress. Private/chat/bill files and API/Auth/DB stay network-only.
  if (isCacheableProductImage(url)) {
    event.respondWith(
      caches.open(STORAGE_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        // <img> no-cors requests return opaque responses (res.ok === false); cache those too.
        if (res && (res.ok || res.type === 'opaque')) {
          cache.put(req, res.clone()).then(() => trimStorageCache(cache)).catch(() => {});
        }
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
