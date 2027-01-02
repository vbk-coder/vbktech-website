/* step55 audit priority fixes (client-side guards; server RLS still final):
   security admin/employee/staff-exit/UPI, B2B privacy/qty/duplicate,
   billing parallel-cart/merge/voice/photo, advance GST/history, VTeam queue.
   OTP/auto-payment deferred - touch pannala. */
(function () {
  'use strict';
  if (window.__step55Security) return; window.__step55Security = true;
  var num = function (v, d) { var n = Number(v); return isFinite(n) ? n : (d || 0); };
  var user = function () { try { return window.currentUser || null; } catch (e) { return null; } };
  var ls = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var lsDel = function (k) { try { localStorage.removeItem(k); } catch (e) {} };

  /* ---------- 1. Admin session: token illana / expired-na remove ---------- */
  function adminGuard() {
    try {
      var raw = ls('vbk_admin_session_v1'); if (!raw) return;
      var s = JSON.parse(raw);
      var exp = num(s && (s.expiresAt || s.expiry || s.exp), 0);
      var ts = num(s && (s.ts || s.createdAt || s.loginAt), 0);
      var tok = s && (s.token || s.sessionToken || s.adminToken);
      if (!tok || (exp && exp < Date.now()) || (ts && Date.now() - ts > 7 * 864e5)) lsDel('vbk_admin_session_v1');
    } catch (e) { lsDel('vbk_admin_session_v1'); }
  }
  adminGuard();

  /* ---------- 2. Staff detection + UPI guard + exit re-auth ---------- */
  function staffActive() {
    try {
      if (window.__vbkStaffSession || window.vteamSession || window.staffSession) return true;
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i) || '';
        if (/vteam.*(session|member|staff)|staff.*session|employee.*temp/i.test(k) && ls(k)) return true;
      }
    } catch (e) {}
    return false;
  }
  function upiGuard() {
    if (!staffActive()) return;
    try {
      document.querySelectorAll('input').forEach(function (inp) {
        var hint = ((inp.id || '') + ' ' + (inp.name || '') + ' ' + (inp.placeholder || '')).toLowerCase();
        if (hint.indexOf('upi') > -1 && !inp.readOnly) { inp.readOnly = true; inp.title = 'Owner only'; }
      });
    } catch (e) {}
  }
  ['exitRoleWorkspace', 'exitEmployeeTempSession'].forEach(function (name) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__s55) return;
    var wrapped = function () {
      var wasStaff = staffActive();
      var r; try { r = orig.apply(this, arguments); } catch (e) {}
      /* Staff exit -> owner mode direct pogakoodadhu, re-auth (reload = login,
         refresh-login intentional). Queue token-um clear. */
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var k = localStorage.key(i) || '';
          if (/vteam.*(token|session)|staff.*token|employee.*temp/i.test(k)) lsDel(k);
        }
      } catch (e) {}
      if (wasStaff) setTimeout(function () { try { location.reload(); } catch (e) {} }, 60);
      return r;
    };
    wrapped.__s55 = true; window[name] = wrapped;
  });

  /* ---------- 3. XSS: javascript:/data:text/html img + CSP basics ---------- */
  function xssGuard() {
    try {
      document.querySelectorAll('img[src]').forEach(function (im) {
        var s = String(im.getAttribute('src') || '').trim().toLowerCase();
        if (s.indexOf('javascript:') === 0 || s.indexOf('data:text/html') === 0) im.removeAttribute('src');
      });
      if (!document.querySelector('meta[data-s55-csp]')) {
        var m = document.createElement('meta');
        m.setAttribute('http-equiv', 'Content-Security-Policy');
        m.setAttribute('data-s55-csp', '1');
        m.setAttribute('content', "object-src 'none'; base-uri 'self'; img-src 'self' https: data: blob:");
        document.head.appendChild(m);
      }
    } catch (e) {}
  }

  /* ---------- 4. B2B privacy: vera aal order phone/address local-la vendaam ---------- */
  function b2bPrivacy() {
    try {
      var s = window.b2bStore; var u = user(); if (!s || !u) return;
      var myId = String(u.id || u.uniqueId || u.uid || '');
      ['orders', 'b2bOrders', 'myOrders'].forEach(function (key) {
        (s[key] || []).forEach(function (o) {
          if (!o) return;
          var mine = [o.buyerId, o.sellerId, o.userId, o.ownerId].some(function (x) { return x && String(x) === myId; });
          if (!mine) { delete o.buyerPhone; delete o.phone; delete o.address; delete o.buyerAddress; }
        });
      });
    } catch (e) {}
  }

  /* ---------- 5. B2B quantity: pack-size unit first-number thappu fix ---------- */
  var prevRemaining = window.vbkB2bRemainingQty;
  window.vbkB2bRemainingQty = function (p, src) {
    try {
      if (!p) return null;
      if (p._remainingQty != null && isFinite(Number(p._remainingQty))) return Number(p._remainingQty);
      var unitQty = prevRemaining ? prevRemaining(p, src) : null;
      var stock = (p.stockQty != null && isFinite(Number(p.stockQty))) ? Number(p.stockQty) : null;
      if (unitQty != null && stock != null && stock > 0) {
        /* "1kg" pack, stock 100 -> remaining 100. "25kg bag", stock 10 -> 10.
           "22kg" unit, stock default 100 -> unit 22 dhaan (stock > 2x unit). */
        if (unitQty <= 5 && stock > unitQty) return stock;
        if (stock < unitQty && stock <= 50) return stock;
        return unitQty;
      }
      return unitQty != null ? unitQty : stock;
    } catch (e) { return prevRemaining ? prevRemaining(p, src) : null; }
  };

  /* ---------- 6. Duplicate order / double-click guard ---------- */
  document.addEventListener('click', function (ev) {
    try {
      var b = ev.target && ev.target.closest && ev.target.closest('button');
      if (!b) return;
      var t = String(b.textContent || '').trim().toLowerCase();
      if (!/^(order now|place order|confirm order|buy now|pay|paid)/.test(t)) return;
      var now = Date.now();
      if (b.__s55At && now - b.__s55At < 3000) { ev.preventDefault(); ev.stopPropagation(); return; }
      b.__s55At = now;
    } catch (e) {}
  }, true);

  /* ---------- 7. Parallel cart resurrect + extra charge carry ---------- */
  function salesCount() { var u = user(); return u && Array.isArray(u.sales) ? u.sales.length : 0; }
  function clearCartsAfterBill(before) {
    setTimeout(function () {
      try {
        if (salesCount() <= before) return; /* bill mudiyala-na cart touch illa */
        var u = user();
        if (u && Array.isArray(u.parallelCarts)) u.parallelCarts = u.parallelCarts.map(function () { return []; });
        if (Array.isArray(window.parallelCarts)) window.parallelCarts = window.parallelCarts.map(function () { return []; });
        if (u) { u.extraCharge = 0; }
        try { window.extraCharge = 0; } catch (e) {}
        if (typeof window.renderCart === 'function') window.renderCart();
      } catch (e) {}
    }, 400);
  }
  ['checkoutBill', 'confirmGoToBillPaid', 'confirmSplitPaymentCheckout'].forEach(function (name) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__s55) return;
    var wrapped = function () {
      var before = salesCount();
      var r = orig.apply(this, arguments);
      clearCartsAfterBill(before);
      return r;
    };
    wrapped.__s55 = true; window[name] = wrapped;
  });

  /* ---------- 8. Cart merge: vera rate/pack same name merge aagakoodadhu ---------- */
  var origMerge = window.vbkMergeOrPushCartItem;
  if (typeof origMerge === 'function' && !origMerge.__s55) {
    var mergeWrapped = function (cart, entry) {
      try {
        if (Array.isArray(cart) && entry) {
          var clash = cart.find(function (c) {
            return c && entry.name && String(c.name).toLowerCase() === String(entry.name).toLowerCase() &&
              c.id !== entry.id && num(c.price) !== num(entry.price);
          });
          if (clash) { cart.push(entry); return entry; }
        }
      } catch (e) {}
      return origMerge.apply(this, arguments);
    };
    mergeWrapped.__s55 = true; window.vbkMergeOrPushCartItem = mergeWrapped;
  }

  /* ---------- 9. Voice: backspace byte sanitize + mic real stop ---------- */
  var origCaption = window.setBillingAiCaption;
  if (typeof origCaption === 'function' && !origCaption.__s55) {
    var capWrapped = function (txt) {
      if (typeof txt === 'string') txt = txt.replace(/[\b\x00-\x08\x0e-\x1f]/g, '');
      return origCaption.apply(this, arguments.length ? [txt].concat([].slice.call(arguments, 1)) : arguments);
    };
    capWrapped.__s55 = true; window.setBillingAiCaption = capWrapped;
  }
  ['stopFullBillingAiV62', 'stopVoiceBilling', 'stopBillingAi'].forEach(function (name) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__s55) return;
    var wrapped = function () {
      var r; try { r = orig.apply(this, arguments); } catch (e) {}
      ['__vbkRecognition', 'recognition', 'voiceRecognition', 'speechRecognition'].forEach(function (k) {
        try { if (window[k] && window[k].abort) window[k].abort(); } catch (e) {}
        try { if (window[k] && window[k].stop) window[k].stop(); } catch (e) {}
      });
      try { window.isListening = false; window.continuousVoiceActive = false; } catch (e) {}
      return r;
    };
    wrapped.__s55 = true; window[name] = wrapped;
  });

  /* ---------- 10. Photo repeat add guard (photo modal open-na mattum) ---------- */
  var origAdd = window.addToCart;
  if (typeof origAdd === 'function' && !origAdd.__s55) {
    var lastPhotoAdd = {};
    var addWrapped = function () {
      try {
        var photoOpen = !!document.querySelector('[id*="photo" i]:not([style*="display: none"]) video, [id*="Photo"] video');
        var arg = arguments[0];
        var id = arg && (arg.id || arg.productId || arg.name);
        if (photoOpen && id) {
          var now = Date.now();
          if (lastPhotoAdd[id] && now - lastPhotoAdd[id] < 2500) return;
          lastPhotoAdd[id] = now;
        }
      } catch (e) {}
      return origAdd.apply(this, arguments);
    };
    addWrapped.__s55 = true; window.addToCart = addWrapped;
  }

  /* ---------- 11. Advance: GST stamp ella sale-kum + history search/cap ---------- */
  function gstStampAll() {
    try {
      var u = user(); if (!u || !Array.isArray(u.sales)) return;
      /* step49 stampSale sale-la taxable/cgst/sgst freeze pannum; pazhaya
         bill export current GST% vechu maarama irukka ella sale-um stamp. */
      if (typeof window.vbkStampSaleGst === 'function') u.sales.forEach(function (s) { window.vbkStampSaleGst(s); });
    } catch (e) {}
  }
  function historyGuard() {
    try {
      var host = document.querySelector('[id*="history" i], [id*="History"]');
      if (!host || host.querySelector('[data-s55-hsearch]')) return;
      var rows = host.querySelectorAll('tr, .history-row, [class*="bill-row"]');
      if (rows.length < 15) return;
      var inp = document.createElement('input');
      inp.type = 'search'; inp.placeholder = 'Search bills…';
      inp.setAttribute('data-s55-hsearch', '1');
      inp.style.cssText = 'width:100%;padding:10px;margin:6px 0;border-radius:10px;font-size:16px';
      inp.addEventListener('input', function () {
        var q = inp.value.trim().toLowerCase();
        rows.forEach(function (r, i) {
          r.style.display = (!q || r.textContent.toLowerCase().indexOf(q) > -1) && (q || i < 100) ? '' : 'none';
        });
      });
      host.insertBefore(inp, host.firstChild);
      rows.forEach(function (r, i) { if (i >= 100) r.style.display = 'none'; });
    } catch (e) {}
  }

  /* ---------- 12. VTeam queue: dedupe + owner scope ---------- */
  function queueGuard() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i) || '';
        if (!/vteam.*(queue|outbox)|queue.*vteam/i.test(k)) continue;
        var arr = JSON.parse(ls(k) || 'null');
        if (!Array.isArray(arr) || arr.length < 2) continue;
        var seen = {}, kept = [];
        arr.forEach(function (op) {
          var key = String((op && (op.ownerId || op.shopId || ''))) + '|' +
            String((op && (op.uid || op.clientUid || op.id || JSON.stringify(op).slice(0, 80))));
          if (!seen[key]) { seen[key] = 1; kept.push(op); }
        });
        if (kept.length !== arr.length) localStorage.setItem(k, JSON.stringify(kept));
      }
    } catch (e) {}
  }

  function reconcile() {
    adminGuard(); upiGuard(); xssGuard(); b2bPrivacy(); historyGuard(); queueGuard();
  }
  gstStampAll();
  setInterval(reconcile, 2000);
  setTimeout(reconcile, 800);
})();
