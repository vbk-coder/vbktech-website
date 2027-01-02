/* VBK Manual Barcode Guard — loaded BEFORE app-01/app-13.
   Manual barcode Enter / Add Bill / Lookup are intercepted in window
   capture phase (registered first) with stopImmediatePropagation, so the
   legacy layered scan chain NEVER runs for manual entry. That chain could
   stall/crash the tab on unknown barcodes (cloud/offline lookups, native
   confirm, observer/render loops in old layers).
   Known local product -> addToCart. Unknown -> add panel immediately,
   exact cloud/offline lookup in background (hard timeouts). */
(function () {
  'use strict';
  var root = window;
  if (root.__vbkManualBarcodeGuard) return;
  root.__vbkManualBarcodeGuard = true;

  var lastCode = '', lastAt = 0, inFlight = {};

  function norm(s) { return String(s || '').replace(/[^0-9A-Za-z]/g, '').toLowerCase(); }
  function user() { return root.currentUser || null; }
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
  function clearInput() {
    var inp = document.getElementById('manualBarcodeInput');
    if (inp) inp.value = '';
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
  function race(promise, ms, fallback) {
    return Promise.race([
      Promise.resolve(promise).catch(function () { return fallback; }),
      new Promise(function (res) { setTimeout(function () { res(fallback); }, ms); })
    ]);
  }
  function addKnown(p) {
    if (typeof root.addToCart === 'function') root.addToCart(p.id, 1);
    clearInput();
    hideUnknown();
    if (typeof root.vbkBarcodeUxFly === 'function') {
      try { root.vbkBarcodeUxFly(p.name, p.sell); } catch (_) {}
    }
  }
  function backgroundExactLookup(code) {
    var key = norm(code);
    if (inFlight[key]) return inFlight[key];
    var job = (async function () {
      var hit = null;
      try {
        if (navigator.onLine && typeof root.vbkSearchSupabaseInventory === 'function') {
          var hits = await race(root.vbkSearchSupabaseInventory(code, 5), 1500, []);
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
            hit = await race(root.__v183LookupOfflineBarcode(code), 800, null);
          }
        } catch (_) {}
      }
      if (hit) {
        var u = user(), local = findLocal(code);
        if (!local && u && Array.isArray(u.products)) {
          local = {
            id: hit.client_product_id || hit.id, name: hit.name || 'Item',
            barcode: hit.barcode || code,
            sell: Number(hit.sell_price != null ? hit.sell_price : hit.sell || 0),
            buy: Number(hit.buy_price != null ? hit.buy_price : hit.buy || 0),
            stock: Number(hit.stock || 0), unit: hit.unit || 'pcs',
            category: hit.category || ''
          };
          u.products.push(local);
        }
        if (local) addKnown(local);
      }
    })();
    inFlight[key] = job;
    job.then(function () { delete inFlight[key]; }, function () { delete inFlight[key]; });
    return job;
  }

  function handleManualScan(rawCode) {
    var code = String(rawCode || '').trim();
    if (!code) return false;
    var now = Date.now();
    if (code === lastCode && now - lastAt < 700) return true; /* double-fire */
    lastCode = code; lastAt = now;

    /* Capture-to-input mode (Stock Update barcode field): fill, never bill. */
    var targetId = (typeof root.vbkBarcodeTargetInputId !== 'undefined' && root.vbkBarcodeTargetInputId) ||
      (typeof vbkBarcodeTargetInputId !== 'undefined' && vbkBarcodeTargetInputId);
    if (targetId) {
      var targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.value = code;
        targetEl.dispatchEvent(new Event('input', { bubbles: true }));
        targetEl.dispatchEvent(new Event('change', { bubbles: true }));
      }
      clearInput();
      return true;
    }

    /* UPI / pairing QR: devices layer handles messaging, not a product. */
    try {
      if (root.VBKDevices && root.VBKDevices.parseQrPayload) {
        var t = root.VBKDevices.parseQrPayload(code).type;
        if (t === 'upi' || t === 'pairing') {
          if (typeof root.handleScannedBarcodeValue === 'function') {
            root.handleScannedBarcodeValue(code);
          }
          clearInput();
          return true;
        }
      }
    } catch (_) {}

    var local = findLocal(code);
    if (local) { addKnown(local); return true; }

    /* Unknown: panel NOW, exact lookup in background. No legacy chain. */
    clearInput();
    if (!showUnknown(code)) {
      /* Panel asset not ready (should not happen): retry once shortly. */
      setTimeout(function () { showUnknown(code); }, 400);
    }
    backgroundExactLookup(code);
    return true;
  }

  function isManualInput(el) {
    return !!(el && el.id === 'manualBarcodeInput');
  }
  function manualValue() {
    var inp = document.getElementById('manualBarcodeInput');
    return inp ? inp.value : '';
  }
  function isManualButton(el) {
    if (!el || el.tagName !== 'BUTTON') return false;
    if (el.id === 'btnBcAutoLookup') return true;
    var oc = el.getAttribute && el.getAttribute('onclick');
    if (oc && oc.indexOf('handleScannedBarcodeValue') !== -1 &&
        oc.indexOf('manualBarcodeInput') !== -1) return true;
    if (oc && oc.indexOf('vbkLookupUnknownBarcode') !== -1) return true;
    return false;
  }

  /* Window capture, registered before every app script: legacy inline
     onkeydown/onclick and app-13 document-capture wedge handler never see
     manual Enter/Add. stopImmediatePropagation + stopPropagation. */
  window.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter') return;
    if (!isManualInput(ev.target)) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    ev.stopPropagation();
    handleManualScan(ev.target.value);
  }, true);

  window.addEventListener('click', function (ev) {
    var el = ev.target;
    var btn = el && el.closest ? el.closest('button') : null;
    if (!isManualButton(btn)) return;
    /* Only inside the barcode modal (manual entry row). */
    var modal = document.getElementById('vbkBarcodeModal');
    if (modal && !modal.contains(btn)) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    ev.stopPropagation();
    handleManualScan(manualValue());
  }, true);

  root.vbkManualBarcodeScan = handleManualScan;
  root.__vbkManualGuardTest = {
    handleManualScan: handleManualScan,
    findLocal: findLocal,
    isManualButton: isManualButton
  };
})();
