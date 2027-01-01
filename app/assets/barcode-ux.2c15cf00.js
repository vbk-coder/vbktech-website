/* VBK Barcode Scan UX: fly-to-cart, unknown-barcode add panel, cart visibility.
   Hooks the existing handleScannedBarcodeValue chain (does not replace it):
   snapshots cart before, diffs after. Unknown barcode -> in-scanner panel
   (name + rate + qty -> Cart la Add / Stock la Save + Cart / Go to Bill). */
(function () {
  'use strict';
  if (window.__vbkBarcodeUx) return;
  window.__vbkBarcodeUx = true;

  var reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}

  /* ---------- styles ---------- */
  var css = [
    '.vbk-bcux-chip{position:fixed;z-index:100000;pointer-events:none;display:flex;align-items:center;gap:6px;max-width:180px;padding:7px 11px;border-radius:999px;background:linear-gradient(135deg,#fff1be,#e5c168);color:#06090e;font:900 12px system-ui,sans-serif;box-shadow:0 10px 26px rgba(0,0,0,.5);will-change:transform,opacity}',
    '.vbk-bcux-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '@keyframes vbkBcuxPulse{0%{transform:scale(1)}40%{transform:scale(1.35)}100%{transform:scale(1)}}',
    '.vbk-bcux-pulse{animation:vbkBcuxPulse .45s cubic-bezier(.2,.8,.2,1)!important}',
    '.vbk-bcux-toast{position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:100001;max-width:520px;margin:0 auto;display:flex;align-items:center;gap:10px;padding:11px 13px;border-radius:16px;background:#052e22;border:2px solid #34d399;color:#ecfdf5;font:800 13px system-ui,sans-serif;box-shadow:0 16px 44px rgba(0,0,0,.6)}',
    '.vbk-bcux-toast .vbk-bcux-tmsg{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.vbk-bcux-toast button{flex:0 0 auto;border:0;border-radius:11px;padding:9px 13px;background:linear-gradient(135deg,#fff1be,#e5c168);color:#06090e;font:1000 12.5px system-ui,sans-serif;cursor:pointer}',
    '.vbk-bcux-panel{position:absolute;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:60;max-width:520px;margin:0 auto;background:#0b101e;border:2px solid #fbbf24;border-radius:20px;padding:13px 14px 14px;color:#fff7db;box-shadow:0 22px 55px rgba(0,0,0,.7);font-family:system-ui,sans-serif}',
    '@keyframes vbkBcuxUp{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}',
    '.vbk-bcux-panel{animation:vbkBcuxUp .28s cubic-bezier(.16,1,.3,1)}',
    '.vbk-bcux-panel h4{margin:0;font-size:15px;font-weight:1000;color:#fde68a}',
    '.vbk-bcux-code{font-family:ui-monospace,monospace;font-size:12.5px;font-weight:800;color:#fcd34d;background:rgba(251,191,36,.12);border:1px dashed rgba(251,191,36,.5);border-radius:9px;padding:3px 8px;display:inline-block;margin-top:5px;word-break:break-all}',
    '.vbk-bcux-panel label{display:block;font-size:11px;font-weight:900;color:#e5c168;margin:10px 0 4px}',
    '.vbk-bcux-panel input{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:12px;border:1.5px solid rgba(229,193,104,.4);background:#05070d;color:#fff;font-size:15px;font-weight:700;outline:none}',
    '.vbk-bcux-panel input:focus{border-color:#34d399}',
    '.vbk-bcux-panel input.vbk-bcux-err{border-color:#f43f5e;box-shadow:0 0 0 3px rgba(244,63,94,.25)}',
    '.vbk-bcux-row{display:grid;grid-template-columns:1fr 92px;gap:9px}',
    '.vbk-bcux-qty{display:flex;align-items:stretch;gap:0}',
    '.vbk-bcux-qty button{width:34px;border:1.5px solid rgba(229,193,104,.4);background:rgba(229,193,104,.14);color:#fde68a;font-size:17px;font-weight:1000;cursor:pointer}',
    '.vbk-bcux-qty button:first-child{border-radius:12px 0 0 12px}',
    '.vbk-bcux-qty button:last-child{border-radius:0 12px 12px 0}',
    '.vbk-bcux-qty input{text-align:center;border-radius:0;border-left:0;border-right:0;padding:11px 2px}',
    '.vbk-bcux-btns{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:13px}',
    '.vbk-bcux-btns button{border:0;border-radius:14px;padding:13px 8px;font:1000 13.5px system-ui,sans-serif;cursor:pointer}',
    '.vbk-bcux-btns button:active{transform:scale(.97)}',
    '.vbk-bcux-add{background:linear-gradient(135deg,#34d399,#10b981);color:#04150e}',
    '.vbk-bcux-save{background:rgba(251,191,36,.16);border:1.5px solid #fbbf24!important;color:#fde68a}',
    '.vbk-bcux-gtb{grid-column:1/-1;background:linear-gradient(135deg,#fff1be,#e5c168);color:#06090e}',
    '.vbk-bcux-x{position:absolute;top:9px;right:9px;width:32px;height:32px;border:0;border-radius:10px;background:rgba(255,255,255,.1);color:#fff;font-weight:1000;cursor:pointer}',
    '.vbk-bcux-last{outline:2.5px solid #10b981!important;outline-offset:-2px;border-radius:12px;background:rgba(16,185,129,.13)!important;transition:background .4s}',
    '@media (prefers-reduced-motion: reduce){.vbk-bcux-panel,.vbk-bcux-pulse{animation:none!important}}'
  ].join('\n');
  var styleEl = document.createElement('style');
  styleEl.id = 'vbk-barcode-ux-css';
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  /* ---------- helpers ---------- */
  function user() { return window.currentUser || null; }
  function cart() { var u = user(); return (u && Array.isArray(u.cart)) ? u.cart : []; }
  function cartQty() { return cart().reduce(function (s, c) { return s + Number(c.qty || 0); }, 0); }
  function cartTotal() {
    if (typeof window.getCartTotal === 'function') { try { return Number(window.getCartTotal()) || 0; } catch (_) {} }
    return cart().reduce(function (s, c) { return s + (c.customSubtotal ? Number(c.customSubtotal) : Math.round(Number(c.qty || 0) * Number(c.price || 0))); }, 0);
  }
  function norm(s) { return String(s || '').replace(/[^0-9A-Za-z]/g, '').toLowerCase(); }
  function findProduct(code) {
    var u = user(); if (!u || !Array.isArray(u.products)) return null;
    var clean = norm(code), no0 = clean.replace(/^0+/, '');
    return u.products.find(function (p) {
      if (!p) return false;
      var fields = [p.barcode, p.serialNo];
      for (var i = 0; i < fields.length; i++) {
        if (fields[i] == null) continue;
        var parts = String(fields[i]).split(/[\s,;]+/);
        for (var j = 0; j < parts.length; j++) {
          var bc = norm(parts[j]);
          if (bc && (bc === clean || bc.replace(/^0+/, '') === no0)) return true;
        }
      }
      return norm(p.name) === clean;
    }) || null;
  }
  function snapshotCart() {
    var m = {};
    cart().forEach(function (c) {
      var k = String(c.productId != null ? c.productId : c.name);
      m[k] = (m[k] || 0) + Number(c.qty || 0);
    });
    return m;
  }
  function diffCart(before) {
    var added = null;
    cart().forEach(function (c) {
      var k = String(c.productId != null ? c.productId : c.name);
      var d = Number(c.qty || 0) - (before[k] || 0);
      if (d > 0 && !added) added = { item: c, delta: d };
    });
    return added;
  }
  function scannerOpen() {
    var m = document.getElementById('vbkBarcodeModal');
    return !!(m && !m.classList.contains('hidden'));
  }
  function cartTarget() {
    if (scannerOpen()) {
      var go = document.querySelector('#vbkBarcodeModal button[onclick*="goToBillFromBarcode"]');
      if (go && go.getBoundingClientRect().width) return go;
    }
    var hdr = document.getElementById('hdrCartBtn');
    if (hdr && hdr.getBoundingClientRect().width) return hdr;
    return document.getElementById('billCartHeading');
  }
  function pulse(el) {
    if (!el || reduced) return;
    el.classList.remove('vbk-bcux-pulse'); void el.offsetWidth; el.classList.add('vbk-bcux-pulse');
  }
  function refreshBadges() {
    var q = cartQty(), label = String(Math.round(q * 10) / 10);
    var hdr = document.getElementById('hdrCartBadge');
    if (hdr) { hdr.textContent = label; pulse(hdr); }
    var go = document.getElementById('bcTopGoCount');
    if (go) { go.textContent = label; pulse(go); }
    if (typeof window.updateBarcodeTopBarV61 === 'function') {
      try { window.updateBarcodeTopBarV61(); } catch (_) {}
    }
  }

  /* ---------- fly-to-cart ---------- */
  function flyToCart(name, price) {
    var target = cartTarget();
    if (!target) return;
    if (reduced || !document.body) { pulse(target); return; }
    var src = document.querySelector('#vbkBarcodeModal .vbk-bc-reticle') ||
              document.getElementById('barcodeDetectedBanner') || target;
    var a = src.getBoundingClientRect(), z = target.getBoundingClientRect();
    if (!z.width) return;
    var sx = a.width ? a.left + a.width / 2 : window.innerWidth / 2;
    var sy = a.width ? a.top + a.height / 2 : window.innerHeight / 2;
    var chip = document.createElement('div');
    chip.className = 'vbk-bcux-chip';
    var icon = document.createElement('span'); icon.textContent = '🛒';
    var label = document.createElement('span');
    label.textContent = String(name || 'Item') + (price ? ' ₹' + price : '');
    chip.appendChild(icon); chip.appendChild(label);
    chip.style.left = sx + 'px'; chip.style.top = sy + 'px';
    chip.style.transform = 'translate(-50%,-50%)';
    document.body.appendChild(chip);
    var dx = (z.left + z.width / 2) - sx, dy = (z.top + z.height / 2) - sy;
    var done = function () { chip.remove(); pulse(target); refreshBadges(); };
    if (chip.animate) {
      var an = chip.animate([
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + (dx * 0.55) + 'px), calc(-50% + ' + (dy * 0.55 - 52) + 'px)) scale(.88)', opacity: .97, offset: .55 },
        { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(.3)', opacity: .4 }
      ], { duration: 620, easing: 'cubic-bezier(.25,.8,.25,1)' });
      an.onfinish = done; an.oncancel = done;
      setTimeout(function () { if (chip.parentNode) done(); }, 850);
    } else { setTimeout(done, 80); }
  }

  /* ---------- toast + cart highlight ---------- */
  var lastAddedName = '';
  function highlightCartRow() {
    var host = document.getElementById('cartItemsList');
    if (!host || !lastAddedName) return false;
    var rows = host.children, found = null;
    for (var i = 0; i < rows.length; i++) {
      rows[i].classList.remove('vbk-bcux-last');
      if (!found && rows[i].textContent.indexOf(lastAddedName) !== -1) found = rows[i];
    }
    if (found) {
      found.classList.add('vbk-bcux-last');
      try { found.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' }); } catch (_) {}
      return true;
    }
    return false;
  }
  function goToCart() {
    hideToast(); hidePanel();
    if (typeof window.goToBillFromBarcodeV61 === 'function' && scannerOpen()) {
      window.goToBillFromBarcodeV61();
    } else {
      if (scannerOpen() && typeof window.closeVbkBarcodeScanner === 'function') window.closeVbkBarcodeScanner();
      if (typeof window.setAppMode === 'function') window.setAppMode('simple');
      if (typeof window.setSimpleTab === 'function') window.setSimpleTab('billing');
      var head = document.getElementById('billCartHeading');
      if (head) head.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    }
    setTimeout(highlightCartRow, 350);
    setTimeout(highlightCartRow, 900);
  }
  var toastEl = null, toastTimer = 0;
  function hideToast() { if (toastEl) { toastEl.remove(); toastEl = null; } clearTimeout(toastTimer); }
  function showToast(item, delta) {
    hideToast();
    toastEl = document.createElement('div');
    toastEl.className = 'vbk-bcux-toast';
    var msg = document.createElement('div');
    msg.className = 'vbk-bcux-tmsg';
    msg.textContent = '✅ ' + item.name + ' ×' + delta + ' added to cart • Total ₹' + cartTotal().toLocaleString('en-IN');
    var btn = document.createElement('button');
    btn.type = 'button'; btn.textContent = 'View Cart →';
    btn.addEventListener('click', goToCart);
    toastEl.appendChild(msg); toastEl.appendChild(btn);
    document.body.appendChild(toastEl);
    toastTimer = setTimeout(hideToast, 4000);
  }
  function onAdded(item, delta) {
    lastAddedName = String(item.name || '');
    flyToCart(item.name, item.price);
    refreshBadges();
    showToast(item, delta);
    setTimeout(highlightCartRow, 120);
  }

  /* ---------- unknown-barcode panel ---------- */
  var panelEl = null, panelCode = '';
  function hidePanel() { if (panelEl) { panelEl.remove(); panelEl = null; panelCode = ''; } }

  function readPanel() {
    var nameEl = panelEl.querySelector('.vbk-bcux-name');
    var rateEl = panelEl.querySelector('.vbk-bcux-rate');
    var qtyEl = panelEl.querySelector('.vbk-bcux-qtyin');
    var name = String(nameEl.value || '').trim();
    var rate = Number(rateEl.value);
    var qty = Math.max(1, Math.round(Number(qtyEl.value) || 1));
    var ok = true;
    nameEl.classList.toggle('vbk-bcux-err', !name); if (!name) ok = false;
    rateEl.classList.toggle('vbk-bcux-err', !(rate > 0)); if (!(rate > 0)) ok = false;
    if (!ok) { (name ? rateEl : nameEl).focus(); return null; }
    return { name: name, rate: rate, qty: qty };
  }

  function addCustomToCart(v) {
    var u = user(); if (!u) return null;
    u.cart = Array.isArray(u.cart) ? u.cart : [];
    var entry = {
      productId: 'BC-CUSTOM-' + norm(panelCode),
      name: v.name, qty: v.qty, price: v.rate, buy: 0,
      barcode: panelCode, _baseProductName: v.name
    };
    if (typeof window.vbkMergeOrPushCartItem === 'function') {
      window.vbkMergeOrPushCartItem(u.cart, entry);
    } else {
      var ex = u.cart.find(function (c) { return String(c.productId) === entry.productId; });
      if (ex) ex.qty = Number(ex.qty || 0) + v.qty; else u.cart.push(entry);
    }
    if (typeof window.saveUser === 'function') window.saveUser();
    if (typeof window.renderAll === 'function') window.renderAll();
    return u.cart.find(function (c) { return String(c.productId) === entry.productId; }) || entry;
  }

  function saveToStockAndCart(v) {
    var u = user(); if (!u) return null;
    u.products = Array.isArray(u.products) ? u.products : [];
    var prod = {
      name: v.name, barcode: panelCode, unit: 'pcs',
      buy: 0, sell: v.rate, stock: v.qty,
      image: (typeof window.generateProductAutoImage === 'function') ? window.generateProductAutoImage(v.name) : '',
      expiry: '', entryDate: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    prod.id = (typeof window.vbkStableProductId === 'function')
      ? window.vbkStableProductId(prod) : ('bc-' + norm(panelCode));
    var existing = u.products.find(function (p) { return String(p.id) === String(prod.id); });
    if (existing) { existing.barcode = panelCode; existing.sell = v.rate; prod = existing; }
    else u.products.push(prod);
    if (typeof window.vbkClearTombstoneForProduct === 'function') {
      try { window.vbkClearTombstoneForProduct(prod); } catch (_) {}
    }
    if (typeof window.saveUser === 'function') window.saveUser();
    if (typeof window.vbkUpsertProductsDirect === 'function') {
      try { window.vbkUpsertProductsDirect([prod]); } catch (_) {}
    }
    if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.rebuildBarcodeCache === 'function') {
      try { window.vbkSupabaseSync.rebuildBarcodeCache(u.products); } catch (_) {}
    }
    try { window.dispatchEvent(new Event('vbk:products-updated')); } catch (_) {}
    if (typeof window.addToCart === 'function') window.addToCart(prod.id, v.qty);
    else if (typeof window.renderAll === 'function') window.renderAll();
    var item = cart().find(function (c) { return String(c.productId) === String(prod.id); });
    return item || { name: prod.name, price: prod.sell, qty: v.qty };
  }

  function showPanel(code) {
    hidePanel(); hideToast();
    panelCode = String(code || '').trim();
    var modal = document.getElementById('vbkBarcodeModal');
    panelEl = document.createElement('div');
    panelEl.className = 'vbk-bcux-panel';
    panelEl.setAttribute('role', 'dialog');
    panelEl.setAttribute('aria-label', 'Unknown barcode add');

    var x = document.createElement('button');
    x.type = 'button'; x.className = 'vbk-bcux-x'; x.textContent = '✕';
    x.addEventListener('click', hidePanel);

    var h = document.createElement('h4');
    h.textContent = '⚠️ This barcode is not saved in stock';
    var sub = document.createElement('div');
    sub.style.cssText = 'font-size:12px;font-weight:700;color:#fde68a;opacity:.85;margin-top:2px';
    sub.textContent = 'Enter name + rate to add to bill 👇';
    var codeEl = document.createElement('span');
    codeEl.className = 'vbk-bcux-code';
    codeEl.textContent = '▦ ' + panelCode;

    var nameLbl = document.createElement('label'); nameLbl.textContent = 'Product Name';
    var nameIn = document.createElement('input');
    nameIn.className = 'vbk-bcux-name'; nameIn.type = 'text';
    nameIn.placeholder = 'e.g. Tata Tea 250g'; nameIn.autocomplete = 'off';

    var row = document.createElement('div'); row.className = 'vbk-bcux-row';
    var rateWrap = document.createElement('div');
    var rateLbl = document.createElement('label'); rateLbl.textContent = 'Rate ₹';
    var rateIn = document.createElement('input');
    rateIn.className = 'vbk-bcux-rate'; rateIn.type = 'number';
    rateIn.inputMode = 'decimal'; rateIn.min = '0'; rateIn.placeholder = '50';
    rateWrap.appendChild(rateLbl); rateWrap.appendChild(rateIn);

    var qtyWrap = document.createElement('div');
    var qtyLbl = document.createElement('label'); qtyLbl.textContent = 'Qty';
    var qtyBox = document.createElement('div'); qtyBox.className = 'vbk-bcux-qty';
    var minus = document.createElement('button'); minus.type = 'button'; minus.textContent = '−';
    var qtyIn = document.createElement('input');
    qtyIn.className = 'vbk-bcux-qtyin'; qtyIn.type = 'number';
    qtyIn.inputMode = 'numeric'; qtyIn.min = '1'; qtyIn.value = '1';
    var plus = document.createElement('button'); plus.type = 'button'; plus.textContent = '+';
    minus.addEventListener('click', function () { qtyIn.value = Math.max(1, (Number(qtyIn.value) || 1) - 1); });
    plus.addEventListener('click', function () { qtyIn.value = (Number(qtyIn.value) || 1) + 1; });
    qtyBox.appendChild(minus); qtyBox.appendChild(qtyIn); qtyBox.appendChild(plus);
    qtyWrap.appendChild(qtyLbl); qtyWrap.appendChild(qtyBox);
    row.appendChild(rateWrap); row.appendChild(qtyWrap);

    var btns = document.createElement('div'); btns.className = 'vbk-bcux-btns';
    var addBtn = document.createElement('button');
    addBtn.type = 'button'; addBtn.className = 'vbk-bcux-add'; addBtn.textContent = '🛒 Add to Cart';
    addBtn.addEventListener('click', function () {
      var v = readPanel(); if (!v) return;
      var item = addCustomToCart(v); hidePanel();
      if (item) onAdded(item, v.qty);
    });
    var saveBtn = document.createElement('button');
    saveBtn.type = 'button'; saveBtn.className = 'vbk-bcux-save'; saveBtn.textContent = '💾 Save to Stock + Cart';
    saveBtn.addEventListener('click', function () {
      var v = readPanel(); if (!v) return;
      var item = saveToStockAndCart(v); hidePanel();
      if (item) onAdded(item, v.qty);
    });
    var gtbBtn = document.createElement('button');
    gtbBtn.type = 'button'; gtbBtn.className = 'vbk-bcux-gtb'; gtbBtn.textContent = '🧾 Go to Bill →';
    gtbBtn.addEventListener('click', function () {
      var v = readPanel(); if (!v) return;
      var item = addCustomToCart(v);
      if (item) lastAddedName = String(item.name || '');
      goToCart();
    });
    btns.appendChild(addBtn); btns.appendChild(saveBtn); btns.appendChild(gtbBtn);

    panelEl.appendChild(x); panelEl.appendChild(h); panelEl.appendChild(sub);
    panelEl.appendChild(codeEl); panelEl.appendChild(nameLbl); panelEl.appendChild(nameIn);
    panelEl.appendChild(row); panelEl.appendChild(btns);

    if (modal && !modal.classList.contains('hidden')) {
      modal.appendChild(panelEl);
    } else {
      /* Background gun scan (Voice / Stocks & Billing): fixed panel on body */
      panelEl.style.position = 'fixed';
      panelEl.style.zIndex = '100002';
      document.body.appendChild(panelEl);
    }
    setTimeout(function () { try { nameIn.focus(); } catch (_) {} }, 250);
  }

  /* ---------- hook scan chain ---------- */
  function hook() {
    var orig = window.handleScannedBarcodeValue;
    if (typeof orig !== 'function' || orig.__vbkBcux) return false;
    var wrapped = async function (rawCode) {
      var code = String(rawCode || '').trim();
      var targetMode = (typeof vbkBarcodeTargetInputId !== 'undefined' && vbkBarcodeTargetInputId);
      if (!code || targetMode || !user()) return orig.apply(this, arguments);
      var before = snapshotCart();
      var result = orig.apply(this, arguments);
      try { await result; } catch (_) {}
      var added = diffCart(before);
      if (added) { hidePanel(); onAdded(added.item, added.delta); return result; }
      /* Nothing added: unknown barcode (not stock-0 decline) -> add panel.
         Small delay lets the existing banner/beep land first. */
      if (!findProduct(code)) {
        setTimeout(function () {
          if (!findProduct(code)) showPanel(code);
        }, 350);
      }
      return result;
    };
    wrapped.__vbkBcux = true;
    window.handleScannedBarcodeValue = wrapped;
    return true;
  }
  if (!hook()) {
    var tries = 0;
    var iv = setInterval(function () { if (hook() || ++tries > 40) clearInterval(iv); }, 500);
  }

  /* Close panel/toast when scanner closes */
  var modal = document.getElementById('vbkBarcodeModal');
  if (modal && window.MutationObserver) {
    new MutationObserver(function () {
      if (modal.classList.contains('hidden')) {
        if (panelEl && modal.contains(panelEl)) hidePanel();
        hideToast();
      }
    }).observe(modal, { attributes: true, attributeFilter: ['class'] });
  }

  window.vbkBarcodeUxShowPanel = showPanel;
  window.vbkBarcodeUxHidePanel = hidePanel;
  window.vbkBarcodeUxFly = flyToCart;
})();
