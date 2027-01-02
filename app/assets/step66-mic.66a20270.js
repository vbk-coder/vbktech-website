/* Step66 — mic press: screen FIRST, permission inside, no alert block.
   Root: app-14 openFullBillingAiV62 awaited __v183EnsureMicPermission
   (a getUserMedia probe) BEFORE removing 'hidden' from the voice
   modal, and the Windows V111 wrapper awaited its own preflight
   before calling the opener. So the permission prompt / "microphone
   blocked" message hit before the voice screen ever opened.
   Fix:
   1. Outermost opener wrapper shows the voice screen synchronously
      on press, then runs the original flow — any permission prompt
      now happens inside the open screen.
   2. __v183EnsureMicPermission becomes a no-op resolve: no probe
      stream seizing the mic before the real engine; the engine
      itself asks permission inside the screen.
   3. Mic-permission alert() boxes are converted to a non-blocking
      status line inside the modal. Other alerts untouched. */
(function () {
  'use strict';
  if (window.__vbkStep66Mic) return;
  window.__vbkStep66Mic = true;

  var MIC_ALERT_RE = /microphone|mic permission|no mic|allow mic/i;

  function showScreenFirst() {
    var m = document.getElementById('vbkFullBillingAiModal');
    if (m) m.classList.remove('hidden');
    var sec = document.getElementById('fsAiLiveSectionMob');
    if (sec) sec.classList.add('is-open');
    var words = document.getElementById('fsAiLiveWords');
    if (words) { words.style.display = 'block'; words.style.minHeight = '44px'; }
    return !!m;
  }

  function micStatusInside(msg) {
    showScreenFirst();
    var el = document.getElementById('fsAiStatusLine');
    if (el) el.textContent = msg;
    var words = document.getElementById('fsAiLiveWords');
    if (words && !/🎤\s*\S/.test(words.textContent || '')) words.textContent = msg;
  }

  /* 2. No permission probe before the engine. */
  window.__v183EnsureMicPermission = function () { return Promise.resolve(true); };
  window.__v183EnsureMicPermission._step66 = true;

  /* 3. Mic alert box -> inside status, never blocks the screen. */
  if (!window.alert._step66) {
    var origAlert = window.alert;
    var guardedAlert = function (msg) {
      if (MIC_ALERT_RE.test(String(msg || ''))) {
        micStatusInside('🔒 ' + String(msg).replace(/^[^A-Za-z]+/, ''));
        return undefined;
      }
      return origAlert.apply(window, arguments);
    };
    guardedAlert._step66 = true;
    window.alert = guardedAlert;
  }

  /* 1. Screen first, then original open/permission flow. */
  function wrapOpener() {
    var cur = window.openFullBillingAiV62;
    if (typeof cur !== 'function' || cur._step66) return;
    var wrapped = function () {
      showScreenFirst();
      var el = document.getElementById('fsAiStatusLine');
      if (el && !/listening|hearing|live/i.test(el.textContent || '')) {
        el.textContent = '🎙️ Opening mic…';
      }
      return cur.apply(this, arguments);
    };
    wrapped._step66 = true;
    /* preserve other wrappers' flags so their ticks don't re-wrap */
    if (cur._v3Wrapped) wrapped._v3Wrapped = true;
    if (cur._v111) wrapped._v111 = true;
    window.openFullBillingAiV62 = wrapped;
  }
  wrapOpener();
  /* opener may be (re)defined by a later tick — re-wrap a few times */
  var n = 0;
  var t = setInterval(function () { wrapOpener(); if (++n > 20) clearInterval(t); }, 500);

  window.__vbkStep66Test = { showScreenFirst: showScreenFirst, wrapOpener: wrapOpener };
})();
