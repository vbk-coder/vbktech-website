/* Step78: Top Sales / Quick / Fast press -> cart INSTANT, lag illa.
   Root: step60/62 fallback 340/520ms delay + renderAll heavy — press
   panna fly animation mattum theriyum, cart add late / theriyadhu.
   Fast pad button-ku vbk-fast-pad-chip class-e illa, selector miss.
   Fix: pointerup-laye synchronous direct cart add (renderCart mattum,
   renderAll illa, save debounce), apram varra click add guard-la block
   (double add illa). Scroll panna add aagadhu. */
(function () {
  'use strict';
  if (window.__step78BoardInstant) return;
  window.__step78BoardInstant = true;

  var SEL = '.vb-tile[data-add],.v2-board-tile[data-qb-add],[data-qb-add],[data-fast-add],' +
            '#fastMovingPhotoPad button,#fastMovingPhotoPad .vbk-fast-pad-chip';
  var recent = {}; /* key -> timestamp, click double-add guard */
  var saveTimer = null;

  function user() { return window.currentUser || null; }
  function products() { var u = user(); return u && Array.isArray(u.products) ? u.products : []; }
  function parseOnclickId(tile) {
    var oc = (tile.getAttribute && tile.getAttribute('onclick')) || '';
    var m = oc.match(/(?:addToCart|v2QuickBoardAdd)\(\s*'([^']+)'/) ||
            oc.match(/(?:addToCart|v2QuickBoardAdd)\(\s*"([^"]+)"/) ||
            oc.match(/(?:addToCart|v2QuickBoardAdd)\(\s*([A-Za-z0-9_-]+)/);
    return m ? m[1] : null;
  }
  function tileData(tile) {
    var id = tile.getAttribute('data-add') || tile.getAttribute('data-qb-add') ||
             tile.getAttribute('data-fast-add') || parseOnclickId(tile);
    var text = (tile.textContent || '').replace(/\s+/g, ' ').trim();
    var priceM = text.match(/₹\s*([\d,.]+)/);
    var nameEl = tile.querySelector('.v2-bt-name,.vbk-fast-pad-name');
    var name = nameEl ? (nameEl.textContent || '').trim() : '';
    if (!name) {
      name = text.replace(/₹[\d,.]+.*$/, '')
                 .replace(/^\d+\s+/, '')            /* qty badge */
                 .replace(/📌|🔥|\+ ADD/gi, '').trim();
    }
    return { id: id == null ? '' : String(id), name: name,
             price: priceM ? Number(priceM[1].replace(/,/g, '')) : 0 };
  }
  function findProduct(d) {
    var P = products();
    return P.find(function (p) { return String(p.id) === d.id; }) ||
           P.find(function (p) { return p.barcode && String(p.barcode) === d.id; }) ||
           (d.name ? P.find(function (p) {
             return String(p.name || '').toLowerCase() === d.name.toLowerCase();
           }) : null) || null;
  }
  function cartQty(id, name) {
    var u = user(); if (!u || !Array.isArray(u.cart)) return 0;
    return u.cart.reduce(function (s, c) {
      var same = String(c.productId || c.id) === String(id) ||
        (name && String(c.name || '').toLowerCase() === String(name).toLowerCase());
      return same && !c.customSubtotal ? s + Number(c.qty || 0) : s;
    }, 0);
  }
  function markRecent(d, p) {
    var now = Date.now();
    if (d.id) recent['id:' + d.id] = now;
    if (p && p.id != null) recent['id:' + p.id] = now;
    var nm = (p ? p.name : d.name) || '';
    if (nm) recent['nm:' + String(nm).toLowerCase()] = now;
  }
  function isRecent(pid) {
    if (pid == null) return false;
    var t = recent['id:' + pid];
    if (t && Date.now() - t < 900) return true;
    var p = products().find(function (x) { return String(x.id) === String(pid); });
    if (p) { t = recent['nm:' + String(p.name || '').toLowerCase()];
      if (t && Date.now() - t < 900) return true; }
    return false;
  }

  /* Click-la varra addToCart / v2QuickBoardAdd double add block.
     Vera edathula irundhu add panna (search/grid) guard 900ms mattum. */
  function wrapAdd(name) {
    var fn = window[name];
    if (typeof fn !== 'function' || fn._step78) return;
    var w = function (pid) {
      if (isRecent(pid)) return;
      return fn.apply(this, arguments);
    };
    w._step78 = true;
    window[name] = w;
  }
  function wrapAll() { wrapAdd('addToCart'); wrapAdd('v2QuickBoardAdd'); }
  wrapAll();
  setInterval(function () { if (!document.hidden) wrapAll(); }, 3000);

  function directAdd(d, tile) {
    var u = user(); if (!u) return false;
    if (!Array.isArray(u.cart)) u.cart = [];
    var p = findProduct(d);
    var id = p ? p.id : (d.id || ('board-' + d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')));
    var name = p ? p.name : d.name;
    var price = p ? Number(p.sell || p.price || d.price || 0) : Number(d.price || 0);
    if (!name) return false;
    var ex = u.cart.find(function (c) {
      return (String(c.productId || c.id) === String(id) ||
        String(c.name || '').toLowerCase() === String(name).toLowerCase()) && !c.customSubtotal;
    });
    if (ex) { ex.qty = Number((Number(ex.qty || 0) + 1).toFixed(3)); if (price) { ex.price = price; ex.sell = price; } }
    else u.cart.push({ productId: id, id: id, name: name, qty: 1, price: price, sell: price,
      buy: p ? Number(p.buy || 0) : 0, _baseProductName: name });
    markRecent(d, p);
    /* Light render mattum — renderAll heavy, lag varum */
    try { if (typeof window.renderCart === 'function') window.renderCart(); } catch (_) {}
    try { if (typeof window.updateAllTopCartCounters === 'function') window.updateAllTopCartCounters(true); } catch (_) {}
    try { if (typeof window.playQuickAddBeep === 'function') window.playQuickAddBeep(); } catch (_) {}
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { if (typeof window.saveUser === 'function') window.saveUser(); } catch (_) {}
    }, 150);
    if (tile && tile.isConnected) {
      tile.classList.remove('v2-top-pop'); void tile.offsetWidth;
      tile.classList.add('v2-top-pop');
      var badge = tile.querySelector('.v76-qty');
      if (badge) badge.textContent = cartQty(id, name);
    }
    return cartQty(id, name) > 0;
  }

  var down = null;
  document.addEventListener('pointerdown', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest(SEL) : null;
    if (!t || t.classList.contains('vb-new') || t.classList.contains('vb-empty')) { down = null; return; }
    if (t.disabled) t.disabled = false;
    var d = tileData(t);
    if (!d.id && !d.name) { down = null; return; }
    down = { d: d, tile: t, x: ev.clientX, y: ev.clientY, qty: cartQty(d.id, d.name) };
  }, true);
  document.addEventListener('pointerup', function (ev) {
    if (!down) return;
    var s = down; down = null;
    if (Math.abs(ev.clientX - s.x) > 14 || Math.abs(ev.clientY - s.y) > 14) return; /* scroll */
    directAdd(s.d, s.tile); /* INSTANT — delay illa */
  }, true);
  document.addEventListener('pointercancel', function () { down = null; }, true);

  /* Keyboard / pointer illadha click fallback (30ms check mattum) */
  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest(SEL) : null;
    if (!t || t.classList.contains('vb-new') || t.classList.contains('vb-empty')) return;
    var d = tileData(t);
    if ((!d.id && !d.name) || isRecent(d.id)) return;
    var q0 = cartQty(d.id, d.name);
    setTimeout(function () {
      if (cartQty(d.id, d.name) === q0 && !isRecent(d.id)) directAdd(d, t);
    }, 30);
  }, false);

  window.__step78Test = { tileData: tileData, directAdd: directAdd, cartQty: cartQty, isRecent: isRecent };
})();
