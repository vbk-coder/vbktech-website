/* Step97 — VM tomato/thakkali ore product dhaan: spelling variant +
   plural (tomatoes) + unit sollama sonnaalum (tomato 1kg / thakkali 1)
   ore entry-la merge. Ethana rate sonna athana product: bare rate
   (tomato 100 onion 150) + name-after-qty boundary-la piriyum,
   status-la product count clear-a theriyum.
   Step96 — VM duplicate innum varudhu root fix: flush-ku apram
   _vmDone clear aagum, aana live engine cumulative interim-a thirumba
   anuppum (illa adutha product-oda serthu anuppum). Interim prefix
   _vmDone mattum check pannitu irundhadhaala pazhaya products ellaame
   thirumba cart add aachu (sonnadha vida cart athigam). Ippo interim
   prefix-um _vmGuard check pannum; VAUTO interim/stable replay-um
   guard check pannum. Pudhu utterance (reset + gap) guard clear
   aaguradhaala adhe product thirumba sonna merge appadiye.
   Step93 — VM 3 product sonna 6 varudhu duplicate fix + VM/VAUTO
   sonna odane 1 sec-kulla cart. Guard 15s (chunk final + cumulative
   final rendu-me vandhaalum ore vaati dhaan), rate maarina duplicate
   add illa price adjust dhaan, flush 850ms, VAUTO interim stability
   700ms-la commit — final transcript late vandhaalum cart late illa.
   Step92 — VAUTO: "vengayam 1 maggi 1" multiple onna sonnaalum thani
   thani product. Unit sollalana saved unit dhaan: vengayam saved kg-na
   "vengayam 1" = 1kg. Gram/ml sonna kg/litre-a convert aagum.
   Step90 — voice billing work aagala fix: live mic gate (index) +
   VM flush partial-interim duplicate remove, repeat guard 1.2s.
   Step88 — VM rate last sonna product mudinjidhu: odane cart add,
   adutha varadhu vera product. Multiple product thani thaniya piriyum.
   Rate sollama vitta mattum 2 sec gap fallback.
   Step80 — VBK Voice Billing modes: VM (Voice Manual) / VAUTO (Voice Auto).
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
      ? '✋ VM — Voice Manual: say product name, qty and rate'
      : '🤖 VAUTO — Voice Auto: stock products only');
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
        '✋ VM · Voice Manual<br><span style="font-size:10px;font-weight:700;opacity:.85">Say Name + Qty + Rate</span></button>' +
      '<button type="button" id="' + idPrefix + 'Vauto" data-vbk-vmode="vauto" ' +
        'style="min-height:44px;border-radius:10px;border:1px solid transparent;background:transparent;color:#cbd5e1;' +
        'font-weight:900;font-size:12px;line-height:1.15;padding:6px 4px;cursor:pointer;text-align:center">' +
        '🤖 VAUTO · Voice Auto<br><span style="font-size:10px;font-weight:700;opacity:.85">Only if in stock</span></button>' +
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
  var _saveTimer = null;
  function refreshCart() {
    /* Step85: cart first theriyanum — heavy saveUser (full user serialize)
       200ms debounce, render odane. Save miss aagadhu, add slow theriyadhu. */
    if (_saveTimer) clearTimeout(_saveTimer);
    _saveTimer = setTimeout(function () {
      _saveTimer = null;
      if (typeof window.saveUser === 'function') window.saveUser();
    }, 200);
    if (typeof window.renderCart === 'function') window.renderCart();
    /* step5 fast: no renderAll() here - full re-render of all products
       made voice add feel slow. Cart-only renders are enough. */
    if (typeof window.renderFsAiCartV62 === 'function') window.renderFsAiCartV62();
    if (typeof window.playQuickAddBeep === 'function') window.playQuickAddBeep();
  }
  /* Old behavior restore: stock-la illadha voice product-ku "add me"
     section open aaganum (munnaadi unmatched card + left Quick-Add
     section ring highlight varum). VAUTO intercept adha prompt-only
     aakiduchu — ippo section marubadiyum varum. */
  function prefillAddForms(name, qty, rate) {
    var set = function (id, v) {
      var el = document.getElementById(id);
      if (el && v !== undefined && v !== null && v !== '') el.value = v;
      return el;
    };
    set('billLeftCustomName', name);
    if (qty) set('billLeftCustomQty', qty);
    if (rate) set('billLeftCustomPrice', rate);
    set('fsAiNewNameInp', name);
    if (qty) set('fsAiNewQtyInp', qty);
    if (rate) set('fsAiNewRateInp', rate);
    var lb = document.getElementById('billLeftUnmatchedBadge');
    if (lb) lb.classList.remove('hidden');
    var stage = document.getElementById('billLeftUnmatchedStage');
    if (stage) {
      stage.classList.add('ring-2', 'ring-amber-400/75');
      setTimeout(function () { stage.classList.remove('ring-2', 'ring-amber-400/75'); }, 2600);
    }
  }
  function openAddToStockForm(name, qty, rate) {
    prefillAddForms(name, qty, rate);
    var wrap = document.getElementById('fsAiQuickNewItemWrap');
    var fsVisible = wrap && wrap.offsetParent !== null || (wrap && !wrap.classList.contains('hidden'));
    if (wrap && typeof window.toggleFsAiQuickAddPanel === 'function') {
      try { window.toggleFsAiQuickAddPanel(true); } catch (_) {}
    }
    var stage = document.getElementById('billLeftUnmatchedStage');
    var target = (wrap && !wrap.classList.contains('hidden')) ? wrap : stage;
    if (target && target.scrollIntoView) {
      try { target.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
    }
    var focusEl = document.getElementById(rate ? 'fsAiNewQtyInp' : 'fsAiNewRateInp') ||
      document.getElementById(rate ? 'billLeftCustomQty' : 'billLeftCustomPrice');
    if (focusEl && focusEl.offsetParent !== null) { try { focusEl.focus(); } catch (_) {} }
    return true;
  }
  function showVoiceAddSection(name, qty, rate) {
    name = String(name || '').trim() || 'Item';
    prefillAddForms(name, qty, rate);
    var old = document.getElementById('vbkVoiceAddSection');
    if (old) old.remove();
    var panel = document.createElement('div');
    panel.id = 'vbkVoiceAddSection';
    panel.style.cssText = 'position:fixed;left:12px;right:12px;bottom:86px;z-index:99990;max-width:560px;' +
      'margin:0 auto;display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:16px;' +
      'background:#0e1526;border:1px solid rgba(251,191,36,.65);box-shadow:0 12px 32px rgba(0,0,0,.55);color:#fff';
    var txt = document.createElement('span');
    txt.style.cssText = 'flex:1;min-width:0;font-size:12px;font-weight:800;line-height:1.35';
    txt.textContent = '❌ "' + name + '" is not in stock — please add it to stock' +
      (qty ? ' (Qty ' + qty + (rate ? ' · ₹' + rate : '') + ')' : '');
    var addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.textContent = '➕ Add to Stock';
    addBtn.style.cssText = 'min-height:44px;padding:8px 12px;border-radius:11px;border:0;background:#f59e0b;' +
      'color:#0f172a;font-weight:900;font-size:12px;white-space:nowrap;cursor:pointer';
    addBtn.onclick = function () { openAddToStockForm(name, qty, rate); panel.remove(); };
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '✕';
    closeBtn.setAttribute('aria-label', 'Dismiss');
    closeBtn.style.cssText = 'min-height:44px;min-width:40px;padding:8px;border-radius:11px;border:0;' +
      'background:rgba(255,255,255,.12);color:#fff;font-size:12px;cursor:pointer';
    closeBtn.onclick = function () { panel.remove(); };
    panel.appendChild(txt); panel.appendChild(addBtn); panel.appendChild(closeBtn);
    document.body.appendChild(panel);
    return panel;
  }
  window.vbkShowVoiceAddSection = showVoiceAddSection;
  window.vbkOpenAddToStockForm = openAddToStockForm;
  function promptNotInStock(name, qty, rate) {
    var msg = '❌ "' + name + '" is not in stock — first add it to stock';
    status(msg);
    if (typeof window.showBillingAiToast === 'function') {
      try { window.showBillingAiToast(msg, false); } catch (_) {}
    }
    showVoiceAddSection(name, qty, rate);
  }
  /* app-14 oda prompt-only path-um section open panna wrap pannu. */
  function wrapApp14Prompt() {
    var orig = window.vbkPromptVoiceNotInStock;
    if (typeof orig !== 'function' || orig.__vbkAddSectionWrapped) return;
    var wrapped = function (name, qty, rate) {
      var r;
      try { r = orig.apply(this, arguments); } catch (_) {}
      showVoiceAddSection(name, qty, rate);
      return r;
    };
    wrapped.__vbkAddSectionWrapped = true;
    window.vbkPromptVoiceNotInStock = wrapped;
  }

  /* ---------- Language-agnostic parsing + stock matching ----------
     User endha language la pesunalum (Tamil script / Tanglish / Hindi /
     English) stock la English peru oda match aaganum.
     Order: exact > alias > phonetic > fuzzy. */
  var NUM_WORDS = {
    zero:0, one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10,
    eleven:11, twelve:12, thirteen:13, fourteen:14, fifteen:15, sixteen:16, seventeen:17, eighteen:18, nineteen:19,
    twenty:20, thirty:30, forty:40, fifty:50, sixty:60, seventy:70, eighty:80, ninety:90, hundred:100, thousand:1000,
    oru:1, onnu:1, rendu:2, moonu:3, moonru:3, mundru:3, naalu:4, nalu:4, anju:5, aindhu:5, aaru:6, ezhu:7, ettu:8,
    onbadhu:9, onpathu:9, pathu:10, padhinonnu:11, pannendu:12, padhimuunu:13, padhinaalu:14, padhainju:15,
    padhinaaru:16, padhinezhu:17, padhinettu:18, pathonbadhu:19, irubadhu:20, iruvathu:20, muppadhu:30, muppathu:30,
    naapadhu:40, narpathu:40, aimbadhu:50, aimpathu:50, arubadhu:60, ezhubadhu:70, enbadhu:80, thonnooru:90, thonnuru:90,
    irubathi:20, muppathi:30, naapathu:40, aimbathi:50, arubathi:60, ezhubathi:70, enbathi:80, thonnuthi:90,
    nooru:100, aayiram:1000, arai:0.5, kaal:0.25, mukkaal:0.75, half:0.5, quarter:0.25,
    ek:1, do:2, teen:3, char:4, paanch:5, panch:5, chhe:6, cheh:6, saat:7, aath:8, nau:9, das:10,
    bees:20, tees:30, chaalees:40, chalis:40, pachaas:50, pachas:50, saath:60, sattar:70, assi:80, nabbe:90, sau:100, hazaar:1000
  };
  /* canonical English -> spoken variants (Tanglish / Hindi / Tamil-translit) */
  var ALIASES = {
    rice:['arisi','chawal','chaval'], sugar:['sakkarai','sarkkarai','cheeni','chini'],
    milk:['paal','doodh','dudh'], oil:['ennai','tel'], dal:['paruppu','parippu','dhal'],
    chilli:['milagai','mirchi','mirch','chili'], onion:['vengayam','venkayam','vengaiyam','pyaaz','pyaz'],
    garlic:['poondu','lahsun','lasun'], ginger:['inji','adrak'], flour:['maavu','mavu'],
    salt:['uppu','namak'], tea:['theneer','chai','thayilai','theilai'], coffee:['kaapi','kapi'],
    egg:['muttai','anda'], potato:['urulaikizhangu','aloo','alu'], tomato:['thakkali','takkali','thakali','tamatar','tamataa'],
    turmeric:['manjal','haldi'], mustard:['kadugu','sarson'], cumin:['seeragam','jeera'],
    pepper:['milagu'], coconut:['thengai','nariyal'], banana:['vazhaipazham','kela'],
    lemon:['elumichai','elumitchai','nimbu'], tamarind:['puli','imli'], jaggery:['vellam','gud'],
    ghee:['nei'], curd:['thayir','dahi'], butter:['vennai','makkhan'], soap:['sabun'],
    wheat:['godhumai','gehun'], rava:['sooji','suji'], maida:['maida'], atta:['atta'],
    groundnut:['verkadalai','moongphali'], peanut:['verkadalai'], cashew:['mundhiri','kaju'],
    almond:['badam'], raisin:['dhiratchai','kishmish'], dates:['perichai','khajoor'],
    honey:['then','shahad'], vinegar:['sirka'], soda:['soda'], biscuit:['biskut'],
    chocolate:['choklet'], shampoo:['shampoo'], toothpaste:['palpodi'], brush:['brush'],
    powder:['podi'], masala:['masala'], coriander:['kothamalli','dhaniya'], mint:['pudhina'],
    curry:['karuveppilai'], leaf:['ilai'], seed:['vidhai'], water:['thanneer','paani','pani'],
    bottle:['bottle'], packet:['packet','pocket'], box:['petti','dabba'], bag:['pai','thaila'],
    rose:['rose','roses','roja'], roses:['rose','roja'], gold:['thangam','sona'], diamond:['vairam','heera']
  };
  var ALIAS_REV = {};
  Object.keys(ALIASES).forEach(function (canon) {
    ALIASES[canon].forEach(function (v) { if (!ALIAS_REV[v]) ALIAS_REV[v] = canon; });
  });
  /* Tamil-script whole words -> Tanglish/English (recognizer ta-IN output) */
  var TAMIL_WORDS = {
    'அரிசி':'arisi','சர்க்கரை':'sakkarai','பால்':'paal','எண்ணெய்':'ennai','பருப்பு':'paruppu',
    'மிளகாய்':'milagai','வெங்காயம்':'vengayam','பூண்டு':'poondu','இஞ்சி':'inji','மாவு':'maavu',
    'உப்பு':'uppu','தேநீர்':'theneer','டீ':'tea','காபி':'kaapi','முட்டை':'muttai','தக்காளி':'thakkali',
    'மஞ்சள்':'manjal','கடுகு':'kadugu','சீரகம்':'seeragam','மிளகு':'milagu','தேங்காய்':'thengai',
    'வாழைப்பழம்':'vazhaipazham','எலுமிச்சை':'elumichai','புளி':'puli','வெல்லம்':'vellam','நெய்':'nei',
    'தயிர்':'thayir','வெண்ணெய்':'vennai','கோதுமை':'godhumai','வேர்க்கடலை':'verkadalai','முந்திரி':'mundhiri',
    'தேன்':'then','ரோஜா':'roja','ரோஸஸ்':'roses','ரோஸ்':'rose','த்ரீ':'three','ஒன்று':'onnu','ஒரு':'oru',
    'இரண்டு':'rendu','மூன்று':'moonu','நான்கு':'naalu','ஐந்து':'anju','ஆறு':'aaru','ஏழு':'ezhu',
    'எட்டு':'ettu','ஒன்பது':'onbadhu','பத்து':'pathu','இருபது':'irubadhu','முப்பது':'muppadhu',
    'நாற்பது':'naapadhu','ஐம்பது':'aimbadhu','அறுபது':'arubadhu','எழுபது':'ezhubadhu','எண்பது':'enbadhu',
    'தொண்ணூறு':'thonnooru','நூறு':'nooru','ஆயிரம்':'aayiram','அரை':'arai','கால்':'kaal',
    'ரூபாய்':'rupees','ரூபா':'rupees','விலை':'rate','கிலோ':'kg','கிராம்':'gram','லிட்டர்':'litre',
    'பாக்கெட்':'packet','பெட்டி':'box','சேர்':'add','போடு':'podu','வேணும்':'venum','கொடுங்க':'kudunga'
  };

  /* Telugu / Kannada / Malayalam / Hindi grocery variants + number words */
  var EXTRA_ALIASES = {
    rice:['biyyam','akki','ari','chawal'], sugar:['panchadara','sakkare','panchasara'],
    milk:['paalu','haalu'], oil:['nune','enne','enna'], dal:['pappu','bele'],
    chilli:['mirapakaya','menasinakayi','mulaku'], onion:['ullipaya','eerulli','ulli'],
    garlic:['vellulli','bellulli','veluthulli'], ginger:['allam','shunti','inchi'],
    flour:['pindi','hittu','mavu'], egg:['guddu','motte','mutta'],
    potato:['bangaladumpa','alugadde','urulakizhangu'], tomato:['tamata'],
    turmeric:['pasupu','arishina'], mustard:['avalu','sasive','kaduku'],
    cumin:['jeelakarra','jeerige','jeerakam'], pepper:['miriyalu','menasu','kurumulaku'],
    coconut:['kobbari','thengu'], banana:['aratipandu','balehannu','pazham'],
    lemon:['nimmakaya','nimbehannu','cherunaranga'], tamarind:['chintapandu','hunase'],
    jaggery:['bellam','bella','sharkara'], ghee:['neyyi','tuppa','neyyu'],
    curd:['perugu','mosaru','thayiru'], butter:['venna','benne'],
    wheat:['godhumalu','godhi','gothambu'], groundnut:['pallilu','kadalekayi','nilakadala'],
    honey:['tene','jenu'], coriander:['kothimeera','kottambari','malli'],
    water:['neellu','neeru','vellam'], soap:['sabbu'], tea:['chaya'], coffee:['kaapi'],
    salt:['uppu'], maida:['maida'], rava:['rava','sajjige']
  };
  Object.keys(EXTRA_ALIASES).forEach(function (canon) {
    EXTRA_ALIASES[canon].forEach(function (v) { if (!ALIAS_REV[v]) ALIAS_REV[v] = canon; });
  });
  var EXTRA_NUMS = { okati:1, moodu:3, nalugu:4, aidu:5, edu:7, enimidi:8, tommidi:9, padi:10,
    ondu:1, eradu:2, mooru:3, nalku:4, elu:7, entu:8, ombattu:9, hattu:10,
    randu:2, moonnu:3, onpathu:9, irupathu:20, muppathu:30, nalpathu:40, anpathu:50 };
  Object.keys(EXTRA_NUMS).forEach(function (k) { if (NUM_WORDS[k] === undefined) NUM_WORDS[k] = EXTRA_NUMS[k]; });
  /* Whole-word script forms (recognizer may output native script) */
  var SCRIPT_WORDS = {
    'బియ్యం':'biyyam','పంచదార':'panchadara','పాలు':'paalu','నూనె':'nune','పప్పు':'pappu','ఉప్పు':'uppu',
    'మిరపకాయ':'mirapakaya','ఉల్లిపాయ':'ullipaya','వెల్లుల్లి':'vellulli','అల్లం':'allam','గుడ్డు':'guddu',
    'టమాటా':'tamata','పసుపు':'pasupu','ఆవాలు':'avalu','జీలకర్ర':'jeelakarra','కొబ్బరి':'kobbari',
    'అరటిపండు':'aratipandu','నిమ్మకాయ':'nimmakaya','బెల్లం':'bellam','నెయ్యి':'neyyi','పెరుగు':'perugu',
    'ఒకటి':'okati','రెండు':'rendu','మూడు':'moodu','నాలుగు':'nalugu','ఐదు':'aidu','ఆరు':'aaru',
    'అಕ್ಕಿ':'akki','ಸಕ್ಕರೆ':'sakkare','ಹಾಲು':'haalu','ಎಣ್ಣೆ':'enne','ಬೇಳೆ':'bele','ಉಪ್ಪು':'uppu',
    'ಮೆಣಸಿನಕಾಯಿ':'menasinakayi','ಈರುಳ್ಳಿ':'eerulli','ಬೆಳ್ಳುಳ್ಳಿ':'bellulli','ಶುಂಠಿ':'shunti','ಮೊಟ್ಟೆ':'motte',
    'ಅರಿಶಿನ':'arishina','ಸಾಸಿವೆ':'sasive','ಜೀರಿಗೆ':'jeerige','ತೆಂಗಿನಕಾಯಿ':'thengu','ಬಾಳೆಹಣ್ಣು':'balehannu',
    'ಹುಣಸೆ':'hunase','ಬೆಲ್ಲ':'bella','ತುಪ್ಪ':'tuppa','ಮೊಸರು':'mosaru','ಬೆಣ್ಣೆ':'benne',
    'ಒಂದು':'ondu','ಎರಡು':'eradu','ಮೂರು':'mooru','ನಾಲ್ಕು':'nalku','ಐದು':'aidu','ಆರು':'aaru',
    'അരി':'ari','പഞ്ചസാര':'panchasara','പാൽ':'paal','എണ്ണ':'enna','പരിപ്പ്':'parippu','ഉപ്പ്':'uppu',
    'മുളക്':'mulaku','ഉള്ളി':'ulli','വെളുത്തുള്ളി':'veluthulli','ഇഞ്ചി':'inchi','മുട്ട':'mutta',
    'മഞ്ഞൾ':'manjal','കടുക്':'kaduku','ജീരകം':'jeerakam','തേങ്ങ':'thengu','പഴം':'pazham',
    'പുളി':'puli','ശർക്കര':'sharkara','നെയ്യ്':'neyyu','തൈര്':'thayiru','വെണ്ണ':'venna',
    'ഒന്ന്':'onnu','രണ്ട്':'randu','മൂന്ന്':'moonnu','നാല്':'nalu','അഞ്ച്':'anju','ആറ്':'aaru',
    'चावल':'chawal','चीनी':'cheeni','दूध':'doodh','तेल':'tel','दाल':'dal','नमक':'namak',
    'मिर्ची':'mirchi','प्याज':'pyaaz','लहसुन':'lahsun','अदरक':'adrak','अंडा':'anda','आलू':'aloo',
    'टमाटर':'tamatar','हल्दी':'haldi','सरसों':'sarson','जीरा':'jeera','नारियल':'nariyal',
    'केला':'kela','नींबू':'nimbu','इमली':'imli','गुड़':'gud','घी':'ghee','दही':'dahi','मक्खन':'makkhan'
  };
  var TAMIL_CONS = {'க':'k','ங':'ng','ச':'s','ஞ':'ny','ட':'t','ண':'n','த':'th','ந':'n','ப':'p','ம':'m','ய':'y','ர':'r','ல':'l','வ':'v','ழ':'zh','ள':'l','ற':'r','ன':'n','ஜ':'j','ஷ':'sh','ஸ':'s','ஹ':'h','க்ஷ':'ksh'};
  var TAMIL_VOW = {'அ':'a','ஆ':'aa','இ':'i','ஈ':'ee','உ':'u','ஊ':'oo','எ':'e','ஏ':'ae','ஐ':'ai','ஒ':'o','ஓ':'oo','ஔ':'au'};
  var TAMIL_SIGN = {'ா':'aa','ி':'i','ீ':'ee','ு':'u','ூ':'oo','ெ':'e','ே':'ae','ை':'ai','ொ':'o','ோ':'oo','ௌ':'au','்':''};
  function translitTamilWord(w) {
    if (TAMIL_WORDS[w]) return TAMIL_WORDS[w];
    var out = '', i = 0, chars = Array.from(w);
    while (i < chars.length) {
      var c = chars[i];
      if (TAMIL_VOW[c]) { out += TAMIL_VOW[c]; i++; continue; }
      if (TAMIL_CONS[c]) {
        out += TAMIL_CONS[c];
        var nxt = chars[i + 1];
        if (nxt !== undefined && TAMIL_SIGN[nxt] !== undefined) { out += TAMIL_SIGN[nxt]; i += 2; }
        else { out += 'a'; i++; }
        continue;
      }
      if (c >= '௦' && c <= '௯') { out += String(c.charCodeAt(0) - 0x0BE6); i++; continue; }
      i++;
    }
    return out || w;
  }
  function translitText(text) {
    return String(text || '').split(/(\s+)/).map(function (tok) {
      var clean = tok.replace(/[.,!?]/g, '');
      if (SCRIPT_WORDS[clean]) return SCRIPT_WORDS[clean];
      return /[\u0B80-\u0BFF]/.test(tok) ? translitTamilWord(clean) : tok;
    }).join('');
  }
  function singularTok(tok) {
    /* Step97: tomatoes/onions plural-um ore product dhaan. */
    if (tok.length > 4 && /ies$/.test(tok)) return tok.slice(0, -3) + 'y';
    if (tok.length > 4 && /(oes|ses|xes|zes|ches|shes)$/.test(tok)) return tok.slice(0, -2);
    if (tok.length > 3 && /s$/.test(tok) && !/ss$/.test(tok)) return tok.slice(0, -1);
    return tok;
  }
  function canonToken(tok) {
    tok = String(tok || '').toLowerCase().replace(/[^a-z0-9.]/g, '');
    if (!tok) return '';
    if (NUM_WORDS[tok] !== undefined) return String(NUM_WORDS[tok]);
    if (ALIAS_REV[tok]) return ALIAS_REV[tok];
    tok = singularTok(tok);
    if (ALIAS_REV[tok]) return ALIAS_REV[tok];
    return tok;
  }
  function canonTokens(name) {
    return translitText(String(name || '')).toLowerCase().split(/[^a-z0-9.]+/)
      .map(canonToken).filter(Boolean);
  }
  function phonetic(s) {
    s = String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    s = s.replace(/zh/g, 'l').replace(/th/g, 't').replace(/dh/g, 'd').replace(/ph/g, 'f')
      .replace(/sh/g, 's').replace(/ch/g, 'c').replace(/([kgcjtdpb])h/g, '$1')
      .replace(/w/g, 'v').replace(/z/g, 'j').replace(/ee/g, 'i').replace(/oo/g, 'u')
      .replace(/aa/g, 'a').replace(/ai/g, 'e').replace(/au/g, 'o');
    s = s.replace(/(.)\1+/g, '$1');
    return s;
  }
  function lev(a, b) {
    var m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      var t = prev; prev = cur; cur = t;
    }
    return prev[n];
  }
  function tokenSim(a, b) {
    if (a === b) return 1;
    if (phonetic(a) === phonetic(b)) return 0.92;
    var d = lev(phonetic(a), phonetic(b));
    return 1 - d / Math.max(phonetic(a).length, phonetic(b).length, 1);
  }

  /* ---------- Prebuilt normalized stock index ----------
     Rebuilt only when stocks actually change (cheap hash signature),
     never per utterance. Exact spoken word = O(1) Map hit first. */
  var _idx = null, _idxSig = '', _idxBuilds = 0;
  var _idxRef = null;
  function stockSignature(prods) {
    /* O(1): array identity + length + edge items. In-place renames fire
       vbk:products-updated, which clears _idxSig and forces rebuild. */
    var first = prods[0], last = prods[prods.length - 1];
    return prods.length + ':' + (first && first.id) + ':' + (first && first.name) +
      ':' + (last && last.id) + ':' + (last && last.name);
  }
  function stockIndex(prods) {
    var sig = stockSignature(prods);
    if (_idx && prods === _idxRef && sig === _idxSig) return _idx;
    var exactRaw = new Map(), exactCanon = new Map(), phon = new Map(), byToken = new Map();
    prods.forEach(function (pr) {
      if (!pr || !pr.name) return;
      var raw = String(pr.name).toLowerCase().trim();
      if (!exactRaw.has(raw)) exactRaw.set(raw, pr);
      var pt = canonTokens(pr.name);
      var ck = pt.join(' ');
      if (ck && !exactCanon.has(ck)) exactCanon.set(ck, pr);
      var pk = pt.map(phonetic).join(' ');
      if (pk && !phon.has(pk)) phon.set(pk, pr);
      pt.forEach(function (t) {
        if (!byToken.has(t)) byToken.set(t, []);
        byToken.get(t).push(pr);
      });
    });
    _idx = { exactRaw: exactRaw, exactCanon: exactCanon, phon: phon, byToken: byToken, size: prods.length };
    _idxSig = sig; _idxRef = prods; _idxBuilds++;
    return _idx;
  }
  if (window.addEventListener) {
    window.addEventListener('vbk:products-updated', function () { _idxSig = ''; });
  }
  /* Interim speech: warm index + exact lookup only. Never adds to cart;
     final exact transcript alone commits. */
  function voicePrewarm(text) {
    var u = window.currentUser;
    if (!u || !Array.isArray(u.products)) return null;
    var idx = stockIndex(u.products);
    var q = canonTokens(String(text || '').replace(/^[^\p{L}\p{N}]+/u, ''));
    if (!q.length) return null;
    return idx.exactCanon.get(q.join(' ')) || null;
  }
  window.vbkVoicePrewarm = voicePrewarm;
  /* Best stock match for a spoken name. Returns {prod, score} or null. */
  function matchStock(spokenName, prods) {
    var q = canonTokens(spokenName);
    if (!q.length || !Array.isArray(prods) || !prods.length) return null;
    var qStr = q.join(' '), qPhon = q.map(phonetic).join(' ');
    /* 1) EXACT spoken word first — O(1) index hits, no scan. */
    var idx = stockIndex(prods);
    var rawHit = idx.exactRaw.get(String(spokenName || '').toLowerCase().trim());
    if (rawHit) return { prod: rawHit, score: 101 };
    var canonHit = idx.exactCanon.get(qStr);
    if (canonHit) return { prod: canonHit, score: 100 };
    /* 2) Candidates sharing a token (alias-normalized); phonetic exact too.
       No shared token (mishearing) -> full fuzzy scan fallback for accuracy. */
    var candSet = new Set();
    q.forEach(function (t) {
      var arr = idx.byToken.get(t);
      if (arr) arr.forEach(function (pr) { candSet.add(pr); });
    });
    var phonHit = idx.phon.get(qPhon);
    if (phonHit) candSet.add(phonHit);
    var pool = candSet.size ? Array.from(candSet) : prods;
    var best = null;
    pool.forEach(function (p) {
      if (!p || !p.name) return;
      var pt = canonTokens(p.name);
      if (!pt.length) return;
      var pStr = pt.join(' '), score = 0;
      if (pStr === qStr) score = 100;
      else if (q.every(function (t) { return pt.indexOf(t) >= 0; })) score = 90 - (pt.length - q.length) * 2;
      else if (pt.every(function (t) { return q.indexOf(t) >= 0; })) score = 84 - (q.length - pt.length) * 2;
      else if (pt.map(phonetic).join(' ') === qPhon) score = 80;
      else {
        var sum = 0;
        q.forEach(function (t) {
          var bs = 0;
          pt.forEach(function (x) { bs = Math.max(bs, tokenSim(t, x)); });
          sum += bs;
        });
        var avg = sum / q.length;
        if (avg >= 0.72) score = 40 + avg * 35 - Math.abs(pt.length - q.length) * 2;
      }
      if (score <= 0) return;
      if (Number(p.qty != null ? p.qty : p.stock) > 0) score += 1;
      if (!best || score > best.score ||
          (score === best.score && String(p.name).length < String(best.prod.name).length)) {
        best = { prod: p, score: score };
      }
    });
    return best && best.score >= 62 ? best : null;
  }

  var FILLER = { add:1, pannu:1, podu:1, please:1, enakku:1, venum:1, kudunga:1, kudu:1, konjam:1,
    the:1, a:1, an:1, of:1, for:1, rate:1, price:1, vilai:1, rupees:1, rupee:1,
    rs:1, only:1, total:1, per:1, piece:1, each:1, onnu:0, serthu:1, sethu:1, vaikkalam:1 };
  var UNIT_WORDS = { kg:'kg', kilo:'kg', g:'g', gm:'g', gram:'g', grams:'g', l:'l', litre:'l', liter:'l',
    litres:'l', liters:'l', ml:'ml', pcs:'pcs', pc:'pcs', nos:'pcs', packet:'packet', packets:'packet',
    pkt:'packet', box:'box', dozen:'dozen', bottle:'bottle', bag:'bag' };
  /* Parse spoken text -> [{name, qty, rate, totalPrice, unit}]
     Handles: "milk 2 rate 50", "2 milk 50 rupees", "rendu paal aimbadhu rupees",
     "custom item 3 40", Tamil script, Hindi number words. */
  /* Step88: rate dhaan product-oda end. Rate mudinja odane adutha
     peru/quantity vandha adhu vera product — thani thaniya piri.
     "soap 3 20 shampoo 2 90", "3 soap rate 20 2 shampoo 90 rupees",
     "soap moonu rate irubadhu shampoo rendu rate thonnuru" ellaame. */
  function splitRateEnded(txt) {
    var chunks = txt.split(/[,;\n]+|\band\b|\bapram\b|\baur\b/)
      .map(function (x) { return x.trim(); }).filter(Boolean);
    var out = [];
    chunks.forEach(function (chunk) {
      var toks = chunk.split(/\s+/).filter(Boolean);
      var cur = [], hasName = false, numCount = 0, numsAfterName = 0;
      var rateDone = false, pendingRate = false, pendingTotal = false, prevNumVal = null, prevNumWord = false;
      var prevIsUnit = false, hasUnit = false, bareRateMode = false;
      function clean(t) { return String(t || '').toLowerCase().replace(/[^a-z0-9.]/g, ''); }
      function numVal(t) {
        var c = clean(t);
        if (/^\d+(?:\.\d+)?$/.test(c)) return Number(c);
        if (NUM_WORDS[c] !== undefined) return NUM_WORDS[c];
        return null;
      }
      function isNameTok(t) {
        var c = clean(t);
        return !!c && numVal(t) === null && !UNIT_WORDS[c] && !FILLER[c] &&
          ['rate','price','vilai','total','rupees','rupee','rs','only','per'].indexOf(c) < 0;
      }
      function reset() {
        cur = []; hasName = false; numCount = 0; numsAfterName = 0;
        rateDone = false; pendingRate = false; pendingTotal = false; prevNumVal = null; prevNumWord = false;
        prevIsUnit = false; hasUnit = false;
      }
      for (var i = 0; i < toks.length; i++) {
        var t = toks[i], c = clean(t), nv = numVal(t);
        /* Boundary: rate mudinjidhu, adutha token pudhu product start. */
        if (cur.length && hasName && rateDone) {
          /* Compound word mattum dhaan continuation: "irubathi anju".
             Digit rate "20" apram "2 shampoo" = adutha product qty. */
          var compoundCont = nv !== null && prevNumVal !== null &&
            ((prevNumWord && prevNumVal >= 20 && prevNumVal % 10 === 0 && nv > 0 && nv < 10) ||
             (NUM_WORDS[c] !== undefined && nv >= 100 && prevNumVal > 0 && prevNumVal < 100));
          var qtyFirstNext = nv !== null && !compoundCont && isNameTok(toks[i + 1] || '');
          if (isNameTok(t) || qtyFirstNext) { out.push(cur.join(' ')); reset(); }
        }
        /* Step97: rate count = product count. Qty-ku apram pudhu peru
           vandha adhu vera product: "tomato 100 onion 150" (bare rate,
           10+ number = rate), "lays 4 maggi 2 20" (qty mattum),
           "tomato 1 kg onion 2 kg" (unit-ku apram peru). */
        if (cur.length && hasName && !rateDone && numsAfterName >= 1 && isNameTok(t) &&
            (prevIsUnit || prevNumVal !== null)) {
          var bareRate = !prevIsUnit && numCount === 1 && prevNumVal >= 10 && !hasUnit;
          out.push(cur.join(' ') + (bareRate ? ' rate' : ''));
          if (bareRate) bareRateMode = true;
          reset();
        }
        cur.push(t);
        if (UNIT_WORDS[c]) { prevIsUnit = true; hasUnit = true; prevNumVal = null; prevNumWord = false; continue; }
        prevIsUnit = false;
        if (c === 'rate' || c === 'price' || c === 'vilai' || c === 'per') {
          /* "soap 3 rate 20": marker-ku apram number = rate varudhu.
             "soap 3 20 rate shampoo": marker-ku munnadiye rate mudinjidhu. */
          if (c !== 'per' && prevNumVal !== null && numVal(toks[i + 1] || '') === null) rateDone = true;
          else pendingRate = true;
          continue;
        }
        if (c === 'total') { pendingTotal = true; continue; }
        if (c === 'rupees' || c === 'rupee' || c === 'rs' || c === 'only') {
          if (prevNumVal !== null) rateDone = true; /* "20 rupees" = end */
          else pendingTotal = true;                 /* "rupees 20" */
          continue;
        }
        if (nv !== null) {
          /* Compound number words ore number dhaan: irubathi anju, rendu nooru. */
          var isCompound = prevNumVal !== null &&
            ((prevNumWord && prevNumVal >= 20 && prevNumVal % 10 === 0 && nv > 0 && nv < 10) ||
             (NUM_WORDS[c] !== undefined && nv >= 100 && prevNumVal > 0 && prevNumVal < 100));
          if (!isCompound) {
            numCount++;
            if (hasName) numsAfterName++;
          }
          if (pendingRate || pendingTotal) { rateDone = true; pendingRate = false; pendingTotal = false; }
          else if (hasName && numCount >= 2 && numsAfterName >= 1) rateDone = true; /* bare rate */
          prevNumVal = isCompound ? prevNumVal + nv : nv;
          prevNumWord = NUM_WORDS[c] !== undefined;
          continue;
        }
        prevNumVal = null; prevNumWord = false;
        if (isNameTok(t)) hasName = true;
      }
      if (cur.length) {
        /* Step97: bare-rate list-oda kadaisi product-um rate dhaan
           ("tomato 100 onion 150" -> onion rate 150, qty 150 illa). */
        var tailRate = bareRateMode && hasName && numCount === 1 && numsAfterName === 1 &&
          prevNumVal !== null && prevNumVal >= 10 && !hasUnit && !rateDone;
        out.push(cur.join(' ') + (tailRate ? ' rate' : ''));
      }
    });
    return out.filter(Boolean);
  }
  /* Step92 VAUTO segmentation: stock peru vechu pirikkum.
     "vengayam 1 maggi 1" -> Onion qty1 (unit sollala, saved kg = 1kg),
     Maggi qty1 (saved packet). Rate VAUTO-la thevai illa, qty mudinja
     adutha peru vera product. Unknown peru-um thani item-a varum
     (not-in-stock prompt-kaga). */
  function parseVautoItems(rawText, prods) {
    if (!Array.isArray(prods) || !prods.length) return null;
    var txt = translitText(String(rawText || '')).toLowerCase()
      .replace(/₹/g, ' rupees ')
      .replace(/(\d+(?:\.\d+)?)(kg|kilo|grams|gram|gm|g|litre|liter|ml|l|packets|packet|pieces|piece|pcs|pc|dozen|boxes|box|bags|bag)\b/g, '$1 $2')
      .replace(/[^\p{L}\p{M}\p{N}.]+/gu, ' ');
    var rawToks = txt.split(/\s+/).filter(Boolean);
    if (!rawToks.length) return null;
    /* number words -> digits (compound: irubathi anju, rendu nooru) */
    var toks = [];
    for (var ti = 0; ti < rawToks.length; ti++) {
      var tc = rawToks[ti].replace(/[^a-z0-9.]/g, '');
      if (NUM_WORDS[tc] !== undefined) {
        var tv = NUM_WORDS[tc], tnx = (rawToks[ti + 1] || '').replace(/[^a-z0-9.]/g, '');
        if (tv >= 20 && tv % 10 === 0 && NUM_WORDS[tnx] !== undefined && NUM_WORDS[tnx] > 0 && NUM_WORDS[tnx] < 10) { tv += NUM_WORDS[tnx]; ti++; }
        else if (tv >= 100 && toks.length && /^\d+$/.test(toks[toks.length - 1])) tv = Number(toks.pop()) * tv;
        toks.push(String(tv));
      } else toks.push(rawToks[ti]);
    }
    function isNum(t) { return /^\d+(?:\.\d+)?$/.test(String(t || '')); }
    function isUnit(t) { return !!UNIT_WORDS[String(t || '')]; }
    function isSkip(t) {
      return !!FILLER[t] || ['and', 'apram', 'aur', 'rate', 'price', 'vilai', 'total', 'rupees', 'rupee', 'rs', 'only', 'per'].indexOf(t) >= 0;
    }
    function bestSpan(start) {
      var best = null;
      for (var len = 1; len <= 5 && start + len <= toks.length; len++) {
        var spanToks = toks.slice(start, start + len);
        if (spanToks.some(isSkip)) break;
        var m = matchStock(spanToks.join(' '), prods);
        if (m && m.score >= 84 && (!best || m.score > best.score ||
            (m.score === best.score && len > best.len))) {
          best = { len: len, match: m, score: m.score };
        }
      }
      return best;
    }
    var items = [], i = 0, guard = 0;
    while (i < toks.length && guard++ < 500) {
      while (i < toks.length && isSkip(toks[i])) i++;
      if (i >= toks.length) break;
      var qtyFirst = null, unitFirst = '';
      if (isNum(toks[i])) {
        /* "3 roses 2": number perula irukalam. "2 milk": qty first.
           Perula sertha match better-na adhu peru, illana qty. */
        var incl = bestSpan(i), after = bestSpan(i + 1);
        if (after && (!incl || after.score > incl.score)) { qtyFirst = Number(toks[i]); i++; }
      } else if (isUnit(toks[i]) && bestSpan(i + 1)) {
        unitFirst = UNIT_WORDS[toks[i]]; i++;
      }
      var span = bestSpan(i), nameToks = [], prod = null;
      if (span) {
        nameToks = toks.slice(i, i + span.len);
        prod = span.match.prod;
        i += span.len;
      } else {
        while (i < toks.length && !isNum(toks[i]) && !isUnit(toks[i]) && !isSkip(toks[i])) {
          if (nameToks.length && bestSpan(i)) break;
          nameToks.push(toks[i]); i++;
        }
        if (!nameToks.length) { i++; continue; }
      }
      var qty = qtyFirst, unit = unitFirst;
      if (qty === null && isNum(toks[i])) {
        qty = Number(toks[i]); i++;
        if (!unit && isUnit(toks[i])) { unit = UNIT_WORDS[toks[i]]; i++; }
      } else if (!unit && isUnit(toks[i])) {
        unit = UNIT_WORDS[toks[i]]; i++;
        if (qty === null && isNum(toks[i])) { qty = Number(toks[i]); i++; }
      }
      /* Spoken rate VAUTO-la ignore: marker+number, illa periya bare
         number (lays 4 20). Chinna number + adutha stock peru-na adhu
         adutha product-oda qty-first (2 maggi). */
      if (['rate', 'price', 'vilai', 'total', 'rupees', 'rupee', 'rs'].indexOf(toks[i]) >= 0) {
        i++; if (isNum(toks[i])) i++;
      } else if (qty !== null && isNum(toks[i])) {
        var nv = Number(toks[i]);
        if (!(nv <= 10 && bestSpan(i + 1))) i++;
      }
      var spokenName = nameToks.join(' ');
      items.push({
        name: prod ? prod.name : spokenName.replace(/\b\w/g, function (m) { return m.toUpperCase(); }),
        rawName: spokenName, qty: qty === null ? 1 : qty, rate: 0, totalPrice: 0,
        unit: unit || 'pcs', unitExplicit: !!unit, rateExplicit: false, altQty: 0,
        rateComplete: true, prodId: prod ? prod.id : null
      });
    }
    return items.length ? items : null;
  }
  function parseVoiceItems(rawText) {
    /* Step92: VAUTO-na stock-aware segmentation dhaan — multiple
       product onna sonnaalum thani thaniya, saved unit puriyum. */
    if (getMode() === 'vauto' && window.currentUser &&
        Array.isArray(window.currentUser.products) && window.currentUser.products.length) {
      var vaItems = parseVautoItems(rawText, window.currentUser.products);
      if (vaItems && vaItems.length) return vaItems;
    }
    var txt = translitText(String(rawText || '')).toLowerCase()
      .replace(/₹/g, ' rupees ').replace(/,/g, ' , ')
      /* Step91: "thakkali 1kg 100" — number+unit otti vandha pirichidu.
         Illana "1kg" peru-la serndhu qty 100 aayidum. */
      .replace(/(\d+(?:\.\d+)?)(kg|kilo|grams|gram|gm|g|litre|liter|ml|l|packets|packet|pieces|piece|pcs|pc|dozen|boxes|box|bags|bag)\b/g, '$1 $2');
    if (!txt.trim()) return [];
    var parts = splitRateEnded(txt);
    var origParts = String(rawText || '').split(/[,;\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var items = [];
    parts.forEach(function (seg, segIdx) {
      var rate = 0, totalPrice = 0, unit = '', rateExplicit = false;
      /* Step88: number words-a digits aakku munnadiye — "soap 3 rate
         irubathi anju" la "3 rate" rate-a eduthuda koodadhu. */
      (function () {
        var toks = seg.split(/\s+/).filter(Boolean), out = [];
        for (var i = 0; i < toks.length; i++) {
          var c = toks[i].replace(/[^a-z0-9.]/g, '');
          if (NUM_WORDS[c] !== undefined) {
            var v = NUM_WORDS[c], nx = (toks[i + 1] || '').replace(/[^a-z0-9.]/g, '');
            if (v >= 20 && v % 10 === 0 && NUM_WORDS[nx] !== undefined && NUM_WORDS[nx] > 0 && NUM_WORDS[nx] < 10) { v += NUM_WORDS[nx]; i++; }
            else if (v >= 100 && out.length && /^\d+$/.test(out[out.length - 1])) v = Number(out.pop()) * v;
            out.push(String(v));
          } else out.push(toks[i]);
        }
        seg = out.join(' ');
      })();
      seg = seg.replace(/\b(?:rate|price|vilai|per\s*(?:piece|pc|kg|litre|liter))\s*(?:is\s*)?(\d+(?:\.\d+)?)/,
        function (_, n) { rate = Number(n); rateExplicit = true; return ' '; });
      seg = seg.replace(/(\d+(?:\.\d+)?)\s*(?:rate|vilai)\b/,
        function (_, n) { rate = Number(n); rateExplicit = true; return ' '; });
      seg = seg.replace(/\btotal\s*(?:is\s*)?(\d+(?:\.\d+)?)/,
        function (_, n) { totalPrice = Number(n); return ' '; });
      seg = seg.replace(/(\d+(?:\.\d+)?)\s*(?:rupees|rupee|rs|only)\b/,
        function (_, n) { totalPrice = Number(n); return ' '; });
      seg = seg.replace(/\b(?:rupees|rupee|rs)\s*(\d+(?:\.\d+)?)/,
        function (_, n) { totalPrice = Number(n); return ' '; });
      var toks = seg.split(/\s+/).filter(Boolean);
      /* number words -> digits, compound tens+unit (irubathi anju = 25) */
      var norm = [];
      for (var i = 0; i < toks.length; i++) {
        var t = toks[i].replace(/[^a-z0-9.]/g, '');
        if (NUM_WORDS[t] !== undefined) {
          var v = NUM_WORDS[t], nx = (toks[i + 1] || '').replace(/[^a-z0-9.]/g, '');
          if (v >= 20 && v % 10 === 0 && NUM_WORDS[nx] !== undefined && NUM_WORDS[nx] < 10 && NUM_WORDS[nx] > 0) {
            v += NUM_WORDS[nx]; i++;
          } else if (v === 100 && norm.length && /^\d+$/.test(norm[norm.length - 1])) {
            v = Number(norm.pop()) * 100;
          }
          norm.push(String(v));
        } else if (t) norm.push(t);
      }
      var nums = [], nameToks = [];
      norm.forEach(function (t, idx) {
        if (UNIT_WORDS[t]) { unit = UNIT_WORDS[t]; return; }
        if (/^\d+(?:\.\d+)?$/.test(t)) { nums.push({ v: Number(t), idx: idx }); return; }
        if (FILLER[t]) return;
        nameToks.push(t);
      });
      if (!nameToks.length) return;
      var qty = 1;
      if (nums.length >= 2) {
        qty = nums[0].v;
        if (!rate && !totalPrice) rate = nums[1].v;
        else if (!rate && totalPrice) { /* qty + total already known */ }
      } else if (nums.length === 1) {
        qty = nums[0].v;
      }
      if (rate && !totalPrice) totalPrice = Math.round(qty * rate * 100) / 100;
      if (totalPrice && !rate && qty > 0) rate = Number((totalPrice / qty).toFixed(2));
      var name = nameToks.join(' ').replace(/\b\w/g, function (m) { return m.toUpperCase(); });
      /* Exact spoken word preserved (no transliteration/title-case loss):
         original segment minus numbers, units, rate/filler words. */
      var rawName = '';
      var origSeg = origParts.length === parts.length ? origParts[segIdx] : '';
      if (origSeg) {
        rawName = origSeg.split(/\s+/).filter(function (w) {
          var lw = translitText(w).toLowerCase().replace(/[^a-z0-9.]/g, '');
          return lw && !/^\d+(\.\d+)?$/.test(lw) &&
            !/^\d+(\.\d+)?(kg|kilo|grams|gram|gm|g|litre|liter|ml|l|packets|packet|pieces|piece|pcs|pc|dozen|boxes|box|bags|bag)$/.test(lw) &&
            NUM_WORDS[lw] === undefined &&
            !UNIT_WORDS[lw] && !FILLER[lw];
        }).join(' ').trim();
      }
      items.push({ name: name, rawName: rawName || name, qty: qty || 1, rate: rate, totalPrice: totalPrice, unit: unit || 'pcs', unitExplicit: !!unit,
        rateExplicit: rateExplicit, altQty: nums.length >= 2 ? nums[1].v : 0,
        /* Step88: rate/total solli mudinjidha — product end, odane add. */
        rateComplete: !!(rateExplicit || totalPrice > 0 || nums.length >= 2) });
    });
    return items;
  }

  /* VM: add spoken name+qty+rate to cart. Stock la irukkanum nu thevai illa. */
  function handleVm(text, presetItems) {
    var u = window.currentUser;
    if (!u) return false;
    var items = presetItems || parseVoiceItems(text);
    if (!items.length) return false;
    u.cart = u.cart || [];
    var prods = Array.isArray(u.products) ? u.products : [];
    var msgs = [], needRate = [], mergedCount = 0;
    items.forEach(function (it, idx) {
      var rate = it.rate;
      var match = matchStock(it.name, prods);
      /* Step16: "three roses 2" / "3 roses 2" — first number product
         perula irukalam (Three Roses). Number sertha name better match
         aana adhu qty illa: qty = kadaisi number, rate = stock rate.
         VAUTO la irundha fix VM-kum (munnaadi qty 3 rate 2 nu poachu). */
      [{ name: it.qty + ' ' + it.name }, { name: it.name + ' ' + it.qty }].forEach(function (c) {
        var m2 = matchStock(c.name, prods);
        if (m2 && m2.score >= 84 && (!match || m2.score > match.score)) {
          match = m2;
          /* "5 star 2 rate 10": qty 2, rate 10 (explicit rate keep).
             "three roses 2": qty 2, rate stock lendhu. */
          it.qty = it.rateExplicit ? (it.altQty || 1) : (rate || 1);
          it.name = m2.prod.name;
          it.rawName = m2.prod.name;
          if (!it.rateExplicit) { rate = 0; it.totalPrice = 0; }
          else it.totalPrice = Math.round(it.qty * rate * 100) / 100;
        }
      });
      if (!rate && match) rate = Number(match.prod.sell || match.prod.ratePerKg || 0);
      /* Rate sollalanaalum cart la add pannidu (price 0, cart la edit
         pannikalam) — add aagama nikka koodadhu. */
      /* Step91: same name accurate-na merge — rate vera irundhalum ore
         entry, qty serndhu, total serndhu, price = total/qty. Unit vera
         (kg vs packet) na merge illa. */
      /* Step97: tomato = thakkali ore product. Stock match irundha
         stock peru canon key; unit sollama sonna (thakkali 1) kg
         entry-oda merge, explicit vera unit (packet) mattum thani. */
      var _key = canonTokens(it.rawName || it.name).join(' ');
      if (match && match.score >= 84) _key = canonTokens(match.prod.name).join(' ');
      var _iu = String(it.unit || 'pcs').toLowerCase();
      var existing = u.cart.find(function (c) {
        var cu = String(c.unit || 'pcs').toLowerCase();
        return !c.isLooseWeight &&
          (c._canonKey === _key || canonTokens(c.name).join(' ') === _key) &&
          (cu === _iu || !it.unitExplicit || (cu === 'pcs' && !c._unitExplicit));
      });
      if (existing) {
        mergedCount++;
        if (it.unitExplicit && String(existing.unit || 'pcs').toLowerCase() === 'pcs' &&
            !existing._unitExplicit && _iu !== 'pcs') {
          existing.unit = _iu; existing._unitExplicit = true;
        }
        existing._canonKey = _key;
        var _oldSub = Number(existing.customSubtotal) > 0 ? Number(existing.customSubtotal)
          : Number(existing.qty || 0) * Number(existing.price || 0);
        var _newSub = it.totalPrice > 0 ? it.totalPrice : it.qty * Number(rate || 0);
        existing.qty = Number((Number(existing.qty || 0) + it.qty).toFixed(3));
        if (_oldSub > 0 || _newSub > 0) {
          existing.customSubtotal = Number((_oldSub + _newSub).toFixed(2));
          if (existing.qty > 0) existing.price = Number((existing.customSubtotal / existing.qty).toFixed(2));
        }
      }
      else u.cart.push({
        productId: 'VM-' + Date.now() + '-' + idx,
        name: it.rawName || it.name,
        price: rate,
        buy: match ? Number(match.prod.buy || 0) : 0,
        qty: it.qty,
        unit: it.unit || 'pcs',
        isManual: true,
        _canonKey: _key, _unitExplicit: !!it.unitExplicit,
        _baseProductName: it.rawName || it.name,
        customSubtotal: it.totalPrice > 0 ? it.totalPrice : undefined
      });
      msgs.push('✅ ' + (it.rawName || it.name) + ' x' + it.qty + (rate ? ' ₹' + (it.totalPrice > 0 ? it.totalPrice : Math.round(it.qty * rate)) : ''));
      if (!rate) needRate.push(it.rawName || it.name);
    });
    refreshCart();
    status('✋ VM: ' + items.length + ' product' + (items.length === 1 ? '' : 's') +
      (mergedCount ? ' (same product merged)' : '') + ' — ' + msgs.join(' | ') +
      (needRate.length ? ' — "' + needRate.join(', ') + '" say the rate or edit the rate in cart' : ''));
    return true;
  }

  function normUnit(u) {
    u = String(u || '').toLowerCase().trim();
    if (u === 'litre' || u === 'liter' || u === 'litres' || u === 'liters') return 'l';
    if (u === 'gram' || u === 'grams' || u === 'gm') return 'g';
    if (u === 'pc' || u === 'nos' || u === 'piece' || u === 'pieces') return 'pcs';
    if (u === 'pkt' || u === 'packets') return 'packet';
    if (u === 'kilo') return 'kg';
    return u || 'pcs';
  }
  function savedUnit(prod) {
    var u = '';
    try { u = typeof window.getProductUnit === 'function' ? window.getProductUnit(prod) : prod.unit; }
    catch (_) { u = prod.unit; }
    return normUnit(u || prod.unit);
  }
  /* VAUTO: alias/phonetic/fuzzy match -> stock product, stock rate.
     Match illana prompt, manual add illa.
     Step92: unit sollalana saved unit dhaan — vengayam saved kg-na
     "vengayam 1" = 1kg, maggi saved packet-na "maggi 1" = 1 packet. */
  function handleVauto(text, presetItems) {
    var u = window.currentUser;
    if (!u) return false;
    var items = presetItems || parseVoiceItems(text);
    if (!items.length) return false;
    u.cart = u.cart || [];
    var prods = Array.isArray(u.products) ? u.products : [];
    var msgs = [], missing = [];
    items.forEach(function (it) {
      var match = null;
      if (it.prodId !== null && it.prodId !== undefined) {
        var byId = prods.find(function (pr) { return String(pr.id) === String(it.prodId); });
        if (byId) match = { prod: byId, score: 100 };
      }
      if (!match) match = matchStock(it.name, prods);
      /* "3 roses" / "3 roses 2": first number product perula irukalam.
         Number sertha name better match aana, adhu qty illa. */
      var cands = [
        { name: it.qty + ' ' + it.name, qty: it.rateExplicit ? (it.altQty || 1) : (it.rate || 1) },
        { name: it.name + ' ' + it.qty, qty: it.rateExplicit ? (it.altQty || 1) : (it.rate || 1) }
      ];
      if (it.prodId === null || it.prodId === undefined) cands.forEach(function (c) {
        var m2 = matchStock(c.name, prods);
        if (m2 && (!match || m2.score > match.score)) { match = m2; it.qty = c.qty; it.rate = 0; }
      });
      if (!match) { missing.push(it); return; }
      var prod = match.prod, qty = Number(it.qty || 1);
      /* Step92 saved unit: unit sollalana saved unit dhaan qty-oda unit.
         "vengayam 1" saved kg -> 1kg. Gram sonna kg-a convert, ml
         sonna litre-a convert — rate saved unit rate dhaan. */
      var pUnit = savedUnit(prod);
      var spokenUnit = it.unitExplicit ? normUnit(it.unit) : pUnit;
      var cartUnit = spokenUnit;
      var W = { g: 1, kg: 1000 }, V = { ml: 1, l: 1000 };
      if (W[spokenUnit] && W[pUnit]) { qty = qty * W[spokenUnit] / 1000; cartUnit = 'kg'; }
      else if (V[spokenUnit] && V[pUnit]) { qty = qty * V[spokenUnit] / 1000; cartUnit = 'l'; }
      else if (spokenUnit === 'dozen' && pUnit === 'pcs') { qty = qty * 12; cartUnit = 'pcs'; }
      else if (spokenUnit === 'pcs' && pUnit === 'dozen') { qty = qty / 12; cartUnit = 'dozen'; }
      qty = Number(qty.toFixed(3));
      var price = Number(prod.ratePerKg || 0) > 0 && cartUnit === 'kg'
        ? Number(prod.ratePerKg) : Number(prod.sell || 0);
      var existing = u.cart.find(function (c) {
        return String(c.productId) === String(prod.id) && normUnit(c.unit) === cartUnit;
      });
      if (existing) {
        existing.qty = Number((Number(existing.qty || 0) + qty).toFixed(3));
        if (existing.customSubtotal) existing.customSubtotal = Number((existing.qty * Number(existing.price || 0)).toFixed(2));
      }
      else u.cart.push({
        productId: prod.id, name: prod.name,
        price: price,
        buy: Number(prod.buy || 0), qty: qty, unit: cartUnit,
        _baseProductName: prod.name
      });
      msgs.push('✅ ' + prod.name + ' ' + Number(it.qty || 1) + spokenUnit);
    });
    if (msgs.length) { refreshCart(); status('🤖 VAUTO: ' + msgs.join(' | ')); }
    if (missing.length) promptNotInStock(missing[0].rawName || missing[0].name, missing[0].qty, missing[0].rate);
    return true;
  }
  var HARD_CMD_RE = /\b(clear|empty|cancel|undo|discount|hold|recall|stop mic|podhum|niruthu|remove|minus|delete|vendam|venam|expense|selavu|closing|stock add|add stock)\b/i;
  /* ---------- Step5: sonna odane cart add (interim commit) ----------
     Interim transcript la complete item vandha odane add pannidu;
     final transcript vandha duplicate add aagama reconcile pannu. */
  var _fast = null; /* {at, mode, items:[{key,qty,rate}]} */
  function _fastKey(it) { return canonTokens(it.name).join(' '); }
  function _fastRemember(items) {
    _fast = { at: Date.now(), mode: getMode(), items: items.map(function (it) {
      return { key: _fastKey(it), qty: Number(it.qty || 1), rate: Number(it.rate || 0) };
    }) };
  }
  /* Final/remainder items: already fast-added items skip; qty maarina
     delta mattum adjust; pudhu items normal add. Returns items to add. */
  function _fastReconcile(items) {
    if (!_fast || _fast.mode !== getMode() || Date.now() - _fast.at > 8000) return items;
    var u = window.currentUser, rest = [], used = {};
    items.forEach(function (it) {
      var key = _fastKey(it), hit = -1;
      _fast.items.forEach(function (f, i) { if (!used[i] && f.key === key) hit = i; });
      /* Step85: interim name grow aana ("custom soap" -> "custom soap
         powder") pazhaya entry-ye rename pannu, duplicate pudhu item illa. */
      if (hit < 0 && getMode() === 'vm' && u && Array.isArray(u.cart)) {
        _fast.items.forEach(function (f, i) {
          if (hit >= 0 || used[i] || !f.key) return;
          if (key.indexOf(f.key + ' ') === 0 || f.key.indexOf(key + ' ') === 0) hit = i;
        });
        if (hit >= 0) {
          var growEntry = u.cart.find(function (c) {
            return c.isManual && canonTokens(c.name).join(' ') === _fast.items[hit].key;
          });
          if (growEntry) {
            growEntry.name = it.rawName || it.name;
            growEntry._baseProductName = growEntry.name;
          } else hit = -1;
        }
      }
      if (hit < 0) { rest.push(it); return; }
      used[hit] = true;
      var f = _fast.items[hit], delta = Number((Number(it.qty || 1) - f.qty).toFixed(3));
      if (delta !== 0 && u && Array.isArray(u.cart)) {
        var entry = null;
        if (getMode() === 'vauto') {
          var m = matchStock(it.name, u.products || []);
          if (m) entry = u.cart.find(function (c) { return String(c.productId) === String(m.prod.id); });
        } else {
          entry = u.cart.find(function (c) {
            return c.isManual && canonTokens(c.name).join(' ') === key;
          });
          if (entry && it.rate) entry.price = Number(it.rate);
        }
        if (entry) {
          entry.qty = Number((Number(entry.qty || 0) + delta).toFixed(3));
          if (entry.qty <= 0) u.cart.splice(u.cart.indexOf(entry), 1);
          refreshCart();
        } else if (delta > 0) { it.qty = delta; rest.push(it); }
      } else if (getMode() === 'vm' && it.rate && u && Array.isArray(u.cart)) {
        var e2 = u.cart.find(function (c) {
          return c.isManual && canonTokens(c.name).join(' ') === key;
        });
        if (e2 && Number(e2.price) !== Number(it.rate)) { e2.price = Number(it.rate); refreshCart(); }
      }
    });
    return rest;
  }
  var _QTY_RE = /(\d|one|two|three|four|five|six|seven|eight|nine|ten|oru|onnu|rendu|moonu|naalu|anju|aaru|ezhu|ettu|pathu|half|quarter|kilo|gram|kg|ml|litre|liter)/i;
  /* Step88 VM: rate last sonna product mudinjidhu — odane cart add,
     2 sec wait illa. Adutha peru vandha adhu vera product.
     Rateye sollama vitta mattum 2 sec gap-la add (fallback). */
  var _vmBuf = [], _vmTimer = null, _vmLastSpeech = 0, _vmBill = false;
  var _vmDone = [], _vmInterim = '', _vmLastFinalNorm = '', _vmLastFinalAt = 0;
  /* Step91: 100 product gap illama pesinaalum ellaame add aaganum.
     _vmDone = indha utterance interim-la commit aana items (cumulative
     interim thirumba thirumba kaatum — duplicate block). _vmGuard =
     final duplicate guard, 4 sec mattum — apram adhe product thirumba
     sonna merge aagum, drop aagadhu. */
  var _vmGuard = [], _vmPrevInterimNorm = '', _vmLastFlushAt = 0;
  function _vmNorm(t) {
    return String(t || '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
  }
  function _vmItemKey(it) {
    return canonTokens(it.rawName || it.name).join(' ') + '|' + Number(it.qty || 1) +
      '|' + Number(it.rate || 0) + '|' + Number(it.totalPrice || 0);
  }
  /* Step93 duplicate root: live engine chunk-chunk final-um, apram
     cumulative final-um anuppum. Pazhaya guard 4 sec mattum — 3 product
     pesa 4 sec-ku mela aana guard expire aagi ellaame thirumba add
     aachu (3 sonna 6). Ippo guard 15 sec, pudhu utterance start-la
     (interim reset + flush-ku apram gap) clear aagum — adhe product
     thirumba sonna merge aagum, drop aagadhu. Rate mattum maarina
     (interim "2" -> final "20") duplicate add illa, cart price adjust. */
  function _vmEntry(it) {
    return { k: _vmItemKey(it), nameKey: canonTokens(it.rawName || it.name).join(' '),
      qty: Number(it.qty || 1), rate: Number(it.rate || 0),
      total: Number(it.totalPrice || 0) || Number(it.qty || 1) * Number(it.rate || 0),
      unit: String(it.unit || 'pcs').toLowerCase(), unitExplicit: !!it.unitExplicit,
      at: Date.now() };
  }
  function _vmAdjustCart(entry, it) {
    var u = window.currentUser;
    if (!u || !Array.isArray(u.cart)) return;
    var newTotal = Number(it.totalPrice || 0) || Number(it.qty || 1) * Number(it.rate || 0);
    var cartEntry = u.cart.find(function (c) {
      var cu = String(c.unit || 'pcs').toLowerCase();
      return c.isManual && (c._canonKey === entry.nameKey ||
        canonTokens(c.name).join(' ') === entry.nameKey) &&
        (cu === entry.unit || !entry.unitExplicit || (cu === 'pcs' && !c._unitExplicit));
    });
    if (!cartEntry) return;
    if (canonTokens(it.rawName || it.name).join(' ') !== entry.nameKey) {
      cartEntry.name = it.rawName || it.name;
      cartEntry._baseProductName = cartEntry.name;
    }
    if (newTotal !== entry.total && Number(cartEntry.qty || 0) > 0) {
      var oldSub = Number(cartEntry.customSubtotal) > 0 ? Number(cartEntry.customSubtotal)
        : Number(cartEntry.qty) * Number(cartEntry.price || 0);
      cartEntry.customSubtotal = Number(Math.max(0, oldSub + (newTotal - entry.total)).toFixed(2));
      cartEntry.price = Number((cartEntry.customSubtotal / Number(cartEntry.qty)).toFixed(2));
      refreshCart();
    }
    entry.rate = Number(it.rate || 0); entry.total = newTotal;
    entry.nameKey = canonTokens(it.rawName || it.name).join(' ');
    entry.k = _vmItemKey(it);
  }
  function _vmFilterEntries(items, entries) {
    var used = {};
    return items.filter(function (it) {
      var k = _vmItemKey(it), nameKey = canonTokens(it.rawName || it.name).join(' ');
      var hit = -1;
      entries.forEach(function (e, i) { if (hit < 0 && !used[i] && e.k === k) hit = i; });
      if (hit < 0) entries.forEach(function (e, i) {
        if (hit >= 0 || used[i]) return;
        /* Same product, rate mattum maaridhu / peru valarndhudhu —
           ore product dhaan, duplicate add pannaadha. */
        if (e.qty === Number(it.qty || 1) &&
            (e.unit === String(it.unit || 'pcs').toLowerCase() || !it.unitExplicit ||
             (e.unit === 'pcs' && !e.unitExplicit)) &&
            (e.nameKey === nameKey || nameKey.indexOf(e.nameKey + ' ') === 0 ||
             e.nameKey.indexOf(nameKey + ' ') === 0 ||
             /* Step96: ASR spelling maarinaalum (soap/sopu) ore product
                dhaan — phonetic same-na duplicate add pannaadha. */
             phonetic(e.nameKey.replace(/ /g, '')) === phonetic(nameKey.replace(/ /g, '')))) hit = i;
      });
      if (hit < 0) return true;
      used[hit] = true;
      if (entries[hit].k !== k) _vmAdjustCart(entries[hit], it);
      return false;
    });
  }
  function _vmFilterDone(items) { return _vmFilterEntries(items, _vmDone); }
  function _vmFilterGuard(items) {
    var now = Date.now();
    _vmGuard = _vmGuard.filter(function (g) { return now - g.at < 15000; });
    return _vmFilterEntries(items, _vmGuard);
  }
  function _vmMarkDone(items) {
    items.forEach(function (it) {
      _vmDone.push(_vmEntry(it));
      _vmGuard.push(_vmEntry(it));
    });
    if (_vmGuard.length > 400) _vmGuard = _vmGuard.slice(-400);
  }
  function _vmJoinSegs(segs) {
    var text = '';
    segs.forEach(function (seg) {
      if (!text) { text = seg; return; }
      /* "soap 3" + "rate 20" continuation — ore product dhaan. */
      text += (/^(rate|price|vilai|total|rupees|rupee|rs)\b/i.test(seg) ? ' ' : ', ') + seg;
    });
    return text;
  }
  function _vmSchedule() {
    /* Step93: sonna odane 1 sec-kulla cart — speech ninnu 850ms-la
       flush. Final transcript late vandhaalum guard duplicate block pannum. */
    clearTimeout(_vmTimer);
    var wait = Math.max(250, 850 - (Date.now() - _vmLastSpeech));
    _vmTimer = setTimeout(_vmFlush, wait);
  }
  function _vmFlush() {
    clearTimeout(_vmTimer); _vmTimer = null;
    var segs = _vmBuf; _vmBuf = [];
    var interim = _vmInterim; _vmInterim = '';
    var bill = _vmBill; _vmBill = false;
    var text = _vmJoinSegs(segs);
    if (interim && _vmNorm(interim) !== _vmNorm(text)) {
      /* Step90: pazhaya partial interim ("soap") final ("soap 3 20")-oda
         serthu duplicate item aaga koodadhu. Interim final-oda part-na
         ignore; interim grown version-na adhu; vera speech-na mattum ser. */
      var ni = _vmNorm(interim), nt = _vmNorm(text);
      if (!text || ni.indexOf(_vmNorm(segs[0] || '')) === 0) text = interim;
      else if (nt.indexOf(ni) >= 0 || ni.indexOf(nt) === 0) { /* same speech, final dhaan */ }
      else text = text + ', ' + interim;
    }
    if (!text.trim()) { _vmDone = []; return; }
    var items = _vmFilterGuard(parseVoiceItems(text));
    _vmDone = []; _vmPrevInterimNorm = ''; _vmLastFlushAt = Date.now();
    _fast = null;
    /* Step93: flush-la add aana item-um guard-la mark pannu — illana
       apram varra cumulative final ellaathayum thirumba add pannum. */
    if (items.length) { handleVm(text, items); _vmMarkDone(items); _vmDone = []; }
    if (bill && typeof window.checkoutBill === 'function') window.checkoutBill('Cash');
  }
  window.vbkVoiceFlushPending = _vmFlush;
  function _vmBuffer(text, billCmd) {
    var clean = String(text || '').trim();
    if (!clean) return true;
    var n = _vmNorm(clean);
    /* Ore final rendu wrapper vazhiya vandha duplicate add aagadhu. */
    if (!_vmBuf.length && n && n === _vmLastFinalNorm && Date.now() - _vmLastFinalAt < 450) return true;
    var replaced = false;
    for (var i = 0; i < _vmBuf.length; i++) {
      var b = _vmNorm(_vmBuf[i]);
      if (b === n || b.indexOf(n + ' ') === 0) return true;
      if (n.indexOf(b + ' ') === 0) { _vmBuf[i] = clean; replaced = true; break; }
    }
    if (!replaced) _vmBuf.push(clean);
    _vmLastSpeech = Date.now();
    if (billCmd) _vmBill = true;
    var joined = _vmJoinSegs(_vmBuf);
    var items = parseVoiceItems(joined);
    /* Ella product-um rate-oda mudinjidhu — sound-oda odane cart. */
    if (items.length && items.every(function (it) { return it.rateComplete; })) {
      _vmLastFinalNorm = _vmNorm(joined); _vmLastFinalAt = Date.now();
      _vmInterim = '';
      _vmFlush();
      return true;
    }
    /* Mudinja product-a odane add, rate varadha kadaisi product mattum wait. */
    var prefix = [];
    for (var j = 0; j < items.length; j++) {
      if (!items[j].rateComplete) break;
      prefix.push(items[j]);
    }
    var fresh = _vmFilterGuard(prefix);
    if (fresh.length) { handleVm(joined, fresh); _vmMarkDone(fresh); }
    status('✋ VM: ' + items.length + ' product' + (items.length === 1 ? '' : 's') +
      ' heard — say the rate, then it adds to cart at once');
    _vmSchedule();
    return true;
  }
  /* Step93 VAUTO: kadaisi/ore product final transcript-kaga wait
     panna late aagudhu. Interim 700ms stable-na (pesa niruthina)
     exact stock match item-a odane cart add pannu; final vandha
     _fastReconcile duplicate block pannum. */
  var _vaTimer = null, _vaPendingText = '';
  function _vaScheduleStable(text) {
    _vaPendingText = text;
    clearTimeout(_vaTimer);
    _vaTimer = setTimeout(function () {
      _vaTimer = null;
      try {
        if (getMode() !== 'vauto' || !window.currentUser || !_vaPendingText) return;
        var items = parseVoiceItems(_vaPendingText);
        if (!items.length) return;
        var prods = window.currentUser.products || [];
        var strong = items.every(function (it) {
          var m = matchStock(it.name, prods);
          return m && m.score >= 100;
        });
        if (!strong) return; /* weak match final dhaan decide */
        /* Step96: final-ku apram _fast clear — interim replay stable
           timer vazhiya thirumba add panna koodadhu, guard check. */
        var rest = _vmFilterGuard(_fastReconcile(items));
        if (rest.length) handleVauto(_vaPendingText, rest);
        _fastRemember(items);
      } catch (_) {}
    }, 700);
  }
  function fastInterimCommit(text) {
    try {
      if (getMode() === 'vm') {
        /* Step88: pesa pesa rate mudinju adutha product start aana,
           mudinja product odane cart. Kadaisi product rate innum
           valaralam (5 -> 50) — adhu final-la illa 2 sec gap-la add. */
        var t = String(text || '').trim();
        if (!t) return;
        var n = _vmNorm(t);
        if (n && n === _vmLastFinalNorm && Date.now() - _vmLastFinalAt < 450) return;
        _vmLastSpeech = Date.now();
        _vmInterim = t;
        /* Step93: interim reset = segment replay-a irukalam, pudhu
           utterance-um irukalam. Flush mudinju gap vandha dhaan pudhu
           utterance — appodhaan done+guard clear (adhe product thirumba
           sonna merge). Flush aagama reset vandha done keep pannu —
           illana commit aana product thirumba add aagi 3 sonna 6 varum. */
        if (_vmPrevInterimNorm && n !== _vmPrevInterimNorm &&
            n.indexOf(_vmPrevInterimNorm) !== 0 && _vmPrevInterimNorm.indexOf(n) !== 0 &&
            Date.now() - _vmLastFlushAt > 1200 && _vmLastFlushAt > 0) {
          _vmDone = []; _vmGuard = [];
        }
        _vmPrevInterimNorm = n;
        var items = parseVoiceItems(t);
        var cand = items.length > 1 ? items.slice(0, -1)
          : (/\b(rupees|rupee|rs|only)\s*$/i.test(t) ? items : []);
        cand = cand.filter(function (it) { return it.rateComplete; });
        /* Step96: done mattum podhadhu — flush-ku apram done clear,
           cumulative interim replay prefix-a thirumba add pannidum.
           Guard-um check pannu (final path mariye). */
        var fresh = _vmFilterGuard(_vmFilterDone(cand));
        if (fresh.length) { handleVm(t, fresh); _vmMarkDone(fresh); }
        _vmSchedule();
        return;
      }
      if (!text || !window.currentUser || HARD_CMD_RE.test(text)) return;
      if (/\b(bill|checkout)\b/i.test(text)) return;
      /* Step93: pudhu utterance (interim reset + final-ku apram gap) —
         guard clear, adhe product thirumba sonna merge aagum. */
      var _n = _vmNorm(text);
      if (_vmPrevInterimNorm && _n !== _vmPrevInterimNorm &&
          _n.indexOf(_vmPrevInterimNorm) !== 0 && _vmPrevInterimNorm.indexOf(_n) !== 0 &&
          _vmLastFlushAt > 0 && Date.now() - _vmLastFlushAt > 1200) {
        _vmDone = []; _vmGuard = []; _fast = null;
      }
      _vmPrevInterimNorm = _n;
      if (!_QTY_RE.test(text)) return; /* qty innum sollala - wait */
      var items = parseVoiceItems(text);
      if (!items.length) return;
      /* Step91 VAUTO: kadaisi product innum valaralam (qty maaralam) —
         mudinja products (all-but-last) odane add, 100 product gap
         illama pesinaalum observe continue aagum.
         Step93: kadaisi/ore product-um 700ms stable-na cart — 1 sec. */
      _vaScheduleStable(text);
      if (items.length > 1) items = items.slice(0, -1);
      else return;
      if (getMode() === 'vm') {
        /* Step85: sonna odane cart-la theriyanum. Name+qty vandhale add;
           rate apram vandha final reconcile price-a update pannum.
           Partial chinna peru (3 letter-ku keezha) mattum wait. */
        if (!items.every(function (it) { return String(it.name || '').trim().length >= 3; })) return;
      } else {
        var prods = window.currentUser.products || [];
        var strong = items.every(function (it) {
          var m = matchStock(it.name, prods);
          return m && m.score >= 100; /* exact name mattum interim; fuzzy final */
        });
        if (!strong) return; /* weak match - final transcript dhaan decide */
      }
      /* Step96: VAUTO interim replay-um guard check — final-ku apram
         _fast clear aanaalum pazhaya product thirumba add aagadhu. */
      var rest = _vmFilterGuard(_fastReconcile(items));
      if (rest.length) {
        if (getMode() === 'vm') handleVm(text, rest); else handleVauto(text, rest);
      }
      _fastRemember(items);
    } catch (_) {}
  }
  /* Step85: fullscreen mic (app-14) interim words setBillingAiCaption
     vazhiya varadhu — direct-a koopida expose pannu. */
  window.vbkVoiceFastInterim = fastInterimCommit;
  window.vbkParseVoiceItems = parseVoiceItems;

  function handleByMode(text) {
    if (!text || HARD_CMD_RE.test(text)) return false;
    var billCmd = /\b(bill|checkout)\b/i.test(text);
    var clean = text.replace(/\b(make bill|print bill|bill pannu|bill podu|bill|checkout)\b/gi, ' ').trim();
    if (getMode() === 'vm') {
      /* Step88: rate mudinja odane cart; rate illana mattum buffer.
         Background noise filler (uh/hmm/aa) product illa — drop. */
      if (/^(uh+|um+|h+m+|a+h+|e+h+|o+h+|mmm+|huh|hey|hello|hi|ok|okay|sari|seri|amma|appa|dei|da|di|pa|ma)[\s.!?]*$/i.test(clean)) return true;
      if (!parseVoiceItems(clean).length && !billCmd &&
          !(_vmBuf.length && /^(rate|price|vilai|total|rupees|rupee|rs)\b/i.test(clean))) return false;
      return _vmBuffer(clean, billCmd);
    }
    clearTimeout(_vaTimer); _vaTimer = null; _vaPendingText = '';
    var _items = parseVoiceItems(clean);
    var _rest = _items.length ? _fastReconcile(_items) : _items;
    /* Step93: ore final rendu wrapper vazhiya vandha VAUTO-vum
       duplicate add aaga koodadhu — VM guard-ye use pannu (15s,
       pudhu utterance-la clear). Interim commit aana item _fast
       reconcile-la already skip aagum; guard second final-a block pannum. */
    if (_rest.length) _rest = _vmFilterGuard(_rest);
    /* Interim-la add aagi final-la skip aana item-um guard mark pannu —
       illana second final adha thirumba add pannum. */
    if (_items.length) { _vmMarkDone(_items); _vmDone = []; }
    /* Step96: _fast clear pannaadha — final-ku apram cumulative interim
       replay vandha reconcile-la skip aaganum (8s). Pudhu utterance
       reset-la clear aagum, adhe product repeat merge appadiye. */
    if (_items.length) _fastRemember(_items); else _fast = null;
    var handled = _items.length && !_rest.length ? true
      : getMode() === 'vm' ? handleVm(clean, _rest.length ? _rest : null)
      : handleVauto(clean, _rest.length ? _rest : null);
    _vmLastFlushAt = Date.now();
    if (handled && billCmd && typeof window.checkoutBill === 'function') {
      window.checkoutBill('Cash');
    }
    return handled;
  }

  /* ---------- Wrap main voice handler ---------- */
  function wrapHandler() {
    var orig = window.handleBillingVoiceSpoken;
    if (typeof orig !== 'function' || orig.__vbkVmodeWrapped) return;
    var wrapped = function (raw) {
      var text = String(raw || '').trim();
      if (!text || !window.currentUser) return orig.apply(this, arguments);
      if (handleByMode(text)) return;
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
      var text = String(rawText || '').trim();
      if (text && handleByMode(text)) return true;
      return orig.apply(this, arguments);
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
        if (text && handleByMode(text)) return true;
        return orig.apply(this, arguments);
      }
      if (text && handleByMode(text)) return true;
      if (!Array.isArray(actions) || !actions.length) return orig.apply(this, arguments);
      var prods = (window.currentUser && window.currentUser.products) || [];
      var dropped = [];
      var kept = actions.filter(function (act) {
        if (!act || act.type === 'clear' || act.type === 'bill' || act.type === 'remove') return true;
        var inStock = prods.some(function (pr) { return String(pr.id) === String(act.productId); });
        if (!inStock) {
          var m = matchStock(act.name || text, prods);
          if (m) { act.productId = m.prod.id; act.name = m.prod.name; return true; }
          dropped.push(act);
        }
        return inStock;
      });
      if (dropped.length) promptNotInStock(dropped[0].name || text || 'Item', dropped[0].qty, dropped[0].price || dropped[0].rate);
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
      if (window.currentUser) {
        var alts = Array.isArray(altsOrText) ? altsOrText : [altsOrText];
        /* VAUTO: ella alt-um check panni stock match aagura alt-a first use pannu */
        var ordered = alts.slice();
        if (getMode() === 'vauto' && ordered.length > 1) {
          var prods = (window.currentUser && window.currentUser.products) || [];
          ordered.sort(function (a, b) {
            function score(t) {
              var its = parseVoiceItems(String(t || ''));
              return its.length && its.every(function (it) { return matchStock(it.name, prods); }) ? 1 : 0;
            }
            return score(b) - score(a);
          });
        }
        for (var i = 0; i < ordered.length; i++) {
          var text = String(ordered[i] || '').trim();
          if (text && handleByMode(text)) return;
        }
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
      if (card.__vbkVautoFixed || card.id === 'vbkVoiceAddSection') return;
      card.__vbkVautoFixed = true;
      var nameInp = card.querySelector('[data-vu-name]');
      var name = nameInp ? String(nameInp.value || '').trim() : '';
      card.innerHTML =
        '<span style="font-size:12px;color:#fbbf24;flex-shrink:0">❌</span>' +
        '<span style="flex:1;min-width:0;font-size:11px;font-weight:800;color:#fff"></span>' +
        '<button type="button" data-vu-stockadd style="min-height:40px;padding:6px 10px;border-radius:9px;border:0;' +
        'background:#f59e0b;color:#0f172a;font-weight:900;font-size:11px;white-space:nowrap;cursor:pointer">Add to Stock</button>' +
        '<button type="button" data-vu-close aria-label="Dismiss" style="min-height:40px;padding:6px 8px;border-radius:9px;' +
        'border:0;background:rgba(255,255,255,.12);color:#fff;font-size:11px;cursor:pointer">✕</button>';
      card.querySelector('span:nth-child(2)').textContent =
        '"' + name + '" is not in stock — please add it to stock';
      card.querySelector('[data-vu-close]').onclick = function () { card.remove(); };
      card.querySelector('[data-vu-stockadd]').onclick = function () {
        openAddToStockForm(name);
        card.remove();
      };
      status('❌ "' + name + '" is not in stock — please add it to stock');
    });
  }

  function wrapCaptionPrewarm() {
    var orig = window.setBillingAiCaption;
    if (typeof orig !== 'function' || orig.__vbkPrewarmWrapped) return;
    var wrapped = function (txt) {
      try {
        var t = String(txt || '');
        if (t.indexOf('🎤') === 0) fastInterimCommit(t.replace(/^[^\p{L}\p{N}]+/u, '').trim());
        else voicePrewarm(t.replace(/^[^\p{L}\p{N}]+/u, ''));
      } catch (_) {}
      return orig.apply(this, arguments);
    };
    wrapped.__vbkPrewarmWrapped = true;
    window.setBillingAiCaption = wrapped;
  }
  function boot() {
    injectToggles();
    hideOfflineUi();
    wrapHandler();
    wrapOfflineHandler();
    wrapGeminiExecutor();
    wrapUtteranceProcessor();
    fixUnmatchedCards();
    wrapApp14Prompt();
    wrapCaptionPrewarm();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  // Layered app re-renders panels / redefines handlers — keep UI + wraps in place.
  setInterval(boot, 10000); /* hangfix: was 2500 */
  setInterval(function () { injectToggles(); syncToggleUi(); }, 1500);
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
  window.vbkVoiceModesTest = { getMode: getMode, setMode: setMode, handleVm: handleVm, handleVauto: handleVauto, handleByMode: handleByMode, parseVoiceItems: parseVoiceItems, parseVautoItems: parseVautoItems, matchStock: matchStock, translitText: translitText, parseItems: parseItems, promptNotInStock: promptNotInStock, showVoiceAddSection: showVoiceAddSection, openAddToStockForm: openAddToStockForm, wrapGeminiExecutor: wrapGeminiExecutor, wrapUtteranceProcessor: wrapUtteranceProcessor, wrapOfflineHandler: wrapOfflineHandler, voicePrewarm: voicePrewarm, fastInterimCommit: fastInterimCommit, indexInfo: function () { return { builds: _idxBuilds, size: _idx ? _idx.size : 0 }; } };
})();
