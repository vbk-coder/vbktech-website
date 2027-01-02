/* Step79 — Loose weight mic: same as voice billing (step77).
   User: "Loose weight laiyum athumari mic work aganum."
   - GO button: spoken loose product mudinja GO press — odane process
     + cart add. Mic break aagadhu, observe continue. Final/interim
     timer apram same words vandhalum dedupe — double add illa.
   - Language: Auto | EN | தமிழ் | हिन्दी | മലയാളം | ಕನ್ನಡ | తెలుగు
     (Telugu pill add; setLooseMicLang andha language-la observe,
     words andha script-laye caption-la theriyum, caption perusu).
   - Instant observe: mic press panna start aagala-na 600ms-la oru
     vaati auto-retry (desired-on mattum; stop press panna retry illa).
     Restart gap app-15 step79-la 260/150ms -> 60/30ms. */
(function () {
  'use strict';
  if (window.__vbkStep79) return;
  window.__vbkStep79 = true;

  function el(id) { return document.getElementById(id); }
  function norm(t) { return String(t || '').trim().toLowerCase().replace(/\s+/g, ' '); }

  var style = document.createElement('style');
  style.textContent =
    '#vbkLooseGoRow{display:flex;align-items:center;gap:8px;margin-top:8px}'
    + '#vbkLooseGoBtn{flex:0 0 auto;min-width:92px;min-height:48px;padding:10px 22px;'
    + 'border-radius:14px;border:1px solid rgba(52,211,153,.65);cursor:pointer;'
    + 'background:linear-gradient(135deg,#059669,#10b981);color:#fff;'
    + 'font-size:17px;font-weight:900;letter-spacing:.06em;'
    + 'box-shadow:0 6px 18px rgba(16,185,129,.35);touch-action:manipulation;'
    + '-webkit-tap-highlight-color:transparent}'
    + '#vbkLooseGoBtn:active{transform:scale(.96)}'
    + '#vbkLooseGoBtn.vbk-go-done{background:linear-gradient(135deg,#047857,#059669)}'
    + '#vbkLooseGoHint{flex:1 1 auto;min-width:0;font-size:11.5px;line-height:1.3;color:#94a3b8}'
    + '#looseLiveSpokenCaption{font-size:16px!important;min-height:44px!important;line-height:1.35!important}'
    + '#looseMicLang_te.vbk-lang-on{background:#f59e0b!important;color:#1c1005!important}';
  document.head.appendChild(style);

  /* ---- GO dedupe: GO flush apram same words final/timer-la vandha skip ---- */
  var goFlushed = { key: '', at: 0 };
  function wrapHandle() {
    var orig = window.handleLooseVoiceCompleted;
    if (typeof orig !== 'function' || orig.__vbk79Wrapped) return;
    var wrapped = function (section, txt, lang) {
      var key = section + '|' + norm(txt);
      if (key === goFlushed.key && Date.now() - goFlushed.at < 2500) {
        goFlushed.key = '';
        return;
      }
      return orig.apply(this, arguments);
    };
    wrapped.__vbk79Wrapped = true;
    window.handleLooseVoiceCompleted = wrapped;
  }

  function cartSig() {
    var u = window.currentUser;
    if (!u || !Array.isArray(u.cart)) return '';
    return u.cart.map(function (i) {
      return i.name + ':' + i.qty + ':' + (i.customSubtotal || i.price);
    }).join('|');
  }

  function currentWords() {
    var section = window._looseMicTarget || 'top';
    var inp = el(section === 'bottom' ? 'looseBottomVoiceCmd' : 'looseTopVoiceCmd');
    var txt = inp ? String(inp.value || '').trim() : '';
    if (!txt) {
      var other = el(section === 'bottom' ? 'looseTopVoiceCmd' : 'looseBottomVoiceCmd');
      if (other && String(other.value || '').trim()) {
        section = section === 'bottom' ? 'top' : 'bottom';
        txt = String(other.value || '').trim();
      }
    }
    if (!txt) {
      var cap = el('looseLiveSpokenCaption');
      var span = cap ? cap.querySelector('span:last-child') : null;
      var c = span ? String(span.textContent || '').trim() : '';
      if (c && !/words will appear|Listening live|Offline/i.test(c)) {
        txt = c.replace(/^🎤\s*/, '').trim();
      }
    }
    return { section: section, txt: txt };
  }

  function goFlush() {
    wrapHandle();
    var cur = currentWords();
    if (!cur.txt) return '';
    var before = cartSig();
    goFlushed = { key: cur.section + '|' + norm(cur.txt), at: Date.now() };
    if (typeof window.handleLooseVoiceCompleted === 'function') {
      /* direct orig path: dedupe key set panniyachu, aana GO call-e
         skip aaga koodadhu — key clear panni call, apram re-set */
      var k = goFlushed.key;
      goFlushed.key = '';
      try { window.handleLooseVoiceCompleted(cur.section, cur.txt, window.looseMicLang || 'auto'); } catch (e) {}
      goFlushed = { key: k, at: Date.now() };
    }
    /* auto-add off irundhalum GO = add now (ready irundha mattum) */
    if (cartSig() === before) {
      var nm = String((el('looseCustomName') || {}).value || '').trim();
      var rp = Number((el('looseRupees') || {}).value || 0);
      var wt = Number((el('looseGrams') || {}).value || 0);
      var manual = el('looseRupees') && el('looseRupees').dataset.manualOverride === '1';
      if (nm && rp > 0 && (wt > 0 || manual) &&
          typeof window.addLooseToCart === 'function') {
        try { window.addLooseToCart(); } catch (e) {}
      }
    }
    return cur.txt;
  }

  /* ---- Instant observe: desired-on aana mic start aagala-na retry ---- */
  var desired = null;
  function wrapToggle() {
    var orig = window.toggleLooseVoiceMode;
    if (typeof orig !== 'function' || orig.__vbk79Wrapped) return;
    var wrapped = function (section) {
      var wasActive = window._looseMicTarget === section &&
        (window._looseRecObj || window._looseAudioCtrl);
      desired = wasActive ? null : section;
      var r = orig.apply(this, arguments);
      if (desired) {
        setTimeout(function () {
          if (desired === section && !window._looseMicTarget &&
              !window._looseRecObj && !window._looseAudioCtrl) {
            try { orig.call(window, section); } catch (e) {}
          }
        }, 600);
      }
      return r;
    };
    wrapped.__vbk79Wrapped = true;
    window.toggleLooseVoiceMode = wrapped;
  }

  function syncLang() {
    var lang = window.looseMicLang || 'auto';
    var te = el('looseMicLang_te');
    if (te) te.classList.toggle('vbk-lang-on', lang === 'te-IN');
    var cap = el('looseLiveSpokenCaption');
    if (cap) cap.setAttribute('lang', lang === 'auto' ? '' : lang);
  }

  function build() {
    wrapHandle();
    wrapToggle();
    var cap = el('looseLiveSpokenCaption');
    if (!cap) return false;

    /* Telugu pill — existing language bar-la add */
    if (!el('looseMicLang_te')) {
      var kn = el('looseMicLang_kn');
      if (kn && kn.parentNode) {
        var te = document.createElement('button');
        te.type = 'button';
        te.id = 'looseMicLang_te';
        te.className = 'px-2 py-0.5 rounded-full text-slate-200 transition';
        te.textContent = 'తెలుగు';
        te.addEventListener('click', function () {
          if (typeof window.setLooseMicLang === 'function') {
            window.setLooseMicLang('te-IN');
          }
          syncLang();
        });
        kn.parentNode.appendChild(te);
      }
    }

    if (!el('vbkLooseGoBtn')) {
      var row = document.createElement('div');
      row.id = 'vbkLooseGoRow';
      var go = document.createElement('button');
      go.type = 'button';
      go.id = 'vbkLooseGoBtn';
      go.textContent = 'GO ▶';
      go.setAttribute('aria-label', 'Loose product finished — add now');
      var hint = document.createElement('div');
      hint.id = 'vbkLooseGoHint';
      hint.textContent = 'Loose product finished? Press GO — adds to cart now';
      row.appendChild(go);
      row.appendChild(hint);
      cap.parentNode.insertBefore(row, cap.nextSibling);
      var doneTimer = null;
      go.addEventListener('click', function () {
        var txt = goFlush();
        if (txt) {
          go.textContent = '✓ GO';
          go.classList.add('vbk-go-done');
          clearTimeout(doneTimer);
          doneTimer = setTimeout(function () {
            go.textContent = 'GO ▶';
            go.classList.remove('vbk-go-done');
          }, 900);
        } else if (!window._looseMicTarget &&
                   typeof window.toggleLooseVoiceMode === 'function') {
          /* words illa, mic off-na GO press mic start — observe */
          try { window.toggleLooseVoiceMode('top'); } catch (e) {}
        }
      });
    }
    syncLang();
    return !!el('vbkLooseGoBtn');
  }

  if (!build()) {
    var tries = 0;
    var iv = setInterval(function () {
      if (build() || ++tries > 30) clearInterval(iv);
    }, 500);
  }
  setInterval(function () { build(); syncLang(); }, 2000);

  window.__vbkStep79Test = { build: build, goFlush: goFlush, currentWords: currentWords };
})();
