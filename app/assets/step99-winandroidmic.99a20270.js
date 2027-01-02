/* Step99 — Windows + Android web app: ella voice mic-um work aaganum.
   Root causes:
   1. Pala mic section (Voice Billing / Loose / Stock / Simple) watchdogs
      + resume timers onnu onna abort panni, abort aana section-oda onend
      thirumba restart spawn panni, rendu mic-um ping-pong sanda — edhuvum
      kekkadhu. Fix: pudhu mic start aana pazhaya mic "dead" — adhu onend/
      onerror/onresult app restart logic-a trigger pannaadhu.
   2. Android-la 30-60ms restart loop Chrome-a not-allowed/aborted loop-la
      thallum. Fix: start throttle + fast-end backoff (app restart timers
      appadiye, start mattum konjam gap-oda pogum).
   3. mic-fix auto-restart + app restart rendu-me oditu irundhudhu.
      Fix: mic-fix restart off, app layer dhaan ore restart owner.
   4. Windows Edge / Firefox, Android Firefox/WebView: SpeechRecognition
      service illa (service-not-allowed / SR-e illa) — pazhaya recorder
      fallback Gemini key illama silent-a fail aagum. Fix: andha browser-la
      Voice Billing + Loose + Stock ellaame Gemini Live mic (iPhone-la
      work aagura adhe engine, getUserMedia + live words) use pannum.
      Live-um fail aana ore vaati pazhaya SR path try pannum.
   iPhone touch pannala. */
(function () {
  'use strict';
  if (window.__vbkStep99) return;
  window.__vbkStep99 = true;

  var ua = navigator.userAgent || '';
  var isIos = /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIos) return;
  var isAndroid = /Android/i.test(ua);
  var isWindows = /Windows/i.test(ua);
  var isEdge = /Edg\//i.test(ua);
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  function el(id) { return document.getElementById(id); }
  function banner(msg) {
    if (typeof window.vbkMicBanner === 'function') { window.vbkMicBanner(msg, true); return; }
    var b = el('vbkMicLiveBanner');
    if (!b) {
      b = document.createElement('div');
      b.id = 'vbkMicLiveBanner';
      b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:96px;z-index:99999;' +
        'background:#991b1b;color:#fff;font-weight:700;font-size:14px;padding:8px 16px;border-radius:999px;' +
        'box-shadow:0 6px 20px rgba(0,0,0,.35);pointer-events:none;max-width:92vw;text-align:center';
      document.body.appendChild(b);
    }
    b.textContent = msg;
    b.style.display = 'block';
    clearTimeout(b._t);
    b._t = setTimeout(function () { b.style.display = 'none'; }, 6500);
  }
  function permissionHelp() {
    if (isAndroid) return '🔒 No mic permission — Chrome ⋮ menu → Settings → Site settings → Microphone → Allow vbktech.in, then tap mic again';
    if (isWindows) return '🔒 No mic permission — tap the lock 🔒 icon in the address bar → Microphone → Allow. Windows Settings → Privacy → Microphone must be ON';
    return '🔒 No mic permission — Allow Microphone in browser settings, then tap mic again';
  }

  /* SR service indha browser-la nambalama? Edge-la SR irundhaalum
     service-not-allowed dhaan varum; Live dhaan reliable. */
  function srUsable() {
    return !!SR && !isEdge && !window.__vbkSrDead;
  }
  function useLive() {
    return !srUsable() && typeof window.vbkCreateLiveMic === 'function' &&
      navigator.onLine !== false && !window.__vbk99LiveFailed;
  }

  /* ================= 1-3. SR prototype guard ================= */
  var srWorked = false, srFails = 0;
  if (SR && SR.prototype && !SR.prototype.__vbk99) {
    var proto = SR.prototype;
    proto.__vbk99 = true;
    var prevStart = proto.start, prevStop = proto.stop, prevAbort = proto.abort;
    var active = null, lastEndAt = 0, fastEnds = 0;

    function kill(rec) {
      rec.__vbk99Dead = true;
      rec.__vbkWantListen = false; /* mic-fix auto-restart off */
      clearTimeout(rec.__vbk99Timer);
      rec.__vbk99Pending = false;
    }
    function wrapHandlers(rec) {
      ['onresult', 'onerror', 'onend'].forEach(function (prop) {
        var h = rec[prop];
        if (typeof h === 'function' && !h.__vbk99) {
          var w = function () {
            if (rec.__vbk99Dead) return; /* superseded/stopped: restart spawn pannaadha */
            return h.apply(this, arguments);
          };
          w.__vbk99 = true;
          try { rec[prop] = w; } catch (e) {}
        }
      });
      if (!rec.__vbk99Wired) {
        rec.__vbk99Wired = true;
        rec.addEventListener('result', function () {
          srWorked = true; srFails = 0; fastEnds = 0;
          window.__vbkSrDead = false;
        });
        rec.addEventListener('error', function (ev) {
          var err = ev && ev.error;
          if (err === 'language-not-supported') {
            try { rec.lang = 'en-IN'; } catch (e) {}
          } else if (!srWorked &&
              (err === 'service-not-allowed' || err === 'network' || err === 'audio-capture')) {
            /* SR service indha browser-la work aagala — adutha press-la
               Live mic fallback pogum (Edge/WebView/Firefox mari). */
            if (++srFails >= 3) window.__vbkSrDead = true;
          }
        });
        rec.addEventListener('end', function () {
          rec.__vbk99Running = false;
          rec.__vbkWantListen = false; /* app layer dhaan restart owner */
          if (active === rec) active = null;
          var lived = Date.now() - (rec.__vbk99StartedAt || Date.now());
          lastEndAt = Date.now();
          if (lived < 800) fastEnds++; else fastEnds = 0;
        });
      }
    }

    proto.start = function () {
      var rec = this;
      if (rec.__vbk99Running || rec.__vbk99Pending) return;
      try {
        rec.interimResults = true;
        rec.continuous = !isAndroid; /* Android: false + app restart; Windows: continuous */
        rec.maxAlternatives = isAndroid ? 3 : 5;
        if (!rec.lang || rec.lang === 'en-US' || rec.lang === 'auto' || rec.lang === 'tanglish') {
          rec.lang = 'en-IN';
        }
      } catch (e) {}
      wrapHandlers(rec);
      /* Ore mic dhaan: pazhadha dead aakitu abort — adhu onend
         thirumba spawn panni sanda poda mudiyaadhu. */
      if (active && active !== rec && (active.__vbk99Running || active.__vbk99Pending)) {
        kill(active);
        active.__vbk99Running = false;
        try { prevAbort.call(active); } catch (e) {}
      }
      rec.__vbk99Dead = false;
      var now = Date.now();
      var minGap = isAndroid ? 350 : 200;
      var wait = 0;
      if (lastEndAt && now - lastEndAt < minGap) wait = minGap - (now - lastEndAt);
      if (fastEnds >= 3) wait = Math.max(wait, Math.min(1500, 300 * fastEnds));
      var doStart = function () {
        rec.__vbk99Pending = false;
        if (rec.__vbk99Dead) return;
        rec.__vbk99Running = true;
        rec.__vbk99StartedAt = Date.now();
        active = rec;
        try {
          prevStart.call(rec);
        } catch (e) {
          rec.__vbk99Running = false;
          if (active === rec) active = null;
          lastEndAt = Date.now();
          if (e && e.name === 'InvalidStateError') {
            /* Chrome pazhaya session innum close aagala — gap vittu retry */
            rec.__vbk99Pending = true;
            rec.__vbk99Timer = setTimeout(doStart, 400);
            return;
          }
          throw e;
        }
      };
      if (wait > 0) {
        rec.__vbk99Pending = true;
        active = rec;
        rec.__vbk99Timer = setTimeout(doStart, wait);
      } else {
        doStart();
      }
    };
    proto.stop = function () {
      kill(this);
      this.__vbk99Running = false;
      if (active === this) active = null;
      try { return prevStop.apply(this, arguments); } catch (e) {}
    };
    proto.abort = function () {
      kill(this);
      this.__vbk99Running = false;
      if (active === this) active = null;
      try { return prevAbort.apply(this, arguments); } catch (e) {}
    };
  }

  /* ================= 4. Live mic fallback (SR illadha browser) ================= */
  var live = { billing: null, loose: null, stock: null };
  var liveSection = null;
  var hideTimers = {};

  function langFor(kind) {
    var chosen = kind === 'billing' ? window.billingMicLang
      : kind === 'loose' ? window.looseMicLang : window.stockMicLang;
    if (chosen && chosen !== 'auto' && chosen !== 'tanglish') return chosen;
    var pref = window.currentUser && window.currentUser.lang;
    if (pref && pref !== 'auto' && pref !== 'tanglish') return pref;
    return kind === 'billing' ? 'auto' : 'ta-IN';
  }
  function showWords(kind, section, txt) {
    if (kind === 'billing') {
      var w = el('fsAiLiveWords');
      if (w) { w.style.display = 'block'; w.textContent = '🎤 ' + txt; }
      if (typeof window.setBillingAiCaption === 'function') {
        try { window.setBillingAiCaption('🎤 ' + txt); } catch (e) {}
      }
    } else if (kind === 'loose') {
      var cap = el('looseLiveSpokenCaption');
      if (cap) {
        cap.style.display = 'flex';
        cap.style.visibility = 'visible';
        cap.style.opacity = '1';
        var span = cap.querySelector('span:last-child');
        if (span) span.textContent = '🎤 ' + txt; else cap.textContent = '🎤 ' + txt;
      }
      var inp = el(section === 'bottom' ? 'looseBottomVoiceCmd' : 'looseTopVoiceCmd');
      if (inp) inp.value = txt;
      var hint = el('looseAutoHint');
      if (hint) hint.textContent = '🎤 Hearing: ' + txt;
    } else {
      var sc = el('stockLiveSpokenCaption');
      if (sc) {
        sc.style.display = 'block';
        sc.style.visibility = 'visible';
        sc.style.opacity = '1';
        sc.textContent = '🎤 ' + txt;
      }
    }
  }
  function hideWordsLater(kind) {
    clearTimeout(hideTimers[kind]);
    hideTimers[kind] = setTimeout(function () {
      var cap = el(kind === 'loose' ? 'looseLiveSpokenCaption' : 'stockLiveSpokenCaption');
      if (cap) cap.style.display = 'none';
    }, 900);
  }
  function uiOn(kind, section) {
    if (kind === 'billing') {
      var m = el('vbkFullBillingAiModal');
      if (m) m.classList.remove('hidden');
      var sec = el('fsAiLiveSectionMob');
      if (sec) sec.classList.add('is-open');
      var st = el('fsAiStatusLine');
      if (st) st.textContent = '🎙️ Mic ON — speak now';
      showWords(kind, section, 'Speak now — words appear live below...');
      if (typeof window.setFsAiMobileTab === 'function') {
        try { window.setFsAiMobileTab('cart'); } catch (e) {}
      }
      if (typeof window.renderFsAiCartV62 === 'function') {
        try { window.renderFsAiCartV62(); } catch (e) {}
      }
    } else if (kind === 'loose') {
      var top = el('looseTopMicLabel'), bot = el('looseBottomMicLabel');
      if (top) top.textContent = section === 'top' ? '🔴 Listening...' : 'Speak Base Rate';
      if (bot) bot.textContent = section === 'bottom' ? '🔴 Listening...' : 'Speak Weight / ₹';
      showWords(kind, section, 'Speak now…');
    } else {
      var lbl = el('btnStockAiLabel'), icon = el('btnStockAiIcon'), stopBtn = el('btnStockAiStop');
      if (lbl) lbl.textContent = 'Listening';
      if (icon) icon.textContent = '🔴';
      if (stopBtn) stopBtn.classList.remove('hidden');
      var sst = el('stockAiStatusText');
      if (sst) sst.textContent = '🟢 Stock AI ON — speak product, qty, buy & sell rate';
      showWords(kind, section, 'Speak now…');
    }
  }
  function uiOff(kind) {
    if (kind === 'loose') {
      var top = el('looseTopMicLabel'), bot = el('looseBottomMicLabel');
      if (top) top.textContent = 'Speak Base Rate';
      if (bot) bot.textContent = 'Speak Weight / ₹';
      var cap = el('looseLiveSpokenCaption');
      if (cap) cap.style.display = 'none';
    } else if (kind === 'stock') {
      var lbl = el('btnStockAiLabel'), icon = el('btnStockAiIcon'), stopBtn = el('btnStockAiStop');
      if (lbl) lbl.textContent = 'Start';
      if (icon) icon.textContent = '🎙️';
      if (stopBtn) stopBtn.classList.add('hidden');
      var sst = el('stockAiStatusText');
      if (sst) sst.textContent = 'Stopped — press Start to turn on Stock AI';
      var sc = el('stockLiveSpokenCaption');
      if (sc) sc.style.display = 'none';
    }
  }
  function stopLive(kind) {
    if (live[kind]) { try { live[kind].stop(); } catch (e) {} live[kind] = null; }
    if (kind === 'loose') {
      liveSection = null;
      if (window._looseMicTarget) window._looseMicTarget = null;
    }
    clearTimeout(hideTimers[kind]);
  }
  function stopAllLive(except) {
    ['billing', 'loose', 'stock'].forEach(function (k) {
      if (k !== except && live[k]) { stopLive(k); uiOff(k); }
    });
  }

  function startLive(kind, section, origFn, origThis, origArgs) {
    stopAllLive(kind);
    stopLive(kind);
    if (typeof window.vbkReleaseAllActiveMics === 'function') {
      try { window.vbkReleaseAllActiveMics(kind); } catch (e) {}
    }
    var lang = langFor(kind);
    var fellBack = false;
    var ctrl = window.vbkCreateLiveMic({
      langHint: lang,
      targetMode: kind,
      onInterim: function (t) {
        var txt = String(t || '').trim();
        if (!txt || live[kind] !== ctrl) return;
        clearTimeout(hideTimers[kind]);
        showWords(kind, kind === 'loose' ? liveSection : section, txt);
        if (kind === 'billing' && typeof window.vbkVoiceFastInterim === 'function') {
          try { window.vbkVoiceFastInterim(txt); } catch (e) {}
        }
      },
      onTranscript: function (txt) {
        var clean = String(txt || '').trim();
        if (!clean || live[kind] !== ctrl) return;
        showWords(kind, kind === 'loose' ? liveSection : section, clean);
        try {
          if (kind === 'billing') {
            /* VM/VAUTO wrap indha vazhiya dhaan pogum */
            if (typeof window.processBillingUtteranceOnce === 'function') {
              window.processBillingUtteranceOnce(clean);
            }
          } else if (kind === 'loose') {
            if (typeof window.handleLooseVoiceCompleted === 'function') {
              window.handleLooseVoiceCompleted(liveSection || section, clean, lang);
            }
            hideWordsLater(kind);
          } else {
            if (typeof window.parseStockAiUtterance === 'function') {
              window.parseStockAiUtterance(clean);
            }
            hideWordsLater(kind);
          }
        } catch (e) {}
      },
      onStatus: function (s) {
        if (kind === 'billing') {
          var st = el('fsAiStatusLine');
          if (st && s) st.textContent = s;
        }
      },
      onError: function (msg) {
        if (fellBack || live[kind] !== ctrl) return;
        fellBack = true;
        stopLive(kind);
        uiOff(kind);
        var denied = /not.?allowed|permission|denied/i.test(String(msg || ''));
        if (denied) { banner(permissionHelp()); return; }
        /* Live fail: SR irundha ore vaati pazhaya path (Edge pudhu
           version-la SR work aagalam), illana guidance. */
        window.__vbk99LiveFailed = true;
        setTimeout(function () { window.__vbk99LiveFailed = false; }, 60000);
        if (SR && origFn) {
          try { origFn.apply(origThis, origArgs || []); return; } catch (e) {}
        }
        banner('🎙️ Voice could not connect — check internet, then tap mic again in Chrome');
      }
    });
    live[kind] = ctrl;
    if (kind === 'loose') {
      liveSection = section;
      window._looseMicTarget = section;
    }
    uiOn(kind, section);
    var p;
    try { p = ctrl.start(); } catch (e) { p = null; }
    if (p && typeof p.catch === 'function') p.catch(function () {});
    return true;
  }

  /* ---------- entry-point wrappers ---------- */
  function wrap(name, make) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__vbk99) return;
    var wrapped = make(orig);
    wrapped.__vbk99 = true;
    /* pazhaya wrapper flags preserve — avanga tick thirumba wrap pannaadhu */
    ['_step66', '_v111', '_v3Wrapped', '__vbk84'].forEach(function (f) {
      if (orig[f]) wrapped[f] = true;
    });
    window[name] = wrapped;
  }
  function wrapAll() {
    wrap('openFullBillingAiV62', function (orig) {
      return function () {
        if (useLive()) return startLive('billing', null, orig, this, arguments);
        stopAllLive(null);
        return orig.apply(this, arguments);
      };
    });
    wrap('vbkWakeMicInstantly', function (orig) {
      return function () {
        if (live.billing) return; /* Live oditu iruku, wake abort pannaadha */
        if (useLive()) return startLive('billing', null, orig, this, arguments);
        return orig.apply(this, arguments);
      };
    });
    wrap('toggleFsAiMicPauseV62', function (orig) {
      return function () {
        if (live.billing) {
          stopLive('billing');
          var st = el('fsAiStatusLine');
          if (st) st.textContent = '⏸️ Mic paused — tap Resume to continue';
          return;
        }
        return orig.apply(this, arguments);
      };
    });
    wrap('stopFullBillingAiV62', function (orig) {
      return function () {
        stopLive('billing');
        return orig.apply(this, arguments);
      };
    });
    wrap('startBillingMicCycle', function (orig) {
      return function () {
        if (live.billing) return;
        if (useLive()) return startLive('billing', null, orig, this, arguments);
        return orig.apply(this, arguments);
      };
    });
    wrap('stopBillingAi', function (orig) {
      return function () {
        stopLive('billing');
        return orig.apply(this, arguments);
      };
    });
    wrap('toggleLooseVoiceMode', function (orig) {
      return function (section) {
        if (live.loose) {
          if (liveSection === section) {
            stopLive('loose');
            uiOff('loose');
            return;
          }
          liveSection = section;
          window._looseMicTarget = section;
          uiOn('loose', section);
          return;
        }
        if (useLive()) return startLive('loose', section, orig, this, arguments);
        stopAllLive(null);
        return orig.apply(this, arguments);
      };
    });
    wrap('stopLooseVoiceMode', function (orig) {
      return function () {
        var was = !!live.loose;
        stopLive('loose');
        var r = orig.apply(this, arguments);
        if (was) uiOff('loose');
        return r;
      };
    });
    wrap('toggleStockAiStart', function (orig) {
      return function () {
        if (live.stock) {
          stopLive('stock');
          uiOff('stock');
          return;
        }
        if (useLive()) return startLive('stock', null, orig, this, arguments);
        stopAllLive(null);
        return orig.apply(this, arguments);
      };
    });
    wrap('stopStockAi', function (orig) {
      return function () {
        var was = !!live.stock;
        stopLive('stock');
        var r = orig.apply(this, arguments);
        if (was) uiOff('stock');
        return r;
      };
    });
  }
  wrapAll();
  var tries = 0;
  var iv = setInterval(function () {
    wrapAll();
    if (++tries > 40) clearInterval(iv);
  }, 500);

  window.__vbkStep99Test = {
    isAndroid: isAndroid, isWindows: isWindows, isEdge: isEdge,
    srUsable: srUsable, useLive: useLive,
    state: function () {
      return { billing: !!live.billing, loose: !!live.loose, stock: !!live.stock,
        looseSection: liveSection, srDead: !!window.__vbkSrDead };
    },
    stopAllLive: function () { stopAllLive(null); }
  };
})();
