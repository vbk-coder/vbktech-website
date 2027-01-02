/* Step 48 smooth fix — lag kammi, feature break illa.
 * Loaded first in <head> so wrappers catch every later interval/observer.
 * 1) Hidden tab: short intervals skip work (tries burn aagadhu);
 *    long sync intervals (>=20s) pazhaya mariye odum.
 * 2) Reconcile loops 300-999ms -> 1000ms floor (voice/barcode fast
 *    loops <300ms untouched).
 * 3) MutationObserver callbacks coalesce to one per frame — big render
 *    time la 10 DOM scan-ku badhil 1 scan.
 * 4) Phone (coarse pointer) backdrop blur cap — GPU load kammi.
 * 5) Pudhu images lazy + async decode (auth/logo untouched). */
(function () {
  'use strict';
  if (window.__vbkSmooth48) return;
  window.__vbkSmooth48 = true;

  /* ---- 1+2: setInterval guard ---- */
  var nativeSetInterval = window.setInterval;
  window.setInterval = function (fn, delay) {
    if (typeof fn !== 'function') {
      return nativeSetInterval.apply(window, arguments);
    }
    var d = Number(delay) || 0;
    var eff = (d >= 300 && d < 1000) ? 1000 : d;
    var args = Array.prototype.slice.call(arguments, 2);
    var wrapped = function () {
      if (document.hidden && eff < 20000) return; /* hidden: work skip */
      return fn.apply(this, args);
    };
    return nativeSetInterval.call(window, wrapped, eff);
  };

  /* ---- 3: MutationObserver frame coalescing ---- */
  var NativeMO = window.MutationObserver;
  if (NativeMO) {
    var pendingFlush = [];
    function flushPending() {
      /* step95: tab return-la ella observer-um ore frame-la odina
         Windows hang aagum — 4-4-a frame frame-a flush. */
      var list = pendingFlush.splice(0, 4);
      list.forEach(function (p) { p(); });
      if (pendingFlush.length) requestAnimationFrame(flushPending);
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && pendingFlush.length) {
        requestAnimationFrame(flushPending);
      }
    });
    function WrappedMO(callback) {
      var queued = null;
      var scheduled = false;
      var observer = new NativeMO(function (records) {
        queued = queued ? queued.concat(records) : records.slice();
        if (scheduled) return;
        scheduled = true;
        var deliver = function () {
          scheduled = false;
          var recs = queued;
          queued = null;
          if (recs && recs.length) callback.call(observer, recs, observer);
        };
        if (document.hidden) pendingFlush.push(deliver);
        else requestAnimationFrame(deliver);
      });
      return observer;
    }
    WrappedMO.prototype = NativeMO.prototype;
    window.MutationObserver = WrappedMO;
  }

  /* ---- 4: phone blur cap + scroll smoothness ---- */
  try {
    var st = document.createElement('style');
    st.id = 'vbk-smooth48-css';
    st.textContent =
      '@media (pointer:coarse){[class*="backdrop-blur"]{' +
      'backdrop-filter:blur(6px) saturate(1.15)!important;' +
      '-webkit-backdrop-filter:blur(6px) saturate(1.15)!important}}' +
      '.overflow-y-auto,.overflow-auto,.overflow-x-auto{' +
      '-webkit-overflow-scrolling:touch}';
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}

  /* ---- 5: lazy images added later ---- */
  function polishImg(img) {
    try {
      if (!img || img.tagName !== 'IMG') return;
      if (img.closest && img.closest('#authScreen')) return;
      if (img.classList && img.classList.contains('v108-logo')) return;
      if (!img.getAttribute('loading')) img.loading = 'lazy';
      img.decoding = 'async';
    } catch (e) {}
  }
  function bootImages() {
    try {
      document.querySelectorAll('img').forEach(polishImg);
      var mo = new MutationObserver(function (records) {
        records.forEach(function (r) {
          r.addedNodes && r.addedNodes.forEach(function (n) {
            if (!n || n.nodeType !== 1) return;
            if (n.tagName === 'IMG') polishImg(n);
            else if (n.querySelectorAll) n.querySelectorAll('img').forEach(polishImg);
          });
        });
      });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootImages);
  } else {
    bootImages();
  }

  window.__vbkSmooth48Test = { version: 'smooth95' };
})();
