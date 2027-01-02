/* Step74 — user: "Mic Live Speech Recognition vendam remove paniru,
   main screen la Online irukula atha remove panitu green dot
   athaiyum remove panitu, mic start kudutha odane pesurathu observe
   start aaganum 1 second la".
   - Main screen: "🟢 Online" badge + green dot remove.
   - Voice screen: Online badge, "Mic Live (SpeechRecognition)"
     banner, "🟢 Live" status line remove. Error/Retry banner +
     paused status appadiye varum. MIC ON indication keep.
   - Mic start press: 250ms-la mic kekkala-na wake — observe
     1 second-kulla start aagum. Already listening-na touch illa. */
(function () {
  'use strict';
  if (window.__vbkStep74) return;
  window.__vbkStep74 = true;

  var style = document.createElement('style');
  style.textContent =
    '#billingAiDot,#v183SimpleNetBadge,#v183ModalNetBadge{display:none!important}';
  document.head.appendChild(style);

  var LIVE_RE = /mic live|speech\s?recognition|live\s*[—-]\s*awake|mic resumed|^\s*🟢\s*live\s*$/i;

  function el(id) { return document.getElementById(id); }
  function modalVisible() {
    var m = el('vbkFullBillingAiModal');
    return !!(m && !m.classList.contains('hidden') && m.style.display !== 'none');
  }
  function micOn() { return !!(window.isListening || window.continuousVoiceActive); }

  /* Mic Live / SpeechRecognition label scrub — error text keep */
  function scrub() {
    var b = el('vbkMicFixBanner');
    if (b && !b.classList.contains('err') && LIVE_RE.test(b.textContent || '')) {
      b.style.display = 'none';
    }
    var st = el('fsAiStatusLine');
    if (st && LIVE_RE.test((st.textContent || '').trim())) {
      st.textContent = '';
      st.style.display = 'none';
    } else if (st && (st.textContent || '').trim()) {
      st.style.display = '';
    }
  }

  /* Mic start odane observe: press-ku apram 250ms-la kekkala-na wake.
     Ore press-ku ore wake dhaan (double-start illa). */
  var lastPress = 0;
  function observeSoon() {
    var now = Date.now();
    if (now - lastPress < 1000) return;
    lastPress = now;
    setTimeout(function () {
      if (modalVisible() && !micOn() &&
          typeof window.vbkWakeMicInstantly === 'function') {
        try { window.vbkWakeMicInstantly(); } catch (e) {}
      }
      scrub();
    }, 250);
  }

  function wrap(name) {
    var cur = window[name];
    if (typeof cur !== 'function' || cur._step74) return;
    var wrapped = function () {
      var r = cur.apply(this, arguments);
      observeSoon();
      return r;
    };
    wrapped._step74 = true;
    if (cur._step66) wrapped._step66 = true;
    if (cur._v3Wrapped) wrapped._v3Wrapped = true;
    if (cur._v111) wrapped._v111 = true;
    window[name] = wrapped;
  }
  function wrapAll() { wrap('openFullBillingAiV62'); wrap('toggleBillingAiStart'); }
  wrapAll();
  var n = 0;
  var t = setInterval(function () { wrapAll(); scrub(); if (++n > 20) clearInterval(t); }, 500);

  /* banner/status text maarina odane scrub (paint-ku munnadi microtask) */
  function watch() {
    var m = el('vbkFullBillingAiModal');
    if (!m) return false;
    new MutationObserver(scrub).observe(m, { childList: true, subtree: true, characterData: true });
    scrub();
    return true;
  }
  if (!watch()) {
    var tries = 0;
    var iv = setInterval(function () { if (watch() || ++tries > 20) clearInterval(iv); }, 500);
  }
  scrub();
  window.__vbkStep74Test = { scrub: scrub, observeSoon: observeSoon };
})();
