/* Step65 — VM illadha pazhaya single mic.
   voice-modes (VM/VAUTO toggle) script remove panniyachu; core mic flow dhaan:
   mic press -> open -> pesa pesa words theriyum -> cart add.
   Indha asset pazhaya cached toggle irundha clean pannum, mode key clear pannum. */
(function () {
  'use strict';
  if (window.__vbkStep65Mic) return;
  window.__vbkStep65Mic = true;
  try { localStorage.removeItem('vbk_voice_billing_mode'); } catch (_) {}

  function clean() {
    ['vbkVmodeFsWrap', 'vbkVmodeSimpleWrap'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.remove();
    });
    document.querySelectorAll('[data-vbk-vmode]').forEach(function (el) {
      var wrap = el.closest('[role="group"]') || el;
      wrap.remove();
    });
    var words = document.getElementById('fsAiLiveWords');
    if (words) { words.style.display = 'block'; words.style.minHeight = '44px'; }
    var sec = document.getElementById('fsAiLiveSectionMob');
    if (sec) sec.classList.add('is-open');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', clean);
  else clean();
  var n = 0;
  var t = setInterval(function () { clean(); if (++n > 20) clearInterval(t); }, 500);
})();
