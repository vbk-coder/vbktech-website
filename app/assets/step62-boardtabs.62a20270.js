/* Step62: Top Sales/Quick/Fast animation varudhu, cart add aagala + Advance tab text hide.
   Root: fly animation click handler unconditional; v2QuickBoardAdd/addToCart
   product id match aagala-na silent return. Step52/60 fallback-um adhe
   function dhaan koopidum, so animation mattum varum cart add aagadhu.
   Fix: press apram qty maaralana direct verified cart push (id/name/tile
   name+price), render+save. Advance/bottom tab labels force visible. */
(function () {
  'use strict';
  if (window.__step62BoardTabs) return;
  window.__step62BoardTabs = true;

  var css =
    /* Advance tabs: press panna / vera tab pona text maraiya koodadhu */
    '#advanceView .vbk-tab-rail-advance>button{opacity:1!important;visibility:visible!important;' +
    'color:#e2e8f0!important;background:rgba(255,255,255,.07)!important;' +
    'border:1px solid rgba(255,255,255,.16)!important;transform:none!important}' +
    '#advanceView .vbk-tab-rail-advance>button span,#advanceView .vbk-tab-rail-advance>button svg{' +
    'opacity:1!important;visibility:visible!important;color:inherit!important}' +
    '#advanceView .vbk-tab-rail-advance>button.text-white,#advanceView .vbk-tab-rail-advance>button[aria-selected="true"]{' +
    'color:#06090e!important;background:linear-gradient(135deg,#fff4cc,#e5c168)!important;border-color:#fde68a!important}' +
    '#advanceView .vbk-tab-rail-advance>button:active{transform:scale(.97)!important}' +
    /* Bottom tabs labels-um eppovum theriyanum */
    '#royalBottomNav button{opacity:1!important;visibility:visible!important;color:#cbd5e1!important}' +
    '#royalBottomNav button span{opacity:1!important;visibility:visible!important;color:inherit!important;' +
    'display:block!important;font-size:10.5px!important;line-height:1.15!important}' +
    '#royalBottomNav button.text-amber-300,#royalBottomNav button.text-\\[\\#e5c168\\]{color:#fcd34d!important}' +
    '#royalBottomNav #rnavCartBadge{display:none}' +
    '#royalBottomNav #rnavCartBadge:not(.hidden){display:block!important;color:#06090e!important}';
  var st = document.createElement('style');
  st.id = 'step62BoardTabsStyle';
  st.textContent = css;
  document.head.appendChild(st);

  function user() { return window.currentUser || null; }
  function products() { var u = user(); return u && Array.isArray(u.products) ? u.products : []; }
  function cartQty(id, name) {
    var u = user(); if (!u || !Array.isArray(u.cart)) return 0;
    return u.cart.reduce(function (s, c) {
      var same = String(c.productId || c.id) === String(id) ||
        (name && String(c.name || '').toLowerCase() === String(name).toLowerCase());
      return same && !c.customSubtotal ? s + Number(c.qty || 0) : s;
    }, 0);
  }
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
    var nameEl = tile.querySelector('.v2-bt-name,.vbk-fast-pad-name,b,span');
    var text = (tile.textContent || '').replace(/\s+/g, ' ').trim();
    var priceM = text.match(/₹\s*([\d,.]+)/);
    var name = nameEl ? (nameEl.textContent || '').trim() : '';
    if (!name || /^₹/.test(name)) name = text.replace(/₹[\d,.]+.*$/, '').replace(/🔥|📌|\+ ADD/gi, '').trim();
    return { id: id == null ? '' : String(id), name: name, price: priceM ? Number(priceM[1].replace(/,/g, '')) : 0 };
  }
  function findProduct(d) {
    var P = products();
    return P.find(function (p) { return String(p.id) === d.id; }) ||
           P.find(function (p) { return p.barcode && String(p.barcode) === d.id; }) ||
           (d.name ? P.find(function (p) {
             return String(p.name || '').toLowerCase() === d.name.toLowerCase();
           }) : null) || null;
  }
  function directAdd(d) {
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
    try { if (typeof window.saveUser === 'function') window.saveUser(); } catch (_) {}
    try { if (typeof window.renderCart === 'function') window.renderCart(); } catch (_) {}
    try { if (typeof window.renderAll === 'function') window.renderAll(); } catch (_) {}
    try { if (typeof window.updateAllTopCartCounters === 'function') window.updateAllTopCartCounters(true); } catch (_) {}
    return cartQty(id, name) > 0;
  }

  var SEL = '.vb-tile[data-add],.v2-board-tile,#fastMovingPhotoPad .vbk-fast-pad-chip,[data-fast-add],[data-qb-add]';
  var down = null;
  document.addEventListener('pointerdown', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest(SEL) : null;
    if (!t || t.classList.contains('vb-new')) { down = null; return; }
    var d = tileData(t);
    if (!d.id && !d.name) { down = null; return; }
    down = { d: d, x: ev.clientX, y: ev.clientY, qty: cartQty(d.id, d.name) };
  }, true);
  document.addEventListener('pointerup', function (ev) {
    if (!down) return;
    var s = down; down = null;
    if (Math.abs(ev.clientX - s.x) > 14 || Math.abs(ev.clientY - s.y) > 14) return;
    /* Click + step52/60 fallback mudiyattum; qty maaralana direct add */
    setTimeout(function () {
      if (cartQty(s.d.id, s.d.name) !== s.qty) return;
      directAdd(s.d);
    }, 520);
  }, true);
  document.addEventListener('pointercancel', function () { down = null; }, true);

  /* Advance tab switch apram labels re-assert */
  function fixTabs() {
    document.querySelectorAll('#advanceView .vbk-tab-rail-advance>button,#royalBottomNav button').forEach(function (b) {
      b.style.opacity = '1'; b.style.visibility = 'visible';
      b.querySelectorAll('span,svg').forEach(function (el) {
        el.style.opacity = '1'; el.style.visibility = 'visible';
      });
    });
  }
  document.addEventListener('click', function (ev) {
    if (ev.target && ev.target.closest &&
        ev.target.closest('#advanceView .vbk-tab-rail-advance>button,#royalBottomNav button')) {
      setTimeout(fixTabs, 30); setTimeout(fixTabs, 250);
    }
  }, true);
  fixTabs();

  window.__step62Test = { tileData: tileData, directAdd: directAdd, cartQty: cartQty, css: css };
})();
