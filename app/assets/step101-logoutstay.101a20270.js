/* step101: logout panna veliya poitu thirumba account ulla nikudhu fix.
   Root: hardLogout signOut fire-and-forget; SW-update reload / refresh /
   boot session-restore (fetchFreshUserProfileBySession) Supabase session
   innum irundha openMainApp koopitu thirumba ulla kondu pogum.
   Fix: manual logout flag localStorage-la persistent. Explicit login
   press varaikkum main/portals open aagadhu, auth screen dhaan nikum,
   Supabase session-um kill aagum. Refresh-login rule touch illa. */
(function () {
  'use strict';
  if (window.__vbkStep101) return; window.__vbkStep101 = true;

  var FLAG = 'vbk_manual_logout_v101';
  var killedFor = '';

  function flagged() {
    try { return localStorage.getItem(FLAG) || ''; } catch (e) { return ''; }
  }
  function empException() {
    try {
      return !!(sessionStorage.getItem('vbk_emp_temp_session_v46') ||
        sessionStorage.getItem('vbk_emp_temp_session_v1'));
    } catch (e) { return false; }
  }
  function $(id) { return document.getElementById(id); }

  function enforce() {
    if (!flagged() || empException()) return false;
    try { document.body.classList.add('v168-logged-out'); } catch (e) {}
    ['mainApp', 'officialPortalView', 'customerAdminPortalView', 'vbkWebsiteShell',
     'vStoreWelcomeOverlay', 'floatingAiBtn', 'floatingChatBtn', 'profileDrawer',
     'leftHubDrawer', 'identitySessionModal', 'chatDrawer', 'aiDrawer'].forEach(function (id) {
      var el = $(id); if (el) el.classList.add('hidden');
    });
    var auth = $('authScreen');
    if (auth) { auth.classList.remove('hidden'); auth.style.display = ''; }
    try { window.currentUser = null; } catch (e) {}
    try { eval('currentUser=null'); } catch (e) {}
    try {
      localStorage.removeItem('vbk_logged_in_user');
      localStorage.removeItem('vbk_active_id');
      if (window.KEYS && KEYS.activeId) localStorage.removeItem(KEYS.activeId);
    } catch (e) {}
    return true;
  }

  /* Supabase session kill: signOut mudiyala-naalum sb token remove —
     reload/boot-restore thirumba ulla kondu poga mudiyadhu. */
  function killSession() {
    var f = flagged();
    if (!f || killedFor === f) return;
    killedFor = f;
    try {
      var sync = window.vbkSupabaseSync;
      if (sync && sync.signOut) Promise.resolve(sync.signOut(true)).catch(function () {});
      if (sync && sync.clearLocalDeviceToken) sync.clearLocalDeviceToken();
    } catch (e) {}
    setTimeout(function () {
      if (!flagged()) return; /* explicit login vandhurundha touch pannadhu */
      try {
        var kill = [];
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && /^sb-.*-auth-token/.test(k)) kill.push(k);
        }
        kill.forEach(function (k) { localStorage.removeItem(k); });
      } catch (e) {}
    }, 600);
  }

  function setFlag() {
    try { localStorage.setItem(FLAG, String(Date.now())); } catch (e) {}
    enforce();
    setTimeout(killSession, 350);
  }
  function clearFlag() {
    try { localStorage.removeItem(FLAG); } catch (e) {}
    killedFor = '';
    try { document.body.classList.remove('v168-logged-out'); } catch (e) {}
  }

  function isLogoutEl(el) {
    if (!el || (el.closest && el.closest('#authScreen'))) return false;
    var oc = String((el.getAttribute && el.getAttribute('onclick')) || '');
    var text = String(el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
    return /logoutToAuth|vbkCcLogout/.test(oc) ||
      text === 'logout' || text === 'log out' || text === 'sign out' ||
      text === '↪ logout' || text === 'yes, logout';
  }
  function isLoginEl(el) {
    if (!el || !el.closest) return false;
    return !!(el.closest('#btnMainLoginSubmit') ||
      el.closest('#authScreen form button[type="submit"]') ||
      el.closest('#v2TeamLoginForm button[type="submit"]'));
  }

  /* Window capture document capture-ku munnadi odum — v168 listener
     stopImmediatePropagation pannalum namma flag set aayidum. */
  window.addEventListener('click', function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest('button,a,[onclick]') : null;
    if (!el) return;
    if (isLoginEl(el)) { clearFlag(); return; }
    if (isLogoutEl(el)) setFlag();
  }, true);
  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (f && f.querySelector && (f.querySelector('#btnMainLoginSubmit') || f.id === 'v2TeamLoginForm')) {
      clearFlag();
    }
  }, true);

  /* Voice command / vera vazhi hardLogout nadandhaalum body class
     vechu flag set aagum. */
  try {
    var mo = new MutationObserver(function () {
      if (document.body.classList.contains('v168-logged-out') && !flagged()) setFlag();
      else enforce();
    });
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    ['mainApp', 'officialPortalView', 'customerAdminPortalView', 'authScreen'].forEach(function (id) {
      var el = $(id);
      if (el) mo.observe(el, { attributes: true, attributeFilter: ['class'] });
    });
  } catch (e) {}

  /* Boot-restore / background hydrate open kooptaalum flag irundha block. */
  ['openMainApp', 'openOfficialPortal', 'openCustomerAdminPortal',
   'playVStoreWelcomeAndOpenMainApp'].forEach(function (name) {
    var fn = window[name];
    if (typeof fn !== 'function' || fn._v101Wrapped) return;
    var wrapped = function () {
      if (flagged() && !empException()) { enforce(); return false; }
      return fn.apply(this, arguments);
    };
    wrapped._v101Wrapped = true;
    window[name] = wrapped;
    try { eval(name + '=window.' + name); } catch (e) {}
  });
  /* Forgot-password pudhu password save = explicit entry, flag clear. */
  var fp = window.saveForgotNewPassword;
  if (typeof fp === 'function' && !fp._v101Wrapped) {
    var wfp = function () { clearFlag(); return fp.apply(this, arguments); };
    wfp._v101Wrapped = true;
    window.saveForgotNewPassword = wfp;
    try { eval('saveForgotNewPassword=window.saveForgotNewPassword'); } catch (e) {}
  }

  /* Reload apramum flag irundha odane enforce + session kill. */
  if (flagged()) { enforce(); setTimeout(killSession, 350); }
  setInterval(function () { if (!document.hidden) enforce(); }, 700);

  window.__vbkStep101Test = {
    flagged: flagged, setFlag: setFlag, clearFlag: clearFlag,
    enforce: enforce, isLogoutEl: isLogoutEl, isLoginEl: isLoginEl
  };
})();
