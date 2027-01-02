/* step98: train clipped sign/wagon, tab labels dark, customer book
   truncate, top sales layout shift, logout button work.
   Final asset — CSS + chinna guards mattum, logic touch illa. */
(function () {
  'use strict';
  if (window.__vbkStep98) return; window.__vbkStep98 = true;

  var css = [
    /* 1) TRAIN: sign rotateX + max-height cap-la clip aachu, wagon
       fixed height-la 2-line text clip aachu. Section konjam perusu,
       sign flat, wagon auto height — sign/wagon full theriyum. */
    '#b2bTrainWrapSimple,#b2bTrainWrapAdvance{padding:56px 0 14px!important;min-height:170px!important;max-height:none!important;overflow:hidden!important;box-sizing:border-box!important}',
    '#b2bTrainWrapSimple .vbk-station-sign,#b2bTrainWrapAdvance .vbk-station-sign{top:15px!important;z-index:6!important;transform:translateX(-50%)!important;max-width:calc(100% - 12px)!important;overflow:visible!important}',
    '#b2bTrainWrapSimple .vbk-board-name,#b2bTrainWrapAdvance .vbk-board-name{white-space:nowrap!important;overflow:visible!important;line-height:1.2!important}',
    '#b2bTrainWrapSimple .vsmart-train-car,#b2bTrainWrapAdvance .vsmart-train-car{height:auto!important;min-height:52px!important;max-height:none!important;overflow:visible!important;white-space:normal!important;line-height:1.2!important;align-items:center!important}',
    '#b2bTrainWrapSimple .vsmart-train-car span,#b2bTrainWrapAdvance .vsmart-train-car span{overflow:visible!important;text-overflow:clip!important;white-space:normal!important;word-break:break-word!important}',
    '#b2bTrainWrapSimple .vsmart-train-loco,#b2bTrainWrapAdvance .vsmart-train-loco{overflow:visible!important}',
    '#b2bTrainWrapSimple .vbk-flag-name,#b2bTrainWrapAdvance .vbk-flag-name{white-space:nowrap!important;overflow:visible!important;z-index:7!important}',
    '@media(max-width:640px){#b2bTrainWrapSimple,#b2bTrainWrapAdvance{padding:52px 0 14px!important;min-height:150px!important}',
    '#b2bTrainWrapSimple .vsmart-train-car,#b2bTrainWrapAdvance .vsmart-train-car{min-height:48px!important}}',

    /* 2) TAB LABELS DARK: inactive tab text dark-on-dark aachu.
       Ella mode/section tab-um light, active gold bg + dark text. */
    '#btnSimpleMode,#btnAdvanceMode,#btnCustomerBookMode,#btnVTeamMode,#btnBillDrawMode,[id^="simTab_"],[id^="advTab_"]{color:#e8edf7!important;opacity:1!important}',
    '#btnSimpleMode span,#btnAdvanceMode span,#btnCustomerBookMode span,#btnVTeamMode span,[id^="simTab_"] span,[id^="advTab_"] span{color:inherit!important;opacity:1!important}',
    '#btnSimpleMode.bg-amber-300,#btnAdvanceMode.bg-amber-300,#btnCustomerBookMode.bg-amber-300,#btnVTeamMode.bg-amber-300,[id^="simTab_"].bg-amber-300,[id^="advTab_"].bg-amber-300{color:#1c1005!important}',

    /* 3) CUSTOMER BOOK TRUNCATE: peru/phone cut aagama wrap aagum,
       card full width, action buttons keezha varum. */
    '#advTile_my_customers,#advTile_my_customers *{min-width:0!important}',
    '[id*="ustomerBook"] .truncate,[id*="ustomerbook"] .truncate,[class*="customer-book"] .truncate{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;word-break:break-word!important}',
    '[id*="ustomerBook"] button,[id*="ustomerbook"] button{white-space:normal!important;height:auto!important;min-height:40px!important}',

    /* 4) TOP SALES LAYOUT SHIFT: chips varra varaikkum host height
       reserve — keezha irukura content jump aagadhu. */
    '#billingTopSalesTodayBar{min-height:86px!important;box-sizing:border-box!important}',
    '#topSalesTodayChipsHost{min-height:38px!important;align-items:center!important}',
    '#topSalesTodayChipsHost>*{flex:0 0 auto!important}'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'vbk-step98';
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  /* Active tab gold bg vandha text dark, illana light — class maarina
     CSS mattum podhadhu (inline style), JS sync pannum. */
  function syncTabs() {
    document.querySelectorAll('#btnSimpleMode,#btnAdvanceMode,#btnCustomerBookMode,#btnVTeamMode,[id^="simTab_"],[id^="advTab_"]').forEach(function (b) {
      var active = /bg-amber-300|bg-yellow|vbk-tab-active/.test(b.className || '');
      b.style.setProperty('color', active ? '#1c1005' : '#e8edf7', 'important');
      b.style.setProperty('opacity', '1', 'important');
    });
  }

  /* 5) LOGOUT BUTTON WORK: capture phase-la logout press-a pudichi
     hard logout + login screen force. Overlay/vera handler block
     pannalum work aagum. Login button touch pannadhu. */
  function doLogout() {
    try { if (window.__v168HardLogout) { window.__v168HardLogout(); } } catch (e) {}
    try {
      ['mainApp', 'officialPortalView', 'customerAdminPortalView', 'vbkWebsiteShell',
       'profileDrawer', 'leftHubDrawer', 'floatingAiBtn', 'floatingChatBtn'].forEach(function (id) {
        var el = document.getElementById(id); if (el) el.classList.add('hidden');
      });
      var auth = document.getElementById('authScreen');
      if (auth) { auth.classList.remove('hidden'); auth.style.display = ''; }
      localStorage.removeItem('vbk_logged_in_user');
      localStorage.removeItem('vbk_active_id');
    } catch (e) {}
  }
  document.addEventListener('click', function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest('button,a,[onclick]') : null;
    if (!el) return;
    if (el.closest && el.closest('#authScreen')) return;
    var oc = String(el.getAttribute && el.getAttribute('onclick') || '');
    var text = String(el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (/logoutToAuth|vbkCcLogout/.test(oc) || text === 'logout' || text === 'log out' || text === 'sign out' || text === '↪ logout' || text === 'yes, logout') {
      ev.preventDefault(); ev.stopPropagation();
      if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      doLogout();
    }
  }, true);

  syncTabs();
  setInterval(function () { if (!document.hidden) syncTabs(); }, 1500);
  window.__vbkStep98Test = { syncTabs: syncTabs, doLogout: doLogout };
})();
