/* Step86: Voice stock "Added" automatic kaata koodadhu + Advance tab visibility.
   Root: stock voice parse odane save panni "Product Added" banner kaatitu
   irundhudhu; save land aagala-naalum Added dhaan theriyum. Ippo sonna
   product pending card-la varum: [Add] press panna straight stocks-la save
   (merge + direct cloud upsert + verify), [Edit] press panna name/qty/price
   maathi save pannikalam. Automatic Added banner varadhu.
   Advance: oru tab press panni next tab pona pazhaya tab visibility
   maaritu irundhudhu — ippo ella tab-um eppovum clear visible, active mattum
   gold, ore section mattum visible-nu enforce pannum. */
(function () {
  'use strict';
  if (window.__step86VoiceStockTabs) return;
  window.__step86VoiceStockTabs = true;

  function el(id) { return document.getElementById(id); }
  function user() {
    try { if (typeof currentUser !== 'undefined' && currentUser) return currentUser; } catch (e) {}
    return window.currentUser || null;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) { return String(s || '').trim().toLowerCase().replace(/\s+/g, ' '); }
  function products() { var u = user(); return u && Array.isArray(u.products) ? u.products : []; }
  function findByName(name) {
    return products().find(function (p) { return p && norm(p.name) === norm(name); }) || null;
  }
  function status(msg) { var st = el('stockAiStatusText'); if (st) st.textContent = msg; }

  /* ================= Advance tab visibility ================= */
  var css =
    'html body #mainApp #advanceView .vbk-tab-rail-advance>button{opacity:1!important;visibility:visible!important;' +
    'color:#e2e8f0!important;background:rgba(255,255,255,.08)!important;border:1px solid rgba(255,255,255,.18)!important;' +
    'transform:none!important}' +
    'html body #mainApp #advanceView .vbk-tab-rail-advance>button span,' +
    'html body #mainApp #advanceView .vbk-tab-rail-advance>button svg{opacity:1!important;visibility:visible!important;color:inherit!important}' +
    'html body #mainApp #advanceView .vbk-tab-rail-advance>button:hover{color:#ffffff!important;background:rgba(229,193,104,.16)!important}' +
    'html body #mainApp #advanceView .vbk-tab-rail-advance>button[aria-selected="true"],' +
    'html body #mainApp #advanceView .vbk-tab-rail-advance>button.text-white{color:#06090e!important;' +
    'background:linear-gradient(135deg,#fff4cc,#e5c168)!important;border-color:#fde68a!important;font-weight:900!important}' +
    'html body #mainApp #advanceView .vbk-tab-rail-advance>button:active{transform:scale(.97)!important}';
  var styleEl = document.createElement('style');
  styleEl.id = 'step86AdvanceTabsStyle';
  styleEl.textContent = css;
  (document.head || document.documentElement).appendChild(styleEl);

  var ADV_TABS = ['analysis', 'scan', 'stocks', 'history', 'b2b'];
  var advToken = 0;
  function enforceAdvance(t) {
    var adv = el('advanceView');
    if (!adv || adv.classList.contains('hidden')) return;
    ADV_TABS.forEach(function (k) {
      var active = k === t;
      var btn = el('advModeTab_' + k), sec = el('advSec_' + k);
      if (btn) {
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
        btn.classList.toggle('text-white', active);
        btn.classList.toggle('text-slate-600', !active);
        btn.classList.toggle('bg-gradient-to-r', active);
        btn.classList.toggle('from-indigo-600', active);
        btn.classList.toggle('to-slate-900', active);
        btn.classList.toggle('shadow-md', active);
        btn.style.opacity = '1';
        btn.style.visibility = 'visible';
      }
      if (sec) {
        sec.classList.toggle('hidden', !active);
        sec.style.display = active ? 'block' : 'none';
        sec.style.visibility = active ? 'visible' : 'hidden';
        sec.style.opacity = active ? '1' : '0';
        if (!active) sec.classList.remove('tab-slide-in');
      }
    });
  }
  function wrapAdvance() {
    if (typeof window.setAdvanceTab !== 'function' || window.setAdvanceTab.__vbk86) return false;
    var prev = window.setAdvanceTab;
    var wrapped = function (t) {
      var r = prev.apply(this, arguments);
      if (ADV_TABS.indexOf(t) >= 0) {
        var token = ++advToken;
        enforceAdvance(t);
        /* late render pazhaya section-a thirumba kaatinaalum correct pannu */
        setTimeout(function () { if (token === advToken) enforceAdvance(t); }, 60);
        setTimeout(function () { if (token === advToken) enforceAdvance(t); }, 300);
      }
      return r;
    };
    wrapped.__vbk86 = true;
    window.setAdvanceTab = wrapped;
    try { setAdvanceTab = wrapped; } catch (e) {}
    return true;
  }

  /* ================= Voice stock: pending Add / Edit ================= */
  var queue = [];       /* pending items, first dhaan card-la theriyum */
  var editing = false;

  function preview(raw) {
    var s = String(raw || '').trim();
    try {
      if (typeof window.normalizeSpokenNumbers === 'function') s = window.normalizeSpokenNumbers(s);
    } catch (e) {}
    var name = '';
    var existing = null;
    try {
      var t83 = window.__vbkStep83Test;
      if (t83 && t83.stockNamePart) name = t83.stockNamePart(s);
      if (t83 && t83.findExistingStock) existing = t83.findExistingStock(s);
    } catch (e) {}
    if (!name) {
      name = s.replace(/\d+(?:\.\d+)?/g, ' ')
        .replace(/\b(kg|kilo|g|gram|grams|l|litre|liter|ml|pcs|piece|pieces|packet|pack|box|buy|sell|mrp|rate|price|rs|rupees|stock|qty|quantity)\b/gi, ' ')
        .replace(/[₹.,!?/#]/g, ' ').replace(/\s+/g, ' ').trim();
    }
    if (existing) name = existing.name;
    else if (name) name = name.split(' ').map(function (w) {
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ');

    var unit = '', qty = null, buy = null, sell = null, rest = ' ' + s + ' ';
    var m = rest.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|kilogram|kilograms|g|gm|gms|gram|grams|l|ltr|litre|liter|litres|liters|ml|millilitre|milliliter|pcs|pc|piece|pieces|packet|pack|box|bottle)\b/i);
    if (m) {
      qty = Number(m[1]);
      var u = m[2].toLowerCase();
      unit = /^(kg|kilo)/.test(u) ? 'kg' : /^g/.test(u) ? 'g' :
        /^(l|ltr|lit)/.test(u) ? 'l' : /^(ml|millilit)/.test(u) ? 'ml' : 'pcs';
      rest = rest.replace(m[0], ' ');
    }
    m = rest.match(/\b(?:buy|buying|cost|purchase)\s*(?:price|rate)?\s*(?:is|=|:)?\s*(?:₹|rs\.?|rupees?)?\s*(\d+(?:\.\d+)?)/i);
    if (m) { buy = Number(m[1]); rest = rest.replace(m[0], ' '); }
    m = rest.match(/\b(?:sell|selling|mrp|rate|price)\s*(?:is|=|:)?\s*(?:₹|rs\.?|rupees?)?\s*(\d+(?:\.\d+)?)/i);
    if (m) { sell = Number(m[1]); rest = rest.replace(m[0], ' '); }
    else {
      m = rest.match(/(?:₹|rs\.?|rupees?)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:₹|rs\.?|rupees?)\b/i);
      if (m) { sell = Number(m[1] || m[2]); rest = rest.replace(m[0], ' '); }
    }
    var nums = (rest.match(/\d+(?:\.\d+)?/g) || []).map(Number);
    if (qty !== null) {
      if (sell === null && nums.length >= 2 && buy === null) { buy = nums[0]; sell = nums[1]; }
      else if (sell === null && nums.length >= 1) sell = nums[nums.length - 1];
      else if (buy === null && nums.length >= 1) buy = nums[0];
    } else if (sell !== null) {
      qty = nums.length >= 1 ? nums[0] : 1;
      if (buy === null && nums.length >= 2) buy = nums[1];
    } else if (nums.length >= 3) { qty = nums[0]; buy = nums[1]; sell = nums[2]; }
    else if (nums.length === 2) { qty = nums[0]; sell = nums[1]; }
    else if (nums.length === 1) {
      if (existing && Number(existing.sell) > 0) qty = nums[0];
      else { qty = 1; sell = nums[0]; }
    } else qty = 1;
    if (!unit) unit = existing ? (existing.unit || 'pcs') : 'pcs';
    if (buy === null) buy = existing ? Number(existing.buy || 0) : 0;
    if (sell === null) sell = existing ? Number(existing.sell || 0) : 0;
    return { text: String(raw || '').trim(), name: name, qty: qty, unit: unit,
             buy: buy, sell: sell, existingId: existing ? existing.id : null };
  }

  function mk(tag, id, cssText, text) {
    var n = document.createElement(tag);
    if (id) n.id = id;
    if (cssText) n.style.cssText = cssText;
    if (text != null) n.textContent = text;
    return n;
  }
  var BTN = 'flex:1;min-height:50px;border-radius:14px;cursor:pointer;font-size:15px;font-weight:900;touch-action:manipulation';
  var INP = 'width:100%;min-height:46px;border-radius:12px;border:1px solid rgba(255,255,255,.3);' +
    'background:rgba(0,0,0,.45);color:#fff;font-size:16px;font-weight:800;padding:8px 10px;box-sizing:border-box';
  var LBL = 'font-size:11px;font-weight:900;color:#fde68a;margin:8px 0 3px';

  function card() {
    var bar = el('vbkStockVoiceConfirm');
    if (bar) return bar;
    bar = mk('div', 'vbkStockVoiceConfirm',
      'margin-top:8px;padding:12px;border-radius:16px;background:rgba(2,44,34,.92);' +
      'border:1.5px solid rgba(52,211,153,.75);color:#fff');
    var cap = el('stockLiveSpokenCaption');
    if (cap && cap.parentNode) cap.parentNode.insertBefore(bar, cap.nextSibling);
    else document.body.appendChild(bar);
    return bar;
  }
  function hideAddedBanner() {
    var b = el('stockAiConfirmBanner');
    if (b) b.classList.add('hidden');
    var d = el('vbkStockDupAsk');
    if (d) d.style.display = 'none';
  }

  function renderCard(warning) {
    var bar = card();
    var item = queue[0];
    if (!item) { bar.style.display = 'none'; editing = false; return; }
    bar.style.display = '';
    bar.innerHTML = '';
    var wait = queue.length > 1 ? '  (+' + (queue.length - 1) + ' waiting)' : '';
    bar.appendChild(mk('div', null, 'font-size:15px;font-weight:900',
      '📦 ' + (item.name || item.text) + wait));
    bar.appendChild(mk('div', null, 'font-size:12.5px;color:#a7f3d0;margin-top:2px',
      'Qty: ' + item.qty + item.unit + ' · Buy ₹' + (item.buy || 0) + ' · Sell ₹' + (item.sell || 0) +
      (item.existingId != null ? ' · Already in stock — Add press panna merge aagum' : '')));
    if (warning) bar.appendChild(mk('div', null,
      'font-size:12.5px;font-weight:900;color:#fca5a5;margin-top:4px', warning));

    if (!editing) {
      var row = mk('div', null, 'display:flex;gap:8px;margin-top:10px');
      var addBtn = mk('button', 'vbkStockVoiceAdd',
        BTN + ';border:0;background:linear-gradient(135deg,#059669,#10b981);color:#fff', '✓ Add');
      addBtn.type = 'button';
      addBtn.addEventListener('click', function () { commitAdd(); });
      var editBtn = mk('button', 'vbkStockVoiceEdit',
        BTN + ';background:rgba(251,191,36,.18);border:1px solid rgba(251,191,36,.7);color:#fde68a', '✏️ Edit');
      editBtn.type = 'button';
      editBtn.addEventListener('click', function () { editing = true; renderCard(); });
      var cancelBtn = mk('button', 'vbkStockVoiceCancel',
        'min-width:50px;min-height:50px;border-radius:14px;cursor:pointer;font-size:15px;font-weight:900;' +
        'background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.3);color:#fff', '✕');
      cancelBtn.type = 'button';
      cancelBtn.addEventListener('click', function () {
        queue.shift(); editing = false; renderCard();
        status('Cancelled — stock not changed. Say next product...');
      });
      row.appendChild(addBtn); row.appendChild(editBtn); row.appendChild(cancelBtn);
      bar.appendChild(row);
      status('Product ready — Add press panna stocks-la save aagum, illa Edit pannunga.');
      return;
    }

    /* Edit form: name / qty / unit / buy / sell */
    function field(label, id, value, type) {
      bar.appendChild(mk('div', null, LBL, label));
      var inp = mk('input', id, INP);
      inp.type = type || 'text';
      inp.value = value == null ? '' : value;
      if (type === 'number') { inp.min = '0'; inp.step = 'any'; inp.inputMode = 'decimal'; }
      bar.appendChild(inp);
      return inp;
    }
    field('Product Name', 'vbkStockEditName', item.name);
    field('Quantity', 'vbkStockEditQty', item.qty, 'number');
    bar.appendChild(mk('div', null, LBL, 'Unit'));
    var unitSel = mk('select', 'vbkStockEditUnit', INP);
    ['kg', 'g', 'l', 'ml', 'pcs'].forEach(function (u) {
      var o = document.createElement('option');
      o.value = u; o.textContent = u;
      if (u === item.unit) o.selected = true;
      unitSel.appendChild(o);
    });
    unitSel.value = item.unit;
    bar.appendChild(unitSel);
    field('Buy Price ₹', 'vbkStockEditBuy', item.buy || 0, 'number');
    field('Sell Price ₹', 'vbkStockEditSell', item.sell || 0, 'number');

    var row2 = mk('div', null, 'display:flex;gap:8px;margin-top:12px');
    var saveBtn = mk('button', 'vbkStockVoiceSave',
      BTN + ';border:0;background:linear-gradient(135deg,#059669,#10b981);color:#fff', '✓ Save to Stocks');
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', function () { commitEdit(); });
    var backBtn = mk('button', 'vbkStockVoiceBack',
      BTN + ';background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.3);color:#fff', 'Back');
    backBtn.type = 'button';
    backBtn.addEventListener('click', function () { editing = false; renderCard(); });
    row2.appendChild(saveBtn); row2.appendChild(backBtn);
    bar.appendChild(row2);
  }

  function persist(p) {
    p.updatedAt = new Date().toISOString();
    p._localDirty = true;
    try { if (window.vbkClearTombstoneForProduct) window.vbkClearTombstoneForProduct(p); } catch (e) {}
    try { if (typeof window.saveUser === 'function') window.saveUser(); } catch (e) {}
    try { if (window.vbkUpsertProductsDirect) window.vbkUpsertProductsDirect([p]); } catch (e) {}
    try {
      if (window.vbkSupabaseSync && window.vbkSupabaseSync.flushUserSync) {
        window.vbkSupabaseSync.flushUserSync();
      }
    } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('vbk:products-updated')); } catch (e) {}
    try { if (typeof window.renderAll === 'function') window.renderAll(); } catch (e) {}
  }
  function savedStatus(p) {
    status('✓ Saved to Stocks: ' + p.name + ' — now ' + p.stock + (p.unit || '') +
      ' · Sell ₹' + p.sell + '. Say next product...');
  }

  var prevParse = null;
  function commitAdd() {
    var item = queue[0];
    if (!item || typeof prevParse !== 'function') return;
    var before = item.existingId != null
      ? products().find(function (p) { return String(p.id) === String(item.existingId); })
      : findByName(item.name);
    var beforeStock = before ? Number(before.stock || 0) : null;
    try { prevParse(item.text); } catch (e) {}
    /* step83 duplicate ask vandha, indha ore Add press-laye merge pannu */
    var dupAdd = el('vbkStockDupAdd');
    var dupBar = el('vbkStockDupAsk');
    if (dupAdd && dupBar && dupBar.style.display !== 'none') {
      try { dupAdd.click(); } catch (e) {}
    }
    hideAddedBanner();
    var after = null;
    if (window._vbkLastVoiceAddedProductId != null) {
      after = products().find(function (p) {
        return String(p.id) === String(window._vbkLastVoiceAddedProductId);
      }) || null;
    }
    if (!after) after = findByName(item.name);
    var landed = !!after && (beforeStock === null ||
      Number(after.stock || 0) !== beforeStock ||
      Number(after.sell || 0) === Number(item.sell || 0));
    if (!landed) {
      editing = true;
      renderCard('⚠️ Save aagala — name / qty / sell price check panni Save pannunga.');
      return;
    }
    queue.shift();
    editing = false;
    persist(after);
    renderCard();
    savedStatus(after);
  }

  function commitEdit() {
    var item = queue[0];
    if (!item) return;
    var name = String((el('vbkStockEditName') || {}).value || '').trim();
    var qty = Number((el('vbkStockEditQty') || {}).value);
    var unit = String((el('vbkStockEditUnit') || {}).value || 'pcs');
    var buy = Number((el('vbkStockEditBuy') || {}).value) || 0;
    var sell = Number((el('vbkStockEditSell') || {}).value) || 0;
    if (!name) { renderCard('⚠️ Product name podunga.'); return; }
    if (!(sell > 0)) { renderCard('⚠️ Sell price podunga.'); return; }
    if (!isFinite(qty) || qty < 0) qty = 0;
    var storedUnit = unit, storedQty = qty;
    if (unit === 'g') { storedQty = Number((qty / 1000).toFixed(3)); storedUnit = 'kg'; }
    if (unit === 'ml') { storedQty = Number((qty / 1000).toFixed(3)); storedUnit = 'l'; }
    var u = user();
    if (!u) { renderCard('⚠️ Login check pannunga.'); return; }
    if (!Array.isArray(u.products)) u.products = [];
    var p = findByName(name);
    if (p) {
      p.stock = Number((Number(p.stock || 0) + storedQty).toFixed(3));
      if (buy > 0) p.buy = buy;
      p.sell = sell;
      p.unit = storedUnit;
      if (storedUnit === 'kg') p.ratePerKg = sell;
    } else {
      p = { id: 'stk-' + Date.now().toString(36) + Math.floor(Math.random() * 1000),
        name: name, buy: buy, sell: sell,
        ratePerKg: storedUnit === 'kg' ? sell : 0,
        stock: storedQty, unit: storedUnit, category: '', serialNo: '',
        image: '', expiry: '' };
      u.products.push(p);
    }
    queue.shift();
    editing = false;
    persist(p);
    renderCard();
    savedStatus(p);
  }

  function wrapParse() {
    if (typeof window.parseStockAiUtterance !== 'function' ||
        window.parseStockAiUtterance.__vbk86) return false;
    prevParse = window.parseStockAiUtterance;
    var wrapped = function (rawText) {
      var t = String(rawText || '').trim();
      if (!t || /\b(stop|podhum|bye|close|exit|niruthu)\b/i.test(t)) {
        return prevParse.apply(this, arguments);
      }
      hideAddedBanner();
      queue.push(preview(t));
      if (queue.length === 1) editing = false;
      renderCard();
    };
    wrapped.__vbk86 = true;
    window.parseStockAiUtterance = wrapped;
    try { parseStockAiUtterance = wrapped; } catch (e) {}
    return true;
  }
  function wrapBanner() {
    if (typeof window.showStockAddedConfirmBanner !== 'function' ||
        window.showStockAddedConfirmBanner.__vbk86) return false;
    var wrapped = function () { hideAddedBanner(); };
    wrapped.__vbk86 = true;
    window.showStockAddedConfirmBanner = wrapped;
    return true;
  }

  function build() { wrapAdvance(); wrapParse(); wrapBanner(); }
  build();
  hideAddedBanner();
  var tries = 0;
  var iv = setInterval(function () {
    build();
    if (++tries > 40) clearInterval(iv);
  }, 500);

  window.__step86Test = {
    preview: preview, queue: queue, commitAdd: commitAdd, commitEdit: commitEdit,
    renderCard: renderCard, enforceAdvance: enforceAdvance, css: css,
    setPrevParse: function (fn) { prevParse = fn; }
  };
})();
