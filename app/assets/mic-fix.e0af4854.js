/* Mic fix: instant start, proper listening.
   - Recognition starts synchronously on tap; nothing awaited before start.
   - Config enforced: interim results, alternatives, continuous (non-iOS), ta-IN.
   - Double-start InvalidState swallowed; silence ends auto-restart while the
     owning panel/handler still wants listening (explicit stop wins).
   - Instant listening UI + Tanglish error banner. */
(function () {
  'use strict';
  if (window.__vbkMicFix) return;
  window.__vbkMicFix = true;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  var lastStartAt = 0;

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
    b._t = setTimeout(function () { b.style.display = 'none'; }, isErr ? 5000 : 2600);
  }
  window.vbkMicBanner = banner;

  // Instant feedback + prewarm on mic tap (capture, before click handlers run).
  document.addEventListener('pointerdown', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('button,[role="button"]') : null;
    if (!t) return;
    var label = (t.textContent || '') + ' ' + (t.id || '') + ' ' + (t.getAttribute('aria-label') || '');
    if (/🎤|🎙|\bmic\b|voice/i.test(label)) {
      banner('🎙️ Kekuren… sollunga!', false);
      try { if (window.vbkVoicePrewarm) window.vbkVoicePrewarm(''); } catch (_) {}
    }
  }, true);

  if (!SR || !SR.prototype || SR.prototype.__vbkPatched) return;
  var proto = SR.prototype;
  proto.__vbkPatched = true;
  var origStart = proto.start;
  var origStop = proto.stop;
  var origAbort = proto.abort;

  proto.start = function () {
    var rec = this;
    if (rec.__vbkRunning) return; // double-start guard (InvalidState)
    // Enforce listening config at the last moment, whatever the layer set.
    try {
      rec.interimResults = true;
      if (!isIos) rec.continuous = true;
      if (!rec.maxAlternatives || rec.maxAlternatives < 5) rec.maxAlternatives = isIos ? 3 : 5;
      if (!rec.lang || rec.lang === 'en-IN' || rec.lang === 'en-US') rec.lang = 'ta-IN';
    } catch (_) {}
    rec.__vbkWantListen = true;
    rec.__vbkRunning = true;
    lastStartAt = Date.now();
    if (!rec.__vbkWired) {
      rec.__vbkWired = true;
      rec.addEventListener('end', function () {
        rec.__vbkRunning = false;
        // Silence/no-speech end: keep listening unless user/handler stopped,
        // and unless another recognition already took over (handler restart).
        if (!rec.__vbkWantListen) return;
        var endedAt = Date.now();
        setTimeout(function () {
          if (!rec.__vbkWantListen || rec.__vbkRunning) return;
          if (lastStartAt > endedAt) return; // a newer session is listening
          try { rec.start(); } catch (_) {}
        }, 150);
      });
      rec.addEventListener('error', function (ev) {
        var err = ev && ev.error;
        if (err === 'not-allowed' || err === 'service-not-allowed' || err === 'permission-denied') {
          rec.__vbkWantListen = false;
          banner('🔒 Mic permission illa — browser settings la Microphone Allow pannunga', true);
        } else if (err === 'audio-capture') {
          banner('🎙️ Mic kedakala — headset/mic check pannunga', true);
        } else if (err === 'language-not-supported') {
          try { rec.lang = 'en-IN'; } catch (_) {}
        }
        // no-speech / aborted / network: end handler auto-restarts, stay quiet.
      });
      rec.addEventListener('start', function () { banner('🎙️ Kekuren… sollunga!', false); });
    }
    try {
      return origStart.apply(rec, arguments); // synchronous, no await before
    } catch (e) {
      rec.__vbkRunning = false;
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
