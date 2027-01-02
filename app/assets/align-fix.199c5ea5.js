/* Alignment sweep + main-screen duplicate cleanup.
   Removes duplicate Switch/Barcode entries on main screen (Switch stays
   inside each billing mode header; Barcode via Switch fan).
   CSS-focused alignment fixes, no flow changes. */
(function () {
  'use strict';
  if (window.__vbkAlignFix) return;
  window.__vbkAlignFix = true;

  var css = document.createElement('style');
  css.id = 'vbkAlignFixCss';
  css.textContent = [
    /* ---- duplicate removal (main screen) ---- */
    '#vbkInstantScanCard{display:none!important}',
    /* quick-card Barcode/Photo entries duplicate Switch fan */
    '#simSec_billing button[onclick="openVbkBarcodeScanner()"],',
    '#simSec_billing button[onclick="openPhotoBillingModal()"]{display:none!important}',
    /* bottom-nav center scan orb duplicates Switch fan */
    '#royalBottomNav button[onclick="openVbkBarcodeScanner()"]{display:none!important}',
    /* ---- global alignment ---- */
    '*,*::before,*::after{box-sizing:border-box}',
    'html,body{max-width:100%;overflow-x:clip}',
    'img,video,canvas,svg{max-width:100%}',
    'section,main,header,footer{max-width:100%;min-width:0}',
    /* flex/grid children never push rows outside */
    '.flex>*{min-width:0}',
    '.grid>*{min-width:0}',
    'input,select,textarea{max-width:100%;min-width:0}',
    'button{max-width:100%}',
    /* header: wrap cleanly, equal tap heights */
    'header .flex{align-items:center}',
    /* mode toolbar row (Manual Billing + Switch + gun toggle) */
    '#vbkManualModeBar{display:flex!important;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;min-width:0;max-width:100%}',
    '#vbkManualModeBar>*{min-width:0}',
    '#vbkManualModeBar button{min-height:36px;display:inline-flex;align-items:center}',
    /* billing grid cards: equal height, no truncation overflow */
    '#simSec_billing .grid{align-items:stretch}',
    '#simSec_billing .grid>*{height:100%}',
    /* cart rows aligned */
    '#cartItemsList>*,#fsCartItemsList>*,#fsAiCartList>*{min-width:0;max-width:100%}',
    '#cartItemsList .flex,#fsCartItemsList .flex{align-items:center}',
    /* bottom nav: even columns, safe-area, no orb gap shift */
    '#royalBottomNav{max-width:100%;padding-bottom:env(safe-area-inset-bottom)}',
    '#royalBottomNav button{min-height:48px;min-width:0}',
    /* voice panel + loose: contained */
    '#vbkFsBillingAiModal,#fsBillingAiModal{max-width:100vw;overflow-x:clip}',
    /* cards: consistent radius/padding containment */
    '.rounded-2xl,.rounded-xl{max-width:100%}',
    /* small phones */
    '@media(max-width:430px){',
    '  #vbkManualModeBar{gap:6px}',
    '  #vbkManualModeBar button{font-size:12px;padding-left:10px;padding-right:10px}',
    '  #royalBottomNav button{font-size:10px}',
    '}',
    '@media(max-width:360px){',
    '  #vbkManualModeBar button{font-size:11px;min-height:34px}',
    '}',

    /* ---- PHONE 320-430: all modes ---- */
    '@media(min-width:320px) and (max-width:430px){',
    '  body{padding-bottom:calc(96px + env(safe-area-inset-bottom))}',
    '  #simSec_billing,#simSec_loose{padding-left:10px!important;padding-right:10px!important;max-width:100%}',
    '  #vbkBarcodeModal,#vbkPhotoBillingModal,#vbkFullBillingAiModal,#fsBillingAiModal{width:100%!important;max-width:100vw!important;overflow-x:clip}',
    '  #vbkBarcodeModal .flex,#vbkPhotoBillingModal .flex,#vbkFullBillingAiModal .flex,#fsBillingAiModal .flex,#simSec_loose .flex{flex-wrap:wrap;gap:6px;align-items:center}',
    '  #vbkBarcodeModal button,#vbkPhotoBillingModal button,#vbkFullBillingAiModal button,#fsBillingAiModal button,#simSec_loose button,#simSec_billing button{min-height:42px}',
    '  #vbkBarcodeModal input,#vbkPhotoBillingModal input,#vbkFullBillingAiModal input,#simSec_loose input,#simSec_billing input,#vbkBarcodeModal select,#simSec_loose select{min-height:44px;font-size:16px}',
    '  #vbkPhotoBillingModal .grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px}',
    '  #vbkPhotoBillingModal .grid>*{min-height:48px;display:flex;align-items:center;justify-content:center;text-align:center}',
    '  #simSec_billing .grid{gap:8px}',
    '  #cartItemsList{max-height:38vh}',
    '  #royalBottomNav{left:10px!important;right:10px!important;bottom:calc(10px + env(safe-area-inset-bottom))!important;max-width:calc(100vw - 20px)}',
    '  #royalBottomNav button{flex:1 1 0;min-height:52px;padding:4px 2px}',
    '  #vbkManualModeBar{padding:8px 0}',
    '  #vbkManualModeBar button{flex:1 1 auto;justify-content:center}',
    '  #simSec_loose [id^="vbkLooseMode_"]{flex:1 1 0;min-height:44px}',
    '  h1,h2,h3{overflow-wrap:anywhere}',
    '}',
    '@media(max-width:360px){',
    '  #simSec_billing .grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}',
    '  #vbkBarcodeModal button,#vbkPhotoBillingModal button{font-size:11px;padding-left:8px;padding-right:8px}',
    '}',
    /* tablet/desktop: content column contained, grids even */
    '@media(min-width:768px){',
    '  #simSec_billing{max-width:1280px;margin-left:auto;margin-right:auto}',
    '}'
  ].join('\n');
  document.head.appendChild(css);

  /* DOM cleanup: remove empty Instant Scan card + orb spacer keep nav even */
  function clean() {
    var card = document.getElementById('vbkInstantScanCard');
    if (card) card.remove();
    var nav = document.getElementById('royalBottomNav');
    if (nav) {
      var orb = nav.querySelector('button[onclick="openVbkBarcodeScanner()"]');
      if (orb) {
        var wrap = orb.parentElement;
        orb.remove();
        if (wrap && !wrap.querySelector('button')) wrap.remove();
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', clean);
  else clean();
  var tries = 0;
  var iv = setInterval(function () { clean(); if (++tries > 10) clearInterval(iv); }, 1000);
})();
