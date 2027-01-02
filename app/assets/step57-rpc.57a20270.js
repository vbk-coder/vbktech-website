/* Step57 client RPC wiring (loads after step56):
   - B2B buy-confirm: atomic server decrement_b2b_post_stock instead of
     buyer-side full upsert (RLS blocks / ownership hijack risk).
   - Wallet redeem: server redeem_coins_to_wallet; rewardPoints is
     flushed to app_data first so the RPC sees the real coin balance.
   Server SQL: step56-server.sql (user ran it successfully). */
(function () {
  'use strict';
  if (window.__step57Rpc) return; window.__step57Rpc = true;
  var num = function (v, d) { var n = Number(v); return isFinite(n) ? n : (d || 0); };
  var U = function () { try { return window.currentUser || null; } catch (e) { return null; } };
  var PENDING_KEY = 'vbk_pending_b2b_decrements_v57';

  function getClient() {
    var sync = window.vbkSupabaseSync;
    if (!sync || typeof sync.getClient !== 'function') return Promise.resolve(null);
    return sync.getClient().catch(function () { return null; });
  }
  function store() { try { return window.b2bStore || b2bStore; } catch (e) { return null; } }
  function unitWord(p) {
    var m = /^\s*[\d.]+\s*(.+?)\s*$/.exec(String((p && p.unit) || ''));
    return (m && m[1]) ? m[1] : 'qty';
  }
  function applyRemaining(p, left) {
    if (!p || !isFinite(left)) return;
    left = Math.max(0, Math.round(left * 100) / 100);
    p._remainingQty = left;
    p.stockQty = left;
    p.unit = left + ' ' + unitWord(p);
    try { if (typeof window.saveB2B === 'function') window.saveB2B(); } catch (e) {}
    try { if (typeof window.vbkB2bPruneZero === 'function') window.vbkB2bPruneZero(); } catch (e) {}
    try { if (typeof window.renderB2BMarketplace === 'function') window.renderB2BMarketplace(); } catch (e) {}
    try { if (typeof window.renderB2bLiveTrainTicker === 'function') window.renderB2bLiveTrainTicker(); } catch (e) {}
  }
  function findPost(id) {
    var s = store(); if (!s) return null;
    var all = (s.vbkWholesalePosts || []).concat(s.dealerWholesalePosts || []);
    for (var i = 0; i < all.length; i++) if (all[i] && String(all[i].id) === String(id)) return all[i];
    return null;
  }

  /* ---- pending decrement queue (offline / network fail) ---- */
  function loadPending() {
    try { var a = JSON.parse(localStorage.getItem(PENDING_KEY) || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function savePending(a) {
    try { localStorage.setItem(PENDING_KEY, JSON.stringify(a.slice(-50))); } catch (e) {}
  }
  function queuePending(id, qty) {
    var a = loadPending();
    a.push({ id: String(id), qty: qty, ts: Date.now() });
    savePending(a);
  }
  var flushing = false;
  function flushPending() {
    if (flushing || !navigator.onLine) return;
    var a = loadPending(); if (!a.length) return;
    flushing = true;
    getClient().then(function (client) {
      if (!client) { flushing = false; return; }
      var chain = Promise.resolve();
      a.forEach(function (item) {
        chain = chain.then(function () {
          return client.rpc('decrement_b2b_post_stock', {
            p_client_post_id: item.id, p_qty: item.qty
          }).then(function (r) {
            if (r && !r.error && r.data && r.data.ok) {
              var p = findPost(item.id);
              if (p && r.data.remaining != null) applyRemaining(p, num(r.data.remaining, NaN));
              savePending(loadPending().filter(function (x) { return x.ts !== item.ts; }));
            } else if (r && !r.error && r.data && r.data.ok === false) {
              /* definitive server answer (insufficient / not found): drop */
              savePending(loadPending().filter(function (x) { return x.ts !== item.ts; }));
            }
            /* network/RPC error: keep queued for next flush */
          }).catch(function () {});
        });
      });
      return chain.then(function () { flushing = false; });
    }).catch(function () { flushing = false; });
  }

  /* ---- atomic decrement with local revert on definitive failure ---- */
  function rpcDecrement(post, qty, beforeRemaining) {
    if (!post || !post.id || !(qty > 0)) return Promise.resolve({ ok: false, skipped: true });
    if (!navigator.onLine) { queuePending(post.id, qty); return Promise.resolve({ ok: false, queued: true }); }
    return getClient().then(function (client) {
      if (!client) { queuePending(post.id, qty); return { ok: false, queued: true }; }
      return client.rpc('decrement_b2b_post_stock', {
        p_client_post_id: String(post.id), p_qty: qty
      }).then(function (r) {
        if (r && !r.error && r.data && r.data.ok) {
          if (r.data.remaining != null) applyRemaining(post, num(r.data.remaining, NaN));
          return { ok: true, remaining: r.data.remaining };
        }
        if (r && !r.error && r.data && r.data.ok === false) {
          /* server stock disagrees: restore local remaining, tell buyer */
          if (beforeRemaining != null && isFinite(beforeRemaining)) {
            applyRemaining(post, r.data.remaining != null ? num(r.data.remaining, beforeRemaining) : beforeRemaining);
          }
          alert('Stock update failed: ' + (r.data.reason === 'insufficient_stock'
            ? 'only ' + num(r.data.remaining, 0) + ' left in stock'
            : 'post not found on server') + '. Please check with seller.');
          return { ok: false, reason: r.data.reason };
        }
        queuePending(post.id, qty);
        return { ok: false, queued: true, error: r && r.error };
      });
    }).catch(function () { queuePending(post.id, qty); return { ok: false, queued: true }; });
  }
  window.vbkB2bRpcDecrement = rpcDecrement;

  /* Buy-confirm: step54 locally decrements + full-upserts the post as the
     buyer. Suppress that upsert for the bought post during the confirm
     call, then decrement atomically on the server. */
  (function () {
    var orig = window.confirmB2BPayment;
    if (typeof orig !== 'function' || orig.__s57) return;
    var w = function () {
      var p = null, src = '', qty = 0, beforeOrders = 0, beforeRemaining = null;
      try { p = activeTxProduct; src = activeTxSource; qty = Number(activeTxQty || 0); } catch (e) {}
      try {
        var s = store(); beforeOrders = s && s.b2bOrders ? s.b2bOrders.length : 0;
        if (p && typeof window.vbkB2bRemainingQty === 'function') {
          beforeRemaining = window.vbkB2bRemainingQty(p, src);
        }
      } catch (e) {}
      var sync = window.vbkSupabaseSync;
      var origUpsert = sync && sync.upsertB2BPost;
      var suppressed = false;
      if (p && p.id && beforeRemaining != null && sync && typeof origUpsert === 'function') {
        sync.upsertB2BPost = function (post, source) {
          if (post && String(post.id) === String(p.id)) {
            suppressed = true;
            return Promise.resolve({ ok: true, skipped: 'rpc-decrement' });
          }
          return origUpsert.apply(this, arguments);
        };
      }
      var r;
      try {
        r = orig.apply(this, arguments);
      } finally {
        if (sync && origUpsert) sync.upsertB2BPost = origUpsert;
      }
      try {
        var s2 = store();
        var afterOrders = s2 && s2.b2bOrders ? s2.b2bOrders.length : 0;
        if (p && qty > 0 && beforeRemaining != null && afterOrders > beforeOrders) {
          rpcDecrement(p, qty, beforeRemaining);
        }
      } catch (e) {}
      return r;
    };
    w.__s57 = true; window.confirmB2BPayment = w;
  })();

  /* External decrement callers: same RPC path, no buyer upsert. */
  (function () {
    var orig = window.vbkB2bDecrement;
    if (typeof orig !== 'function' || orig.__s57) return;
    var w = function (p, src, bought) {
      var before = null;
      try {
        if (p && typeof window.vbkB2bRemainingQty === 'function') before = window.vbkB2bRemainingQty(p, src);
      } catch (e) {}
      var sync = window.vbkSupabaseSync;
      var origUpsert = sync && sync.upsertB2BPost;
      if (p && p.id && before != null && sync && typeof origUpsert === 'function') {
        sync.upsertB2BPost = function (post, source) {
          if (post && String(post.id) === String(p.id)) return Promise.resolve({ ok: true, skipped: 'rpc-decrement' });
          return origUpsert.apply(this, arguments);
        };
      }
      var r;
      try { r = orig.apply(this, arguments); }
      finally { if (sync && origUpsert) sync.upsertB2BPost = origUpsert; }
      if (p && bought > 0 && before != null) rpcDecrement(p, Number(bought), before);
      return r;
    };
    w.__s57 = true; window.vbkB2bDecrement = w;
  })();

  /* ---- Wallet redeem via server RPC ---- */
  var TIERS = { 100: 10, 500: 50, 1000: 100, 5000: 500, 10000: 1000 };
  var redeemBusy = false;
  window.redeemCoinsToWallet = function (coinsNeeded) {
    var u = U(); if (!u || redeemBusy) return Promise.resolve({ ok: false });
    var coins = Math.floor(num(coinsNeeded, 0));
    if (!TIERS[coins]) { alert('Invalid redeem option'); return Promise.resolve({ ok: false }); }
    if (Math.floor(num(u.rewardPoints, 0)) < coins) { alert('Not enough coins'); return Promise.resolve({ ok: false }); }
    if (!navigator.onLine) { alert('Internet needed to redeem coins'); return Promise.resolve({ ok: false }); }
    redeemBusy = true;
    /* Flush rewardPoints into app_data first: the RPC reads coins from
       app_data.rewardPoints, which may lag the local balance. */
    try { if (typeof window.saveUser === 'function') window.saveUser(); } catch (e) {}
    var sync = window.vbkSupabaseSync;
    var flushed = (sync && typeof sync.flushUserSync === 'function')
      ? Promise.resolve(sync.flushUserSync()).catch(function () { return null; })
      : Promise.resolve(null);
    return flushed.then(getClient).then(function (client) {
      if (!client) throw new Error('no_client');
      return client.rpc('redeem_coins_to_wallet', { p_coins: coins });
    }).then(function (r) {
      redeemBusy = false;
      if (r && !r.error && r.data && r.data.ok) {
        u.rewardPoints = Math.max(0, Math.floor(num(r.data.coins_left, num(u.rewardPoints, 0) - coins)));
        u.walletBalance = num(r.data.wallet_balance, num(u.walletBalance, 0) + TIERS[coins]);
        try { if (typeof window.saveUser === 'function') window.saveUser(); } catch (e) {}
        try { if (typeof window.openLeftHubTool === 'function') window.openLeftHubTool('rewards'); } catch (e) {}
        return { ok: true, coins_left: u.rewardPoints, wallet_balance: u.walletBalance };
      }
      var reason = r && r.data && r.data.reason;
      if (reason === 'not_enough_coins') {
        if (r.data.coins != null) u.rewardPoints = Math.max(0, Math.floor(num(r.data.coins, 0)));
        alert('Not enough coins');
      } else if (r && r.error) {
        alert('Redeem failed — please try again');
      } else {
        alert('Redeem failed: ' + (reason || 'unknown'));
      }
      try { if (typeof window.openLeftHubTool === 'function') window.openLeftHubTool('rewards'); } catch (e) {}
      return { ok: false, reason: reason || (r && r.error && r.error.message) };
    }).catch(function () {
      redeemBusy = false;
      alert('Redeem failed — please try again');
      return { ok: false };
    });
  };

  try { window.addEventListener('online', flushPending); } catch (e) {}
  setTimeout(flushPending, 3000);
  setInterval(flushPending, 60000);
})();
