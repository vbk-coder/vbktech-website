
(function () {
  'use strict';

  var K_SEQ_RESET  = 'vbk_seq_reset_v27_fresh';
  var K_SEQ_NUM    = 'vbk_seq_bill_counter_v27';
  var K_CUSTOMERS  = 'vbk_v2_customers_v1';
  var K_LOYALTY    = 'vbk_v2_loyalty_rules_v1';
  var K_VTEAM_MEM  = 'vbk_v2_team_members_v1';
  var K_VTEAM_SESS = 'vbk_v2_team_session_v1';
  var K_BATCHES    = 'vbk_v2_batches_v1';
  var K_STOCK_LOG  = 'vbk_v2_stock_logs_v1';
  var K_SHIFTS     = 'vbk_v2_shifts_v1';
  var K_RETURNS    = 'vbk_v2_returns_v1';
  var K_RATE       = 'vbk_v2_rate_tier';
  var K_BRANCHES   = 'vbk_v2_branches_v1';

  var RATES = [
    { key: 'normal', label: 'Normal' },
    { key: 'dealer', label: 'Dealer' },
    { key: 'wholesale', label: 'Wholesale' },
    { key: 'agent', label: 'Agent' },
    { key: 'gst', label: 'GST' },
    { key: 'vic', label: 'VIC' }
  ];

  function esc(v) { return String(v == null ? '' : v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function num(v, d) { var n = Number(v); return Number.isFinite(n) ? n : (d == null ? 0 : d); }
  function money(n) { var v = Math.round(num(n, 0)); return (v < 0 ? '-₹' : '₹') + Math.abs(v).toLocaleString('en-IN'); }
  function getUser() { try { if (typeof currentUser !== 'undefined' && currentUser) return currentUser; } catch (_) {} return window.currentUser || null; }
  function getTeamSession() { try { return JSON.parse(localStorage.getItem(K_VTEAM_SESS) || 'null'); } catch (_) { return null; } }
  function uid() {
    var s = getTeamSession();
    if (s && s.owner_uid) return String(s.owner_uid);
    var u = getUser();
    return String((u && (u.uniqueId || u.supabaseUserId || u.id)) || 'default');
  }
  function altUids() {
    var keys = [];
    var u = getUser();
    var s = getTeamSession();
    if (s && s.owner_uid) keys.push(String(s.owner_uid));
    if (u && u.uniqueId) keys.push(String(u.uniqueId));
    if (u && u.supabaseUserId) keys.push(String(u.supabaseUserId));
    if (u && u.id) keys.push(String(u.id));
    if (!keys.length) keys.push('default');
    return Array.from(new Set(keys));
  }
  function readJson(k, fb) {
    try {
      var ks = altUids();
      for (var i = 0; i < ks.length; i++) {
        var raw = localStorage.getItem(k + ':' + ks[i]);
        if (raw && raw !== '[]' && raw !== 'null') {
          var v = JSON.parse(raw);
          if (v != null) return v;
        }
      }
      var first = JSON.parse(localStorage.getItem(k + ':' + ks[0]) || 'null');
      return first != null ? first : fb;
    } catch (_) { return fb; }
  }
  function writeJson(k, val) {
    try {
      var str = JSON.stringify(val);
      altUids().forEach(function (id) { localStorage.setItem(k + ':' + id, str); });
    } catch (_) {}
  }
  // --- VTeam safety helpers (shared keys with app-21 cloud connector) ---
  var K_VTEAM_TOMB = 'vbk_v2_team_tombstones_v1';
  var K_VTEAM_PAYOVR = 'vbk_v2_team_pay_override_v1';
  function stripMemberPw(m) {
    if (!m || typeof m !== 'object') return m;
    var c = Object.assign({}, m); delete c.pass; delete c.password; return c;
  }
  function isStaffSession() {
    var sess = getTeamSession();
    return Boolean(sess && sess.vteam_id && !sess.owner_preview && !sess.is_cashier_mode);
  }
  function readScopedMap(k) {
    try { var v = JSON.parse(localStorage.getItem(k + ':' + uid()) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; }
  }
  function writeScopedMap(k, v) {
    try { localStorage.setItem(k + ':' + uid(), JSON.stringify(v)); } catch (_) {}
  }
  function teamTombstones() {
    var t = readScopedMap(K_VTEAM_TOMB);
    return Array.isArray(t) ? t : [];
  }
  function addTeamTombstone(mem) {
    if (!mem) return;
    var list = teamTombstones().filter(function (t) { return String(t.id) !== String(mem.id); });
    list.push({ id: String(mem.id || ''), vteam_id: String(mem.vteam_id || '').toLowerCase(), at: Date.now() });
    try { localStorage.setItem(K_VTEAM_TOMB + ':' + uid(), JSON.stringify(list.slice(-50))); } catch (_) {}
  }
  function isTombstoned(m) {
    if (!m) return false;
    return teamTombstones().some(function (t) {
      if (t.id && m.id && String(t.id) === String(m.id)) return true;
      return !m.id && t.vteam_id && String(m.vteam_id || '').toLowerCase() === t.vteam_id;
    });
  }
  function setPayOverride(mem, value) {
    if (!mem || !mem.id) return;
    var map = readScopedMap(K_VTEAM_PAYOVR);
    map[String(mem.id)] = { value: Boolean(value), vteam_id: String(mem.vteam_id || '').toLowerCase(), at: Date.now() };
    writeScopedMap(K_VTEAM_PAYOVR, map);
  }
  // Purge reversible passwords stored by older builds (member buckets + session).
  function purgeStoredTeamPasswords() {
    try {
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf(K_VTEAM_MEM + ':') !== 0 && k.indexOf('vbk_vteam_members_v1:') !== 0) return;
        var arr = JSON.parse(localStorage.getItem(k) || '[]');
        if (!Array.isArray(arr)) return;
        var dirty = false;
        var clean = arr.map(function (m) { if (m && (m.pass || m.password)) dirty = true; return stripMemberPw(m); });
        if (dirty) localStorage.setItem(k, JSON.stringify(clean));
      });
      var sess = getTeamSession();
      if (sess && (sess.pass || sess.password)) localStorage.setItem(K_VTEAM_SESS, JSON.stringify(stripMemberPw(sess)));
    } catch (_) {}
  }
  function resolveShopName(u) {
    u = u || getUser();
    var nm = (u && (u.shopName || u.storeName)) || '';
    if (nm) { try { localStorage.setItem('vbk_last_shop_name', nm); } catch (_) {} return nm; }
    try { return localStorage.getItem('vbk_last_shop_name') || 'VSmart Store'; } catch (_) { return 'VSmart Store'; }
  }
  function syncMetaToUser(u) {
    if (!u) return;
    try {
      u._v2Meta = {
        updated_at: new Date().toISOString(),
        teamMembers: readJson(K_VTEAM_MEM, []).filter(function (m) { return !isTombstoned(m); }).map(stripMemberPw),
        stockLogs: readJson(K_STOCK_LOG, []).slice(0, 120),
        batches: readJson(K_BATCHES, []).slice(0, 60),
        shifts: readJson(K_SHIFTS, []).slice(0, 100),
        returns: readJson(K_RETURNS, []).slice(0, 200),
        customers: getCustomers().slice(0, 200)
      };
    } catch (_) {}
  }
  function restoreMetaFromUser(u) {
    if (!u) {
      try {
        var udb = JSON.parse(localStorage.getItem('vbk_users_db_v9') || '{}') || {};
        var savedId = localStorage.getItem('vbk_logged_in_user');
        if (savedId && udb[savedId]) u = udb[savedId];
        else {
          Object.values(udb).forEach(function (rec) {
            if (rec && rec._v2Meta) restoreMetaFromUser(rec);
          });
          return;
        }
      } catch (_) {}
    }
    if (!u || !u._v2Meta) return;
    try {
      var m = u._v2Meta;
      var ids = Array.from(new Set([u.uniqueId, u.supabaseUserId, u.id].filter(Boolean).map(String)));
      if (!ids.length) ids = altUids();
      function restoreKey(k, val) {
        if (!Array.isArray(val) || !val.length) return;
        var hasAny = ids.some(function (id) {
          var r = localStorage.getItem(k + ':' + id);
          return r && r !== '[]' && r !== 'null';
        });
        if (!hasAny) {
          var str = JSON.stringify(val);
          ids.forEach(function (id) { localStorage.setItem(k + ':' + id, str); });
        }
      }
      restoreKey(K_VTEAM_MEM, Array.isArray(m.teamMembers) ? m.teamMembers.map(stripMemberPw) : m.teamMembers);
      restoreKey(K_STOCK_LOG, m.stockLogs);
      restoreKey(K_BATCHES, m.batches);
      restoreKey(K_SHIFTS, m.shifts);
      restoreKey(K_RETURNS, m.returns);
      if (Array.isArray(m.customers) && m.customers.length && hasAccountIdentity()) {
        saveCustomers(mergeCustomerLists([getCustomers(), m.customers]));
      }
    } catch (_) {}
  }
  function saveUserSafe() {
    try {
      var u = getUser();
      if (u && u.uniqueId) {
        syncMetaToUser(u);
        var udb = {};
        try { udb = JSON.parse(localStorage.getItem('vbk_users_db_v9') || '{}') || {}; } catch (_) {}
        var realKey = u.uniqueId;
        if (!udb[realKey] && u.supabaseUserId && udb[u.supabaseUserId]) realKey = u.supabaseUserId;
        udb[realKey] = u;
        if (u.uniqueId !== realKey) udb[u.uniqueId] = u;
        /* Strip products/password like main saveUsers(): products live in cloud/IDB,
           storing full list under two keys blew localStorage quota. */
        localStorage.setItem('vbk_users_db_v9', JSON.stringify(udb, (k, v) => (k === 'password' || k === 'products') ? (k === 'products' ? [] : undefined) : v));
        try { if (typeof usersDb !== 'undefined' && usersDb) { usersDb[realKey] = u; usersDb[u.uniqueId] = u; } } catch (_) {}
      }
      if (typeof window.saveUser === 'function') window.saveUser();
      if (navigator.onLine && window.vbkSupabaseSync && typeof window.vbkSupabaseSync.scheduleUserSync === 'function') {
        window.vbkSupabaseSync.scheduleUserSync();
      }
    } catch (_) {}
  }
  function toast(msg, bad) {
    var el = document.getElementById('v2Toast');
    if (!el) {
      el = document.createElement('div'); el.id = 'v2Toast';
      el.style.cssText = 'position:fixed;bottom:22px;left:50%;transform:translateX(-50%);z-index:99999;padding:10px 18px;border-radius:14px;font-size:12.5px;font-weight:800;color:#fff;box-shadow:0 18px 36px -12px rgba(0,0,0,.8);pointer-events:none;transition:opacity .2s ease;max-width:92vw;text-align:center;';
      document.body.appendChild(el);
    }
    el.textContent = msg; el.style.background = bad ? '#be123c' : '#065f46'; el.style.opacity = '1';
    clearTimeout(el._t); el._t = setTimeout(function () { el.style.opacity = '0'; }, 2400);
  }
  function fmtTime(iso) {
    if (!iso) return '-';
    try { var d = new Date(iso); return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) + ' ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }); }
    catch (_) { return String(iso).slice(0, 16); }
  }
  function rateOfProduct(p, tier) {
    if (!p) return 0;
    var normal = num(p.normal_price != null ? p.normal_price : (p.sell != null ? p.sell : p.price), 0);
    if (tier === 'dealer') return num(p.dealer_price || p.dealerRate, 0) || normal;
    if (tier === 'wholesale') return num(p.wholesale_price || p.wholesaleRate, 0) || normal;
    if (tier === 'agent') return num(p.agent_price || p.agentRate, 0) || normal;
    if (tier === 'gst') { var gp = num(p.gstPct != null ? p.gstPct : (p.gst_pct != null ? p.gst_pct : p.gstPercent), 0); if (!(gp > 0)) { var gu = getUser(); gp = num(gu && (gu.gstPercent != null ? gu.gstPercent : gu.gstPct), 0); } gp = Math.max(0, Math.min(100, gp)); return Math.round(normal * (1 + gp / 100) * 100) / 100; }
    if (tier === 'vic') return num(p.vic_price || p.vicRate, 0) || normal;
    return normal;
  }
  function getActiveRate() { return localStorage.getItem(K_RATE) || 'normal'; }
  function setActiveRate(tier) {
    tier = RATES.some(function (r) { return r.key === tier; }) ? tier : 'normal';
    localStorage.setItem(K_RATE, tier);
    var u = getUser();
    if (u && Array.isArray(u.cart) && Array.isArray(u.products)) {
      u.cart.forEach(function (ci) {
        var p = u.products.find(function (x) { return String(x.id) === String(ci.productId || ci.id); });
        if (p && !ci.isOverridePrice) { var pr = rateOfProduct(p, tier); ci.price = pr; ci.sell = pr; }
      });
      saveUserSafe();
      try { if (typeof window.renderCart === 'function') window.renderCart(); } catch (_) {}
    }
    document.querySelectorAll('.v2-rate-sel').forEach(function (el) { el.value = tier; });
    toast('Rate set: ' + tier.toUpperCase());
  }
  window.v2SetRate = setActiveRate;

  // =========================================================================
  // 1. LOGIN INLINE 'INCORRECT' ERROR & SMOOTH BUTTON RESTORE
  // =========================================================================
  window.v2ResetLoginBtn = function () {
    var btn = document.getElementById('btnMainLoginSubmit');
    if (btn) {
      btn.disabled = false;
      btn.classList.remove('is-loading', 'is-success', 'v2-shake');
      btn.removeAttribute('aria-busy');
      btn.innerHTML = '<span>Login</span>';
    }
    document.getElementById('v2LoginErrorBanner')?.classList.add('hidden');
  };
  window.v2ShowLoginSuccess = function () {
    var btn = document.getElementById('btnMainLoginSubmit');
    if (btn) {
      btn.classList.remove('is-loading', 'v2-shake');
      btn.classList.add('is-success');
      btn.innerHTML = '✓';
    }
  };
  document.addEventListener('submit', function (ev) {
    if (ev.target && ev.target.querySelector && ev.target.querySelector('#btnMainLoginSubmit')) {
      var _uid=(document.getElementById('loginIdInput')||{}).value||'',_pwd=(document.getElementById('loginPassInput')||{}).value||'';
      if(!String(_uid).trim()||!String(_pwd).trim())return;
      var btn = document.getElementById('btnMainLoginSubmit');
      if (btn) {
        btn.classList.remove('is-success', 'v2-shake');
        btn.classList.add('is-loading');
        btn.innerHTML = '<span class="vbk-btn-spinner" aria-hidden="true"></span>';
      }
    }
  }, true);
  window.v2ShowLoginIncorrect = function (msg) {
    var btn = document.getElementById('btnMainLoginSubmit');
    var err = document.getElementById('v2LoginErrorBanner');
    if (btn) {
      btn.disabled = false;
      btn.classList.remove('is-loading');
      btn.removeAttribute('aria-busy');
      btn.innerHTML = '<span>Login</span>';
      btn.classList.remove('v2-shake'); void btn.offsetWidth; btn.classList.add('v2-shake');
    }
    if (err) { err.textContent = msg || 'Incorrect'; err.classList.remove('hidden'); }
  };
  document.addEventListener('input', function (e) {
    if (e.target && (e.target.id === 'loginIdInput' || e.target.id === 'loginPassInput')) {
      document.getElementById('v2LoginErrorBanner')?.classList.add('hidden');
    }
  });

  // =========================================================================
  // 2. ONE-TIME RESET & STRICT SEQUENTIAL BILL NUMBERING (Bill 1, Bill 2...)
  // =========================================================================
  function ensureSeqResetOnce() {
    var u = getUser();
    if (!u) return;
    var ks = altUids();
    var alreadyDone = ks.some(function (id) { return Boolean(localStorage.getItem(K_SEQ_RESET + ':' + id)); });
    if (!alreadyDone) {
      u.sales = [];
      ks.forEach(function (id) {
        localStorage.setItem(K_SEQ_RESET + ':' + id, '1');
        localStorage.setItem(K_SEQ_NUM + ':' + id, '0');
      });
      saveUserSafe();
    }
  }
  function nextSeqBillId() {
    var ks = altUids();
    var cur = 0;
    ks.forEach(function (id) {
      var n = parseInt(localStorage.getItem(K_SEQ_NUM + ':' + id) || '0', 10) || 0;
      if (n > cur) cur = n;
    });
    var next = cur + 1;
    ks.forEach(function (id) { localStorage.setItem(K_SEQ_NUM + ':' + id, String(next)); });
    return 'Bill ' + next;
  }

  // =========================================================================
  // 3. DUPLICATE PRODUCT CONSOLIDATION (KEEP BATCH TRACEABILITY!)
  // =========================================================================
  window.v2ConsolidateDuplicateProducts = function () {
    var u = getUser();
    if (!u || !Array.isArray(u.products) || u.products.length < 2) return 0;
    var map = new Map();
    var merged = 0;
    var out = [];
    u.products.forEach(function (p) {
      if (!p || !p.name) return;
      var k = String(p.name).trim().toLowerCase().replace(/s+/g, ' ') + '|' + String(p.unit || 'pc').trim().toLowerCase();
      if (!map.has(k)) {
        var copy = Object.assign({}, p);
        copy._batches = Array.isArray(p._batches) ? p._batches.slice() : [{ id: p.id, stock: num(p.stock, 0), ts: p.updatedAt || Date.now() }];
        map.set(k, copy);
        out.push(copy);
      } else {
        var master = map.get(k);
        master.stock = Number((num(master.stock, 0) + num(p.stock, 0)).toFixed(3));
        master._batches.push({ id: p.id, stock: num(p.stock, 0), ts: p.updatedAt || Date.now() });
        if (!master.image && p.image) master.image = p.image;
        if (!master.barcode && p.barcode) master.barcode = p.barcode;
        merged++;
      }
    });
    if (merged > 0) {
      u.products = out;
      saveUserSafe();
      try { if (typeof window.renderProStocks === 'function') window.renderProStocks(); } catch (_) {}
      try { if (typeof window.renderSimpleAllStocks === 'function') window.renderSimpleAllStocks(); } catch (_) {}
    }
    return merged;
  };

  // =========================================================================
  // 4. CUSTOMER BOOK & AUTOMATED LOYALTY COINS (READ-ONLY BALANCE!)
  // =========================================================================
  // Customer Book: ONE canonical per-account key (K_CUSTOMERS + ':' + uid()).
  // Older builds split data between the unscoped key (index V96) and scoped
  // keys (here, under several id aliases). Merge all of them once, then keep
  // only the canonical scoped key so deletes/updates cannot resurrect.
  function hasAccountIdentity() {
    var sess = getTeamSession();
    if (sess && sess.owner_uid) return true;
    var u = getUser();
    return Boolean(u && (u.uniqueId || u.supabaseUserId || u.id));
  }
  function custDigits(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }
  function mergeCustomerLists(lists) {
    var out = [], byKey = {};
    (lists || []).forEach(function (list) {
      (Array.isArray(list) ? list : []).forEach(function (c) {
        if (!c || typeof c !== 'object') return;
        var key = c.id ? 'id:' + String(c.id) : (custDigits(c.phone) ? 'ph:' + custDigits(c.phone) : '');
        if (!key) return;
        var ex = byKey[key];
        if (!ex && custDigits(c.phone)) {
          ex = out.find(function (x) { return custDigits(x.phone) === custDigits(c.phone); });
          if (ex) byKey[key] = ex;
        }
        if (!ex) {
          var copy = Object.assign({}, c);
          if (!copy.id) copy.id = 'CUST-' + (custDigits(c.phone) || Date.now());
          if (!Array.isArray(copy.history)) copy.history = [];
          byKey[key] = copy; out.push(copy); return;
        }
        if (!String(ex.name || '').trim() && String(c.name || '').trim()) ex.name = c.name;
        if (!ex.city && c.city) ex.city = c.city;
        if (!ex.phone && c.phone) ex.phone = c.phone;
        ex.coins_balance = Math.max(num(ex.coins_balance, 0), num(c.coins_balance, 0));
        ex.total_orders = Math.max(num(ex.total_orders, 0), num(c.total_orders, 0));
        ex.total_spent = Math.max(num(ex.total_spent, 0), num(c.total_spent, 0));
        var seenBill = {};
        ex.history = (Array.isArray(ex.history) ? ex.history : []).concat(Array.isArray(c.history) ? c.history : [])
          .filter(function (h) { var bk = String((h && h.bill_id) || ''); if (!bk) return true; if (seenBill[bk]) return false; seenBill[bk] = 1; return true; });
      });
    });
    return out;
  }
  window.__v2MergeCustomerLists = mergeCustomerLists;
  function readRawList(k) {
    try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return Array.isArray(v) ? v : []; } catch (_) { return []; }
  }
  function getCustomers() {
    var canonKey = K_CUSTOMERS + ':' + uid();
    var lists = [readRawList(canonKey)];
    altUids().forEach(function (id) { if (K_CUSTOMERS + ':' + id !== canonKey) lists.push(readRawList(K_CUSTOMERS + ':' + id)); });
    lists.push(readRawList(K_CUSTOMERS)); // legacy unscoped (V96)
    var merged = mergeCustomerLists(lists);
    if (hasAccountIdentity()) {
      // Persist migration + drop split-brain keys (only when we know the account,
      // so a pre-login read cannot steal another account's legacy list).
      try {
        var canonRaw = localStorage.getItem(canonKey);
        var legacyRaw = localStorage.getItem(K_CUSTOMERS);
        var altRaw = altUids().some(function (id) { return K_CUSTOMERS + ':' + id !== canonKey && localStorage.getItem(K_CUSTOMERS + ':' + id); });
        if (legacyRaw || altRaw || canonRaw !== JSON.stringify(merged)) {
          localStorage.setItem(canonKey, JSON.stringify(merged));
          localStorage.removeItem(K_CUSTOMERS);
          altUids().forEach(function (id) { if (K_CUSTOMERS + ':' + id !== canonKey) localStorage.removeItem(K_CUSTOMERS + ':' + id); });
        }
      } catch (_) {}
    }
    return merged;
  }
  function saveCustomers(arr) {
    var clean = mergeCustomerLists([Array.isArray(arr) ? arr : []]);
    try {
      localStorage.setItem(K_CUSTOMERS + ':' + uid(), JSON.stringify(clean));
      localStorage.removeItem(K_CUSTOMERS);
      altUids().forEach(function (id) { if (id !== uid()) localStorage.removeItem(K_CUSTOMERS + ':' + id); });
    } catch (_) {}
    return clean;
  }
  function getLoyaltyRules() {
    var def = { spend_per_coin: 10, coins_for_rupee: 150, rupee_value: 50 };
    try {
      var canon = JSON.parse(localStorage.getItem(K_LOYALTY + ':' + uid()) || 'null');
      if (canon && typeof canon === 'object') return canon;
      var legacy = JSON.parse(localStorage.getItem(K_LOYALTY) || 'null');
      if (legacy && typeof legacy === 'object') {
        if (hasAccountIdentity()) { localStorage.setItem(K_LOYALTY + ':' + uid(), JSON.stringify(legacy)); localStorage.removeItem(K_LOYALTY); }
        return legacy;
      }
      var alt = readJson(K_LOYALTY, null);
      if (alt && typeof alt === 'object') return alt;
    } catch (_) {}
    return def;
  }
  function saveLoyaltyRules(r) {
    try {
      localStorage.setItem(K_LOYALTY + ':' + uid(), JSON.stringify(r));
      localStorage.removeItem(K_LOYALTY);
    } catch (_) {}
  }
  function coinsToDiscount(coins) {
    var r = getLoyaltyRules();
    var c = Math.max(0, Math.floor(num(coins, 0)));
    var unitCoins = Math.max(1, num(r.coins_for_rupee, 150));
    var unitRs = Math.max(0, num(r.rupee_value, 50));
    return Math.round((c / unitCoins) * unitRs * 100) / 100;
  }
  function billToEarnedCoins(total) {
    var r = getLoyaltyRules();
    var sp = Math.max(1, num(r.spend_per_coin, 10));
    return Math.floor(Math.max(0, num(total, 0)) / sp);
  }

  // =========================================================================
  // 5. MULTI-BRANCH SUPABASE-GATED SWITCHER (LOCKED BY DEFAULT!)
  // =========================================================================
  var branchState = { enabled: false, branches: [], active: 'Branch 1' };
  function decorMultiBranchTile() {
    var tile = document.getElementById('advTile_branches');
    if (!tile) return;
    var oldTag = tile.querySelector('.v2-lock-tag');
    if (!branchState.enabled) {
      if (!oldTag) {
        var tag = document.createElement('span'); tag.className = 'v2-lock-tag'; tag.textContent = '🔒 Locked';
        tile.appendChild(tag);
      }
      tile.onclick = function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        toast('Multi-Branch requires Admin approval.', true);
      };
    } else {
      if (oldTag) oldTag.remove();
      tile.onclick = function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        openBranchSwitcherModal();
      };
    }
  }
  function openBranchSwitcherModal() {
    var m = ensureModal('v2BranchModal', 'v2-modal-sheet');
    var list = branchState.branches.length ? branchState.branches : [{ branch_code: 'B1', branch_name: 'Branch 1' }, { branch_code: 'B2', branch_name: 'Branch 2' }];
    m.querySelector('.v2-modal-sheet').innerHTML =
      '<div class="v2-row" style="margin-bottom:10px"><b style="font-size:15px;color:#fde68a">🏬 Multi-Branch Switcher</b><button type="button" data-m-close="1" class="v2-btn v2-btn-sm">✕</button></div>' +
      '<div style="display:grid;gap:8px">' + list.map(function (b) {
        var active = branchState.active === b.branch_name;
        return '<button type="button" class="v2-card v2-row" data-pick-branch="' + esc(b.branch_name) + '" style="width:100%;text-align:left;cursor:pointer;border-color:' + (active ? '#10b981' : 'rgba(148,163,184,.25)') + '"><b>' + esc(b.branch_name) + '</b><span class="v2-badge ' + (active ? 'v2-badge-green' : 'v2-badge-amber') + '">' + (active ? 'Active' : 'Switch') + '</span></button>';
      }).join('') + '</div>';
    m.onclick = function (ev) {
      if (ev.target === m || ev.target.closest('[data-m-close]')) { m.classList.add('hidden'); return; }
      var pb = ev.target.closest('[data-pick-branch]');
      if (pb) { branchState.active = pb.getAttribute('data-pick-branch'); m.classList.add('hidden'); toast('Switched to ' + branchState.active); }
    };
    m.classList.remove('hidden');
  }
  async function checkMultiBranchAccess() {
    var u = getUser();
    if (u && typeof u.vteam_multibranch_connect === 'boolean') {
      branchState.enabled = Boolean(u.vteam_allow) && Boolean(u.vteam_multibranch_connect);
    }
    try {
      var c = window.supabaseClient || (window.vbkSupabaseSync && await window.vbkSupabaseSync.getClient());
      if (c && typeof c.rpc === 'function' && navigator.onLine) {
        var r = await c.rpc('vbk_get_branch_access');
        if (r && r.data && r.data.ok) {
          branchState.enabled = Boolean(r.data.enabled) && (!(u && typeof u.vteam_multibranch_connect === 'boolean') || Boolean(u.vteam_multibranch_connect));
          branchState.branches = Array.isArray(r.data.branches) ? r.data.branches : [];
        }
      }
    } catch (_) {}
    decorMultiBranchTile();
  }

  // =========================================================================
  // 6. SIMPLIFIED BILL CARD + 'GO TO BILL' + PARTIAL COIN REDEMPTION
  // =========================================================================
  var gtbState = { mode: 'Cash', customerId: null, redeemCoins: 0, paid: false, lastSale: null, busy: false };

  function ensureModal(id, sheetCls) {
    var m = document.getElementById(id);
    if (!m) {
      m = document.createElement('div'); m.id = id; m.className = 'v2-modal-bg hidden';
      m.innerHTML = '<div class="' + (sheetCls || 'v2-modal-sheet') + '"></div>';
      document.body.appendChild(m);
    }
    return m;
  }

  function injectCartGoToBillBar() {
    var card = document.getElementById('vbkMainBillCartCard');
    if (!card || document.getElementById('v2CartGtbWrap')) return;
    var wrap = document.createElement('div');
    wrap.id = 'v2CartGtbWrap';
    wrap.style.cssText = 'display:grid;gap:8px;margin-top:6px;';
    wrap.innerHTML =
      '<div class="v2-row">' +
        '<label style="font-size:11px;font-weight:800;color:#cbd5e1;display:flex;align-items:center;gap:6px">Rate ' +
          '<select class="v2-rate-btn v2-rate-sel" onchange="window.v2SetRate(this.value)">' +
            RATES.map(function (r) { return '<option value="' + r.key + '"' + (getActiveRate() === r.key ? ' selected' : '') + '>' + r.label + '</option>'; }).join('') +
          '</select>' +
        '</label>' +
      '</div>' +
      '<button type="button" id="v2MainGoToBillBtn" class="v2-gtb-btn" onclick="window.v2OpenGoToBill()">Go to Bill →</button>';
    card.appendChild(wrap);
  }

  function cartItems() {
    var u = getUser(); if (!u) return [];
    if (Array.isArray(u.cart) && u.cart.length) return u.cart;
    // Unify with parallel slots: if live cart was clobbered but the active
    // C1/C2/C3 slot still holds items, restore from there.
    var pc = u.parallelCarts || {};
    var slot = (typeof window.activeParallelSlot !== 'undefined' && window.activeParallelSlot) || 1;
    var fromSlot = pc[slot] || pc[String(slot)];
    if (Array.isArray(fromSlot) && fromSlot.length) { u.cart = JSON.parse(JSON.stringify(fromSlot)); return u.cart; }
    return Array.isArray(u.cart) ? u.cart : [];
  }
  function cartSubtotal() {
    return cartItems().reduce(function (sum, it) {
      var q = num(it.qty != null ? it.qty : 1, 1);
      var p = num(it.price != null ? it.price : it.sell, 0);
      return sum + (it.customSubtotal != null ? num(it.customSubtotal, 0) : q * p);
    }, 0);
  }

  window.v2OpenGoToBill = function () {
    if (!cartItems().length || cartSubtotal() <= 0) { toast('Cart is empty — add items first!', true); return; }
    gtbState.paid = false; gtbState.redeemCoins = 0; gtbState.lastSale = null; gtbState.customerId = null;
    renderGoToBillModal();
  };

  function renderGoToBillModal() {
    var m = ensureModal('v2GoToBillModal', 'v2-modal-sheet');
    var sh = m.querySelector('.v2-modal-sheet');
    var items = cartItems();
    var sub = cartSubtotal();
    var cust = gtbState.customerId ? getCustomers().find(function (c) { return String(c.id) === String(gtbState.customerId); }) : null;
    var maxRedeem = cust ? Math.max(0, Math.floor(num(cust.coins_balance, 0))) : 0;
    var redeem = Math.min(maxRedeem, Math.max(0, Math.floor(num(gtbState.redeemCoins, 0))));
    gtbState.redeemCoins = redeem;
    var disc = Math.min(sub, coinsToDiscount(redeem));
    var grand = Math.max(0, sub - disc);
    var earned = billToEarnedCoins(grand);

    if (gtbState.paid && gtbState.lastSale) {
      sh.innerHTML =
        '<div style="text-align:center;padding:10px 0">' +
          '<div style="font-size:44px">✅</div>' +
          '<h3 style="margin:4px 0;font-size:18px;font-weight:900;color:#6ee7b7">' + esc(gtbState.lastSale.id) + ' PAID!</h3>' +
          '<div style="font-size:13px;color:#cbd5e1">' + money(gtbState.lastSale.total) + ' (' + esc(gtbState.lastSale.mode) + ')' + (gtbState.lastSale.coins_earned ? ' · +' + gtbState.lastSale.coins_earned + ' coins earned' : '') + '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px">' +
            '<button type="button" class="v2-btn v2-btn-gold" data-gtb-act="receipt">🧾 Bill</button>' +
            '<button type="button" class="v2-btn v2-btn-ok" data-gtb-act="wa">💬 WA</button>' +
            '<button type="button" class="v2-btn" data-gtb-act="share">📤 Share</button>' +
          '</div>' +
          '<button type="button" class="v2-btn" style="width:100%;margin-top:10px" data-m-close="1">✓ Done / New Bill</button>' +
        '</div>';
    } else {
      sh.innerHTML =
        '<div class="v2-row" style="margin-bottom:10px">' +
          '<b style="font-size:15px;color:#fde68a">🧾 Go to Bill</b>' +
          '<div style="display:flex;gap:6px;align-items:center">' +
            '<select class="v2-rate-btn v2-rate-sel" data-gtb-rate="1">' +
              RATES.map(function (r) { return '<option value="' + r.key + '"' + (getActiveRate() === r.key ? ' selected' : '') + '>Select Rate: ' + r.label + '</option>'; }).join('') +
            '</select>' +
            '<button type="button" data-m-close="1" class="v2-btn v2-btn-sm">✕</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:grid;gap:5px;max-height:170px;overflow-y:auto;margin-bottom:10px">' +
          (items.map(function (it) {
            var q = num(it.qty != null ? it.qty : 1, 1);
            var p = num(it.price != null ? it.price : it.sell, 0);
            return '<div class="v2-card v2-row" style="padding:8px 10px;font-size:12px"><span><b>' + esc(it.name || 'Item') + '</b> × ' + q + '</span><b>' + money(it.customSubtotal != null ? it.customSubtotal : q * p) + '</b></div>';
          }).join('') || '<div class="v2-card" style="text-align:center;color:#94a3b8;font-size:12px">Cart is empty. Add items first.</div>') +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">' +
          '<button type="button" class="v2-btn" data-gtb-act="edit">✏️ Edit Bill</button>' +
          '<button type="button" class="v2-btn v2-btn-gold" data-gtb-act="cust">👥 Customer Book</button>' +
        '</div>' +
        (cust ? '<div class="v2-card" style="margin-bottom:10px;border-color:rgba(16,185,129,.45)">' +
          '<div class="v2-row" style="font-size:12px"><b>👤 ' + esc(cust.name) + ' (' + esc(cust.phone) + ')</b><span class="v2-badge v2-badge-amber">Coins: ' + maxRedeem + '</span></div>' +
          '<div class="v2-row" style="margin-top:6px;font-size:11.5px">' +
            '<span>Redeem points (max ' + maxRedeem + '):</span>' +
            '<input id="v2RedeemCoinsInp" type="number" min="0" max="' + maxRedeem + '" value="' + redeem + '" class="v2-input" style="width:92px;padding:5px 8px" />' +
          '</div>' +
          '<div style="font-size:10.5px;color:#6ee7b7;margin-top:4px">Discount: ' + money(disc) + ' · Remaining: ' + (maxRedeem - redeem) + ' coins · Earn: +' + earned + '</div>' +
        '</div>' : '') +
        '<div class="v2-card v2-row" style="margin-bottom:10px"><span style="font-size:12px;color:#94a3b8">Total Payable</span><b style="font-size:22px;color:#6ee7b7">' + money(grand) + '</b></div>' +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px">' +
          ['Cash','UPI','Card','Kadan'].map(function (pm) {
            return '<button type="button" class="v2-tab ' + (gtbState.mode === pm ? 'active' : '') + '" style="text-align:center;padding:8px 4px" data-gtb-mode="' + pm + '">' + (pm === 'Kadan' ? 'Credit' : pm) + '</button>';
          }).join('') +
        '</div>' +
        (function () {
          var u2 = getUser() || {};
          var upiMissing = gtbState.mode === 'UPI' && !String(u2.shopUpiId || '').includes('@') && !u2.masterBankQrImg;
          return (upiMissing
            ? '<div style="margin-bottom:10px;padding:10px 12px;border-radius:12px;background:rgba(245,158,11,.16);border:1px solid rgba(251,191,36,.55);color:#fcd34d;font-size:12px;font-weight:800;text-align:center">⚠️ Please set your UPI ID — About → Bank QR &amp; Master UPI Settings</div>'
            : '') +
            '<button type="button" class="v2-gtb-btn" data-gtb-act="pay"' + (upiMissing ? ' disabled style="opacity:.45;pointer-events:none"' : '') + '>✓ Paid (' + (gtbState.mode === 'Kadan' ? 'Credit' : esc(gtbState.mode)) + ' · ' + money(grand) + ')</button>';
        })();
    }

    m.onclick = function (ev) {
      if (ev.target === m || ev.target.closest('[data-m-close]')) { m.classList.add('hidden'); return; }
      var modeBtn = ev.target.closest('[data-gtb-mode]');
      if (modeBtn) { gtbState.mode = modeBtn.getAttribute('data-gtb-mode'); renderGoToBillModal(); return; }
      var actBtn = ev.target.closest('[data-gtb-act]');
      if (!actBtn) return;
      var act = actBtn.getAttribute('data-gtb-act');
      if (act === 'edit') { m.classList.add('hidden'); document.getElementById('vbkMainBillCartCard')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      else if (act === 'cust') { openCustomerLookupModal(function (c) { gtbState.customerId = c.id; gtbState.redeemCoins = 0; renderGoToBillModal(); }); }
      else if (act === 'pay') { confirmGoToBillPaid(); }
      else if (act === 'receipt' && gtbState.lastSale) { window.v2OpenDigitalBill(gtbState.lastSale.id); }
      else if (act === 'wa' && gtbState.lastSale) { window.open('https://wa.me/?text=' + encodeURIComponent(billTextOf(gtbState.lastSale)), '_blank'); }
      else if (act === 'share' && gtbState.lastSale) { var t = billTextOf(gtbState.lastSale); if (navigator.share) navigator.share({ title: gtbState.lastSale.id, text: t }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast('Copied!'); }); }
    };
    var selRate = sh.querySelector('[data-gtb-rate]');
    if (selRate) selRate.onchange = function () { setActiveRate(selRate.value); renderGoToBillModal(); };
    var redInp = sh.querySelector('#v2RedeemCoinsInp');
    if (redInp) redInp.oninput = function () { gtbState.redeemCoins = Math.max(0, Math.min(maxRedeem, Math.floor(num(redInp.value, 0)))); renderGoToBillModal(); };
    m.classList.remove('hidden');
  }

  function confirmGoToBillPaid() {
    if (gtbState.busy) return;
    var items = cartItems();
    var mEl = document.getElementById('v2GoToBillModal');
    var showGtbErr = function (msg) {
      if (mEl) {
        var eb = mEl.querySelector('#v2GtbErr');
        if (!eb) {
          eb = document.createElement('div'); eb.id = 'v2GtbErr';
          eb.style.cssText = 'margin-bottom:8px;padding:8px 10px;border-radius:10px;background:rgba(225,29,72,.2);border:1px solid rgba(251,113,133,.5);color:#fda4af;font-size:11.5px;font-weight:800;text-align:center;';
          var sh = mEl.querySelector('.v2-modal-sheet');
          if (sh) sh.insertBefore(eb, sh.firstChild);
        }
        eb.textContent = msg;
      }
      toast(msg, true);
    };
    if (!items.length || cartSubtotal() <= 0) { showGtbErr('Cart is empty — add items first!'); return; }
    if (gtbState.mode === 'UPI') {
      var _uUpi = getUser() || {};
      if (!String(_uUpi.shopUpiId || '').includes('@') && !_uUpi.masterBankQrImg) {
        showGtbErr('⚠️ Please set your UPI ID — About → Bank QR & Master UPI Settings');
        return;
      }
    }
    var u = getUser();
    if (!u) { showGtbErr('Store session not loaded — please re-login'); return; }
    // Hard stock limit guard (only block when requested exceeds tracked positive stock)
    for (var i = 0; i < items.length; i++) {
      var ci = items[i];
      var p = (u.products || []).find(function (x) { return String(x.id) === String(ci.productId || ci.id); });
      var req = num(ci.qty != null ? ci.qty : 1, 1);
      if (p && req > num(p.stock, 0)) {
        showGtbErr('Insufficient stock for "' + (p.name || 'Item') + '"! Available: ' + num(p.stock, 0) + ', Requested: ' + req);
        return;
      }
    }
    gtbState.busy = true;
    setTimeout(function () { gtbState.busy = false; }, 600);

    try { ensureSeqResetOnce(); } catch (_) {}
    var sub = cartSubtotal();
    var custs = getCustomers();
    var cust = gtbState.customerId ? custs.find(function (c) { return String(c.id) === String(gtbState.customerId); }) : null;
    var redeem = cust ? Math.min(num(cust.coins_balance, 0), Math.max(0, Math.floor(num(gtbState.redeemCoins, 0)))) : 0;
    var disc = Math.min(sub, coinsToDiscount(redeem));
    var grand = Math.max(0, Math.round(sub - disc));
    var earned = cust ? billToEarnedCoins(grand) : 0;
    var teamSess = getTeamSession();

    var bill = {
      id: nextSeqBillId(),
      shop_name: resolveShopName(u),
      ts: Date.now(),
      time: new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
      mode: gtbState.mode,
      payment_mode: gtbState.mode,
      rate_tier: getActiveRate(),
      subtotal: Math.round(sub),
      coin_discount: disc,
      coins_redeemed: redeem,
      coins_earned: earned,
      total: grand,
      items: JSON.parse(JSON.stringify(items)),
      customer_id: cust ? cust.id : null,
      customer_name: cust ? cust.name : null,
      vteam_member_id: teamSess ? teamSess.id : null,
      vteam_member_name: teamSess ? teamSess.name : null,
      vteam_role: teamSess ? teamSess.role : null,
      created_by_vteam: Boolean(teamSess)
    };

    // Deduct stock atomically & log sale deduction for Stock Updater / Manager visibility!
    items.forEach(function (ci) {
      var p = (u.products || []).find(function (x) { return String(x.id) === String(ci.productId || ci.id); });
      var qSold = num(ci.qty != null ? ci.qty : 1, 1);
      if (p) {
        p.stock = Math.max(0, Number((num(p.stock, 0) - qSold).toFixed(3)));
        try {
          addStockLog({
            product_name: p.name, delta_qty: -qSold, unit: p.unit || 'pcs', price: num(ci.price || p.sell, 0),
            type: 'Sale (' + bill.id + ')', actor_name: teamSess ? teamSess.name : 'Owner',
            actor_vteam_id: teamSess ? teamSess.vteam_id : 'OWNER', actor_role: teamSess ? teamSess.role : 'owner',
            created_at: new Date().toISOString()
          });
        } catch (_) {}
      }
    });
    if (!Array.isArray(u.sales)) u.sales = [];
    u.sales.unshift(bill); if(window.__v76EnqueueBill)window.__v76EnqueueBill(bill);
    u.cart = [];

    if (cust) {
      cust.coins_balance = Math.max(0, Math.floor(num(cust.coins_balance, 0) - redeem + earned));
      cust.total_orders = num(cust.total_orders, 0) + 1;
      cust.total_spent = num(cust.total_spent, 0) + grand;
      if (!Array.isArray(cust.history)) cust.history = [];
      cust.history.unshift({ bill_id: bill.id, total: grand, mode: bill.mode, earned: earned, redeemed: redeem, date: bill.time });
      saveCustomers(custs);
    }

    saveUserSafe();
    document.getElementById('receiptModal')?.classList.add('hidden');
    document.getElementById('v2GoToBillModal')?.classList.add('hidden');
    try { if (typeof window.renderCart === 'function') window.renderCart(); } catch (_) {}
    try { if (typeof window.updateAllTopCartCounters === 'function') window.updateAllTopCartCounters(true); } catch (_) {}
    try { if (typeof window.renderProStocks === 'function') window.renderProStocks(); } catch (_) {}
    try { if (typeof window.renderSimpleAllStocks === 'function') window.renderSimpleAllStocks(); } catch (_) {}
    try { if (typeof window.renderBillingHistory === 'function') window.renderBillingHistory(); } catch (_) {}
    try { if (typeof window.v2RenderLowStockCar === 'function') window.v2RenderLowStockCar(); } catch (_) {}

    gtbState.lastSale = bill; gtbState.paid = true;
    try { renderHistoryPanel(); } catch (_) {}
    if (_v2RoleState.active && typeof renderRolePanelContent === 'function') { try { renderRolePanelContent(); } catch (_) {} }
    toast('✓ ' + bill.id + ' Paid (' + money(grand) + ')!');
    // Automatically open the 3D Animated Digital Receipt WITH Store Watermark!
    window.v2OpenDigitalBill(bill.id);
  }

  // =========================================================================
  // 7. DIGITAL BILL RECEIPT POPUP
  // =========================================================================
  function billTextOf(s) {
    var shop = s.shop_name || resolveShopName();
    var lines = [shop + ' — ' + s.id, 'Date: ' + (s.time || fmtTime(s.ts))];
    if (s.vteam_member_name) lines.push('Cashier: ' + s.vteam_member_name);
    lines.push('------------------------');
    (s.items || []).forEach(function (it) {
      var q = num(it.qty, 1), p = num(it.price != null ? it.price : it.sell, 0);
      lines.push((it.name || 'Item') + ' ' + q + ' x ₹' + p + ' = ' + money(it.customSubtotal != null ? it.customSubtotal : q * p));
    });
    lines.push('------------------------');
    lines.push('TOTAL: ' + money(s.total) + ' (' + (s.payment_mode || s.mode || 'Cash') + ' PAID)');
    return lines.join('\n');
  }
  window.v2OpenDigitalBill = function (billId) {
    var u = getUser();
    var s = ((u && u.sales) || []).find(function (x) { return String(x.id) === String(billId); });
    if (!s) return;
    var m = ensureModal('v2DigitalBillModal', 'v2-receipt-sheet');
    var sh = m.querySelector('.v2-receipt-sheet');
    sh.classList.add('v2-receipt-3d');
    var shop = s.shop_name || resolveShopName(u);
    var wmItems = '';
    for (var wi = 0; wi < 8; wi++) wmItems += '<span>' + esc(shop) + '</span>';
    var rows = (s.items || []).map(function (it) {
      var q = num(it.qty, 1), p = num(it.price != null ? it.price : it.sell, 0);
      return '<tr style="border-bottom:1px dashed #cbd5e1"><td style="padding:7px 2px;font-weight:700">' + esc(it.name || 'Item') + '</td><td style="text-align:center;color:#475569">' + q + ' × ₹' + p + '</td><td style="text-align:right;font-weight:800">' + money(it.customSubtotal != null ? it.customSubtotal : q * p) + '</td></tr>';
    }).join('');
    sh.innerHTML =
      '<div class="v2-wm-layer" aria-hidden="true">' + wmItems + '</div>' +
      '<div style="position:relative;z-index:2">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:10px">' +
          '<div><div style="font-size:19px;font-weight:900;letter-spacing:-0.01em;color:#0f172a">' + esc(shop) + '</div><div style="font-size:11px;color:#475569"><b>' + esc(s.id) + '</b> · ' + esc(s.time || fmtTime(s.ts)) + (s.rate_tier ? ' · ' + esc(String(s.rate_tier).toUpperCase()) : '') + '</div>' +
          (s.vteam_member_name ? '<div style="font-size:11px;color:#4f46e5;font-weight:800">Staff: ' + esc(s.vteam_member_name) + '</div>' : '<div style="font-size:10.5px;color:#059669;font-weight:800">Main Owner Bill</div>') + '</div>' +
          '<button type="button" data-m-close="1" class="v2-no-print" style="background:#e2e8f0;color:#0f172a;border:0;border-radius:10px;padding:6px 10px;font-weight:900;cursor:pointer">✕</button>' +
        '</div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:10px"><thead><tr style="border-bottom:1px solid #0f172a;font-size:10px;color:#475569;text-transform:uppercase"><th style="text-align:left;padding:4px 2px">Item</th><th>Qty × Rate</th><th style="text-align:right;padding:4px 2px">Amount</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        (num(s.coin_discount, 0) > 0 ? '<div style="display:flex;justify-content:space-between;font-size:11.5px;color:#059669;font-weight:800;margin-bottom:6px"><span>Loyalty Discount (' + num(s.coins_redeemed, 0) + ' coins)</span><span>-' + money(s.coin_discount) + '</span></div>' : '') +
        '<div style="display:flex;justify-content:space-between;align-items:center;background:#ecfdf5;border:1.5px solid #34d399;border-radius:14px;padding:11px 12px;margin-bottom:10px"><div><div style="font-size:10px;font-weight:800;color:#047857">TOTAL (' + esc(s.payment_mode || s.mode || 'Cash') + ')</div><div style="font-size:23px;font-weight:900;color:#064e3b">' + money(s.total) + '</div></div><span class="v2-paid-seal">✓ PAID</span></div>' +
        '<div style="text-align:center;font-size:10px;font-weight:700;color:#64748b;margin-bottom:8px">Thank you for shopping at ' + esc(shop) + '!</div>' +
        '<div class="v2-no-print" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px"><button type="button" onclick="window.print()" style="padding:9px;border-radius:10px;border:0;background:#0f172a;color:#fff;font-size:11.5px;font-weight:800;cursor:pointer">🖨 Print</button><button type="button" data-db-wa="1" style="padding:9px;border-radius:10px;border:0;background:#059669;color:#fff;font-size:11.5px;font-weight:800;cursor:pointer">💬 WhatsApp</button><button type="button" data-db-share="1" style="padding:9px;border-radius:10px;border:0;background:#4f46e5;color:#fff;font-size:11.5px;font-weight:800;cursor:pointer">📤 Share</button></div>' +
      '</div>';
    m.onclick = function (ev) {
      if (ev.target === m || ev.target.closest('[data-m-close]')) m.classList.add('hidden');
      else if (ev.target.closest('[data-db-wa]')) window.open('https://wa.me/?text=' + encodeURIComponent(billTextOf(s)), '_blank');
      else if (ev.target.closest('[data-db-share]')) { var tx = billTextOf(s); if (navigator.share) navigator.share({ title: shop + ' — ' + s.id, text: tx }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(tx).then(function () { toast('Copied bill!'); }); }
    };
    m.classList.remove('hidden');
  };

  // =========================================================================
  // 8. BILLING HISTORY: MAIN BILLS | VTEAM BILLS + GOLDEN GLOW + ZERO JUMP
  // =========================================================================
  var histState = { tab: 'main', cashier: null };
  function renderHistoryPanel() {
    var host = document.getElementById('advSec_history');
    if (!host) return;
    var box = document.getElementById('v2HistoryPanel');
    if (!box) {
      box = document.createElement('div'); box.id = 'v2HistoryPanel'; box.className = 'v2-panel';
      box.addEventListener('click', function (ev) {
        var t = ev.target.closest('[data-hb]');
        if (t) window.v2OpenDigitalBill(t.getAttribute('data-hb'));
      });
      host.insertBefore(box, host.firstChild);
    }
    Array.from(host.children).forEach(function (ch) { if (ch.id !== 'v2HistoryPanel') ch.style.display = 'none'; });

    var sales = (getUser() && Array.isArray(getUser().sales)) ? getUser().sales : [];
    var totalSalesAmt = sales.reduce(function (a, s) { return a + num(s.total, 0); }, 0);
    var hdr =
      '<div class="v2-row" style="margin-bottom:10px">' +
        '<div><h3 style="margin:0;font-size:16px;font-weight:900;color:#fde68a">🧾 Bills History</h3><div style="font-size:11px;color:#94a3b8">' + sales.length + ' Bills · Total: ' + money(totalSalesAmt) + '</div></div>' +
        '<span class="v2-badge v2-badge-green">' + sales.length + ' Saved</span>' +
      '</div>';
    var body = '<div class="v2-hist-grid">' + sales.map(function (s) {
      var staffTag = (s.vteam_member_name || s.created_by_vteam)
        ? '<span class="v2-badge v2-badge-amber">' + esc(s.vteam_member_name || 'Staff') + '</span>'
        : '<span class="v2-badge v2-badge-green">Owner</span>';
      var payTag = esc(s.payment_mode || s.mode || 'Cash');
      var rateTag = s.rate_tier ? esc(String(s.rate_tier).toUpperCase()) : 'NORMAL';
      return '<button type="button" class="v2-hist-box v2-bill-glow v2-3d-card" data-hb="' + esc(s.id) + '">' +
        '<div class="v2-row"><b style="color:#fde68a;font-size:14.5px">' + esc(s.id) + '</b>' + staffTag + '</div>' +
        '<div style="font-size:11px;color:#cbd5e1">' + esc(s.time || fmtTime(s.ts)) + ' · ' + (s.items || []).length + ' item(s)</div>' +
        '<div class="v2-row" style="margin-top:auto;padding-top:6px;border-top:1px dashed rgba(245,208,118,.22)">' +
          '<span style="font-size:10px;color:#94a3b8;font-weight:800">' + payTag + ' · ' + rateTag + '</span>' +
          '<b style="color:#6ee7b7;font-size:17px">' + money(s.total) + '</b>' +
        '</div>' +
      '</button>';
    }).join('') + '</div>';
    if (!sales.length) body = '<div class="v2-card" style="text-align:center;color:#94a3b8;font-size:12px">No bills saved yet. Fresh start begins at <b>Bill 1</b>!</div>';
    box.innerHTML = hdr + body;
  }

  // =========================================================================
  // 9. STOCK LOGS, BATCHES ('BATCH UP' MOVED INTO STOCK UPDATE!)
  // =========================================================================
  var stkState = { tab: 'all', updaterFilter: '', recentScope: 'mine' };
  function getBatches() { return readJson(K_BATCHES, []); }
  function saveBatches(arr) { writeJson(K_BATCHES, arr); }
  function getStockLogs() { return readJson(K_STOCK_LOG, []); }
  function addStockLog(entry) { var arr = getStockLogs(); arr.unshift(entry); writeJson(K_STOCK_LOG, arr.slice(0, 400)); }
  function getShifts() { return readJson(K_SHIFTS, []); }
  function saveShifts(arr) { writeJson(K_SHIFTS, arr.slice(0, 300)); }

  function openBatchesViewModal() {
    var m = ensureModal('v2BatchesViewModal', 'v2-modal-sheet');
    var sh = m.querySelector('.v2-modal-sheet');
    function draw() {
      var batches = getBatches();
      sh.innerHTML =
        '<div class="v2-row" style="margin-bottom:10px"><b style="font-size:15px;color:#fde68a">📦 Saved Batches (' + batches.length + ')</b><div style="display:flex;gap:6px"><button type="button" class="v2-btn v2-btn-ok v2-btn-sm" data-bv-add="1">➕ Batch Up</button><button type="button" data-m-close="1" class="v2-btn v2-btn-sm">✕</button></div></div>' +
        (batches.map(function (b) {
          return '<div class="v2-card v2-3d-card" style="margin-bottom:8px">' +
            '<div class="v2-row"><b style="color:#fde68a">📦 ' + esc(b.name) + '</b><div style="display:flex;gap:6px;align-items:center"><span class="v2-badge v2-badge-green">' + (b.items || []).length + ' items</span><button type="button" class="v2-btn v2-btn-bad v2-btn-sm" data-del-batch="' + esc(b.id) + '">✕</button></div></div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:7px">' + (b.items || []).map(function (it) { return '<span class="v2-badge v2-badge-amber">' + esc(it.name) + ' (' + num(it.stock, 0) + ')</span>'; }).join('') + '</div>' +
          '</div>';
        }).join('') || '<div class="v2-card" style="text-align:center;color:#94a3b8;font-size:12px">No batches yet. Tap <b>➕ Batch Up</b> to group products!</div>');
    }
    m.onclick = function (ev) {
      if (ev.target === m || ev.target.closest('[data-m-close]')) { m.classList.add('hidden'); return; }
      if (ev.target.closest('[data-bv-add]')) { m.classList.add('hidden'); window.v2OpenBatchUpModal(); return; }
      var db = ev.target.closest('[data-del-batch]');
      if (db) { saveBatches(getBatches().filter(function (b) { return b.id !== db.getAttribute('data-del-batch'); })); draw(); ensureScanBatchBar(); }
    };
    draw();
    m.classList.remove('hidden');
  }

  function ensureScanBatchBar() {
    var host = document.getElementById('advSec_scan');
    if (!host) return;
    var bar = document.getElementById('v2ScanBatchBar');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'v2ScanBatchBar'; bar.className = 'v2-panel';
      bar.style.marginBottom = '0';
      bar.addEventListener('click', function (ev) {
        if (ev.target.closest('[data-sb-add]')) window.v2OpenBatchUpModal();
        else if (ev.target.closest('[data-sb-view]')) openBatchesViewModal();
      });
      host.insertBefore(bar, host.firstChild);
    }
    var cnt = getBatches().length;
    bar.innerHTML =
      '<div class="v2-row">' +
        '<div><b style="font-size:13.5px;color:#fde68a">🗂️ Product Batches</b><div style="font-size:11px;color:#94a3b8">' + cnt + ' batch group(s) saved — organize rack/godown batches here</div></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
          '<button type="button" class="v2-btn v2-btn-sm" data-sb-view="1">📦 View Batches (' + cnt + ')</button>' +
          '<button type="button" class="v2-btn v2-btn-ok v2-btn-sm" data-sb-add="1">➕ Batch Up</button>' +
        '</div>' +
      '</div>';
  }

  function renderStocksToolbar() {
    var old = document.getElementById('v2StocksToolbar');
    if (old) old.remove();
    var proList = document.getElementById('proStockList');
    if (proList) proList.style.display = '';
    ensureScanBatchBar();
  }

  window.v2OpenBatchUpModal = function () {
    var m = ensureModal('v2BatchUpModal', 'v2-modal-sheet');
    var sh = m.querySelector('.v2-modal-sheet');
    var nextNo = getBatches().length + 1;
    var prods = (getUser() && Array.isArray(getUser().products)) ? getUser().products : [];
    sh.innerHTML =
      '<form id="v2BatchForm">' +
        '<div class="v2-row" style="margin-bottom:10px"><b style="font-size:15px;color:#fde68a">📦 Batch Up — Group Products</b><button type="button" data-m-close="1" class="v2-btn v2-btn-sm">✕</button></div>' +
        '<input id="v2BatchNameInp" class="v2-input" value="Batch ' + nextNo + '" placeholder="Batch name (e.g. Batch 1)" style="margin-bottom:10px" required />' +
        '<div style="display:grid;gap:6px;max-height:260px;overflow-y:auto;margin-bottom:12px">' +
          (prods.slice(0, 150).map(function (p) {
            return '<label class="v2-card v2-row" style="padding:8px 10px;cursor:pointer;font-size:12px"><span><input type="checkbox" data-bp-id="' + esc(p.id) + '" style="margin-right:8px;accent-color:#10b981"><b>' + esc(p.name) + '</b></span><span class="v2-badge v2-badge-green">' + num(p.stock, 0) + ' ' + esc(p.unit || 'pc') + '</span></label>';
          }).join('') || '<div class="v2-card" style="text-align:center;color:#94a3b8">No products yet.</div>') +
        '</div>' +
        '<button type="submit" class="v2-btn v2-btn-ok" style="width:100%">✓ Save Batch</button>' +
      '</form>';
    m.onclick = function (ev) { if (ev.target === m || ev.target.closest('[data-m-close]')) m.classList.add('hidden'); };
    sh.querySelector('#v2BatchForm').onsubmit = function (ev) {
      ev.preventDefault();
      var name = (sh.querySelector('#v2BatchNameInp').value || '').trim() || ('Batch ' + nextNo);
      var ids = Array.from(sh.querySelectorAll('[data-bp-id]:checked')).map(function (el) { return el.getAttribute('data-bp-id'); });
      if (!ids.length) { alert('Select at least 1 product'); return; }
      var items = ids.map(function (id) {
        var p = prods.find(function (x) { return String(x.id) === String(id); });
        return p ? { id: String(p.id), name: p.name, stock: num(p.stock, 0) } : null;
      }).filter(Boolean);
      var arr = getBatches();
      arr.unshift({ id: 'B-' + Date.now(), name: name, items: items, created_at: new Date().toISOString() });
      saveBatches(arr);
      m.classList.add('hidden');
      stkState.tab = 'batches';
      renderStocksToolbar();
      toast('Saved "' + name + '" (' + items.length + ' items)');
    };
    m.classList.remove('hidden');
  };

  // =========================================================================
  // 10. CUSTOMER BOOK TOP TAB + LOOKUP MODAL (3D ANIMATIONS!)
  // =========================================================================
  function openCustomerLookupModal(onPick) {
    var m = ensureModal('v2CustLookupModal', 'v2-modal-sheet');
    var sh = m.querySelector('.v2-modal-sheet');
    function draw(phoneVal) {
      var ph = String(phoneVal || '').trim();
      var hit = ph.length >= 6 ? getCustomers().find(function (c) { return String(c.phone).replace(/\D/g, '').endsWith(ph.replace(/\D/g, '')); }) : null;
      sh.innerHTML =
        '<div class="v2-row" style="margin-bottom:10px"><b style="font-size:15px;color:#fde68a">👥 Customer Book Lookup</b><button type="button" data-m-close="1" class="v2-btn v2-btn-sm">✕</button></div>' +
        '<input id="v2CustPhInp" class="v2-input" placeholder="Enter phone number..." value="' + esc(ph) + '" style="margin-bottom:10px" />' +
        (hit ? '<div class="v2-card v2-3d-card" style="border-color:#10b981;margin-bottom:10px">' +
          '<div class="v2-row"><b>' + esc(hit.name) + '</b><span class="v2-badge v2-badge-amber">Coins: ' + num(hit.coins_balance, 0) + ' (Locked)</span></div>' +
          '<div style="font-size:11px;color:#94a3b8;margin:4px 0">' + esc(hit.phone) + ' · Orders: ' + num(hit.total_orders, 0) + ' · Spent: ' + money(hit.total_spent) + '</div>' +
          '<button type="button" class="v2-btn v2-btn-ok" style="width:100%" data-link-cust="' + esc(hit.id) + '">Link Customer to Bill</button>' +
        '</div>' : (ph.length >= 6 ? '<form id="v2NewCustForm" class="v2-card v2-3d-card" style="display:grid;gap:8px">' +
          '<b style="font-size:12.5px;color:#fde68a">New Customer Profile</b>' +
          '<input id="v2NcName" class="v2-input" placeholder="Customer Name" required />' +
          '<input id="v2NcCity" class="v2-input" placeholder="City (optional)" />' +
          '<button type="submit" class="v2-btn v2-btn-gold">Create & Link</button>' +
        '</form>' : '<div class="v2-card" style="font-size:12px;color:#94a3b8;text-align:center">Type at least 6 digits to find or create a customer.</div>'));
      var phInp = sh.querySelector('#v2CustPhInp');
      if (phInp) { phInp.focus(); phInp.oninput = function () { draw(phInp.value); }; }
      var lf = sh.querySelector('[data-link-cust]');
      if (lf) lf.onclick = function () { m.classList.add('hidden'); onPick && onPick(hit); };
      var nf = sh.querySelector('#v2NewCustForm');
      if (nf) nf.onsubmit = function (ev) {
        ev.preventDefault();
        var nc = { id: 'CUST-' + Date.now(), name: sh.querySelector('#v2NcName').value.trim(), phone: ph, city: sh.querySelector('#v2NcCity').value.trim(), coins_balance: 0, total_orders: 0, total_spent: 0, history: [] };
        var arr = getCustomers(); arr.unshift(nc); saveCustomers(arr);
        m.classList.add('hidden'); toast('Customer added!'); onPick && onPick(nc);
      };
    }
    m.onclick = function (ev) { if (ev.target === m || ev.target.closest('[data-m-close]')) m.classList.add('hidden'); };
    draw('');
    m.classList.remove('hidden');
  }

  function renderCustomerBookTopView() {
    var sec = document.getElementById('v2CustomerBookSec');
    if (!sec) return;
    var r = getLoyaltyRules();
    var custs = getCustomers();
    var staffView = isStaffSession();
    sec.innerHTML =
      '<div class="v2-panel v2-3d-card">' +
        '<div class="v2-row" style="margin-bottom:10px"><h2 style="margin:0;font-size:18px;font-weight:900;color:#fde68a">👥 Customer Book &amp; Loyalty Coins</h2><button type="button" class="v2-btn v2-btn-gold" id="v2CbAddBtn">+ New Customer</button></div>' +
        (staffView ? '' : '<form id="v2LoyaltyRuleForm" class="v2-card" style="margin-bottom:12px">' +
          '<div style="font-size:11.5px;font-weight:800;color:#a5b4fc;margin-bottom:6px">⚙️ Admin Loyalty Rules (Points balance is strictly auto-calculated &amp; locked!)</div>' +
          '<div class="v2-grid">' +
            '<label style="font-size:11px">₹ Spent per 1 Coin<input name="spend_per_coin" type="number" min="1" class="v2-input" value="' + num(r.spend_per_coin, 10) + '"></label>' +
            '<label style="font-size:11px">Coins Bundle<input name="coins_for_rupee" type="number" min="1" class="v2-input" value="' + num(r.coins_for_rupee, 150) + '"></label>' +
            '<label style="font-size:11px">Equals ₹ Discount<input name="rupee_value" type="number" min="1" class="v2-input" value="' + num(r.rupee_value, 50) + '"></label>' +
            '<button type="submit" class="v2-btn v2-btn-ok" style="align-self:end">Save Rules</button>' +
          '</div>' +
        '</form>') +
        '<div class="v2-grid">' + (custs.map(function (c) {
          return '<div class="v2-card v2-3d-card" data-cust-id="' + esc(c.id) + '">' +
            '<div class="v2-row"><b style="font-size:14px">' + esc(c.name) + '</b><span class="v2-badge v2-badge-amber">🔒 ' + num(c.coins_balance, 0) + ' Coins</span></div>' +
            '<div style="font-size:11px;color:#94a3b8;margin-top:3px">' + esc(c.phone) + (c.city ? ' · ' + esc(c.city) : '') + '</div>' +
            '<div style="font-size:11.5px;color:#6ee7b7;font-weight:800;margin-top:5px">Orders: ' + num(c.total_orders, 0) + ' · Spent: ' + money(c.total_spent) + '</div>' +
          '</div>';
        }).join('') || '<div class="v2-card" style="text-align:center;color:#94a3b8;font-size:12px">No customers yet. Add from here or inside <b>Go to Bill → Customer Book</b>.</div>') + '</div>' +
      '</div>';
    sec.querySelector('#v2CbAddBtn').onclick = function () { openCustomerLookupModal(function () { renderCustomerBookTopView(); }); };
    var _lrf = sec.querySelector('#v2LoyaltyRuleForm');
    if (_lrf) _lrf.onsubmit = function (ev) {
      ev.preventDefault();
      var f = ev.target;
      saveLoyaltyRules({ spend_per_coin: num(f.spend_per_coin.value, 10), coins_for_rupee: num(f.coins_for_rupee.value, 150), rupee_value: num(f.rupee_value.value, 50) });
      toast('Loyalty rules saved!');
    };
  }

  // =========================================================================
  // 11. VTEAM: ROLE-BASED WORKSPACES, DISTINCT THEMES & PERFORMANCE ANALYTICS
  // =========================================================================
  function getTeamMembers() {
    var list = readJson(K_VTEAM_MEM, []);
    return (Array.isArray(list) ? list : []).filter(function (m) { return m && !isTombstoned(m); }).map(stripMemberPw);
  }
  function saveTeamMembers(arr) {
    writeJson(K_VTEAM_MEM, (Array.isArray(arr) ? arr : []).filter(function (m) { return m && !isTombstoned(m); }).map(stripMemberPw));
  }

  function renderVTeamTopView() {
    window.__v2GetTeamMembers = getTeamMembers;
    var sec = document.getElementById('v2VTeamSec');
    if (!sec) return;
    if (isStaffSession()) {
      sec.innerHTML = '<div class="v2-panel v2-3d-card" style="text-align:center;color:#fda4af;font-weight:800;padding:22px">🔒 VTeam management is Owner-only.</div>';
      return;
    }
    var u = getUser() || {};
    var vtCode = String(u.vteam_code || (u.uniqueId ? localStorage.getItem('vbk_vteam_code_' + u.uniqueId) : '') || (typeof window.__v155GetActiveVteamCode === 'function' ? window.__v155GetActiveVteamCode() : '') || '').toUpperCase().trim();
    if (vtCode && u.uniqueId) { try { u.vteam_code = vtCode; localStorage.setItem('vbk_vteam_code_' + u.uniqueId, vtCode); } catch (_) {} }
    var subLimit = Math.max(0, Math.min(4, Number(u.vteam_sub_id_limit != null ? u.vteam_sub_id_limit : 4)));
    var totCap = Math.max(0, Math.min(4, Number(u.vteam_total_capacity != null ? u.vteam_total_capacity : 4)));
    var effCap = Math.min(4, subLimit, totCap);
    var mbOn = Boolean(u.vteam_allow) && Boolean(u.vteam_multibranch_connect);
    var mems = getTeamMembers();
    var cCount = mems.filter(function (m) { return m.role === 'cashier'; }).length;
    var mCount = mems.filter(function (m) { return m.role === 'cashier_manager'; }).length;
    var sCount = mems.filter(function (m) { return m.role === 'stock_updater'; }).length;
    var capFull = mems.length >= effCap;

    sec.innerHTML =
      '<div class="v2-vt-hero v2-3d-card">' +
        '<div class="v2-row" style="margin-bottom:12px">' +
          '<div><h2 style="margin:0;font-size:20px;font-weight:900;color:#fff4cc">🧑‍🤝‍🧑 VTeam Command Center</h2><div style="font-size:11.5px;color:#cbd5e1;margin-top:2px">Max <b>' + effCap + ' / 4</b> Sub-IDs · Multi-Branch: <b>' + (mbOn ? 'ON' : 'OFF') + '</b> · Tap <b>Enter</b> to open any role.</div></div>' +
          '<span class="v2-badge v2-badge-amber">' + mems.length + ' / ' + effCap + ' IDs</span>' +
        '</div>' +
        '<div class="v2-grid" style="margin-bottom:14px">' +
          '<div class="v2-card"><div class="v2-kpi-lbl">Capacity Used</div><div class="v2-kpi-val" style="color:#fff4cc">' + mems.length + ' / ' + effCap + '</div></div>' +
          '<div class="v2-card"><div class="v2-kpi-lbl">Cashiers</div><div class="v2-kpi-val" style="color:#22d3ee">' + cCount + '</div></div>' +
          '<div class="v2-card"><div class="v2-kpi-lbl">Managers</div><div class="v2-kpi-val" style="color:#fbbf24">' + mCount + '</div></div>' +
          '<div class="v2-card"><div class="v2-kpi-lbl">Stock Updaters</div><div class="v2-kpi-val" style="color:#34d399">' + sCount + '</div></div>' +
        '</div>' +
        '<div id="v183InstantCodeBar" class="v2-card" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px;border-color:rgba(52,211,153,.45);background:linear-gradient(135deg,rgba(6,78,59,.45),rgba(15,23,42,.88))">' +
          '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
            '<span style="font-size:12px;font-weight:900;color:#cbd5e1">🔑 Your VTeam Sector Code:</span>' +
            '<span id="v155CodeValLegacy" style="display:inline-flex;align-items:center;padding:4px 12px;border-radius:10px;font-family:monospace;font-size:15px;font-weight:950;letter-spacing:.12em;color:#fff4cc;background:linear-gradient(135deg,#064e3b,#0f172a);border:1.5px solid #f5d076">' + (vtCode || 'NOT SET') + '</span>' +
          '</div>' +
          (vtCode
            ? '<span style="font-size:11px;font-weight:800;color:#6ee7b7">✓ Active · Auto-prefixed: ' + esc(vtCode) + '_</span>'
            : '<button type="button" id="v155GenCodeBtnLegacy" class="v2-btn v2-btn-gold v2-btn-sm">Generate Your Code</button>') +
        '</div>' +
        '<form id="v2CreateMemForm" class="v2-card" style="margin-bottom:14px;border-color:rgba(245,208,118,.35)">' +
          '<b style="font-size:13.5px;color:#fde68a;display:block;margin-bottom:10px">➕ Add New VTeam Member' + (capFull ? ' <span style="color:#fda4af;font-size:11px">(Limit Reached: ' + mems.length + '/' + effCap + ')</span>' : '') + '</b>' +
          '<div class="v2-grid">' +
            '<input name="name" class="v2-input" placeholder="Member Name *" required />' +
            '<input name="vteam_id" id="v2CreateVidInp" class="v2-input" value="' + (vtCode ? esc(vtCode) + '_' : '') + '" placeholder="' + (vtCode ? 'Sub-ID (e.g. ' + esc(vtCode) + '_RS) *' : 'Sub-ID (auto-prefixed with Sector Code) *') + '" required />' +
            '<input name="password" type="password" class="v2-input" placeholder="Password *" required />' +
            '<input name="shift_id" class="v2-input" placeholder="Shift ID (Optional)" />' +
            '<select name="role" id="v2CreateRoleSel" class="v2-input">' +
              '<option value="cashier">Billing Staff / Cashier</option>' +
              '<option value="cashier_manager">Cashier Manager</option>' +
              '<option value="stock_updater">Stock Updater</option>' +
            '</select>' +
            '<label id="v2MgrPayWrap" class="v2-card v2-row" style="display:none;padding:8px 10px;font-size:11.5px;cursor:pointer;border-color:rgba(245,158,11,.5)">' +
              '<span>💰 Allow Payment Details</span>' +
              '<input name="can_view_payments" type="checkbox" style="width:17px;height:17px;accent-color:#f59e0b" />' +
            '</label>' +
            '<button type="submit" class="v2-btn v2-btn-gold">Create Member</button>' +
          '</div>' +
        '</form>' +
        (function () {
          function drawGroup(title, cls, list, roleLbl) {
            if (!list.length) return '';
            return '<div class="v2-role-group ' + cls + '">' +
              '<div class="v2-row" style="margin-bottom:8px"><b style="font-size:13px;color:#fff">' + title + '</b><span class="v2-badge v2-badge-amber">' + list.length + '</span></div>' +
              '<div class="v2-grid-2">' + list.map(function (m) {
                var badge = m.role === 'cashier_manager' ? 'v2-badge-amber' : (m.role === 'stock_updater' ? 'v2-badge-green' : 'v2-badge');
                var payBtn = m.role === 'cashier_manager'
                  ? '<button type="button" class="v2-btn v2-btn-sm ' + (m.can_view_payments ? 'v2-btn-ok' : '') + '" data-vt-pay="' + esc(m.id) + '">Payments: ' + (m.can_view_payments ? 'ON' : 'OFF') + '</button>'
                  : '';
                return '<div class="v2-card v2-3d-card v2-vt-card role-' + esc(m.role) + '">' +
                  '<div class="v2-row"><b style="font-size:15px;color:#fff">' + esc(m.name) + '</b><span class="v2-badge ' + badge + '">' + roleLbl + '</span></div>' +
                  '<div style="font-size:11.5px;color:#fde68a;font-family:monospace;margin-top:5px">ID: ' + esc(m.vteam_id) + (m.shift_id ? ' · Shift: ' + esc(m.shift_id) : ' · Shift: Optional') + '</div>' +
                  '<div class="v2-row" style="margin-top:10px;gap:6px">' + payBtn + '<button type="button" class="v2-btn v2-btn-gold v2-btn-sm" data-vt-open="' + esc(m.id) + '">Enter →</button><button type="button" class="v2-btn v2-btn-bad v2-btn-sm" data-vt-del="' + esc(m.id) + '">Remove</button></div>' +
                '</div>';
              }).join('') + '</div></div>';
          }
          var cs = mems.filter(function (m) { return m.role === 'cashier'; });
          var ms = mems.filter(function (m) { return m.role === 'cashier_manager'; });
          var ss = mems.filter(function (m) { return m.role === 'stock_updater'; });
          var html = drawGroup('🧾 Cashiers', 'rg-cashier', cs, 'Cashier') +
                     drawGroup('👑 Cashier Managers', 'rg-manager', ms, 'Manager') +
                     drawGroup('📦 Stock Updaters', 'rg-stock', ss, 'Stock Updater');
          return html || '<div class="v2-card" style="text-align:center;color:#94a3b8;font-size:12px">No team members yet. Create Cashiers, Managers, or Stock Updaters above!</div>';
        })() +
      '</div>';

    var igb = sec.querySelector('#v155GenCodeBtnLegacy');
    if (igb) igb.onclick = async function () {
      if (typeof window.__v155GenerateVteamCode === 'function') {
        await window.__v155GenerateVteamCode();
        renderVTeamTopView();
      }
    };
    sec.onclick = function (ev) {
      var t = ev.target.closest('[data-vt-del],[data-vt-open],[data-vt-pay]');
      if (!t) return;
      if (t.hasAttribute('data-vt-pay')) {
        var pid = t.getAttribute('data-vt-pay');
        var listM = getTeamMembers();
        var mm = listM.find(function (x) { return x.id === pid; });
        if (mm) { mm.can_view_payments = !mm.can_view_payments; setPayOverride(mm, mm.can_view_payments); saveTeamMembers(listM); toast('Payment Details: ' + (mm.can_view_payments ? 'ENABLED' : 'LOCKED')); renderVTeamTopView(); }
      } else if (t.hasAttribute('data-vt-del')) {
        var did = t.getAttribute('data-vt-del');
        var dmem = getTeamMembers().find(function (x) { return String(x.id) === String(did); });
        if (dmem) addTeamTombstone(dmem);
        saveTeamMembers(getTeamMembers().filter(function (x) { return String(x.id) !== String(did); }));
        renderVTeamTopView();
        renderHistoryPanel();
        toast('Role removed');
      } else if (t.hasAttribute('data-vt-open')) {
        var mem = getTeamMembers().find(function (x) { return x.id === t.getAttribute('data-vt-open'); });
        if (mem) openRoleWorkspace(Object.assign({}, mem, { owner_uid: uid(), owner_preview: true, logged_in_at: new Date().toISOString() }));
      }
    };
    var roleSel = sec.querySelector('#v2CreateRoleSel');
    var mgrPayWrap = sec.querySelector('#v2MgrPayWrap');
    if (roleSel && mgrPayWrap) {
      var syncPayToggle = function () { mgrPayWrap.style.display = roleSel.value === 'cashier_manager' ? 'flex' : 'none'; };
      roleSel.onchange = syncPayToggle;
      syncPayToggle();
    }
    if (typeof window.__v155GenerateVteamCode === 'function') {
      var curCode = (typeof window.__v155GetActiveVteamCode === 'function') ? window.__v155GetActiveVteamCode() : '';
      var prefillVid = function (c) {
        var inp = sec.querySelector('#v2CreateVidInp');
        if (!inp || !c) return;
        var pfx = String(c).toUpperCase().trim() + '_';
        if (!inp.value || inp.value.toUpperCase().indexOf(pfx) !== 0) {
          var suffix = String(inp.value || '').replace(/^[A-Z0-9]{4,5}_/i, '');
          inp.value = pfx + suffix;
        }
        inp.dataset.v182Prefix = pfx;
        if (!inp._v182Bound) {
          inp._v182Bound = true;
          inp.addEventListener('input', function () {
            var px = inp.dataset.v182Prefix || '';
            if (px && inp.value.toUpperCase().indexOf(px) !== 0) {
              var cleaned = inp.value.replace(new RegExp('^' + px.slice(0, -1) + '_?', 'i'), '');
              inp.value = px + cleaned;
            }
          });
        }
      };
      if (curCode) prefillVid(curCode);
      else window.__v155GenerateVteamCode().then(function (nc) { if (nc) prefillVid(nc); }).catch(function () {});
    }
    var cf = sec.querySelector('#v2CreateMemForm');
    if (cf) cf.onsubmit = function (ev) {
      ev.preventDefault();
      var nm = cf.name.value.trim(), vid = cf.vteam_id.value.trim(), pw = cf.password.value.trim(), rl = cf.role.value;
      var shiftId = (cf.shift_id && cf.shift_id.value || '').trim();
      var allowPay = rl === 'cashier_manager' && Boolean(cf.can_view_payments && cf.can_view_payments.checked);
      var arr = getTeamMembers();
      if (arr.some(function (x) { return String(x.vteam_id).toLowerCase() === vid.toLowerCase(); })) { alert('VTeam ID already exists'); return; }
      arr.unshift({
        id: 'VT-' + Date.now(), owner_uid: uid(), name: nm, vteam_id: vid,
        role: rl, shift_id: shiftId, allow_no_shift: true, can_view_payments: allowPay,
        created_at: new Date().toISOString()
      });
      saveTeamMembers(arr);
      toast('Created ' + nm + ' (' + vid + ')' + (shiftId ? ' · Shift ' + shiftId : ''));
      renderVTeamTopView();
      renderHistoryPanel();
      renderStocksToolbar();
    };
  }

  var _v2RoleState = { active: false, member: null, tab: '' };
  var _v2BypassRoleGuard = false;

  function roleMetaOf(role) {
    if (role === 'cashier_manager') return { label: 'Manager Workspace', icon: '👑', accent: '#f59e0b', defaultTab: 'overview' };
    if (role === 'stock_updater') return { label: 'Stock Updater Workspace', icon: '📦', accent: '#10b981', defaultTab: 'stockupdate' };
    return { label: 'Cashier Billing Counter', icon: '🧾', accent: '#06b6d4', defaultTab: 'billing' };
  }

  function getRoleTabs(member) {
    if (!member) return [];
    if (member.role === 'stock_updater') {
      return [
        { key: 'stockupdate', icon: '➕', label: 'Stock Update' },
        { key: 'stocks', icon: '📦', label: 'Stocks' },
        { key: 'recent', icon: '🕒', label: 'Recent Stocks' },
        { key: 'batchup', icon: '🗂️', label: 'Batch Up' }
      ];
    }
    if (member.role === 'cashier_manager') {
      var tabs = [
        { key: 'overview', icon: '📊', label: 'Overview' },
        { key: 'billing', icon: '🧾', label: 'Billing' },
        { key: 'stocks', icon: '📦', label: 'Stocks' },
        { key: 'stockupdate', icon: '➕', label: 'Stock Update' },
        { key: 'teambills', icon: '📋', label: 'Team Bills' }
      ];
      if (member.can_view_payments) tabs.push({ key: 'payments', icon: '💰', label: 'Payments' });
      return tabs;
    }
    if (member.is_cashier_mode) {
      return [
        { key: 'billing', icon: '🧾', label: 'Billing' },
        { key: 'loose', icon: '⚖️', label: 'Loose Items' },
        { key: 'stocks', icon: '📦', label: 'Stocks' },
        { key: 'customerbook', icon: '👥', label: 'Customer Book' }
      ];
    }
    return [
      { key: 'billing', icon: '🧾', label: 'Billing' },
      { key: 'loose', icon: '⚖️', label: 'Loose Items' },
      { key: 'stocks', icon: '📦', label: 'Stocks' },
      { key: 'customerbook', icon: '👥', label: 'Customer Book' },
      { key: 'mybills', icon: '📋', label: 'My Bills' }
    ];
  }

  function syncMemberLatestRecord(sess) {
    if (!sess) return null;
    try {
      var ownerKey = K_VTEAM_MEM + ':' + (sess.owner_uid || uid());
      var arr = JSON.parse(localStorage.getItem(ownerKey) || 'null');
      if (Array.isArray(arr)) {
        var hit = arr.find(function (m) {
          return m && (String(m.id) === String(sess.id) || String(m.vteam_id || '').toLowerCase() === String(sess.vteam_id || '').toLowerCase());
        });
        if (hit) {
          return Object.assign({}, sess, {
            name: hit.name || sess.name,
            role: hit.role || sess.role,
            can_view_payments: Boolean(hit.can_view_payments)
          });
        }
      }
    } catch (_) {}
    return sess;
  }

  function attachOwnerStoreForMember(sessionObj) {
    try {
      var udb = JSON.parse(localStorage.getItem('vbk_users_db_v9') || '{}') || {};
      var ownerRec = udb[sessionObj.owner_uid] || Object.values(udb).find(function (u) {
        return u && (String(u.supabaseUserId || '') === String(sessionObj.owner_uid) || String(u.uniqueId || '') === String(sessionObj.owner_uid));
      });
      if (ownerRec) {
        restoreMetaFromUser(ownerRec);
        window.currentUser = ownerRec;
        try { if (typeof currentUser !== 'undefined') currentUser = ownerRec; } catch (_) {}
      }
    } catch (_) {}
  }

  function ensureRoleChrome() {
    var app = document.getElementById('mainApp');
    if (!app) return null;
    var hdr = document.getElementById('v2RoleHeader');
    if (!hdr) {
      hdr = document.createElement('div');
      hdr.id = 'v2RoleHeader';
      app.insertBefore(hdr, app.firstChild);
    }
    var nav = document.getElementById('v2RoleNav');
    if (!nav) {
      nav = document.createElement('nav');
      nav.id = 'v2RoleNav';
      nav.setAttribute('aria-label', 'VTeam Role Navigation');
      app.appendChild(nav);
    }
    var panel = document.getElementById('v2RolePanel');
    if (!panel) {
      panel = document.createElement('section');
      panel.id = 'v2RolePanel';
      app.appendChild(panel);
    }
    return { hdr: hdr, nav: nav, panel: panel };
  }

  function renderRoleHeaderAndNav(member) {
    var ui = ensureRoleChrome();
    if (!ui || !member) return;
    var meta = roleMetaOf(member.role);
    var shopName = (getUser() && getUser().shopName) || 'VSmart Store';
    var tabs = getRoleTabs(member);
    ui.hdr.innerHTML =
      '<div class="v2-rh-left">' +
        '<div class="v2-rh-icon">' + meta.icon + '</div>' +
        '<div class="v2-rh-meta">' +
          '<div class="v2-rh-title">' + esc(shopName) + ' · ' + esc(member.name) + (member.owner_preview ? ' <span class="v2-badge v2-badge-amber">Owner View</span>' : '') + '</div>' +
          '<div class="v2-rh-sub">' + esc(meta.label) + ' · ID: ' + esc(member.vteam_id) + (member.active_shift ? ' · Shift: ' + esc(member.active_shift) : '') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="v2-rh-actions">' +
        '<button type="button" class="v2-rh-exit" id="v2RoleExitBtn">Exit</button>' +
        '<button type="button" class="v2-rh-endshift" id="v2RoleEndShiftBtn">End Shift</button>' +
      '</div>';
    ui.hdr.querySelector('#v2RoleExitBtn').onclick = function () { exitRoleWorkspace(false); };
    ui.hdr.querySelector('#v2RoleEndShiftBtn').onclick = function () { exitRoleWorkspace(true); };

    ui.nav.innerHTML = tabs.map(function (t) {
      return '<button type="button" class="v2-rn-btn ' + (_v2RoleState.tab === t.key ? 'active' : '') + '" data-rtab="' + esc(t.key) + '">' +
        '<span class="v2-rn-ic">' + t.icon + '</span><span>' + esc(t.label) + '</span>' +
      '</button>';
    }).join('');
    ui.nav.onclick = function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('[data-rtab]') : null;
      if (!btn) return;
      switchRoleTab(btn.getAttribute('data-rtab'));
    };
  }

  function renderRolePanelContent() {
    var panel = document.getElementById('v2RolePanel');
    var m = _v2RoleState.member;
    if (!panel || !m) return;
    var meta = roleMetaOf(m.role);
    var u = getUser();
    var allSales = (u && Array.isArray(u.sales)) ? u.sales : [];
      allSales.forEach(window.vbkVtApply);
    var prods = (u && Array.isArray(u.products)) ? u.products : [];
    var logs = getStockLogs();
    var tab = _v2RoleState.tab;

    if (tab === 'mybills') {
      var myBills = allSales.filter(function (s) {
        return String(s.vteam_member_id || '') === String(m.id) || (m.vteam_id && String(s.vteam_member_name || '') === String(m.name) && s.created_by_vteam);
      });
      var myTotal = myBills.reduce(function (a, s) { return a + num(s.total, 0); }, 0);
      panel.innerHTML =
        '<div class="v2-panel v2-3d-card" style="border-color:' + meta.accent + '">' +
          '<div class="v2-row" style="margin-bottom:10px"><h2 style="margin:0;font-size:17px;font-weight:900;color:' + meta.accent + '">📋 My Bills — ' + esc(m.name) + '</h2><span class="v2-badge v2-badge-green">' + myBills.length + ' Bills</span></div>' +
          '<div class="v2-grid" style="margin-bottom:12px">' +
            '<div class="v2-card"><div class="v2-kpi-lbl">Bills Generated</div><div class="v2-kpi-val">' + myBills.length + '</div></div>' +
            '<div class="v2-card"><div class="v2-kpi-lbl">Total Sales</div><div class="v2-kpi-val" style="color:#6ee7b7">' + money(myTotal) + '</div></div>' +
          '</div>' +
          (myBills.map(function (s) {
            return '<button type="button" class="v2-card v2-bill-glow v2-row v2-3d-card" style="width:100%;text-align:left;cursor:pointer;margin-bottom:7px" data-rhb="' + esc(s.id) + '">' +
              '<div><b style="color:#fff">' + esc(s.id) + '</b><div style="font-size:10.5px;color:#94a3b8">' + esc(s.time || fmtTime(s.ts)) + ' · ' + (s.items || []).length + ' item(s)</div></div>' +
              '<div style="text-align:right"><b style="color:#6ee7b7">' + money(s.total) + '</b><div style="font-size:9.5px;color:#fde68a">View Bill ↗</div></div>' +
            '</button>';
          }).join('') || '<div class="v2-card" style="text-align:center;color:#94a3b8;font-size:12px">No bills generated by you yet. Open <b>Billing</b> to start!</div>') +
        '</div>';
    } else if (tab === 'overview') {
      var teamSales = allSales.filter(function (s) { return s.created_by_vteam || s.vteam_member_id; });
      var teamRev = teamSales.reduce(function (a, s) { return a + num(s.total, 0); }, 0);
      var lowCount = prods.filter(function (p) { return num(p.stock, 0) > 0 && num(p.stock, 0) <= num(p.minStock || 5, 5); }).length;
      var outCount = prods.filter(function (p) { return num(p.stock, 0) <= 0; }).length;
      var expSoon = prods.filter(function (p) {
        if (!p.expiry) return false;
        var d = (new Date(p.expiry).getTime() - Date.now()) / 86400000;
        return d <= 15;
      }).length;
      var mems = getTeamMembers();
      var byMem = {};
      mems.forEach(function (x) {
        byMem[x.id] = { id: x.id, name: x.name, vid: x.vteam_id, role: x.role, bills: 0, sales: 0, updates: 0 };
      });
      teamSales.forEach(function (s) {
        if (s.vteam_member_id && byMem[s.vteam_member_id]) {
          byMem[s.vteam_member_id].bills++;
          byMem[s.vteam_member_id].sales += num(s.total, 0);
        }
      });
      logs.forEach(function (l) {
        var hit = Object.values(byMem).find(function (x) { return x.name === l.actor_name; });
        if (hit) hit.updates++;
      });
      var payOnline = teamSales.filter(function (s) { return String(s.payment_mode || s.mode || 'Cash').toLowerCase() !== 'cash'; }).reduce(function (a, s) { return a + num(s.total, 0); }, 0);
      var payOffline = teamRev - payOnline;

      panel.innerHTML =
        '<div class="v2-panel v2-3d-card" style="border-color:' + meta.accent + '">' +
          '<div class="v2-row" style="margin-bottom:10px"><h2 style="margin:0;font-size:18px;font-weight:900;color:#fde68a">📊 Manager Operations Overview</h2><span class="v2-badge v2-badge-amber">' + mems.length + ' Staff</span></div>' +
          '<div class="v2-grid" style="margin-bottom:12px">' +
            '<div class="v2-card"><div class="v2-kpi-lbl">Team Bills</div><div class="v2-kpi-val">' + teamSales.length + '</div></div>' +
            '<div class="v2-card"><div class="v2-kpi-lbl">Team Sales</div><div class="v2-kpi-val" style="color:#6ee7b7">' + money(teamRev) + '</div></div>' +
            '<div class="v2-card"><div class="v2-kpi-lbl">Stock Updates</div><div class="v2-kpi-val" style="color:#fde68a">' + logs.length + '</div></div>' +
            '<div class="v2-card"><div class="v2-kpi-lbl">Low / Out / Exp</div><div class="v2-kpi-val" style="color:#fda4af;font-size:16px">' + lowCount + ' / ' + outCount + ' / ' + expSoon + '</div></div>' +
          '</div>' +
          (m.can_view_payments
            ? '<div class="v2-card" style="margin-bottom:12px;border-color:rgba(16,185,129,.45)"><div class="v2-row"><b>💰 Payment Split (Owner Approved)</b><button type="button" class="v2-btn v2-btn-ok v2-btn-sm" data-rgoto="payments">Open Details →</button></div><div class="v2-grid" style="margin-top:8px"><div><div class="v2-kpi-lbl">Online (UPI/Card)</div><div class="v2-kpi-val" style="color:#6ee7b7;font-size:17px">' + money(payOnline) + '</div></div><div><div class="v2-kpi-lbl">Offline (Cash/Credit)</div><div class="v2-kpi-val" style="color:#fde68a;font-size:17px">' + money(payOffline) + '</div></div></div></div>'
            : '<div class="v2-card" style="margin-bottom:12px;border-color:rgba(245,158,11,.35);font-size:12px;color:#fde68a">🔒 Detailed Payment Breakdown is locked. Owner can enable <b>Allow Payment Details</b> in VTeam.</div>') +
          '<div style="font-size:11.5px;font-weight:800;color:#cbd5e1;margin-bottom:6px">Staff Activity</div>' +
          '<div class="v2-grid">' + (Object.values(byMem).map(function (x) {
            return '<div class="v2-card"><div class="v2-row"><b>' + esc(x.name) + '</b><span class="v2-badge v2-badge-amber">' + esc(x.role.replace('_',' ')) + '</span></div>' +
              '<div style="font-size:10.5px;color:#94a3b8;font-family:monospace">ID: ' + esc(x.vid) + '</div>' +
              (x.role === 'stock_updater'
                ? '<div style="font-size:13px;font-weight:800;color:#6ee7b7;margin-top:5px">' + x.updates + ' stock updates</div>'
                : '<div style="font-size:13px;font-weight:800;color:#6ee7b7;margin-top:5px">' + x.bills + ' bills · ' + money(x.sales) + '</div>') +
            '</div>';
          }).join('') || '<div class="v2-card" style="text-align:center;color:#94a3b8">No team members yet.</div>') + '</div>' +
        '</div>';
    } else if (tab === 'teambills') {
      var tBills = allSales.filter(function (s) { return s.created_by_vteam || s.vteam_member_id; });
      panel.innerHTML =
        '<div class="v2-panel v2-3d-card" style="border-color:' + meta.accent + '">' +
          '<div class="v2-row" style="margin-bottom:10px"><h2 style="margin:0;font-size:17px;font-weight:900;color:#fde68a">📋 Team Bills</h2><span class="v2-badge v2-badge-amber">' + tBills.length + ' Bills</span></div>' +
          (tBills.map(function (s) {
            return '<button type="button" class="v2-card v2-bill-glow v2-row v2-3d-card" style="width:100%;text-align:left;cursor:pointer;margin-bottom:7px" data-rhb="' + esc(s.id) + '">' +
              '<div><b style="color:#fff">' + esc(s.id) + '</b> <span class="v2-badge v2-badge-amber">' + esc(s.vteam_member_name || 'Staff') + '</span><div style="font-size:10.5px;color:#94a3b8">' + esc(s.time || fmtTime(s.ts)) + ' · ' + (s.items || []).length + ' item(s)</div></div>' +
              '<div style="text-align:right"><b style="color:#6ee7b7">' + money(s.total) + '</b><div style="font-size:9.5px;color:#fde68a">View Bill ↗</div></div>' +
            '</button>';
          }).join('') || '<div class="v2-card" style="text-align:center;color:#94a3b8;font-size:12px">No team bills yet.</div>') +
        '</div>';
    } else if (tab === 'payments') {
      if (!m.can_view_payments) {
        panel.innerHTML = '<div class="v2-panel"><div class="v2-card" style="text-align:center;color:#fda4af">🔒 Payment Details access is locked by the Owner.</div></div>';
      } else {
        var paySales = allSales.filter(function (s) { return s.created_by_vteam || s.vteam_member_id; });
        var byMode = {};
        var total = 0;
        paySales.forEach(function (s) {
          var md = String(s.payment_mode || s.mode || 'Cash');
          byMode[md] = (byMode[md] || 0) + num(s.total, 0);
          total += num(s.total, 0);
        });
        panel.innerHTML =
          '<div class="v2-panel v2-3d-card" style="border-color:#10b981">' +
            '<div class="v2-row" style="margin-bottom:10px"><h2 style="margin:0;font-size:17px;font-weight:900;color:#6ee7b7">💰 Team Payment Details</h2><span class="v2-badge v2-badge-green">Total: ' + money(total) + '</span></div>' +
            '<div class="v2-grid" style="margin-bottom:12px">' +
              (Object.keys(byMode).map(function (md) {
                return '<div class="v2-card"><div class="v2-kpi-lbl">' + esc(md) + '</div><div class="v2-kpi-val" style="color:#fde68a">' + money(byMode[md]) + '</div></div>';
              }).join('') || '<div class="v2-card" style="color:#94a3b8">No payments recorded yet.</div>') +
            '</div>' +
            paySales.map(function (s) {
              return '<button type="button" class="v2-card v2-row" style="width:100%;text-align:left;cursor:pointer;margin-bottom:6px;font-size:12px" data-rhb="' + esc(s.id) + '">' +
                '<div><b>' + esc(s.id) + '</b> · ' + esc(s.vteam_member_name || 'Staff') + ' <span style="color:#94a3b8">(' + esc(s.time || fmtTime(s.ts)) + ')</span></div>' +
                '<div><span class="v2-badge v2-badge-amber" style="margin-right:6px">' + esc(s.payment_mode || s.mode || 'Cash') + '</span><b style="color:#6ee7b7">' + money(s.total) + '</b></div>' +
              '</button>';
            }).join('') +
          '</div>';
      }
    } else if (tab === 'recent') {
      var myLogs = logs.filter(function (l) {
        return String(l.actor_vteam_id || '').toLowerCase() === String(m.vteam_id || '').toLowerCase() || String(l.actor_name || '') === String(m.name || '');
      });
      var shownLogs = stkState.recentScope === 'all' ? logs : myLogs;
      var totalQtyAdded = shownLogs.reduce(function (a, l) { return a + Math.max(0, num(l.delta_qty, 0)); }, 0);
      var batches = getBatches();
      panel.innerHTML =
        '<div class="v2-panel v2-3d-card" style="border-color:#10b981">' +
          '<div class="v2-row" style="margin-bottom:10px">' +
            '<div><h2 style="margin:0;font-size:17px;font-weight:900;color:#6ee7b7">🕒 Recent Stock Updates &amp; Details</h2><div style="font-size:11px;color:#94a3b8">Updates by ' + esc(m.name) + ' (' + esc(m.vteam_id) + '), batches &amp; full product rates</div></div>' +
            '<div class="v2-tabs" style="margin:0">' +
              '<button type="button" class="v2-tab ' + (stkState.recentScope !== 'all' ? 'active' : '') + '" data-rscope="mine">My ID (' + myLogs.length + ')</button>' +
              '<button type="button" class="v2-tab ' + (stkState.recentScope === 'all' ? 'active' : '') + '" data-rscope="all">All (' + logs.length + ')</button>' +
            '</div>' +
          '</div>' +
          '<div class="v2-grid" style="margin-bottom:12px">' +
            '<div class="v2-card"><div class="v2-kpi-lbl">Updates</div><div class="v2-kpi-val" style="color:#6ee7b7">' + shownLogs.length + '</div></div>' +
            '<div class="v2-card"><div class="v2-kpi-lbl">Qty Added</div><div class="v2-kpi-val" style="color:#fde68a">+' + totalQtyAdded + '</div></div>' +
            '<div class="v2-card"><div class="v2-kpi-lbl">Batches</div><div class="v2-kpi-val">' + batches.length + '</div></div>' +
            '<div class="v2-card"><div class="v2-kpi-lbl">Total Products</div><div class="v2-kpi-val">' + prods.length + '</div></div>' +
          '</div>' +
          '<div style="font-size:12px;font-weight:800;color:#fde68a;margin-bottom:6px">Recent Update History</div>' +
          (shownLogs.slice(0, 60).map(function (l) {
            var d = num(l.delta_qty, 0);
            var rates = [];
            if (num(l.buy, 0) > 0) rates.push('Buy ₹' + num(l.buy, 0));
            if (num(l.price, 0) > 0) rates.push('N ₹' + num(l.price, 0));
            if (num(l.dealer_rate, 0) > 0) rates.push('D ₹' + num(l.dealer_rate, 0));
            if (num(l.wholesale_rate, 0) > 0) rates.push('W ₹' + num(l.wholesale_rate, 0));
            if (num(l.agent_rate, 0) > 0) rates.push('A ₹' + num(l.agent_rate, 0));
            if (num(l.vic_rate, 0) > 0) rates.push('VIC ₹' + num(l.vic_rate, 0));
            return '<div class="v2-card" style="margin-bottom:7px;font-size:12px">' +
              '<div class="v2-row"><div><b>' + esc(l.product_name) + '</b> <span class="v2-badge v2-badge-amber">' + esc(l.type || 'Manual') + '</span></div><span class="v2-badge ' + (d >= 0 ? 'v2-badge-green' : 'v2-badge-red') + '">' + (d >= 0 ? '+' : '') + d + ' ' + esc(l.unit || 'pc') + '</span></div>' +
              '<div style="font-size:10.5px;color:#94a3b8;margin-top:3px">By ' + esc(l.actor_name || 'Owner') + (l.actor_vteam_id ? ' (' + esc(l.actor_vteam_id) + ')' : '') + ' · ' + esc(fmtTime(l.created_at)) + '</div>' +
              (rates.length ? '<div style="font-size:10.5px;color:#6ee7b7;margin-top:3px">Rates: ' + esc(rates.join(' · ')) + '</div>' : '') +
            '</div>';
          }).join('') || '<div class="v2-card" style="text-align:center;color:#94a3b8;font-size:12px;margin-bottom:10px">No stock updates logged yet for this ID. Add/update stock in <b>Stock Update</b>!</div>') +
          '<div class="v2-row" style="margin:12px 0 6px"><b style="font-size:12px;color:#fde68a">Saved Batches (' + batches.length + ')</b><button type="button" class="v2-btn v2-btn-ok v2-btn-sm" data-r-batchup="1">➕ Batch Up</button></div>' +
          (batches.map(function (b) {
            return '<div class="v2-card" style="margin-bottom:6px;font-size:11.5px"><div class="v2-row"><b>📦 ' + esc(b.name) + '</b><span class="v2-badge v2-badge-green">' + (b.items || []).length + ' items</span></div><div style="color:#94a3b8;margin-top:3px">' + (b.items || []).map(function (it) { return esc(it.name) + ' (' + num(it.stock, 0) + ')'; }).join(', ') + '</div></div>';
          }).join('') || '<div class="v2-card" style="text-align:center;color:#94a3b8;font-size:11.5px">No batches created yet.</div>') +
          '<div style="font-size:12px;font-weight:800;color:#fde68a;margin:12px 0 6px">Current Stocks &amp; Rate Details</div>' +
          '<div class="v2-grid">' + prods.slice(0, 80).map(function (p) {
            return '<div class="v2-card" style="font-size:11.5px"><div class="v2-row"><b>' + esc(p.name) + '</b><span class="v2-badge v2-badge-green">' + num(p.stock, 0) + ' ' + esc(p.unit || 'pc') + '</span></div>' +
              '<div style="color:#cbd5e1;margin-top:3px">Buy ₹' + num(p.buy, 0) + ' · Normal ₹' + num(p.sell || p.normalRate, 0) + (num(p.dealerRate || p.dealer_price, 0) ? ' · D ₹' + num(p.dealerRate || p.dealer_price, 0) : '') + (num(p.wholesaleRate || p.wholesale_price, 0) ? ' · W ₹' + num(p.wholesaleRate || p.wholesale_price, 0) : '') + '</div>' +
              '<div style="color:#94a3b8;font-size:10px;margin-top:2px">' + esc(p.category || 'General') + (p.expiry ? ' · Exp: ' + esc(p.expiry) : '') + '</div></div>';
          }).join('') + '</div>' +
        '</div>';
    }
    panel.onclick = function (ev) {
      var hb = ev.target && ev.target.closest ? ev.target.closest('[data-rhb]') : null;
      if (hb) { window.v2OpenDigitalBill(hb.getAttribute('data-rhb')); return; }
      var gt = ev.target && ev.target.closest ? ev.target.closest('[data-rgoto]') : null;
      if (gt) { switchRoleTab(gt.getAttribute('data-rgoto')); return; }
      var rs = ev.target && ev.target.closest ? ev.target.closest('[data-rscope]') : null;
      if (rs) { stkState.recentScope = rs.getAttribute('data-rscope'); renderRolePanelContent(); return; }
      if (ev.target && ev.target.closest && ev.target.closest('[data-r-batchup]')) window.v2OpenBatchUpModal();
    };
  }

  function switchRoleTab(tabKey) {
    if (!_v2RoleState.active || !_v2RoleState.member) return;
    if (tabKey === 'batchup') {
      if (_v2RoleState.member.role === 'cashier') { toast('View-only stock access for Cashier', true); return; }
      window.v2OpenBatchUpModal();
      return;
    }
    var allowed = getRoleTabs(_v2RoleState.member).map(function (t) { return t.key; });
    if (allowed.indexOf(tabKey) === -1) {
      tabKey = roleMetaOf(_v2RoleState.member.role).defaultTab;
    }
    _v2RoleState.tab = tabKey;
    renderRoleHeaderAndNav(_v2RoleState.member);

    var panel = document.getElementById('v2RolePanel');
    var sim = document.getElementById('simpleView');
    var adv = document.getElementById('advanceView');
    document.getElementById('royalHomeDashboard')?.classList.add('hidden');
    document.getElementById('v2CustomerBookSec')?.classList.add('hidden');
    document.getElementById('v2VTeamSec')?.classList.add('hidden');

    if (tabKey === 'customerbook') {
      if (panel) panel.classList.remove('active');
      if (sim) sim.classList.add('hidden');
      if (adv) adv.classList.add('hidden');
      document.body.classList.add('v2-role-allow-cb');
      ensureTopSections();
      var cbEl = document.getElementById('v2CustomerBookSec');
      if (cbEl) { cbEl.classList.remove('hidden'); renderCustomerBookTopView(); }
    } else if (tabKey === 'billing' || tabKey === 'loose') {
      document.body.classList.remove('v2-role-allow-cb');
      if (panel) panel.classList.remove('active');
      if (adv) adv.classList.add('hidden');
      if (sim) sim.classList.remove('hidden');
      _v2BypassRoleGuard = true;
      try { if (typeof window.setAppMode === 'function') window.setAppMode('simple'); } catch (_) {}
      try { if (typeof window.setSimpleTab === 'function') window.setSimpleTab(tabKey === 'loose' ? 'loose' : 'billing'); } catch (_) {}
      _v2BypassRoleGuard = false;
    } else if (tabKey === 'stocks' || tabKey === 'stockupdate') {
      if (panel) panel.classList.remove('active');
      if (sim) sim.classList.add('hidden');
      if (adv) adv.classList.remove('hidden');
      _v2BypassRoleGuard = true;
      try { if (typeof window.setAppMode === 'function') window.setAppMode('advance'); } catch (_) {}
      try { if (typeof window.setAdvanceTab === 'function') window.setAdvanceTab(tabKey === 'stockupdate' ? 'scan' : 'stocks'); } catch (_) {}
      _v2BypassRoleGuard = false;
      if (tabKey === 'stocks') {
        try { window.v2ConsolidateDuplicateProducts && window.v2ConsolidateDuplicateProducts(); } catch (_) {}
        try { window.v2RenderLowStockCar && window.v2RenderLowStockCar(); } catch (_) {}
      }
      ensureScanBatchBar();
    } else {
      if (sim) sim.classList.add('hidden');
      if (adv) adv.classList.add('hidden');
      if (panel) panel.classList.add('active');
      renderRolePanelContent();
    }
  }

  function exitRoleWorkspace(endShift) {
    var cur = _v2RoleState.member || getTeamSession();
    var wasOwnerPreview = Boolean(cur && cur.owner_preview);
    if (endShift && cur) {
      var startMs = cur.logged_in_at ? new Date(cur.logged_in_at).getTime() : Date.now();
      var shArr = getShifts();
      shArr.unshift({
        member_id: cur.id, name: cur.name, vteam_id: cur.vteam_id, role: cur.role,
        shift_id: cur.active_shift || '', started_at: cur.logged_in_at || new Date().toISOString(),
        ended_at: new Date().toISOString(), duration_min: Math.max(0, Math.round((Date.now() - startMs) / 60000))
      });
      saveShifts(shArr);
      toast('Shift ended for ' + cur.name);
    }
    localStorage.removeItem(K_VTEAM_SESS);
    localStorage.removeItem('vbk_cashier_mode_on');
    _v2RoleState = { active: false, member: null, tab: '' };
    document.body.classList.remove('v2-role-mode', 'v2-role-cashier', 'v2-role-cashier_manager', 'v2-role-stock_updater', 'v2-role-can-pay', 'v2-role-allow-cb', 'vbk-cashier-mode');
    var panel = document.getElementById('v2RolePanel');
    if (panel) { panel.classList.remove('active'); panel.innerHTML = ''; }
    if (wasOwnerPreview || localStorage.getItem('vbk_logged_in_user')) {
      document.getElementById('mainApp')?.classList.remove('hidden');
      document.getElementById('authScreen')?.classList.add('hidden');
      if (wasOwnerPreview && !(cur && cur.is_cashier_mode)) {
        window.v2OpenTopTab && window.v2OpenTopTab('vteam');
      } else {
        try { if (typeof window.setAppMode === 'function') window.setAppMode('simple'); } catch (_) {}
        try { if (typeof window.setSimpleTab === 'function') window.setSimpleTab('billing'); } catch (_) {}
      }
    } else {
      document.getElementById('mainApp')?.classList.add('hidden');
      document.getElementById('authScreen')?.classList.remove('hidden');
      window.v2ResetLoginBtn && window.v2ResetLoginBtn();
    }
  }

  function openRoleWorkspace(member, initialTab) {
    member = syncMemberLatestRecord(member);
    if (!member) return;
    member = stripMemberPw(member);
    attachOwnerStoreForMember(member);
    localStorage.setItem(K_VTEAM_SESS, JSON.stringify(member));
    _v2RoleState.active = true;
    _v2RoleState.member = member;
    document.body.classList.remove('v2-role-cashier', 'v2-role-cashier_manager', 'v2-role-stock_updater', 'v2-role-can-pay');
    document.body.classList.add('v2-role-mode', 'v2-role-' + member.role);
    if (member.role === 'cashier_manager' && member.can_view_payments) document.body.classList.add('v2-role-can-pay');
    document.getElementById('vbkWebsiteShell')?.classList.add('hidden');
    document.getElementById('authScreen')?.classList.add('hidden');
    document.getElementById('mainApp')?.classList.remove('hidden');
    document.getElementById('royalHomeDashboard')?.classList.add('hidden');
    var startTab = initialTab || roleMetaOf(member.role).defaultTab;
    switchRoleTab(startTab);
  }
  window.v2SwitchRoleTab = switchRoleTab;
  window.v2ExitRoleWorkspace = exitRoleWorkspace;

  async function vtSbClient() {
    try {
      if (window.supabaseClient) return window.supabaseClient;
      if (window.vbkSupabaseSync && window.vbkSupabaseSync.getClient) {
        return await Promise.race([
          window.vbkSupabaseSync.getClient(),
          new Promise(function (res) { setTimeout(function () { res(null); }, 4000); })
        ]);
      }
    } catch (_) {}
    return null;
  }
  // Cloud-only staff login: local member records never authenticate anyone
  // (a deleted/revoked member must not keep opening the workspace offline).
  async function cloudTeamLogin(vid, pwd, shiftInp) {
    if (!navigator.onLine) return { mem: null, netErr: true };
    var sb = await vtSbClient();
    if (!sb || typeof sb.rpc !== 'function') return { mem: null, netErr: true };
    var label = /iPhone|iPad/i.test(navigator.userAgent) ? 'iPhone' : (/Android/i.test(navigator.userAgent) ? 'Android' : 'PC');
    var attempts = [
      { p_vteam_id: vid, p_password: pwd, p_shift_code: shiftInp || null, p_device_label: label },
      { p_vteam_id: vid, p_password: pwd, p_shift_id: shiftInp || null, p_device_label: label }
    ];
    for (var i = 0; i < attempts.length; i++) {
      try {
        var r = await sb.rpc('vteam_login', attempts[i]);
        if (r && !r.error && r.data && r.data.ok && r.data.member) {
          var tok = r.data.session_token || r.data.token || '';
          return { mem: stripMemberPw(Object.assign({}, r.data.member, { cloud: true, session_token: tok, token: tok })), netErr: false };
        }
        if (r && !r.error) return { mem: null, netErr: false }; // server said no
      } catch (_) { return { mem: null, netErr: true }; }
    }
    return { mem: null, netErr: true };
  }
  // Verify a stored staff session against the server (revoked/deleted = blocked).
  async function verifyTeamSession(sess) {
    var token = sess && (sess.session_token || sess.token);
    if (!token) return { ok: false, revoked: true, reason: 'no-token' };
    if (!navigator.onLine) return { ok: false, revoked: false, reason: 'offline' };
    var sb = await vtSbClient();
    if (!sb || typeof sb.rpc !== 'function') return { ok: false, revoked: false, reason: 'no-client' };
    try {
      var r = await Promise.race([
        sb.rpc('vteam_verify_session', { p_session_token: token }),
        new Promise(function (res) { setTimeout(function () { res(null); }, 6000); })
      ]);
      if (!r) return { ok: false, revoked: false, reason: 'timeout' };
      if (r.error) return { ok: false, revoked: false, reason: 'rpc-error', error: r.error };
      var d = r.data;
      var ok = d === true || Boolean(d && (d.ok === true || d.valid === true || d.member));
      return { ok: ok, revoked: !ok, member: (d && d.member) || null, data: d };
    } catch (e) { return { ok: false, revoked: false, reason: 'exception', error: e }; }
  }
  window.__v2VerifyTeamSession = verifyTeamSession;

  window.v2OpenVTeamLogin = function () {
    var m = ensureModal('v2TeamLoginModal', 'v2-modal-sheet');
    var sh = m.querySelector('.v2-modal-sheet');
    sh.innerHTML =
      '<form id="v2TeamLoginForm">' +
        '<div class="v2-row" style="margin-bottom:12px"><b style="font-size:17px;color:#fde68a">🧑‍🤝‍🧑 VTeam Staff Login</b><button type="button" data-m-close="1" class="v2-btn v2-btn-sm">✕</button></div>' +
        '<div style="display:grid;gap:9px">' +
          '<div><label style="font-size:11px;font-weight:800;color:#cbd5e1;display:block;margin-bottom:3px">Name (Optional)</label><input name="name" class="v2-input" placeholder="Enter your Name" /></div>' +
          '<div><label style="font-size:11px;font-weight:800;color:#cbd5e1;display:block;margin-bottom:3px">VTeam ID *</label><input name="vid" class="v2-input" placeholder="Enter VTeam ID (e.g. CSH1)" required /></div>' +
          '<div><label style="font-size:11px;font-weight:800;color:#cbd5e1;display:block;margin-bottom:3px">Password *</label><input name="pwd" type="password" class="v2-input" placeholder="Enter Password" required /></div>' +
          '<div><label style="font-size:11px;font-weight:800;color:#cbd5e1;display:block;margin-bottom:3px">Shift ID (Optional for Cashier)</label><input name="shift_id" class="v2-input" placeholder="Enter Shift ID (optional)" /></div>' +
          '<div id="v2VtLoginErr" class="hidden" style="text-align:center;font-size:12px;font-weight:900;color:#fda4af;background:rgba(225,29,72,.16);border:1px solid rgba(251,113,133,.4);border-radius:10px;padding:7px">Incorrect</div>' +
          '<button type="submit" class="v2-btn v2-btn-gold" style="height:46px;font-size:13.5px;margin-top:4px">Login to Workspace</button>' +
        '</div>' +
      '</form>';
    m.onclick = function (ev) { if (ev.target === m || ev.target.closest('[data-m-close]')) m.classList.add('hidden'); };
    sh.querySelector('#v2TeamLoginForm').onsubmit = async function (ev) {
      ev.preventDefault();
      var errEl = sh.querySelector('#v2VtLoginErr');
      if (errEl) errEl.classList.add('hidden');
      var nmInp = (ev.target.name.value || '').trim();
      var vid = (ev.target.vid.value || '').trim();
      var pwd = (ev.target.pwd.value || '').trim();
      var shiftInp = (ev.target.shift_id.value || '').trim();

      // Cloud verification only — no local password bypass. A fresh one-time
      // hand-off from the V79/app-21 cloud login is accepted as verified.
      var hand = window.__vbkVtCloudVerified;
      var loginRes = (hand && hand.member && hand.vid === vid.toLowerCase() && (Date.now() - hand.at) < 30000)
        ? { mem: stripMemberPw(hand.member), netErr: false }
        : await cloudTeamLogin(vid, pwd, shiftInp);
      window.__vbkVtCloudVerified = null;
      var mem = loginRes.mem;
      if (!mem) {
        var msg = loginRes.netErr ? 'Internet connection required for VTeam login. Please check network and try again.' : 'Incorrect VTeam ID or Password';
        if (errEl) { errEl.textContent = msg; errEl.classList.remove('hidden'); }
        toast(msg, true);
        return;
      }

      var sessionObj = stripMemberPw(Object.assign({}, mem, {
        name: mem.name || nmInp || vid,
        active_shift: shiftInp || mem.shift_id || '',
        owner_uid: mem.owner_uid || mem.owner_id || uid(),
        logged_in_at: new Date().toISOString()
      }));
      // Attach matching owner store data from local users DB so member sees real stocks/bills!
      try {
        var udb = JSON.parse(localStorage.getItem('vbk_users_db_v9') || '{}') || {};
        var ownerRec = udb[sessionObj.owner_uid] || Object.values(udb).find(function (u) {
          return u && (String(u.supabaseUserId || '') === String(sessionObj.owner_uid) || String(u.uniqueId || '') === String(sessionObj.owner_uid));
        });
        if (ownerRec) {
          window.currentUser = ownerRec;
          if (typeof currentUser !== 'undefined') currentUser = ownerRec;
        }
      } catch (_) {}
      localStorage.setItem(K_VTEAM_SESS, JSON.stringify(sessionObj));
      m.classList.add('hidden');
      document.getElementById('authScreen')?.classList.add('hidden');
      document.getElementById('mainApp')?.classList.remove('hidden');
      openRoleWorkspace(sessionObj);
    };
    m.classList.remove('hidden');
  };

  // =========================================================================
  // 12. 4-TAB TOP NAVIGATION (Simple | Advance | Customer Book | VTeam)
  // =========================================================================
  function ensureTopSections() {
    var app = document.getElementById('mainApp');
    if (!app) return;
    if (!document.getElementById('v2CustomerBookSec')) {
      var cb = document.createElement('section'); cb.id = 'v2CustomerBookSec'; cb.className = 'hidden v2-section-shell';
      app.appendChild(cb);
    }
    if (!document.getElementById('v2VTeamSec')) {
      var vt = document.createElement('section'); vt.id = 'v2VTeamSec'; vt.className = 'hidden v2-section-shell';
      app.appendChild(vt);
    }
  }
  function setNavActive(id) {
    ['btnSimpleMode','btnAdvanceMode','btnCustomerBookMode','btnVTeamMode'].forEach(function (k) {
      var b = document.getElementById(k);
      if (b) b.classList.toggle('v2-nav-active', k === id);
    });
  }
  window.v2OpenTopTab = function (tab) {
    if (_v2RoleState.active) {
      switchRoleTab(roleMetaOf(_v2RoleState.member && _v2RoleState.member.role).defaultTab);
      return;
    }
    ensureTopSections();
    ['simpleView','advanceView','royalHomeDashboard','v2CustomerBookSec','v2VTeamSec'].forEach(function (id) {
      document.getElementById(id)?.classList.add('hidden');
    });
    if (tab === 'customerbook') {
      document.getElementById('v2CustomerBookSec')?.classList.remove('hidden');
      setNavActive('btnCustomerBookMode');
      renderCustomerBookTopView();
    } else if (tab === 'vteam') {
      document.getElementById('v2VTeamSec')?.classList.remove('hidden');
      setNavActive('btnVTeamMode');
      renderVTeamTopView();
    }
  };

  // Hook setAppMode / setSimpleTab / setAdvanceTab cleanly ONCE (keeps VTeam role isolated!)
  function hookNav() {
    if (typeof window.setAppMode === 'function' && !window.setAppMode._v2Suite) {
      var orig = window.setAppMode;
      window.setAppMode = function (mode) {
        if (_v2RoleState.active && !_v2BypassRoleGuard) {
          var rl = _v2RoleState.member && _v2RoleState.member.role;
          if (rl === 'stock_updater') { switchRoleTab('stockupdate'); return; }
          if (mode === 'advance') { switchRoleTab(rl === 'cashier_manager' ? 'stocks' : 'stocks'); return; }
          switchRoleTab('billing'); return;
        }
        document.getElementById('v2CustomerBookSec')?.classList.add('hidden');
        document.getElementById('v2VTeamSec')?.classList.add('hidden');
        var rMode = orig.apply(this, arguments);
        if (mode === 'simple') setNavActive('btnSimpleMode');
        else if (mode === 'advance') setNavActive('btnAdvanceMode');
        return rMode;
      };
      window.setAppMode._v2Suite = true;
    }
    if (typeof window.setSimpleTab === 'function' && !window.setSimpleTab._v2Suite) {
      var origSim = window.setSimpleTab;
      window.setSimpleTab = function (t) {
        if (_v2RoleState.active && !_v2BypassRoleGuard) {
          var rl = _v2RoleState.member && _v2RoleState.member.role;
          if (rl === 'stock_updater') { switchRoleTab('stockupdate'); return; }
          if (t === 'loose' && rl === 'cashier') { switchRoleTab('loose'); return; }
          if (t === 'stocks_ai') { switchRoleTab('stocks'); return; }
          if (t === 'profit') { switchRoleTab(rl === 'cashier_manager' ? 'overview' : 'billing'); return; }
        }
        var erBtn = document.getElementById('simTab_expret');
        var erSec = document.getElementById('simSec_expret');
        if (t === 'expret') {
          try { if (typeof simpleTab !== 'undefined') simpleTab = 'expret'; } catch (_) {}
          ['billing', 'loose', 'stocks_ai', 'profit'].forEach(function (k) {
            document.getElementById('simSec_' + k)?.classList.add('hidden');
            var b = document.getElementById('simTab_' + k);
            if (b) b.className = 'tab-pill-btn text-slate-600 hover:bg-slate-100';
          });
          if (erBtn) erBtn.className = 'tab-pill-btn v2-er-active shadow-md';
          if (erSec) { erSec.classList.remove('hidden'); renderExpRetView(); }
          return;
        }
        if (erBtn) erBtn.className = 'tab-pill-btn text-slate-600 hover:bg-slate-100';
        if (erSec) erSec.classList.add('hidden');
        return origSim.apply(this, arguments);
      };
      window.setSimpleTab._v2Suite = true;
    }
    if (typeof window.setAdvanceTab === 'function' && !window.setAdvanceTab._v2Suite) {
      var origAdv = window.setAdvanceTab;
      window.setAdvanceTab = function (t) {
        if (_v2RoleState.active && !_v2BypassRoleGuard) {
          var rl = _v2RoleState.member && _v2RoleState.member.role;
          if (rl === 'cashier') { switchRoleTab(t === 'history' ? 'mybills' : 'stocks'); return; }
          if (rl === 'stock_updater') { switchRoleTab(t === 'scan' ? 'stockupdate' : 'stocks'); return; }
          if (t === 'analysis') { switchRoleTab('overview'); return; }
          if (t === 'history') { switchRoleTab('teambills'); return; }
        }
        return origAdv.apply(this, arguments);
      };
      window.setAdvanceTab._v2Suite = true;
    }
  }

  function hookStockLogging() {
    if (typeof window.addNewProduct === 'function' && !window.addNewProduct._v2Logged) {
      var origAdd = window.addNewProduct;
      window.addNewProduct = function () {
        var nm = (document.getElementById('newProdName')?.value || '').trim();
        var qty = num(document.getElementById('newProdStock')?.value, 0);
        var unit = document.getElementById('newProdUnit')?.value || 'pcs';
        var buy = num(document.getElementById('newProdBuy')?.value, 0);
        var sell = num(document.getElementById('newProdSell')?.value, 0);
        var res = origAdd.apply(this, arguments);
        if (nm && qty > 0) {
          var s = getTeamSession();
          addStockLog({
            product_name: nm, delta_qty: qty, unit: unit, buy: buy, price: sell,
            type: 'Manual', actor_name: s ? s.name : 'Owner', actor_vteam_id: s ? s.vteam_id : 'OWNER',
            actor_role: s ? s.role : 'owner', created_at: new Date().toISOString()
          });
          saveUserSafe();
          if (_v2RoleState.active && _v2RoleState.tab === 'recent') renderRolePanelContent();
        }
        return res;
      };
      window.addNewProduct._v2Logged = true;
    }
    if (typeof window.commitBulkStockGrid === 'function' && !window.commitBulkStockGrid._v2Logged) {
      var origBulk = window.commitBulkStockGrid;
      window.commitBulkStockGrid = function () {
        var snapshot = [];
        try {
          if (typeof bulkStockRowsState !== 'undefined' && Array.isArray(bulkStockRowsState)) {
            snapshot = bulkStockRowsState.filter(function (r) { return r && String(r.name || '').trim() && num(r.qty, 0) > 0; }).map(function (r) { return Object.assign({}, r); });
          }
        } catch (_) {}
        var res = origBulk.apply(this, arguments);
        if (snapshot.length) {
          var s = getTeamSession();
          snapshot.forEach(function (r) {
            addStockLog({
              product_name: String(r.name).trim(), delta_qty: num(r.qty, 0), unit: r.unit || 'pcs',
              buy: num(r.buy, 0), price: num(r.sell, 0),
              dealer_rate: num(r.dealerRate, 0), wholesale_rate: num(r.wholesaleRate, 0),
              agent_rate: num(r.agentRate, 0), vic_rate: num(r.vicRate, 0),
              type: 'Bulk', actor_name: s ? s.name : 'Owner', actor_vteam_id: s ? s.vteam_id : 'OWNER',
              actor_role: s ? s.role : 'owner', created_at: new Date().toISOString()
            });
          });
          saveUserSafe();
          if (_v2RoleState.active && _v2RoleState.tab === 'recent') renderRolePanelContent();
        }
        return res;
      };
      window.commitBulkStockGrid._v2Logged = true;
    }
  }

  // =========================================================================
  // 13. UNIFIED SINGLE LEFT SIDE DRAWER (Personal | Tools | Hub) + CLEAN CASHIER MODE
  // =========================================================================
  var _udTab = 'personal';
  function runDrawerFn(fn) {
    document.getElementById('v2UnifiedDrawer')?.classList.add('hidden');
    setTimeout(fn, 20);
  }
  function renderUnifiedDrawer() {
    var d = document.getElementById('v2UnifiedDrawer');
    if (!d) {
      d = document.createElement('div');
      d.id = 'v2UnifiedDrawer';
      d.className = 'hidden';
      d.onclick = function (ev) { if (ev.target === d) d.classList.add('hidden'); };
      document.body.appendChild(d);
    }
    var u = getUser();
    var shop = (u && u.shopName) || 'VSmart Store';
    var myId = (u && u.uniqueId) || 'Owner';
    var content = '';
    if (_udTab === 'personal') {
      var pPhoto = (u && u.profilePhoto) || '';
      var pName = (u && u.name) || '';
      var pPhone = (u && u.phone) || '';
      var pGmail = (u && u.gmail) || '';
      var curLang = localStorage.getItem('vbk_language') || (u && u.lang) || 'en-IN';
      var hasUpd = Boolean(window._v2RemoteUpdate && window._v2RemoteUpdate.hasUpdate);
      content =
        '<form id="v2PersonalForm" style="display:grid;gap:10px">' +
          '<div class="v2-card" style="display:flex;align-items:center;gap:12px;border-color:rgba(245,208,118,.35)">' +
            (pPhoto ? '<img id="v2PersAvatarPrev" src="' + esc(pPhoto) + '" class="v2-pers-avatar" alt="Profile" />' : '<div id="v2PersAvatarPrevFallback" class="v2-pers-avatar">' + esc((pName || shop || 'V').slice(0, 1).toUpperCase()) + '</div>') +
            '<div style="min-width:0;flex:1">' +
              '<div style="font-size:13px;font-weight:900;color:#fff4cc">' + esc(pName || 'Store Owner') + '</div>' +
              '<div style="font-size:10.5px;font-family:monospace;color:#6ee7b7;margin-bottom:6px">ID: ' + esc(myId) + '</div>' +
              '<label class="v2-btn v2-btn-sm v2-btn-gold" style="display:inline-flex;align-items:center;gap:4px;cursor:pointer">📷 Change Photo<input type="file" accept="image/*" id="v2PersPhotoInp" style="display:none" /></label>' +
            '</div>' +
          '</div>' +
          '<div class="v2-card" style="display:grid;gap:8px">' +
            '<div style="font-size:10.5px;font-weight:900;color:#fde68a;text-transform:uppercase;letter-spacing:.04em">Personal &amp; Store Details</div>' +
            '<label style="font-size:10.5px;color:#94a3b8">Store Name<input name="shopName" class="v2-input" value="' + esc(shop) + '" placeholder="Your Store Name" required /></label>' +
            '<label style="font-size:10.5px;color:#94a3b8">Your Name<input name="name" class="v2-input" value="' + esc(pName) + '" placeholder="Owner Name" /></label>' +
            '<label style="font-size:10.5px;color:#94a3b8">Phone Number<input name="phone" type="tel" class="v2-input" value="' + esc(pPhone) + '" placeholder="Mobile Number" /></label>' +
            '<label style="font-size:10.5px;color:#94a3b8">Gmail<input name="gmail" type="email" class="v2-input" value="' + esc(pGmail) + '" placeholder="Email Address" /></label>' +
            '<label style="font-size:10.5px;color:#94a3b8">Language<select name="lang" class="v2-input">' +
              [['en-IN','English'],['ta-IN','தமிழ் (Tamil)'],['hi-IN','हिन्दी (Hindi)'],['ml-IN','മലയാളം (Malayalam)'],['kn-IN','ಕನ್ನಡ (Kannada)']].map(function (lg) {
                return '<option value="' + lg[0] + '"' + (curLang === lg[0] ? ' selected' : '') + '>' + lg[1] + '</option>';
              }).join('') +
            '</select></label>' +
            '<button type="submit" class="v2-btn v2-btn-ok" style="width:100%;height:38px">✓ Save Personal Details</button>' +
          '</div>' +
        '</form>' +
        '<div class="v2-card" style="display:grid;gap:7px">' +
          '<div style="font-size:10.5px;font-weight:900;color:#fde68a;text-transform:uppercase;letter-spacing:.04em">Privacy &amp; Security</div>' +
          '<button type="button" class="v2-ud-item" data-ud-act="cashiermode"><span class="v2-ud-item-l"><span>🧑‍💼</span><span>Lock Cashier Mode</span></span><span>→</span></button>' +
          '<div style="font-size:10.5px;color:#94a3b8;padding:0 4px">Encrypted session · Data isolated per Store ID · Zero cross-shop access.</div>' +
        '</div>' +
        '<div class="v2-card" style="display:grid;gap:7px;border-color:rgba(52,211,153,.38)">' +
          '<div class="v2-row"><b style="font-size:11.5px;color:#6ee7b7">📷 Offline Barcode Syncing</b><span class="v2-badge v2-badge-green" id="v183BarcodeSyncCount">' + (typeof window.__v183GetBarcodeSyncCount === 'function' ? window.__v183GetBarcodeSyncCount() : 0).toLocaleString('en-IN') + ' Synced</span></div>' +
          '<div style="font-size:10.5px;color:#cbd5e1">Auto-caches barcodes locally for instant offline scanning (supports 10,000+ products).</div>' +
          '<button type="button" class="v2-btn v2-btn-ok" style="width:100%" onclick="window.__v183SyncOfflineBarcodes && window.__v183SyncOfflineBarcodes()">🔄 Sync Barcodes Now</button>' +
        '</div>' +
        '<div class="v2-card" style="display:grid;gap:7px;border-color:' + (hasUpd ? 'rgba(16,185,129,.6)' : 'rgba(245,208,118,.3)') + '">' +
          '<div class="v2-row"><b style="font-size:11.5px;color:#fde68a">🔄 Software Update</b><span class="v2-badge ' + (hasUpd ? 'v2-badge-green' : '') + '">v' + esc(window.VSMART_APP_VERSION) + '</span></div>' +
          '<div id="v2PersUpdStatus" style="font-size:10.5px;color:#cbd5e1">' + (hasUpd ? ('New version v' + esc(window._v2RemoteUpdate.version) + ' ready — update without uninstall!') : 'Checks vbktech.in directly — no Play Store needed.') + '</div>' +
          '<button type="button" class="v2-btn ' + (hasUpd ? 'v2-btn-ok' : 'v2-btn-gold') + '" style="width:100%" id="v2PersUpdBtn">' + (hasUpd ? '⬇ Update Now (No Uninstall)' : '🔄 Check for Update') + '</button>' +
        '</div>' +
        '<div class="v2-card" style="font-size:11px;color:#cbd5e1;line-height:1.45">' +
          '<div style="font-size:10.5px;font-weight:900;color:#fde68a;text-transform:uppercase;letter-spacing:.04em;margin-bottom:4px">About VSmart Store</div>' +
          '<b>VSmart Store</b> · Built by VBK Technology &amp; Automation<br/>' +
          'Version: <b>' + esc(window.VSMART_APP_VERSION) + '</b><br/>' +
          'Support: <span style="color:#6ee7b7">vbktechautomations@gmail.com</span>' +
        '</div>' +
        '<button type="button" class="v2-ud-item" style="border-color:rgba(251,113,133,.45);background:rgba(225,29,72,.16);color:#fda4af" data-ud-act="logout"><span class="v2-ud-item-l"><span>🚪</span><span>Logout</span></span><span>→</span></button>';
    } else if (_udTab === 'tools') {
      content =
        '<button type="button" class="v2-ud-item" data-ud-act="prosuite"><span class="v2-ud-item-l"><span>🚀</span><span>VSmart Pro Suite (37 Tools)</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="payhub"><span class="v2-ud-item-l"><span>💳</span><span>WhatsApp Pay, PhonePe &amp; Bank</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="kadan"><span class="v2-ud-item-l"><span>📒</span><span>Credit Ledger</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="notes"><span class="v2-ud-item-l"><span>📝</span><span>Notes</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="reminder"><span class="v2-ud-item-l"><span>⏰</span><span>Reminders</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="orders"><span class="v2-ud-item-l"><span>📦</span><span>Orders</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="gst"><span class="v2-ud-item-l"><span>🧾</span><span>GST &amp; CA Export</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="zreport"><span class="v2-ud-item-l"><span>💵</span><span>Day-End Tally</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="photos"><span class="v2-ud-item-l"><span>🖼️</span><span>Photos Library</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="barcode"><span class="v2-ud-item-l"><span>🏷️</span><span>Barcode Maker</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="poster"><span class="v2-ud-item-l"><span>🎉</span><span>Offer Poster</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="hardware"><span class="v2-ud-item-l"><span>🔌</span><span>Hardware Hub</span></span><span>→</span></button>';
    } else {
      content =
        '<button type="button" class="v2-ud-item" data-ud-act="live"><span class="v2-ud-item-l"><span>🔴</span><span>Live — Orders &amp; Bookings</span></span><span>→</span></button>' +
        (isStaffSession() ? '' : '<button type="button" class="v2-ud-item" data-ud-act="secret"><span class="v2-ud-item-l"><span>🔐</span><span>Secret Door</span></span><span>→</span></button>') +
        '<button type="button" class="v2-ud-item" data-ud-act="opssuite"><span class="v2-ud-item-l"><span>✨</span><span>Growth &amp; Ops Suite</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="rewards"><span class="v2-ud-item-l"><span>🏆</span><span>Rewards</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="trust"><span class="v2-ud-item-l"><span>🛡️</span><span>Trust Score</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="doubts"><span class="v2-ud-item-l"><span>🧠</span><span>VBK Advisor</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="news"><span class="v2-ud-item-l"><span>📰</span><span>Upcoming News</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="b2bp"><span class="v2-ud-item-l"><span>🤝</span><span>B2B Partners</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="company"><span class="v2-ud-item-l"><span>🏢</span><span>Partnership</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="feedback"><span class="v2-ud-item-l"><span>💬</span><span>App Ideas &amp; Feedback</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="apps"><span class="v2-ud-item-l"><span>🔗</span><span>Our Apps</span></span><span>→</span></button>' +
        '<button type="button" class="v2-ud-item" data-ud-act="jobs"><span class="v2-ud-item-l"><span>💼</span><span>Ask for Job</span></span><span>→</span></button>';
    }
    d.innerHTML =
      '<div class="v2-ud-panel">' +
        '<div class="v2-ud-head">' +
          '<div style="min-width:0"><div style="font-size:15px;font-weight:900;color:#fff4cc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(shop) + '</div><div style="font-size:11px;font-family:monospace;color:#6ee7b7">ID: ' + esc(myId) + '</div></div>' +
          '<button type="button" class="v2-btn v2-btn-sm" id="v2UdCloseBtn">✕</button>' +
        '</div>' +
        '<div class="v2-ud-tabs">' +
          '<button type="button" class="v2-ud-tab ' + (_udTab === 'personal' ? 'active' : '') + '" data-ud-tab="personal">👤 Personal</button>' +
          '<button type="button" class="v2-ud-tab ' + (_udTab === 'tools' ? 'active' : '') + '" data-ud-tab="tools">🧰 Tools</button>' +
          '<button type="button" class="v2-ud-tab ' + (_udTab === 'hub' ? 'active' : '') + '" data-ud-tab="hub">✨ Hub</button>' +
        '</div>' +
        '<div class="v2-ud-body">' + content + '</div>' +
      '</div>';
    d.querySelector('#v2UdCloseBtn').onclick = function () { d.classList.add('hidden'); };
    var pForm = d.querySelector('#v2PersonalForm');
    if (pForm) {
      var pInp = d.querySelector('#v2PersPhotoInp');
      if (pInp) pInp.onchange = function (ev) {
        var f = ev.target.files && ev.target.files[0];
        if (!f) return;
        var fr = new FileReader();
        fr.onload = function () {
          var img = new Image();
          img.onload = function () {
            var cv = document.createElement('canvas');
            var s = 160; cv.width = s; cv.height = s;
            var ctx = cv.getContext('2d');
            var min = Math.min(img.width, img.height);
            ctx.drawImage(img, (img.width - min) / 2, (img.height - min) / 2, min, min, 0, 0, s, s);
            var dataUrl = cv.toDataURL('image/jpeg', 0.78);
            var cu = getUser();
            if (cu) { cu.profilePhoto = dataUrl; saveUserSafe(); toast('✓ Photo saved!'); renderUnifiedDrawer(); }
          };
          img.src = fr.result;
        };
        fr.readAsDataURL(f);
      };
      pForm.onsubmit = function (ev) {
        ev.preventDefault();
        var cu = getUser();
        if (!cu) return;
        cu.shopName = String(pForm.shopName.value || '').trim() || cu.shopName || 'VSmart Store';
        cu.name = String(pForm.name.value || '').trim();
        cu.phone = String(pForm.phone.value || '').trim();
        cu.gmail = String(pForm.gmail.value || '').trim();
        var lg = pForm.lang.value || 'en-IN';
        cu.lang = lg;
        var editTs = Date.now();
        cu._shopNameEditedAt = editTs;
        try {
          localStorage.setItem('vbk_language', lg);
          localStorage.setItem('vbk_last_shop_name', cu.shopName);
          if (cu.uniqueId) {
            localStorage.setItem('vbk_last_shop_ts_' + cu.uniqueId, String(editTs));
            localStorage.setItem('vbk_last_shop_val_' + cu.uniqueId, cu.shopName);
          }
        } catch (_) {}
        var hShop = document.getElementById('hdrShopName'); if (hShop) hShop.textContent = cu.shopName;
        var sShop = document.getElementById('sessShopName'); if (sShop) sShop.textContent = cu.shopName;
        saveUserSafe();
        if (window.vbkSupabaseSync) {
          try { if (typeof window.vbkSupabaseSync.flushUserSync === 'function') window.vbkSupabaseSync.flushUserSync(); } catch (_) {}
          try {
            if (typeof window.vbkSupabaseSync.getClient === 'function' && navigator.onLine) {
              window.vbkSupabaseSync.getClient().then(function (c) {
                if (!c || !cu.uniqueId) return;
                c.from('vbk_users').update({
                  shop_name: cu.shopName, name: cu.name, phone: cu.phone, gmail: cu.gmail, lang: cu.lang, updated_at: new Date().toISOString()
                }).eq('unique_id', cu.uniqueId).then(function () {}).catch(function () {});
              }).catch(function () {});
            }
          } catch (_) {}
        }
        toast('✓ Store Name & Details saved!');
        renderUnifiedDrawer();
      };
    }
    var pUpd = d.querySelector('#v2PersUpdBtn');
    if (pUpd) pUpd.onclick = function () { window.v2CheckOrRunUpdate && window.v2CheckOrRunUpdate(true); };
    d.onclick = function (ev) {
      if (ev.target === d) { d.classList.add('hidden'); return; }
      var tb = ev.target.closest('[data-ud-tab]');
      if (tb) { _udTab = tb.getAttribute('data-ud-tab'); renderUnifiedDrawer(); return; }
      var it = ev.target.closest('[data-ud-act]');
      if (!it) return;
      var act = it.getAttribute('data-ud-act');
      var map = {
        profile: function () { window.openProfileDrawer && window.openProfileDrawer(); },
        theme: function () { window.openProfileDrawer && window.openProfileDrawer(); window.openAdvTool && window.openAdvTool('theme'); },
        cashiermode: function () { window.toggleCashierMode && window.toggleCashierMode(); },
        branches: function () { window.openProfileDrawer && window.openProfileDrawer(); window.openAdvTool && window.openAdvTool('branches'); },
        vteam: function () { window.v2OpenTopTab && window.v2OpenTopTab('vteam'); },
        custbook: function () { window.v2OpenTopTab && window.v2OpenTopTab('customerbook'); },
        notif: function () { window.openProfileDrawer && window.openProfileDrawer(); window.openAdvTool && window.openAdvTool('notification'); },
        logout: function () {
          localStorage.removeItem('vbk_logged_in_user');
          localStorage.removeItem(K_VTEAM_SESS);
          localStorage.removeItem('vbk_cashier_mode_on');
          document.body.classList.remove('v2-role-mode','v2-role-cashier','v2-role-cashier_manager','v2-role-stock_updater','v2-role-can-pay','vbk-cashier-mode');
          document.getElementById('mainApp')?.classList.add('hidden');
          document.getElementById('authScreen')?.classList.remove('hidden');
          window.v2ResetLoginBtn && window.v2ResetLoginBtn();
        },
        prosuite: function () { window.openProSuiteHub && window.openProSuiteHub('all'); },
        payhub: function () { window.openVsmartPayHubModal && window.openVsmartPayHubModal(); },
        kadan: function () { window.openProfileDrawer && window.openProfileDrawer(); window.openAdvTool && window.openAdvTool('kadan'); },
        notes: function () { window.openProfileDrawer && window.openProfileDrawer(); window.openAdvTool && window.openAdvTool('notes'); },
        reminder: function () { window.openProfileDrawer && window.openProfileDrawer(); window.openAdvTool && window.openAdvTool('reminder'); },
        orders: function () { window.openProfileDrawer && window.openProfileDrawer(); window.openAdvTool && window.openAdvTool('orders'); },
        gst: function () { window.openProfileDrawer && window.openProfileDrawer(); window.openAdvTool && window.openAdvTool('gst'); },
        zreport: function () { window.openProfileDrawer && window.openProfileDrawer(); window.openAdvTool && window.openAdvTool('zreport'); },
        photos: function () { window.openPicturesVaultV72 && window.openPicturesVaultV72(); },
        barcode: function () { window.openProfileDrawer && window.openProfileDrawer(); window.openAdvTool && window.openAdvTool('barcode_gen'); },
        poster: function () { window.openProfileDrawer && window.openProfileDrawer(); window.openAdvTool && window.openAdvTool('poster'); },
        hardware: function () { window.openLeftHubDrawer && window.openLeftHubDrawer(); window.openLeftHubTool && window.openLeftHubTool('printer'); },
        live: function () { window.openLeftHubDrawer && window.openLeftHubDrawer(); window.openLeftHubTool && window.openLeftHubTool('live'); },
        secret: function () { if (isStaffSession()) { toast('Secret Door is Owner-only', true); return; } window.openLeftHubDrawer && window.openLeftHubDrawer(); window.openLeftHubTool && window.openLeftHubTool('secret'); },
        opssuite: function () { window.openVsmartOpsSuite && window.openVsmartOpsSuite('loyalty'); },
        rewards: function () { window.openLeftHubDrawer && window.openLeftHubDrawer(); window.openLeftHubTool && window.openLeftHubTool('rewards'); },
        trust: function () { window.openLeftHubDrawer && window.openLeftHubDrawer(); window.openLeftHubTool && window.openLeftHubTool('trust'); },
        doubts: function () { window.openLeftHubDrawer && window.openLeftHubDrawer(); window.openLeftHubTool && window.openLeftHubTool('doubts'); },
        news: function () { window.openLeftHubDrawer && window.openLeftHubDrawer(); window.openLeftHubTool && window.openLeftHubTool('news'); },
        b2bp: function () { window.openLeftHubDrawer && window.openLeftHubDrawer(); window.openLeftHubTool && window.openLeftHubTool('b2b_partner'); },
        company: function () { window.openLeftHubDrawer && window.openLeftHubDrawer(); window.openLeftHubTool && window.openLeftHubTool('company'); },
        feedback: function () { window.openLeftHubDrawer && window.openLeftHubDrawer(); window.openLeftHubTool && window.openLeftHubTool('feedback'); },
        apps: function () { window.openLeftHubDrawer && window.openLeftHubDrawer(); window.openLeftHubTool && window.openLeftHubTool('apps'); },
        jobs: function () { window.openLeftHubDrawer && window.openLeftHubDrawer(); window.openLeftHubTool && window.openLeftHubTool('jobs'); }
      };
      if (map[act]) runDrawerFn(map[act]);
    };
  }
  window.v2OpenUnifiedDrawer = function () { _udTab = 'personal'; renderUnifiedDrawer(); document.getElementById('v2UnifiedDrawer')?.classList.remove('hidden'); };
  // Never allow openProfileDrawer to pop open on the RIGHT — force left-docked display!
  if (typeof window.openProfileDrawer === 'function' && !window.openProfileDrawer._v2LeftOnly) {
    var _origOpenProfLeft = window.openProfileDrawer;
    window.openProfileDrawer = function () {
      var res = _origOpenProfLeft.apply(this, arguments);
      var dr = document.getElementById('profileDrawer');
      if (dr) { dr.style.justifyContent = 'flex-start'; }
      return res;
    };
    window.openProfileDrawer._v2LeftOnly = true;
  }

  // Clean override for legacy Cashier Mode -> professional Cyan POS workspace with reliable Exit!
  window.toggleCashierMode = function () {
    if (_v2RoleState.active && _v2RoleState.member && _v2RoleState.member.is_cashier_mode) {
      exitRoleWorkspace(false);
      toast('Owner Mode Restored');
      return;
    }
    var u = getUser();
    if (!u) return;
    localStorage.setItem('vbk_cashier_mode_on', '1');
    openRoleWorkspace({
      id: 'OWNER-CASHIER', owner_uid: uid(), name: (u.name || 'Cashier') + ' (Cashier Mode)',
      vteam_id: u.uniqueId || 'CASHIER', role: 'cashier', is_cashier_mode: true, owner_preview: true,
      logged_in_at: new Date().toISOString()
    }, 'billing');
  };

  // =========================================================================
  // 14. SIMPLE TAB 3: QUICK EXPENSES & RETURNS (AUTO-RESTOCK, CATEGORY FILTER, VOICE, SUMMARY)
  // =========================================================================
  var EXP_CATS = ['Tea / Snacks', 'Transport', 'EB / Power', 'Cleaning', 'Staff Advance', 'Packing', 'Repair', 'Rent', 'Other'];
  var EXP_PRESETS = [
    { icon: '☕', cat: 'Tea / Snacks', note: 'Tea & Snacks' },
    { icon: '🚚', cat: 'Transport', note: 'Delivery / Auto' },
    { icon: '⚡', cat: 'EB / Power', note: 'EB Bill' },
    { icon: '🧹', cat: 'Cleaning', note: 'Shop Cleaning' },
    { icon: '👷', cat: 'Staff Advance', note: 'Staff Advance' },
    { icon: '📦', cat: 'Packing', note: 'Carry Bags / Packing' },
    { icon: '🔧', cat: 'Repair', note: 'Repair / Maintenance' },
    { icon: '🏠', cat: 'Rent', note: 'Shop Rent' }
  ];
  var RET_REASONS = ['Customer Change Mind', 'Damaged', 'Expired', 'Wrong Item', 'Quality Issue', 'Other'];
  var erState = { sub: 'expenses', expScope: 'today', expCat: 'All', expQ: '', retCat: 'All', retQ: '', pickedProdId: '', voiceListening: false };

  function todayStr() { return new Date().toISOString().slice(0, 10); }
  function getReturns() { return readJson(K_RETURNS, []); }
  function saveReturns(arr) { writeJson(K_RETURNS, arr.slice(0, 400)); }
  function getExpenses() {
    var u = getUser();
    if (!u) return [];
    if (!Array.isArray(u.expenses)) u.expenses = [];
    return u.expenses;
  }
  function isTodayRec(r) {
    var d = String((r && r.date) || '').slice(0, 10);
    if (d) return d === todayStr();
    var ts = num(r && (r.ts || r.id), 0);
    return ts ? new Date(ts).toISOString().slice(0, 10) === todayStr() : false;
  }
  function actorInfo() {
    var s = getTeamSession();
    return s ? { name: s.name, vid: s.vteam_id, role: s.role } : { name: 'Owner', vid: 'OWNER', role: 'owner' };
  }

  function startReturnVoiceEntry() {
    var SR = window['Speech' + 'Recognition'] || window['webkitSpeech' + 'Recognition'];
    if (!SR) { toast('Voice not supported on this browser', true); return; }
    var micBtn = document.getElementById('v2RetVoiceBtn');
    var stat = document.getElementById('v2RetVoiceStatus');
    try {
      var rec = new SR();
      rec.lang = (getUser() && getUser().billingMicLang && getUser().billingMicLang !== 'auto') ? getUser().billingMicLang : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      erState.voiceListening = true;
      if (micBtn) micBtn.classList.add('listening');
      if (stat) stat.textContent = 'Listening... say e.g. "Milk 2" or "Rice 1 kg"';
      rec.onresult = function (ev) {
        var spoken = String((ev.results && ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '').trim();
        if (stat) stat.textContent = 'Heard: "' + spoken + '"';
        var qMatch = spoken.match(/(\d+(?:\.\d+)?)/);
        var qty = qMatch ? num(qMatch[1], 1) : 1;
        var cleanName = spoken.replace(/(\d+(?:\.\d+)?)\s*(kg|g|l|ml|pcs|pc|pkt|box|nos)?/gi, '').replace(/\b(return|add|qty|piece|pieces)\b/gi, '').trim();
        var prods = (getUser() && Array.isArray(getUser().products)) ? getUser().products : [];
        var hit = prods.find(function (p) {
          var pn = String(p.name || '').toLowerCase();
          var cn = cleanName.toLowerCase();
          return cn && (pn === cn || pn.indexOf(cn) !== -1 || cn.indexOf(pn) !== -1);
        });
        var nmEl = document.getElementById('v2RetName');
        var qtEl = document.getElementById('v2RetQty');
        var amEl = document.getElementById('v2RetAmt');
        var unEl = document.getElementById('v2RetUnit');
        if (hit) {
          erState.pickedProdId = String(hit.id);
          if (nmEl) nmEl.value = hit.name;
          if (qtEl) qtEl.value = String(qty);
          if (unEl) unEl.value = hit.unit || 'pcs';
          if (amEl) amEl.value = String(Math.round(qty * num(hit.sell || hit.normalRate, 0)));
          toast('Matched: ' + hit.name + ' × ' + qty);
        } else {
          if (nmEl) nmEl.value = cleanName || spoken;
          if (qtEl) qtEl.value = String(qty);
          toast('Voice captured: ' + (cleanName || spoken));
        }
      };
      rec.onerror = function () { if (stat) stat.textContent = 'Could not hear clearly — tap mic to retry'; };
      rec.onend = function () { erState.voiceListening = false; if (micBtn) micBtn.classList.remove('listening'); };
      rec.start();
    } catch (_) {
      erState.voiceListening = false;
      if (micBtn) micBtn.classList.remove('listening');
      toast('Mic start failed', true);
    }
  }

  function renderExpRetView() {
    var sec = document.getElementById('simSec_expret');
    if (!sec) return;
    var u = getUser();
    var exps = getExpenses();
    var rets = getReturns();
    var prods = (u && Array.isArray(u.products)) ? u.products : [];

    var todayExp = exps.filter(isTodayRec).reduce(function (a, e) { return a + num(e.amt, 0); }, 0);
    var activeRets = rets.filter(function (r) { return !r.cancelled; });
    var todayRets = activeRets.filter(isTodayRec);
    var todayRetAmt = todayRets.reduce(function (a, r) { return a + num(r.refund_amt, 0); }, 0);
    var todayRestockQty = todayRets.filter(function (r) { return r.restocked; }).reduce(function (a, r) { return a + num(r.qty, 0); }, 0);

    var inner = '';
    if (erState.sub === 'expenses') {
      var filtExps = exps.filter(function (e) {
        if (erState.expScope === 'today' && !isTodayRec(e)) return false;
        if (erState.expCat !== 'All' && (e.category || 'Other') !== erState.expCat) return false;
        if (erState.expQ && (String(e.note || '') + ' ' + String(e.description || '') + ' ' + String(e.category || '')).toLowerCase().indexOf(erState.expQ.toLowerCase()) === -1) return false;
        return true;
      }).slice().sort(function (a, b) { return num(b.ts || b.id, 0) - num(a.ts || a.id, 0); });

      inner =
        '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">' +
          EXP_PRESETS.map(function (p) {
            return '<button type="button" class="v2-er-chip" data-exp-preset="' + esc(p.cat) + '" data-exp-note="' + esc(p.note) + '">' + p.icon + ' ' + esc(p.note) + '</button>';
          }).join('') +
        '</div>' +
        '<form id="v2ExpForm" class="v2-card" style="margin-bottom:12px;border-color:rgba(244,63,94,.4)">' +
          '<b style="font-size:13px;color:#fda4af;display:block;margin-bottom:8px">➕ Add Expense</b>' +
          '<div class="v2-grid">' +
            '<select id="v2ExpCat" name="category" class="v2-input">' + EXP_CATS.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('') + '</select>' +
            '<input id="v2ExpAmt" name="amt" type="number" step="any" min="1" class="v2-input" placeholder="Amount ₹ *" required />' +
            '<select id="v2ExpPay" name="payment_mode" class="v2-input"><option>Cash</option><option>UPI</option><option>Card</option></select>' +
            '<input id="v2ExpDate" name="date" type="date" class="v2-input" value="' + todayStr() + '" />' +
          '</div>' +
          '<input id="v2ExpDesc" name="description" class="v2-input" style="margin-top:8px" placeholder="What is the expense? Description / Note (e.g. Auto charge to market) *" required />' +
          '<button type="submit" class="v2-btn v2-btn-bad" style="width:100%;margin-top:8px;height:40px;font-size:13px">💸 Save Expense</button>' +
        '</form>' +
        '<div class="v2-row" style="margin-bottom:8px;gap:6px">' +
          '<input id="v2ExpSearch" class="v2-input" style="flex:1;min-width:150px" placeholder="Search expense..." value="' + esc(erState.expQ) + '" />' +
          '<div style="display:flex;gap:4px">' +
            '<button type="button" class="v2-er-chip ' + (erState.expScope === 'today' ? 'exp-active' : '') + '" data-exp-scope="today">Today</button>' +
            '<button type="button" class="v2-er-chip ' + (erState.expScope === 'all' ? 'exp-active' : '') + '" data-exp-scope="all">All (' + exps.length + ')</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;gap:5px;overflow-x:auto;padding-bottom:6px;margin-bottom:8px">' +
          ['All'].concat(EXP_CATS).map(function (c) {
            return '<button type="button" class="v2-er-chip ' + (erState.expCat === c ? 'exp-active' : '') + '" data-exp-cat="' + esc(c) + '">' + esc(c) + '</button>';
          }).join('') +
        '</div>' +
        (filtExps.map(function (e) {
          return '<div class="v2-card v2-er-row-in v2-row" style="margin-bottom:7px;border-left:4px solid #f43f5e">' +
            '<div style="min-width:0;flex:1">' +
              '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px"><b>' + esc(e.note || e.description || 'Expense') + '</b><span class="v2-badge v2-badge-amber">' + esc(e.category || 'Other') + '</span><span class="v2-badge">' + esc(e.payment_mode || 'Cash') + '</span></div>' +
              '<div style="font-size:10.5px;color:#94a3b8;margin-top:3px">' + esc(e.date || fmtTime(e.ts || e.id)) + (e.actor_name ? ' · by ' + esc(e.actor_name) : '') + '</div>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0">' +
              '<b style="color:#fda4af;font-size:15px">-' + money(e.amt) + '</b>' +
              '<button type="button" class="v2-btn v2-btn-bad v2-btn-sm" data-exp-del="' + esc(e.id) + '">🗑</button>' +
            '</div>' +
          '</div>';
        }).join('') || '<div class="v2-card" style="text-align:center;color:#94a3b8;font-size:12px">No expenses recorded yet. Tap a preset chip or fill the form above!</div>');
    } else if (erState.sub === 'returns') {
      var retCatCounts = { All: prods.length };
      prods.forEach(function (p) { var c = window.vbkExplicitStockCategory ? window.vbkExplicitStockCategory(p) : (String(p.category || '').trim() || 'General'); retCatCounts[c] = (retCatCounts[c] || 0) + 1; });
      var cats = ['All'].concat(Object.keys(retCatCounts).filter(function (c) { return c !== 'All'; }).sort());
      if (cats.indexOf(erState.retCat) < 0) erState.retCat = 'All';
      var pickList = prods.filter(function (p) {
        var pc = window.vbkExplicitStockCategory ? window.vbkExplicitStockCategory(p) : (String(p.category || '').trim() || 'General');
        if (erState.retCat !== 'All' && pc !== erState.retCat) return false;
        if (erState.retQ && String(p.name || '').toLowerCase().indexOf(erState.retQ.toLowerCase()) === -1) return false;
        return true;
      }).slice(0, 18);

      inner =
        '<div class="v2-card" style="margin-bottom:10px;border-color:rgba(16,185,129,.4)">' +
          '<div class="v2-row" style="margin-bottom:8px"><b style="font-size:12.5px;color:#6ee7b7">📦 Pick Product from Stocks (Category Filter)</b><input id="v2RetProdSearch" class="v2-input" style="max-width:190px;padding:6px 10px" placeholder="Search stock..." value="' + esc(erState.retQ) + '" /></div>' +
          '<div style="display:flex;gap:5px;overflow-x:auto;padding-bottom:6px;margin-bottom:8px">' +
            cats.map(function (c) {
              return '<button type="button" class="v2-er-chip ' + (erState.retCat === c ? 'active' : '') + '" data-ret-cat="' + esc(c) + '">' + esc(c) + ' (' + (retCatCounts[c] || 0) + ')</button>';
            }).join('') +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:6px;max-height:170px;overflow-y:auto">' +
            (pickList.map(function (p) {
              return '<button type="button" class="v2-er-pick" data-ret-pick="' + esc(p.id) + '"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>' + esc(p.name) + '</b></span><span class="v2-badge v2-badge-green">' + num(p.stock, 0) + ' ' + esc(p.unit || 'pc') + '</span></button>';
            }).join('') || '<div style="font-size:11.5px;color:#94a3b8;grid-column:1/-1;text-align:center;padding:8px">No matching products. Use Manual or Voice Entry below!</div>') +
          '</div>' +
        '</div>' +
        '<form id="v2RetForm" class="v2-card" style="margin-bottom:12px;border-color:rgba(245,208,118,.42)">' +
          '<div class="v2-row" style="margin-bottom:8px">' +
            '<div><b style="font-size:13px;color:#fde68a">↩️ Manual / Voice Return Entry</b><div id="v2RetVoiceStatus" style="font-size:10.5px;color:#94a3b8">Type details or tap mic (e.g. "Milk 2")</div></div>' +
            '<button type="button" id="v2RetVoiceBtn" class="v2-er-mic" title="Voice Return Entry">🎙️</button>' +
          '</div>' +
          '<div class="v2-grid">' +
            '<input id="v2RetName" name="product_name" class="v2-input" placeholder="Product Name *" required />' +
            '<input id="v2RetQty" name="qty" type="number" step="any" min="0.01" class="v2-input" value="1" placeholder="Qty *" required />' +
            '<select id="v2RetUnit" name="unit" class="v2-input"><option>pcs</option><option>kg</option><option>g</option><option>l</option><option>ml</option><option>pkt</option><option>box</option></select>' +
            '<input id="v2RetAmt" name="refund_amt" type="number" step="any" min="0" class="v2-input" placeholder="Refund Amount ₹ *" required />' +
          '</div>' +
          '<div class="v2-grid" style="margin-top:8px">' +
            '<select id="v2RetReason" name="reason" class="v2-input">' + RET_REASONS.map(function (r) { return '<option>' + esc(r) + '</option>'; }).join('') + '</select>' +
            '<label class="v2-card v2-row" style="padding:8px 10px;font-size:11.5px;cursor:pointer;border-color:rgba(16,185,129,.5)">' +
              '<span>♻️ Add Back to Stock</span>' +
              '<input id="v2RetRestock" name="restock" type="checkbox" checked style="width:18px;height:18px;accent-color:#10b981" />' +
            '</label>' +
          '</div>' +
          '<input id="v2RetNote" name="note" class="v2-input" style="margin-top:8px" placeholder="Optional note (e.g. Bill # or customer name)" />' +
          '<button type="submit" class="v2-btn v2-btn-ok" style="width:100%;margin-top:8px;height:40px;font-size:13px">↩️ Save Return &amp; Update Stock</button>' +
        '</form>' +
        (rets.map(function (r) {
          var badge = r.cancelled ? '<span class="v2-badge v2-badge-red">Cancelled</span>' : (r.restocked ? '<span class="v2-badge v2-badge-green">✓ +' + num(r.qty, 0) + ' Restocked</span>' : '<span class="v2-badge v2-badge-amber">No Restock</span>');
          return '<div class="v2-card v2-er-row-in v2-row" style="margin-bottom:7px;opacity:' + (r.cancelled ? '.55' : '1') + ';border-left:4px solid ' + (r.cancelled ? '#64748b' : '#10b981') + '">' +
            '<div style="min-width:0;flex:1">' +
              '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px"><b>' + esc(r.product_name) + '</b> ' + badge + ' <span class="v2-badge">' + esc(r.reason) + '</span></div>' +
              '<div style="font-size:10.5px;color:#94a3b8;margin-top:3px">' + num(r.qty, 0) + ' ' + esc(r.unit || 'pcs') + (r.note ? ' · ' + esc(r.note) : '') + ' · ' + esc(fmtTime(r.created_at)) + (r.actor_name ? ' · by ' + esc(r.actor_name) : '') + '</div>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0">' +
              '<b style="color:#fde68a;font-size:14.5px">' + money(r.refund_amt) + '</b>' +
              (!r.cancelled ? '<button type="button" class="v2-btn v2-btn-bad v2-btn-sm" data-ret-cancel="' + esc(r.id) + '">Cancel</button>' : '') +
            '</div>' +
          '</div>';
        }).join('') || '<div class="v2-card" style="text-align:center;color:#94a3b8;font-size:12px">No returns logged yet. Pick a product, type manually, or tap the mic above!</div>');
    } else {
      var expByCat = {};
      exps.forEach(function (e) { var c = e.category || 'Other'; expByCat[c] = (expByCat[c] || 0) + num(e.amt, 0); });
      var maxE = Math.max(1, ...Object.values(expByCat));
      var retByReason = {};
      activeRets.forEach(function (r) { var c = r.reason || 'Other'; retByReason[c] = (retByReason[c] || 0) + num(r.refund_amt, 0); });
      var maxR = Math.max(1, ...Object.values(retByReason));
      inner =
        '<div class="v2-grid-2">' +
          '<div class="v2-card"><b style="font-size:13px;color:#fda4af;display:block;margin-bottom:8px">Expenses by Category</b>' +
            (Object.keys(expByCat).map(function (c) {
              return '<div style="margin-bottom:8px"><div class="v2-row" style="font-size:11.5px"><span>' + esc(c) + '</span><b>' + money(expByCat[c]) + '</b></div><div class="v2-bar-track"><div class="v2-bar-fill" style="width:' + Math.max(6, Math.round(expByCat[c] / maxE * 100)) + '%;background:linear-gradient(90deg,#f43f5e,#f59e0b)"></div></div></div>';
            }).join('') || '<div style="font-size:11.5px;color:#94a3b8">No expenses yet.</div>') +
          '</div>' +
          '<div class="v2-card"><b style="font-size:13px;color:#6ee7b7;display:block;margin-bottom:8px">Returns by Reason</b>' +
            (Object.keys(retByReason).map(function (c) {
              return '<div style="margin-bottom:8px"><div class="v2-row" style="font-size:11.5px"><span>' + esc(c) + '</span><b>' + money(retByReason[c]) + '</b></div><div class="v2-bar-track"><div class="v2-bar-fill" style="width:' + Math.max(6, Math.round(retByReason[c] / maxR * 100)) + '%"></div></div></div>';
            }).join('') || '<div style="font-size:11.5px;color:#94a3b8">No returns yet.</div>') +
          '</div>' +
        '</div>' +
        '<button type="button" class="v2-btn v2-btn-gold" style="width:100%;margin-top:10px;height:40px" data-er-wa="1">💬 Share Today Expenses &amp; Returns on WhatsApp</button>';
    }

    sec.innerHTML =
      '<div class="v2-er-hero">' +
        '<div class="v2-row" style="margin-bottom:10px">' +
          '<div><h2 style="margin:0;font-size:18px;font-weight:900;color:#fff4cc">💸 Quick Expenses &amp; Returns</h2><div style="font-size:11px;color:#94a3b8">Auto-synced to Profit &amp; Live Stock Inventory</div></div>' +
          '<div class="v2-tabs" style="margin:0">' +
            '<button type="button" class="v2-tab ' + (erState.sub === 'expenses' ? 'active' : '') + '" data-er-sub="expenses">💸 Expenses</button>' +
            '<button type="button" class="v2-tab ' + (erState.sub === 'returns' ? 'active' : '') + '" data-er-sub="returns">↩️ Returns</button>' +
            '<button type="button" class="v2-tab ' + (erState.sub === 'summary' ? 'active' : '') + '" data-er-sub="summary">📊 Summary</button>' +
          '</div>' +
        '</div>' +
        '<div class="v2-grid" style="margin-bottom:12px">' +
          '<div class="v2-card"><div class="v2-kpi-lbl">Today Expenses</div><div class="v2-kpi-val" style="color:#fda4af">' + money(todayExp) + '</div></div>' +
          '<div class="v2-card"><div class="v2-kpi-lbl">Today Returns</div><div class="v2-kpi-val" style="color:#fde68a">' + money(todayRetAmt) + '</div></div>' +
          '<div class="v2-card"><div class="v2-kpi-lbl">Restocked Qty</div><div class="v2-kpi-val" style="color:#6ee7b7">+' + todayRestockQty + '</div></div>' +
          '<div class="v2-card"><div class="v2-kpi-lbl">Net Cash Out</div><div class="v2-kpi-val" style="color:#fff">' + money(todayExp + todayRetAmt) + '</div></div>' +
        '</div>' +
        inner +
      '</div>';

    // Bind events cleanly
    sec.onclick = function (ev) {
      var t = ev.target;
      var subBtn = t.closest('[data-er-sub]');
      if (subBtn) { erState.sub = subBtn.getAttribute('data-er-sub'); renderExpRetView(); return; }
      var pre = t.closest('[data-exp-preset]');
      if (pre) {
        var cEl = sec.querySelector('#v2ExpCat'), dEl = sec.querySelector('#v2ExpDesc'), aEl = sec.querySelector('#v2ExpAmt');
        if (cEl) cEl.value = pre.getAttribute('data-exp-preset');
        if (dEl) dEl.value = pre.getAttribute('data-exp-note');
        if (aEl) aEl.focus();
        return;
      }
      var sc = t.closest('[data-exp-scope]');
      if (sc) { erState.expScope = sc.getAttribute('data-exp-scope'); renderExpRetView(); return; }
      var ec = t.closest('[data-exp-cat]');
      if (ec) { erState.expCat = ec.getAttribute('data-exp-cat'); renderExpRetView(); return; }
      var delExp = t.closest('[data-exp-del]');
      if (delExp) {
        var eid = delExp.getAttribute('data-exp-del');
        if (!confirm('Delete this expense?')) return;
        var uCur = getUser();
        if (uCur && Array.isArray(uCur.expenses)) {
          uCur.expenses = uCur.expenses.filter(function (x) { return String(x.id) !== String(eid); });
          saveUserSafe();
          try { if (typeof window.renderAll === 'function') window.renderAll(); } catch (_) {}
        }
        toast('Expense deleted');
        renderExpRetView();
        return;
      }
      var rc = t.closest('[data-ret-cat]');
      if (rc) { erState.retCat = rc.getAttribute('data-ret-cat'); renderExpRetView(); return; }
      var rp = t.closest('[data-ret-pick]');
      if (rp) {
        var pid = rp.getAttribute('data-ret-pick');
        var prod = prods.find(function (x) { return String(x.id) === String(pid); });
        if (prod) {
          erState.pickedProdId = String(prod.id);
          var nE = sec.querySelector('#v2RetName'), uE = sec.querySelector('#v2RetUnit'), aE = sec.querySelector('#v2RetAmt'), qE = sec.querySelector('#v2RetQty');
          if (nE) nE.value = prod.name;
          if (uE) uE.value = prod.unit || 'pcs';
          var qv = qE ? Math.max(0.01, num(qE.value, 1)) : 1;
          if (aE) aE.value = String(Math.round(qv * num(prod.sell || prod.normalRate, 0)));
          toast('Selected: ' + prod.name);
        }
        return;
      }
      if (t.closest('#v2RetVoiceBtn')) { startReturnVoiceEntry(); return; }
      var cRet = t.closest('[data-ret-cancel]');
      if (cRet) {
        var rid = cRet.getAttribute('data-ret-cancel');
        if (!confirm('Cancel this return? Restocked qty will be deducted back from stock.')) return;
        var arrR = getReturns();
        var rec = arrR.find(function (x) { return String(x.id) === String(rid); });
        if (rec && !rec.cancelled) {
          rec.cancelled = true;
          rec.cancelled_at = new Date().toISOString();
          if (rec.restocked && u && Array.isArray(u.products)) {
            var pMatch = u.products.find(function (p) {
              return (rec.product_id && String(p.id) === String(rec.product_id)) || String(p.name || '').trim().toLowerCase() === String(rec.product_name || '').trim().toLowerCase();
            });
            if (pMatch) {
              pMatch.stock = Math.max(0, Number((num(pMatch.stock, 0) - num(rec.qty, 0)).toFixed(3)));
              var actC = actorInfo();
              addStockLog({ product_name: pMatch.name, delta_qty: -num(rec.qty, 0), unit: rec.unit || 'pcs', price: num(pMatch.sell, 0), type: 'Return Cancelled', actor_name: actC.name, actor_vteam_id: actC.vid, actor_role: actC.role, created_at: new Date().toISOString() });
            }
          }
          saveReturns(arrR);
          saveUserSafe();
          try { if (typeof window.renderProStocks === 'function') window.renderProStocks(); } catch (_) {}
          toast('Return cancelled & stock updated');
          renderExpRetView();
        }
        return;
      }
      if (t.closest('[data-er-wa]')) {
        var msg = resolveShopName() + ' — Daily Expenses & Returns (' + todayStr() + ')\n' +
          'Today Expenses: ' + money(todayExp) + '\nToday Returns: ' + money(todayRetAmt) + '\nRestocked Qty: +' + todayRestockQty + '\nNet Cash Out: ' + money(todayExp + todayRetAmt);
        window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
      }
    };
    var expS = sec.querySelector('#v2ExpSearch');
    if (expS) expS.oninput = function () { erState.expQ = expS.value; renderExpRetView(); };
    var retS = sec.querySelector('#v2RetProdSearch');
    if (retS) retS.oninput = function () { erState.retQ = retS.value; renderExpRetView(); };

    var ef = sec.querySelector('#v2ExpForm');
    if (ef) ef.onsubmit = function (ev) {
      ev.preventDefault();
      var amt = num(ef.amt.value, 0);
      var desc = String(ef.description.value || '').trim();
      if (!amt || amt <= 0 || !desc) { toast('Enter valid amount and description', true); return; }
      var act = actorInfo();
      var rec = {
        id: Date.now(), ts: Date.now(), date: ef.date.value || todayStr(),
        category: ef.category.value || 'Other', amt: amt,
        payment_mode: ef.payment_mode.value || 'Cash',
        note: desc, description: desc, actor_name: act.name, actor_vteam_id: act.vid
      };
      getExpenses().unshift(rec);
      saveUserSafe();
      try { if (typeof window.renderAll === 'function') window.renderAll(); } catch (_) {}
      toast('✓ Expense saved (' + money(amt) + ')');
      renderExpRetView();
    };

    var rf = sec.querySelector('#v2RetForm');
    if (rf) rf.onsubmit = function (ev) {
      ev.preventDefault();
      var nm = String(rf.product_name.value || '').trim();
      var qty = num(rf.qty.value, 0);
      var refund = num(rf.refund_amt.value, 0);
      var unit = rf.unit.value || 'pcs';
      var reason = rf.reason.value || 'Other';
      var note = String(rf.note.value || '').trim();
      var doRestock = Boolean(rf.restock && rf.restock.checked);
      if (!nm || qty <= 0) { toast('Enter product name and valid qty', true); return; }
      var act = actorInfo();
      var matchedProd = null;
      if (u && Array.isArray(u.products)) {
        matchedProd = u.products.find(function (p) {
          return (erState.pickedProdId && String(p.id) === String(erState.pickedProdId)) || String(p.name || '').trim().toLowerCase() === nm.toLowerCase();
        });
      }
      var restocked = false;
      if (doRestock && matchedProd) {
        matchedProd.stock = Number((num(matchedProd.stock, 0) + qty).toFixed(3));
        restocked = true;
        addStockLog({ product_name: matchedProd.name, delta_qty: qty, unit: unit, price: num(matchedProd.sell, 0), type: 'Return Restock', actor_name: act.name, actor_vteam_id: act.vid, actor_role: act.role, created_at: new Date().toISOString() });
      }
      var arrR = getReturns();
      arrR.unshift({
        id: 'RET-' + Date.now(), date: todayStr(), product_id: matchedProd ? String(matchedProd.id) : '',
        product_name: nm, qty: qty, unit: unit, refund_amt: refund, reason: reason, note: note,
        restocked: restocked, cancelled: false, actor_name: act.name, actor_vteam_id: act.vid,
        created_at: new Date().toISOString()
      });
      erState.pickedProdId = '';
      saveReturns(arrR);
      saveUserSafe();
      try { if (typeof window.renderProStocks === 'function') window.renderProStocks(); } catch (_) {}
      toast(restocked ? ('✓ Return saved & +' + qty + ' added to stock!') : '✓ Return saved');
      renderExpRetView();
    };
  }
  window.v2RenderExpRet = renderExpRetView;

  // =========================================================================
  // 15. SOFTWARE UPDATE (NO PLAY STORE / NO UNINSTALL) + LOW STOCK CAR + GLOBAL SYNC
  // =========================================================================
  window.VSMART_APP_VERSION = '2026.12.30.3';
  window._v2RemoteUpdate = { checked: false, hasUpdate: false, version: window.VSMART_APP_VERSION, notes: '' };

  function cmpVer(a, b) {
    var pa = String(a || '').split('.').map(function (x) { return parseInt(x, 10) || 0; });
    var pb = String(b || '').split('.').map(function (x) { return parseInt(x, 10) || 0; });
    for (var i = 0; i < Math.max(pa.length, pb.length); i++) {
      if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
    }
    return 0;
  }
  function updateHeaderBadge() {
    var btn = document.getElementById('v2SoftUpdateBtn');
    var dot = document.getElementById('v2UpdDot');
    if (!btn) return;
    var has = Boolean(window._v2RemoteUpdate.hasUpdate);
    btn.classList.toggle('has-update', has);
    if (dot) dot.classList.toggle('hidden', !has);
  }
  async function applyInPlaceUpdate() {
    toast('Updating VSmart Store...');
    try {
      if (window.caches && typeof caches.keys === 'function') {
        var ks = await caches.keys();
        await Promise.all(ks.map(function (k) { return caches.delete(k); }));
      }
      if (navigator.serviceWorker && typeof navigator.serviceWorker.getRegistrations === 'function') {
        var regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(function (r) { return r.update().catch(function () {}); }));
      }
    } catch (_) {}
    var base = location.href.split('?')[0].split('#')[0];
    location.replace(base + '?v=' + Date.now());
  }
  window.v2CheckOrRunUpdate = async function (interactive) {
    if (window._v2RemoteUpdate.hasUpdate) {
      if (confirm('Update VSmart Store to v' + window._v2RemoteUpdate.version + ' now?\n(No uninstall needed — all your bills & stocks stay safe!)')) {
        await applyInPlaceUpdate();
      }
      return;
    }
    if (!navigator.onLine) { if (interactive) toast('Offline — connect internet to check updates', true); return; }
    try {
      var res = await fetch('https://vbktech.in/app/version.json?t=' + Date.now(), { cache: 'no-store' });
      if (res && res.ok) {
        var info = await res.json();
        window._v2RemoteUpdate.checked = true;
        window._v2RemoteUpdate.version = String(info.version || window.VSMART_APP_VERSION);
        window._v2RemoteUpdate.notes = String(info.notes || '');
        window._v2RemoteUpdate.hasUpdate = cmpVer(window._v2RemoteUpdate.version, window.VSMART_APP_VERSION) > 0;
        updateHeaderBadge();
        if (window._v2RemoteUpdate.hasUpdate) {
          toast('New update v' + window._v2RemoteUpdate.version + ' ready! Tap Update.');
        } else if (interactive) {
          toast('✓ You are on latest v' + window.VSMART_APP_VERSION);
        }
        var stEl = document.getElementById('v2PersUpdStatus');
        if (stEl) stEl.textContent = window._v2RemoteUpdate.hasUpdate ? ('New v' + window._v2RemoteUpdate.version + ' available! ' + window._v2RemoteUpdate.notes) : ('Up to date (v' + window.VSMART_APP_VERSION + ')');
      } else if (interactive) {
        toast('Up to date (v' + window.VSMART_APP_VERSION + ')');
      }
    } catch (_) {
      if (interactive) toast('Could not reach vbktech.in right now', true);
    }
  };

  function renderLowStockCarBar() {
    var host = document.getElementById('advSec_stocks');
    if (!host) return;
    var bar = document.getElementById('v2LowStockCarBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'v2LowStockCarBar';
      bar.title = 'Low Stock Alert — tap to filter low stock items';
      bar.onclick = function () {
        var srch = document.getElementById('advOwnerSearch');
        if (srch) srch.focus();
        toast('Showing low-stock alert items');
      };
      host.insertBefore(bar, host.firstChild);
    }
    var prods = (getUser() && Array.isArray(getUser().products)) ? getUser().products : [];
    var lows = prods.filter(function (p) { return num(p.stock, 0) <= num(p.minStock || 5, 5); });
    var isZero = prods.length === 0;
    var isOk = lows.length === 0 && !isZero;
    var summary = isZero
      ? 'There is no stock (0 items)'
      : (isOk ? 'All stocks healthy! (' + prods.length + ' items)' : (lows.length + ' Low Stock: ' + lows.slice(0, 6).map(function (p) { return p.name + ' (' + num(p.stock, 0) + ')'; }).join(' · ')));
    var carSvg = '<svg width="78" height="40" viewBox="0 0 92 44" fill="none" aria-hidden="true">' +
      '<defs>' +
        '<linearGradient id="v184CabG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fef3c7"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></linearGradient>' +
        '<linearGradient id="v184BoxG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde68a"/><stop offset="45%" stop-color="#ea580c"/><stop offset="100%" stop-color="#9a3412"/></linearGradient>' +
        '<linearGradient id="v184Beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="rgba(254,249,195,.75)"/><stop offset="100%" stop-color="rgba(254,249,195,0)"/></linearGradient>' +
      '</defs>' +
      '<ellipse cx="44" cy="39" rx="34" ry="3.2" fill="rgba(0,0,0,.55)"/>' +
      '<polygon points="75,21 92,13 92,35 75,28" fill="url(#v184Beam)"/>' +
      '<polygon points="10,9 50,9 55,6 15,6" fill="#fef08a" opacity=".85"/>' +
      '<rect x="10" y="9" width="42" height="21" rx="4" fill="url(#v184BoxG)" stroke="#fde68a" stroke-width="1.4"/>' +
      '<rect x="14" y="13" width="32" height="4" rx="2" fill="rgba(255,255,255,.28)"/>' +
      '<path d="M52 13 L66 13 L76 22 L76 30 L52 30 Z" fill="url(#v184CabG)" stroke="#fef08a" stroke-width="1.3"/>' +
      '<path d="M56 16 L64 16 L71 22 L56 22 Z" fill="#0f172a" stroke="#7dd3fc" stroke-width=".9"/>' +
      '<circle cx="75" cy="25" r="2.2" fill="#fef9c3"/>' +
      '<g class="v2-wheel-spin"><circle cx="24" cy="32" r="6.8" fill="#090d16" stroke="#e2e8f0" stroke-width="2.2"/><circle cx="24" cy="32" r="2.5" fill="#f59e0b"/><line x1="24" y1="26" x2="24" y2="38" stroke="#94a3b8" stroke-width="1.3"/><line x1="18" y1="32" x2="30" y2="32" stroke="#94a3b8" stroke-width="1.3"/></g>' +
      '<g class="v2-wheel-spin"><circle cx="64" cy="32" r="6.8" fill="#090d16" stroke="#e2e8f0" stroke-width="2.2"/><circle cx="64" cy="32" r="2.5" fill="#f59e0b"/><line x1="64" y1="26" x2="64" y2="38" stroke="#94a3b8" stroke-width="1.3"/><line x1="58" y1="32" x2="70" y2="32" stroke="#94a3b8" stroke-width="1.3"/></g>' +
    '</svg>';
    bar.innerHTML = '<div class="v2-car-track"><span class="v2-car-banner ' + (isOk ? 'ok' : '') + '">' + (isZero ? '📦 ' : (isOk ? '✅ ' : '⚠️ ')) + esc(summary) + '</span><span><span class="v2-puff"></span><span class="v2-puff"></span></span><span class="v2-car-rig">' + carSvg + '</span></div>';
  }
  window.v2RenderLowStockCar = renderLowStockCarBar;

  // ZERO-LAG Top Sales 1-Tap Quick Add (skips double renderAll/blocking confirm!)
  var _quickSaveTimer = null;
  window.v2QuickBoardAdd = function (pid, btnEl) {
    var u = getUser();
    if (!u || !Array.isArray(u.products)) return;
    var p = u.products.find(function (x) { return String(x.id) === String(pid); });
    if (!p) return;
    if (!Array.isArray(u.cart)) u.cart = [];
    var price = rateOfProduct(p, getActiveRate());
    var ex = u.cart.find(function (c) { return String(c.productId || c.id) === String(p.id) && !c.isOverridePrice && !c.customSubtotal; });
    if (ex) { ex.qty = Number((num(ex.qty, 1) + 1).toFixed(3)); ex.price = price; ex.sell = price; }
    else { u.cart.push({ productId: p.id, id: p.id, name: p.name, qty: 1, price: price, sell: price, buy: num(p.buy, 0), _baseProductName: p.name }); }
    try { if (typeof window.playQuickAddBeep === 'function') window.playQuickAddBeep(); } catch (_) {}
    try { if (typeof window.renderCart === 'function') window.renderCart(); } catch (_) {}
    try { if (typeof window.updateAllTopCartCounters === 'function') window.updateAllTopCartCounters(true); } catch (_) {}
    try { injectCartGoToBillBar(); } catch (_) {}
    if (btnEl) {
      btnEl.classList.remove('v2-top-pop');
      btnEl.classList.add('v2-top-pop');
      var rc = btnEl.getBoundingClientRect();
      var fp = document.createElement('span'); fp.className = 'v2-fly-plus'; fp.textContent = '+1 ' + p.name;
      fp.style.left = (rc.left + rc.width / 2) + 'px'; fp.style.top = (rc.top + 4) + 'px';
      document.body.appendChild(fp); setTimeout(function () { fp.remove(); }, 680);
    }
    toast('✓ ' + p.name + ' added!');
    clearTimeout(_quickSaveTimer);
    _quickSaveTimer = setTimeout(function () { saveUserSafe(); }, 180);
  };

  // Automatic Background Sync (replaces manual blue Sync button!)
  function runAutoBackgroundSync() {
    if (!navigator.onLine) return;
    try { if (typeof window.syncOfflineBillsToHistory === 'function') window.syncOfflineBillsToHistory(true); } catch (_) {}
    try {
      if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.scheduleUserSync === 'function') {
        window.vbkSupabaseSync.scheduleUserSync();
      }
    } catch (_) {}
  }
  window.addEventListener('online', runAutoBackgroundSync);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) runAutoBackgroundSync(); });
  setInterval(function () { if (!document.hidden) runAutoBackgroundSync(); }, 60000); /* hangfix: was 25s unguarded */

  // Global saveUser wrapper -> ALWAYS persist to localStorage.vbk_users_db_v9 + _v2Meta + Supabase!
  function hookGlobalSaveSync() {
    if (typeof window.saveUser === 'function' && !window.saveUser._v2GlobalSync) {
      var origSave = window.saveUser;
      window.saveUser = function () {
        var r;
        try { r = origSave.apply(this, arguments); } catch (_) {}
        try {
          var u = getUser();
          if (u && u.uniqueId) {
            syncMetaToUser(u);
            var udb = {};
            try { udb = JSON.parse(localStorage.getItem('vbk_users_db_v9') || '{}') || {}; } catch (_) {}
            var key = u.uniqueId;
            if (!udb[key] && u.supabaseUserId && udb[u.supabaseUserId]) key = u.supabaseUserId;
            udb[key] = u;
            if (u.uniqueId !== key) udb[u.uniqueId] = u;
            localStorage.setItem('vbk_users_db_v9', JSON.stringify(udb, function (k, v) { return (k === 'products') ? [] : ((k === 'password' || k === 'pass') ? undefined : v); }));
          }
        } catch (_) {}
        return r;
      };
      window.saveUser._v2GlobalSync = true;
    }
  }

  var _vtVerifyTimer = null, _vtBootVerifyDone = false;
  function boot() {
    purgeStoredTeamPasswords();
    ensureTopSections();
    restoreMetaFromUser(getUser());
    hookGlobalSaveSync();
    hookNav();
    hookStockLogging();
    injectCartGoToBillBar();
    decorMultiBranchTile();
    ensureScanBatchBar();
    renderStocksToolbar();
    renderLowStockCarBar();
    setNavActive('btnSimpleMode');
    window.v2ConsolidateDuplicateProducts();
    checkMultiBranchAccess();
    if (!window._v183VtEvtBound) {
      window._v183VtEvtBound = true;
      window.addEventListener('vbk:vteam-access-changed', function () {
        checkMultiBranchAccess();
        var s = document.getElementById('v2VTeamSec');
        if (s && !s.classList.contains('hidden')) renderVTeamTopView();
      });
    }
    setTimeout(function () { window.v2CheckOrRunUpdate && window.v2CheckOrRunUpdate(false); }, 2500);
    // Reset login button automatically whenever authScreen becomes visible!
    var authEl = document.getElementById('authScreen');
    if (authEl && !authEl._v2Obs && typeof MutationObserver !== 'undefined') {
      authEl._v2Obs = new MutationObserver(function () {
        if (!authEl.classList.contains('hidden')) window.v2ResetLoginBtn();
      });
      authEl._v2Obs.observe(authEl, { attributes: true, attributeFilter: ['class'] });
    }
    // Single-tap instant response on Top Sales Today chips (works for Owner AND Sub-IDs!)
    if (!document._v2TopClickBound) {
      document._v2TopClickBound = true;
      document.addEventListener('click', function (ev) {
        var navBtn = ev.target && ev.target.closest ? ev.target.closest('#btnSimpleMode, #btnAdvanceMode, #btnCustomerBookMode, #btnVTeamMode') : null;
        if (navBtn && !_v2RoleState.active) {
          setNavActive(navBtn.id);
          if (navBtn.id === 'btnSimpleMode' || navBtn.id === 'btnAdvanceMode') {
            document.getElementById('v2CustomerBookSec')?.classList.add('hidden');
            document.getElementById('v2VTeamSec')?.classList.add('hidden');
          }
        }
        var tsBtn = ev.target && ev.target.closest ? ev.target.closest('#billingTopSalesTodayBar button') : null;
        if (tsBtn && !tsBtn.classList.contains('v2-board-tile') && !/pin/i.test(tsBtn.textContent || '')) {
          tsBtn.classList.add('v2-top-pop');
          setTimeout(function () { tsBtn.classList.remove('v2-top-pop'); }, 400);
          toast('✓ Added to Cart!');
        }
        var b = ev.target && ev.target.closest ? ev.target.closest('#advModeTab_history, #advModeTab_stocks, #advModeTab_scan') : null;
        if (!b) return;
        if (b.id === 'advModeTab_history') setTimeout(renderHistoryPanel, 40);
        if (b.id === 'advModeTab_stocks') setTimeout(function () { window.v2ConsolidateDuplicateProducts(); renderStocksToolbar(); renderLowStockCarBar(); }, 40);
        if (b.id === 'advModeTab_scan') setTimeout(ensureScanBatchBar, 40);
      }, true);
    }
    var savedSess = getTeamSession();
    if (savedSess && savedSess.role && savedSess.vteam_id && !_v2RoleState.active && !_vtBootVerifyDone) {
      _vtBootVerifyDone = true;
      if (savedSess.owner_preview || savedSess.is_cashier_mode) {
        // Owner preview/cashier mode only reopens for a signed-in owner.
        var ownerIn = Boolean(localStorage.getItem('vbk_logged_in_user') || (getUser() && getUser().uniqueId));
        if (ownerIn) openRoleWorkspace(savedSess);
        else localStorage.removeItem(K_VTEAM_SESS);
      } else {
        // Staff session must be re-verified with the server before reopening;
        // a forged/revoked local session never opens the workspace.
        verifyTeamSession(savedSess).then(function (v) {
          if (_v2RoleState.active) return;
          if (v.ok) {
            var fresh = v.member ? stripMemberPw(Object.assign({}, savedSess, v.member, {
              session_token: savedSess.session_token || savedSess.token, token: savedSess.token || savedSess.session_token
            })) : savedSess;
            openRoleWorkspace(fresh);
          } else if (v.revoked) {
            localStorage.removeItem(K_VTEAM_SESS);
            toast('VTeam session ended. Please login again.', true);
          } else {
            toast('Could not verify VTeam session — check internet and login again.', true);
          }
        });
      }
    }
    if (!_vtVerifyTimer) {
      // While a staff workspace is open, periodically confirm it is not revoked.
      _vtVerifyTimer = setInterval(function () {
        if (document.hidden || !_v2RoleState.active || !_v2RoleState.member) return;
        var mem = _v2RoleState.member;
        if (mem.owner_preview || mem.is_cashier_mode) return;
        verifyTeamSession(mem).then(function (v) {
          if (v.revoked && _v2RoleState.active) {
            alert('Your VTeam access has been removed by the Owner. Workspace closed.');
            exitRoleWorkspace(false);
          }
        });
      }, 60000);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('load', function () { setTimeout(boot, 400); });
  window.v2RenderHistory = renderHistoryPanel;
  window.v2RenderStocksToolbar = renderStocksToolbar;
  window.v2RenderCustomerBook = renderCustomerBookTopView;
  window.v2RenderVTeam = renderVTeamTopView;
  // Re-check owner store context after login so Owner sees real data cleanly
  window.addEventListener('storage', function (ev) {
    if (ev.key && _v2RoleState.active && _v2RoleState.member && ev.key.indexOf(K_VTEAM_MEM + ':') === 0) {
      var updated = syncMemberLatestRecord(_v2RoleState.member);
      if (updated) {
        _v2RoleState.member = updated;
        document.body.classList.toggle('v2-role-can-pay', updated.role === 'cashier_manager' && Boolean(updated.can_view_payments));
        renderRoleHeaderAndNav(updated);
      }
    }
  });
})();
