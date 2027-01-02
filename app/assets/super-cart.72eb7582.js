/* Supermarket barcode cart + print animation + Barcode Machine toggle.
   1) Gun connected -> Barcode page becomes supermarket billing screen
      (cart table, last scanned highlighted, big total, Go to Bill;
      camera collapsed small, manual entry kept).
   2) Printing -> receipt paper sliding-out animation with bill lines.
   3) "Barcode Machine" toggle in Manual billing + Voice Billing AI:
      ON = gun scans in that mode add to cart, OFF = ignored. Persisted. */
(function () {
  'use strict';
  var root = window;
  if (root.__vbkSuperCart) return;
  root.__vbkSuperCart = true;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return '₹' + (Math.round(Number(n) || 0)).toLocaleString('en-IN'); }
  function cart() { return (root.currentUser && Array.isArray(root.currentUser.cart)) ? root.currentUser.cart : []; }
  function lineAmt(it) { return it.customSubtotal ? Number(it.customSubtotal) : Math.round((Number(it.qty) || 0) * (Number(it.price) || 0)); }
  function cartTotal() { return cart().reduce(function (s, it) { return s + lineAmt(it); }, 0) + (Number(root.currentUser && root.currentUser.extraCharge) || 0); }

  function gunConnected() {
    if (root.__vbkWedgeSeen) return true;
    var st = document.getElementById('vbkBcSerialStatus');
    if (st && /connected/i.test(st.textContent || '') && !/not/i.test(st.textContent || '')) return true;
    var gs = document.getElementById('vbkBcGunStatus');
    if (gs && root.__vbkWedgeSeen) return true;
    return false;
  }
  root.vbkGunConnected = gunConnected;

  /* ---------- CSS ---------- */
  var css = document.createElement('style');
  css.id = 'vbkSuperCartCss';
  css.textContent = [
    '#vbkSuperCart{margin:8px;border-radius:16px;background:#0b1220;border:1px solid rgba(229,193,104,.45);overflow:hidden;max-width:100%}',
    '#vbkSuperCart .sc-head{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:linear-gradient(90deg,#13233f,#0b1220)}',
    '#vbkSuperCart table{width:100%;border-collapse:collapse;font-size:13px}',
    '#vbkSuperCart th{text-align:left;padding:7px 10px;color:#e5c168;font-size:11px;text-transform:uppercase;letter-spacing:.04em;border-bottom:1px solid rgba(255,255,255,.12)}',
    '#vbkSuperCart td{padding:8px 10px;border-bottom:1px solid rgba(255,255,255,.06);color:#e2e8f0;vertical-align:top}',
    '#vbkSuperCart tr.sc-last td{background:rgba(16,185,129,.18);color:#fff;font-weight:800}',
    '#vbkSuperCart .sc-num{text-align:right;white-space:nowrap}',
    '#vbkSuperCart .sc-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px;background:#081020}',
    '#vbkSuperCart .sc-total{font-size:26px;font-weight:1000;color:#fff4cc}',
    '#vbkSuperCart .sc-go{background:linear-gradient(90deg,#f5c542,#e5a812);color:#1a1200;border:0;border-radius:14px;padding:14px 20px;font-weight:1000;font-size:15px;cursor:pointer}',
    '.vbk-gun-toggle{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:900;color:#e2e8f0;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:5px 9px;cursor:pointer;white-space:nowrap}',
    '.vbk-gun-toggle .dot{width:26px;height:15px;border-radius:999px;background:#475569;position:relative;flex:0 0 auto;transition:background .15s}',
    '.vbk-gun-toggle .dot:after{content:"";position:absolute;top:2px;left:2px;width:11px;height:11px;border-radius:50%;background:#fff;transition:left .15s}',
    '.vbk-gun-toggle.on .dot{background:#10b981}.vbk-gun-toggle.on .dot:after{left:13px}',
    '#vbkPrintAnim{position:fixed;inset:0;z-index:2147483000;background:rgba(2,6,16,.72);display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:8vh}',
    '#vbkPrintAnim .pa-slot{width:min(320px,86vw);height:14px;border-radius:8px;background:#1e293b;border:1px solid rgba(255,255,255,.25);box-shadow:0 4px 14px rgba(0,0,0,.5);z-index:2}',
    '#vbkPrintAnim .pa-paper{width:min(300px,82vw);background:#fff;color:#111;font-family:ui-monospace,Menlo,monospace;font-size:12px;padding:14px 16px 20px;box-shadow:0 18px 40px rgba(0,0,0,.55);transform-origin:top center;animation:vbkPaperOut 1.6s ease-out forwards;max-height:62vh;overflow:hidden}',
    '@keyframes vbkPaperOut{from{transform:translateY(-96%)}to{transform:translateY(0)}}',
    '#vbkPrintAnim .pa-line{display:flex;justify-content:space-between;gap:8px;padding:2px 0}',
    '#vbkPrintAnim .pa-cap{margin-top:14px;color:#fff;font-weight:900;font-size:14px}',
    '@media (prefers-reduced-motion:reduce){#vbkPrintAnim .pa-paper{animation:none}}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---------- 1) Supermarket cart view in Barcode modal ---------- */
  var lastScannedName = '';
  function ensureSuperCart() {
    var modal = document.getElementById('vbkBarcodeModal');
    if (!modal) return null;
    var el = document.getElementById('vbkSuperCart');
    if (!el) {
      el = document.createElement('div');
      el.id = 'vbkSuperCart';
      el.className = 'hidden';
      var video = document.getElementById('vbkBarcodeVideo');
      if (video && video.parentNode) video.parentNode.insertBefore(el, video.nextSibling);
      else modal.appendChild(el);
    }
    return el;
  }
  function renderSuperCart() {
    var modal = document.getElementById('vbkBarcodeModal');
    if (!modal || modal.classList.contains('hidden')) return; /* no interval work when closed */
    var el = ensureSuperCart();
    if (!el) return;
    var open = true;
    var show = open && gunConnected();
    el.classList.toggle('hidden', !show);
    var video = document.getElementById('vbkBarcodeVideo');
    if (video) { video.style.maxHeight = show ? '110px' : ''; video.style.opacity = show ? '.55' : ''; }
    if (!show) return;
    var items = cart();
    var rows = items.map(function (it, i) {
      var last = lastScannedName && String(it.name) === lastScannedName;
      return '<tr class="' + (last ? 'sc-last' : '') + '"><td>' + esc(it.name) + '</td>' +
        '<td class="sc-num">' + esc(it.qty) + '</td>' +
        '<td class="sc-num">' + money(it.price) + '</td>' +
        '<td class="sc-num">' + money(lineAmt(it)) + '</td></tr>';
    }).join('');
    var sig = items.length + '|' + cartTotal() + '|' + lastScannedName + '|' +
      items.map(function (it) { return it.name + ':' + it.qty; }).join('|');
    if (el.__vbkSuperSig === sig) return; /* no 900ms DOM rewrite / observer churn */
    el.__vbkSuperSig = sig;
    el.innerHTML =
      '<div class="sc-head"><b style="color:#fff4cc">🛒 Supermarket Billing</b>' +
      '<span style="color:#6ee7b7;font-size:11px;font-weight:900">🟢 Barcode Machine Connected</span></div>' +
      (items.length
        ? '<table><thead><tr><th>Product</th><th class="sc-num">Qty</th><th class="sc-num">Rate</th><th class="sc-num">Amount</th></tr></thead><tbody>' + rows + '</tbody></table>'
        : '<div style="padding:22px;text-align:center;color:#94a3b8;font-weight:800">Scan a product with the barcode machine…</div>') +
      '<div class="sc-foot"><div><div style="color:#94a3b8;font-size:11px;font-weight:900">TOTAL • ' + items.length + ' items</div>' +
      '<div class="sc-total">' + money(cartTotal()) + '</div></div>' +
      '<button type="button" class="sc-go" id="vbkSuperGoBill">Go to Bill →</button></div>';
    var go = document.getElementById('vbkSuperGoBill');
    if (go) go.onclick = function () {
      if (typeof root.closeVbkBarcodeScanner === 'function') root.closeVbkBarcodeScanner();
      if (typeof root.v2OpenGoToBill === 'function') root.v2OpenGoToBill();
    };
    var lastRow = el.querySelector('tr.sc-last');
    if (lastRow && lastRow.scrollIntoView) lastRow.scrollIntoView({ block: 'nearest' });
  }
  root.vbkRenderSuperCart = renderSuperCart;
  setInterval(renderSuperCart, 900);

  /* track last scanned + refresh after any scan path */
  function hookScan() {
    if (typeof root.handleScannedBarcodeValue !== 'function' || root.handleScannedBarcodeValue.__vbkSuper) return;
    var orig = root.handleScannedBarcodeValue;
    var wrapped = function (code) {
      var before = cart().map(function (i) { return i.name + ':' + i.qty; }).join('|');
      var r = orig.apply(this, arguments);
      setTimeout(function () {
        var items = cart();
        if (items.length) {
          var changed = items.filter(function (i) { return before.indexOf(i.name + ':' + i.qty) === -1; });
          lastScannedName = (changed[0] || items[items.length - 1]).name;
        }
        renderSuperCart();
      }, 350);
      return r;
    };
    wrapped.__vbkSuper = true;
    root.handleScannedBarcodeValue = wrapped;
  }
  hookScan(); setInterval(hookScan, 2000);

  /* ---------- 2) Print animation ---------- */
  function showPrintAnimation(sale) {
    hidePrintAnimation();
    var items = (sale && sale.items) || cart();
    var total = sale ? sale.total : cartTotal();
    var shop = (root.currentUser && root.currentUser.shopName) || 'VBK STORE';
    var lines = items.map(function (it) {
      return '<div class="pa-line"><span>' + esc(it.name) + ' ×' + esc(it.qty) + '</span><span>' + money(lineAmt(it)) + '</span></div>';
    }).join('');
    var ov = document.createElement('div');
    ov.id = 'vbkPrintAnim';
    ov.innerHTML = '<div class="pa-slot"></div><div class="pa-paper">' +
      '<div style="text-align:center;font-weight:900;font-size:15px">' + esc(shop) + '</div>' +
      '<div style="text-align:center;color:#555;margin-bottom:8px">' + esc((sale && sale.id) || '') + '</div>' +
      lines +
      '<div class="pa-line" style="border-top:1px dashed #999;margin-top:8px;padding-top:8px;font-weight:900;font-size:14px"><span>TOTAL</span><span>' + money(total) + '</span></div>' +
      '<div style="text-align:center;margin-top:10px;color:#555">Thank you! Visit again 🙏</div></div>' +
      '<div class="pa-cap">🖨️ Printing…</div>';
    document.body.appendChild(ov);
    return ov;
  }
  function hidePrintAnimation() { var ov = document.getElementById('vbkPrintAnim'); if (ov) ov.remove(); }
  root.vbkPrintAnimation = showPrintAnimation;
  root.vbkHidePrintAnimation = hidePrintAnimation;

  function hookPrint() {
    if (typeof root.printBluetoothThermalReceipt !== 'function' || root.printBluetoothThermalReceipt.__vbkSuper) return;
    var orig = root.printBluetoothThermalReceipt;
    var wrapped = function () {
      var sale = root.lastGeneratedSaleObj || (root.currentUser && root.currentUser.sales && root.currentUser.sales[0]);
      showPrintAnimation(sale);
      var done = function () { setTimeout(hidePrintAnimation, 900); };
      var r;
      try { r = orig.apply(this, arguments); } catch (e) { done(); throw e; }
      if (r && typeof r.then === 'function') r.then(done, done); else done();
      return r;
    };
    wrapped.__vbkSuper = true;
    root.printBluetoothThermalReceipt = wrapped;
  }
  hookPrint(); setInterval(hookPrint, 2000);

  /* ---------- 3) Barcode Machine toggle: Manual + Voice ---------- */
  function toggleOn(mode) {
    if (mode === 'manual') return true; /* main: no toggle UI, background gun scan always ON */
    try { var v = localStorage.getItem('vbkGunToggle_' + mode); return v === null ? true : v === '1'; } catch (_) { return true; }
  }
  function setToggle(mode, on) {
    try { localStorage.setItem('vbkGunToggle_' + mode, on ? '1' : '0'); } catch (_) {}
    syncToggleUi();
  }
  root.vbkGunToggleOn = toggleOn;
  root.vbkSetGunToggle = setToggle;

  function makeToggle(mode) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'vbk-gun-toggle';
    b.setAttribute('data-vbk-gun-toggle', mode);
    b.title = 'Barcode Machine scans add to cart in this mode';
    b.innerHTML = '🔫 Barcode Machine <span class="dot"></span><span class="st"></span>';
    b.onclick = function () { setToggle(mode, !toggleOn(mode)); };
    return b;
  }
  function syncToggleUi() {
    document.querySelectorAll('[data-vbk-gun-toggle]').forEach(function (b) {
      var on = toggleOn(b.getAttribute('data-vbk-gun-toggle'));
      b.classList.toggle('on', on);
      var st = b.querySelector('.st'); if (st) st.textContent = on ? 'ON' : 'OFF';
    });
  }
  function injectToggles() {
    var bar = document.getElementById('vbkManualModeBar');
    if (bar) bar.querySelectorAll('[data-vbk-gun-toggle="manual"]').forEach(function(el){el.remove();});
    var vc = document.getElementById('vbkFullBillingAiModal');
    if (vc && !vc.querySelector('[data-vbk-gun-toggle="voice"]')) {
      var more = document.getElementById('fsAiMobileMoreBtn');
      var t = makeToggle('voice');
      if (more && more.parentNode) more.parentNode.insertBefore(t, more);
      else vc.insertBefore(t, vc.firstChild);
    }
    syncToggleUi();
  }
  injectToggles(); setInterval(injectToggles, 2000);

  /* Wedge listener for Manual/Voice when toggle ON (barcode modal has its
     own handling; editable fields never hijacked). */
  function currentToggleMode() {
    var bc = document.getElementById('vbkBarcodeModal');
    if (bc && !bc.classList.contains('hidden')) return null; /* scanner page handles */
    var vc = document.getElementById('vbkFullBillingAiModal');
    if (vc && !vc.classList.contains('hidden')) return 'voice';
    var billing = document.getElementById('simSec_billing');
    if (billing && billing.offsetParent !== null) return 'manual';
    return null;
  }
  var buf = '', lastKeyAt = 0;
  document.addEventListener('keydown', function (ev) {
    var mode = currentToggleMode();
    if (!mode || !toggleOn(mode)) { buf = ''; return; }
    var t = ev.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) { buf = ''; return; }
    var now = Date.now();
    if (ev.key === 'Enter') {
      var code = buf; buf = '';
      if (code.length >= 4 && typeof root.handleScannedBarcodeValue === 'function') {
        root.__vbkWedgeSeen = code;
        root.handleScannedBarcodeValue(code);
      }
      return;
    }
    if (ev.key && ev.key.length === 1) {
      if (now - lastKeyAt > 65) buf = '';
      buf += ev.key;
      lastKeyAt = now;
    }
  }, true);

  /* test hooks */
  root.__vbkSuperCartTest = { renderSuperCart: renderSuperCart, gunConnected: gunConnected, toggleOn: toggleOn, setToggle: setToggle, showPrintAnimation: showPrintAnimation, cartTotal: cartTotal };
})();
