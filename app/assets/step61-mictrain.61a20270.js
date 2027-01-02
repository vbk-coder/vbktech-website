/* Step61: mic "microphone blocked" false alert + train fly final fix.
   MIC root cause (old working mic varala):
   - iPhone voice engine (vbkCreateIosContinuousMic / LiveMic) itself
     uses getUserMedia. Step49 blocked audio-only getUserMedia while
     the voice modal is open (to stop the recorder fallback seizing
     the mic from SpeechRecognition) — that blocks the PRIMARY iPhone
     engine too -> NotAllowedError -> "microphone blocked".
   - Step59 permission probe fire-and-forget getUserMedia raced the
     real mic start and seized the mic first on phone.
   Fix (old flow): press mic -> screen open -> engine getUserMedia
   directly, no probe, no block. Native getUserMedia restored from a
   same-origin iframe (step49 wrapper closure cannot be unwrapped).
   Permission prompt then comes from the real engine inside the tap.
   False blocked banner/alert: delayed + cancelled if mic goes live;
   real denial shows non-blocking guidance, never an alert box.
   TRAIN: track pinned absolute bottom:12px (wheels sink 2px into
   rail top at 14px = grounded, no air gap), rail/platform exact,
   bob/tilt/shadow-lift killed ID-scoped, contact shadow under wheels. */
(function () {
  'use strict';
  if (window.__step61MicTrain) return;
  window.__step61MicTrain = true;

  /* ---------- MIC 1: no permission probe, ever ---------- */
  window.__v183EnsureMicPermission = function () { return Promise.resolve(true); };
  window.__v183EnsureMicPermission._step61 = true;

  /* ---------- MIC 2: restore native getUserMedia ---------- */
  var nativeGum = null;
  try {
    var fr = document.createElement('iframe');
    fr.style.display = 'none';
    fr.setAttribute('aria-hidden', 'true');
    (document.body || document.documentElement).appendChild(fr);
    var iw = fr.contentWindow;
    if (iw && iw.navigator && iw.navigator.mediaDevices &&
        typeof iw.navigator.mediaDevices.getUserMedia === 'function') {
      nativeGum = iw.navigator.mediaDevices.getUserMedia.bind(iw.navigator.mediaDevices);
    }
    /* keep iframe alive: bound native fn needs its realm */
    window.__step61MicFrame = fr;
  } catch (_) { nativeGum = null; }
  if (nativeGum && navigator.mediaDevices) {
    navigator.mediaDevices.getUserMedia = function (constraints) {
      return nativeGum(constraints);
    };
    navigator.mediaDevices.__step61 = true;
  }

  /* ---------- MIC 3: one start only (double-start = not-allowed) ---------- */
  var lastOpenAt = 0, lastWakeAt = 0;
  function micLive() {
    var d = window._vbkVoiceDiag;
    return !!(window.isListening || window.continuousVoiceActive ||
              (d && d.listening));
  }
  function wrapOpen() {
    if (typeof window.openFullBillingAiV62 !== 'function' ||
        window.openFullBillingAiV62.__step61) return;
    var orig = window.openFullBillingAiV62;
    var wrapped = function () {
      var now = Date.now();
      var modal = document.getElementById('vbkFullBillingAiModal');
      var open = modal && !modal.classList.contains('hidden');
      if (now - lastOpenAt < 900) return;          /* pointerdown+click double */
      if (open && micLive() && now - lastOpenAt < 4000) return;
      lastOpenAt = now;
      return orig.apply(this, arguments);
    };
    wrapped.__step61 = true;
    if (orig._v111) wrapped._v111 = true;
    window.openFullBillingAiV62 = wrapped;
  }
  function wrapWake() {
    if (typeof window.vbkWakeMicInstantly !== 'function' ||
        window.vbkWakeMicInstantly.__step61) return;
    var orig = window.vbkWakeMicInstantly;
    var wrapped = function () {
      var now = Date.now();
      /* step59 wake 350ms after press while engine already starting:
         abort+restart here = not-allowed / blocked banner. Skip. */
      if (now - lastOpenAt < 2500) return;
      if (now - lastWakeAt < 1200) return;
      lastWakeAt = now;
      return orig.apply(this, arguments);
    };
    wrapped.__step61 = true;
    window.vbkWakeMicInstantly = wrapped;
  }

  /* ---------- MIC 4: false blocked banner/alert remove ---------- */
  var BLOCKED_RE = /no mic permission|microphone blocked|allow microphone|mic(rophone)?[^.]{0,40}(blocked|denied)/i;
  function wrapBanner() {
    if (typeof window.vbkMicBanner !== 'function' || window.vbkMicBanner.__step61) return;
    var orig = window.vbkMicBanner;
    var wrapped = function (msg, isErr) {
      if (isErr && BLOCKED_RE.test(String(msg || ''))) {
        /* transient not-allowed during restart is common; only show
           if mic is still not live after 1.4s (real denial) */
        setTimeout(function () { if (!micLive()) orig(msg, true); }, 1400);
        return;
      }
      return orig.apply(this, arguments);
    };
    wrapped.__step61 = true;
    window.vbkMicBanner = wrapped;
  }
  var origAlert = window.alert;
  window.alert = function (msg) {
    if (BLOCKED_RE.test(String(msg || ''))) {
      /* never an alert box for mic permission: guidance banner only,
         and only if mic really is not live */
      var text = String(msg);
      setTimeout(function () {
        if (micLive()) return;
        if (typeof window.vbkMicBanner === 'function') {
          /* call through wrapper delay once more is fine */
          window.vbkMicBanner(text.replace(/^⚠️\s*/, '🔒 '), true);
        }
        var st = document.getElementById('fsAiStatusLine');
        if (st) st.textContent = text;
      }, 600);
      return;
    }
    return origAlert.apply(this, arguments);
  };

  /* ---------- TRAIN: wheels ON rail, no fly ---------- */
  var css =
    '#b2bTrainWrapSimple,#b2bTrainWrapAdvance{position:relative!important;overflow:hidden!important;' +
    'display:block!important;padding:44px 0 0!important;box-sizing:border-box!important;' +
    'min-height:155px!important;max-height:155px!important;height:155px!important;perspective:none!important}' +
    /* track pinned to rail: bottom 12 = wheel bottom, rail top 14,
       wheels overlap rail by 2px — grounded, zero air gap */
    '#b2bTrainWrapSimple .b2b-train-track,#b2bTrainWrapAdvance .b2b-train-track{' +
    'position:absolute!important;left:0!important;bottom:12px!important;z-index:3!important;' +
    'display:flex!important;align-items:flex-end!important;width:max-content!important;' +
    'margin:0!important;padding:0!important;filter:none!important;transform-style:flat!important}' +
    '#b2bTrainWrapSimple .vsmart-train-unit,#b2bTrainWrapAdvance .vsmart-train-unit{' +
    'display:inline-flex!important;align-items:flex-end!important}' +
    '#b2bTrainWrapSimple .vsmart-train-loco,#b2bTrainWrapAdvance .vsmart-train-loco{' +
    'align-self:flex-end!important;animation:none!important;transform:none!important;' +
    'filter:none!important;margin:0 2px!important;line-height:0!important}' +
    '#b2bTrainWrapSimple .vsmart-train-loco::before,#b2bTrainWrapAdvance .vsmart-train-loco::before,' +
    '#b2bTrainWrapSimple .vsmart-train-loco::after,#b2bTrainWrapAdvance .vsmart-train-loco::after{' +
    'display:none!important;content:none!important}' +
    '#b2bTrainWrapSimple .vsmart-train-loco svg,#b2bTrainWrapAdvance .vsmart-train-loco svg{' +
    'width:128px!important;height:97px!important;display:block!important}' +
    '#b2bTrainWrapSimple .vsmart-train-car,#b2bTrainWrapAdvance .vsmart-train-car{' +
    'align-self:flex-end!important;animation:none!important;transform:none!important;' +
    'height:46px!important;min-height:46px!important;margin:0 0 7px!important;overflow:visible!important;' +
    'box-shadow:inset 0 2px 0 rgba(255,255,255,.35),inset 0 -8px 12px rgba(0,0,0,.45)!important}' +
    '#b2bTrainWrapSimple .vsmart-train-car:hover,#b2bTrainWrapAdvance .vsmart-train-car:hover{' +
    'transform:none!important}' +
    '#b2bTrainWrapSimple .vsmart-train-car::before,#b2bTrainWrapAdvance .vsmart-train-car::before,' +
    '#b2bTrainWrapSimple .vsmart-train-car::after,#b2bTrainWrapAdvance .vsmart-train-car::after{' +
    'box-sizing:border-box!important;width:12px!important;height:12px!important;bottom:-7px!important;' +
    'animation:none!important;box-shadow:0 1px 2px rgba(0,0,0,.7)!important}' +
    /* rail: top edge exactly 14px from wrapper bottom */
    '#b2bTrainWrapSimple .vsmart-train-rail,#b2bTrainWrapAdvance .vsmart-train-rail{' +
    'position:absolute!important;left:0!important;right:0!important;bottom:6px!important;' +
    'height:8px!important;z-index:2!important;animation:none!important}' +
    '#b2bTrainWrapSimple .vbk-station-platform,#b2bTrainWrapAdvance .vbk-station-platform{' +
    'height:14px!important}' +
    '@media(max-width:640px){' +
    '#b2bTrainWrapSimple,#b2bTrainWrapAdvance{padding:42px 0 0!important;' +
    'min-height:135px!important;max-height:135px!important;height:135px!important}' +
    '#b2bTrainWrapSimple .vsmart-train-loco svg,#b2bTrainWrapAdvance .vsmart-train-loco svg{' +
    'width:104px!important;height:79px!important}' +
    '#b2bTrainWrapSimple .vsmart-train-car,#b2bTrainWrapAdvance .vsmart-train-car{' +
    'height:42px!important;min-height:42px!important;margin:0 0 6px!important}' +
    '#b2bTrainWrapSimple .vsmart-train-car::before,#b2bTrainWrapAdvance .vsmart-train-car::before,' +
    '#b2bTrainWrapSimple .vsmart-train-car::after,#b2bTrainWrapAdvance .vsmart-train-car::after{' +
    'width:11px!important;height:11px!important;bottom:-6px!important}}';
  var st = document.createElement('style');
  st.id = 'step61MicTrainStyle';
  st.textContent = css;
  document.head.appendChild(st);

  function tick() { wrapOpen(); wrapWake(); wrapBanner(); }
  tick();
  setInterval(tick, 1200);

  window.__step61Test = {
    micLive: micLive, css: css, nativeGumRestored: !!nativeGum,
    blockedRe: BLOCKED_RE,
    geometry: { wheelBottom: 12, railTop: 14, overlap: 2,
                desktop: 44 + 97 + 14, phone: 42 + 79 + 14 }
  };
})();
