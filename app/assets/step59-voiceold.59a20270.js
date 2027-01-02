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

  /* ---- voice: instant open + mic start, no permission wait ---- */
  if (typeof window.__v183EnsureMicPermission === 'function' &&
      !window.__v183EnsureMicPermission._step59) {
    var origEnsure = window.__v183EnsureMicPermission;
    var fastEnsure = function () {
      /* fire-and-forget: never block mic start on the probe */
      try { var p = origEnsure(false); if (p && p.catch) p.catch(function () {}); } catch (_) {}
      return Promise.resolve(true);
    };
    fastEnsure._step59 = true;
    window.__v183EnsureMicPermission = fastEnsure;
  }
  function showWords() {
    var section = document.getElementById('fsAiLiveSectionMob');
    if (section) { section.classList.add('is-open'); section.classList.remove('hidden'); section.style.display = 'flex'; }
    var live = document.getElementById('fsAiLiveWords');
    if (live) {
      live.classList.remove('hidden'); live.style.display = 'block';
      if (!live.textContent.trim()) live.textContent = '🎤 Speak — your words appear here';
    }
  }
  var lastPress = 0;
  document.addEventListener('pointerdown', function (ev) {
    var t = ev.target && ev.target.closest
      ? ev.target.closest('[onclick*="openFullBillingAiV62"],[onclick*="toggleBillingAiStart"],#vbkCenterMicOrb,#btnBillingAiStart')
      : null;
    if (!t) return;
    var now = Date.now();
    if (now - lastPress < 600) return; /* double-fire guard, step49 click suppress stays */
    lastPress = now;
    var modal = document.getElementById('vbkFullBillingAiModal');
    if (modal) { modal.classList.remove('hidden'); modal.style.display = 'flex'; }
    showWords();
    /* wake mic in same gesture if opener already ran / modal was open */
    setTimeout(function () {
      try {
        if (typeof window.vbkWakeMicInstantly === 'function' &&
            modal && !modal.classList.contains('hidden') &&
            !window.isListening && !window.continuousVoiceActive) {
          window.vbkWakeMicInstantly();
        }
      } catch (_) {}
      showWords();
    }, 350);
  }, true);

  hideSpeedPills();
  setInterval(hideSpeedPills, 1500);
})();
