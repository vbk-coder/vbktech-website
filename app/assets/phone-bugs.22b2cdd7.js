/* Phone bugs: Voice alignment sweep, Photo/Barcode tabs restored,
   main-screen top duplicate Manual/Barcode tabs removed (Switch kept). */
(function () {
  'use strict';
  if (window.__vbkPhoneBugs) return;
  window.__vbkPhoneBugs = true;

  var css = document.createElement('style');
  css.id = 'vbkPhoneBugsCss';
  css.textContent = [
    /* main top: heading only, no Switch / Barcode Machine toggle */
    '#vbkManualModeBar{display:flex!important;justify-content:flex-start!important;align-items:center;width:100%;max-width:100%;min-width:0;min-height:44px;padding:6px 8px!important;box-sizing:border-box}',
    '#vbkManualModeBar .vbk-ms-trigger,#vbkManualModeBar [data-vbk-gun-toggle]{display:none!important}',
    /* restored cross tabs */
    '.vbk-cross-tab{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:44px;padding:6px 12px;border-radius:12px;border:1.5px solid rgba(56,189,248,.6);background:rgba(56,189,248,.16);color:#bae6fd;font-weight:900;font-size:12px;white-space:nowrap;cursor:pointer}',
    '.vbk-cross-tab:active{transform:scale(.96)}',
    /* VOICE phone alignment */
    '@media(max-width:430px){',
    ' #vbkFullBillingAiModal{width:100%!important;max-width:100vw!important;overflow-x:clip!important;box-sizing:border-box}',
    ' #vbkFullBillingAiModal *{box-sizing:border-box;min-width:0}',
    ' #vbkFullBillingAiModal .vbk-fs-ai-studio-top{width:100%;padding:8px 10px!important;overflow-x:clip}',
    ' #vbkFullBillingAiModal .vbk-voice-row1{display:flex!important;flex-wrap:nowrap!important;align-items:center!important;gap:6px!important;width:100%}',
    ' #vbkFullBillingAiModal .vbk-voice-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    ' #vbkVoiceExitBtn{flex:0 0 auto;min-height:44px!important;min-width:72px}',
    ' #vbkFullBillingAiModal .vbk-voice-row2{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:6px!important;width:100%}',
    ' #vbkFullBillingAiModal .vbk-voice-row2>button{min-height:44px!important;width:100%!important;font-size:11px!important;padding:4px 1px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    ' #vbkFullBillingAiModal [data-vbk-ms-trigger="voice"]{min-height:44px!important;align-self:stretch!important;margin:0!important;width:100%;justify-content:center}',
    ' #vbkVmodeFsWrap{display:grid!important;grid-template-columns:1fr 1fr!important;gap:6px!important;width:100%}',
    ' #vbkVmodeFsWrap>button{min-height:48px!important;width:100%}',
    ' #fsAiMicOrbBtn{width:56px!important;height:56px!important;margin:0 auto!important;display:flex!important;align-items:center;justify-content:center}',
    ' #fsAiLiveWords{width:100%;max-width:100%;overflow-wrap:break-word}',
    ' #fsAiCleanActionBar{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:6px!important;width:100%}',
    ' #fsAiCleanActionBar>button{min-height:44px!important;width:100%;padding:4px 1px!important;font-size:11px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    ' #fsAiMobSectionRow{display:grid!important;grid-template-columns:1fr 1fr!important;gap:6px!important;width:100%}',
    ' #fsAiMobSectionRow>button{min-height:44px!important;width:100%}',
    ' #fsAiCartList>*{max-width:100%;min-width:0}',
    ' #fsAiRightCartPane{width:100%;max-width:100%}',
    ' #fsAiRightCartPane .v2-gtb-btn{width:100%;min-height:50px}',
    ' #vbkBarcodeModal .vbk-cross-tab,#vbkPhotoBillingModal .vbk-cross-tab{min-height:44px}',
    '}',
    '@media(max-width:360px){#vbkVoiceExitBtn{min-width:64px;font-size:12px!important}.vbk-cross-tab{padding:6px 8px;font-size:11px}}'
  ].join('\n');
  document.head.appendChild(css);

  function cleanMainTop() {
    var bar = document.getElementById('vbkManualModeBar');
    if (!bar) return;
    /* remove Switch + Barcode Machine toggle from main; keep heading full.
       Background gun scan stays ON (no toggle UI on main). */
    Array.prototype.slice.call(bar.children).forEach(function (el) {
      if (!el.classList || !el.classList.contains('vbk-manual-heading')) el.remove();
    });
    if (!bar.querySelector('.vbk-manual-heading')) {
      bar.innerHTML = '<span class="vbk-manual-heading">🧾 Manual Billing</span>';
    }
  }

  function crossTab(label, mode) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'vbk-cross-tab';
    b.dataset.vbkCrossTab = mode;
    b.textContent = label;
    b.addEventListener('click', function () {
      if (typeof window.vbkModeSwitchGo === 'function') window.vbkModeSwitchGo(mode);
    });
    return b;
  }

  function restoreTabs() {
    var bc = document.getElementById('vbkBarcodeModal');
    if (bc && !bc.querySelector('[data-vbk-cross-tab="photo"]')) {
      var sw = bc.querySelector('[data-vbk-ms-trigger="barcode"]');
      var tab = crossTab('📸 Photo AI', 'photo');
      if (sw && sw.parentNode) sw.parentNode.insertBefore(tab, sw);
    }
    var ph = document.getElementById('vbkPhotoBillingModal');
    if (ph && !ph.querySelector('[data-vbk-cross-tab="barcode"]')) {
      var psw = ph.querySelector('[data-vbk-ms-trigger="photo"]');
      var ptab = crossTab('📷 Barcode', 'barcode');
      if (psw && psw.parentNode) psw.parentNode.insertBefore(ptab, psw);
    }
  }

  function run() { cleanMainTop(); restoreTabs(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  var tries = 0;
  var iv = setInterval(function () { run(); if (++tries > 25) clearInterval(iv); }, 600);
  window.vbkPhoneBugsFix = run;
})();
