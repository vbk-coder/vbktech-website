/* No side/floating Switch — remove any Switch pill floating at screen
   edge/top or outside a mode header. In-mode header Switch stays:
   Barcode, Photo, Loose, Voice. Main already has none. */
(function () {
  'use strict';
  if (window.__vbkNoSideSwitch) return;
  window.__vbkNoSideSwitch = true;
  var ALLOWED = '#vbkBarcodeModal,#vbkPhotoBillingModal,#simSec_loose,#vbkFullBillingAiModal';
  function clean() {
    document.querySelectorAll(
      '.vbk-ms-trigger,[data-vbk-ms-trigger],#vbkSideSwitch,#vbkFloatingSwitch,' +
      '.vbk-side-switch,.vbk-floating-switch,[data-vbk-side-switch]'
    ).forEach(function (el) {
      var inMode = el.closest && el.closest(ALLOWED);
      var pos = '';
      try { pos = getComputedStyle(el).position; } catch (e) {}
      var floating = pos === 'fixed' || pos === 'absolute' || pos === 'sticky';
      if (!inMode || floating || el.parentNode === document.body) el.remove();
    });
    /* legacy floating pills by label, outside mode headers */
    document.querySelectorAll('body > button,body > div > button').forEach(function (el) {
      if (/⇄\s*Switch/.test(el.textContent || '') && !(el.closest && el.closest(ALLOWED))) el.remove();
    });
  }
  clean();
  setInterval(clean, 900);
  var deb = null;
  try {
    new MutationObserver(function () {
      clearTimeout(deb); deb = setTimeout(clean, 250);
    }).observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
  window.vbkNoSideSwitchClean = clean;
})();
