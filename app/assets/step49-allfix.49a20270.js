/* Step49 all-fix: audit bugs + iPhone voice priority. Loaded last.
   OTP / auto-payment intentionally untouched (deferred by user). */
(function () {
  'use strict';
  if (window.__step49AllFix) return;
  window.__step49AllFix = true;
  var num = function (v, d) { var n = Number(v); return isFinite(n) ? n : (d || 0); };
  var r2 = function (v) { return Math.round(num(v) * 100) / 100; };
  var user = function () { try { return window.currentUser || null; } catch (_) { return null; } };
  var isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent || '') ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  /* ============ 1. iPhone voice (priority) ============
     Root cause: voice-instant shows the fullscreen modal on pointerdown,
     so the following click lands on the modal, not the mic button, and
     the mic start handler never runs (touch). Also iOS restart at 30ms
     and the MediaRecorder fallback grabbing the mic block SpeechRecognition.
     Fix: start voice synchronously inside the pointerdown gesture and
     swallow the duplicate click; iOS-safe SR settings; audio-only
     getUserMedia fallback blocked while SR exists (hold-to-speak exempt). */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (isIos && SR && SR.prototype && !SR.prototype.__step49) {
    SR.prototype.__step49 = true;
    var origStart = SR.prototype.start;
    SR.prototype.start = function () {
      try {
        this.continuous = false;
        this.interimResults = true;
        this.maxAlternatives = 1;
        if (!this.lang || this.lang === 'en-US') this.lang = 'ta-IN';
      } catch (_) {}
      return origStart.apply(this, arguments);
    };
  }
  var holdPressedAt = 0;
  document.addEventListener('pointerdown', function (ev) {
    var hold = ev.target && ev.target.closest ? ev.target.closest('#btnBillingHoldMic') : null;
    if (hold) holdPressedAt = Date.now();
  }, true);
  if (isIos && SR && navigator.mediaDevices && navigator.mediaDevices.getUserMedia &&
      !navigator.mediaDevices.__step49) {
    var origGum = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.__step49 = true;
    navigator.mediaDevices.getUserMedia = function (constraints) {
      var audioOnly = constraints && constraints.audio && !constraints.video;
      var modal = document.getElementById('vbkFullBillingAiModal');
      var voiceOpen = modal && !modal.classList.contains('hidden');
      if (audioOnly && voiceOpen && Date.now() - holdPressedAt > 1500) {
        /* SR fallback recorder would seize the mic and kill recognition */
        return Promise.reject(new DOMException('SpeechRecognition active', 'NotAllowedError'));
      }
      return origGum(constraints);
    };
  }
  var suppressClickUntil = 0, suppressBtn = null;
  document.addEventListener('pointerdown', function (ev) {
    var t = ev.target && ev.target.closest
      ? ev.target.closest('[onclick*="openFullBillingAiV62"],[onclick*="toggleBillingAiStart"]') : null;
    if (!t) return;
    var oc = t.getAttribute('onclick') || '';
    suppressClickUntil = Date.now() + 900;
    suppressBtn = t;
    try {
      if (/openFullBillingAiV62/.test(oc) && typeof window.openFullBillingAiV62 === 'function') {
        window.openFullBillingAiV62();
      } else if (typeof window.toggleBillingAiStart === 'function') {
        window.toggleBillingAiStart();
      }
    } catch (_) {}
  }, true);
  document.addEventListener('click', function (ev) {
    if (Date.now() < suppressClickUntil && suppressBtn &&
        (ev.target === suppressBtn || (suppressBtn.contains && suppressBtn.contains(ev.target)))) {
      ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
      suppressClickUntil = 0;
    }
  }, true);

  /* ============ helpers: profit + GST stamp (freeze at sale time) ============ */
  function itemBuy(it, u) {
    if (it && num(it.buy) > 0) return num(it.buy);
    var p = u && Array.isArray(u.products) ? u.products.find(function (x) {
      return String(x.id) === String(it && (it.productId != null ? it.productId : it.id));
    }) : null;
    return p ? num(p.buy) : 0;
  }
  function itemGstPct(it, sale, u) {
    var v = it && (it.gstPct != null ? it.gstPct : (it.gst_pct != null ? it.gst_pct : it.gstPercent));
    if (v != null && v !== '') return Math.max(0, Math.min(100, num(v)));
    var p = u && Array.isArray(u.products) ? u.products.find(function (x) {
      return String(x.id) === String(it && (it.productId != null ? it.productId : it.id));
    }) : null;
    v = p && (p.gstPct != null ? p.gstPct : (p.gst_pct != null ? p.gst_pct : p.gstPercent));
    if (v != null && v !== '') return Math.max(0, Math.min(100, num(v)));
    if (sale && sale.gstPct != null) return Math.max(0, Math.min(100, num(sale.gstPct)));
    return Math.max(0, Math.min(100, num(u && (u.gstPercent != null ? u.gstPercent : u.gstPct))));
  }
  function stampSale(sale, u) {
    if (!sale || !Array.isArray(sale.items)) return sale;
    if (sale.profit == null) {
      var cost = sale.items.reduce(function (a, it) {
        return a + num(it.qty, 1) * itemBuy(it, u);
      }, 0);
      sale.profit = r2(num(sale.total) - cost);
    }
    if (sale.extra == null) sale.extra = 0;
    if (sale.taxable == null || sale.cgst == null || sale.sgst == null || !sale.gstBreakup) {
      var raw = sale.items.map(function (it) {
        var amt = it.customSubtotal != null ? num(it.customSubtotal)
          : Math.round(num(it.qty, 1) * num(it.price != null ? it.price : it.sell));
        return { amt: amt, pct: itemGstPct(it, sale, u) };
      });
      var sum = raw.reduce(function (a, x) { return a + x.amt; }, 0);
      var total = num(sale.total);
      var scale = (sum > 0 && total > 0 && Math.abs(sum - total) > 0.01) ? total / sum : 1;
      var byPct = {};
      raw.forEach(function (x) {
        var amt = r2(x.amt * scale);
        var taxable = x.pct > 0 ? r2(amt / (1 + x.pct / 100)) : amt;
        var gst = r2(amt - taxable), cgst = r2(gst / 2), sgst = r2(gst - cgst);
        var k = String(x.pct);
        if (!byPct[k]) byPct[k] = { pct: x.pct, amount: 0, taxable: 0, gst: 0, cgst: 0, sgst: 0 };
        var g = byPct[k];
        g.amount = r2(g.amount + amt); g.taxable = r2(g.taxable + taxable);
        g.gst = r2(g.gst + gst); g.cgst = r2(g.cgst + cgst); g.sgst = r2(g.sgst + sgst);
      });
      var slabs = Object.keys(byPct).map(function (k) { return byPct[k]; })
        .sort(function (a, b) { return a.pct - b.pct; });
      sale.gstBreakup = slabs;
      sale.taxable = r2(slabs.reduce(function (a, g) { return a + g.taxable; }, 0));
      sale.cgst = r2(slabs.reduce(function (a, g) { return a + g.cgst; }, 0));
      sale.sgst = r2(slabs.reduce(function (a, g) { return a + g.sgst; }, 0));
      if (sale.gstPct == null && slabs.length === 1) sale.gstPct = slabs[0].pct;
    }
    return sale;
  }
  function stampAllSales() {
    var u = user(); if (!u || !Array.isArray(u.sales)) return;
    u.sales.slice(0, 30).forEach(function (s) { stampSale(s, u); });
  }

  /* ============ 2. Go to Bill: extra charge in, profit stamped ============ */
  var gtbExtraLine = null, gtbExtraAmt = 0, gtbSaleCount = -1;
  function wrapGoToBill() {
    if (typeof window.v2OpenGoToBill !== 'function' || window.v2OpenGoToBill.__step49) return;
    var orig = window.v2OpenGoToBill;
    var wrapped = function () {
      var u = user();
      gtbExtraLine = null; gtbExtraAmt = 0;
      if (u && Array.isArray(u.cart) && u.cart.length && num(u.extraCharge) !== 0) {
        gtbExtraAmt = num(u.extraCharge);
        gtbExtraLine = {
          productId: 'EXTRA-' + Date.now(), name: 'Extra Charge', qty: 1,
          price: gtbExtraAmt, buy: 0, isManual: true, _step49Extra: true
        };
        u.cart.push(gtbExtraLine);
        u.extraCharge = 0;
      }
      gtbSaleCount = u && Array.isArray(u.sales) ? u.sales.length : -1;
      return orig.apply(this, arguments);
    };
    wrapped.__step49 = true;
    window.v2OpenGoToBill = wrapped;
  }
  function gtbCleanup() {
    if (!gtbExtraLine) return;
    var u = user(); if (!u) return;
    var modal = document.getElementById('v2GoToBillModal');
    var open = modal && !modal.classList.contains('hidden');
    var sold = Array.isArray(u.sales) && gtbSaleCount >= 0 && u.sales.length > gtbSaleCount;
    if (sold) { /* extra was billed; stamp profit on the new sale */
      stampSale(u.sales[0], u);
      if (u.sales[0] && !u.sales[0].extra) u.sales[0].extra = gtbExtraAmt;
      gtbExtraLine = null; gtbExtraAmt = 0;
    } else if (!open && Array.isArray(u.cart) && u.cart.indexOf(gtbExtraLine) >= 0) {
      /* cancelled: put extra back where it was */
      u.cart.splice(u.cart.indexOf(gtbExtraLine), 1);
      u.extraCharge = gtbExtraAmt;
      gtbExtraLine = null; gtbExtraAmt = 0;
      if (typeof window.renderCart === 'function') try { window.renderCart(); } catch (_) {}
    }
  }

  /* ============ 3. Kadan: entry auto-create + partial settle ============ */
  function addKadanEntry(name, phone, amount, billId) {
    var u = user(); if (!u || !name || !(amount > 0)) return null;
    u.kadan = Array.isArray(u.kadan) ? u.kadan : [];
    if (billId && u.kadan.some(function (k) { return String(k.billId) === String(billId); })) return null;
    var entry = {
      id: Date.now(), name: name, amount: r2(amount), phone: phone || '',
      billId: billId || '', date: new Date().toISOString().slice(0, 10)
    };
    u.kadan.unshift(entry);
    return entry;
  }
  function wrapCheckout() {
    if (typeof window.checkoutBill !== 'function' || window.checkoutBill.__step49) return;
    var orig = window.checkoutBill;
    var wrapped = function (mode) {
      var u = user();
      var isKadan = /kadan|credit/i.test(String(mode || ''));
      var custName = '', custPhone = '';
      if (isKadan && u && Array.isArray(u.cart) && u.cart.length) {
        custName = (window.prompt('Credit (Kadan) customer name:') || '').trim();
        if (!custName) return; /* no name = no credit bill */
        custPhone = (window.prompt('Customer phone (optional):') || '').replace(/\D/g, '');
      }
      var before = u && Array.isArray(u.sales) ? u.sales.length : 0;
      var r = orig.apply(this, arguments);
      if (u && Array.isArray(u.sales) && u.sales.length > before) {
        var sale = u.sales[0];
        stampSale(sale, u);
        if (isKadan) {
          sale.customer_name = custName;
          if (custPhone) sale.customer_phone = custPhone;
          addKadanEntry(custName, custPhone, num(sale.total), sale.id);
          if (typeof window.saveUser === 'function') try { window.saveUser(); } catch (_) {}
        }
      }
      return r;
    };
    wrapped.__step49 = true;
    window.checkoutBill = wrapped;
  }
  function wrapSettle() {
    if (typeof window.settleAdvKadan !== 'function' || window.settleAdvKadan.__step49) return;
    var orig = window.settleAdvKadan;
    var wrapped = function (id) {
      var u = user();
      var k = u && Array.isArray(u.kadan)
        ? u.kadan.find(function (x) { return String(x.id) === String(id); }) : null;
      if (!k) return orig.apply(this, arguments);
      var paidStr = window.prompt(
        'Amount paid by ' + k.name + ' (balance ₹' + num(k.amount) + '):', String(num(k.amount)));
      if (paidStr === null) return;
      var paid = num(paidStr);
      if (!(paid > 0)) return;
      if (paid >= num(k.amount)) return orig.apply(this, arguments);
      k.amount = r2(num(k.amount) - paid);
      k.lastPaidAt = new Date().toISOString();
      if (typeof window.saveUser === 'function') try { window.saveUser(); } catch (_) {}
      if (typeof window.openAdvTool === 'function') try { window.openAdvTool('kadan'); } catch (_) {}
    };
    wrapped.__step49 = true;
    window.settleAdvKadan = wrapped;
  }
  /* Go-to-Bill / other paths: kadan sale without entry -> ask name once */
  var kadanAsked = {};
  function kadanWatcher() {
    var u = user(); if (!u || !Array.isArray(u.sales) || !u.sales.length) return;
    var sale = u.sales[0];
    if (!/kadan|credit/i.test(String(sale.mode || sale.payment_mode || ''))) return;
    if (Date.now() - num(sale.ts) > 120000) return;
    if (kadanAsked[sale.id]) return;
    u.kadan = Array.isArray(u.kadan) ? u.kadan : [];
    if (u.kadan.some(function (k) { return String(k.billId) === String(sale.id); })) return;
    kadanAsked[sale.id] = 1;
    var name = sale.customer_name ||
      (window.prompt('Credit (Kadan) customer name:') || '').trim() || 'Credit Customer';
    sale.customer_name = name;
    addKadanEntry(name, sale.customer_phone || '', num(sale.total), sale.id);
    if (typeof window.saveUser === 'function') try { window.saveUser(); } catch (_) {}
  }

  /* ============ 4. Voice repeat + loose custom-rupees merge ============ */
  function wrapMerge() {
    if (typeof window.vbkMergeOrPushCartItem !== 'function' ||
        window.vbkMergeOrPushCartItem.__step49) return;
    var orig = window.vbkMergeOrPushCartItem;
    var wrapped = function (cart, entry) {
      var before = null, beforeSub = null;
      if (Array.isArray(cart) && entry && entry.customSubtotal != null) {
        before = cart.find(function (c) {
          return c && c.isLooseWeight && c.customSubtotal != null &&
            String(c._baseProductName || c.name || '').toLowerCase()
              .indexOf(String(entry._baseProductName || '').toLowerCase()) >= 0 &&
            entry._baseProductName;
        }) || cart.find(function (c) {
          return c && String(c.productId) === String(entry.productId) && c.customSubtotal != null;
        });
        if (before) beforeSub = num(before.customSubtotal);
      }
      var r = orig.apply(this, arguments);
      /* custom rupees: ₹10 + ₹10 = ₹20, not qty x rate (₹16) */
      if (before && r === before && beforeSub != null && entry.customSubtotal != null) {
        before.customSubtotal = r2(beforeSub + num(entry.customSubtotal));
      }
      return r;
    };
    wrapped.__step49 = true;
    window.vbkMergeOrPushCartItem = wrapped;
  }
  var cartPrev = typeof WeakMap === 'function' ? new WeakMap() : null;
  function normalizeCart() {
    var u = user(); if (!u || !Array.isArray(u.cart)) return;
    u.cart.forEach(function (it) {
      if (!it) return;
      if (it.isManual && !it.isLooseWeight && it.customSubtotal != null && num(it.price) > 0) {
        /* VM repeat: qty grew, amount must grow with it */
        it.customSubtotal = r2(num(it.qty, 1) * num(it.price));
      }
      if (cartPrev && it.isLooseWeight && it.customSubtotal != null && num(it.price) > 0) {
        var prev = cartPrev.get(it);
        if (prev && num(it.qty) > prev.qty && num(it.customSubtotal) === prev.sub) {
          /* VAUTO merged into loose line: add delta amount */
          it.customSubtotal = r2(prev.sub + (num(it.qty) - prev.qty) * num(it.price));
        }
        cartPrev.set(it, { qty: num(it.qty), sub: num(it.customSubtotal) });
      }
    });
  }

  /* ============ 5. Returns subtract from today profit ============ */
  function todayReturnsImpact() {
    var u = user();
    var rets = [];
    try { rets = JSON.parse(localStorage.getItem('vbk_v2_returns_v1') || '[]'); } catch (_) {}
    var today = new Date();
    var todayStr = today.getFullYear() + '-' +
      String(today.getMonth() + 1).padStart(2, '0') + '-' +
      String(today.getDate()).padStart(2, '0');
    return (Array.isArray(rets) ? rets : []).reduce(function (a, r) {
      if (!r || r.cancelled || String(r.date || '').slice(0, 10) !== todayStr) return a;
      var refund = num(r.refund_amt);
      var costBack = 0;
      if (r.restocked && u && Array.isArray(u.products)) {
        var p = u.products.find(function (x) {
          return (r.product_id && String(x.id) === String(r.product_id)) ||
            String(x.name || '').toLowerCase() === String(r.product_name || '').toLowerCase();
        });
        if (p) costBack = num(r.qty) * num(p.buy);
      }
      return a + Math.max(0, refund - costBack);
    }, 0);
  }
  function wrapProfit() {
    if (typeof window.renderSimpleProfit !== 'function' ||
        window.renderSimpleProfit.__step49) return;
    var orig = window.renderSimpleProfit;
    var wrapped = function () {
      var r = orig.apply(this, arguments);
      try {
        var impact = todayReturnsImpact();
        if (impact > 0) {
          var el = document.getElementById('simTodayProfit');
          if (el && !el.dataset.step49Ret) {
            var cur = num(String(el.textContent).replace(/[^0-9.\-]/g, ''));
            var next = Math.round(cur - impact);
            el.textContent = (next < 0 ? '-' : '') + '₹' +
              Math.abs(next).toLocaleString('en-IN');
            el.title = 'After returns ₹' + Math.round(impact);
          }
        }
      } catch (_) {}
      return r;
    };
    wrapped.__step49 = true;
    window.renderSimpleProfit = wrapped;
  }

  /* ============ 6. XSS: unique-ID charset ============ */
  function sanitizeUid(v) {
    return String(v || '').replace(/[<>'"`\\;\s]/g, '').slice(0, 40);
  }
  document.addEventListener('input', function (ev) {
    var t = ev.target;
    if (!t || !t.id) return;
    if (/unique|user_?id|login_?id|signup_?id/i.test(t.id) && t.tagName === 'INPUT') {
      var clean = sanitizeUid(t.value);
      if (clean !== t.value) t.value = clean;
    }
  }, true);

  /* ============ 7. Customer delete tombstone ============ */
  function tombstones() {
    var u = user();
    var list = [];
    try { list = JSON.parse(localStorage.getItem('vbk_deleted_customers') || '[]'); } catch (_) {}
    if (u && Array.isArray(u.deletedCustomerIds)) {
      u.deletedCustomerIds.forEach(function (id) {
        if (list.indexOf(String(id)) < 0) list.push(String(id));
      });
    }
    return list;
  }
  function addTombstone(id) {
    if (id == null) return;
    var list = tombstones();
    if (list.indexOf(String(id)) < 0) list.push(String(id));
    try { localStorage.setItem('vbk_deleted_customers', JSON.stringify(list.slice(-500))); } catch (_) {}
    var u = user();
    if (u) {
      u.deletedCustomerIds = list.slice(-500);
      ['myCustomers', 'customers', 'kadanCustomers'].forEach(function (k) {
        if (Array.isArray(u[k])) {
          u[k] = u[k].filter(function (c) { return String(c && c.id) !== String(id); });
        }
      });
    }
  }
  function applyTombstones() {
    var u = user(); if (!u) return;
    var list = tombstones(); if (!list.length) return;
    ['myCustomers', 'customers', 'kadanCustomers'].forEach(function (k) {
      if (Array.isArray(u[k])) {
        u[k] = u[k].filter(function (c) { return list.indexOf(String(c && c.id)) < 0; });
      }
    });
  }
  ['delMyCustomerRecord', 'deleteCustomerRecord'].forEach(function (fn) {
    var orig = window[fn];
    if (typeof orig !== 'function' || orig.__step49) return;
    var wrapped = function (id) {
      var r = orig.apply(this, arguments);
      addTombstone(id);
      if (typeof window.saveUser === 'function') try { window.saveUser(); } catch (_) {}
      return r;
    };
    wrapped.__step49 = true;
    window[fn] = wrapped;
  });
  if (typeof window.__v2MergeCustomerLists === 'function' &&
      !window.__v2MergeCustomerLists.__step49) {
    var origMergeCust = window.__v2MergeCustomerLists;
    var wrappedMergeCust = function () {
      var out = origMergeCust.apply(this, arguments);
      var list = tombstones();
      return (Array.isArray(out) ? out : []).filter(function (c) {
        return list.indexOf(String(c && c.id)) < 0;
      });
    };
    wrappedMergeCust.__step49 = true;
    window.__v2MergeCustomerLists = wrappedMergeCust;
  }

  /* ============ 8. VTeam queue dedupe: unique per bill, not bill id only ============ */
  function billUid(sale) {
    if (!sale._clientUid) {
      sale._clientUid = 'c' + num(sale.ts, Date.now()).toString(36) + '-' +
        Math.random().toString(16).slice(2, 10);
    }
    return sale._clientUid;
  }
  function wrapV124() {
    if (typeof window.__v124Enqueue !== 'function' || window.__v124Enqueue.__step49) return;
    var orig = window.__v124Enqueue;
    var wrapped = function (op) {
      if (op && op.kind === 'bill' && op.sale && op.sale.id != null) {
        var realId = op.sale.id;
        op.sale.id = realId + '~' + (op.vid || op.sale.vteam_id || '') + '~' + billUid(op.sale);
        try { return orig.apply(this, arguments); }
        finally { op.sale.id = realId; }
      }
      return orig.apply(this, arguments);
    };
    wrapped.__step49 = true;
    window.__v124Enqueue = wrapped;
  }

  /* ============ 9. GST export: stored values first, IST date, CSV escape ============ */
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function istDate(sale) {
    var d = sale && sale.ts ? new Date(num(sale.ts)) : null;
    if (!d || isNaN(d)) return (sale && sale.time) || '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') +
      '-' + String(d.getDate()).padStart(2, '0');
  }
  function download(name, content, type) {
    var blob = new Blob([content], { type: type || 'text/plain;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }
  function wrapCaExport() {
    if (typeof window.exportCaGstCsvReport !== 'function' ||
        window.exportCaGstCsvReport.__step49) return;
    var wrapped = function () {
      var u = user();
      var sales = (u && u.sales) || [];
      if (!sales.length) return window.alert('No sales bills yet to export.');
      var rows = [['Bill ID', 'Date', 'Payment Mode', 'Items', 'Taxable Value (INR)',
        'CGST (INR)', 'SGST (INR)', 'Grand Total (INR)', 'Profit (INR)']];
      sales.forEach(function (s) {
        stampSale(s, u); /* stamps only if missing; stored values win */
        var items = (s.items || []).map(function (i) {
          return i.name + ' x' + i.qty;
        }).join('; ');
        rows.push([s.id, istDate(s), s.payment_mode || s.mode || 'Cash', items,
          r2(s.taxable).toFixed(2), r2(s.cgst).toFixed(2), r2(s.sgst).toFixed(2),
          r2(s.total).toFixed(2), r2(s.profit).toFixed(2)]);
      });
      download('VBK_CA_GST_Sales_' + String(u.shopName || 'shop').replace(/\s+/g, '_') +
        '_' + istDate({ ts: Date.now() }) + '.csv',
        rows.map(function (r) { return r.map(csvCell).join(','); }).join('\n'),
        'text/csv;charset=utf-8;');
    };
    wrapped.__step49 = true;
    window.exportCaGstCsvReport = wrapped;
  }
  /* Monthly CSV / Tally: stamp first so stored breakup is used by v88 code
     only when present; pre-stamping freezes old bills at today's rates once,
     after that they never change again. */
  ['v88DownloadMonthlyCsv', 'v88DownloadTallyXml'].forEach(function (fn) {
    var orig = window[fn];
    if (typeof orig !== 'function' || orig.__step49) return;
    var wrapped = function () { stampAllSales(); return orig.apply(this, arguments); };
    wrapped.__step49 = true;
    window[fn] = wrapped;
  });

  /* ============ 10. Admin fallback fail-closed ============ */
  function wrapAdminFallback() {
    var sync = window.vbkSupabaseSync;
    if (!sync || sync.__step49) return;
    sync.__step49 = true;
    ['upsertB2BPost', 'deleteB2BPost', 'updateB2BOrderStatus'].forEach(function (fn) {
      var orig = sync[fn];
      if (typeof orig !== 'function') return;
      sync[fn] = function () {
        var args = Array.prototype.slice.call(arguments);
        var text = args.map(function (a) {
          try { return typeof a === 'string' ? a : JSON.stringify(a || ''); }
          catch (_) { return ''; }
        }).join(' ');
        if (/VBK Wholesale|vbkWholesale|wholesale_admin/i.test(text)) {
          /* Generic write path must never carry official wholesale posts.
             Admin RPC (token) is the only route; fail closed here. */
          return Promise.resolve({ ok: false, error: 'admin_rpc_required' });
        }
        return orig.apply(this, arguments);
      };
    });
  }

  /* ============ saveUser wrapper: stamp + tombstones + cart normalize ============ */
  function wrapSave() {
    if (typeof window.saveUser !== 'function' || window.saveUser.__step49) return;
    var orig = window.saveUser;
    var wrapped = function () {
      try { normalizeCart(); applyTombstones(); stampAllSales(); } catch (_) {}
      return orig.apply(this, arguments);
    };
    wrapped.__step49 = true;
    window.saveUser = wrapped;
  }

  function tick() {
    wrapGoToBill(); wrapCheckout(); wrapSettle(); wrapMerge(); wrapProfit();
    wrapV124(); wrapCaExport(); wrapAdminFallback(); wrapSave();
    gtbCleanup(); kadanWatcher();
    if (!document.hidden) normalizeCart();
  }
  tick();
  setInterval(tick, 900);

  /* ============ 11. Bill printer animation (Windows + Android + iOS) ============
     Old super-cart asset with this animation is not loaded by index.html
     (rolled back), so it never showed. Re-implemented here: printer slot,
     paper emerging with bill lines, non-blocking, auto-hide. */
  var printStyle = document.createElement('style');
  printStyle.textContent =
    '#vbkPrintAnim{position:fixed;inset:0;z-index:99997;display:flex;flex-direction:column;' +
    'align-items:center;justify-content:center;background:rgba(2,6,16,.55);pointer-events:none}' +
    '#vbkPrintAnim .pa-printer{width:250px;max-width:82vw;height:44px;border-radius:14px 14px 6px 6px;' +
    'background:linear-gradient(180deg,#334155,#0f172a);border:1.5px solid #f5d076;' +
    'display:flex;align-items:center;justify-content:center;color:#f5d076;font-weight:900;font-size:13px;' +
    'box-shadow:0 14px 34px rgba(0,0,0,.5);z-index:2}' +
    '#vbkPrintAnim .pa-slot{width:220px;max-width:74vw;height:8px;background:#020617;border-radius:4px;margin-top:-6px;z-index:2}' +
    '#vbkPrintAnim .pa-paper{width:220px;max-width:74vw;background:#fff;color:#111;border-radius:0 0 8px 8px;' +
    'padding:12px 14px;font-size:12px;overflow:hidden;transform-origin:top center;' +
    'animation:vbkPaperOut 1.15s ease-out both;box-shadow:0 18px 36px rgba(0,0,0,.45)}' +
    '@keyframes vbkPaperOut{from{transform:scaleY(.06);opacity:.4}to{transform:scaleY(1);opacity:1}}' +
    '#vbkPrintAnim .pa-line{display:flex;justify-content:space-between;gap:10px;padding:1.5px 0}' +
    '#vbkPrintAnim .pa-cap{margin-top:12px;color:#fff;font-weight:900;font-size:13px;' +
    'background:rgba(6,95,70,.92);padding:6px 16px;border-radius:999px}';
  document.head.appendChild(printStyle);
  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var printHideTimer = null;
  function hidePrintAnimation() {
    var ov = document.getElementById('vbkPrintAnim');
    if (ov) ov.remove();
  }
  function showPrintAnimation(sale) {
    try {
      hidePrintAnimation();
      var u = user();
      sale = sale || window.lastGeneratedSaleObj ||
        (u && Array.isArray(u.sales) ? u.sales[0] : null);
      var items = (sale && sale.items) || [];
      var lines = items.slice(0, 8).map(function (it) {
        var amt = it.customSubtotal != null ? num(it.customSubtotal)
          : num(it.qty, 1) * num(it.price != null ? it.price : it.sell);
        return '<div class="pa-line"><span>' + escHtml(it.name || 'Item') +
          ' ×' + escHtml(it.qty != null ? it.qty : 1) + '</span><span>₹' +
          Math.round(amt) + '</span></div>';
      }).join('');
      var ov = document.createElement('div');
      ov.id = 'vbkPrintAnim';
      ov.innerHTML = '<div class="pa-printer">🖨️ VBK PRINTER</div><div class="pa-slot"></div>' +
        '<div class="pa-paper"><div style="text-align:center;font-weight:900;font-size:15px">' +
        escHtml((u && u.shopName) || 'VBK STORE') + '</div>' +
        '<div style="text-align:center;color:#555;margin-bottom:8px">' +
        escHtml((sale && sale.id) || '') + '</div>' + lines +
        '<div class="pa-line" style="border-top:1px dashed #999;margin-top:8px;padding-top:8px;' +
        'font-weight:900;font-size:14px"><span>TOTAL</span><span>₹' +
        Math.round(num(sale && sale.total)) + '</span></div>' +
        '<div style="text-align:center;margin-top:10px;color:#555">Thank you! Visit again 🙏</div></div>' +
        '<div class="pa-cap">🖨️ Printing…</div>';
      document.body.appendChild(ov);
      clearTimeout(printHideTimer);
      printHideTimer = setTimeout(hidePrintAnimation, 1900);
      return ov;
    } catch (_) { return null; }
  }
  window.vbkPrintAnimation = showPrintAnimation;
  window.vbkHidePrintAnimation = hidePrintAnimation;
  function hookPrinter() {
    if (typeof window.printBluetoothThermalReceipt === 'function' &&
        !window.printBluetoothThermalReceipt.__step49) {
      var origBt = window.printBluetoothThermalReceipt;
      var wrappedBt = function () {
        showPrintAnimation();
        var r;
        try { r = origBt.apply(this, arguments); }
        catch (e) { setTimeout(hidePrintAnimation, 900); throw e; }
        if (r && typeof r.then === 'function') {
          r.then(function () { setTimeout(hidePrintAnimation, 900); },
                 function () { setTimeout(hidePrintAnimation, 900); });
        }
        return r;
      };
      wrappedBt.__step49 = true;
      window.printBluetoothThermalReceipt = wrappedBt;
    }
  }
  /* Show after a bill is paid (any mode), Windows/Android/iOS same. */
  var lastSaleSeenId = null, lastSaleSeenAt = 0;
  function printWatcher() {
    hookPrinter();
    var u = user();
    if (!u || !Array.isArray(u.sales) || !u.sales.length) return;
    var sale = u.sales[0];
    if (lastSaleSeenId === null) { lastSaleSeenId = sale.id; return; }
    if (sale.id !== lastSaleSeenId && Date.now() - num(sale.ts) < 30000 &&
        Date.now() - lastSaleSeenAt > 2500) {
      lastSaleSeenAt = Date.now();
      showPrintAnimation(sale);
    }
    lastSaleSeenId = sale.id;
  }
  setInterval(printWatcher, 700);

  window.__step49Test = {
    stampSale: stampSale, addKadanEntry: addKadanEntry, sanitizeUid: sanitizeUid,
    todayReturnsImpact: todayReturnsImpact, billUid: billUid, isIos: isIos
  };
})();
