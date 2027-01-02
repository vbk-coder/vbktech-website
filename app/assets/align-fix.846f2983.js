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
