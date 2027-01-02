/* Mode Switch — INSIDE each billing mode (not floating outside).
   A "⇄ Switch" button sits in every mode header/toolbar:
   Manual billing, Barcode modal, Photo modal, Loose section, Voice panel.
   Press -> fan of 5 modes (Manual, Barcode, Photo, Loose, Voice),
   current mode highlighted, drag finger to a mode and release to switch
   instantly; tap-to-select fallback; tap outside closes.
   One shared fan logic, multiple trigger buttons. */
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
    try { if (keep !== 'voice' && typeof stopFullBillingAiV62 === 'function' && visible('vbkFullBillingAiModal')) stopFullBillingAiV62(); } catch (e) {}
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

  var css = document.createElement('style');
  css.id = 'vbkModeSwitchCss';
  css.textContent = [
    /* duplicate top-level mode entry toggles/cards (switch replaces them) */
    '#vbkInstantScanCard button[onclick*="openVbkBarcodeScanner"],',
    '#vbkInstantScanCard button[onclick*="openPhotoBillingModal"]{display:none!important}',
    'button[onclick*="openFullBillingAiV62"],',
    'section button[onclick="openVbkBarcodeScanner()"],',
    'section button[onclick="openPhotoBillingModal()"]{display:none!important}',
    /* in-mode Switch trigger — same style in every mode header */
    '.vbk-ms-trigger{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;min-height:36px;',
    'padding:6px 12px;border-radius:12px;border:1.5px solid rgba(245,208,118,.65);',
    'background:linear-gradient(135deg,rgba(245,208,118,.22),rgba(20,184,166,.18));color:#fde68a;',
    'font-weight:900;font-size:12px;line-height:1;cursor:pointer;white-space:nowrap;touch-action:none;',
    '-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;',
    'transition:background .15s,transform .12s}',
    '.vbk-ms-trigger:active,.vbk-ms-trigger.open{background:linear-gradient(135deg,#f5d076,#d9a441);color:#1a1205;transform:scale(.96)}',
    '#vbkModeSwitchFan{position:fixed;inset:0;z-index:2147482999;background:rgba(2,6,16,.35);opacity:0;pointer-events:none;transition:opacity .16s}',
    '#vbkModeSwitchFan.open{opacity:1;pointer-events:auto}',
    '.vbk-ms-item{position:fixed;width:min(224px,calc(100vw - 16px));height:52px;border-radius:16px;border:1.5px solid rgba(255,255,255,.22);',
    'background:rgba(15,23,42,.96);color:#fff;font-weight:900;font-size:14px;display:flex;align-items:center;gap:8px;padding:0 14px;',
    'transform:translateY(-10px) scale(.85);opacity:0;transition:transform .2s cubic-bezier(.2,1.4,.4,1),opacity .16s,background .12s,border-color .12s;',
    'box-shadow:0 10px 28px rgba(0,0,0,.45);cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:none;box-sizing:border-box}',
    '#vbkModeSwitchFan.open .vbk-ms-item{transform:translateY(0) scale(1);opacity:1}',
    '.vbk-ms-item.hot{background:linear-gradient(135deg,#f5d076,#d9a441);color:#1a1205;border-color:#f5d076;transform:scale(1.07)!important}',
    '.vbk-ms-item.current{opacity:1!important;border:2px solid #f5d076;background:#1c1607;color:#fff4cc}',
    '.vbk-ms-item .tick{margin-left:auto;font-size:11px;color:#34d399}'
  ].join('');
  document.head.appendChild(css);

  var fan = null, open = false, dragging = false, hotId = null, items = [], moved = false, startX = 0, startY = 0, activeBtn = null;

  function layout(anchorBtn) {
    var cur = currentMode();
    fan.innerHTML = '';
    var r = anchorBtn ? anchorBtn.getBoundingClientRect() : { left: window.innerWidth - 150, right: window.innerWidth - 14, top: 60, bottom: 96 };
    var itemH = 52, gap = 10, totalH = MODES.length * itemH + (MODES.length - 1) * gap;
    var itemW = Math.min(224, window.innerWidth - 16);
    var left = Math.max(8, Math.min(r.right - itemW, window.innerWidth - itemW - 8));
    var top = r.bottom + 10;
    if (top + totalH > window.innerHeight - 10) top = Math.max(10, r.top - 10 - totalH);
    items = MODES.map(function (m, i) {
      var el = document.createElement('div');
      el.className = 'vbk-ms-item' + (m.id === cur ? ' current' : '');
      el.dataset.mode = m.id;
      el.style.left = left + 'px';
      el.style.top = (top + i * (itemH + gap)) + 'px';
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
  function openFan(btn) {
    activeBtn = btn;
    layout(btn);
    open = true;
    btn.classList.add('open');
    fan.classList.add('open');
  }
  function closeFan() {
    open = false; hotId = null;
    if (activeBtn) activeBtn.classList.remove('open');
    activeBtn = null;
    if (fan) fan.classList.remove('open');
  }
  function pick(id) {
    closeFan();
    if (id && id !== currentMode()) goMode(id);
  }
  function itemAt(x, y) {
    for (var i = 0; i < items.length; i++) {
      var r = items[i].getBoundingClientRect();
      if (x >= r.left - 16 && x <= r.right + 16 && y >= r.top - 5 && y <= r.bottom + 5) return items[i].dataset.mode;
    }
    return null;
  }

  function bindTrigger(btn) {
    if (btn.__vbkMsBound) return;
    btn.__vbkMsBound = true;
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      dragging = true; moved = false; startX = e.clientX; startY = e.clientY;
      try { btn.setPointerCapture(e.pointerId); } catch (err) {}
      if (!open || activeBtn !== btn) openFan(btn);
    });
    btn.addEventListener('pointermove', function (e) {
      if (!dragging || !open) return;
      if (Math.abs(e.clientY - startY) > 8 || Math.abs(e.clientX - startX) > 8) moved = true;
      setHot(itemAt(e.clientX, e.clientY));
    });
    btn.addEventListener('pointerup', function (e) {
      dragging = false;
      var id = itemAt(e.clientX, e.clientY) || hotId;
      if (moved && id) pick(id);
      /* plain tap: fan stays open for tap-to-select */
    });
    btn.addEventListener('pointercancel', function () { dragging = false; setHot(null); });
    btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); });
  }

  function makeTrigger(mode) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'vbk-ms-trigger';
    btn.dataset.vbkMsTrigger = mode;
    btn.title = 'Switch Mode';
    btn.setAttribute('aria-label', 'Switch Mode');
    btn.textContent = '⇄ Switch';
    bindTrigger(btn);
    return btn;
  }
  function hasTrigger(root, mode) {
    return !!(root && root.querySelector('[data-vbk-ms-trigger="' + mode + '"]'));
  }

  function injectTriggers() {
    ['vbkTglVoice','vbkTglManual','vbkTglBarcode','vbkTglPhoto','vbkTglPhotoLive'].forEach(function(id){var el=document.getElementById(id);if(el)el.remove();});
    /* Main screen: heading only — NO Switch / gun toggle on main.
       Switch stays inside Barcode/Photo/Loose/Voice modes. */
    var billing = document.getElementById('simSec_billing');
    if (billing) {
      var bar = document.getElementById('vbkManualModeBar');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'vbkManualModeBar';
        bar.innerHTML = '<span class="vbk-manual-heading">🧾 Manual Billing</span>';
        billing.insertBefore(bar, billing.firstChild);
      }
      bar.querySelectorAll('[data-vbk-ms-trigger],[data-vbk-gun-toggle]').forEach(function(el){el.remove();});
      if (!bar.querySelector('.vbk-manual-heading')) {
        bar.innerHTML = '<span class="vbk-manual-heading">🧾 Manual Billing</span>';
      }
    }
    /* Barcode modal header: before Exit button */
    var bc = document.getElementById('vbkBarcodeModal');
    if (bc && !hasTrigger(bc, 'barcode')) {
      var bcClose = bc.querySelector('button[onclick*="closeVbkBarcodeScanner"]');
      if (bcClose && bcClose.parentNode) bcClose.parentNode.insertBefore(makeTrigger('barcode'), bcClose);
    }
    /* Photo modal header: before ✕ button */
    var ph = document.getElementById('vbkPhotoBillingModal');
    if (ph && !hasTrigger(ph, 'photo')) {
      var phClose = ph.querySelector('button[onclick="closePhotoBillingModal()"]');
      if (phClose && phClose.parentNode) phClose.parentNode.insertBefore(makeTrigger('photo'), phClose);
    }
    /* Loose section header: loose-smart title row, else section top */
    var loose = document.getElementById('simSec_loose');
    if (loose && !hasTrigger(loose, 'loose')) {
      var pill = document.getElementById('vbkLooseScalePill');
      if (pill && pill.parentNode) pill.parentNode.appendChild(makeTrigger('loose'));
      else {
        var lbar = document.createElement('div');
        lbar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;max-width:100%';
        lbar.innerHTML = '<span style="font-weight:900;font-size:13px;color:#fff4cc;white-space:nowrap">⚖️ Loose Weight</span>';
        lbar.appendChild(makeTrigger('loose'));
        loose.insertBefore(lbar, loose.firstChild);
      }
    }
    /* Voice: Switch in exact place of removed Manual Entry toggle
       (studio-top second child). Remove toggle + any duplicate Switch. */
    var vc = document.getElementById('vbkFullBillingAiModal');
    if (vc) {
      var vt = document.getElementById('vbkTglVoice'); if (vt) vt.remove();
      var vtop = vc.querySelector('.vbk-fs-ai-studio-top');
      var vsw = vc.querySelector('[data-vbk-ms-trigger="voice"]');
      if (!vsw) vsw = makeTrigger('voice');
      vc.querySelectorAll('[data-vbk-ms-trigger="voice"]').forEach(function (el) { if (el !== vsw) el.remove(); });
      if (vtop && vsw.parentNode !== vtop) {
        if (vtop.children[1]) vtop.insertBefore(vsw, vtop.children[1]); else vtop.appendChild(vsw);
      }
      vsw.style.cssText += ';align-self:flex-start;margin:2px 0;min-height:44px';
    }
    /* Stocks & Billing fullscreen: no toggle buttons, one Switch only */
    var st = document.getElementById('vbkAllStocksFsModal');
    if (st) {
      var mt = document.getElementById('vbkTglManual'); if (mt) mt.remove();
      st.querySelectorAll('.vbk-mode-toggles').forEach(function (el) { el.remove(); });
      if (!hasTrigger(st, 'manual')) {
        var sbar = document.createElement('div');
        sbar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;min-width:0;max-width:100%';
        sbar.innerHTML = '<span style="font-weight:900;font-size:13px;color:#fff4cc;white-space:nowrap">🧾 Stocks &amp; Billing</span>';
        sbar.appendChild(makeTrigger('manual'));
        var host = st.querySelector(':scope > div') || st;
        host.insertBefore(sbar, host.firstChild);
      }
    }
  }
  window.vbkModeSwitchInject = injectTriggers;

  function build() {
    if (!document.getElementById('vbkModeSwitchFan')) {
      fan = document.createElement('div');
      fan.id = 'vbkModeSwitchFan';
      fan.setAttribute('aria-hidden', 'true');
      document.body.appendChild(fan);
      fan.addEventListener('pointerdown', function (e) {
        var id = itemAt(e.clientX, e.clientY);
        if (id) { e.preventDefault(); pick(id); }
        else closeFan();
      });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) closeFan(); });
    } else fan = document.getElementById('vbkModeSwitchFan');
    injectTriggers();
    /* Headers can re-render (loose-smart builds late) — re-inject if missing */
    var tries = 0;
    var iv = setInterval(function () {
      injectTriggers();
      if (++tries > 20) clearInterval(iv);
    }, 600);
    var deb = null;
    try {
      new MutationObserver(function () {
        clearTimeout(deb);
        deb = setTimeout(injectTriggers, 400);
      }).observe(document.body, { childList: true, subtree: false });
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
