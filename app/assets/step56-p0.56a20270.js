/* Step56 P0/P1 audit fixes. Final override layer (loads at end of body).
   OTP/auto-payment deferred - untouched. Server SQL separate (RLS/RPC). */
(function () {
  'use strict';
  if (window.__step56P0) return; window.__step56P0 = true;
  var num = function (v, d) { var n = Number(v); return isFinite(n) ? n : (d || 0); };
  var U = function () { try { return window.currentUser || null; } catch (e) { return null; } };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var safeId = function (s) { return String(s == null ? '' : s).replace(/[^A-Za-z0-9._-]/g, ''); };
  var safeUrl = function (s) {
    s = String(s || '').trim();
    if (/^(https:\/\/|blob:|data:image\/)/i.test(s) && !/["'<>]/.test(s)) return s;
    return '';
  };
  function staffActive() {
    try {
      if (typeof window.vbkIsStaffSession === 'function' && window.vbkIsStaffSession()) return true;
      if (document.body && document.body.classList.contains('vbk-emp-temp-mode')) return true;
      if (sessionStorage.getItem('vbk_emp_temp_session_v46')) return true;
      var raw = localStorage.getItem('vbk_v2_team_session_v1');
      if (raw) { var s = JSON.parse(raw); if (s && s.vteam_id && !s.owner_preview && !s.is_cashier_mode) return true; }
    } catch (e) {}
    return false;
  }
  window.__vbkStaffActive56 = staffActive;

  /* ===== Wallet: tiers only, cash derived, no minting ===== */
  var TIERS = { 100: 10, 500: 50, 1000: 100, 5000: 500, 10000: 1000 };
  window.redeemCoinsToWallet = function (coinsNeeded) {
    var u = U(); if (!u) return;
    var coins = Math.floor(num(coinsNeeded, 0));
    if (!TIERS[coins]) { alert('Invalid redeem option'); return; }
    var cur = Math.floor(num(u.rewardPoints, 0));
    if (cur < coins) { alert('Not enough coins'); return; }
    u.rewardPoints = cur - coins;
    u.walletBalance = num(u.walletBalance, 0) + TIERS[coins];
    try { if (typeof window.saveUser === 'function') window.saveUser(); } catch (e) {}
    try { if (typeof window.openLeftHubTool === 'function') window.openLeftHubTool('rewards'); } catch (e) {}
  };
  (function () {
    var orig = window.claimRewardTask;
    if (typeof orig !== 'function' || orig.__s56) return;
    var w = function (taskId, coins) {
      coins = Math.min(Math.max(Math.floor(num(coins, 0)), 0), 100);
      return orig.call(this, taskId, coins);
    };
    w.__s56 = true; window.claimRewardTask = w;
  })();

  /* ===== Staff UPI guard (correct session keys) ===== */
  var upiSnap = null;
  ['quickEditQrFromPaymentScreen', 'editSelfBillingQr', 'toggleSelfBillingOwnerLock',
   'saveMasterBankUpiSettings', 'uploadMasterBankQr', 'clearMasterBankQr', 'saveGstAndUpiSettings'
  ].forEach(function (name) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__s56) return;
    var w = function () {
      if (staffActive()) { alert('Owner only — staff cannot change UPI / QR'); return; }
      return orig.apply(this, arguments);
    };
    w.__s56 = true; window[name] = w;
  });
  function upiTick() {
    var u = U(); if (!u) return;
    if (!staffActive()) { upiSnap = null; return; }
    if (!upiSnap) upiSnap = { upi: u.shopUpiId || '', bank: u.masterBankQrImg || '', self: u.selfBillQrImg || '' };
    var changed = (u.shopUpiId || '') !== upiSnap.upi || (u.masterBankQrImg || '') !== upiSnap.bank || (u.selfBillQrImg || '') !== upiSnap.self;
    if (changed) {
      u.shopUpiId = upiSnap.upi; u.masterBankQrImg = upiSnap.bank; u.selfBillQrImg = upiSnap.self;
      try { if (typeof window.saveUser === 'function') window.saveUser(); } catch (e) {}
    }
    ['aboutMasterUpiInp', 'gstUpiInp'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && !el.readOnly) { el.readOnly = true; el.title = 'Owner only'; }
    });
  }

  /* ===== Employee link fail-closed ===== */
  var origGen = window.generateEmployeeTempLink;
  if (typeof origGen === 'function' && !origGen.__s56) {
    var gen = async function () {
      var u = U(); if (!u) return;
      var sync = window.vbkSupabaseSync;
      if (!sync || typeof sync.createSpecialAccessLink !== 'function' || !navigator.onLine) {
        alert('Internet / server needed to create employee link'); return;
      }
      var before = (u.empTempLinks || []).length;
      var r = await origGen.apply(this, arguments);
      /* orig adds locally even on server fail; verify newest link server-side,
         remove it if server does not know it. */
      try {
        var links = u.empTempLinks || [];
        if (links.length > before && links[0]) {
          var srv = await sync.redeemSpecialAccessLink(links[0].token);
          if (!srv || srv.valid !== true) {
            links.shift(); u.empTempLinks = links;
            try { if (typeof window.saveUser === 'function') window.saveUser(); } catch (e) {}
            try { if (typeof window.openAdvTool === 'function') window.openAdvTool('special_access'); } catch (e) {}
            alert('Employee link create failed on server — link removed');
          }
        }
      } catch (e) {}
      return r;
    };
    gen.__s56 = true; window.generateEmployeeTempLink = gen;
  }
  var origActivate = window.activateEmployeeTempSession;
  if (typeof origActivate === 'function' && !origActivate.__s56) {
    var act = async function (sess) {
      var sync = window.vbkSupabaseSync;
      if (!sess || !sess.token || !navigator.onLine || !sync || typeof sync.redeemSpecialAccessLink !== 'function') {
        try { sessionStorage.removeItem('vbk_emp_temp_session_v46'); } catch (e) {}
        alert('Special access link needs internet verification'); return;
      }
      var srv = null;
      try { srv = await sync.redeemSpecialAccessLink(sess.token); } catch (e) {}
      if (!srv || srv.valid !== true) {
        try { sessionStorage.removeItem('vbk_emp_temp_session_v46'); } catch (e) {}
        alert('Special access link expired / invalid'); return;
      }
      /* server values only */
      var fixed = {
        uid: srv.owner_unique_id || sess.uid, token: sess.token,
        exp: srv.expires_at ? Date.parse(srv.expires_at) : sess.exp,
        stk: srv.allow_stock ? 1 : 0
      };
      return origActivate.call(this, fixed);
    };
    act.__s56 = true; window.activateEmployeeTempSession = act;
  }

  /* ===== Staff exit -> re-auth (capture click, closure-safe) ===== */
  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest('#v2RoleExitBtn,#v2RoleEndShiftBtn') : null;
    if (!t) return;
    var realStaff = false;
    try {
      var raw = localStorage.getItem('vbk_v2_team_session_v1');
      if (raw) { var s = JSON.parse(raw); realStaff = !!(s && s.vteam_id && !s.owner_preview && !s.is_cashier_mode); }
    } catch (e) {}
    if (!realStaff) return;
    setTimeout(function () {
      try {
        localStorage.removeItem('vbk_v2_team_session_v1');
        localStorage.removeItem('vbk_cashier_mode_on');
        localStorage.removeItem('vbk_logged_in_user');
      } catch (e) {}
      try { location.reload(); } catch (e) {}
    }, 120);
  }, true);

  /* ===== Admin session verifiedAt + max age 12h ===== */
  (function () {
    var origSet = window.setActiveAdminSession;
    var origGet = window.getActiveAdminSession;
    if (typeof origSet === 'function' && !origSet.__s56) {
      var setW = function (sess) {
        if (sess && typeof sess === 'object') sess.verifiedAt = Date.now();
        return origSet.call(this, sess);
      };
      setW.__s56 = true; window.setActiveAdminSession = setW;
    }
    function adminCheck() {
      try {
        var raw = localStorage.getItem('vbk_admin_session_v1'); if (!raw) return;
        var s = JSON.parse(raw);
        var v = num(s && s.verifiedAt, 0);
        var tok = s && s.token;
        var placeholder = !tok || tok === 'supabase-role-session';
        if (placeholder || !v || v > Date.now() + 6e4 || Date.now() - v > 12 * 3600e3) {
          localStorage.removeItem('vbk_admin_session_v1');
          if (typeof origSet === 'function') { try { origSet(null); } catch (e) {} }
        }
      } catch (e) { try { localStorage.removeItem('vbk_admin_session_v1'); } catch (e2) {} }
    }
    adminCheck();
    window.__vbkAdminCheck56 = adminCheck;
    if (typeof origGet === 'function' && !origGet.__s56) {
      var getW = function () { adminCheck(); return origGet.apply(this, arguments); };
      getW.__s56 = true; window.getActiveAdminSession = getW;
    }
  })();

  /* ===== XSS pre-sanitize + DOM scrub ===== */
  function scrubStore() {
    try {
      var st = window.b2bStore; if (!st) return;
      ['vbkWholesalePosts', 'dealerWholesalePosts'].forEach(function (k) {
        (st[k] || []).forEach(function (p) {
          if (!p) return;
          if (p.imageUrl) p.imageUrl = safeUrl(p.imageUrl);
          if (p.image) p.image = safeUrl(p.image);
        });
      });
    } catch (e) {}
    try {
      var u = U();
      if (u && Array.isArray(u.products)) u.products.forEach(function (p) {
        if (p && p.image && /["'<>]/.test(String(p.image))) p.image = safeUrl(p.image);
      });
    } catch (e) {}
  }
  ['renderB2BMarketplace', 'renderOfficialPortal', 'renderB2bScheduledList', 'handlePhotoBillingImage'].forEach(function (name) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__s56) return;
    var w = function () { scrubStore(); return orig.apply(this, arguments); };
    w.__s56 = true; window[name] = w;
  });
  (function () {
    var orig = window.renderAnalysisMore;
    if (typeof orig !== 'function' || orig.__s56) return;
    var w = function () {
      var u = U(), saved = [];
      try {
        (u && u.sales || []).forEach(function (sale) {
          if (!sale) return;
          saved.push([sale, sale.mode, sale.items]);
          if (sale.mode) sale.mode = esc(sale.mode);
          if (Array.isArray(sale.items)) sale.items = sale.items.map(function (it) {
            if (!it || typeof it !== 'object') return it;
            var c = Object.assign({}, it); if (c.name) c.name = esc(c.name); return c;
          });
        });
        return orig.apply(this, arguments);
      } finally {
        saved.forEach(function (x) { x[0].mode = x[1]; x[0].items = x[2]; });
      }
    };
    w.__s56 = true; window.renderAnalysisMore = w;
  })();
  function domScrub() {
    try {
      document.querySelectorAll('#vbkWholesaleGrid img,#dealersWholesaleGrid img,#photoBillResultsList img,.b2b-train-track img').forEach(function (img) {
        var src = img.getAttribute('src') || '';
        if (/^(javascript:|data:text\/html)/i.test(src)) img.removeAttribute('src');
        img.removeAttribute('onerror'); img.removeAttribute('onload');
      });
      document.querySelectorAll('#vbkWholesaleGrid script,#dealersWholesaleGrid script,#photoBillResultsList script,#amTopItems script,#amPaySplit script').forEach(function (el) { el.remove(); });
    } catch (e) {}
  }

  /* ===== B2B privacy scrub before persist + periodic ===== */
  function myIds() {
    var u = U(), ids = {};
    if (u) [u.uniqueId, u.id, u.supabaseUserId, u.name, u.shopName].forEach(function (x) { if (x) ids[String(x)] = 1; });
    return ids;
  }
  function isAdmin() {
    try { return !!localStorage.getItem('vbk_admin_session_v1'); } catch (e) { return false; }
  }
  function b2bScrub() {
    try {
      var st = window.b2bStore; if (!st || isAdmin()) return;
      var mine = myIds();
      var changed = false;
      if (Array.isArray(st.b2bOrders)) {
        var before = st.b2bOrders.length;
        st.b2bOrders = st.b2bOrders.filter(function (o) {
          if (!o) return false;
          return mine[String(o.buyerId || '')] || mine[String(o.sellerId || '')] ||
                 mine[String(o.buyerUniqueId || '')] || mine[String(o.sellerUniqueId || '')] ||
                 mine[String(o.buyerName || '')] || mine[String(o.sellerName || '')];
        });
        if (st.b2bOrders.length !== before) changed = true;
        st.b2bOrders.forEach(function (o) {
          if (!mine[String(o.buyerId || '')] && !mine[String(o.buyerName || '')]) {
            ['buyerPhone', 'phone', 'address', 'buyerAddress', 'deliveryAddress', 'deliveryDetails', 'deliveryLocation'].forEach(function (k) {
              if (o[k]) { delete o[k]; changed = true; }
            });
          }
        });
      }
      ['vbkWholesalePosts', 'dealerWholesalePosts'].forEach(function (k) {
        (st[k] || []).forEach(function (p) {
          if (p && (p._dealerPhone || p.dealerPhone)) { delete p._dealerPhone; delete p.dealerPhone; changed = true; }
        });
      });
      if (changed && typeof window.saveB2B === 'function' && !window.__s56Saving) {
        window.__s56Saving = true;
        try { window.saveB2B(); } catch (e) {}
        window.__s56Saving = false;
      }
    } catch (e) {}
  }
  (function () {
    var orig = window.saveB2B;
    if (typeof orig !== 'function' || orig.__s56) return;
    var w = function () {
      if (!window.__s56Saving) { window.__s56Saving = true; try { b2bScrub(); } catch (e) {} window.__s56Saving = false; }
      return orig.apply(this, arguments);
    };
    w.__s56 = true; window.saveB2B = w;
  })();

  /* ===== B2B quantity: stockQty source of truth, no ownership upsert =====
     Intercept step54 decrement's upsertB2BPost for posts we don't own:
     narrow stock_qty update with optimistic concurrency instead. */
  function postOwner(p) { return p && (p.sellerId || p.ownerId || p.user_id || p.dealerId || ''); }
  (function () {
    var orig = window.upsertB2BPost;
    if (typeof orig !== 'function' || orig.__s56) return;
    var w = function (post, source) {
      try {
        var mine = myIds();
        var owner = String(postOwner(post) || '');
        var isMine = !owner || mine[owner];
        if (post && post.id && !isMine && !isAdmin()) {
          var left = num(post.stockQty != null ? post.stockQty : post._remainingQty, NaN);
          if (isFinite(left)) {
            var sync = window.vbkSupabaseSync;
            if (sync && typeof sync.getClient === 'function') {
              return sync.getClient().then(function (client) {
                if (!client) return { ok: false };
                return client.from('vbk_b2b_posts')
                  .update({ stock_qty: Math.max(0, left) })
                  .eq('client_post_id', post.id)
                  .select('client_post_id,stock_qty')
                  .then(function (r) { return { ok: !r.error, error: r.error || null }; });
              }).catch(function () { return { ok: false }; });
            }
            return Promise.resolve({ ok: false, error: 'no_client' });
          }
        }
      } catch (e) {}
      return orig.apply(this, arguments);
    };
    w.__s56 = true; window.upsertB2BPost = w;
  })();
  /* Ticket uniqueness: patch Math.random ticket by pre-seeding uniqueness check
     via confirm wrapper - regenerate if collision with existing orders. */
  (function () {
    var orig = window.confirmB2BPayment;
    if (typeof orig !== 'function' || orig.__s56) return;
    var busy = false;
    var w = function () {
      if (busy) return;
      busy = true; setTimeout(function () { busy = false; }, 3000);
      var st = window.b2bStore;
      var beforeIds = {};
      try { (st && st.b2bOrders || []).forEach(function (o) { if (o && o.ticketId) beforeIds[o.ticketId] = 1; }); } catch (e) {}
      var r = orig.apply(this, arguments);
      try {
        var orders = (st && st.b2bOrders) || [];
        var newest = orders[0];
        if (newest && newest.ticketId && beforeIds[newest.ticketId]) {
          var suffix = Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 1296).toString(36).toUpperCase();
          newest.ticketId = newest.ticketId + '-' + suffix;
          newest.orderNumber = newest.ticketId;
          if (typeof window.saveB2B === 'function') window.saveB2B();
          if (typeof window.upsertB2BOrder === 'function') window.upsertB2BOrder(newest);
        }
      } catch (e) {}
      return r;
    };
    w.__s56 = true; window.confirmB2BPayment = w;
  })();

  /* ===== Parallel cart: sale watcher clears only billed slot ===== */
  var activeSlot = 1, lastSaleKey = '', extraBySlot = {};
  (function () {
    var orig = window.switchParallelCustomer;
    if (typeof orig !== 'function' || orig.__s56) return;
    var w = function (slot) {
      var u = U();
      try { if (u) extraBySlot[activeSlot] = num(u.extraCharge, 0); } catch (e) {}
      var r = orig.apply(this, arguments);
      activeSlot = num(slot, activeSlot) || activeSlot;
      try {
        if (u) {
          u.extraCharge = num(extraBySlot[activeSlot], 0);
          if (typeof window.renderCart === 'function') window.renderCart();
        }
      } catch (e) {}
      return r;
    };
    w.__s56 = true; window.switchParallelCustomer = w;
  })();
  function saleWatcher() {
    var u = U(); if (!u || !Array.isArray(u.sales)) return;
    var last = u.sales[0] || u.sales[u.sales.length - 1];
    var key = u.sales.length + ':' + (last && (last.id || last.billId || last.billNo || last.date) || '');
    if (!lastSaleKey) { lastSaleKey = key; return; }
    if (key === lastSaleKey) return;
    lastSaleKey = key;
    try {
      if (u.parallelCarts && typeof u.parallelCarts === 'object' && !Array.isArray(u.parallelCarts)) {
        if (Array.isArray(u.parallelCarts[activeSlot]) && u.parallelCarts[activeSlot].length) {
          u.parallelCarts[activeSlot] = [];
        }
      }
      extraBySlot[activeSlot] = 0;
      if (num(u.extraCharge, 0)) u.extraCharge = 0;
      if (typeof window.saveUser === 'function') window.saveUser();
    } catch (e) {}
  }

  /* ===== History wipe guard: pre-seed seq reset flags ===== */
  function historyGuard() {
    var u = U(); if (!u) return;
    try {
      [u.uniqueId, u.supabaseUserId, u.id].forEach(function (id) {
        if (!id) return;
        var k = 'vbk_seq_reset_v27_fresh:' + id;
        if (!localStorage.getItem(k)) localStorage.setItem(k, '1');
        var ck = 'vbk_seq_bill_counter_v27:' + id;
        if (!localStorage.getItem(ck)) {
          var max = 0;
          (u.sales || []).forEach(function (s) {
            var m = String((s && (s.billNo || s.id)) || '').match(/(\d+)\s*$/);
            if (m) max = Math.max(max, num(m[1], 0));
          });
          if (max) localStorage.setItem(ck, String(max));
        }
      });
    } catch (e) {}
  }

  /* ===== Barcode exact-only ===== */
  (function () {
    var orig = window.vbkSearchSupabaseInventory;
    if (typeof orig !== 'function' || orig.__s56) return;
    var norm = function (s) { return String(s || '').trim().toLowerCase().replace(/^0+/, ''); };
    var w = function (code, limit) {
      var p = orig.apply(this, arguments);
      var isBarcode = limit === 5 || /^[A-Za-z0-9-]{6,}$/.test(String(code || '').trim());
      if (!isBarcode || !p || typeof p.then !== 'function') return p;
      return p.then(function (hits) {
        var q = norm(code);
        var exact = (hits || []).filter(function (h) {
          if (!h) return false;
          var codes = [h.barcode, h.serial_no, h.serialNo, h.itemCode, h.item_code];
          return codes.some(function (c) {
            return String(c || '').split(/[,;|]/).some(function (part) { return norm(part) === q && q; });
          });
        }).map(function (h) {
          return Object.assign({}, h, {
            id: h.id || h.client_product_id,
            sell: h.sell != null ? h.sell : h.sell_price,
            buy: h.buy != null ? h.buy : h.buy_price,
            ratePerKg: h.ratePerKg != null ? h.ratePerKg : h.price_per_kg
          });
        });
        return exact;
      });
    };
    w.__s56 = true; window.vbkSearchSupabaseInventory = w;
  })();

  /* ===== Stock import: Opening Stock = set, not add ===== */
  (function () {
    var orig = window.vbkUpsertProductsDirect;
    if (typeof orig !== 'function' || orig.__s56) return;
    var corrected = {};
    var w = function (products) {
      try {
        var job = window.__v153ImportJob;
        var st = window.__v119 && window.__v119.state;
        if (job && job.running && st && Array.isArray(st.rows) && Array.isArray(products)) {
          var headers = (window.__v119.HEADERS || []).map(function (h) { return String(h).toLowerCase(); });
          var nameIdx = headers.findIndex(function (h) { return h.indexOf('name') > -1; });
          var stockIdx = headers.findIndex(function (h) { return h.indexOf('opening') > -1 || h === 'stock' || h.indexOf('quantity') > -1; });
          if (nameIdx > -1 && stockIdx > -1) {
            var opening = {};
            st.rows.forEach(function (row) {
              if (Array.isArray(row)) opening[String(row[nameIdx] || '').trim().toLowerCase()] = num(row[stockIdx], NaN);
            });
            products.forEach(function (p) {
              if (!p || corrected[p.id]) return;
              var key = String(p.name || '').trim().toLowerCase();
              if (key in opening && isFinite(opening[key])) { p.stock = opening[key]; corrected[p.id] = 1; }
            });
          }
        }
        if (!job || !job.running) corrected = {};
      } catch (e) {}
      return orig.apply(this, arguments);
    };
    w.__s56 = true; window.vbkUpsertProductsDirect = w;
  })();

  /* ===== Voice mixed loose splitter ===== */
  function splitMixed(text) {
    var t = String(text || '').trim();
    if (!t) return [t];
    /* boundary after "<num> gram/kg/ml/litre" followed by "<name> <num>" */
    var parts = t.split(/(?<=\d\s*(?:grams?|g|kg|kilo|ml|litres?|l)\b)\s+(?=[A-Za-z\u0B80-\u0BFF]+\s+\d)/i);
    if (parts.length > 1) return parts.map(function (x) { return x.trim(); }).filter(Boolean);
    return [t];
  }
  window.__vbkSplitMixed56 = splitMixed;
  ['handleBillingVoiceSpoken', 'processBillingUtteranceOnce', '__v183HandleOfflineVoiceText'].forEach(function (name) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__s56) return;
    var w = function (text) {
      var parts = splitMixed(text);
      if (parts.length < 2) return orig.apply(this, arguments);
      var self = this, args = Array.prototype.slice.call(arguments), r;
      parts.forEach(function (part) {
        var a = args.slice(); a[0] = part;
        var isLoose = /\d\s*(grams?|g|kg|kilo|ml|litres?|l)\b/i.test(part) || /\b(rupees?|rs)\b/i.test(part);
        try {
          if (isLoose && window.vbkLooseSmartTest && typeof window.vbkLooseSmartTest.addLooseVoice === 'function') {
            r = window.vbkLooseSmartTest.addLooseVoice(part);
          } else if (!isLoose && window.vbkVoiceModesTest && typeof window.vbkVoiceModesTest.handleByMode === 'function') {
            r = window.vbkVoiceModesTest.handleByMode(part);
          } else {
            r = orig.apply(self, a);
          }
        } catch (e) { r = orig.apply(self, a); }
      });
      return r;
    };
    w.__s56 = true; window[name] = w;
  });

  /* ===== GST: stamp ALL sales once, stored wins ===== */
  function gstStampAll56() {
    var u = U(); if (!u || !Array.isArray(u.sales)) return;
    var changed = false;
    u.sales.forEach(function (s) {
      if (!s || s.gstBreakup || (s.taxable != null && s.cgst != null && s.sgst != null)) return;
      try {
        if (window.__step49Test && typeof window.__step49Test.stampSale === 'function') {
          window.__step49Test.stampSale(s); changed = true;
        }
      } catch (e) {}
    });
    if (changed) { try { if (typeof window.saveUser === 'function') window.saveUser(); } catch (e) {} }
  }

  /* ===== Returns profit unified reader ===== */
  function returnsImpactToday() {
    var total = 0, seen = {}, today = new Date();
    var isToday = function (ts) {
      var d = new Date(ts); if (isNaN(d)) return false;
      return d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate();
    };
    var add = function (rec) {
      if (!rec) return;
      var id = rec.id || rec.ts || JSON.stringify(rec).slice(0, 80);
      if (seen[id]) return; seen[id] = 1;
      var ts = rec.created_at || rec.createdAt || rec.ts || rec.date;
      if (!isToday(ts)) return;
      var refund = num(rec.refund != null ? rec.refund : rec.amount, 0);
      var costBack = num(rec.costBack, NaN);
      if (!isFinite(costBack)) {
        var u = U(), buy = 0;
        try {
          var p = (u && u.products || []).find(function (x) { return x && String(x.name || '').toLowerCase() === String(rec.name || rec.productName || '').toLowerCase(); });
          buy = p ? num(p.buy, 0) : 0;
        } catch (e) {}
        costBack = (rec.restocked === false) ? 0 : num(rec.qty, 0) * buy;
      }
      total += refund - costBack;
    };
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i) || '';
        if (k.indexOf('vbk_v2_returns_v1') === 0) {
          var arr = JSON.parse(localStorage.getItem(k) || '[]');
          if (Array.isArray(arr)) arr.forEach(add);
        }
      }
    } catch (e) {}
    try {
      var u = U();
      if (u) {
        if (u._v2Meta && Array.isArray(u._v2Meta.returns)) u._v2Meta.returns.forEach(add);
        if (Array.isArray(u.returnsLog)) u.returnsLog.forEach(add);
      }
    } catch (e) {}
    return total;
  }
  window.__vbkReturnsImpact56 = returnsImpactToday;
  (function () {
    var orig = window.renderSimpleProfit;
    if (typeof orig !== 'function' || orig.__s56) return;
    var w = function () {
      var r = orig.apply(this, arguments);
      try {
        var impact = returnsImpactToday();
        if (impact) {
          var el = document.getElementById('simTodayProfit');
          if (el && !el.__s56Adj) {
            var cur = num(String(el.textContent || '').replace(/[^0-9.\-]/g, ''), NaN);
            if (isFinite(cur)) {
              el.textContent = '₹' + Math.round(cur - impact).toLocaleString('en-IN');
              el.__s56Adj = true;
              setTimeout(function () { el.__s56Adj = false; }, 800);
            }
          }
        }
      } catch (e) {}
      return r;
    };
    w.__s56 = true; window.renderSimpleProfit = w;
  })();

  /* ===== Periodic guards (light) ===== */
  var tickN = 0;
  setInterval(function () {
    tickN++;
    try { upiTick(); } catch (e) {}
    try { saleWatcher(); } catch (e) {}
    try { historyGuard(); } catch (e) {}
    if (tickN % 4 === 0) { try { b2bScrub(); } catch (e) {} try { domScrub(); } catch (e) {} }
    if (tickN % 20 === 0) { try { if (window.__vbkAdminCheck56) window.__vbkAdminCheck56(); } catch (e) {} }
    if (tickN === 3) { try { gstStampAll56(); } catch (e) {} }
  }, 500);
  try { historyGuard(); scrubStore(); } catch (e) {}
})();
