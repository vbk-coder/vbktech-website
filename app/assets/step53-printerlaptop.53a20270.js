/* Step 53 — Bill printer animation on laptop Paid (big, neat), mobile same.
   Root risk: animation only came from a 700ms sales watcher; on laptop the
   Paid flow (receipt/print dialog, modal repaint) can cover/expire the 1.9s
   overlay before it is seen, and 250px looked tiny on a laptop screen.
   Fix: hook the Paid functions directly, wait for the new sale, then show
   the animation (existing vbkPrintAnimation) with laptop-size CSS. */
(function () {
  'use strict';

  var style = document.createElement('style');
  style.id = 'vbkPrintAnim53Style';
  style.textContent =
    '#vbkPrintAnim{display:flex!important;visibility:visible!important;opacity:1!important;z-index:2147483000!important}' +
    '@media (min-width:900px){' +
    '#vbkPrintAnim .pa-printer{width:430px!important;max-width:90vw!important;height:64px!important;' +
    'font-size:18px!important;border-radius:18px 18px 8px 8px!important}' +
    '#vbkPrintAnim .pa-slot{width:390px!important;max-width:84vw!important;height:10px!important}' +
    '#vbkPrintAnim .pa-paper{width:390px!important;max-width:84vw!important;padding:18px 20px!important;' +
    'font-size:15px!important;border-radius:0 0 12px 12px!important}' +
    '#vbkPrintAnim .pa-cap{font-size:16px!important;padding:8px 22px!important;margin-top:16px!important}' +
    '}';
  document.head.appendChild(style);

  function currentUser() {
    try { return window.currentUser || null; } catch (_) { return null; }
  }
  function latestSale() {
    var u = currentUser();
    if (window.lastGeneratedSaleObj) return window.lastGeneratedSaleObj;
    return (u && Array.isArray(u.sales) && u.sales[0]) || null;
  }
  function saleKey(sale) {
    return sale ? String(sale.id != null ? sale.id : (sale.ts || '')) : '';
  }

  var shownKey = '';
  var shownAt = 0;
  function showFor(sale) {
    if (!sale || typeof window.vbkPrintAnimation !== 'function') return false;
    var key = saleKey(sale);
    if (key && key === shownKey && Date.now() - shownAt < 4000) return true;
    shownKey = key;
    shownAt = Date.now();
    window.vbkPrintAnimation(sale);
    /* Keep it visible a bit longer on laptop so the print dialog/modal
       repaint cannot make it expire unseen. Re-assert once if removed. */
    setTimeout(function () {
      if (!document.getElementById('vbkPrintAnim') &&
          typeof window.vbkPrintAnimation === 'function') {
        window.vbkPrintAnimation(sale);
      }
    }, 1200);
    setTimeout(function () {
      if (typeof window.vbkHidePrintAnimation === 'function') {
        window.vbkHidePrintAnimation();
      }
    }, 3000);
    return true;
  }

  /* After a Paid call, poll briefly for the newly created sale. */
  function watchForNewSale(beforeKey) {
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      var sale = latestSale();
      if (sale && saleKey(sale) && saleKey(sale) !== beforeKey) {
        clearInterval(timer);
        showFor(sale);
      } else if (tries >= 30) {
        clearInterval(timer);
      }
    }, 100);
  }

  var PAID_FNS = ['checkoutBill', 'confirmGoToBillPaid', 'confirmSplitPaymentCheckout'];
  function hookPaid() {
    PAID_FNS.forEach(function (name) {
      var fn = window[name];
      if (typeof fn !== 'function' || fn.__step53) return;
      var wrapped = function () {
        var beforeKey = saleKey(latestSale());
        var result = fn.apply(this, arguments);
        watchForNewSale(beforeKey);
        if (result && typeof result.then === 'function') {
          result.then(function () { watchForNewSale(beforeKey); }, function () {});
        }
        return result;
      };
      wrapped.__step53 = true;
      try { window[name] = wrapped; } catch (_) {}
    });
  }
  hookPaid();
  /* Functions may be (re)defined by later wrappers; keep hooks fresh. */
  setInterval(hookPaid, 1500);

  window.__step53Test = { showFor: showFor, hookPaid: hookPaid, saleKey: saleKey };
})();
