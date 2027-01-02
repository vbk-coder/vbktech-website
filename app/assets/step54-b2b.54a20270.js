/* step54 B2B rules:
   - Oru product = oru train box mattum (app-18 repeat remove), name+rate+remaining.
   - Dealer/admin post quantity: buy panna remaining koraiyum
     (22kg rice, 13 vangina 9, adutha 9 vangina 0 -> post maraiyum).
   - Zero quantity post market + train rendu-layum hide.
   - Wholesale / Dealer filter + search + train filter + qty sort.
   - Higher quantity (>= bulk) dealer post -> VBK DEALER train (train-rules). */
(function () {
  'use strict';
  var QRE = /(\d+(?:\.\d+)?)\s*(kg|kgs|kilogram|litre|liter|ltr|ml|pc|pcs|piece|pieces|nos|count|bag|bags|carton|cartons|box|boxes|case|cases|tin|tins|packet|packets|pack|packs|dozen|l)\b/i;
  function parseQty(p) {
    var m = QRE.exec(String((p && p.unit) || ''));
    if (m) return { qty: parseFloat(m[1]), unit: m[2].toLowerCase() };
    return null;
  }
  /* Remaining quantity. null = quantity theriyadhu (hide panna koodadhu).
     Dealer post cloud stock_qty default 100/0 unreliable, so unit text
     dhaan source; wholesale stockQty real. */
  function remaining(p, src) {
    if (!p) return null;
    if (p._remainingQty != null && isFinite(Number(p._remainingQty))) return Number(p._remainingQty);
    var q = parseQty(p);
    if (q) return q.qty;
    if (src === 'VBK Wholesale' && p.stockQty != null) return Number(p.stockQty);
    return null;
  }
  function unitWord(p, src) {
    var q = parseQty(p);
    if (q) return q.unit;
    var u = String((p && p.unit) || '').trim();
    return u && !/\d/.test(u) ? u : 'qty';
  }
  window.vbkB2bRemainingQty = remaining;
  window.vbkB2bRemainingLabel = function (p, src) {
    var r = remaining(p, src);
    if (r == null) return '';
    return (Math.round(r * 100) / 100) + ' ' + unitWord(p, src) + ' left';
  };

  function store() { try { return window.b2bStore || b2bStore; } catch (e) { return null; } }
  function save() { try { if (typeof saveB2B === 'function') saveB2B(); } catch (e) {} }
  function rerender() {
    try { if (typeof renderB2BMarketplace === 'function') renderB2BMarketplace(); } catch (e) {}
    try { if (typeof window.renderB2bLiveTrainTicker === 'function') window.renderB2bLiveTrainTicker(); } catch (e) {}
  }
  function syncPost(p, src) {
    try {
      if (window.vbkSupabaseSync && window.vbkSupabaseSync.upsertB2BPost) {
        window.vbkSupabaseSync.upsertB2BPost(p, src);
      }
    } catch (e) {}
  }
  /* Zero quantity post hide (market + train). Quantity theriyadha post
     touch pannadhu. */
  function pruneZero() {
    var s = store(); if (!s) return false;
    var changed = false;
    [['vbkWholesalePosts', 'VBK Wholesale'], ['dealerWholesalePosts', 'Dealers Wholesale']].forEach(function (pair) {
      var arr = s[pair[0]] || [];
      var kept = arr.filter(function (p) {
        var r = remaining(p, pair[1]);
        return r == null || r > 0;
      });
      if (kept.length !== arr.length) { s[pair[0]] = kept; changed = true; }
    });
    if (changed) { save(); }
    return changed;
  }
  window.vbkB2bPruneZero = pruneZero;

  /* Buy -> quantity decrement. 22 - 13 = 9, 9 - 9 = 0 -> post hide. */
  function decrement(p, src, bought) {
    if (!p || !(bought > 0)) return;
    var r = remaining(p, src);
    if (r == null) return; /* quantity theriyadha post: decrement illa */
    var left = Math.max(0, Math.round((r - bought) * 100) / 100);
    p._remainingQty = left;
    p.stockQty = left;
    p.unit = left + ' ' + unitWord(p, src);
    syncPost(p, src); /* cloud: adutha device-layum remaining / zero theriyum */
    pruneZero();
    save(); rerender();
  }
  window.vbkB2bDecrement = decrement;

  /* ---- Filter + search options (wholesale + dealer rendu-me) ---- */
  var trainFilter = 'ALL', sortMode = 'new';
  function injectFilters() {
    var search = document.getElementById('b2bSearchInput');
    if (!search || document.getElementById('b2bTrainFilter54')) return;
    var row = search.parentNode;
    if (!row) return;
    var sel = document.createElement('select');
    sel.id = 'b2bTrainFilter54';
    sel.className = 'px-3 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-900';
    sel.innerHTML = '<option value="ALL">All Trains</option>' +
      (window.vbkTrainNames || []).map(function (n, i) {
        return '<option value="' + i + '">' + n + '</option>';
      }).join('');
    sel.onchange = function () { trainFilter = sel.value; applyCardFilter(); };
    var sort = document.createElement('select');
    sort.id = 'b2bSort54';
    sort.className = sel.className;
    sort.innerHTML = '<option value="new">New First</option>' +
      '<option value="qtyHigh">Quantity High → Low</option>' +
      '<option value="priceLow">Rate Low → High</option>' +
      '<option value="priceHigh">Rate High → Low</option>';
    sort.onchange = function () { sortMode = sort.value; applyCardFilter(); };
    row.appendChild(sel); row.appendChild(sort);
  }
  function postForCard(card, src) {
    var s = store(); if (!s) return null;
    var h = card.querySelector('h3'); if (!h) return null;
    var name = h.textContent.trim();
    var arr = src === 'VBK Wholesale' ? (s.vbkWholesalePosts || []) : (s.dealerWholesalePosts || []);
    return arr.filter(function (p) { return String(p.name || '').trim() === name; })[0] || null;
  }
  function applyCardFilter() {
    [['vbkWholesaleGrid', 'VBK Wholesale'], ['dealersWholesaleGrid', 'Dealers Wholesale']].forEach(function (pair) {
      var grid = document.getElementById(pair[0]); if (!grid) return;
      var cards = Array.prototype.slice.call(grid.children);
      cards.forEach(function (card) {
        var p = postForCard(card, pair[1]);
        if (!p) return;
        var r = remaining(p, pair[1]);
        var hide = (r != null && r <= 0);
        if (!hide && trainFilter !== 'ALL' && typeof window.vbkTrainIndexForPost === 'function') {
          hide = window.vbkTrainIndexForPost(p, pair[1]) !== Number(trainFilter);
        }
        card.style.display = hide ? 'none' : '';
        card._b2bQty = r == null ? -1 : r;
        card._b2bPrice = Number(p.price || 0);
        /* remaining quantity card-la clear-a kaattum */
        var badge = card.querySelector('.vbk-remaining54');
        if (r != null) {
          if (!badge) {
            badge = document.createElement('div');
            badge.className = 'vbk-remaining54';
            badge.style.cssText = 'font-size:11px;font-weight:900;color:#065f46;background:#d1fae5;border:1px solid #34d399;border-radius:999px;padding:3px 10px;display:inline-block;margin-top:6px;margin-left:6px';
            var h = card.querySelector('h3');
            if (h && h.parentNode) h.parentNode.appendChild(badge);
          }
          badge.textContent = '📦 ' + window.vbkB2bRemainingLabel(p, pair[1]);
        }
      });
      if (sortMode !== 'new') {
        cards.sort(function (a, b) {
          if (sortMode === 'qtyHigh') return (b._b2bQty || 0) - (a._b2bQty || 0);
          if (sortMode === 'priceLow') return (a._b2bPrice || 0) - (b._b2bPrice || 0);
          return (b._b2bPrice || 0) - (a._b2bPrice || 0);
        }).forEach(function (c) { grid.appendChild(c); });
      }
    });
  }

  /* ---- Wraps ---- */
  function wrapAll() {
    /* render apram zero hide + filter/search apply */
    if (typeof window.renderB2BMarketplace === 'function' && !window.renderB2BMarketplace._vbk54) {
      var origRender = window.renderB2BMarketplace;
      var wrappedRender = function () {
        pruneZero();
        var r = origRender.apply(this, arguments);
        injectFilters(); applyCardFilter();
        return r;
      };
      wrappedRender._vbk54 = true;
      window.renderB2BMarketplace = wrappedRender;
    }
    /* order qty remaining vida adhigam poga koodadhu */
    if (typeof window.changeTxQty === 'function' && !window.changeTxQty._vbk54) {
      var origQty = window.changeTxQty;
      var wrappedQty = function () {
        var r = origQty.apply(this, arguments);
        try {
          var p = activeTxProduct, src = activeTxSource;
          var left = remaining(p, src);
          if (left != null && activeTxQty > left) {
            activeTxQty = Math.max(1, Math.floor(left));
            if (typeof updateTxTotal === 'function') updateTxTotal();
          }
        } catch (e) {}
        return r;
      };
      wrappedQty._vbk54 = true;
      window.changeTxQty = wrappedQty;
    }
    /* buy confirm -> decrement (order create aana mattum) */
    if (typeof window.confirmB2BPayment === 'function' && !window.confirmB2BPayment._vbk54) {
      var origConfirm = window.confirmB2BPayment;
      var wrappedConfirm = function () {
        var p = null, src = '', qty = 0, before = 0;
        try {
          p = activeTxProduct; src = activeTxSource; qty = Number(activeTxQty || 0);
          var s = store(); before = s && s.b2bOrders ? s.b2bOrders.length : 0;
        } catch (e) {}
        var r = origConfirm.apply(this, arguments);
        try {
          var s2 = store();
          var after = s2 && s2.b2bOrders ? s2.b2bOrders.length : 0;
          if (p && qty > 0 && after > before) decrement(p, src, qty);
        } catch (e) {}
        return r;
      };
      wrappedConfirm._vbk54 = true;
      window.confirmB2BPayment = wrappedConfirm;
    }
    /* publish: unit quantity stockQty-a save (cloud remaining base) */
    ['publishDealerWholesale', 'publishOfficialWholesale'].forEach(function (fn) {
      if (typeof window[fn] !== 'function' || window[fn]._vbk54) return;
      var orig = window[fn];
      var wrapped = function () {
        var r = orig.apply(this, arguments);
        try {
          var s = store();
          var arr = fn === 'publishOfficialWholesale' ? s.vbkWholesalePosts : s.dealerWholesalePosts;
          var src = fn === 'publishOfficialWholesale' ? 'VBK Wholesale' : 'Dealers Wholesale';
          var post = arr && arr[0];
          if (post) {
            var q = parseQty(post);
            if (q && post._remainingQty == null) {
              post._remainingQty = q.qty;
              if (src !== 'VBK Wholesale') post.stockQty = q.qty;
              syncPost(post, src); save();
            }
            /* higher quantity -> dealer train badge refresh */
            post.trainName = typeof window.vbkTrainNameForPost === 'function'
              ? window.vbkTrainNameForPost(post, src) : post.trainName;
          }
        } catch (e) {}
        return r;
      };
      wrapped._vbk54 = true;
      window[fn] = wrapped;
    });
  }
  wrapAll();
  setInterval(function () { wrapAll(); injectFilters(); if (pruneZero()) rerender(); }, 2500);
  setTimeout(function () { pruneZero(); injectFilters(); applyCardFilter(); }, 600);
})();
