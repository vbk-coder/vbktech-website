/* Step95 Windows hang / train lag / tab-switch fix.
 * 1) Laptop/desktop backdrop-blur cap — Windows GPU hang kammi.
 * 2) Train wrapper contain + track will-change — repaint strip-kulla dhaan.
 * 3) Tab return-la cloud push burst coalesce (8s-ku oru vaati).
 * 4) Hidden tab-la decorative animation pause.
 * Refresh-login / one-device rule touch pannala. */
(function () {
  'use strict';
  if (window.__vbkStep95) return;
  window.__vbkStep95 = true;

  try {
    var st = document.createElement('style');
    st.id = 'vbk-step95-css';
    st.textContent =
      '@media (min-width:1024px){[class*="backdrop-blur"]{' +
      'backdrop-filter:blur(8px) saturate(1.1)!important;' +
      '-webkit-backdrop-filter:blur(8px) saturate(1.1)!important}}' +
      '#b2bTrainWrapSimple,#b2bTrainWrapAdvance{contain:layout paint}' +
      '#b2bTrainWrapSimple .b2b-train-track,#b2bTrainWrapAdvance .b2b-train-track{' +
      'will-change:transform;backface-visibility:hidden}' +
      'body.vbk95-hidden *{animation-play-state:paused!important}';
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}

  document.addEventListener('visibilitychange', function () {
    document.body.classList.toggle('vbk95-hidden', document.hidden);
    /* tab return: train oru vaati mattum re-check (sig same-na skip) */
    if (!document.hidden && typeof window.renderB2bLiveTrainTicker === 'function') {
      setTimeout(function () { try { window.renderB2bLiveTrainTicker(); } catch (_) {} }, 600);
    }
  });

  /* cloud push coalesce: visibility + online + interval onna vandhalum
     8 second-ku oru push dhaan; pending work lose aagadhu (trailing). */
  var lastPush = 0, trailing = null;
  function wrapPush() {
    var fn = window.vbkForceCloudPush;
    if (typeof fn !== 'function' || fn._vbk95) return;
    var wrapped = function () {
      var now = Date.now(), wait = 8000 - (now - lastPush);
      if (wait <= 0) { lastPush = now; return fn.apply(this, arguments); }
      if (!trailing) {
        var self = this, args = arguments;
        trailing = setTimeout(function () {
          trailing = null; lastPush = Date.now();
          try { fn.apply(self, args); } catch (_) {}
        }, wait);
      }
    };
    wrapped._vbk95 = true;
    window.vbkForceCloudPush = wrapped;
  }
  wrapPush();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrapPush);
  window.addEventListener('load', wrapPush);
  setTimeout(wrapPush, 3000);

  window.__vbkStep95Test = { version: 'step95' };
})();
