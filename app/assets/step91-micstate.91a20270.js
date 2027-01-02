(function () { 'use strict';
/* Step91: Voice AI mic work aagudha illaya clear indication.
   Root: pazhaya badge window.isListening paathudhu — adhu eppovum
   set aagala (app-01 scoped let), badge theriyave theriyala.
   Ippo actual signals: _vbkLiveOn (iPhone live engine), heard words
   (interim/final), SR flags. Voice screen-la mattum periya pill:
   🟢 MIC ON — pesunga (pulse) / 🟡 MIC STARTING… /
   🔴 MIC OFF — Start press pannunga. Modal open-la mic off-na
   5 sec-ku oru vaati auto wake (user Pause/Stop press pannina illa). */
var lastHeardAt = 0, modalOpenedAt = 0, wasVisible = false, lastWakeAt = 0, userPaused = false;
function el(id) { return document.getElementById(id); }
function modalVisible() {
  var m = el('vbkFullBillingAiModal');
  return !!(m && !m.classList.contains('hidden') && m.style.display !== 'none');
}
function micOn() {
  return !!(window._vbkLiveOn || window.isListening || window.continuousVoiceActive ||
    (lastHeardAt && Date.now() - lastHeardAt < 8000));
}
/* Heard evidence: interim + final rendu-me stamp pannu */
function wrapHeard(name) {
  var orig = window[name];
  if (typeof orig !== 'function' || orig.__vbk91) return;
  var wrapped = function () {
    if (arguments[0] && String(arguments[0]).trim()) lastHeardAt = Date.now();
    return orig.apply(this, arguments);
  };
  wrapped.__vbk91 = true;
  window[name] = wrapped;
}
function ensurePill() {
  var pill = el('vbkMicStatePill91');
  if (pill) return pill;
  var words = el('fsAiLiveWords');
  var host = words && words.parentNode;
  if (!host) return null;
  pill = document.createElement('div');
  pill.id = 'vbkMicStatePill91';
  pill.setAttribute('role', 'status');
  pill.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:15px;font-weight:900;' +
    'padding:8px 14px;border-radius:999px;margin:0 0 8px;width:max-content;max-width:100%';
  host.insertBefore(pill, words);
  if (!el('vbkMicStateStyle91')) {
    var st = document.createElement('style');
    st.id = 'vbkMicStateStyle91';
    st.textContent = '@keyframes vbkMicPulse91{0%{box-shadow:0 0 0 0 rgba(34,197,94,.55)}70%{box-shadow:0 0 0 10px rgba(34,197,94,0)}100%{box-shadow:0 0 0 0 rgba(34,197,94,0)}}' +
      '#vbkMicStatePill91.on{background:#052e16;color:#4ade80;border:1.5px solid #22c55e;animation:vbkMicPulse91 1.4s infinite}' +
      '#vbkMicStatePill91.starting{background:#3a2a05;color:#fbbf24;border:1.5px solid #f59e0b}' +
      '#vbkMicStatePill91.off{background:#3a0a0a;color:#f87171;border:1.5px solid #ef4444}';
    document.head.appendChild(st);
  }
  return pill;
}
function sync() {
  wrapHeard('vbkVoiceFastInterim');
  wrapHeard('handleBillingVoiceSpoken');
  var vis = modalVisible();
  if (vis && !wasVisible) { modalOpenedAt = Date.now(); userPaused = false; }
  if (!vis) { wasVisible = false; return; }
  wasVisible = true;
  var pill = ensurePill();
  if (!pill) return;
  var on = micOn();
  var starting = !on && Date.now() - modalOpenedAt < 5000;
  var cls = on ? 'on' : starting ? 'starting' : 'off';
  var label = on ? '🟢 MIC ON — pesunga, observe aagudhu'
    : starting ? '🟡 MIC STARTING…'
    : '🔴 MIC OFF — Start press pannunga';
  if (pill.className !== cls) pill.className = cls;
  if (pill.textContent !== label) pill.textContent = label;
  /* Apa apa mic ninnudhu-na: modal open, user pause pannala, mic off
     5 sec mela aana oru wake. Double-start guard wake function-laye. */
  if (!on && !userPaused && Date.now() - modalOpenedAt > 5000 &&
      Date.now() - lastWakeAt > 5000 &&
      typeof window.vbkWakeMicInstantly === 'function') {
    lastWakeAt = Date.now();
    try { window.vbkWakeMicInstantly(); } catch (e) {}
  }
}
/* User Pause press pannina auto wake vendaam */
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest && e.target.closest('#fsAiMicPauseHeaderBtn');
  if (b) userPaused = !userPaused;
}, true);
setInterval(sync, 300);
sync();
window.__vbkMicState91 = { micOn: micOn, sync: sync,
  heard: function () { lastHeardAt = Date.now(); } };
})();
