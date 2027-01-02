/* Step90: voice modal open aaguradhukku munnadiye start aana mic-a
   tick kill panna koodadhu — modal visible-a irundhu hide aana
   (section vittu pona) mattum OFF, thirumba vandha ON.
   Step82: mic section vittu veliya pona OFF, again andha section vandha ON.
   Ella mic section-um: Voice Billing modal, Loose, Stock Update, Simple Billing.
   User Stop press pannina thirumba on aagadhu. */
(function () {
  'use strict';
  var resume = { voice: false, loose: null, stock: false, billing: false };
  var internal = false;
  function call(fn) { internal = true; try { if (typeof fn === 'function') fn(); } catch (_) {} internal = false; }
  function vis(id) {
    var el = document.getElementById(id);
    if (!el || document.hidden) return false;
    if (el.classList && el.classList.contains('hidden')) return false;
    try { var s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden'; }
    catch (_) { return true; }
  }
  function bare(name) { try { return eval(name); } catch (_) { return undefined; } }

  /* User Stop press panna resume cancel — section vittu pona mattum resume */
  function wrapStop(name, key, sectionId) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__step82) return;
    var wrapped = function () {
      if (!internal && vis(sectionId)) resume[key] = (key === 'loose' ? null : false);
      return orig.apply(this, arguments);
    };
    wrapped.__step82 = true;
    window[name] = wrapped;
  }
  wrapStop('stopFullBillingAiV62', 'voice', 'vbkFullBillingAiModal');
  wrapStop('stopStockAi', 'stock', 'advSec_scan');
  wrapStop('stopBillingAi', 'billing', 'simSec_billing');
  var origToggleLoose = window.toggleLooseVoiceMode;
  if (typeof origToggleLoose === 'function' && !origToggleLoose.__step82) {
    var wl = function (section) {
      if (!internal && window._looseMicTarget === section) resume.loose = null;
      return origToggleLoose.apply(this, arguments);
    };
    wl.__step82 = true;
    window.toggleLooseVoiceMode = wl;
  }

  var voiceWasVisible = false;
  function tick() {
    /* 1) Voice Billing modal */
    var voiceOn = !!(window.isListening || window.continuousVoiceActive ||
      (window._vbkVoiceDiag && window._vbkVoiceDiag.listening));
    var voiceVis = vis('vbkFullBillingAiModal');
    if (!voiceVis) {
      /* Step90: modal oru vaati visible aagi hide aana dhaan section
         vittu ponadhu. Open aaguradhukku munnadi start aana mic /
         Simple Billing mic (shared isListening flag) kill aagadhu. */
      if (voiceOn && voiceWasVisible && !vis('simSec_billing')) {
        resume.voice = true; call(window.stopFullBillingAiV62);
      }
    } else if (resume.voice && !voiceOn) {
      resume.voice = false;
      call(window.vbkWakeMicInstantly || window.openFullBillingAiV62);
    }
    voiceWasVisible = voiceVis;
    /* 2) Loose */
    if (!vis('simSec_loose')) {
      if (window._looseMicTarget) { resume.loose = window._looseMicTarget; call(window.stopLooseVoiceMode); }
    } else if (resume.loose && !window._looseMicTarget) {
      var target = resume.loose; resume.loose = null;
      call(function () { window.toggleLooseVoiceMode(target); });
    }
    /* 3) Stock Update */
    var stockLbl = document.getElementById('btnStockAiLabel');
    var stockOn = bare('stockAiActive') === true ||
      (stockLbl && /listening/i.test(stockLbl.textContent || ''));
    if (!vis('advSec_scan')) {
      if (stockOn) { resume.stock = true; call(window.stopStockAi); }
    } else if (resume.stock && !stockOn) {
      resume.stock = false;
      call(window.toggleStockAiStart);
    }
    /* 4) Simple Billing mic */
    var billingOn = bare('billingAiActive') === true;
    if (!vis('simSec_billing')) {
      if (billingOn) { resume.billing = true; call(window.stopBillingAi); }
    } else if (resume.billing && !billingOn) {
      resume.billing = false;
      call(window.startBillingMicCycle || window.toggleBillingAiStart);
    }
  }
  setInterval(tick, 600);
  window.__step82MicSection = { resume: resume, tick: tick };
})();
