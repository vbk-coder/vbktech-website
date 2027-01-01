/* Cart Loose-Weight Edit: Edit panel la ⚖️ Loose Weight toggle.
   Ellaa cart surface: simple/advance (cartItemsList), fullscreen+parallel
   (fsCartItemsList), fullscreen AI (fsAiCartList), Go to Bill review rows. */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  if (window.__vbkCartLoose) return;
  window.__vbkCartLoose = true;

  function $(id) { return document.getElementById(id); }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function cart() { return (window.currentUser && Array.isArray(currentUser.cart)) ? currentUser.cart : []; }
  function products() { return (window.currentUser && Array.isArray(currentUser.products)) ? currentUser.products : []; }
  function baseName(it) { return it._baseProductName || String(it.name || '').replace(/\s*\([^)]*•\s*Grocery\)\s*$/, '').trim(); }
  function findProd(it) {
    var ps = products();
    if (it.productId != null) { var p = ps.find(function (x) { return String(x.id) === String(it.productId); }); if (p) return p; }
    var bn = baseName(it).toLowerCase();
    return ps.find(function (x) { return String(x.name || '').toLowerCase() === bn; }) || null;
  }
  function ratePerKg(it) {
    var p = findProd(it);
    if (p && num(p.ratePerKg) > 0) return num(p.ratePerKg);
    if (it.isLooseWeight && num(it.price) > 0) return num(it.price);
    if (p && num(p.sell) > 0) return num(p.sell);
    return num(it.price);
  }
  function unitOf(it) {
    if (it._looseUnit) return /ml|l/i.test(it._looseUnit) ? 'ml' : 'g';
    var p = findProd(it), u = String((p && p.unit) || it.unit || '').toLowerCase();
    return (u === 'l' || u === 'ml' || u === 'litre' || u === 'liter') ? 'ml' : 'g';
  }
  /* calc: grams/ml + rate per kg/L <-> rupees */
  function calc(o) {
    var rate = num(o.rate), g = num(o.grams), rs = num(o.rupees);
    if (rs > 0 && rate > 0 && !g) g = Math.round(rs / rate * 1000);
    if (g > 0 && rate > 0 && !rs) rs = Math.round(g / 1000 * rate);
    return { grams: g, rupees: rs, kg: Number((g / 1000).toFixed(3)), rate: rate };
  }
  function wlabel(g, unit) {
    if (!g) return '—';
    if (unit === 'ml') return g >= 1000 ? (g / 1000) + 'L' : g + 'ml';
    return g >= 1000 ? (g / 1000) + 'kg' : g + 'g';
  }

  var mode = 'normal'; // 'normal' | 'loose'

  function panelHtml() {
    var wbtns = [50, 100, 250, 500, 1000].map(function (g) {
      return '<button type="button" data-cl-g="' + g + '" style="padding:9px 0;border-radius:10px;background:rgba(245,158,11,.16);border:1px solid rgba(251,191,36,.5);color:#fcd34d;font-weight:900;font-size:12px">' + (g === 1000 ? '1kg' : g + 'g') + '</button>';
    }).join('');
    var rbtns = [10, 20, 50, 100].map(function (r) {
      return '<button type="button" data-cl-r="' + r + '" style="padding:9px 0;border-radius:10px;background:rgba(16,185,129,.16);border:1px solid rgba(52,211,153,.5);color:#6ee7b7;font-weight:900;font-size:12px">₹' + r + '</button>';
    }).join('');
    return '<div id="vbkCartLooseWrap" style="margin-top:2px">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:4px;border-radius:14px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.12)">' +
        '<button type="button" id="vbkClModeNormal" style="padding:10px 0;border-radius:10px;font-weight:900;font-size:12.5px">📦 Normal Qty</button>' +
        '<button type="button" id="vbkClModeLoose" style="padding:10px 0;border-radius:10px;font-weight:900;font-size:12.5px">⚖️ Loose Weight</button>' +
      '</div>' +
      '<div id="vbkClLoosePanel" style="display:none;margin-top:10px;padding:12px;border-radius:16px;background:rgba(245,158,11,.08);border:1px solid rgba(251,191,36,.4)">' +
        '<div id="vbkClTitle" style="font-weight:900;font-size:13px;color:#fde68a;margin-bottom:8px"></div>' +
        '<label style="display:block;font-size:10.5px;font-weight:700;color:#cbd5e1">Rate / kg (₹) — stock rate automatic, venum na maathikalam' +
          '<input id="vbkClRate" type="number" step="any" min="0" style="margin-top:4px;width:100%;padding:10px 12px;border-radius:12px;background:rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.15);color:#fcd34d;font-weight:900;font-size:15px;outline:none;box-sizing:border-box" /></label>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">' +
          '<label style="display:block;font-size:10.5px;font-weight:700;color:#cbd5e1">⚖️ Weight (gram)' +
            '<input id="vbkClGrams" type="number" step="any" min="0" placeholder="250" style="margin-top:4px;width:100%;padding:12px;border-radius:12px;background:rgba(0,0,0,.6);border:1px solid rgba(251,191,36,.45);color:#fff;font-weight:900;font-size:18px;text-align:center;outline:none;box-sizing:border-box" /></label>' +
          '<label style="display:block;font-size:10.5px;font-weight:700;color:#cbd5e1">💰 Amount (₹)' +
            '<input id="vbkClRupees" type="number" step="any" min="0" placeholder="50" style="margin-top:4px;width:100%;padding:12px;border-radius:12px;background:rgba(0,0,0,.6);border:1px solid rgba(52,211,153,.45);color:#6ee7b7;font-weight:900;font-size:18px;text-align:center;outline:none;box-sizing:border-box" /></label>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:10px">' + wbtns + '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:6px">' + rbtns + '</div>' +
        '<div id="vbkClPreview" style="margin-top:10px;text-align:center;font-weight:900;font-size:13px;color:#6ee7b7"></div>' +
      '</div></div>';
  }

  function setMode(m) {
    mode = m;
    var panel = $('vbkClLoosePanel'); if (panel) panel.style.display = m === 'loose' ? 'block' : 'none';
    [['vbkClModeNormal', 'normal'], ['vbkClModeLoose', 'loose']].forEach(function (pair) {
      var b = $(pair[0]); if (!b) return;
      var on = mode === pair[1];
      b.style.background = on ? (pair[1] === 'loose' ? '#f59e0b' : '#334155') : 'transparent';
      b.style.color = on ? (pair[1] === 'loose' ? '#1c1005' : '#fff') : '#94a3b8';
    });
    /* normal qty/rate grid hide in loose mode (panel replaces it) */
    var qty = $('vsEdCartQty');
    if (qty) { var grid = qty.closest('.grid'); if (grid) grid.style.display = m === 'loose' ? 'none' : ''; }
    if (m === 'loose') syncPreview();
  }

  function curItem() {
    var idx = Number(($('vsEdCartIdx') || {}).value);
    return { idx: idx, it: cart()[idx] || null };
  }
  function syncPreview() {
    var c = curItem(); if (!c.it) return;
    var unit = unitOf(c.it);
    var r = calc({ rate: num(($('vbkClRate') || {}).value), grams: num(($('vbkClGrams') || {}).value), rupees: 0 });
    var el = $('vbkClPreview');
    if (el) el.textContent = r.grams > 0 ? (wlabel(r.grams, unit) + ' = ₹' + r.rupees + '  ·  ₹' + r.rate + '/' + (unit === 'ml' ? 'L' : 'kg')) : 'Weight illa amount select pannunga';
    var sub = $('vsEdCartSubPreview');
    if (sub && mode === 'loose') sub.textContent = '₹' + r.rupees.toLocaleString('en-IN');
  }
  function fromGrams() {
    var r = calc({ rate: num($('vbkClRate').value), grams: num($('vbkClGrams').value), rupees: 0 });
    $('vbkClRupees').value = r.rupees || '';
    syncPreview();
  }
  function fromRupees() {
    var rs = num($('vbkClRupees').value);
    var r = calc({ rate: num($('vbkClRate').value), grams: 0, rupees: rs });
    $('vbkClGrams').value = r.grams || '';
    syncPreview();
  }

  function ensurePanel() {
    if ($('vbkCartLooseWrap')) return true;
    var nameInp = $('vsEdCartName'); if (!nameInp) return false;
    var holder = document.createElement('div');
    holder.innerHTML = panelHtml();
    var label = nameInp.closest('label') || nameInp;
    label.parentNode.insertBefore(holder.firstChild, label.nextSibling);
    $('vbkClModeNormal').onclick = function () { setMode('normal'); };
    $('vbkClModeLoose').onclick = function () { setMode('loose'); };
    $('vbkClGrams').addEventListener('input', fromGrams);
    $('vbkClRupees').addEventListener('input', fromRupees);
    $('vbkClRate').addEventListener('input', fromGrams);
    var wrap = $('vbkCartLooseWrap');
    wrap.querySelectorAll('[data-cl-g]').forEach(function (b) {
      b.onclick = function () { $('vbkClGrams').value = b.getAttribute('data-cl-g'); fromGrams(); };
    });
    wrap.querySelectorAll('[data-cl-r]').forEach(function (b) {
      b.onclick = function () { $('vbkClRupees').value = b.getAttribute('data-cl-r'); fromRupees(); };
    });
    return true;
  }

  function initForItem() {
    if (!ensurePanel()) return;
    var c = curItem(); if (!c.it) return;
    var it = c.it, unit = unitOf(it);
    $('vbkClTitle').textContent = '⚖️ ' + baseName(it) + ' — loose weight define pannunga';
    $('vbkClRate').value = ratePerKg(it) || '';
    if (it.isLooseWeight) {
      $('vbkClGrams').value = Math.round(num(it.qty) * 1000) || '';
      fromGrams();
      setMode('loose');
    } else {
      $('vbkClGrams').value = '';
      $('vbkClRupees').value = '';
      setMode('normal');
    }
  }

  function rerender() {
    if (typeof window.saveUser === 'function') saveUser();
    ['renderAll', 'renderCart', 'renderFsAiCartV62', 'renderFsBillCart'].forEach(function (fn) {
      if (typeof window[fn] === 'function') { try { window[fn](); } catch (_) {} }
    });
    var gtb = $('v2GoToBillModal');
    if (gtb && !gtb.classList.contains('hidden') && typeof window.v2OpenGoToBill === 'function') {
      try { window.v2OpenGoToBill(); } catch (_) {} /* Go to Bill total refresh */
    }
  }

  function saveLoose() {
    var c = curItem(); if (!c.it) return false;
    var it = c.it, unit = unitOf(it);
    var nm = String(($('vsEdCartName') || {}).value || '').trim() || baseName(it);
    var rate = num($('vbkClRate').value);
    var r = calc({ rate: rate, grams: num($('vbkClGrams').value), rupees: 0 });
    if (!(r.grams > 0)) { alert('Weight podunga (gram) illa amount select pannunga.'); return true; }
    if (!(rate > 0)) { alert('Rate / kg podunga.'); return true; }
    it._baseProductName = nm.replace(/\s*\([^)]*•\s*Grocery\)\s*$/, '').trim();
    it.name = it._baseProductName + ' (' + wlabel(r.grams, unit) + ' • Grocery)';
    it.qty = r.kg;                 /* kg fraction — bill save la stock deduction correct */
    it.price = rate;               /* rate per kg */
    it.customSubtotal = r.rupees;
    it.isLooseWeight = true;
    it._looseUnit = unit;
    it.unit = unit === 'ml' ? 'L' : 'kg';
    rerender();
    var m = $('vsmartEditCartItemModal'); if (m) m.classList.add('hidden');
    return true;
  }
  function saveNormalConvert() {
    /* loose line -> normal: existing save handles qty/rate; strip loose flags after */
    var c = curItem(); if (!c.it || !c.it.isLooseWeight) return;
    var it = c.it;
    it.name = baseName(it);
    delete it.isLooseWeight; delete it._looseUnit; delete it.customSubtotal;
  }

  function hook() {
    var origOpen = window.openEditCartItemModal;
    if (typeof origOpen === 'function' && !origOpen.__vbkCartLoose) {
      var wrappedOpen = function (idx) {
        var r = origOpen.apply(this, arguments);
        try { initForItem(); } catch (_) {}
        return r;
      };
      wrappedOpen.__vbkCartLoose = true;
      window.openEditCartItemModal = wrappedOpen;
    }
    var origSave = window.saveVsEdCartItem;
    if (typeof origSave === 'function' && !origSave.__vbkCartLoose) {
      var wrappedSave = function () {
        if (mode === 'loose' && $('vbkCartLooseWrap')) return saveLoose();
        saveNormalConvert();
        return origSave.apply(this, arguments);
      };
      wrappedSave.__vbkCartLoose = true;
      window.saveVsEdCartItem = wrappedSave;
    }
  }

  /* ---- Edit entry point ellaa cart surface-layum ---- */
  function attachEdit(hostId, cls) {
    var host = $(hostId); if (!host) return;
    var items = cart();
    Array.prototype.forEach.call(host.children, function (row, i) {
      if (i >= items.length || row.querySelector('.vs-full-edit-btn,.vbk-cl-edit')) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'vbk-cl-edit ' + cls;
      b.textContent = '✏️ Edit';
      b.onclick = function (e) { e.stopPropagation(); if (typeof window.openEditCartItemModal === 'function') window.openEditCartItemModal(i); };
      row.appendChild(b);
    });
  }
  function attachAll() {
    attachEdit('cartItemsList', 'ml-1 px-2 py-1 rounded-lg bg-amber-100 text-amber-950 text-[9.5px] font-black shrink-0');
    attachEdit('fsCartItemsList', 'px-2 py-1 rounded-lg bg-amber-300/20 border border-amber-300/45 text-amber-200 text-[9.5px] font-black shrink-0');
    attachEdit('fsAiCartList', 'px-2 py-1 rounded-lg bg-amber-300/20 border border-amber-300/45 text-amber-200 text-[9.5px] font-black shrink-0');
    attachGoToBill();
  }
  function attachGoToBill() {
    var m = $('v2GoToBillModal');
    if (!m || m.classList.contains('hidden')) return;
    var items = cart();
    /* item rows: .v2-card.v2-row with × qty — order = cart order */
    var rows = Array.prototype.filter.call(m.querySelectorAll('.v2-card.v2-row'), function (row) {
      return /×/.test(row.textContent || '');
    });
    rows.forEach(function (row, i) {
      if (i >= items.length || row.querySelector('.vbk-cl-edit')) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'vbk-cl-edit';
      b.textContent = '⚖️ Edit';
      b.style.cssText = 'margin-left:8px;padding:5px 9px;border-radius:9px;background:rgba(245,158,11,.2);border:1px solid rgba(251,191,36,.55);color:#fcd34d;font-weight:900;font-size:10.5px;flex-shrink:0';
      b.onclick = function (e) {
        e.stopPropagation();
        if (typeof window.openEditCartItemModal === 'function') window.openEditCartItemModal(i);
      };
      row.appendChild(b);
    });
  }

  function start() {
    hook();
    attachAll();
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return; pending = true;
      setTimeout(function () { pending = false; hook(); attachAll(); }, 120);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  window.__vbkCartLooseTest = { calc: calc, wlabel: wlabel, ratePerKg: ratePerKg, unitOf: unitOf, baseName: baseName };
})();
