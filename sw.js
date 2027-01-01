/* VSmart Store — root marketing-site service worker.
   NOTE: intentionally NOT registered by the root index.html. Registering it
   with scope './' would also cover /app/ and fight the app's own worker
   (app/sw.js, scope /app/). Kept safe if it is ever registered: activate
   must never delete the app's caches (vsmart-store-* / vbk-storage-v2),
   and fetch must never intercept /app/ navigations or assets. */

const CACHE = 'vsmart-v3';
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

const SHELL = [
  './',
  './index.html',
  './favicon.png',
  './favicon.ico',
  './icon-512.png',
  './logo-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      // add one by one: one missing file must not break the whole install
      Promise.all(SHELL.map((u) => c.add(u).catch(() => null)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  // Keep this worker's caches AND the app worker's caches: the app shell
  // cache is named vsmart-store-* (app/sw.js) and both share vbk-storage-v2
  // for product images. Deleting those here broke the app's offline cache.
  const keep = (k) => k === CACHE || k === STORAGE_CACHE || k === 'vbk-cdn-v1' || k.indexOf('vsmart-store-') === 0;
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const sameSite = url.origin === self.location.origin;

  // Cache ONLY public product images to cut egress. Private/chat/bill files stay network-only.
  if (isCacheableProductImage(url.pathname)) {
    e.respondWith(
      caches.open(STORAGE_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res && (res.ok || res.type === 'opaque')) {
          cache.put(req, res.clone()).then(() => trimStorageCache(cache)).catch(() => {});
        }
        return res;
      })
    );
    return;
  }

  // Never cache Supabase / API traffic — bills and stock must always be live.
  if (!sameSite) return;

  // Never intercept the app under /app/: it has its own service worker, and
  // caching an app navigation as this site's './index.html' shell (or serving
  // the marketing shell for an app navigation) would corrupt both.
  const scopePath = new URL(self.registration.scope).pathname;
  if (url.pathname.indexOf(scopePath + 'app/') === 0) return;

  // Page navigation: try the network, fall back to the cached shell offline.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  // Everything else same-origin: serve from cache, refresh in the background.
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => hit);
      return hit || net;
    })
  );
});

// The app can ask the worker to take a new build immediately.
self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});
