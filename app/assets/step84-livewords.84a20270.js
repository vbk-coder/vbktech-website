/* Step84 — Voice / Loose / Stock mic: pesa pesa ovvoru word-um live theriyanum.
   Root cause (iPhone): Gemini Live interim engine (vbkCreateLiveMic,
   onInterim) Voice Billing-ku mattum wire aayirundhudhu. Loose mic
   toggle-la isIos-na straight recorder fallback, Stock mic-um iOS
   recorder dhaan — recorder-la interim words-e varadhu, final
   transcript mattum varum, adhayum Step83 process panna odane
   hide pannidum. Adhaan "thakkali 1kg" sonna words theriyala.
   Fix: Loose + Stock iPhone-layum adhe Live engine — onInterim
   caption-la ovvoru word-um live, onTranscript pazhaya handler
   (loose parse/cart, stock parse/duplicate-ask appadiye).
   Live fail aana pazhaya recorder fallback (oru vaati mattum).
   Final words 900ms kaati apram hide (Step83 rule appadiye).
   Android/Windows SR interim already live — touch pannala. */
(function () {
  'use strict';
  if (window.__vbkStep84) return;
  window.__vbkStep84 = true;

  var isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent || '') ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function el(id) { return document.getElementById(id); }
  function liveAvailable() {
    return isIos && typeof window.vbkCreateLiveMic === 'function' && navigator.onLine !== false;
  }

  var style = document.createElement('style');
  style.textContent =
    '#looseLiveSpokenCaption,#stockLiveSpokenCaption{font-size:18px!important;'
    + 'line-height:1.4!important;min-height:52px!important;font-weight:800!important}'
    + '#vbkFullBillingAiModal #fsAiLiveWords{display:block!important;visibility:visible!important;opacity:1!important}';
  document.head.appendChild(style);

  /* ---------- caption helpers: interim ovvoru word-um live ---------- */
  function showLooseWords(txt) {
    var cap = el('looseLiveSpokenCaption');
    if (!cap) return;
    cap.style.display = 'flex';
    cap.style.visibility = 'visible';
    cap.style.opacity = '1';
    var span = cap.querySelector('span:last-child');
    if (span) span.textContent = '🎤 ' + txt;
    else cap.textContent = '🎤 ' + txt;
    var inp = el(window._looseMicTarget === 'bottom' ? 'looseBottomVoiceCmd' : 'looseTopVoiceCmd');
    if (inp) inp.value = txt;
    var hint = el('looseAutoHint');
    if (hint) hint.textContent = '🎤 Hearing: ' + txt;
  }
  function hideLooseWords84() {
    var cap = el('looseLiveSpokenCaption');
    if (cap) cap.style.display = 'none';
  }
  function showStockWords(txt) {
    var cap = el('stockLiveSpokenCaption');
    if (!cap) return;
    cap.style.display = 'block';
    cap.style.visibility = 'visible';
    cap.style.opacity = '1';
    cap.textContent = '🎤 ' + txt;
  }
  function hideStockWords84() {
    var cap = el('stockLiveSpokenCaption');
    if (cap) cap.style.display = 'none';
  }

  /* ================= LOOSE live mic ================= */
  var looseLive = null;       /* ctrl */
  var looseSection = null;
  var looseHideTimer = null;
  var looseInterimAt = 0;

  function looseLang() {
    var chosen = window.looseMicLang ||
      (window.currentUser && window.currentUser.looseMicLang) || 'auto';
    return (!chosen || chosen === 'auto') ? 'ta-IN' : chosen;
  }
  function looseLabels(section, on) {
    var top = el('looseTopMicLabel'), bot = el('looseBottomMicLabel');
    if (top) top.textContent = on && section === 'top' ? '🔴 Listening...' : 'Speak Base Rate';
    if (bot) bot.textContent = on && section === 'bottom' ? '🔴 Listening...' : 'Speak Weight / ₹';
  }
  function stopLooseLive() {
    if (looseLive) { try { looseLive.stop(); } catch (e) {} looseLive = null; }
    looseSection = null;
    clearTimeout(looseHideTimer);
  }

  function startLooseLive(section, origToggle) {
    var lang = looseLang();
    window._looseMicTarget = section;
    looseSection = section;
    looseLabels(section, true);
    showLooseWords('Speak now…');
    var fellBack = false;
    var ctrl = window.vbkCreateLiveMic({
      langHint: lang,
      targetMode: 'loose',
      onInterim: function (t) {
        var txt = String(t || '').trim();
        if (!txt || looseLive !== ctrl) return;
        looseInterimAt = Date.now();
        clearTimeout(looseHideTimer);
        if (window._looseMicTarget !== section) window._looseMicTarget = section;
        showLooseWords(txt);
      },
      onTranscript: function (txt) {
        var clean = String(txt || '').trim();
        if (!clean || looseLive !== ctrl) return;
        if (typeof window.handleLooseVoiceCompleted === 'function') {
          try { window.handleLooseVoiceCompleted(section, clean, lang); } catch (e) {}
        }
        /* final words konja neram kaati apram hide */
        showLooseWords(clean);
        clearTimeout(looseHideTimer);
        looseHideTimer = setTimeout(function () {
          if (Date.now() - looseInterimAt > 800) hideLooseWords84();
        }, 900);
      },
      onStatus: function (s) {
        var hint = el('looseAutoHint');
        if (hint && s && !/Hearing:/.test(hint.textContent || '')) hint.textContent = s;
      },
      onError: function () {
        if (fellBack || looseLive !== ctrl) return;
        fellBack = true;
        stopLooseLive();
        window._looseMicTarget = null;
        looseLabels(section, false);
        /* pazhaya recorder path — words final-la dhaan varum, aana mic work aagum */
        try { origToggle.call(window, section); } catch (e) {}
      }
    });
    looseLive = ctrl;
    var p;
    try { p = ctrl.start(); } catch (e) { p = null; }
    if (p && typeof p.catch === 'function') p.catch(function () {});
    return true;
  }

  function wrapLoose() {
    var origToggle = window.toggleLooseVoiceMode;
    if (typeof origToggle === 'function' && !origToggle.__vbk84) {
      var wToggle = function (section) {
        if (!liveAvailable()) return origToggle.apply(this, arguments);
        if (looseLive) {
          if (looseSection === section) {
            /* same section press = stop */
            stopLooseLive();
            window._looseMicTarget = null;
            looseLabels(section, false);
            hideLooseWords84();
            return;
          }
          /* vera section: adhe live socket, target mattum maarum */
          looseSection = section;
          window._looseMicTarget = section;
          looseLabels(section, true);
          showLooseWords('Speak now…');
          return;
        }
        if (window._looseMicTarget || window._looseRecObj || window._looseAudioCtrl) {
          return origToggle.apply(this, arguments);
        }
        if (typeof window.vbkReleaseAllActiveMics === 'function') {
          try { window.vbkReleaseAllActiveMics('loose'); } catch (e) {}
        }
        return startLooseLive(section, origToggle);
      };
      wToggle.__vbk84 = true;
      window.toggleLooseVoiceMode = wToggle;
    }
    var origStop = window.stopLooseVoiceMode;
    if (typeof origStop === 'function' && !origStop.__vbk84) {
      var wStop = function () {
        stopLooseLive();
        return origStop.apply(this, arguments);
      };
      wStop.__vbk84 = true;
      window.stopLooseVoiceMode = wStop;
    }
    var origLang = window.setLooseMicLang;
    if (typeof origLang === 'function' && !origLang.__vbk84) {
      var wLang = function (lang) {
        if (looseLive) {
          window.looseMicLang = lang;
          if (window.currentUser) {
            window.currentUser.looseMicLang = lang;
            if (typeof window.saveUser === 'function') { try { window.saveUser(); } catch (e) {} }
          }
          if (typeof window.updateVoiceLangPillGroup === 'function') {
            try { window.updateVoiceLangPillGroup('looseMicLang', lang); } catch (e) {}
          }
          if (typeof looseLive.setLang === 'function') {
            try { looseLive.setLang(lang === 'auto' ? 'ta-IN' : lang); } catch (e) {}
          }
          return;
        }
        return origLang.apply(this, arguments);
      };
      wLang.__vbk84 = true;
      window.setLooseMicLang = wLang;
    }
  }

  /* ================= STOCK live mic ================= */
  var stockLive = null;
  var stockHideTimer = null;
  var stockInterimAt = 0;

  function stockLang() {
    var chosen = window.stockMicLang ||
      (window.currentUser && window.currentUser.stockMicLang) || 'auto';
    return (!chosen || chosen === 'auto') ? 'ta-IN' : chosen;
  }
  function stockUi(on) {
    var lbl = el('btnStockAiLabel'), icon = el('btnStockAiIcon'), stopBtn = el('btnStockAiStop');
    if (lbl) lbl.textContent = on ? 'Listening' : 'Start';
    if (icon) icon.textContent = on ? '🔴' : '🎙️';
    if (stopBtn) stopBtn.classList.toggle('hidden', !on);
    var st = el('stockAiStatusText');
    if (st) st.textContent = on
      ? '🟢 Stock AI ON — speak product, qty, buy & sell rate'
      : 'Stopped — press Start to turn on Stock AI';
  }
  function stopStockLive() {
    if (stockLive) { try { stockLive.stop(); } catch (e) {} stockLive = null; }
    clearTimeout(stockHideTimer);
  }

  function startStockLive(origToggle) {
    var lang = stockLang();
    stockUi(true);
    showStockWords('Speak now…');
    var fellBack = false;
    var ctrl = window.vbkCreateLiveMic({
      langHint: lang,
      targetMode: 'stock',
      onInterim: function (t) {
        var txt = String(t || '').trim();
        if (!txt || stockLive !== ctrl) return;
        stockInterimAt = Date.now();
        clearTimeout(stockHideTimer);
        showStockWords(txt);
      },
      onTranscript: function (txt) {
        var clean = String(txt || '').trim();
        if (!clean || stockLive !== ctrl) return;
        if (typeof window.parseStockAiUtterance === 'function') {
          try { window.parseStockAiUtterance(clean); } catch (e) {}
        }
        showStockWords(clean);
        clearTimeout(stockHideTimer);
        stockHideTimer = setTimeout(function () {
          if (Date.now() - stockInterimAt > 800) hideStockWords84();
        }, 900);
      },
      onStatus: function () {},
      onError: function () {
        if (fellBack || stockLive !== ctrl) return;
        fellBack = true;
        stopStockLive();
        stockUi(false);
        try { origToggle.call(window); } catch (e) {}
      }
    });
    stockLive = ctrl;
    var p;
    try { p = ctrl.start(); } catch (e) { p = null; }
    if (p && typeof p.catch === 'function') p.catch(function () {});
    return true;
  }

  function wrapStock() {
    var origToggle = window.toggleStockAiStart;
    if (typeof origToggle === 'function' && !origToggle.__vbk84) {
      var wToggle = function () {
        if (!liveAvailable()) return origToggle.apply(this, arguments);
        if (stockLive) {
          stopStockLive();
          stockUi(false);
          hideStockWords84();
          return;
        }
        var lbl = el('btnStockAiLabel');
        if (lbl && /listening/i.test(lbl.textContent || '')) {
          return origToggle.apply(this, arguments);
        }
        if (typeof window.vbkReleaseAllActiveMics === 'function') {
          try { window.vbkReleaseAllActiveMics('stock'); } catch (e) {}
        }
        return startStockLive(origToggle);
      };
      wToggle.__vbk84 = true;
      window.toggleStockAiStart = wToggle;
    }
    var origStop = window.stopStockAi;
    if (typeof origStop === 'function' && !origStop.__vbk84) {
      var wStop = function () {
        var wasLive = !!stockLive;
        stopStockLive();
        var r = origStop.apply(this, arguments);
        if (wasLive) stockUi(false);
        return r;
      };
      wStop.__vbk84 = true;
      window.stopStockAi = wStop;
    }
    var origLang = window.setStockMicLang;
    if (typeof origLang === 'function' && !origLang.__vbk84) {
      var wLang = function (lang) {
        if (stockLive) {
          window.stockMicLang = lang;
          if (window.currentUser) {
            window.currentUser.stockMicLang = lang;
            if (typeof window.saveUser === 'function') { try { window.saveUser(); } catch (e) {} }
          }
          if (typeof window.updateVoiceLangPillGroup === 'function') {
            try { window.updateVoiceLangPillGroup('stkMicLang', lang); } catch (e) {}
          }
          if (typeof stockLive.setLang === 'function') {
            try { stockLive.setLang(lang === 'auto' ? 'ta-IN' : lang); } catch (e) {}
          }
          return;
        }
        return origLang.apply(this, arguments);
      };
      wLang.__vbk84 = true;
      window.setStockMicLang = wLang;
    }
  }

  /* Internal stop/toggle calls (lang change, section leave) wrapper-a
     bypass pannum — live ctrl thaniya oditu irundha watchdog niruthum.
     Recorder start aayitta live niruthum (rendu mic sanda varadhu). */
  function watchdog() {
    if (looseLive && (!window._looseMicTarget || window._looseAudioCtrl || window._looseRecObj)) {
      stopLooseLive();
      looseLabels(null, false);
    }
    if (stockLive) {
      var lbl = el('btnStockAiLabel');
      if (lbl && !/listening/i.test(lbl.textContent || '')) stopStockLive();
    }
  }

  function wrapAll() { wrapLoose(); wrapStock(); }
  wrapAll();
  var tries = 0;
  var iv = setInterval(function () {
    wrapAll();
    watchdog();
    if (++tries > 60) clearInterval(iv);
  }, 500);
  setInterval(watchdog, 700);

  window.__vbkStep84Test = {
    showLooseWords: showLooseWords,
    showStockWords: showStockWords,
    isIos: isIos,
    state: function () {
      return { looseLive: !!looseLive, looseSection: looseSection, stockLive: !!stockLive };
    }
  };
})();
