/* Dead Stock Finder (Stocks page) + Price History (Analysis tab).
   Dead = stock>0, entry date older than selected period, no sale in period.
   Entry date: p.entryDate/createdAt/created_at/addedAt, else first-seen
   stored locally per user. Price history: last 5 rates per name+unit,
   kept on currentUser.priceHistory (syncs via app_data) + localStorage
   mirror. Only changed/seeded-on-view products are stored, so app_data
   stays small even with 1591 products. */
(function () {
  'use strict';
  if (window.__vbkDeadPrice) return;
  window.__vbkDeadPrice = true;
  var DAY = 86400000, CAP = 5;

  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function user() { return window.currentUser || null; }
  function uid() { var u = user(); return u ? String(u.uniqueId || u.id || 'guest') : 'guest'; }
  function nameKey(p) {
    return String((p && p.name) || '').trim().toLowerCase().replace(/\s+/g, ' ') +
      '|' + String((p && p.unit) || 'pcs').trim().toLowerCase();
  }
  function fmtDate(ts) {
    if (!ts) return '—';
    try { return new Date(ts).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }); }
    catch (_) { return '—'; }
  }
  function inr(v) { return '₹' + Math.round(num(v)).toLocaleString('en-IN'); }
  function isCashier() {
    return document.body && (document.body.classList.contains('v2-role-cashier') ||
      document.body.classList.contains('vbk-cashier-mode'));
  }

  /* ---------- local stores ---------- */
  function lsGet(k, dflt) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? dflt : v; } catch (_) { return dflt; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }

  function histStore() {
    var u = user(); if (!u) return {};
    if (!u.priceHistory || typeof u.priceHistory !== 'object') u.priceHistory = {};
    return u.priceHistory;
  }
  function persistHist() {
    var u = user(); if (!u) return;
    lsSet('vbk_price_hist_' + uid(), u.priceHistory || {});
  }
  function mergeLocalHist() {
    var u = user(); if (!u || u.__vbkHistMerged) return;
    u.__vbkHistMerged = true;
    var local = lsGet('vbk_price_hist_' + uid(), {});
    var store = histStore(), changed = false;
    Object.keys(local || {}).forEach(function (k) {
      var lr = (local[k] && local[k].rates) || [];
      if (!store[k]) { store[k] = local[k]; changed = true; return; }
      var seen = {};
      (store[k].rates || []).forEach(function (r) { seen[r.ts + '|' + r.sell + '|' + r.buy] = 1; });
      lr.forEach(function (r) {
        if (!seen[r.ts + '|' + r.sell + '|' + r.buy]) { store[k].rates.push(r); changed = true; }
      });
      store[k].rates.sort(function (a, b) { return a.ts - b.ts; });
      store[k].rates = store[k].rates.slice(-CAP);
    });
    if (changed) persistHist();
  }

  /* ---------- price history core ---------- */
  function pushRate(key, name, unit, sell, buy, ts, src) {
    var store = histStore();
    if (!store[key]) store[key] = { name: name, unit: unit, rates: [] };
    store[key].name = name; store[key].unit = unit;
    var rates = store[key].rates;
    var last = rates[rates.length - 1];
    if (last && num(last.sell) === num(sell) && num(last.buy) === num(buy)) return false;
    rates.push({ sell: num(sell), buy: num(buy), ts: ts || Date.now(), src: src || 'edit' });
    if (rates.length > CAP) store[key].rates = rates.slice(-CAP);
    persistHist();
    return true;
  }
  // Called by import (app-22) with pre-overwrite rates, and by rate diff scan.
  window.vbkRecordPriceChange = function (p, oldSell, oldBuy, src) {
    try {
      if (!p || !p.name || !user()) return;
      mergeLocalHist();
      var sell = num(p.sell), buy = num(p.buy);
      if (num(oldSell) === sell && num(oldBuy) === buy) { rememberRate(p); return; }
      var key = nameKey(p);
      var store = histStore();
      if (!store[key] || !store[key].rates.length) {
        // Seed with the previous rate so "Pona time -> Ippo" works first time.
        pushRate(key, p.name, p.unit || 'pcs', num(oldSell), num(oldBuy), Date.now() - 1000, 'seed');
      }
      pushRate(key, p.name, p.unit || 'pcs', sell, buy, Date.now(), src || 'edit');
      rememberRate(p);
    } catch (_) {}
  };
  function seedHistory(p) {
    var key = nameKey(p), store = histStore();
    if (!store[key] || !store[key].rates.length) {
      pushRate(key, p.name, p.unit || 'pcs', num(p.sell), num(p.buy), Date.now(), 'seed');
    }
    return store[key];
  }

  /* Last-known rate map (local only) so any edit path is captured by diff. */
  var knownCache = null, knownUid = '';
  function known() {
    var id = uid();
    if (knownCache && knownUid === id) return knownCache;
    knownUid = id;
    knownCache = lsGet('vbk_rate_known_' + id, null);
    return knownCache;
  }
  function rememberRate(p) {
    var k = known(); if (!k) return;
    k[nameKey(p)] = [num(p.sell), num(p.buy)];
    lsSet('vbk_rate_known_' + uid(), k);
  }
  window.vbkRememberRate = function (p) { try { if (p && p.name && user()) rememberRate(p); } catch (_) {} };
  var scanning = false;
  function scanRateChanges() {
    var u = user();
    if (!u || !Array.isArray(u.products) || !u.products.length || scanning) return;
    scanning = true;
    try {
      mergeLocalHist();
      var k = known();
      if (!k) { // first sight: seed last-known from current rates, no history entries
        k = {}; knownCache = k; knownUid = uid();
        u.products.forEach(function (p) { if (p && p.name) k[nameKey(p)] = [num(p.sell), num(p.buy)]; });
        lsSet('vbk_rate_known_' + uid(), k);
        return;
      }
      var dirty = false;
      u.products.forEach(function (p) {
        if (!p || !p.name) return;
        var key = nameKey(p), prev = k[key];
        var sell = num(p.sell), buy = num(p.buy);
        if (!prev) { k[key] = [sell, buy]; dirty = true; return; }
        if (num(prev[0]) !== sell || num(prev[1]) !== buy) {
          window.vbkRecordPriceChange(p, prev[0], prev[1], 'edit');
          dirty = true;
        }
      });
      if (dirty) lsSet('vbk_rate_known_' + uid(), k);
    } catch (_) {} finally { scanning = false; }
  }
  // Capture edits from every path: saveUser is called after rate edits.
  function hookSaveUser() {
    if (typeof window.saveUser !== 'function' || window.saveUser.__vbkHistHook) return false;
    var orig = window.saveUser;
    var wrapped = function () { var r = orig.apply(this, arguments); scanRateChanges(); return r; };
    wrapped.__vbkHistHook = true;
    window.saveUser = wrapped;
    return true;
  }

  /* ---------- entry date / first seen ---------- */
  var seenCache = null, seenUid = '';
  function firstSeenMap() {
    var id = uid();
    if (seenCache && seenUid === id) return seenCache;
    seenUid = id;
    seenCache = lsGet('vbk_first_seen_' + id, {}) || {};
    return seenCache;
  }
  function entryTs(p, now) {
    var raw = p.entryDate || p.createdAt || p.created_at || p.addedAt || p.entry_date;
    var t = typeof raw === 'number' ? raw : (raw ? Date.parse(raw) : 0);
    if (t && isFinite(t) && t > 0) return t;
    var map = firstSeenMap(), key = String(p.id != null ? p.id : nameKey(p));
    if (!map[key]) {
      map[key] = now;
      lsSet('vbk_first_seen_' + uid(), map);
      // Stamp in memory so the next natural sync carries it in extra{}.
      try { p.entryDate = new Date(now).toISOString(); } catch (_) {}
    }
    return map[key];
  }

  /* ---------- dead stock ---------- */
  function saleTs(s) {
    if (typeof window.vbkGetSaleTs === 'function') { try { return window.vbkGetSaleTs(s) || 0; } catch (_) {} }
    var n = Number(s && s.ts || 0);
    if (isFinite(n) && n > 1000000000000) return n;
    if (s && s.date) { var d = Date.parse(s.date); if (isFinite(d)) return d; }
    return 0;
  }
  function computeDead(days, now) {
    var u = user(); if (!u) return [];
    now = now || Date.now();
    var cutoff = now - days * DAY;
    var lastSold = {};
    (Array.isArray(u.sales) ? u.sales : []).forEach(function (s) {
      var ts = saleTs(s); if (!ts) return;
      (s.items || []).forEach(function (it) {
        if (!it) return;
        if (it.productId != null) {
          var k1 = 'id:' + String(it.productId);
          if (!lastSold[k1] || ts > lastSold[k1]) lastSold[k1] = ts;
        }
        if (it.name) {
          var k2 = 'nm:' + String(it.name).trim().toLowerCase().replace(/\s+/g, ' ');
          if (!lastSold[k2] || ts > lastSold[k2]) lastSold[k2] = ts;
        }
      });
    });
    var out = [];
    (Array.isArray(u.products) ? u.products : []).forEach(function (p) {
      if (!p || !p.name) return;
      var qty = num(p.stock);
      if (qty <= 0) return;
      var entry = entryTs(p, now);
      if (!(entry < cutoff)) return; // entry aana date la irundhu kanakku
      var ls = Math.max(lastSold['id:' + String(p.id)] || 0,
        lastSold['nm:' + String(p.name).trim().toLowerCase().replace(/\s+/g, ' ')] || 0);
      if (ls && ls > cutoff) return; // period kulla sell aayirukku
      out.push({ p: p, qty: qty, entry: entry, lastSold: ls || 0, locked: qty * num(p.buy) });
    });
    out.sort(function (a, b) { return b.locked - a.locked; });
    return out;
  }
  window.vbkComputeDeadStock = computeDead;

  var deadDays = 30, deadShow = 100;
  window.vbkSetDeadDays = function (d) { deadDays = d; deadShow = 100; if (window.renderProStocks) window.renderProStocks(); };
  window.vbkDeadShowMore = function () { deadShow += 100; if (window.renderProStocks) window.renderProStocks(); };

  window.vbkRenderDeadStock = function (listEl, all) {
    var q = String((document.getElementById('advOwnerSearch') || {}).value || '').toLowerCase().trim();
    var rows = computeDead(deadDays);
    if (q) rows = rows.filter(function (r) { return String(r.p.name).toLowerCase().indexOf(q) >= 0; });
    var totalLocked = rows.reduce(function (a, r) { return a + r.locked; }, 0);
    var cash = isCashier();
    var chips = [[7, '7 Days'], [14, '14 Days'], [30, '30 Days'], [90, '3 Months']].map(function (c) {
      var on = deadDays === c[0];
      return '<button type="button" onclick="vbkSetDeadDays(' + c[0] + ')" style="padding:7px 12px;border-radius:999px;font-size:11px;font-weight:900;border:1px solid ' +
        (on ? '#0f172a' : '#cbd5e1') + ';background:' + (on ? '#0f172a' : '#fff') + ';color:' + (on ? '#fde68a' : '#334155') + '">' + c[1] + '</button>';
    }).join('');
    var head = '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:12px;margin-bottom:8px">' +
      '<div style="font-weight:900;font-size:13px;color:#0f172a">🕸 Dead Stock Finder</div>' +
      '<div style="font-size:11px;color:#64748b;margin:2px 0 8px">Entry aana date la irundhu kanakku. Indha period la sell aagama, stock la kedakkura items.</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' + chips + '</div>' +
      '<div style="font-size:11.5px;font-weight:800;color:#be123c;margin-top:8px">' + rows.length + ' dead items' +
      (cash ? '' : ' · Locked cash: ' + inr(totalLocked)) + '</div></div>';
    if (!rows.length) {
      listEl.innerHTML = head + '<div style="background:#fff;padding:24px;border-radius:16px;border:1px solid #e2e8f0;text-align:center;font-size:12px;color:#64748b;font-weight:700">🎉 Indha period la dead stock illa!</div>';
      return;
    }
    var shown = rows.slice(0, deadShow);
    var body = shown.map(function (r) {
      var sid = String(r.p.id).replace(/'/g, '');
      return '<button type="button" onclick="if(typeof openEditStockModal===\'function\')openEditStockModal(\'' + sid + '\')" ' +
        'style="display:block;width:100%;text-align:left;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:10px 12px;margin-bottom:6px;cursor:pointer">' +
        '<span style="display:flex;justify-content:space-between;gap:8px;align-items:baseline">' +
        '<b style="font-size:12.5px;color:#0f172a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(r.p.name) + '</b>' +
        (cash ? '' : '<b style="font-size:12.5px;color:#be123c;white-space:nowrap">' + inr(r.locked) + ' locked</b>') + '</span>' +
        '<span style="display:block;font-size:11px;color:#64748b;margin-top:2px">Stock: <b style="color:#0f172a">' + esc(r.qty) + ' ' + esc(r.p.unit || 'pcs') + '</b>' +
        ' · Entry: ' + fmtDate(r.entry) +
        ' · Last sold: ' + (r.lastSold ? fmtDate(r.lastSold) : '<b style="color:#be123c">sell aagala</b>') +
        (cash ? '' : ' · Buy ' + inr(r.p.buy)) + '</span></button>';
    }).join('');
    var more = rows.length > deadShow
      ? '<button type="button" onclick="vbkDeadShowMore()" style="width:100%;padding:11px;border-radius:14px;background:#0f172a;color:#fde68a;font-weight:900;font-size:12px;border:0">Show More (' + (rows.length - deadShow) + ' meedhi)</button>'
      : '';
    listEl.innerHTML = head + body + more;
  };

  /* ---------- price history UI (Analysis tab) ---------- */
  function rateLine(rates) {
    if (!rates || !rates.length) return '<div style="font-size:11.5px;color:#64748b">Rate history innum illa.</div>';
    var html = '';
    if (rates.length >= 2) {
      var prev = rates[rates.length - 2], cur = rates[rates.length - 1];
      var diff = num(cur.sell) - num(prev.sell);
      var pct = num(prev.sell) > 0 ? Math.round((diff / num(prev.sell)) * 100) : 0;
      var arrow = diff > 0 ? '▲' : (diff < 0 ? '▼' : '—');
      var col = diff > 0 ? '#be123c' : (diff < 0 ? '#047857' : '#64748b');
      html += '<div style="font-size:12.5px;font-weight:900;color:#0f172a">Pona time ' + inr(prev.sell) +
        ' → Ippo ' + inr(cur.sell) + ' <span style="color:' + col + '">' + arrow + ' ' +
        (diff > 0 ? '+' : '') + pct + '%</span></div>';
    } else {
      html += '<div style="font-size:12.5px;font-weight:900;color:#0f172a">Ippo rate ' + inr(rates[0].sell) +
        ' <span style="color:#64748b;font-weight:700">(rate maarina inga varum)</span></div>';
    }
    html += '<div style="margin-top:6px;display:grid;gap:4px">' + rates.slice().reverse().map(function (r, i) {
      return '<div style="display:flex;justify-content:space-between;font-size:11.5px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:6px 9px">' +
        '<span><b>' + inr(r.sell) + '</b>' + (isCashier() ? '' : ' <span style="color:#64748b">buy ' + inr(r.buy) + '</span>') +
        (i === 0 ? ' <span style="color:#047857;font-weight:900">ippo</span>' : '') + '</span>' +
        '<span style="color:#64748b">' + fmtDate(r.ts) + '</span></div>';
    }).join('') + '</div>';
    return html;
  }
  var phSelectedKey = '';
  window.vbkPriceHistPick = function (key) {
    phSelectedKey = key;
    var u = user(); if (!u) return;
    var p = (u.products || []).filter(function (x) { return x && nameKey(x) === key; })[0];
    var box = document.getElementById('vbkPriceHistResult');
    if (!box) return;
    if (p) seedHistory(p);
    var entry = histStore()[key];
    box.innerHTML = '<div style="font-weight:900;font-size:13px;color:#0f172a;margin-bottom:4px">📈 ' +
      esc(entry ? entry.name : key) + '</div>' + rateLine(entry ? entry.rates : []);
    var list = document.getElementById('vbkPriceHistList');
    if (list) list.innerHTML = '';
  };
  window.vbkPriceHistSearch = function (q) {
    var u = user(), list = document.getElementById('vbkPriceHistList');
    if (!u || !list) return;
    q = String(q || '').toLowerCase().trim();
    if (!q) { list.innerHTML = ''; renderRecentChanges(); return; }
    var matches = (u.products || []).filter(function (p) {
      return p && p.name && String(p.name).toLowerCase().indexOf(q) >= 0;
    });
    matches.sort(function (a, b) {
      var as = String(a.name).toLowerCase().indexOf(q) === 0 ? 0 : 1;
      var bs = String(b.name).toLowerCase().indexOf(q) === 0 ? 0 : 1;
      return as - bs;
    });
    list.innerHTML = matches.slice(0, 20).map(function (p) {
      return '<button type="button" onclick="vbkPriceHistPick(\'' + esc(nameKey(p)).replace(/'/g, "\\'") + '\')" ' +
        'style="display:flex;justify-content:space-between;width:100%;text-align:left;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;margin-bottom:4px;font-size:12px;cursor:pointer">' +
        '<b style="color:#0f172a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(p.name) + '</b>' +
        '<span style="color:#047857;font-weight:900;white-space:nowrap">' + inr(p.sell) + '</span></button>';
    }).join('') || '<div style="font-size:11.5px;color:#64748b;padding:6px">Product kedakala.</div>';
  };
  function renderRecentChanges() {
    var box = document.getElementById('vbkPriceHistResult');
    if (!box || phSelectedKey) return;
    mergeLocalHist();
    var store = histStore();
    var changed = Object.keys(store).map(function (k) { return { k: k, e: store[k] }; })
      .filter(function (x) { return x.e.rates && x.e.rates.length >= 2; })
      .sort(function (a, b) { return b.e.rates[b.e.rates.length - 1].ts - a.e.rates[a.e.rates.length - 1].ts; })
      .slice(0, 10);
    if (!changed.length) {
      box.innerHTML = '<div style="font-size:11.5px;color:#64748b">Rate maarina products inga varum. Product search panni last 5 rates paarunga.</div>';
      return;
    }
    box.innerHTML = '<div style="font-size:11px;font-weight:900;color:#475569;margin-bottom:6px">RECENT RATE CHANGES</div>' +
      changed.map(function (x) {
        var r = x.e.rates, prev = r[r.length - 2], cur = r[r.length - 1];
        var diff = num(cur.sell) - num(prev.sell);
        var pct = num(prev.sell) > 0 ? Math.round((diff / num(prev.sell)) * 100) : 0;
        return '<button type="button" onclick="vbkPriceHistPick(\'' + esc(x.k).replace(/'/g, "\\'") + '\')" ' +
          'style="display:flex;justify-content:space-between;gap:8px;width:100%;text-align:left;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;margin-bottom:4px;font-size:12px;cursor:pointer">' +
          '<b style="color:#0f172a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.e.name) + '</b>' +
          '<span style="white-space:nowrap;font-weight:800;color:' + (diff > 0 ? '#be123c' : '#047857') + '">' +
          inr(prev.sell) + ' → ' + inr(cur.sell) + ' ' + (diff > 0 ? '▲+' : '▼') + pct + '%</span></button>';
      }).join('');
  }
  function ensureAnalysisCard() {
    var sec = document.getElementById('advSec_analysis');
    if (!sec || document.getElementById('vbkPriceHistCard')) return;
    var card = document.createElement('div');
    card.id = 'vbkPriceHistCard';
    card.style.cssText = 'background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:14px;box-shadow:0 1px 3px rgba(15,23,42,.06)';
    card.innerHTML =
      '<div style="font-weight:900;font-size:13.5px;color:#0f172a">📈 Price History — Rate Eppo Maarichu?</div>' +
      '<div style="font-size:11px;color:#64748b;margin:2px 0 9px">Upload / edit la rate maarina, pona rate-um ippo rate-um inga theriyum (last 5).</div>' +
      '<input type="search" placeholder="Product name search pannunga…" oninput="vbkPriceHistSearch(this.value)" ' +
      'style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid #cbd5e1;font-size:12.5px;font-weight:700;outline:none;margin-bottom:8px" />' +
      '<div id="vbkPriceHistList"></div><div id="vbkPriceHistResult"></div>';
    sec.appendChild(card);
    renderRecentChanges();
  }

  /* ---------- boot: hook + inject, cheap polling until ready ---------- */
  var tries = 0;
  var timer = setInterval(function () {
    tries++;
    hookSaveUser();
    ensureAnalysisCard();
    if (user() && Array.isArray(user().products) && user().products.length) {
      scanRateChanges(); // seeds last-known on first sight
      renderRecentChanges();
      if (tries > 4) { clearInterval(timer); }
    }
    if (tries > 120) clearInterval(timer);
  }, 1500);
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#advModeTab_analysis') : null;
    if (t) setTimeout(function () { ensureAnalysisCard(); phSelectedKey = ''; renderRecentChanges(); }, 60);
  }, true);
})();
