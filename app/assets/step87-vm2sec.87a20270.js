/* Step87 — GO button rendu remove + VM 2-sec gap note.
   User: "VM full solli muducha aprm dhaan cart poganum, multiple
   product solliyum mudinja aprm dhaan, 2 sec gap vitta cart add.
   GO button rendukum vendam remove pannitu. Background noise observe
   panna koodadhu, na pesuradhu mattum dhaan observe pannanum."
   - Voice GO row (step77) + Loose GO row (step79) rendu-me remove.
     Language pills appadiye irukum. VM buffer voice-modes.87-la,
     noise gate live-mic (index) + SR confidence (app-14.87)-la. */
(function () {
  'use strict';
  if (window.__vbkStep87) return;
  window.__vbkStep87 = true;

  var style = document.createElement('style');
  style.textContent =
    '#vbkVoiceGoRow,#vbkLooseGoRow{display:none!important}';
  document.head.appendChild(style);

  function removeGo() {
    ['vbkVoiceGoRow', 'vbkLooseGoRow'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    });
  }
  removeGo();
  /* step77/79 build interval-la late-a vandhalum remove aagidum */
  var tries = 0;
  var iv = setInterval(function () {
    removeGo();
    if (++tries > 40) clearInterval(iv);
  }, 500);
  if (window.MutationObserver) {
    var mo = new MutationObserver(function () { removeGo(); });
    mo.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); }, 60000);
  }

  window.__vbkStep87Test = { removeGo: removeGo };
})();
