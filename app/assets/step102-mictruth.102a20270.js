/* Step102 — Mic truth: permission blocked-na "Listening" poi solla koodadhu,
   Loose/Stock toggle press panna correct-a ON/OFF aaganum (thana off
   aaga koodadhu), Stock voice overlay (words caption + Add/Edit card)
   open aaganum.
   Root causes:
   1. Ella mic UI-um start press panna odane "Listening / Mic ON" nu
      kaatitu irundhudhu — actual onstart/result varuradhukku munnadiye.
      Permission blocked aanaalum andha label ninnudum (poi).
   2. Stock toggle: pazhaya toggleStockAiStart active-na onnume pannaadhu
      (OFF-e aagadhu); Loose/Stock start aana konja nerathula vera
      watchdog/section tick niruthina toggle thana OFF aana mari theriyum.
   3. Stock words caption / pending card keezha maranju irundhudhu —
      open aana mariye theriyala. */
(function () {
  'use strict';
  if (window.__vbkStep102) return;
  window.__vbkStep102 = true;

  var ua = navigator.userAgent || '';
  var isAndroid = /Android/i.test(ua);
  var isWindows = /Windows/i.test(ua);
  var isIos = /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function el(id) { return document.getElementById(id); }
  function bare(name) { try { return eval(name); } catch (e) { return undefined; } }
  function vis(id) {
    var n = el(id);
    if (!n || document.hidden) return false;
    if (n.classList && n.classList.contains('hidden')) return false;
    try {
      var s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden') return false;
      var r = n.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    } catch (e) { return true; }
  }
  function permissionHelp() {
    if (isIos) return '🔒 No mic permission — Settings → Safari → Microphone → Allow, then tap mic again';
    if (isAndroid) return '🔒 No mic permission — Chrome ⋮ → Settings → Site settings → Microphone → Allow vbktech.in, then tap mic again';
    if (isWindows) return '🔒 No mic permission — address bar lock 🔒 → Microphone → Allow. Windows Settings → Privacy → Microphone ON';
    return '🔒 No mic permission — Allow Microphone in browser settings, then tap mic again';
  }
  function banner(msg) {
    if (typeof window.vbkMicBanner === 'function') { try { window.vbkMicBanner(msg, true); return; } catch (e) {} }
    var b = el('vbkMicLiveBanner');
    if (!b && document.body) {
      b = document.createElement('div');
      b.id = 'vbkMicLiveBanner';
      b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:96px;z-index:99999;' +
        'background:#991b1b;color:#fff;font-weight:700;font-size:14px;padding:8px 16px;border-radius:999px;' +
        'box-shadow:0 6px 20px rgba(0,0,0,.35);pointer-events:none;max-width:92vw;text-align:center';
      document.body.appendChild(b);
    }
    if (!b) return;
    b.textContent = msg;
    b.style.display = 'block';
    clearTimeout(b._t102);
    b._t102 = setTimeout(function () { b.style.display = 'none'; }, 6500);
  }

  /* ---------- real mic state: blocked / starting / listening ---------- */
  var blocked = false;       /* permission denied confirm aayiduchu */
  var realListening = false; /* onstart/result vandha dhaan true */
  var desired = { loose: null, stock: false }; /* user ON panna section */
  var restarts = { loose: 0, stock: 0 };
  var startedAt = { loose: 0, stock: 0 };
  var keepAliveRestart = false;

  function setBlocked(v, why) {
    blocked = !!v;
    if (blocked) {
      realListening = false;
      desired.loose = null;
      desired.stock = false;
      scrubUi();
      if (why !== 'quiet') banner(permissionHelp());
    }
  }
  function setListening() {
    realListening = true;
    if (blocked) blocked = false; /* actual result vandha permission ok dhaan */
  }

  /* Permission state query (safe, mic seize pannaadhu) */
  try {
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'microphone' }).then(function (st) {
        if (st.state === 'denied') setBlocked(true, 'quiet');
        st.onchange = function () {
          if (st.state === 'denied') setBlocked(true);
          else if (blocked) blocked = false;
        };
      }).catch(function () {});
    }
  } catch (e) {}

  /* getUserMedia reject = blocked (Live/recorder path) */
  try {
    var md = navigator.mediaDevices;
    if (md && md.getUserMedia && !md.getUserMedia.__vbk102) {
      var origGum = md.getUserMedia.bind(md);
      var gum = function () {
        var p = origGum.apply(null, arguments);
        if (p && p.catch) p.catch(function (err) {
          if (err && /NotAllowed|PermissionDenied|Security/i.test(err.name || '')) setBlocked(true);
        });
        return p;
      };
      gum.__vbk102 = true;
      md.getUserMedia = gum;
    }
  } catch (e) {}

  /* SR real events: onstart/result = listening, not-allowed = blocked */
  try {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR && SR.prototype && !SR.prototype.__vbk102) {
      SR.prototype.__vbk102 = true;
      var origStart = SR.prototype.start;
      SR.prototype.start = function () {
        var rec = this;
        if (!rec.__vbk102Wired) {
          rec.__vbk102Wired = true;
          rec.addEventListener('start', setListening);
          rec.addEventListener('result', setListening);
          rec.addEventListener('error', function (ev) {
            var err = ev && ev.error;
            if (err === 'not-allowed' || err === 'permission-denied') setBlocked(true);
            else if (err === 'service-not-allowed' || err === 'audio-capture') {
              /* service illa = kekkala, Listening poi solla koodadhu */
              realListening = false;
              scrubUi();
            }
          });
          rec.addEventListener('end', function () { realListening = false; });
        }
        return origStart.apply(this, arguments);
      };
    }
  } catch (e) {}

  /* ---------- UI truth scrub: blocked-na Listening/Mic ON illa ---------- */
  function scrubUi() {
    if (!blocked) return;
    var top = el('looseTopMicLabel'), bot = el('looseBottomMicLabel');
    if (top && /listening/i.test(top.textContent || '')) top.textContent = 'Speak Base Rate';
    if (bot && /listening/i.test(bot.textContent || '')) bot.textContent = 'Speak Weight / ₹';
    var hint = el('looseAutoHint');
    if (hint && /listening|hearing|mic on/i.test(hint.textContent || '')) hint.textContent = permissionHelp();
    var lbl = el('btnStockAiLabel'), icon = el('btnStockAiIcon'), stopBtn = el('btnStockAiStop');
    if (lbl && /listening/i.test(lbl.textContent || '')) lbl.textContent = 'Start';
    if (icon && icon.textContent === '🔴') icon.textContent = '🎙️';
    if (stopBtn) stopBtn.classList.add('hidden');
    var sst = el('stockAiStatusText');
    if (sst && /listening|stock ai on|live stock voice on/i.test(sst.textContent || '')) {
      sst.textContent = permissionHelp();
    }
    var cap = el('stockLiveSpokenCaption');
    if (cap && /listening|speak now/i.test(cap.textContent || '')) cap.textContent = permissionHelp();
    var st = el('fsAiStatusLine');
    if (st && /mic on|listening|live — speak/i.test(st.textContent || '')) st.textContent = permissionHelp();
    var words = el('fsAiLiveWords');
    if (words && /speak now — words appear/i.test(words.textContent || '')) words.textContent = permissionHelp();
  }

  /* ---------- stock voice overlay: caption + Add/Edit card open ---------- */
  function openStockOverlay(msg) {
    var cap = el('stockLiveSpokenCaption');
    if (cap) {
      cap.style.display = 'block';
      cap.style.visibility = 'visible';
      cap.style.opacity = '1';
      cap.style.position = 'relative';
      cap.style.zIndex = '5';
      if (msg) cap.textContent = msg;
      try { cap.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
    }
    var card = el('vbkStockVoiceConfirm');
    if (card) {
      card.style.display = 'block';
      card.style.visibility = 'visible';
      card.style.opacity = '1';
      card.style.position = 'relative';
      card.style.zIndex = '6';
      try { card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
    }
  }
  try {
    var mo = new MutationObserver(function () {
      var card = el('vbkStockVoiceConfirm');
      if (card && !card.__vbk102Seen) {
        card.__vbk102Seen = true;
        openStockOverlay();
      }
    });
    if (document.body) mo.observe(document.body, { childList: true, subtree: true });
  } catch (e) {}

  /* ---------- toggle wrappers: ON/OFF correct, blocked-na start illa ---------- */
  function looseOn(section) {
    if (window._looseMicTarget === section) return true;
    var lbl = el(section === 'bottom' ? 'looseBottomMicLabel' : 'looseTopMicLabel');
    return !!(lbl && /listening/i.test(lbl.textContent || ''));
  }
  function stockOn() {
    if (bare('stockAiActive') === true) return true;
    var lbl = el('btnStockAiLabel');
    return !!(lbl && /listening/i.test(lbl.textContent || ''));
  }
  function looseUiOff() {
    var top = el('looseTopMicLabel'), bot = el('looseBottomMicLabel');
    if (top) top.textContent = 'Speak Base Rate';
    if (bot) bot.textContent = 'Speak Weight / ₹';
    var cap = el('looseLiveSpokenCaption');
    if (cap) cap.style.display = 'none';
  }
  function stockUiOff() {
    var lbl = el('btnStockAiLabel'), icon = el('btnStockAiIcon'), stopBtn = el('btnStockAiStop');
    if (lbl) lbl.textContent = 'Start';
    if (icon) icon.textContent = '🎙️';
    if (stopBtn) stopBtn.classList.add('hidden');
    var sst = el('stockAiStatusText');
    if (sst && !blocked) sst.textContent = 'Stopped — press Start to turn on Stock AI';
  }

  function wrapToggles() {
    var origLoose = window.toggleLooseVoiceMode;
    if (typeof origLoose === 'function' && !origLoose.__vbk102) {
      var wLoose = function (section) {
        if (looseOn(section)) {
          /* toggle OFF — user press dhaan, resume/restart varadhu */
          desired.loose = null;
          restarts.loose = 0;
          if (typeof window.stopLooseVoiceMode === 'function') {
            try { window.stopLooseVoiceMode(); } catch (e) {}
          }
          window._looseMicTarget = null;
          looseUiOff();
          return;
        }
        if (blocked) { scrubUi(); banner(permissionHelp()); return; }
        desired.loose = section;
        if (!keepAliveRestart) { restarts.loose = 0; startedAt.loose = Date.now(); }
        return origLoose.apply(this, arguments);
      };
      wLoose.__vbk102 = true;
      window.toggleLooseVoiceMode = wLoose;
    }
    var origStock = window.toggleStockAiStart;
    if (typeof origStock === 'function' && !origStock.__vbk102) {
      var wStock = function () {
        if (stockOn()) {
          desired.stock = false;
          restarts.stock = 0;
          if (typeof window.stopStockAi === 'function') {
            try { window.stopStockAi(); } catch (e) {}
          }
          stockUiOff();
          return;
        }
        if (blocked) {
          scrubUi();
          openStockOverlay(permissionHelp());
          banner(permissionHelp());
          return;
        }
        desired.stock = true;
        if (!keepAliveRestart) { restarts.stock = 0; startedAt.stock = Date.now(); }
        var r = origStock.apply(this, arguments);
        /* overlay odane open — words inga dhaan varum */
        setTimeout(function () {
          openStockOverlay(blocked ? permissionHelp() : '🎤 Speak now… words appear here');
        }, 60);
        return r;
      };
      wStock.__vbk102 = true;
      window.toggleStockAiStart = wStock;
    }
    /* Stop buttons-um desired clear — thirumba thana ON aagadhu */
    [['stopLooseVoiceMode', 'loose'], ['stopStockAi', 'stock']].forEach(function (pair) {
      var orig = window[pair[0]];
      if (typeof orig !== 'function' || orig.__vbk102) return;
      var key = pair[1];
      var w = function () {
        /* keep-alive restart-oda internal stop desired-a clear pannaadhu:
           section visible + recent start-na user stop-nu edukkalaam —
           aana vera mic start panna stop varum, adhu desired clear dhaan correct */
        if (key === 'loose') desired.loose = null; else desired.stock = false;
        return orig.apply(this, arguments);
      };
      w.__vbk102 = true;
      window[pair[0]] = w;
    });
  }
  wrapToggles();
  var tries = 0;
  var wrapIv = setInterval(function () {
    wrapToggles();
    if (++tries > 40) clearInterval(wrapIv);
  }, 500);

  /* ---------- keep-alive: start aana mic thana OFF aana thirumba ON ----------
     User toggle-off / blocked / section vittu pona restart illa.
     Max 2 restart, start-ku apram 6 sec window mattum. */
  function keepAlive() {
    scrubUi();
    if (blocked || document.hidden) return;
    var now = Date.now();
    if (desired.loose && vis('simSec_loose') && !looseOn(desired.loose) &&
        now - startedAt.loose < 6000 && now - startedAt.loose > 900 &&
        restarts.loose < 2 && typeof window.toggleLooseVoiceMode === 'function') {
      restarts.loose++;
      var sec = desired.loose;
      desired.loose = null; /* wrapper fresh start-a edukkum */
      keepAliveRestart = true;
      try { window.toggleLooseVoiceMode(sec); } catch (e) {}
      keepAliveRestart = false;
    }
    if (desired.stock && vis('advSec_scan') && !stockOn() &&
        now - startedAt.stock < 6000 && now - startedAt.stock > 900 &&
        restarts.stock < 2 && typeof window.toggleStockAiStart === 'function') {
      restarts.stock++;
      desired.stock = false;
      keepAliveRestart = true;
      try { window.toggleStockAiStart(); } catch (e) {}
      keepAliveRestart = false;
    }
  }
  setInterval(keepAlive, 600);

  window.__vbkStep102Test = {
    state: function () {
      return { blocked: blocked, realListening: realListening,
        desiredLoose: desired.loose, desiredStock: desired.stock,
        restarts: { loose: restarts.loose, stock: restarts.stock } };
    },
    setBlocked: setBlocked,
    scrubUi: scrubUi,
    openStockOverlay: openStockOverlay,
    keepAlive: keepAlive,
    wrapToggles: wrapToggles
  };
})();
