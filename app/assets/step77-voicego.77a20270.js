/* Step77 — Voice GO + all language.
   User: "gap vitama accurate observe break aaga koodadhu, kadai la
   kasa kasa pesuvanga length pogum, GO button vai — product solite
   mudinju artham detect panikanum. Accurate fast observing all
   language, andha language words la dhaan kamikanum."
   - GO button: current spoken product odane process (vbkVoiceGoFlush,
     app-14 step77). Mic break aagadhu, observe continue aagum.
     Final/timer apram vandhalum same-slot dedupe — double add illa.
   - Language pills: Auto | EN | தமிழ் | हिन्दी | മലയാളം | ಕನ್ನಡ |
     తెలుగు — select panna andha language-la observe, words andha
     language script-laye theriyum (rec.lang andha language).
   - Words box lang attr sync (script correct-a render aagum). */
(function () {
  'use strict';
  if (window.__vbkStep77) return;
  window.__vbkStep77 = true;

  var LANGS = [
    ['auto', '🌐 Auto'], ['en-IN', 'EN'], ['ta-IN', 'தமிழ்'],
    ['hi-IN', 'हिन्दी'], ['ml-IN', 'മലയാളം'], ['kn-IN', 'ಕನ್ನಡ'],
    ['te-IN', 'తెలుగు']
  ];

  var style = document.createElement('style');
  style.textContent =
    '#vbkVoiceGoRow{display:flex;align-items:center;gap:8px;margin-top:2px}'
    + '#vbkVoiceGoBtn{flex:0 0 auto;min-width:92px;min-height:48px;padding:10px 22px;'
    + 'border-radius:14px;border:1px solid rgba(52,211,153,.65);cursor:pointer;'
    + 'background:linear-gradient(135deg,#059669,#10b981);color:#fff;'
    + 'font-size:17px;font-weight:900;letter-spacing:.06em;'
    + 'box-shadow:0 6px 18px rgba(16,185,129,.35);touch-action:manipulation;'
    + '-webkit-tap-highlight-color:transparent}'
    + '#vbkVoiceGoBtn:active{transform:scale(.96)}'
    + '#vbkVoiceGoBtn.vbk-go-done{background:linear-gradient(135deg,#047857,#059669)}'
    + '#vbkVoiceGoHint{flex:1 1 auto;min-width:0;font-size:11.5px;line-height:1.3;'
    + 'color:#94a3b8}'
    + '#vbkVoiceLangRow{display:flex;gap:6px;overflow-x:auto;padding:2px 0 4px;'
    + 'scrollbar-width:none;-webkit-overflow-scrolling:touch}'
    + '#vbkVoiceLangRow::-webkit-scrollbar{display:none}'
    + '.vbk-voice-lang-pill{flex:0 0 auto;min-height:34px;padding:6px 13px;'
    + 'border-radius:999px;border:1px solid rgba(148,163,184,.4);cursor:pointer;'
    + 'background:rgba(15,23,42,.65);color:#e2e8f0;font-size:13px;font-weight:700;'
    + 'touch-action:manipulation;-webkit-tap-highlight-color:transparent}'
    + '.vbk-voice-lang-pill.vbk-lang-on{background:#f59e0b;border-color:#fbbf24;'
    + 'color:#1c1005;font-weight:900}';
  document.head.appendChild(style);

  function el(id) { return document.getElementById(id); }
  function curLang() {
    return (typeof window.billingMicLang === 'string' && window.billingMicLang)
      ? window.billingMicLang : 'auto';
  }

  function syncLangUi() {
    var row = el('vbkVoiceLangRow');
    if (row) {
      var cur = curLang();
      var pills = row.children;
      for (var i = 0; i < pills.length; i++) {
        pills[i].classList.toggle('vbk-lang-on',
          pills[i].getAttribute('data-lang') === cur);
      }
    }
    var words = el('fsAiLiveWords');
    if (words) {
      var l = curLang();
      words.setAttribute('lang', l === 'auto' ? '' : l);
    }
  }

  function build() {
    var words = el('fsAiLiveWords');
    if (!words || el('vbkVoiceGoBtn')) return !!el('vbkVoiceGoBtn');

    /* Language pills — words box mela */
    var langRow = document.createElement('div');
    langRow.id = 'vbkVoiceLangRow';
    LANGS.forEach(function (pair) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'vbk-voice-lang-pill';
      b.setAttribute('data-lang', pair[0]);
      b.textContent = pair[1];
      b.addEventListener('click', function () {
        if (typeof window.setBillingMicLang === 'function') {
          window.setBillingMicLang(pair[0]);
        } else {
          window.billingMicLang = pair[0];
          if (typeof window._v83RestartMicForLang === 'function') {
            window._v83RestartMicForLang();
          }
        }
        syncLangUi();
      });
      langRow.appendChild(b);
    });
    words.parentNode.insertBefore(langRow, words);

    /* GO row — words box keezha */
    var goRow = document.createElement('div');
    goRow.id = 'vbkVoiceGoRow';
    var go = document.createElement('button');
    go.type = 'button';
    go.id = 'vbkVoiceGoBtn';
    go.textContent = 'GO ▶';
    go.setAttribute('aria-label', 'Product finished — add now');
    var hint = document.createElement('div');
    hint.id = 'vbkVoiceGoHint';
    hint.textContent = 'Product finished? Press GO — adds to cart now';
    goRow.appendChild(go);
    goRow.appendChild(hint);
    words.parentNode.insertBefore(goRow, words.nextSibling);

    var doneTimer = null;
    go.addEventListener('click', function () {
      var txt = '';
      if (typeof window.vbkVoiceGoFlush === 'function') {
        try { txt = window.vbkVoiceGoFlush() || ''; } catch (e) {}
      }
      if (txt) {
        go.textContent = '✓ GO';
        go.classList.add('vbk-go-done');
        clearTimeout(doneTimer);
        doneTimer = setTimeout(function () {
          go.textContent = 'GO ▶';
          go.classList.remove('vbk-go-done');
        }, 900);
      } else if (typeof window.vbkWakeMicInstantly === 'function' &&
                 !(window.isListening || window.continuousVoiceActive)) {
        /* pending words illa, mic off-na wake — observe start */
        try { window.vbkWakeMicInstantly(); } catch (e) {}
      }
    });

    syncLangUi();
    return true;
  }

  if (!build()) {
    var tries = 0;
    var iv = setInterval(function () {
      if (build() || ++tries > 30) clearInterval(iv);
    }, 500);
  }
  /* language vera edathula maarinaalum pill sync (light tick) */
  setInterval(syncLangUi, 1500);

  window.__vbkStep77Test = { build: build, syncLangUi: syncLangUi, curLang: curLang };
})();
