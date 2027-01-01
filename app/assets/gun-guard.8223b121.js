/* VBK Gun Guard: barcode scan can never hang the page + background gun scan.
   1) Outermost wrapper around handleScannedBarcodeValue chain:
      - re-entrancy guard: same code while in flight = same promise, no re-entry
      - same-code dedupe 700ms (gun double-fire / double listeners)
      - 2.2s timeout: if chain stalls (e.g. cloud lookup with no timeout),
        unknown barcode panel opens anyway; late add hides it again
      - sync throw caught -> unknown panel instead of dead page
   2) Cloud/offline barcode lookups get hard timeouts.
   3) Background gun scan in Voice + Stocks&Billing (Manual) when the
      Barcode Machine toggle is ON: rapid burst (<=40ms gaps, >=6 chars)
      typed into a focused field is recognised as a gun, stripped from the
      field, and scanned like Barcode mode. Human typing is untouched and
      voice recognition is never stopped. */
(function () {
  'use strict';
  var root = window;
  if (root.__vbkGunGuard) return;
  root.__vbkGunGuard = true;

  var SCAN_TIMEOUT_MS = 2200;
  var DEDUPE_MS = 700;

  function norm(s) { return String(s || '').replace(/[^0-9A-Za-z]/g, '').toLowerCase(); }
  function user() { return root.currentUser || null; }
  function cart() { var u = user(); return (u && Array.isArray(u.cart)) ? u.cart : []; }
  function cartQtyTotal() { return cart().reduce(function (s, c) { return s + Number(c.qty || 0); }, 0); }
  function findLocal(code) {
    var u = user(); if (!u || !Array.isArray(u.products)) return null;
    var clean = norm(code), no0 = clean.replace(/^0+/, '');
    for (var i = 0; i < u.products.length; i++) {
      var p = u.products[i]; if (!p) continue;
      var fields = [p.barcode, p.serialNo];
      for (var j = 0; j < fields.length; j++) {
        if (fields[j] == null) continue;
        var parts = String(fields[j]).split(/[\s,;]+/);
        for (var k = 0; k < parts.length; k++) {
          var bc = norm(parts[k]);
          if (bc && (bc === clean || bc.replace(/^0+/, '') === no0)) return p;
        }
      }
      if (norm(p.name) === clean) return p;
    }
    return null;
  }
  function showUnknown(code) {
    if (typeof root.vbkBarcodeUxShowPanel === 'function') {
      try { root.vbkBarcodeUxShowPanel(code); return true; } catch (_) {}
    }
    return false;
  }
  function hideUnknown() {
    if (typeof root.vbkBarcodeUxHidePanel === 'function') {
      try { root.vbkBarcodeUxHidePanel(); } catch (_) {}
    }
  }
  function targetMode() {
    return (typeof vbkBarcodeTargetInputId !== 'undefined' && vbkBarcodeTargetInputId);
  }

  /* ---------- timeout-wrap lookups that can stall the chain ---------- */
  function raceTimeout(fn, ms, fallback) {
    if (typeof fn !== 'function' || fn.__vbkTimeoutWrapped) return fn;
    var wrapped = function () {
      var args = arguments, self = this;
      return Promise.race([
        Promise.resolve().then(function () { return fn.apply(self, args); }),
        new Promise(function (res) { setTimeout(function () { res(fallback); }, ms); })
      ]).catch(function () { return fallback; });
    };
    wrapped.__vbkTimeoutWrapped = true;
    return wrapped;
  }
  function wrapLookups() {
    if (typeof root.vbkSearchSupabaseInventory === 'function') {
      root.vbkSearchSupabaseInventory = raceTimeout(root.vbkSearchSupabaseInventory, 1500, []);
    }
    if (typeof root.__v183LookupOfflineBarcode === 'function') {
      root.__v183LookupOfflineBarcode = raceTimeout(root.__v183LookupOfflineBarcode, 800, null);
    }
  }
  wrapLookups();
  var lookupTries = 0;
  var lookupIv = setInterval(function () {
    wrapLookups();
    if (++lookupTries > 20) clearInterval(lookupIv);
  }, 1000);

  /* ---------- outermost scan guard ---------- */
  var inFlight = {};   /* normCode -> promise */
  var lastDone = {};   /* normCode -> timestamp */

  function guardWrap(orig) {
    var wrapped = function (rawCode) {
      var code = String(rawCode || '').trim();
      if (!code || targetMode() || !user()) {
        try { return orig.apply(this, arguments); } catch (_) { return undefined; }
      }
      var key = norm(code);
      var now = Date.now();
      if (inFlight[key]) return inFlight[key];                 /* re-entrancy */
      if (lastDone[key] && now - lastDone[key] < DEDUPE_MS) return undefined;

      /* UNKNOWN fast path (gunhang2): do NOT enter the legacy chain at all.
         That chain could block the tab synchronously (native confirm() on a
         fuzzy cloud hit with stock 0) or stall on cloud/offline lookups, so
         no timer/panel could ever run. Show the add panel immediately and
         check cloud/offline in the background; only an EXACT barcode hit
         adds to cart and closes the panel. */
      var qrType = null;
      try {
        if (root.VBKDevices && root.VBKDevices.parseQrPayload) {
          qrType = root.VBKDevices.parseQrPayload(code).type;
        }
      } catch (_) {}
      if (!findLocal(code) && qrType !== 'upi' && qrType !== 'pairing') {
        lastDone[key] = now;
        showUnknown(code);
        var beforeQ = cartQtyTotal();
        var bg = (async function () {
          var hit = null;
          try {
            if (navigator.onLine && typeof root.vbkSearchSupabaseInventory === 'function') {
              var hits = await root.vbkSearchSupabaseInventory(code, 5);
              if (Array.isArray(hits)) {
                hit = hits.find(function (p) {
                  return p && (norm(p.barcode) === key ||
                    norm(p.barcode).replace(/^0+/, '') === key.replace(/^0+/, ''));
                }) || null;
              }
            }
          } catch (_) {}
          if (!hit) {
            try {
              if (typeof root.__v183LookupOfflineBarcode === 'function') {
                hit = await root.__v183LookupOfflineBarcode(code);
              }
            } catch (_) {}
          }
          if (hit && cartQtyTotal() <= beforeQ) {
            var u = user();
            var local = findLocal(code);
            if (!local && u && Array.isArray(u.products)) {
              local = {
                id: hit.client_product_id || hit.id, name: hit.name || 'Item',
                barcode: hit.barcode || code, sell: Number(hit.sell_price != null ? hit.sell_price : hit.sell || 0),
                buy: Number(hit.buy_price != null ? hit.buy_price : hit.buy || 0),
                stock: Number(hit.stock || 0), unit: hit.unit || 'pcs',
                category: hit.category || ''
              };
              u.products.push(local);
            }
            if (local && typeof root.addToCart === 'function') {
              root.addToCart(local.id, 1);
              hideUnknown();
            }
          }
          return undefined;
        })();
        inFlight[key] = bg;
        bg.then(function () { delete inFlight[key]; lastDone[key] = Date.now(); });
        return bg;
      }

      var beforeQty = cartQtyTotal();
      var settled = false;
      var p = new Promise(function (resolve) {
        var timer = setTimeout(function () {
          if (settled) return;
          settled = true;
          /* Chain stalled: never leave user hanging. If nothing was added
             and product is not local, open the unknown-barcode panel. */
          if (cartQtyTotal() <= beforeQty && !findLocal(code)) showUnknown(code);
          resolve(undefined);
        }, SCAN_TIMEOUT_MS);

        var result;
        try {
          result = orig.apply(this, [code]);
        } catch (err) {
          clearTimeout(timer);
          settled = true;
          if (cartQtyTotal() <= beforeQty && !findLocal(code)) showUnknown(code);
          resolve(undefined);
          return;
        }
        Promise.resolve(result).then(function () {
          var wasTimeout = settled;
          clearTimeout(timer);
          settled = true;
          /* Late completion after timeout panel: if it added, close panel. */
          if (wasTimeout && cartQtyTotal() > beforeQty) hideUnknown();
          resolve(result);
        }, function () {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            if (cartQtyTotal() <= beforeQty && !findLocal(code)) showUnknown(code);
          }
          resolve(undefined);
        });
      }.bind(this));

      inFlight[key] = p;
      p.then(function () {
        delete inFlight[key];
        lastDone[key] = Date.now();
      });
      return p;
    };
    /* Claim every wrapper flag so interval re-hooks in older layers
       (super-cart hookScan etc.) never wrap us again and grow the chain. */
    wrapped.__vbkGunGuard = true;
    wrapped.__vbkSuper = true;
    wrapped.__vbkBcux = true;
    wrapped.__vbkDevWrapped = true;
    return wrapped;
  }

  function installGuard() {
    var cur = root.handleScannedBarcodeValue;
    if (typeof cur !== 'function' || cur.__vbkGunGuard) return false;
    root.handleScannedBarcodeValue = guardWrap(cur);
    return true;
  }
  installGuard();
  var guardTries = 0;
  var guardIv = setInterval(function () {
    /* Only installs if a later layer replaced the handler entirely;
       our flags stop older interval hooks from re-wrapping us. */
    installGuard();
    if (++guardTries > 30) clearInterval(guardIv);
  }, 1000);

  /* ---------- background gun burst in editable fields ---------- */
  /* Pure detector: feed(key, ts) -> {swallow:bool, code:string|null}
     Qualifies at >=6 chars with every gap <=40ms; Enter then emits. */
  function createBurstDetector(maxGapMs, minLen) {
    var buf = '', lastAt = 0, qualified = false;
    return {
      feed: function (key, ts) {
        ts = typeof ts === 'number' ? ts : Date.now();
        if (key === 'Enter' || key === 'Tab') {
          var code = qualified ? buf : null;
          buf = ''; qualified = false; lastAt = 0;
          return { swallow: !!code, code: code };
        }
        if (!key || key.length !== 1) { buf = ''; qualified = false; lastAt = 0; return { swallow: false, code: null }; }
        if (lastAt && ts - lastAt > maxGapMs) { buf = ''; qualified = false; }
        lastAt = ts;
        buf += key;
        if (buf.length >= minLen) qualified = true;
        return { swallow: qualified, code: null, buf: buf };
      },
      reset: function () { buf = ''; qualified = false; lastAt = 0; },
      buffer: function () { return buf; }
    };
  }

  function toggleMode() {
    var bc = document.getElementById('vbkBarcodeModal');
    if (bc && !bc.classList.contains('hidden')) return null; /* barcode page handles itself */
    var vc = document.getElementById('vbkFullBillingAiModal');
    if (vc && !vc.classList.contains('hidden')) return 'voice';
    var billing = document.getElementById('simSec_billing');
    if (billing && billing.offsetParent !== null) return 'manual';
    return null;
  }
  function toggleOn(mode) {
    if (typeof root.vbkGunToggleOn === 'function') {
      try { return !!root.vbkGunToggleOn(mode); } catch (_) {}
    }
    try { var v = localStorage.getItem('vbkGunToggle_' + mode); return v === null ? true : v === '1'; }
    catch (_) { return true; }
  }

  var detector = createBurstDetector(40, 6);
  var burstField = null, burstPrefix = '';

  /* Window capture: runs before document/inline handlers, so a gun burst
     never reaches search-Enter, voice input submit, etc. Human typing
     (gaps > 40ms) is never swallowed. Recognition is never touched. */
  window.addEventListener('keydown', function (ev) {
    if (ev.ctrlKey || ev.altKey || ev.metaKey) { detector.reset(); return; }
    var t = ev.target;
    var editable = !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable));
    if (!editable) { detector.reset(); burstField = null; return; }
    if (t.type === 'password' || (t.className && String(t.className).indexOf('vbk-bcux-') !== -1)) {
      detector.reset(); return;
    }
    var mode = toggleMode();
    if (!mode || !toggleOn(mode)) { detector.reset(); burstField = null; return; }

    if (burstField !== t) { detector.reset(); burstField = t; burstPrefix = String(t.value || ''); }
    var r = detector.feed(ev.key, Date.now());

    if (r.code) {
      /* Gun Enter: swallow, restore field to pre-burst text, scan. */
      ev.preventDefault(); ev.stopPropagation();
      /* Field already restored when burst qualified (chars stripped);
         leave human text typed before the burst untouched. */
      burstField = null;
      root.__vbkWedgeSeen = r.code;
      if (typeof root.handleScannedBarcodeValue === 'function') {
        root.handleScannedBarcodeValue(r.code);
      }
      return;
    }
    if (r.swallow) {
      /* Burst qualified: swallow this and following chars; strip the
         burst chars that already landed in the field. */
      ev.preventDefault(); ev.stopPropagation();
      try {
        var v = String(t.value || '');
        var typed = r.buf.slice(0, -1); /* chars before this swallowed one */
        if (typed && v.slice(-typed.length) === typed) {
          t.value = v.slice(0, v.length - typed.length);
          burstPrefix = t.value;
          t.dispatchEvent(new Event('input', { bubbles: true }));
        }
      } catch (_) {}
    }
  }, true);

  root.__vbkGunGuardTest = {
    createBurstDetector: createBurstDetector,
    guardWrap: guardWrap,
    raceTimeout: raceTimeout,
    findLocal: findLocal,
    toggleMode: toggleMode
  };
})();
