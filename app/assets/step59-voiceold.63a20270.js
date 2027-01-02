/* Step59: train speed selector remove (normal one speed) + old voice mic instant.
   Voice root bug: openFullBillingAiV62 awaited mic-permission probe before
   starting, so press -> wait -> mic late/never on iPhone. Old behaviour:
   press mic -> screen open + mic listening instantly, words visible. */
(function () {
  'use strict';
  if (window.__step59VoiceOld) return;
  window.__step59VoiceOld = true;

  /* ---- train: one normal speed, no selector ---- */
  try { localStorage.removeItem('vbkTrainSpeed'); } catch (_) {}
  window.vbkTrainSpeedMode = 'normal';
  window.vbkTrainSpeedPx = function () { return 140; };
  window.vbkSetTrainSpeed = function () {
    window.vbkTrainSpeedMode = 'normal';
    try { localStorage.removeItem('vbkTrainSpeed'); } catch (_) {}
  };
  var style = document.createElement('style');
  style.textContent =
    '.vbk-train-speed,.vsmart-train-speed,[class*="train-speed"]{display:none!important}' +
    '#b2bTrainWrapSimple,#b2bTrainWrapAdvance{padding-bottom:14px!important}';
  document.head.appendChild(style);
  function hideSpeedPills() {
    document.querySelectorAll('button').forEach(function (b) {
      var t = (b.textContent || '').trim();
      if (/^(🐢\s*Slow|▶\s*Normal|⚡\s*Fast)$/.test(t)) {
        var pill = b.parentElement;
        if (pill && pill.children.length <= 3) pill.style.display = 'none';
        b.style.display = 'none';
      }
    });
  }

  /* step63: voice wake/probe wrappers removed - old flow */
  hideSpeedPills();
  setInterval(hideSpeedPills, 1500);
})();
