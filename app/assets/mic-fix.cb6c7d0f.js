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
   - iPhone: continuous=false + maxAlternatives=1 (WebKit freeze/empty
     transcript with alternatives>1); app layer owns restart, so no
     auto-restart here (restart outside a tap re-prompts / fights app).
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
    if (isIos) return { supported: true, continuous: false, interimResults: true, maxAlternatives: 1, restartDelayMs: 0 };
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
    if (isAndroid) return '🔒 No mic permission — Chrome ⋮ menu → Settings → Site settings → Microphone → Allow vbktech.in, then tap mic again';
    if (isWindows) return '🔒 No mic permission — tap the lock 🔒 icon in the address bar → Microphone → Allow. In Windows Settings → Privacy → Microphone must be ON';
    if (isIos) return '🔒 No mic permission — iPhone Settings → Safari → Microphone → Allow, then tap mic again';
    return '🔒 No mic permission — Allow Microphone in browser settings';
  }
  function unsupportedHelp() {
    if (!window.isSecureContext) return '🔒 Mic needs HTTPS — open https://vbktech.in/app/';
    if (isFirefox) return '🎙️ Voice is not available in Firefox — open in Google Chrome / Edge, or type below';
    return '🎙️ Voice is not available in this browser — open in Google Chrome, or type below';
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
      rec.continuous = cfg.continuous;
      rec.maxAlternatives = cfg.maxAlternatives; // iOS must stay 1, never raise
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
        if (isIos) { rec.__vbkWantListen = false; return; } // app layer restarts iOS mic
        var endedAt = Date.now();
        var livedMs = endedAt - (rec.__vbkStartedAt || endedAt);
        if (livedMs < 500) rec.__vbkFastEnds = (rec.__vbkFastEnds || 0) + 1;
        else rec.__vbkFastEnds = 0;
        if (rec.__vbkFastEnds >= 6) {
          // Instant-end loop: speech service unreachable / mic busy.
          rec.__vbkWantListen = false;
          rec.__vbkFastEnds = 0;
          banner(isWindows
            ? '🎙️ Voice service could not connect — check internet, then tap mic again in Chrome'
            : '🎙️ Voice could not connect — check internet, then tap mic again', true);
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
            ? '🎙️ Mic not found — connect headset/mic, then select mic in Windows Sound settings'
            : '🎙️ Mic not found — check headset/mic', true);
        } else if (err === 'language-not-supported') {
          // ta-IN unsupported on some Windows installs: fall back once.
          if (rec.lang !== 'en-IN') { try { rec.lang = 'en-IN'; } catch (_) {} }
          else rec.__vbkWantListen = false;
        } else if (err === 'network') {
          rec.__vbkNetErrors = (rec.__vbkNetErrors || 0) + 1;
          if (rec.__vbkNetErrors >= 3) {
            rec.__vbkWantListen = false;
            banner('🌐 Voice needs internet — check connection, then tap mic again', true);
          }
        }
        // no-speech / aborted: end handler restarts (with backoff), stay quiet.
      });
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
