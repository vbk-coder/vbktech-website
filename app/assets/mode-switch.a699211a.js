/* Mode Switch — one floating button in all modes.
   Press -> fan of 5 modes (Manual, Barcode, Photo, Loose, Voice),
   current mode highlighted, drag finger to a mode and release to switch
   instantly; tap-to-select fallback; tap outside closes.
   Placed mid-right edge, semi-transparent, above bottom nav, away from
   cart/Add buttons so it is not touched by accident. */
(function () {
  'use strict';
  if (window.__vbkModeSwitch) return;
  window.__vbkModeSwitch = true;

  var MODES = [
    { id: 'manual',  label: 'Manual',  icon: '🧾' },
    { id: 'barcode', label: 'Barcode', icon: '📷' },
    { id: 'photo',   label: 'Photo',   icon: '📸' },
    { id: 'loose',   label: 'Loose',   icon: '⚖️' },
    { id: 'voice',   label: 'Voice',   icon: '🎙️' }
  ];

  function visible(id) {
    var el = document.getElementById(id);
    return !!(el && !el.classList.contains('hidden') && el.offsetParent !== null || (el && !el.classList.contains('hidden') && getComputedStyle(el).display !== 'none'));
  }
  function currentMode() {
    if (visible('vbkBarcodeModal')) return 'barcode';
    if (visible('vbkPhotoBillingModal') || visible('vbkFullPhotoLiveModalV73')) return 'photo';
    if (visible('vbkFullBillingAiModal')) return 'voice';
    var loose = document.getElementById('simSec_loose');
    if (loose && !loose.classList.contains('hidden')) return 'loose';
    return 'manual';
  }
  function closeModalsExcept(keep) {
    try { if (keep !== 'barcode' && typeof closeVbkBarcodeScanner === 'function') closeVbkBarcodeScanner(); } catch (e) {}
    try { if (keep !== 'photo' && typeof closePhotoBillingModal === 'function') closePhotoBillingModal(); } catch (e) {}
  }
  function goMode(id) {
    closeModalsExcept(id);
    if (id === 'manual') {
      if (typeof setAppMode === 'function') setAppMode('simple');
      if (typeof setSimpleTab === 'function') setSimpleTab('billing');
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else if (id === 'loose') {
      if (typeof setAppMode === 'function') setAppMode('simple');
      if (typeof setSimpleTab === 'function') setSimpleTab('loose');
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else if (id === 'barcode') {
      if (typeof openVbkBarcodeScanner === 'function') openVbkBarcodeScanner();
    } else if (id === 'photo') {
      if (typeof openPhotoBillingModal === 'function') openPhotoBillingModal();
    } else if (id === 'voice') {
      if (typeof openFullBillingAiV62 === 'function') openFullBillingAiV62();
      else {
        if (typeof setAppMode === 'function') setAppMode('simple');
        if (typeof setSimpleTab === 'function') setSimpleTab('billing');
        var hero = document.getElementById('billingAiHeroStage');
        if (hero) hero.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    }
  }
  window.vbkModeSwitchGo = goMode;
  window.vbkModeSwitchCurrent = currentMode;
  window.vbkModeSwitchModes = MODES;

  /* Remove duplicate top-level mode entry toggles/cards (switch replaces them).
     Kept: VM/VAUTO voice sub-toggle, loose Voice/Manual/Stock sub-toggle,
     Simple/Advance toggle (different axis), simple tab rail (Stocks/Exp/Profit). */
  var css = document.createElement('style');
  css.id = 'vbkModeSwitchCss';
  css.textContent = [
    /* Instant Scan card: barcode/photo mode buttons duplicated by switch */
    '#vbkInstantScanCard button[onclick*="openVbkBarcodeScanner"],',
    '#vbkInstantScanCard button[onclick*="openPhotoBillingModal"]{display:none!important}',
    /* top quick cards: Billing AI / Barcode / Photo mode entries */
    'button[onclick*="openFullBillingAiV62"],',
    'section button[onclick="openVbkBarcodeScanner()"],',
    'section button[onclick="openPhotoBillingModal()"]{display:none!important}',
    '#vbkModeSwitchBtn{position:fixed;right:0;top:46%;transform:translateY(-50%);z-index:2147483000;',
    'width:34px;height:64px;border-radius:14px 0 0 14px;border:1px solid rgba(245,208,118,.55);border-right:none;',
    'background:rgba(15,23,42,.55);color:#f5d076;font-size:17px;opacity:.55;touch-action:none;',
    'display:flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent;',
    'transition:opacity .18s,background .18s;user-select:none;-webkit-user-select:none}',
    '#vbkModeSwitchBtn:active,#vbkModeSwitchBtn.open{opacity:1;background:rgba(15,23,42,.92)}',
    '#vbkModeSwitchFan{position:fixed;inset:0;z-index:2147482999;background:rgba(2,6,16,.35);opacity:0;pointer-events:none;transition:opacity .16s}',
    '#vbkModeSwitchFan.open{opacity:1;pointer-events:auto}',
    '.vbk-ms-item{position:fixed;right:44px;width:118px;height:52px;border-radius:16px;border:1.5px solid rgba(255,255,255,.22);',
    'background:rgba(15,23,42,.94);color:#fff;font-weight:900;font-size:14px;display:flex;align-items:center;gap:8px;padding:0 14px;',
    'transform:translateX(26px) scale(.8);opacity:0;transition:transform .2s cubic-bezier(.2,1.4,.4,1),opacity .16s,background .12s,border-color .12s;',
    'box-shadow:0 10px 28px rgba(0,0,0,.45);cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:none}',
    '#vbkModeSwitchFan.open .vbk-ms-item{transform:translateX(0) scale(1);opacity:1}',
    '.vbk-ms-item.hot{background:linear-gradient(135deg,#f5d076,#d9a441);color:#1a1205;border-color:#f5d076;transform:translateX(-8px) scale(1.07)!important}',
    '.vbk-ms-item.current{opacity:.45!important;border-style:dashed}',
    '.vbk-ms-item .tick{margin-left:auto;font-size:11px;color:#34d399}'
  ].join('');
  document.head.appendChild(css);

  function build() {
    if (document.getElementById('vbkModeSwitchBtn')) return;
    var fan = document.createElement('div');
    fan.id = 'vbkModeSwitchFan';
    fan.setAttribute('aria-hidden', 'true');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'vbkModeSwitchBtn';
    btn.title = 'Switch Mode';
    btn.setAttribute('aria-label', 'Switch Mode');
    btn.textContent = '⇄';
    document.body.appendChild(fan);
    document.body.appendChild(btn);

    var open = false, dragging = false, hotId = null, items = [], startY = 0, moved = false;

    function layout() {
      var cur = currentMode();
      fan.innerHTML = '';
      items = MODES.map(function (m, i) {
        var el = document.createElement('div');
        el.className = 'vbk-ms-item' + (m.id === cur ? ' current' : '');
        el.dataset.mode = m.id;
        el.style.top = 'calc(46% + ' + ((i - 2) * 62) + 'px)';
        el.style.transitionDelay = (i * 28) + 'ms';
        el.innerHTML = '<span>' + m.icon + '</span><span>' + m.label + '</span>' +
          (m.id === cur ? '<span class="tick">● Now</span>' : '');
        fan.appendChild(el);
        return el;
      });
    }
    function setHot(id) {
      hotId = id;
      items.forEach(function (el) { el.classList.toggle('hot', el.dataset.mode === id); });
    }
    function openFan() { layout(); open = true; btn.classList.add('open'); fan.classList.add('open'); }
    function closeFan() { open = false; hotId = null; btn.classList.remove('open'); fan.classList.remove('open'); }
    function pick(id) {
      closeFan();
      if (id && id !== currentMode()) goMode(id);
    }
    function itemAt(x, y) {
      for (var i = 0; i < items.length; i++) {
        var r = items[i].getBoundingClientRect();
        if (x >= r.left - 14 && x <= r.right + 30 && y >= r.top - 6 && y <= r.bottom + 6) return items[i].dataset.mode;
      }
      return null;
    }

    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      dragging = true; moved = false; startY = e.clientY;
      try { btn.setPointerCapture(e.pointerId); } catch (err) {}
      if (!open) openFan();
    });
    btn.addEventListener('pointermove', function (e) {
      if (!dragging || !open) return;
      if (Math.abs(e.clientY - startY) > 8 || e.clientX < window.innerWidth - 60) moved = true;
      setHot(itemAt(e.clientX, e.clientY));
    });
    btn.addEventListener('pointerup', function (e) {
      dragging = false;
      var id = itemAt(e.clientX, e.clientY) || hotId;
      if (moved && id) pick(id);
      /* plain tap: fan stays open for tap-to-select */
    });
    btn.addEventListener('pointercancel', function () { dragging = false; setHot(null); });

    fan.addEventListener('pointerdown', function (e) {
      var id = itemAt(e.clientX, e.clientY);
      if (id) { e.preventDefault(); pick(id); }
      else closeFan();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) closeFan(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
