/* VBK Voice Billing modes: VM (Voice Manual) / VAUTO (Voice Auto).
   One simple flow — no offline/online distinction in voice billing UI.
   VM:    spoken name + qty + rate added to bill cart, stock la irukkanum nu illa.
   VAUTO: stocks la irukura product mattum, rate stocks lendhu.
          Illana "Product stocks la illa — add pannunga" prompt, manual add illa. */
(function () {
  'use strict';
  if (window.__vbkVoiceModes) return;
  window.__vbkVoiceModes = true;

  var KEY = 'vbk_voice_billing_mode';
  function getMode() {
    try { return localStorage.getItem(KEY) === 'vm' ? 'vm' : 'vauto'; } catch (_) { return 'vauto'; }
  }
  function setMode(m) {
    try { localStorage.setItem(KEY, m === 'vm' ? 'vm' : 'vauto'); } catch (_) {}
    syncToggleUi();
    status(m === 'vm'
      ? '✋ VM — Voice Manual: product peru, qty, rate sollunga'
      : '🤖 VAUTO — Voice Auto: stocks la irukura product mattum');
  }
  window.vbkGetVoiceBillingMode = getMode;
  window.vbkSetVoiceBillingMode = setMode;

  function status(msg) {
    var st = document.getElementById('fsAiStatusLine');
    if (st) st.textContent = msg;
    if (typeof window.setBillingAiStatus === 'function') {
      try { window.setBillingAiStatus(msg); } catch (_) {}
    }
  }

  /* ---------- UI: aligned VM / VAUTO toggle (44px targets, phone-safe) ---------- */
  function toggleHtml(idPrefix) {
    return '' +
    '<div id="' + idPrefix + 'Wrap" role="group" aria-label="Voice billing mode" ' +
      'style="display:grid;grid-template-columns:1fr 1fr;gap:6px;width:100%;box-sizing:border-box;padding:4px;' +
      'border-radius:14px;background:rgba(0,0,0,.55);border:1px solid rgba(245,208,118,.35)">' +
      '<button type="button" id="' + idPrefix + 'Vm" data-vbk-vmode="vm" ' +
        'style="min-height:44px;border-radius:10px;border:1px solid transparent;background:transparent;color:#cbd5e1;' +
        'font-weight:900;font-size:12px;line-height:1.15;padding:6px 4px;cursor:pointer;text-align:center">' +
        '✋ VM · Voice Manual<br><span style="font-size:10px;font-weight:700;opacity:.85">Peru + Qty + Rate neenga sollunga</span></button>' +
      '<button type="button" id="' + idPrefix + 'Vauto" data-vbk-vmode="vauto" ' +
        'style="min-height:44px;border-radius:10px;border:1px solid transparent;background:transparent;color:#cbd5e1;' +
        'font-weight:900;font-size:12px;line-height:1.15;padding:6px 4px;cursor:pointer;text-align:center">' +
        '🤖 VAUTO · Voice Auto<br><span style="font-size:10px;font-weight:700;opacity:.85">Stocks la irundha mattum</span></button>' +
    '</div>';
  }
  function paintBtn(btn, active) {
    if (!btn) return;
    btn.style.background = active ? 'linear-gradient(90deg,#fff4cc,#f5d076,#2dd4bf)' : 'transparent';
    btn.style.color = active ? '#05060a' : '#cbd5e1';
    btn.style.borderColor = active ? 'rgba(245,208,118,.9)' : 'transparent';
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  }
  function syncToggleUi() {
    var m = getMode();
    document.querySelectorAll('[data-vbk-vmode]').forEach(function (b) {
      paintBtn(b, b.getAttribute('data-vbk-vmode') === m);
    });
  }
  function injectToggles() {
    // Full-screen voice studio: full-width row under the header, above mobile switcher.
    var mobRow = document.getElementById('fsAiMobSectionRow');
    if (mobRow && !document.getElementById('vbkVmodeFsWrap')) {
      var host = document.createElement('div');
      host.innerHTML = toggleHtml('vbkVmodeFs');
      host.firstChild.style.position = 'relative';
      host.firstChild.style.zIndex = '10';
      mobRow.parentNode.insertBefore(host.firstChild, mobRow);
    }
    // Simple billing card: under the header row of the voice card.
    var card = document.getElementById('billingAiHeroStage');
    if (card && !document.getElementById('vbkVmodeSimpleWrap')) {
      var host2 = document.createElement('div');
      host2.innerHTML = toggleHtml('vbkVmodeSimple');
      host2.firstChild.style.position = 'relative';
      host2.firstChild.style.zIndex = '10';
      var headerRow = card.querySelector(':scope > div');
      if (headerRow && headerRow.nextSibling) card.insertBefore(host2.firstChild, headerRow.nextSibling);
      else card.appendChild(host2.firstChild);
    }
    document.querySelectorAll('[data-vbk-vmode]').forEach(function (b) {
      if (!b.__vbkVmodeBound) {
        b.__vbkVmodeBound = true;
        b.addEventListener('click', function () { setMode(b.getAttribute('data-vbk-vmode')); });
      }
    });
    syncToggleUi();
  }

  /* ---------- Remove offline/online distinction from voice billing UI ---------- */
  function hideOfflineUi() {
    ['fsAiOfflineVoiceBtn', 'v183SimpleNetBadge', 'v183ModalNetBadge', 'btnOfflineVoiceStart'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
    var inp = document.getElementById('fsAiOfflineCmdInp');
    if (inp && /offline/i.test(inp.placeholder || '')) {
      inp.placeholder = '⌨️ Type item (e.g. 2 milk, venkayam 200, serial 109)...';
    }
    // One simple flow: never route voice through the old offline-mode flag.
    window.__v183OfflineVoiceMode = false;
  }
  // Old offline toggle entry points now just start normal voice billing.
  window.__v183ToggleOfflineVoiceMode = function () {};
  window.__v183StartOfflineVoice = function () {
    if (typeof window.toggleBillingAiStart === 'function') window.toggleBillingAiStart();
  };

  /* ---------- Parsing helpers ---------- */
  var CMD_RE = /\b(bill|checkout|clear|empty|cancel|undo|discount|hold|recall|stop mic|podhum|niruthu|remove|minus|delete|vendam|venam|expense|selavu|closing|vandhuruchu|stock add|add stock)\b/i;
  function parseItems(text) {
    if (typeof window.__v183ParseOfflineVoiceItems === 'function') {
      try { return window.__v183ParseOfflineVoiceItems(text); } catch (_) {}
    }
    return { billCommand: false, items: [] };
  }
  function refreshCart() {
    if (typeof window.saveUser === 'function') window.saveUser();
    if (typeof window.renderCart === 'function') window.renderCart();
    if (typeof window.renderAll === 'function') window.renderAll();
    if (typeof window.renderFsAiCartV62 === 'function') window.renderFsAiCartV62();
    if (typeof window.playQuickAddBeep === 'function') window.playQuickAddBeep();
  }
  function promptNotInStock(name) {
    var msg = '❌ "' + name + '" product stocks la illa — muthalla stocks la add pannunga';
    status(msg);
    if (typeof window.showBillingAiToast === 'function') {
      try { window.showBillingAiToast(msg, false); } catch (_) {}
    }
    // Mirror name into quick-add panel so user can add it to stock easily.
    var ln = document.getElementById('billLeftCustomName');
    if (ln) ln.value = name;
    var lb = document.getElementById('billLeftUnmatchedBadge');
    if (lb) lb.classList.remove('hidden');
  }

  /* VM: add spoken name+qty+rate to cart. Stock la irukkanum nu thevai illa. */
  function handleVm(text) {
    var u = window.currentUser;
    if (!u) return false;
    var res = parseItems(text);
    if (!res.items.length) return false;
    u.cart = u.cart || [];
    var msgs = [], needRate = [];
    res.items.forEach(function (it, idx) {
      var unitPrice = it.qty > 0 && it.totalPrice > 0
        ? Number((it.totalPrice / it.qty).toFixed(2))
        : (it.prod ? Number(it.prod.sell || 0) : 0);
      if (!unitPrice) { needRate.push(it.name); return; }
      u.cart.push({
        productId: 'VM-' + Date.now() + '-' + idx,
        name: it.name,
        price: unitPrice,
        buy: it.prod ? Number(it.prod.buy || 0) : 0,
        qty: it.qty,
        unit: it.unit || 'pcs',
        isManual: true,
        _baseProductName: it.name,
        customSubtotal: it.totalPrice > 0 ? it.totalPrice : undefined
      });
      msgs.push('✅ ' + it.name + ' x' + it.qty + ' ₹' + (it.totalPrice > 0 ? it.totalPrice : Math.round(it.qty * unitPrice)));
    });
    if (msgs.length) { refreshCart(); status('✋ VM: ' + msgs.join(' | ')); }
    if (needRate.length) {
      status('✋ VM: "' + needRate.join(', ') + '" rate sollunga (e.g. ' + needRate[0] + ' 2 rate 50 rupees)');
      var ln = document.getElementById('billLeftCustomName');
      if (ln) ln.value = needRate[0];
    }
    return msgs.length > 0 || needRate.length > 0;
  }

  /* ---------- Wrap main voice handler ---------- */
  function wrapHandler() {
    var orig = window.handleBillingVoiceSpoken;
    if (typeof orig !== 'function' || orig.__vbkVmodeWrapped) return;
    var wrapped = function (raw) {
      var text = String(raw || '').trim();
      if (!text || !window.currentUser) return orig.apply(this, arguments);
      if (getMode() === 'vm' && !CMD_RE.test(text)) {
        if (handleVm(text)) return;
      }
      return orig.apply(this, arguments);
    };
    wrapped.__vbkVmodeWrapped = true;
    wrapped.__vbkVmodeOrig = orig;
    window.handleBillingVoiceSpoken = wrapped;
  }

  /* ---------- Wrap old offline parser handler (still called from some paths) ---------- */
  function wrapOfflineHandler() {
    var orig = window.__v183HandleOfflineVoiceText;
    if (typeof orig !== 'function' || orig.__vbkVmodeWrapped) return;
    var wrapped = function (rawText) {
      if (getMode() === 'vm') {
        var text = String(rawText || '').trim();
        if (text && !CMD_RE.test(text) && handleVm(text)) return true;
        return orig.apply(this, arguments);
      }
      // VAUTO: stocks la irukura product mattum, rate stock lendhu.
      // Orig offline handler missing item-a manual add pannum + spoken price override pannum,
      // adhanala VAUTO-la orig-ku delegate pannaama ingaye stock-only add pandrom.
      var res = parseItems(rawText);
      if (!res.items.length) return orig.apply(this, arguments); // bill command etc.
      var u = window.currentUser;
      if (!u) return false;
      u.cart = u.cart || [];
      var msgs = [], missing = [];
      res.items.forEach(function (it) {
        if (!it.prod) { missing.push(it); return; }
        var existing = u.cart.find(function (c) { return String(c.productId) === String(it.prod.id); });
        if (existing) existing.qty = Number((Number(existing.qty || 0) + it.qty).toFixed(3));
        else u.cart.push({
          productId: it.prod.id, name: it.prod.name,
          price: Number(it.prod.ratePerKg || 0) > 0 ? Number(it.prod.ratePerKg) : Number(it.prod.sell || 0),
          buy: Number(it.prod.buy || 0), qty: it.qty, unit: it.unit,
          _baseProductName: it.prod.name
        });
        msgs.push('✅ ' + it.prod.name + ' x' + it.qty);
      });
      if (msgs.length) { refreshCart(); status('🤖 VAUTO: ' + msgs.join(' | ')); }
      if (missing.length) promptNotInStock(missing[0].name);
      if (res.billCommand && msgs.length && typeof window.checkoutBill === 'function') {
        setTimeout(function () { window.checkoutBill('Cash'); }, 60);
      }
      return true; // handled — manual add fall-through illa
    };
    wrapped.__vbkVmodeWrapped = true;
    window.__v183HandleOfflineVoiceText = wrapped;
  }

  /* Edge/Gemini executor (app-01 global) guard:
     VM: Gemini stock-match-ku munnaadi manual peru+qty+rate.
     VAUTO: stock-la illadha productId action drop + prompt; stock action mattum orig. */
  function wrapGeminiExecutor() {
    var orig = window.executeGeminiBillingActions;
    if (typeof orig !== 'function' || orig.__vbkVmodeWrapped) return;
    var wrapped = function (actions, rawSpoken) {
      var text = String(rawSpoken || '').trim();
      if (getMode() === 'vm') {
        if (text && !CMD_RE.test(text) && handleVm(text)) return true;
        return orig.apply(this, arguments);
      }
      if (!Array.isArray(actions) || !actions.length) return orig.apply(this, arguments);
      var prods = (window.currentUser && window.currentUser.products) || [];
      var dropped = [];
      var kept = actions.filter(function (act) {
        if (!act || act.type === 'clear' || act.type === 'bill' || act.type === 'remove') return true;
        var inStock = prods.some(function (pr) { return String(pr.id) === String(act.productId); });
        if (!inStock) dropped.push(act);
        return inStock;
      });
      if (dropped.length) promptNotInStock(dropped[0].name || text || 'Item');
      if (!kept.length) return true; // handled — fallback manual add vendaam
      return orig.call(this, kept, rawSpoken);
    };
    wrapped.__vbkVmodeWrapped = true;
    window.executeGeminiBillingActions = wrapped;
  }

  /* Simple-mic utterance processor (app-01/index chain): VM-na Gemini-ku pogama manual handler.
     VAUTO normal route (executor + local guards stock-only enforce pannum). */
  function wrapUtteranceProcessor() {
    var orig = window.processBillingUtteranceOnce;
    if (typeof orig !== 'function' || orig.__vbkVmodeWrapped) return;
    var wrapped = function (altsOrText) {
      if (getMode() === 'vm' && window.currentUser) {
        var text = String(Array.isArray(altsOrText) ? (altsOrText[0] || '') : (altsOrText || '')).trim();
        if (text && !CMD_RE.test(text) && handleVm(text)) return;
      }
      return orig.apply(this, arguments);
    };
    wrapped.__vbkVmodeWrapped = true;
    window.processBillingUtteranceOnce = wrapped;
  }

  /* VAUTO unmatched card: manual +Add remove panni, "add pannunga" prompt kaattu. */
  function fixUnmatchedCards() {
    if (getMode() !== 'vauto') return;
    document.querySelectorAll('[data-vu-card]').forEach(function (card) {
      if (card.__vbkVautoFixed) return;
      card.__vbkVautoFixed = true;
      var nameInp = card.querySelector('[data-vu-name]');
      var name = nameInp ? String(nameInp.value || '').trim() : '';
      card.innerHTML =
        '<span style="font-size:12px;color:#fbbf24;flex-shrink:0">❌</span>' +
        '<span style="flex:1;min-width:0;font-size:11px;font-weight:800;color:#fff"></span>' +
        '<button type="button" data-vu-stockadd style="min-height:40px;padding:6px 10px;border-radius:9px;border:0;' +
        'background:#f59e0b;color:#0f172a;font-weight:900;font-size:11px;white-space:nowrap;cursor:pointer">Stocks la Add</button>' +
        '<button type="button" data-vu-close aria-label="Dismiss" style="min-height:40px;padding:6px 8px;border-radius:9px;' +
        'border:0;background:rgba(255,255,255,.12);color:#fff;font-size:11px;cursor:pointer">✕</button>';
      card.querySelector('span:nth-child(2)').textContent =
        '"' + name + '" product stocks la illa — add pannunga';
      card.querySelector('[data-vu-close]').onclick = function () { card.remove(); };
      card.querySelector('[data-vu-stockadd]').onclick = function () {
        var ln = document.getElementById('billLeftCustomName');
        if (ln) { ln.value = name; ln.focus(); }
        if (typeof window.toggleFsAiQuickAddPanel === 'function') {
          try { window.toggleFsAiQuickAddPanel(true); } catch (_) {}
        }
        card.remove();
      };
      promptNotInStock(name);
    });
  }

  function boot() {
    injectToggles();
    hideOfflineUi();
    wrapHandler();
    wrapOfflineHandler();
    wrapGeminiExecutor();
    wrapUtteranceProcessor();
    fixUnmatchedCards();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  // Layered app re-renders panels / redefines handlers — keep UI + wraps in place.
  setInterval(boot, 10000); /* hangfix: was 2500 */
  if (window.MutationObserver) {
    /* Hangfix: was undebounced full-DOM scan per mutation task. Now only
       when an unmatched-voice card actually appears, coalesced via rAF. */
    var _moQ = false;
    var mo = new MutationObserver(function (muts) {
      if (_moQ) return;
      var hit = false;
      for (var i = 0; i < muts.length && !hit; i++) {
        var added = muts[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          var n = added[j];
          if (n.nodeType === 1 && ((n.matches && n.matches('[data-vu-card]')) ||
              (n.querySelector && n.querySelector('[data-vu-card]')))) { hit = true; break; }
        }
      }
      if (!hit) return;
      _moQ = true;
      requestAnimationFrame(function () { _moQ = false; fixUnmatchedCards(); });
    });
    mo.observe(document.documentElement, { childList: true, subtree: true });
  }
  window.vbkVoiceModesTest = { getMode: getMode, setMode: setMode, handleVm: handleVm, parseItems: parseItems, promptNotInStock: promptNotInStock, wrapGeminiExecutor: wrapGeminiExecutor, wrapUtteranceProcessor: wrapUtteranceProcessor, wrapOfflineHandler: wrapOfflineHandler };
})();
