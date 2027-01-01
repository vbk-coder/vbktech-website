/* VSmart Store — 100% Offline-First Service Worker (v150)
 * Upload alongside index.html & xlsx.full.min.js at https://vbktech.in/app/
 * - Precaches app shell + local SheetJS so Excel (.xlsx/.xls) & CSV work 100% OFFLINE!
 * - HTML navigation: Network-First with Offline Cache Fallback
 * - Local xlsx.full.min.js: Cache-First (instant offline load)
 * - Supabase API calls: Network-Only (never serve stale DB data across accounts)
 */
const CACHE_NAME = 'vsmart-store-v217-v1';
const CDN_CACHE = 'vbk-cdn-v1';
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

const CORE_ASSETS = ['./', './index.html', './assets/app-01.20b2851c.js', './assets/app-02.26be079b.js', './assets/app-03.78b852e4.js', './assets/app-04.0ad29fe2.js', './assets/app-05.abd9d9fd.js', './assets/app-06.b93e7650.js', './assets/app-07.4dc5bfa8.js', './assets/app-08.09219fc8.js', './assets/app-09.f3550e24.js', './assets/app-10.5db267a1.js', './assets/app-11.50db1cc0.js', './assets/app-12.905a4226.js', './assets/app-13.a578a4e4.js', './assets/app-14.445d14c5.js', './assets/app-15.28a31d3f.js', './assets/app-16.6cc054be.js', './assets/app-17.73c82055.js', './assets/app-18.d47a3669.js', './assets/app-19.ec3f5efd.js', './assets/app-20.8d1d8cc2.js', './assets/app-21.2074d1b2.js', './assets/app-22.0b5b351c.js', './assets/tailwind.cecfa9ed.css', './assets/tamil.7f118121.js', './assets/voice-modes.88a1a220.js', './assets/search-debounce.fa7698af.js', './assets/mic-fix.7c426662.js', './assets/deadstock-price.21250f48.js', './assets/fast-bill.165ca174.js', './assets/barcode-ux.b651cf71.js', './assets/loose-smart.f9937e14.js', './assets/cart-loose.70476309.js']; // extracted app scripts precached for offline; xlsx lazy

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
      // Keep root-site cache (vsmart-v3 etc.) — Cache Storage is shared per origin,
      // deleting it here would break the root site's offline shell and vice versa.
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== STORAGE_CACHE && k !== CDN_CACHE && !/^vsmart-v\d+$/.test(k)).map((k) => caches.delete(k))))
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
  // CDN scripts/styles/fonts: stale-while-revalidate so offline reload works
  // after first online load. Exact host whitelist only — Gemini/API hosts
  // (generativelanguage.googleapis.com) are NOT cached.
  let host = '';
  try { host = new URL(url).hostname; } catch (_) {}
  const CDN_HOSTS = ['cdn.tailwindcss.com', 'cdn.jsdelivr.net', 'unpkg.com', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
  if (CDN_HOSTS.includes(host)) {
    event.respondWith(
      caches.open(CDN_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        const net = fetch(req).then((res) => {
          if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()).catch(() => {});
          return res;
        }).catch(() => hit);
        return hit || net;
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
    return;
  }

  // Same-origin static assets (JS/CSS/images/fonts): stale-while-revalidate.
  if (['script', 'style', 'image', 'font'].includes(req.destination)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const hit = await cache.match(req);
        const net = fetch(req).then((res) => {
          if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    );
  }
});
