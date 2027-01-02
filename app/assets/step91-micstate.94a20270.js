(function () { 'use strict';
/* Step94: mic indication chinna lite mattum, real state.
   Step91 periya MIC ON pill remove. Mic orb top-right corner-la
   9px lite mattum: green = actual engine listening, amber =
   starting/reconnecting, red = off/paused. Heard words vechu
   green kaatadhu; loose/stock mic-um voice lite-a green aakadhu.
   Voice engine state (active/paused + SR diag / controller phase)
   dhaan colour decide pannum. Layout shift illa. */
var modalOpenedAt = 0, wasVisible = false, lastWakeAt = 0;
var trackedCtrl = null, trackedPhase = 'off', trackedReady = false;

function el(id) { return document.getElementById(id); }
function modalVisible() {
  var m = el('vbkFullBillingAiModal');
  return !!(m && !m.classList.contains('hidden') && m.style.display !== 'none');
}
function debugState() {
  try {
    if (typeof window.vbkExposeVoiceDebug === 'function') {
      var d = window.vbkExposeVoiceDebug();
      if (d && d.mic) return d;
    }
  } catch (e) {}
  return null;
}
function setTracked(ctrl, phase, ready) {
  if (ctrl !== trackedCtrl) return;
  trackedPhase = phase;
  trackedReady = !!ready;
  sync();
}

/* Billing controller-oda actual phase track pannu. Loose/stock
   controller targetMode vera, avanga lite-a touch panna maataanga. */
function wrapFactory(name) {
  var orig = window[name];
  if (typeof orig !== 'function' || orig.__vbk94) return;
  var wrapped = function (opts) {
    if (!opts || opts.targetMode !== 'billing') return orig.call(this, opts);
    var ctrl = null;
    var copy = {};
    Object.keys(opts).forEach(function (k) { copy[k] = opts[k]; });
    function phaseFromCallback(kind, text) {
      if (!ctrl || ctrl !== trackedCtrl || trackedPhase === 'off') return;
      var s = String(text || '');
      if (/paused/i.test(s)) { setTracked(ctrl, 'off', false); return; }
      if (kind === 'error' || kind === 'fallback') {
        setTracked(ctrl, 'off', false); return;
      }
      if (kind === 'hearing' || kind === 'meter' ||
          kind === 'interim' || kind === 'transcript' || kind === 'rich') {
        setTracked(ctrl, 'on', true); return;
      }
      /* Live/Mic ON status: start promise mudinja apram illa
         resume reconnect-la dhaan green. Socket ready aanaalum
         mic stream innum open aagala-na green kaatadhu. */
      if (kind === 'status' && trackedReady &&
          /(^|\s)(live|mic on|listening|hearing)\b/i.test(s)) {
        setTracked(ctrl, 'on', true);
      }
    }
    [['onStatus', 'status'], ['onInterim', 'interim'],
     ['onTranscript', 'transcript'], ['onRichResult', 'rich'],
     ['onHearing', 'hearing'], ['onLiveMeter', 'meter'],
     ['onError', 'error'], ['onAudioFallbackNeeded', 'fallback']]
    .forEach(function (pair) {
      var fn = opts[pair[0]];
      copy[pair[0]] = function () {
        phaseFromCallback(pair[1], arguments[0]);
        if (typeof fn === 'function') return fn.apply(this, arguments);
      };
    });
    ctrl = orig.call(this, copy);
    if (!ctrl || typeof ctrl !== 'object') return ctrl;
    trackedCtrl = ctrl;
    trackedPhase = 'off';
    trackedReady = false;
    ['start', 'resume', 'pause', 'stop'].forEach(function (method) {
      var fn = ctrl[method];
      if (typeof fn !== 'function' || fn.__vbk94) return;
      var wrappedMethod = function () {
        if (method === 'pause' || method === 'stop') {
          var r0 = fn.apply(this, arguments);
          setTracked(ctrl, 'off', false);
          return r0;
        }
        setTracked(ctrl, 'starting', method === 'resume');
        var r;
        try { r = fn.apply(this, arguments); }
        catch (e) { setTracked(ctrl, 'off', false); throw e; }
        if (r && typeof r.then === 'function') {
          r.then(function (ok) {
            if (ok === false) setTracked(ctrl, 'off', false);
            else setTracked(ctrl, 'on', true);
          }, function () { setTracked(ctrl, 'off', false); });
        } else if (r === false) {
          setTracked(ctrl, 'off', false);
        } else if (method === 'resume') {
          /* Live resume promise tharadhu; reconnect status/heard
             vandha dhaan green. Continuous resume promise tharum. */
          setTracked(ctrl, 'starting', true);
        } else {
          setTracked(ctrl, 'on', true);
        }
        return r;
      };
      wrappedMethod.__vbk94 = true;
      ctrl[method] = wrappedMethod;
    });
    return ctrl;
  };
  wrapped.__vbk94 = true;
  window[name] = wrapped;
}
wrapFactory('vbkCreateLiveMic');
wrapFactory('vbkCreateIosContinuousMic');
wrapFactory('vbkCreateContinuousAudioMic');

function engineState() {
  if (!modalVisible()) return 'off';
  var d = debugState();
  if (!d) {
    return (window._vbkVoiceDiag && window._vbkVoiceDiag.listening)
      ? 'on' : 'off';
  }
  var mic = d.mic;
  var diag = d.diag || window._vbkVoiceDiag || {};
  if (!mic.active || mic.paused) return 'off';
  if (mic.iosVadController) {
    var ctrl = mic.iosVadController;
    if (typeof ctrl.isPaused === 'function' && ctrl.isPaused()) return 'off';
    if (ctrl === trackedCtrl) {
      if (trackedPhase === 'on' &&
          typeof ctrl.isRunning === 'function' && !ctrl.isRunning()) {
        return 'starting';
      }
      return trackedPhase;
    }
    if (diag.listening &&
        (typeof ctrl.isRunning !== 'function' || ctrl.isRunning())) {
      return 'on';
    }
    return 'starting';
  }
  if (mic.media) {
    var trackLive = !mic.stream || !mic.stream.getAudioTracks ||
      mic.stream.getAudioTracks().some(function (t) {
        return t.readyState === 'live';
      });
    return (mic.media.state === 'recording' && trackLive)
      ? 'on' : 'starting';
  }
  if (diag.listening && mic.rec) return 'on';
  /* Active session, engine innum confirm aagala / restart gap:
     amber dhaan, fake green illa. */
  return 'starting';
}

function ensureStyle() {
  if (el('vbkMicLightStyle94')) return;
  var st = document.createElement('style');
  st.id = 'vbkMicLightStyle94';
  st.textContent =
    '#vbkMicStatePill91{display:none!important}' +
    '#vbkFullBillingAiModal #fsAiMicStateBadge{display:none!important}' +
    '#vbkFullBillingAiModal #fsAiMobSecBtn_live::after{content:none!important}' +
    '#vbkFullBillingAiModal #fsAiMobSecBtn_live.vbk-mic-on{border-color:rgba(245,208,118,.35)!important;box-shadow:none!important}' +
    '#vbkFullBillingAiModal #fsAiMicOrbBtn{position:relative!important;overflow:visible!important}' +
    '#vbkFullBillingAiModal #fsAiMicOrbBtn.vbk-mic-on{box-shadow:none!important}' +
    '#vbkMicLight94{position:absolute;top:3px;right:3px;width:9px;height:9px;' +
      'border-radius:999px;border:1.5px solid #05070e;pointer-events:none;z-index:3;' +
      'background:#ef4444;box-shadow:0 0 5px rgba(239,68,68,.75)}' +
    '#vbkMicLight94.starting{background:#f59e0b;box-shadow:0 0 6px rgba(245,158,11,.8)}' +
    '#vbkMicLight94.on{background:#22c55e;box-shadow:0 0 7px rgba(34,197,94,.9);' +
      'animation:vbkMicLightPulse94 1.4s ease-in-out infinite}' +
    '@keyframes vbkMicLightPulse94{0%,100%{opacity:1}50%{opacity:.55}}' +
    '@media (prefers-reduced-motion:reduce){#vbkMicLight94.on{animation:none}}';
  document.head.appendChild(st);
}
function ensureLight() {
  ensureStyle();
  var pill = el('vbkMicStatePill91');
  if (pill && pill.parentNode) pill.parentNode.removeChild(pill);
  var orb = el('fsAiMicOrbBtn');
  if (!orb) return null;
  var light = el('vbkMicLight94');
  if (!light) {
    light = document.createElement('span');
    light.id = 'vbkMicLight94';
    light.setAttribute('aria-hidden', 'true');
    orb.appendChild(light);
  } else if (light.parentNode !== orb) {
    orb.appendChild(light);
  }
  return light;
}

function sync() {
  var vis = modalVisible();
  if (vis && !wasVisible) modalOpenedAt = Date.now();
  wasVisible = vis;
  var light = ensureLight();
  if (!light) return;
  var state = vis ? engineState() : 'off';
  if (light.className !== state) light.className = state;
  var orb = el('fsAiMicOrbBtn');
  if (orb) {
    var label = state === 'on' ? 'Microphone on, listening. Tap to pause'
      : state === 'starting' ? 'Microphone starting'
      : 'Microphone off. Tap to start';
    if (orb.getAttribute('aria-label') !== label) {
      orb.setAttribute('aria-label', label);
    }
    if (orb.title !== label) orb.title = label;
  }
  /* Modal open, engine active-e illa, user pause-um pannala-na
     5 sec-ku oru wake. Pause/permission-off state-la wake illa. */
  if (vis && state === 'off' && Date.now() - modalOpenedAt > 5000 &&
      Date.now() - lastWakeAt > 5000 &&
      typeof window.vbkWakeMicInstantly === 'function') {
    var d = debugState();
    if (d && !d.mic.active && !d.mic.paused) {
      lastWakeAt = Date.now();
      try { window.vbkWakeMicInstantly(); } catch (e) {}
    }
  }
}
setInterval(sync, 150);
sync();
window.__vbkMicLight94 = { state: engineState, sync: sync };
})();
