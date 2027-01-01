/* VBK search debounce + cashier stock guard (layered, load last)
   Product search inputs re-rendered the whole grid on every keystroke;
   with 1500+ products that janks typing. Capture the input event,
   stop the inline oninput, and run the same render once after 180ms. */
(function () {
  'use strict';
  var RENDERERS = {
    simpleSearch: function () {
      if (typeof window.renderSimpleProducts === 'function') window.renderSimpleProducts();
      if (typeof window.toggleSimpleSearchResults === 'function') window.toggleSimpleSearchResults();
    },
    simStockSearch: function () { if (typeof window.renderSimpleAllStocks === 'function') window.renderSimpleAllStocks(); },
    advOwnerSearch: function () { if (typeof window.renderProStocks === 'function') window.renderProStocks(); },
    pin30SearchInp: function () { if (typeof window.renderTop30PinManagerList === 'function') window.renderTop30PinManagerList(); },
    fsStockSearchInp: function () { if (typeof window.renderFsAllStocksGrid === 'function') window.renderFsAllStocksGrid(); },
    fsAiStockSearchInp: function () { if (typeof window.renderFsAiLeftStockBrowser === 'function') window.renderFsAiLeftStockBrowser(); },
    fsPbSimilarSearchInp: function (el) { if (typeof window.vbkRenderPhotoSimilarStrip === 'function') window.vbkRenderPhotoSimilarStrip(el.value); },
    dailyRateSearchInp: function () { if (typeof window.renderDailyRateList === 'function') window.renderDailyRateList(); }
  };
  var timers = {};
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!el || !el.id || !RENDERERS[el.id]) return;
    e.stopPropagation();
    clearTimeout(timers[el.id]);
    timers[el.id] = setTimeout(function () {
      try { RENDERERS[el.id](el); } catch (err) { /* render errors surface via error log */ }
    }, el.id === 'simpleSearch' ? 100 : 180);
  }, true);

  /* Cashier = view-only stock. Tiles already hide buy price / qty controls;
     guard the functions too so no other surface can mutate stock. */
  function isCashier() {
    return document.body && (document.body.classList.contains('v2-role-cashier') ||
      document.body.classList.contains('vbk-cashier-mode'));
  }
  var GUARDED = ['advAdjustStock', 'v76StockQty', 'vbkStockQty', 'deleteStockProduct', 'openEditStockModal'];
  function wrapGuards() {
    GUARDED.forEach(function (name) {
      var fn = window[name];
      if (typeof fn !== 'function' || fn.__vbkCashierGuarded) return;
      var wrapped = function () {
        if (isCashier()) {
          if (typeof window.showToast === 'function') window.showToast('View-only stock access for Cashier', 'error');
          else alert('View-only stock access for Cashier');
          return;
        }
        return fn.apply(this, arguments);
      };
      wrapped.__vbkCashierGuarded = true;
      window[name] = wrapped;
    });
  }
  wrapGuards();
  document.addEventListener('DOMContentLoaded', wrapGuards);
  var tries = 0;
  var iv = setInterval(function () {
    wrapGuards();
    if (++tries > 20) clearInterval(iv);
  }, 1500);
})();
