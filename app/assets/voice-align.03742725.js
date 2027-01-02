/* Voice exit visibility + ALL modes phone alignment (320-430 first).
   CSS/markup only; handlers preserved. Exit = stopFullBillingAiV62(). */
(function () {
  'use strict';
  if (window.__vbkVoiceAlign) return;
  window.__vbkVoiceAlign = true;

  var css = document.createElement('style');
  css.id = 'vbkVoiceAlignCss';
  css.textContent = [
    /* ---------- VOICE header: two neat rows, Exit always visible ---------- */
    '#vbkFullBillingAiModal .vbk-voice-head{display:flex!important;flex-direction:column!important;gap:6px!important;width:100%;min-width:0}',
    '#vbkFullBillingAiModal .vbk-voice-row1{display:flex!important;align-items:center!important;gap:6px!important;flex-wrap:nowrap!important;width:100%;min-width:0}',
    '#vbkFullBillingAiModal .vbk-voice-row1 .vbk-voice-title{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:6px}',
    '#vbkFullBillingAiModal .vbk-voice-row2{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:6px!important;width:100%}',
    '#vbkFullBillingAiModal .vbk-voice-row2>button{width:100%!important;min-height:44px!important;display:inline-flex!important;align-items:center;justify-content:center;padding:4px 2px!important;font-size:11px!important}',
    '#vbkVoiceExitBtn{flex:0 0 auto!important;min-height:44px!important;min-width:76px;padding:6px 12px!important;border-radius:12px;background:#e11d48!important;color:#fff!important;font-weight:900;font-size:13px!important;white-space:nowrap;box-shadow:0 4px 14px rgba(225,29,72,.45)}',
    '#vbkFullBillingAiModal .vbk-ms-trigger{flex:0 0 auto!important;min-height:44px!important;display:inline-flex!important;align-items:center;justify-content:center}',
    /* voice body */
    '#vbkVmodeFsWrap{display:grid!important;grid-template-columns:1fr 1fr!important;gap:6px!important;width:100%}',
    '#vbkVmodeFsWrap>button{min-height:48px!important;height:100%;display:flex!important;flex-direction:column;align-items:center;justify-content:center}',
    '#fsAiLiveSectionMob .flex{flex-wrap:nowrap!important}',
    '#fsAiMicOrbBtn{width:52px!important;height:52px!important;margin:0 auto}',
    '#fsAiLiveWords{width:100%;text-align:left}',
    '#fsAiMicStateBadge,#fsAiStockCountHint{min-height:22px;display:inline-flex!important;align-items:center}',
    '#fsAiMobSectionRow{display:grid!important;grid-template-columns:1fr 1fr!important;gap:6px!important}',
    '#fsAiMobSectionRow>button{min-height:44px!important;width:100%}',
    '#fsAiCleanActionBar{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:6px!important}',
    '#fsAiCleanActionBar>button{min-height:44px!important;width:100%;padding:4px 1px!important}',
    '#fsAiCartList>*{min-width:0;max-width:100%}',
    '#fsAiRightCartPane .v2-gtb-btn{width:100%;min-height:50px}',
    '#fsAiSideNotifs{position:relative;z-index:1}',
    /* Rate label/dropdown gap */
    '.v2-rate-sel{flex:1 1 auto;min-width:0;max-width:220px;min-height:40px}',
    /* ---------- MANUAL ---------- */
    '#modeToggleTrack{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:4px!important;width:100%}',
    '#modeToggleTrack>button{min-width:0!important;padding:8px 2px!important;font-size:11px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-height:40px}',
    '#vbkManualModeBar{display:grid!important;grid-template-columns:1fr auto auto!important;align-items:center!important;gap:6px!important;width:100%}',
    '#vbkManualModeBar>button{min-height:44px!important}',
    '#simSec_billing{scroll-margin-top:120px}',
    '[class*="sticky"]{scroll-margin-top:110px}',
    /* Switch fan uniform */
    '.vbk-ms-item{min-height:52px!important;height:52px!important;display:flex!important;align-items:center;gap:8px;width:100%}',
    '.vbk-ms-item .vbk-ms-now,.vbk-ms-now{font-size:10px!important;margin-left:auto}',
    /* ---------- BARCODE ---------- */
    '#vbkBarcodeModal button{min-height:44px}',
    '#vbkBarcodeModal .flex{flex-wrap:wrap;gap:6px;align-items:center}',
    '#vbkBarcodeModal video,#vbkBarcodeModal canvas{width:100%!important;max-width:100%}',
    '#barcodeCamStatus{min-height:0!important;line-height:1.25}',
    /* ---------- PHOTO ---------- */
    '#vbkPhotoBillingModal button{min-height:44px}',
    '#vbkPhotoBillingModal .vbk-ms-trigger{min-height:44px!important}',
    /* ---------- LOOSE ---------- */
    '#simSec_loose{align-items:flex-start!important}',
    '#simSec_loose .flex{flex-wrap:wrap;gap:6px;align-items:center}',
    /* ---------- PHONE ---------- */
    '@media(max-width:430px){',
    ' #vbkFullBillingAiModal .vbk-fs-ai-studio-top{padding:8px 10px!important}',
    ' #vbkBarcodeModal,#vbkPhotoBillingModal{width:100%!important;max-width:100vw!important;overflow-x:clip}',
    ' #vbkBarcodeModal [onclick*="Upload"],#vbkBarcodeModal [onclick*="upload"]{flex:1 1 100%!important;width:100%!important}',
    ' #simSec_billing,#simSec_loose{padding-top:8px!important}',
    '}',
    '@media(max-width:360px){#vbkVoiceExitBtn{min-width:68px;font-size:12px!important}#modeToggleTrack>button{font-size:10px!important}}'
  ].join('\n');
  document.head.appendChild(css);

  function restructureVoiceHeader() {
    var modal = document.getElementById('vbkFullBillingAiModal');
    if (!modal) return;
    var top = modal.querySelector('.vbk-fs-ai-studio-top');
    if (!top) return;
    var head = top.children[0];
    if (!head) return;
    // Exit button: existing Stop (onclick stopFullBillingAiV62) -> clear ✕ Exit
    var exit = document.getElementById('vbkVoiceExitBtn');
    if (!exit) {
      exit = modal.querySelector('button[onclick="stopFullBillingAiV62()"]');
      if (exit) { exit.id = 'vbkVoiceExitBtn'; exit.textContent = '✕ Exit'; exit.setAttribute('aria-label', 'Exit Voice Billing'); }
    }
    if (head.classList.contains('vbk-voice-head')) {
      // Switch stays in removed Manual Entry toggle place (studio-top[1]);
      // only remove duplicates / Manual toggle, never move Switch to header.
      var vt=document.getElementById('vbkTglVoice'); if(vt)vt.remove();
      var sws=modal.querySelectorAll('[data-vbk-ms-trigger="voice"]');
      sws.forEach(function(el,i){if(i>0)el.remove();});
      return;
    }
    var titleBox = head.children[0];
    var btnBox = head.children[1];
    if (!titleBox || !btnBox) return;
    head.classList.add('vbk-voice-head');
    titleBox.classList.add('vbk-voice-title');
    var row1 = document.createElement('div'); row1.className = 'vbk-voice-row1';
    var row2 = document.createElement('div'); row2.className = 'vbk-voice-row2';
    row1.appendChild(titleBox);
    /* Switch NOT in header row: mode-switch places it where Manual toggle was */
    if (exit) row1.appendChild(exit);
    // remaining buttons (More/Pause/Lang/Offline/Read) -> row2 equal grid
    while (btnBox.firstChild) row2.appendChild(btnBox.firstChild);
    btnBox.remove();
    head.appendChild(row1);
    head.appendChild(row2);
  }

  function init() { restructureVoiceHeader(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  var tries = 0;
  var iv = setInterval(function () { restructureVoiceHeader(); if (++tries > 20) clearInterval(iv); }, 700);
  window.vbkVoiceAlignFix = restructureVoiceHeader;
})();
