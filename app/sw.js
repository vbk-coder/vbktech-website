/* VSmart Store — 100% Offline-First Service Worker (v150)
 * Upload alongside index.html & xlsx.full.min.js at https://vbktech.in/app/
 * - Precaches app shell + local SheetJS so Excel (.xlsx/.xls) & CSV work 100% OFFLINE!
 * - HTML navigation: Network-First with Offline Cache Fallback
 * - Local xlsx.full.min.js: Cache-First (instant offline load)
 * - Supabase API calls: Network-Only (never serve stale DB data across accounts)
 */
const CACHE_NAME = 'vsmart-store-v320-v1';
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

const CORE_ASSETS = ['./', './index.html', './assets/smooth-fix.95a20270.js', './assets/app-01.95a20270.js', './assets/app-02.4462a796.js', './assets/app-03.4c440332.js', './assets/app-04.2efb6419.js', './assets/app-05.724f1a82.js', './assets/app-06.188881be.js', './assets/app-07.dc865c83.js', './assets/app-08.1a6be548.js', './assets/app-09.23738d80.js', './assets/app-10.81a20270.js', './assets/app-11.5c608ba3.js', './assets/app-12.82abbf86.js', './assets/app-13.ea5db27b.js', './assets/app-14.87a20270.js', './assets/app-15.79a20270.js', './assets/app-16.3fc26667.js', './assets/app-17.73c82055.js', './assets/app-18.100a20270.js', './assets/app-19.3b6b4305.js', './assets/app-20.9b9bdb4d.js', './assets/app-21.2074d1b2.js', './assets/app-22.0b5b351c.js', './assets/tailwind.cecfa9ed.css', './assets/tamil.7f118121.js', './assets/search-debounce.fa7698af.js', './assets/mic-fix.67a20270.js', './assets/az-fix.51a20270.js', './assets/deadstock-price.64c20a80.js', './assets/fast-bill.314d5be6.js', './assets/barcode-ux.3555780c.js', './assets/loose-smart.280170e5.js', './assets/cart-loose.b7e367a5.js', './assets/fast-board.73eee2ae.js', './assets/voice-letters.71a20270.js', './assets/layout-fill.bd63536f.js', './assets/step15-fix.15a20270.js','./assets/voice-instant.70a20270.js','./assets/barcode-add.19a20270.js','./assets/font-clear.25a20270.js','./assets/train-rules.75a20270.js','./assets/step49-allfix.103a20270.js','./assets/step50-livefix.64a20270.js','./assets/step51-stockadd.51a20270.js','./assets/step53-printerlaptop.53a20270.js','./assets/step54-b2b.54a20270.js','./assets/step55-security.55a20270.js','./assets/step56-p0.56a20270.js','./assets/step57-rpc.57a20270.js','./assets/step58-phone.64a20270.js','./assets/step59-voiceold.63a20270.js','./assets/step60-track.60a20270.js','./assets/step61-mictrain.64a20270.js','./assets/step62-boardtabs.62a20270.js','./assets/step66-mic.66a20270.js','./assets/step69-voicecontrols.70a20270.js','./assets/step71-controls.73a20270.js','./assets/step72-voiceneat.72a20270.js','./assets/step74-miclabel.74a20270.js','./assets/step77-voicego.77a20270.js','./assets/step78-boardinstant.78a20270.js','./assets/step79-loosemic.79a20270.js','./assets/voice-modes.97a20270.js','./assets/step82-micsection.90a20270.js','./assets/step83-loosestock.83a20270.js','./assets/step84-livewords.84a20270.js','./assets/step86-voicestocktabs.86a20270.js','./assets/step87-vm2sec.87a20270.js','./assets/step89-stockstable.89a20270.js','./assets/step91-micstate.94a20270.js','./assets/step95-windows.95a20270.js','./assets/step98-polish.98a20270.js','./assets/step99-winandroidmic.99a20270.js','./assets/step101-logoutstay.101a20270.js','./assets/step102-mictruth.102a20270.js']; // extracted app scripts precached for offline; xlsx lazy

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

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
      fetch(req, { cache: 'no-store' })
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
