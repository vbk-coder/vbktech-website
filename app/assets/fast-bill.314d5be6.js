/* VBK Fast Billing @100k (layered, load last)
   Bottlenecks fixed: renderSimpleProducts rescanned all products for
   category counts + filter + rank-sort on every keystroke and on every
   cart add (renderAll). Now: prebuilt index (byId/barcode/token/cat),
   60-card window + Show More, cat bar cached, cart add skips grid,
   Enter adds first result, frequent row, parallel paged inventory load. */
(function () {
  'use strict';
  var W = (typeof window !== 'undefined') ? window : globalThis;
  var PAGE = 60;
  var idx = null, idxSig = '', showLimit = PAGE, lastQ = '', lastCat = 'All';
  var suppressGrid = false, catBarHtml = '', freqCache = null, freqSig = '';
  var searchCache = new Map(), lastGridHtml = ''; /* step16 */

  function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function tokens(s) { return norm(s).split(/[^a-z0-9\u0B80-\u0BFF]+/).filter(Boolean); }
  function catOf(p) {
    if (typeof W.vbkExplicitStockCategory === 'function') { try { return W.vbkExplicitStockCategory(p); } catch (_) {} }
    return String((p && p.category) || '').replace(/\s+/g, ' ').trim() || 'General';
  }
  function sigOf(prods) {
    if (!prods.length) return '0';
    var a = prods[0], b = prods[prods.length - 1], h = 0;
    /* step16: sampled checksum — naduvula product edit aanaalum index rebuild */
    for (var i = 0; i < prods.length; i += 97) {
      var p = prods[i] || {}, nm = String(p.name || '');
      h = ((h << 5) - h + nm.length * 131 + (nm.charCodeAt(0) || 0) +
        Number(p.sell || 0) * 17 + Number(p.stock != null ? p.stock : 0)) | 0;
    }
    return prods.length + '|' + (a && a.id) + '|' + (b && b.id) + '|' + h + '|' +
      (a && (a.updatedAt || a.updated_at) || '') + '|' + (b && (b.updatedAt || b.updated_at) || '');
  }
  function build(prods) {
    var byId = new Map(), byBarcode = new Map(), tokenMap = new Map(),
        catMap = new Map(), names = new Array(prods.length), cats = new Array(prods.length);
    for (var i = 0; i < prods.length; i++) {
      var p = prods[i]; if (!p) continue;
      byId.set(String(p.id), p);
      var bc = norm(p.barcode || p.serialNo || '');
      if (bc) byBarcode.set(bc, p);
      var nm = norm(p.name); names[i] = nm;
      var c = catOf(p); cats[i] = c;
      if (!catMap.has(c)) catMap.set(c, []);
      catMap.get(c).push(i);
      var seen = {};
      tokens(p.name).concat(tokens(p.category), tokens(p.brand)).forEach(function (t) {
        if (seen[t]) return; seen[t] = 1;
        if (!tokenMap.has(t)) tokenMap.set(t, []);
        tokenMap.get(t).push(i);
      });
    }
    var sortedTokens = Array.from(tokenMap.keys()).sort();
    var sortedNames = prods.map(function (p, i) { return [names[i] || '', i]; })
      .sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]; });
    var posOf = new Map(); prods.forEach(function (p, i) { if (p) posOf.set(p, i); });
    return { prods: prods, byId: byId, byBarcode: byBarcode, posOf: posOf, tokenMap: tokenMap,
             catMap: catMap, names: names, cats: cats,
             sortedTokens: sortedTokens, sortedNames: sortedNames };
  }
  function ensureIndex() {
    var prods = (W.currentUser && Array.isArray(W.currentUser.products)) ? W.currentUser.products : [];
    var s = sigOf(prods);
    if (!idx || idx.prods !== prods || idxSig !== s) { idx = build(prods); idxSig = s; freqCache = null; searchCache.clear(); lastGridHtml = ''; }
    return idx;
  }
  function prefixRange(sorted, q, getKey) {
    var lo = 0, hi = sorted.length;
    while (lo < hi) { var m = (lo + hi) >> 1; if (getKey(sorted[m]) < q) lo = m + 1; else hi = m; }
    var out = [];
    for (var i = lo; i < sorted.length; i++) {
      if (getKey(sorted[i]).indexOf(q) !== 0) break;
      out.push(sorted[i]);
      if (out.length > 4000) break;
    }
    return out;
  }
  /* Rank: 0 name starts, 1 word starts, 2 name contains, 3 cat/brand/barcode.
     Candidates come from token index only — no full catalog scan. */
  function search(qRaw, cat, limit) {
    /* step16: repeat/backspace search instant cache */
    var ck = norm(qRaw) + '|' + (cat || 'All') + '|' + (limit || PAGE);
    ensureIndex();
    var hitC = searchCache.get(ck);
    if (hitC) return hitC;
    var outC = searchInner(qRaw, cat, limit);
    if (searchCache.size > 200) searchCache.clear();
    searchCache.set(ck, outC);
    return outC;
  }
  function searchInner(qRaw, cat, limit) {
    var ix = ensureIndex(), prods = ix.prods, q = norm(qRaw);
    limit = limit || PAGE;
    var inCat = function (i) { return !cat || cat === 'All' || ix.cats[i] === cat; };
    if (!q) {
      var base = (cat && cat !== 'All') ? (ix.catMap.get(cat) || []) : null;
      var total = base ? base.length : prods.length;
      var list = [];
      for (var k = 0; k < total && list.length < limit; k++) list.push(prods[base ? base[k] : k]);
      return { list: list, total: total };
    }
    var exact = ix.byBarcode.get(q) || ix.byId.get(qRaw);
    if (exact && inCat(ix.posOf.get(exact))) return { list: [exact], total: 1 };
    var cand = new Map(), rankCount = [0, 0, 0, 0], CAP = Math.max(limit * 8, 400);
    var put = function (i, r) {
      if (!inCat(i)) return;
      var cur = cand.get(i);
      if (cur === undefined) { if (rankCount[r] >= CAP) return; rankCount[r]++; cand.set(i, r); }
      else if (cur > r) { rankCount[cur]--; rankCount[r]++; cand.set(i, r); }
    };
    prefixRange(ix.sortedNames, q, function (e) { return e[0]; })
      .forEach(function (e) { put(e[1], 0); });
    var qTokens = tokens(q);
    if (qTokens.length > 1) {
      /* multi-word: intersect token-prefix sets, smallest first */
      var sets = qTokens.map(function (qt) {
        var set = new Set();
        prefixRange(ix.sortedTokens, qt, function (t) { return t; }).forEach(function (t) {
          ix.tokenMap.get(t).forEach(function (i) { set.add(i); });
        });
        return set;
      }).sort(function (a, b) { return a.size - b.size; });
      sets[0].forEach(function (i) {
        for (var si = 1; si < sets.length; si++) if (!sets[si].has(i)) return;
        put(i, (ix.names[i] || '').indexOf(q) === 0 ? 0 : 1);
      });
    } else if (qTokens.length === 1) {
      var qt0 = qTokens[0], toks = prefixRange(ix.sortedTokens, qt0, function (t) { return t; });
      for (var tki = 0; tki < toks.length && rankCount[0] + rankCount[1] < CAP; tki++) {
        var lst = ix.tokenMap.get(toks[tki]);
        for (var li = 0; li < lst.length && rankCount[0] + rankCount[1] < CAP; li++) {
          put(lst[li], (ix.names[lst[li]] || '').indexOf(q) === 0 ? 0 : 1);
        }
      }
    }
    /* substring (2nd/3rd letter) via unique-token scan, only if needed */
    if (q.length >= 2 && rankCount[0] + rankCount[1] < limit) {
      for (var ti = 0; ti < ix.sortedTokens.length && rankCount[2] < CAP; ti++) {
        var tok = ix.sortedTokens[ti];
        if (tok.indexOf(q) > 0) {
          var l2 = ix.tokenMap.get(tok);
          for (var lj = 0; lj < l2.length && rankCount[2] < CAP; lj++) put(l2[lj], 2);
        }
      }
    }
    var arr = Array.from(cand.entries());
    arr.sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
    return { list: arr.slice(0, limit).map(function (e) { return prods[e[0]]; }), total: arr.length, capped: rankCount.some(function (n) { return n >= CAP; }) };
  }
  function frequent(limit) {
    var u = W.currentUser; if (!u) return [];
    var sales = Array.isArray(u.sales) ? u.sales : [];
    var s = sales.length + '|' + (sales[0] && sales[0].id || '');
    if (freqCache && freqSig === s) return freqCache.slice(0, limit);
    var ix = ensureIndex(), score = new Map();
    sales.slice(0, 300).forEach(function (sale) {
      (sale.items || []).forEach(function (it) {
        var p = it.productId != null ? ix.byId.get(String(it.productId)) : null;
        if (p) score.set(p, (score.get(p) || 0) + Number(it.qty || 1));
      });
    });
    freqCache = Array.from(score.entries()).sort(function (a, b) { return b[1] - a[1]; })
      .map(function (e) { return e[0]; });
    freqSig = s;
    return freqCache.slice(0, limit);
  }
  W.vbkFastBill = { build: build, search: search, ensureIndex: ensureIndex,
                    frequent: frequent, _setProducts: function (p) { W.currentUser = { products: p, sales: [] }; idx = null; } };

  if (typeof document === 'undefined') return;
  function esc(s) { return typeof W.admEscHtml === 'function' ? W.admEscHtml(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function idArg(id) { return typeof W.vbkIdArg === 'function' ? W.vbkIdArg(id) : JSON.stringify(String(id)); }

  function renderFast() {
    if (suppressGrid) return;
    var grid = document.getElementById('simpleProductGrid');
    if (!grid || !W.currentUser) return;
    var ix = ensureIndex(), prods = ix.prods;
    var q = norm((document.getElementById('simpleSearch') || {}).value || '');
    var cats = ['All'].concat(Array.from(ix.catMap.keys()).sort());
    var activeCat = cats.indexOf(W._billCatFilter) >= 0 ? W._billCatFilter : 'All';
    W._billCatFilter = activeCat;
    if (q !== lastQ || activeCat !== lastCat) { showLimit = PAGE; lastQ = q; lastCat = activeCat; }
    var catBar = document.getElementById('billManualCatBar');
    if (catBar) {
      var html = cats.map(function (c) {
        var n = c === 'All' ? prods.length : (ix.catMap.get(c) || []).length;
        var act = c === activeCat;
        return '<button type="button" onclick="setBillManualCategoryFilter(' + JSON.stringify(c).replace(/"/g, '&quot;') + ')" class="px-2.5 py-1 rounded-full text-[10px] font-black transition ' +
          (act ? 'bg-amber-400 text-slate-950' : 'bg-white/10 hover:bg-white/15 text-slate-200') + '">' + esc(c) + ' (' + n.toLocaleString('en-IN') + ')</button>';
      }).join('');
      if (html !== catBarHtml) { catBar.innerHTML = html; catBarHtml = html; }
    }
    var res = search(q, activeCat, showLimit);
    W.__vbkFastFirst = res.list[0] || null;
    var freqHtml = '';
    if (!q && activeCat === 'All' && prods.length > 500) {
      var fr = frequent(12);
      if (fr.length) freqHtml = '<div class="col-span-full flex gap-1.5 overflow-x-auto pb-1">' +
        fr.map(function (p) {
          return '<button type="button" onclick="addToCart(' + idArg(p.id) + ',1)" class="shrink-0 px-2.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-[11px] font-bold text-emerald-100">⚡ ' + esc(p.name) + ' ₹' + esc(p.sell) + '</button>';
        }).join('') + '</div>';
    }
    if (!res.list.length) {
      var emptyHtml = '<div class="col-span-3 py-5 text-center text-xs text-slate-400">No items. Please try search / barcode.</div>';
      if (emptyHtml !== lastGridHtml) { grid.innerHTML = emptyHtml; lastGridHtml = emptyHtml; }
      return;
    }
    var cards = res.list.map(function (p) {
      var u = typeof W.getProductUnit === 'function' ? W.getProductUnit(p) : (p.unit || 'pcs');
      var uLbl = u === 'kg' ? '/kg' : u === 'l' ? '/L' : '/pc';
      var img = typeof W.getProductImageSrc === 'function' ? W.getProductImageSrc(p) : (p.image || '');
      if (typeof W.vbkSafeUrl === 'function') img = W.vbkSafeUrl(img);
      var badge = typeof W.formatStockBadge === 'function' ? W.formatStockBadge(p.stock, u) : esc(p.stock);
      return '<button type="button" onclick="addToCart(' + idArg(p.id) + ',1)" class="text-left p-2.5 rounded-xl border bg-slate-50 hover:border-emerald-500 flex items-center gap-2">' +
        '<img src="' + esc(img) + '" loading="lazy" decoding="async" alt="" class="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-200/70" />' +
        '<div class="min-w-0 flex-1"><div class="font-bold text-xs truncate">' + esc(p.name) + '</div>' +
        '<div class="flex justify-between items-center mt-1"><span class="font-black text-sm text-emerald-700">₹' + esc(p.sell) +
        '<span class="text-[9px] font-semibold text-slate-400">' + uLbl + '</span></span>' +
        '<span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 font-bold">' + badge + '</span></div></div></button>';
    }).join('');
    var more = res.total > res.list.length
      ? '<div class="col-span-full py-2 text-center"><span class="text-[11px] font-bold text-amber-400">Showing ' + res.list.length + ' of ' + res.total.toLocaleString('en-IN') + ' — search/barcode fast</span> ' +
        '<button type="button" onclick="window.vbkFastShowMore()" class="ml-2 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-[11px] font-black">Show More</button></div>'
      : '';
    var gridHtml = freqHtml + cards + more;
    if (gridHtml !== lastGridHtml) { grid.innerHTML = gridHtml; lastGridHtml = gridHtml; } /* step16: same render skip */
  }
  W.vbkFastShowMore = function () { showLimit += PAGE; renderFast(); };

  function install() {
    if (typeof W.renderSimpleProducts === 'function' && !W.renderSimpleProducts.__vbkFast) {
      renderFast.__vbkFast = true;
      W.renderSimpleProducts = renderFast;
    }
    if (typeof W.addToCart === 'function' && !W.addToCart.__vbkFast) {
      var origAdd = W.addToCart;
      var wrapped = function () {
        suppressGrid = true;
        try { return origAdd.apply(this, arguments); }
        finally { suppressGrid = false; }
      };
      wrapped.__vbkFast = true;
      W.addToCart = wrapped;
    }
  }
  install();
  document.addEventListener('DOMContentLoaded', install);
  var tries = 0, iv = setInterval(function () { install(); if (++tries > 20) clearInterval(iv); }, 1500);
  ['vbk:products-updated', 'vbk:cloud-hydrated'].forEach(function (ev) {
    W.addEventListener(ev, function () { idx = null; catBarHtml = ''; freqCache = null; var pre=function(){try{ensureIndex()}catch(_){}}; if(W.requestIdleCallback)W.requestIdleCallback(pre,{timeout:3000}); else setTimeout(pre,800); });
  });

  /* Enter = add first result instantly, keep focus for next item */
  document.addEventListener('keydown', function (e) {
    if (!e.target || e.target.id !== 'simpleSearch' || e.key !== 'Enter') return;
    e.preventDefault();
    var q = norm(e.target.value);
    var res = search(q, W._billCatFilter || 'All', 1);
    var p = res.list[0];
    if (p && typeof W.addToCart === 'function') {
      W.addToCart(p.id, 1);
      e.target.value = ''; lastQ = ''; showLimit = PAGE;
      renderFast();
      if (typeof W.toggleSimpleSearchResults === 'function') W.toggleSimpleSearchResults();
    }
  }, true);

  /* Parallel paged inventory load with progress (was sequential 1000/page;
     100k = 100 round trips). Same return shape {data,error}. */
  var origAllInv = W.vbkAllInv;
  W.vbkAllInv = async function (c, uid) {
    try {
      var head = await c.from('vbk_inventory').select('id', { count: 'exact', head: true }).eq('user_id', uid);
      var total = head && typeof head.count === 'number' ? head.count : null;
      if (total == null || total <= 5000) return origAllInv(c, uid);
      var pages = Math.ceil(total / 1000), results = new Array(pages), done = 0, next = 0;
      var bar = document.createElement('div');
      bar.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:84px;z-index:99999;background:#0f172a;color:#fbbf24;padding:8px 14px;border-radius:999px;font:700 12px system-ui;box-shadow:0 4px 20px rgba(0,0,0,.4)';
      document.body.appendChild(bar);
      var tick = function () { bar.textContent = '📦 Stocks loading… ' + Math.min(total, done * 1000).toLocaleString('en-IN') + ' / ' + total.toLocaleString('en-IN'); };
      tick();
      async function worker() {
        while (next < pages) {
          var i = next++;
          var r = await c.from('vbk_inventory').select('*').eq('user_id', uid)
            .order('id', { ascending: true }).range(i * 1000, i * 1000 + 999);
          if (r.error) throw r.error;
          results[i] = r.data || []; done++; tick();
        }
      }
      try {
        await Promise.all([worker(), worker(), worker(), worker(), worker()]);
      } finally { bar.remove(); }
      var all = [].concat.apply([], results);
      W.__vbkExtra = {};
      all.forEach(function (x) { if (x.extra) W.__vbkExtra[x.client_product_id] = x.extra; });
      idx = null;
      return { data: all, error: null };
    } catch (err) {
      if (err && err.message && /count|head/i.test(err.message)) return origAllInv(c, uid);
      return { data: null, error: err };
    }
  };
})();
