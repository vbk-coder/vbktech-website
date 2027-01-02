/* Voice Billing simplified (phone-first).
   Main view only: mic + spoken text, VM/VAUTO, Switch, Exit, cart + Go to Bill.
   Everything else (More/Pause/Lang/Offline/Read, Controls/Tools tabs,
   type-command bar, Stocks/Loose/New/Log/Ext, Barcode Machine toggle)
   lives inside ONE "Options" drawer. Nodes are MOVED, never cloned,
   so every existing handler/id keeps working. */
(function () {
  'use strict';
  if (window.__vbkVoiceSimple) return;
  window.__vbkVoiceSimple = true;

  var css = document.createElement('style');
  css.id = 'vbkVoiceSimpleCss';
  css.textContent = [
    /* spoken-text / mic section always visible in main view */
    '#vbkFullBillingAiModal #fsAiLiveSectionMob{display:flex!important}',
    '#vbkFullBillingAiModal #fsAiLiveWords{min-height:44px!important;font-size:14px!important;display:flex;align-items:center}',
    /* one Options button in header row1 */
    '#vbkVoiceOptionsBtn{flex:0 0 auto;min-height:44px;min-width:84px;padding:6px 12px;border-radius:12px;border:1.5px solid rgba(245,208,118,.65);background:rgba(245,208,118,.16);color:#fff4cc;font-weight:900;font-size:13px;white-space:nowrap;cursor:pointer}',
    '#vbkVoiceOptionsBtn:active{transform:scale(.96)}',
    /* drawer */
    '#vbkVoiceOptionsDrawer{position:absolute;inset:auto 8px 8px 8px;z-index:60;max-height:78dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;background:#070d1a;border:1.5px solid rgba(245,208,118,.5);border-radius:20px;padding:12px;box-shadow:0 -12px 40px rgba(0,0,0,.65);display:none;flex-direction:column;gap:10px;box-sizing:border-box}',
    '#vbkVoiceOptionsDrawer.open{display:flex!important}',
    '#vbkVoiceOptionsDrawer *{box-sizing:border-box;min-width:0}',
    '#vbkVoiceOptionsHead{display:flex;align-items:center;justify-content:space-between;gap:8px}',
    '#vbkVoiceOptionsHead b{font-size:14px;color:#fff4cc}',
    '#vbkVoiceOptionsClose{min-height:44px;min-width:72px;padding:6px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:#fff;font-weight:900;font-size:13px;cursor:pointer}',
    /* moved blocks: always laid out inside drawer (their own toggles still work) */
    '#vbkVoiceOptionsDrawer .vbk-voice-row2{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:6px!important;width:100%}',
    '#vbkVoiceOptionsDrawer .vbk-voice-row2>button{min-height:48px!important;width:100%!important;font-size:12px!important;white-space:normal!important}',
    '#vbkVoiceOptionsDrawer #fsAiMobSectionRow{display:grid!important;grid-template-columns:1fr 1fr!important;gap:6px!important;width:100%}',
    '#vbkVoiceOptionsDrawer #fsAiMobSectionRow>button{min-height:48px!important;width:100%}',
    '#vbkVoiceOptionsDrawer #fsAiMobileControlsWrap{display:flex!important;flex-direction:column;gap:8px;width:100%}',
    '#vbkVoiceOptionsDrawer #fsAiCleanActionBar{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:6px!important;width:100%}',
    '#vbkVoiceOptionsDrawer #fsAiCleanActionBar>button{min-height:52px!important;width:100%;font-size:13px!important}',
    '#vbkVoiceOptionsDrawer #fsAiOfflineCmdBar{display:flex!important;gap:6px;width:100%}',
    '#vbkVoiceOptionsDrawer #fsAiOfflineCmdInp{flex:1 1 auto;min-height:48px;font-size:16px!important}',
    '#vbkVoiceOptionsDrawer [data-vbk-gun-toggle="voice"]{min-height:48px;width:100%}',
    /* main view breathing room */
    '#vbkFullBillingAiModal .vbk-voice-head{gap:0!important}',
    '@media(max-width:360px){#vbkVoiceOptionsBtn{min-width:72px;font-size:12px;padding:6px 8px}}'
  ].join('\n');
  document.head.appendChild(css);

  function drawer(modal) {
    var d = document.getElementById('vbkVoiceOptionsDrawer');
    if (d) return d;
    d = document.createElement('div');
    d.id = 'vbkVoiceOptionsDrawer';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Voice Billing options');
    var head = document.createElement('div');
    head.id = 'vbkVoiceOptionsHead';
    head.innerHTML = '<b>⚙️ Options</b>';
    var close = document.createElement('button');
    close.type = 'button';
    close.id = 'vbkVoiceOptionsClose';
    close.textContent = '✕ Close';
    close.addEventListener('click', function () { d.classList.remove('open'); });
    head.appendChild(close);
    d.appendChild(head);
    /* Stocks/Loose/New/Log/Ext open their own panels: close Options so
       they are not hidden behind this drawer. */
    d.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('#fsAiCleanActionBar button');
      if (b) setTimeout(function () { d.classList.remove('open'); }, 50);
    });
    modal.appendChild(d);
    return d;
  }

  function moveInto(d, el) {
    if (el && el.parentNode !== d) d.appendChild(el);
  }

  function simplify() {
    var modal = document.getElementById('vbkFullBillingAiModal');
    if (!modal) return;
    var top = modal.querySelector('.vbk-fs-ai-studio-top');
    if (!top) return;
    var d = drawer(modal);

    /* Options button in header row1, before Exit */
    var row1 = modal.querySelector('.vbk-voice-row1');
    var exit = document.getElementById('vbkVoiceExitBtn');
    if (row1 && !document.getElementById('vbkVoiceOptionsBtn')) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'vbkVoiceOptionsBtn';
      btn.textContent = '⚙️ Options';
      btn.addEventListener('click', function () { d.classList.toggle('open'); });
      if (exit && exit.parentNode === row1) row1.insertBefore(btn, exit);
      else row1.appendChild(btn);
    }

    /* clutter -> drawer (moved, handlers preserved) */
    moveInto(d, modal.querySelector('.vbk-voice-row2'));
    moveInto(d, document.getElementById('fsAiMobSectionRow'));
    moveInto(d, document.getElementById('fsAiMobileControlsWrap'));
    /* gun toggle may be re-injected outside drawer; pull it in */
    var gun = modal.querySelector('[data-vbk-gun-toggle="voice"]');
    if (gun && gun.parentNode !== d && !d.contains(gun)) d.appendChild(gun);

    /* tips card is clutter on main view */
    var tips = document.getElementById('fsAiCalmTipsCard');
    if (tips) tips.style.display = 'none';

    /* spoken section stays open in main view */
    var live = document.getElementById('fsAiLiveSectionMob');
    if (live) live.classList.add('is-open');
  }

  window.vbkVoiceOptionsToggle = function (open) {
    var d = document.getElementById('vbkVoiceOptionsDrawer');
    if (d) d.classList.toggle('open', typeof open === 'boolean' ? open : undefined);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', simplify);
  else simplify();
  var tries = 0;
  var iv = setInterval(function () { simplify(); if (++tries > 40) clearInterval(iv); }, 700);
  window.vbkVoiceSimpleFix = simplify;
})();
