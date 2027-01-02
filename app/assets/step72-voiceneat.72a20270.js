/* Step72 — Voice screen NEAT + simple. User: "kasa kasa nu anga anga
   thevai illama iruku, mic on panna odane observe aaga matikithu,
   nalla alignment, thevai illatha remove panni neat ah vai".
   Simple logic ippo:
   - Mic press -> screen open -> words box eppovum open (Controls
     open/close toggle illa, flicker illa) -> mic observe start.
   - Thevai illadhadhu remove: Controls/Tools row, Offline, More,
     Beep, Online badge, language list line, "Say Milk 7" example,
     Stocks Linked, mic meter bar, wave clutter.
   - Irukuradhu mattum: Pause | EN | Stop, mic orb, pesurathu words,
     MIC ON/OFF badge, Live Bill Cart, Grand Total, Go to Bill.
   Mic engine touch pannala — pazhaya mic appadiye. */
(function () {
  'use strict';
  if (window.__vbkStep72) return;
  window.__vbkStep72 = true;

  var style = document.createElement('style');
  style.textContent =
    /* thevai illadhadhu remove */
    '#vbkFullBillingAiModal #fsAiMobSectionRow,'
    + '#vbkFullBillingAiModal #fsAiOfflineVoiceBtn,'
    + '#vbkFullBillingAiModal #fsAiMobileMoreBtn,'
    + '#vbkFullBillingAiModal #fsAiReadModeBtn,'
    + '#vbkFullBillingAiModal #v183ModalNetBadge,'
    + '#vbkFullBillingAiModal #fsAiStockCountHint,'
    + '#vbkFullBillingAiModal #fsAiMicMeterBar,'
    + '#vbkFullBillingAiModal .vbk-wave-layer-1,'
    + '#vbkFullBillingAiModal .vbk-wave-layer-2{display:none!important}'
    /* words section eppovum open — Controls toggle logic illa */
    + '#vbkFullBillingAiModal #fsAiLiveSectionMob{display:flex!important;flex-direction:column!important;visibility:visible!important;opacity:1!important;gap:8px!important}'
    /* neat alignment */
    + '#vbkFullBillingAiModal .vbk-fs-ai-studio-top{padding:10px 12px!important;gap:8px!important}'
    + '#vbkFullBillingAiModal #fsAiMicOrbBtn{width:52px!important;height:52px!important;font-size:22px!important;border-radius:16px!important}'
    + '#vbkFullBillingAiModal #fsAiLiveWords{font-size:16px!important;line-height:1.35!important;min-height:56px!important;max-height:96px!important;padding:10px 12px!important;border-radius:14px!important;display:block!important}'
    + '#vbkFullBillingAiModal #fsAiMicPauseHeaderBtn,'
    + '#vbkFullBillingAiModal #fsAiLangToggleBtn{min-height:36px!important;padding:6px 12px!important;font-size:12px!important}';
  document.head.appendChild(style);

  function el(id) { return document.getElementById(id); }
  function modalVisible() {
    var m = el('vbkFullBillingAiModal');
    return !!(m && !m.classList.contains('hidden') && m.style.display !== 'none');
  }
  function micOn() { return !!(window.isListening || window.continuousVoiceActive); }

  /* "Say Milk 7..." example row + language list line hide (text match) */
  function hideClutter() {
    var m = el('vbkFullBillingAiModal');
    if (!m) return;
    var nodes = m.querySelectorAll('span,div');
    for (var i = 0; i < nodes.length; i++) {
      var t = (nodes[i].textContent || '').trim();
      if (nodes[i].children.length <= 1 &&
          (/^Say\s+"/.test(t) || /^EN · தமிழ்/.test(t))) {
        nodes[i].style.display = 'none';
      }
    }
  }

  var wasVisible = false;
  var wakeTimer = null;
  function apply() {
    var sec = el('fsAiLiveSectionMob');
    if (sec) {
      if (!sec.classList.contains('is-open')) sec.classList.add('is-open');
      if (sec.style.display !== 'flex') sec.style.display = 'flex';
    }
    /* step71 enforce desired=aria-expanded; true vecha open dhaan enforce aagum */
    var btn = el('fsAiMobSecBtn_live');
    if (btn && btn.getAttribute('aria-expanded') !== 'true') {
      btn.setAttribute('aria-expanded', 'true');
    }
    hideClutter();

    var visible = modalVisible();
    if (visible && !wasVisible) {
      /* Mic ON odane observe: open aana 600ms-la mic kekkala-na wake.
         Already listening-na touch pannadhu (double-start illa). */
      clearTimeout(wakeTimer);
      wakeTimer = setTimeout(function () {
        if (modalVisible() && !micOn() &&
            typeof window.vbkWakeMicInstantly === 'function') {
          try { window.vbkWakeMicInstantly(); } catch (e) {}
        }
      }, 600);
    }
    wasVisible = visible;
  }

  function watch() {
    var m = el('vbkFullBillingAiModal');
    var sec = el('fsAiLiveSectionMob');
    if (!m || !sec) return false;
    /* registration order: step69, step71, apram step72 — namma apply
       kadaisila run aagi open state final (paint-ku munnadi microtask) */
    new MutationObserver(apply).observe(m, { attributes: true, attributeFilter: ['class', 'style'] });
    new MutationObserver(apply).observe(sec, { attributes: true, attributeFilter: ['class', 'style'] });
    apply();
    return true;
  }
  if (!watch()) {
    var tries = 0;
    var iv = setInterval(function () { if (watch() || ++tries > 20) clearInterval(iv); }, 500);
  }
  window.__vbkStep72Test = { apply: apply, modalVisible: modalVisible };
})();
