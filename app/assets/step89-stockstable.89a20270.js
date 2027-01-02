/* Step89: Stock add stable + fly-to-cart animation remove + stock Edit.
   Root causes:
   1) Manual/voice stock add products-ku _localDirty/updatedAt eppovum
      set aagala. Cloud refresh fetch pazhaya snapshot-oda vandha, pudhu
      product local list-lendhu drop aayidum ("add pannen, konja nerathula
      kaanom; rendu add panna onnu dhaan irukku"). Ore id rendu product-ku
      vandhalum dedupe onna remove pannidum.
   Fix: add/edit aana product-a local journal-la vechu, cloud pull-la
   disappear aana thirumba restore + dirty mark + upsert retry. Delete /
   Clear Full Stocks panna journal entry remove (resurrect aagadhu).
   Duplicate id vandha rendavadhu product-ku pudhu unique id.
   2) Stock tile thotta mela cart-ku fly dot/comet animation — remove.
   3) Stock section Edit reliable modal (name/qty/unit/buy/sell/barcode/
      category), save journal vazhiya stable. */
(function () {
  'use strict';
  if (window.__step89StockStable) return;
  window.__step89StockStable = true;

  function el(id) { return document.getElementById(id); }
  function user() {
    try { if (typeof currentUser !== 'undefined' && currentUser) return currentUser; } catch (e) {}
    return window.currentUser || null;
  }
  function products() { var u = user(); return u && Array.isArray(u.products) ? u.products : []; }
  function uid() { var u = user(); return u && u.uniqueId ? String(u.uniqueId) : ''; }
  function norm(s) { return String(s || '').trim().toLowerCase().replace(/\s+/g, ' '); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isCashier() {
    return document.body && (document.body.classList.contains('v2-role-cashier') ||
      document.body.classList.contains('vbk-cashier-mode'));
  }
  function sig(p) {
    return [norm(p && p.name), p && p.stock, p && p.sell, p && p.buy,
      p && p.unit, p && p.barcode, p && p.category].join('|');
  }
  function snapshot(p) {
    var c;
    try { c = JSON.parse(JSON.stringify(p)); } catch (e) { c = Object.assign({}, p); }
    if (c.image && String(c.image).indexOf('data:') === 0 && String(c.image).length > 2000) c.image = '';
    delete c._localDirty;
    return c;
  }

  /* ================= Stable stock journal ================= */
  var JOURNAL_TTL = 30 * 60 * 1000;
  var journal = {};        /* id -> {product, ts, confirmedAt, lastTry} */
  var journalUid = '';
  var known = null;        /* id -> sig, first sight = baseline (journal illa) */
  var knownUid = '';

  function journalKey() { return 'vbk_stock_stable89_' + uid(); }
  function loadJournal() {
    var id = uid();
    if (!id || id === journalUid) return;
    journalUid = id;
    journal = {};
    try {
      var raw = localStorage.getItem(journalKey());
      if (raw) journal = JSON.parse(raw) || {};
    } catch (e) { journal = {}; }
  }
  function saveJournal() {
    if (!journalUid) return;
    try { localStorage.setItem('vbk_stock_stable89_' + journalUid, JSON.stringify(journal)); } catch (e) {}
  }
  function clearedMs() {
    var u = user(), ms = Number((u && u.stocksClearedAt) || 0);
    try { ms = Math.max(ms, Number(localStorage.getItem('vbk_stocks_cleared_at_' + uid()) || 0)); } catch (e) {}
    return ms;
  }
  function isTombstoned(p) {
    var u = user();
    try {
      if (window.vbkIsTombstonedProduct &&
          window.vbkIsTombstonedProduct(p, (u && u.stockTombstones) || {}, clearedMs())) return true;
    } catch (e) {}
    var id = String(p && p.id);
    if (u && Array.isArray(u.pendingDeletedProductIds) &&
        u.pendingDeletedProductIds.map(String).indexOf(id) >= 0) return true;
    if (u && u.stockTombstones && u.stockTombstones[id]) return true;
    if (window.__v156Tomb && window.__v156Tomb[id]) return true;
    return false;
  }
  function journalAdd(p) {
    if (!p || p.id == null || !uid()) return;
    loadJournal();
    journal[String(p.id)] = { product: snapshot(p), ts: Date.now(), confirmedAt: 0, lastTry: 0 };
    saveJournal();
  }
  function journalRemove(id) {
    loadJournal();
    if (journal[String(id)]) { delete journal[String(id)]; saveJournal(); }
  }

  var upsertWrapped = false;
  function wrapUpsert() {
    if (upsertWrapped || typeof window.vbkUpsertProductsDirect !== 'function') return;
    var orig = window.vbkUpsertProductsDirect;
    if (orig.__vbk89) { upsertWrapped = true; return; }
    var wrapped = function (list) {
      var r;
      try { r = orig.apply(this, arguments); } catch (e) { return Promise.resolve({ ok: false, error: e }); }
      if (r && typeof r.then === 'function' && Array.isArray(list)) {
        r.then(function (res) {
          if (res && res.ok) {
            loadJournal();
            var changed = false;
            list.forEach(function (p) {
              var en = p && journal[String(p.id)];
              if (en && !en.confirmedAt) { en.confirmedAt = Date.now(); changed = true; }
            });
            if (changed) saveJournal();
          }
        }).catch(function () {});
      }
      return r;
    };
    wrapped.__vbk89 = true;
    window.vbkUpsertProductsDirect = wrapped;
    upsertWrapped = true;
  }

  function persist(p, render) {
    if (!p) return;
    p.updatedAt = new Date().toISOString();
    p._localDirty = true;
    journalAdd(p);
    try { if (window.vbkClearTombstoneForProduct) window.vbkClearTombstoneForProduct(p); } catch (e) {}
    try { if (typeof window.saveUser === 'function') window.saveUser(); } catch (e) {}
    wrapUpsert();
    try { if (window.vbkUpsertProductsDirect) window.vbkUpsertProductsDirect([p]); } catch (e) {}
    try {
      if (window.vbkSupabaseSync && window.vbkSupabaseSync.flushUserSync) {
        window.vbkSupabaseSync.flushUserSync();
      }
    } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('vbk:products-updated')); } catch (e) {}
    if (render !== false) {
      try {
        if (typeof window.renderProStocks === 'function') window.renderProStocks();
        if (typeof window.renderSimpleAllStocks === 'function') window.renderSimpleAllStocks();
      } catch (e) {}
    }
  }

  function dedupeIds(list) {
    var seen = {}, changed = [];
    list.forEach(function (p) {
      if (!p || p.id == null) return;
      var id = String(p.id);
      if (!seen[id]) { seen[id] = p; return; }
      if (sig(seen[id]) === sig(p)) return; /* ore product duplicate row */
      p.id = 'stk89-' + Date.now().toString(36) + '-' +
        Math.floor(Math.random() * 1000000).toString(36);
      seen[String(p.id)] = p;
      changed.push(p);
    });
    return changed;
  }

  function restoreMissing() {
    var u = user();
    if (!u || !uid()) return 0;
    if (!Array.isArray(u.products)) u.products = [];
    loadJournal();
    var now = Date.now(), clr = clearedMs(), restored = 0, journalChanged = false;
    Object.keys(journal).forEach(function (id) {
      var en = journal[id];
      if (!en || !en.product) { delete journal[id]; journalChanged = true; return; }
      if (clr && en.ts <= clr) { delete journal[id]; journalChanged = true; return; }
      if (isTombstoned(en.product)) { delete journal[id]; journalChanged = true; return; }
      var cur = u.products.find(function (p) { return p && String(p.id) === id; });
      if (cur) {
        if (now - en.ts > JOURNAL_TTL) { delete journal[id]; journalChanged = true; }
        return;
      }
      /* Cloud pull-la disappear aayiduchu — thirumba kondu vaa */
      var p = snapshot(en.product);
      p._localDirty = true;
      p.updatedAt = new Date().toISOString();
      u.products.push(p);
      en.ts = now; /* stale pull thirumba vandhalum grace continue */
      en.confirmedAt = 0;
      journalChanged = true;
      restored++;
      persist(p, false);
    });
    if (journalChanged) saveJournal();
    if (restored) {
      try { if (typeof window.saveUser === 'function') window.saveUser(); } catch (e) {}
      try { window.dispatchEvent(new CustomEvent('vbk:products-updated')); } catch (e) {}
      try {
        if (typeof window.renderProStocks === 'function') window.renderProStocks();
        if (typeof window.renderSimpleAllStocks === 'function') window.renderSimpleAllStocks();
        if (typeof window.renderAll === 'function') window.renderAll();
      } catch (e) {}
    }
    return restored;
  }

  function retryJournal() {
    var now = Date.now();
    loadJournal();
    Object.keys(journal).forEach(function (id) {
      var en = journal[id];
      if (!en || en.confirmedAt || now - (en.lastTry || 0) < 15000) return;
      var cur = products().find(function (p) { return p && String(p.id) === id; });
      if (!cur) return;
      en.lastTry = now;
      cur._localDirty = true;
      wrapUpsert();
      try { if (window.vbkUpsertProductsDirect) window.vbkUpsertProductsDirect([cur]); } catch (e) {}
    });
    saveJournal();
  }

  function scanProducts() {
    var u = user();
    if (!u || !uid() || !Array.isArray(u.products)) return;
    loadJournal();
    var changedIds = dedupeIds(u.products);
    changedIds.forEach(function (p) { persist(p, false); });
    if (knownUid !== uid() || !known) {
      knownUid = uid();
      known = {};
      u.products.forEach(function (p) { if (p && p.id != null) known[String(p.id)] = sig(p); });
      restoreMissing();
      return;
    }
    var next = {};
    u.products.forEach(function (p) {
      if (!p || p.id == null) return;
      var id = String(p.id), s = sig(p);
      next[id] = s;
      if (known[id] !== s) {
        /* Pudhu product / edit — journal + dirty, cloud pull drop panna koodadhu */
        if (!isTombstoned(p)) {
          p._localDirty = true;
          if (!p.updatedAt || Date.parse(p.updatedAt) < Date.now() - 60000) {
            p.updatedAt = new Date().toISOString();
          }
          journalAdd(p);
        }
      }
    });
    known = next;
    restoreMissing();
    retryJournal();
  }

  /* Add/edit/delete hooks — scan-ku munnadiye journal */
  function wrapFn(name, after) {
    if (typeof window[name] !== 'function' || window[name].__vbk89) return false;
    var orig = window[name];
    var wrapped = function () {
      var before = {};
      products().forEach(function (p) { if (p && p.id != null) before[String(p.id)] = sig(p); });
      var r = orig.apply(this, arguments);
      var done = function () {
        try { after(before, arguments); } catch (e) {}
        scanProducts();
      };
      if (r && typeof r.then === 'function') r.then(done).catch(done);
      else done();
      return r;
    };
    wrapped.__vbk89 = true;
    window[name] = wrapped;
    return true;
  }
  function journalChanged(before) {
    products().forEach(function (p) {
      if (p && p.id != null && before[String(p.id)] !== sig(p) && !isTombstoned(p)) persist(p, false);
    });
  }
  function wrapHooks() {
    wrapUpsert();
    wrapFn('addNewProduct', journalChanged);
    wrapFn('commitBulkStockGrid', journalChanged);
    wrapFn('commitScannedStock', journalChanged);
    wrapFn('saveEditedStockProduct', journalChanged);
    if (typeof window.deleteStockProduct === 'function' && !window.deleteStockProduct.__vbk89) {
      var origDel = window.deleteStockProduct;
      var wrappedDel = function (id) {
        journalRemove(id);
        if (known) delete known[String(id)];
        return origDel.apply(this, arguments);
      };
      wrappedDel.__vbk89 = true;
      window.deleteStockProduct = wrappedDel;
      try { deleteStockProduct = wrappedDel; } catch (e) {}
    }
  }

  /* ================= Fly-to-cart animation remove ================= */
  var css =
    '.u3d-fly-comet,.v110-fly,.v2-fly-plus,.u3d-shockwave{display:none!important}' +
    '.v110-cart-bump,.v76-cart-bump,.u3d-cart-slam{animation:none!important}' +
    '#proStockList .v76-stock-tile,#simpleAllStocksList>*,#fsStocksGridList>*{' +
    'animation:none!important;transition:none!important}' +
    '#proStockList .v76-stock-tile:hover,#proStockList .v76-stock-tile:active,' +
    '#simpleAllStocksList>*:active,#fsStocksGridList>*:active{transform:none!important}' +
    '.step89-edit-btn{min-height:44px;min-width:64px;padding:8px 14px;border-radius:12px;' +
    'border:1px solid rgba(251,191,36,.7);background:rgba(251,191,36,.18);color:#92400e;' +
    'font-size:13px;font-weight:900;cursor:pointer;touch-action:manipulation;position:relative;z-index:2}';
  var styleEl = document.createElement('style');
  styleEl.id = 'step89StockStableStyle';
  styleEl.textContent = css;
  (document.head || document.documentElement).appendChild(styleEl);

  function isFlyNode(n) {
    if (!n || n.nodeType !== 1) return false;
    var cls = String(n.className || '');
    if (/(^|\s)(u3d-fly-comet|v110-fly|v2-fly-plus|u3d-shockwave)(\s|$)/.test(cls)) return true;
    /* app-21 / index fly(): class illadha fixed green dot */
    if (n.tagName === 'DIV' && !n.id && !String(n.textContent || '').trim()) {
      var st = String(n.getAttribute('style') || '');
      if (/position:\s*fixed/.test(st) && /border-radius:\s*50%/.test(st) &&
          /z-index:\s*99999/.test(st) && /width:\s*(18|20)px/.test(st)) return true;
    }
    return false;
  }
  function sweepFly(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('.u3d-fly-comet,.v110-fly,.v2-fly-plus,.u3d-shockwave')
      .forEach(function (n) { n.remove(); });
    Array.prototype.forEach.call(root.children || [], function (n) {
      if (isFlyNode(n)) n.remove();
    });
  }
  if (window.MutationObserver && document.body) {
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        Array.prototype.forEach.call(m.addedNodes || [], function (n) {
          if (isFlyNode(n)) n.remove();
        });
      });
    }).observe(document.body, { childList: true });
  }

  /* ================= Stock Edit (reliable modal) ================= */
  var editingId = null;
  function pidFromButton(btn) {
    var oc = btn.getAttribute('onclick') || '';
    var m = oc.match(/openEditStockModal\(\s*'([^']*)'/) ||
      oc.match(/openEditStockModal\(\s*"?([0-9]+(?:\.[0-9]+)?)/) ||
      oc.match(/deleteStockProduct\(\s*'([^']*)'/) ||
      oc.match(/deleteStockProduct\(\s*"?([0-9]+(?:\.[0-9]+)?)/);
    if (m) return m[1];
    if (btn.dataset && btn.dataset.step89Edit) return btn.dataset.step89Edit;
    var tile = btn.closest('[data-v118-id]');
    if (tile) return tile.getAttribute('data-v118-id');
    var card = btn.closest('#fsStocksGridList > *');
    var add = card ? card.querySelector('button[id^="fsAddBtn_"]') : null;
    return add ? add.id.replace('fsAddBtn_', '') : null;
  }
  function findProduct(pid) {
    return products().find(function (p) { return p && String(p.id) === String(pid); }) || null;
  }
  var INP = 'width:100%;min-height:48px;border-radius:12px;border:1px solid rgba(255,255,255,.3);' +
    'background:rgba(0,0,0,.45);color:#fff;font-size:16px;font-weight:800;padding:8px 10px;box-sizing:border-box';
  var LBL = 'font-size:11px;font-weight:900;color:#fde68a;margin:10px 0 3px';
  function field(parent, label, id, value, type) {
    var l = document.createElement('div');
    l.style.cssText = LBL; l.textContent = label;
    parent.appendChild(l);
    var inp = document.createElement('input');
    inp.id = id; inp.style.cssText = INP;
    inp.type = type || 'text';
    inp.value = value == null ? '' : value;
    if (type === 'number') { inp.min = '0'; inp.step = 'any'; inp.inputMode = 'decimal'; }
    parent.appendChild(inp);
    return inp;
  }
  function closeEdit() {
    var m = el('step89EditModal');
    if (m) m.remove();
    editingId = null;
  }
  function openEdit(pid) {
    if (isCashier()) return false;
    var p = findProduct(pid);
    if (!p) return false;
    closeEdit();
    editingId = String(p.id);
    var overlay = document.createElement('div');
    overlay.id = 'step89EditModal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:100001;display:flex;align-items:center;' +
      'justify-content:center;padding:14px;background:rgba(2,6,23,.78);overflow-y:auto';
    var box = document.createElement('div');
    box.style.cssText = 'width:min(460px,100%);max-height:92dvh;overflow-y:auto;border-radius:20px;' +
      'padding:18px;background:#0b1220;border:1.5px solid rgba(251,191,36,.6);color:#fff;box-sizing:border-box';
    var title = document.createElement('div');
    title.style.cssText = 'font-size:18px;font-weight:900';
    title.textContent = '✏️ Edit Stock Product';
    box.appendChild(title);
    field(box, 'Product Name', 'step89EditName', p.name || '');
    field(box, 'Quantity', 'step89EditQty', p.stock == null ? 0 : p.stock, 'number');
    var ul = document.createElement('div');
    ul.style.cssText = LBL; ul.textContent = 'Unit';
    box.appendChild(ul);
    var unitSel = document.createElement('select');
    unitSel.id = 'step89EditUnit';
    unitSel.style.cssText = INP;
    ['kg', 'g', 'l', 'ml', 'pcs'].forEach(function (u) {
      var o = document.createElement('option');
      o.value = u; o.textContent = u;
      unitSel.appendChild(o);
    });
    unitSel.value = ['kg', 'g', 'l', 'ml', 'pcs'].indexOf(String(p.unit || 'pcs')) >= 0
      ? String(p.unit || 'pcs') : 'pcs';
    box.appendChild(unitSel);
    field(box, 'Buy Price ₹', 'step89EditBuy', p.buy || 0, 'number');
    field(box, 'Sell Price ₹', 'step89EditSell', p.sell || 0, 'number');
    field(box, 'Barcode', 'step89EditBarcode', p.barcode || '');
    field(box, 'Category', 'step89EditCategory', p.category || '');
    var warn = document.createElement('div');
    warn.id = 'step89EditWarn';
    warn.style.cssText = 'font-size:13px;font-weight:900;color:#fca5a5;margin-top:8px';
    box.appendChild(warn);
    var row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;margin-top:16px';
    var saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.id = 'step89EditSave';
    saveBtn.textContent = '✓ Save';
    saveBtn.style.cssText = 'flex:1;min-height:52px;border:0;border-radius:14px;cursor:pointer;' +
      'background:linear-gradient(135deg,#059669,#10b981);color:#fff;font-size:16px;font-weight:900';
    saveBtn.addEventListener('click', saveEdit);
    var cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.cssText = 'flex:1;min-height:52px;border-radius:14px;cursor:pointer;' +
      'background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.3);color:#fff;' +
      'font-size:16px;font-weight:900';
    cancelBtn.addEventListener('click', closeEdit);
    row.appendChild(saveBtn);
    row.appendChild(cancelBtn);
    box.appendChild(row);
    overlay.appendChild(box);
    overlay.addEventListener('click', function (ev) { if (ev.target === overlay) closeEdit(); });
    document.body.appendChild(overlay);
    var nameEl = el('step89EditName');
    if (nameEl) setTimeout(function () { try { nameEl.focus({ preventScroll: true }); } catch (e) {} }, 60);
    return true;
  }
  function saveEdit() {
    var p = findProduct(editingId);
    if (!p) { closeEdit(); return false; }
    var name = String((el('step89EditName') || {}).value || '').trim();
    var qty = Number((el('step89EditQty') || {}).value);
    var unit = String((el('step89EditUnit') || {}).value || 'pcs');
    var buy = Number((el('step89EditBuy') || {}).value) || 0;
    var sell = Number((el('step89EditSell') || {}).value) || 0;
    var warn = el('step89EditWarn');
    if (!name || !(sell > 0)) {
      if (warn) warn.textContent = '⚠️ Product name + Sell Price podunga.';
      return false;
    }
    if (!isFinite(qty) || qty < 0) qty = 0;
    var storedUnit = unit, storedQty = qty;
    if (unit === 'g') { storedQty = Number((qty / 1000).toFixed(3)); storedUnit = 'kg'; }
    if (unit === 'ml') { storedQty = Number((qty / 1000).toFixed(3)); storedUnit = 'l'; }
    p.name = name;
    p.stock = storedQty;
    p.unit = storedUnit;
    p.buy = buy;
    p.sell = sell;
    if (storedUnit === 'kg') p.ratePerKg = sell;
    p.barcode = String((el('step89EditBarcode') || {}).value || '').trim();
    p.category = String((el('step89EditCategory') || {}).value || '').trim();
    persist(p);
    if (known) known[String(p.id)] = sig(p);
    closeEdit();
    try {
      if (typeof window.renderAll === 'function') window.renderAll();
    } catch (e) {}
    return true;
  }

  /* Edit press: vera capture handler / fly / card-detail block panna
     munnadiye pudichu namma modal open pannum */
  window.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('#step89EditModal')) return;
    var btn = t.closest('#proStockList button, #simpleAllStocksList button, ' +
      '#fsStocksGridList button, #advSec_stocks button');
    if (!btn) return;
    var oc = btn.getAttribute('onclick') || '';
    var isEdit = oc.indexOf('openEditStockModal') >= 0 ||
      (btn.dataset && btn.dataset.step89Edit) ||
      (/^\s*(✏️\s*)?Edit\s*$/.test(String(btn.textContent || '')) &&
        !(btn.id && btn.id.indexOf('fsAddBtn_') === 0));
    if (!isEdit || isCashier()) return;
    var pid = pidFromButton(btn);
    if (pid == null || pid === '') return;
    ev.preventDefault();
    ev.stopPropagation();
    if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
    openEdit(pid);
  }, true);

  function injectEditButtons() {
    if (isCashier()) return;
    ['proStockList', 'simpleAllStocksList', 'fsStocksGridList'].forEach(function (listId) {
      var list = el(listId);
      if (!list || list.offsetParent === null && listId !== 'fsStocksGridList') return;
      var tiles = list.querySelectorAll('.v76-stock-tile, :scope > *');
      Array.prototype.forEach.call(tiles, function (tile) {
        if (!tile.querySelector || tile.querySelector('.step89-edit-btn')) return;
        var hasEdit = Array.prototype.some.call(tile.querySelectorAll('button'), function (b) {
          return (b.getAttribute('onclick') || '').indexOf('openEditStockModal') >= 0 ||
            /^\s*(✏️\s*)?Edit\s*$/.test(String(b.textContent || ''));
        });
        if (hasEdit) return;
        var pid = tile.getAttribute && tile.getAttribute('data-v118-id');
        if (!pid) {
          var add = tile.querySelector('button[id^="fsAddBtn_"]');
          if (add) pid = add.id.replace('fsAddBtn_', '');
        }
        if (!pid) {
          var del = tile.querySelector('button[onclick*="deleteStockProduct"]');
          if (del) pid = pidFromButton(del);
        }
        if (!pid || !findProduct(pid)) return;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'step89-edit-btn';
        btn.textContent = '✏️ Edit';
        btn.dataset.step89Edit = String(pid);
        var actions = tile.querySelector('.v76-stock-actions') || tile;
        actions.appendChild(btn);
      });
    });
  }

  function tick() {
    wrapHooks();
    window.vbkFlyToCart3D = function () {};
    sweepFly(document.body);
    scanProducts();
    injectEditButtons();
  }
  tick();
  setInterval(function () { if (!document.hidden) tick(); }, 900);

  window.__step89Test = {
    journalAdd: journalAdd, journalRemove: journalRemove,
    restoreMissing: restoreMissing, dedupeIds: dedupeIds,
    isFlyNode: isFlyNode, openEdit: openEdit, saveEdit: saveEdit,
    scanProducts: scanProducts, persist: persist,
    getJournal: function () { loadJournal(); return journal; }
  };
})();
