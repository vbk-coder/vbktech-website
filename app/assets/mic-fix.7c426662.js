/* Mic platform fix v2: Windows/Android web voice billing.
   Root causes addressed:
   - Android Chrome: continuous=true is broken (duplicate finals / instant end /
     never ends). Use continuous=false + controlled restart loop there.
   - Multiple app layers starting recognition at once -> aborted/not-allowed.
     Only one live recognition: starting a new one stops the previous.
   - Instant-end restart storms (network error on Windows Chrome when the
     speech service is unreachable) -> backoff + clear Tanglish guidance,
     no infinite loop.
   - Firefox / unsupported: no SpeechRecognition -> guidance + focus the
     voice text input so typing flow is prominent.
   - iPhone config left untouched (it works): handler lang/continuous kept,
     only interim + alternatives ensured.
   Exposes window.vbkMicPlatform() for diagnostics/tests. */
(function () {
  'use strict';
  if (window.__vbkMicFix2) return;
  window.__vbkMicFix2 = true;
  var ua = navigator.userAgent || '';
  var isIos = /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var isWindows = /Windows/i.test(ua);
  var isFirefox = /Firefox/i.test(ua);
  var isEdge = /Edg\//i.test(ua);
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  function platformConfig() {
    if (!SR) return { supported: false, continuous: false, interimResults: true, maxAlternatives: 1, restartDelayMs: 0 };
    if (isIos) return { supported: true, continuous: null, interimResults: true, maxAlternatives: 3, restartDelayMs: 150 };
    if (isAndroid) return { supported: true, continuous: false, interimResults: true, maxAlternatives: 5, restartDelayMs: 300 };
    // Windows/macOS/Linux Chrome & Edge: continuous works well.
    return { supported: true, continuous: true, interimResults: true, maxAlternatives: 5, restartDelayMs: 200 };
  }
  window.vbkMicPlatform = function () {
    return { isIos: isIos, isAndroid: isAndroid, isWindows: isWindows, isFirefox: isFirefox, isEdge: isEdge,
      supported: !!SR, secure: !!window.isSecureContext, config: platformConfig() };
  };

  function banner(msg, isErr) {
    var b = document.getElementById('vbkMicLiveBanner');
    if (!b) {
      b = document.createElement('div');
      b.id = 'vbkMicLiveBanner';
      b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:96px;z-index:99999;' +
        'background:#065f46;color:#fff;font-weight:700;font-size:14px;padding:8px 16px;border-radius:999px;' +
        'box-shadow:0 6px 20px rgba(0,0,0,.35);pointer-events:none;max-width:92vw;text-align:center';
      document.body.appendChild(b);
    }
    b.style.background = isErr ? '#991b1b' : '#065f46';
    b.textContent = msg;
    b.style.display = 'block';
    clearTimeout(b._t);
    b._t = setTimeout(function () { b.style.display = 'none'; }, isErr ? 6500 : 2600);
  }
  window.vbkMicBanner = banner;

  function permissionHelp() {
    if (isAndroid) return '🔒 Mic permission illa — Chrome ⋮ menu → Settings → Site settings → Microphone → vbktech.in Allow pannunga, apram mic tap pannunga';
    if (isWindows) return '🔒 Mic permission illa — address bar lock 🔒 icon → Microphone → Allow pannunga. Windows Settings → Privacy → Microphone ON irukanum';
    return '🔒 Mic permission illa — browser settings la Microphone Allow pannunga';
  }
  function unsupportedHelp() {
    if (!window.isSecureContext) return '🔒 Mic-ku HTTPS venum — https://vbktech.in/app/ open pannunga';
    if (isFirefox) return '🎙️ Firefox la voice illa — Google Chrome / Edge la open pannunga, illa keela type pannunga';
    return '🎙️ Indha browser la voice illa — Google Chrome la open pannunga, illa keela type pannunga';
  }
  function focusVoiceTextInput() {
    var ids = ['looseTopVoiceCmd', 'looseBottomVoiceCmd'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && el.offsetParent !== null) { try { el.focus(); } catch (_) {} return; }
    }
    var inp = document.querySelector('input[placeholder*="Speak"],input[placeholder*="sollunga"],input[placeholder*="voice" i]');
    if (inp && inp.offsetParent !== null) { try { inp.focus(); } catch (_) {} }
  }

  // Instant feedback on mic tap; unsupported browsers get guidance at tap time
  // (user gesture), not a silent dead button.
  document.addEventListener('pointerdown', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('button,[role="button"]') : null;
    if (!t) return;
    var label = (t.textContent || '') + ' ' + (t.id || '') + ' ' + (t.getAttribute('aria-label') || '');
    if (/🎤|🎙|\bmic\b|voice/i.test(label)) {
      if (!SR) { banner(unsupportedHelp(), true); setTimeout(focusVoiceTextInput, 350); return; }
      banner('🎙️ Kekuren… sollunga!', false);
      try { if (window.vbkVoicePrewarm) window.vbkVoicePrewarm(''); } catch (_) {}
    }
  }, true);

  if (!SR || !SR.prototype || SR.prototype.__vbkPatched2) return;
  var proto = SR.prototype;
  proto.__vbkPatched2 = true;
  var origStart = proto.start;
  var origStop = proto.stop;
  var origAbort = proto.abort;
  var activeRec = null;      // the one live recognition
  var lastStartAt = 0;

  proto.start = function () {
    var rec = this;
    if (rec.__vbkRunning) return; // double-start guard (InvalidState)
    // One live recognition only: competing layers abort each other on
    // Windows/Android and nothing is heard.
    if (activeRec && activeRec !== rec && activeRec.__vbkRunning) {
      activeRec.__vbkWantListen = false;
      try { origAbort.call(activeRec); } catch (_) {}
      activeRec.__vbkRunning = false;
    }
    var cfg = platformConfig();
    try {
      rec.interimResults = true;
      if (cfg.continuous !== null) rec.continuous = cfg.continuous; // iOS: keep handler value
      if (!rec.maxAlternatives || rec.maxAlternatives < cfg.maxAlternatives) rec.maxAlternatives = cfg.maxAlternatives;
      if (!rec.lang || rec.lang === 'en-US') rec.lang = 'ta-IN';
    } catch (_) {}
    rec.__vbkWantListen = true;
    rec.__vbkRunning = true;
    rec.__vbkStartedAt = Date.now();
    activeRec = rec;
    lastStartAt = rec.__vbkStartedAt;
    if (!rec.__vbkWired2) {
      rec.__vbkWired2 = true;
      rec.__vbkFastEnds = 0;
      rec.__vbkNetErrors = 0;
      rec.addEventListener('result', function () { rec.__vbkFastEnds = 0; rec.__vbkNetErrors = 0; });
      rec.addEventListener('end', function () {
        rec.__vbkRunning = false;
        if (activeRec === rec) activeRec = null;
        if (!rec.__vbkWantListen) return;
        var endedAt = Date.now();
        var livedMs = endedAt - (rec.__vbkStartedAt || endedAt);
        if (livedMs < 500) rec.__vbkFastEnds = (rec.__vbkFastEnds || 0) + 1;
        else rec.__vbkFastEnds = 0;
        if (rec.__vbkFastEnds >= 6) {
          // Instant-end loop: speech service unreachable / mic busy.
          rec.__vbkWantListen = false;
          rec.__vbkFastEnds = 0;
          banner(isWindows
            ? '🎙️ Voice service connect aagala — internet check panni, Chrome la marubadiyum mic tap pannunga'
            : '🎙️ Voice connect aagala — internet check panni marubadiyum mic tap pannunga', true);
          return;
        }
        var delay = platformConfig().restartDelayMs + Math.min(2000, (rec.__vbkFastEnds || 0) * 350);
        setTimeout(function () {
          if (!rec.__vbkWantListen || rec.__vbkRunning) return;
          if (lastStartAt > endedAt) return; // a newer session is listening
          try { rec.start(); } catch (_) {}
        }, delay);
      });
      rec.addEventListener('error', function (ev) {
        var err = ev && ev.error;
        if (err === 'not-allowed' || err === 'service-not-allowed' || err === 'permission-denied') {
          rec.__vbkWantListen = false;
          banner(permissionHelp(), true);
        } else if (err === 'audio-capture') {
          rec.__vbkWantListen = false;
          banner(isWindows
            ? '🎙️ Mic kedakala — headset/mic connect panni, Windows Sound settings la mic select pannunga'
            : '🎙️ Mic kedakala — headset/mic check pannunga', true);
        } else if (err === 'language-not-supported') {
          // ta-IN unsupported on some Windows installs: fall back once.
          if (rec.lang !== 'en-IN') { try { rec.lang = 'en-IN'; } catch (_) {} }
          else rec.__vbkWantListen = false;
        } else if (err === 'network') {
          rec.__vbkNetErrors = (rec.__vbkNetErrors || 0) + 1;
          if (rec.__vbkNetErrors >= 3) {
            rec.__vbkWantListen = false;
            banner('🌐 Voice-ku internet venum — connection check panni marubadiyum mic tap pannunga', true);
          }
        }
        // no-speech / aborted: end handler restarts (with backoff), stay quiet.
      });
      rec.addEventListener('start', function () { banner('🎙️ Kekuren… sollunga!', false); });
    }
    try {
      return origStart.apply(rec, arguments); // synchronous, inside user gesture
    } catch (e) {
      rec.__vbkRunning = false;
      if (activeRec === rec) activeRec = null;
      if (e && e.name === 'InvalidStateError') return;
      throw e;
    }
  };
  proto.stop = function () {
    this.__vbkWantListen = false;
    try { return origStop.apply(this, arguments); } catch (_) {}
  };
  proto.abort = function () {
    this.__vbkWantListen = false;
    try { return origAbort.apply(this, arguments); } catch (_) {}
  };
})();
