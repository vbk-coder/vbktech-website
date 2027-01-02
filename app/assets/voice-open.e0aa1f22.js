/* Voice Billing instant open: no "Start Speaking" intermediate step.
   Press -> panel shows immediately (smooth fade/slide, no layout jump),
   mic auto-starts in background via the existing open chain.
   Permission awaits inside the old chain no longer block the panel. */
(function () {
  'use strict';
  if (window.__vbkVoiceOpen) return;
  window.__vbkVoiceOpen = true;

  var css = [
    '#vbkFullBillingAiModal{will-change:opacity,transform}',
    '#vbkFullBillingAiModal.vbk-voice-opening{animation:vbkVoiceIn .28s cubic-bezier(.22,.9,.3,1) both}',
    '@keyframes vbkVoiceIn{from{opacity:0;transform:translateY(14px) scale(.995)}to{opacity:1;transform:none}}',
    '@media (prefers-reduced-motion:reduce){#vbkFullBillingAiModal.vbk-voice-opening{animation:none}}'
  ].join('');
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var lastOpenAt = 0;
  function showInstantly() {
    var m = document.getElementById('vbkFullBillingAiModal');
    if (!m) return;
    var wasHidden = m.classList.contains('hidden');
    m.classList.remove('hidden'); m.style.display=''; m.style.pointerEvents='';
    if (wasHidden) {
      m.classList.remove('vbk-voice-opening');
      void m.offsetWidth; /* restart animation */
      m.classList.add('vbk-voice-opening');
      setTimeout(function () { m.classList.remove('vbk-voice-opening'); }, 340);
    }
    var s = document.getElementById('fsAiStatusLine');
    if (s && !/live|listening|hearing/i.test(s.textContent || '')) s.textContent = '🎙️ Listening…';
  }

  function wrap(name) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__vbkInstant) return false;
    var wrapped = function () {
      var now = Date.now();
      if (now - lastOpenAt < 400) { showInstantly(); return; } /* double-tap guard */
      lastOpenAt = now;
      showInstantly(); /* panel first, same tick as press */
      try { return orig.apply(this, arguments); } catch (e) { return undefined; }
    };
    wrapped.__vbkInstant = true;
    window[name] = wrapped;
    return true;
  }

  function install() {
    wrap('openFullBillingAiV62');
    /* toggleBillingAiStart just calls openFullBillingAiV62; wrap only if standalone */
    if (typeof window.toggleBillingAiStart === 'function' && !window.toggleBillingAiStart.__vbkInstant) {
      var t = window.toggleBillingAiStart;
      var w = function () { showInstantly(); return t.apply(this, arguments); };
      w.__vbkInstant = true;
      window.toggleBillingAiStart = w;
    }
    /* Hero card: no "Start Speaking" step wording */
    var lbl = document.getElementById('btnBillingAiLabel');
    if (lbl && /start/i.test(lbl.textContent || '')) lbl.textContent = 'Open Voice';
    var status = document.getElementById('billingAiStatusText');
    if (status && /tap start/i.test(status.textContent || '')) {
      status.textContent = 'Tap the mic — Voice Billing opens instantly, just speak';
    }
  }
  install();
  /* Late wrappers (Windows mic preflight etc.) may re-wrap after us:
     re-install a few times so instant-show stays outermost. */
  var tries = 0;
  var iv = setInterval(function () {
    tries++;
    if (window.openFullBillingAiV62 && !window.openFullBillingAiV62.__vbkInstant) install();
    if (tries > 20) clearInterval(iv);
  }, 500);
})();
