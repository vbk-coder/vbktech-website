/* Step83 — Loose + Stock mic words, duplicate stock ask, GST/Category
   on-off, loose all-language gram/qty/rate.
   User: loose/stock mic pesa pesa live words theriyanum, pesi mudinja
   words theriya koodadhu. Stock same product again sonna "add pannava"
   kekkanum, "Added" kaata koodadhu; Add press panna merge aagidum.
   Add Stocks straight add (name + qty + price). Loose GST + Category
   on/off, off-na auto varakoodadhu. Loose English thavira ella
   language-um puriyanum, gram / quantity / rate accept, accurate fast. */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  if (window.__vbkStep83) return;
  window.__vbkStep83 = true;

  function el(id) { return document.getElementById(id); }
  function norm(t) { return String(t || '').trim().toLowerCase().replace(/\s+/g, ' '); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }

  var catAuto = store('vbkLooseCatAuto') !== '0';
  var gstAuto = store('vbkLooseGstAuto') !== '0';
  var gstManualVal = '';

  /* ================= multilingual loose parser ================= */
  var ALIAS = {
    sugar: ['sakkarai', 'sarkarai', 'chakkarai', 'சக்கரை', 'चीनी', 'शक्कर', 'പഞ്ചസാര', 'ಸಕ್ಕರೆ', 'చక్కెర'],
    rice: ['arisi', 'அரிசி', 'चावल', 'അരി', 'ಅಕ್ಕಿ', 'బియ్యం'],
    dal: ['paruppu', 'parupu', 'பருப்பு', 'दाल', 'പരിപ്പ്', 'ಬೇಳೆ', 'పప్పు'],
    onion: ['vengayam', 'venkayam', 'வெங்காயம்', 'प्याज', 'ഉള്ളി', 'ಈರುಳ್ಳಿ', 'ఉల్లిపాయ'],
    tomato: ['thakkali', 'தக்காளி', 'टमाटर', 'തക്കാളി', 'ಟೊಮೆಟೊ', 'టమాటా'],
    potato: ['urulai', 'உருளைக்கிழங்கு', 'உருளை', 'आलू', 'ഉരുളക്കിഴങ്ങ്', 'ಆಲೂಗಡ್ಡೆ', 'బంగాళాదుంప'],
    garlic: ['poondu', 'பூண்டு', 'लहसुन', 'വെളുത്തുള്ളി', 'ಬೆಳ್ಳುಳ್ಳಿ', 'వెల్లుల్లి'],
    ginger: ['inji', 'இஞ்சி', 'अदरक', 'ഇഞ്ചി', 'ಶುಂಠಿ', 'అల్లం'],
    milk: ['paal', 'பால்', 'दूध', 'പാൽ', 'ಹಾಲು', 'పాలు'],
    oil: ['ennai', 'எண்ணெய்', 'तेल', 'എണ്ണ', 'ಎಣ್ಣೆ', 'నూనె'],
    salt: ['uppu', 'உப்பு', 'नमक', 'ഉപ്പ്', 'ಉಪ್ಪು', 'ఉప్పు'],
    chilli: ['milagai', 'மிளகாய்', 'मिर्च', 'മുളക്', 'ಮೆಣಸಿನಕಾಯಿ', 'మిరపకాయ'],
    turmeric: ['manjal', 'மஞ்சள்', 'हल्दी', 'മഞ്ഞൾ', 'ಅರಿಶಿನ', 'పసుపు'],
    atta: ['gothumai', 'கோதுமை', 'आटा', 'ഗോതമ്പ്', 'ಗೋಧಿ', 'గోధుమ'],
    maida: ['மைதா', 'मैदा', 'മൈദ', 'ಮೈದಾ', 'మైదా'],
    rava: ['ரவை', 'रवा', 'റവ', 'ರವೆ', 'రవ్వ'],
    jaggery: ['vellam', 'வெல்லம்', 'गुड़', 'ശർക്കര', 'ಬೆಲ್ಲ', 'బెల్లం'],
    tamarind: ['puli', 'புளி', 'इमली', 'പുളി', 'ಹುಣಸೆ', 'చింతపండు'],
    coconut: ['thengai', 'தேங்காய்', 'नारियल', 'തേങ്ങ', 'ತೆಂಗಿನಕಾಯಿ', 'కొబ్బరి'],
    ghee: ['nei', 'நெய்', 'घी', 'നെയ്യ്', 'ತುಪ್ಪ', 'నెయ్యి'],
    curd: ['thayir', 'தயிர்', 'दही', 'തൈര്', 'ಮೊಸರು', 'పెరుగు'],
    tea: ['thool', 'தேயிலை', 'चाय', 'ചായ', 'ಚಹಾ', 'టీ'],
    coffee: ['kaapi', 'காபி', 'कॉफी', 'കാപ്പി', 'ಕಾಫಿ', 'కాఫీ'],
    mustard: ['kadugu', 'கடுகு', 'सरसों', 'കടുക്', 'ಸಾಸಿವೆ', 'ఆవాలు'],
    cumin: ['seeragam', 'சீரகம்', 'जीरा', 'ജീരകം', 'ಜೀರಿಗೆ', 'జీలకర్ర'],
    pepper: ['milagu', 'மிளகு', 'काली मिर्च', 'കുരുമുളക്', 'ಕಾಳುಮೆಣಸು', 'మిరియాలు'],
    coriander: ['kothamalli', 'கொத்தமல்லி', 'धनिया', 'മല്ലി', 'ಕೊತ್ತಂಬರಿ', 'కొత్తిమీర'],
    groundnut: ['kadalai', 'கடலை', 'मूंगफली', 'കപ്പലണ്ടി', 'ಕಡಲೆಕಾಯಿ', 'వేరుశెనగ'],
    egg: ['muttai', 'முட்டை', 'अंडा', 'മുട്ട', 'ಮೊಟ್ಟೆ', 'గుడ్డు'],
    banana: ['vazhai', 'வாழைப்பழம்', 'வாழை', 'केला', 'വാഴപ്പഴം', 'ಬಾಳೆಹಣ್ಣು', 'అరటిపండు'],
    lemon: ['elumichai', 'எலுமிச்சை', 'नींबू', 'നാരങ്ങ', 'ನಿಂಬೆ', 'నిమ్మకాయ'],
    carrot: ['கேரட்', 'गाजर', 'കാരറ്റ്', 'ಕ್ಯಾರೆಟ್', 'క్యారెట్'],
    flour: ['maavu', 'மாவு', 'आटा', 'മാവ്', 'ಹಿಟ್ಟು', 'పిండి']
  };
  var ALIAS_PAIRS = [];
  Object.keys(ALIAS).forEach(function (canon) {
    ALIAS[canon].forEach(function (v) { ALIAS_PAIRS.push([v, canon]); });
  });
  ALIAS_PAIRS.sort(function (a, b) { return b[0].length - a[0].length; });

  var HUNDREDS = [
    [/இருநூறு/g, ' 200 '], [/முந்நூறு|முன்னூறு/g, ' 300 '], [/நானூறு/g, ' 400 '],
    [/ஐநூறு|ஐந்நூறு/g, ' 500 '], [/நூறு/g, ' 100 '],
    [/दो\s*सौ/g, ' 200 '], [/तीन\s*सौ/g, ' 300 '], [/चार\s*सौ/g, ' 400 '],
    [/पांच\s*सौ|पाँच\s*सौ/g, ' 500 '], [/सौ/g, ' 100 '],
    [/ഇരുനൂറ്/g, ' 200 '], [/മുന്നൂറ്/g, ' 300 '], [/നാനൂറ്/g, ' 400 '], [/അഞ്ഞൂറ്/g, ' 500 '], [/നൂറ്/g, ' 100 '],
    [/ಇನ್ನೂರು/g, ' 200 '], [/ಮುನ್ನೂರು/g, ' 300 '], [/ನಾನೂರು/g, ' 400 '], [/ಐನೂರು/g, ' 500 '], [/ನೂರು/g, ' 100 '],
    [/రెండు\s*వందలు/g, ' 200 '], [/మూడు\s*వందలు/g, ' 300 '], [/నాలుగు\s*వందలు/g, ' 400 '],
    [/ఐదు\s*వందలు/g, ' 500 '], [/వంద/g, ' 100 '],
    [/\b(irunooru|erandunooru|rendu\s*nooru)\b/gi, ' 200 '], [/\b(munooru|munnooru|moonu\s*nooru)\b/gi, ' 300 '],
    [/\b(naanooru|nanooru)\b/gi, ' 400 '], [/\b(ainooru|aimnooru)\b/gi, ' 500 '], [/\bnooru\b/gi, ' 100 ']
  ];
  var FRACTIONS = [
    [/\b(mukkal|mukkaal)\b|முக்கால்/gi, ' 750 g '],
    [/\b(onnara|onnarai)\b|ஒன்றரை/gi, ' 1.5 kg '],
    [/\b(rendara|rendarai)\b|இரண்டரை/gi, ' 2.5 kg '],
    [/\b(arai|half|aadha|ardha)\b|அரை|आधा|അര|ಅರ್ಧ|సగం/gi, ' 0.5 kg '],
    [/\b(kaal|quarter)\b|கால்/gi, ' 250 g ']
  ];
  var UNIT_ALT = {
    g: 'grams|gram|graam|gms|gm|g|கிராம்|ग्राम|ഗ്രാം|ಗ್ರಾಂ|గ్రాములు|గ్రాము',
    kg: 'kilograms|kilogram|kilos|kilo|kg|கிலோ|किलो|കിലോ|ಕಿಲೋ|కిలో',
    ml: 'millilitres|millilitre|milliliters|milliliter|ml|மில்லி|मिली|മില്ലി|ಮಿಲ್ಲಿ|మిల్లీ',
    l: 'litres|litre|liters|liter|ltr|l|லிட்டர்|लीटर|ലിറ്റർ|ಲೀಟರ್|లీటరు',
    pcs: 'pieces|piece|pcs|pc|nos|எண்ணம்|पीस|എണ്ണം|ಪೀಸ್|ముక్కలు',
    pkt: 'packets|packet|pack|pkt|பாக்கெட்|पैकेट|പാക്കറ്റ്|ಪ್ಯಾಕೆಟ್|ప్యాకెట్',
    box: 'boxes|box|பெட்டி|डिब्बा|പെട്ടി|ಪೆಟ್ಟಿಗೆ|పెట్టె',
    dozen: 'dozen|டஜன்|दर्जन|ഡസൻ|ಡಜನ್|డజను'
  };
  var RATE_WORDS = 'rate|vilai|price|விலை|दाम|कीमत|വില|ಬೆಲೆ|ధర';
  var RS_WORDS = 'rupees|rupee|ruba|rs|ரூபாய்|रुपये|रुपया|രൂപ|ರೂಪಾಯಿ|రూపాయలు';
  var FILLER = /\b(add|pannu|pannunga|podu|podunga|kudu|kudunga|venum|vendum|please|pls|give|want|need|put|seru|vai|vainga|per|ku|for|at|the|சேர்|போடு|கொடு|வேணும்|डालो|दो|चाहिए|ഇടുക|തരൂ|ಹಾಕಿ|ಕೊಡಿ|వేయి|ఇవ్వు)\b/gi;

  function normalize83(raw) {
    var s = ' ' + String(raw || '') + ' ';
    HUNDREDS.forEach(function (p) { s = s.replace(p[0], p[1]); });
    if (typeof window.vbkConvertAllLangNumbers === 'function') {
      try { s = ' ' + window.vbkConvertAllLangNumbers(s) + ' '; } catch (e) {}
    }
    if (typeof window.normalizeSpokenNumbers === 'function') {
      try { s = ' ' + window.normalizeSpokenNumbers(s) + ' '; } catch (e) {}
    }
    s = s.toLowerCase();
    FRACTIONS.forEach(function (p) { s = s.replace(p[0], p[1]); });
    s = s.replace(/\bkg\s+kg\b/g, 'kg').replace(/\bg\s+g\b/g, 'g');
    ALIAS_PAIRS.forEach(function (p) {
      if (s.indexOf(p[0]) >= 0) s = s.split(p[0]).join(' ' + p[1] + ' ');
    });
    return s.replace(/\s+/g, ' ').trim();
  }

  function parseLoose83(raw, section) {
    var s = normalize83(raw);
    if (!s) return null;
    var rate = 0, amount = 0, qty = 0, unit = '';
    var m;
    /* rate: "rate 40" / "vilai 40" / "40 rate" / "per kg 40" */
    m = s.match(new RegExp('(?:' + RATE_WORDS + '|per\\s*kg|1\\s*kg\\s*rate)\\s*(?:is|=|:)?\\s*(?:₹)?\\s*(\\d+(?:\\.\\d+)?)'));
    if (!m) m = s.match(new RegExp('(\\d+(?:\\.\\d+)?)\\s*(?:' + RATE_WORDS + ')\\b'));
    if (m) { rate = Number(m[1]) || 0; s = s.replace(m[0], ' '); }
    /* amount: "₹50" / "50 rupees" / "50 ruba" */
    m = s.match(new RegExp('₹\\s*(\\d+(?:\\.\\d+)?)')) ||
        s.match(new RegExp('(\\d+(?:\\.\\d+)?)\\s*(?:' + RS_WORDS + ')\\b')) ||
        s.match(new RegExp('(?:' + RS_WORDS + ')\\s*(\\d+(?:\\.\\d+)?)'));
    if (m) { amount = Number(m[1]) || 0; s = s.replace(m[0], ' '); }
    /* qty + unit */
    var unitKeys = ['kg', 'g', 'ml', 'l', 'pkt', 'box', 'dozen', 'pcs'];
    for (var i = 0; i < unitKeys.length && !qty; i++) {
      var re = new RegExp('(\\d+(?:\\.\\d+)?)\\s*(?:' + UNIT_ALT[unitKeys[i]] + ')(?![a-z])');
      m = s.match(re);
      if (m) { qty = Number(m[1]) || 0; unit = unitKeys[i]; s = s.replace(m[0], ' '); }
    }
    /* bare numbers */
    var bare = (s.match(/\d+(?:\.\d+)?/g) || []).map(Number).filter(function (n) { return n > 0; });
    s = s.replace(/\d+(?:\.\d+)?/g, ' ');
    var gramSet = [50, 75, 100, 125, 150, 200, 250, 300, 350, 400, 450, 500, 600, 650, 700, 750, 800, 850, 900];
    if (!qty && bare.length >= 2 && !rate && !amount) {
      /* "sakkarai 250 40" = 250g rate 40 */
      qty = bare[0]; unit = gramSet.indexOf(Math.round(bare[0])) >= 0 ? 'g' : 'pcs';
      rate = bare[1]; bare = bare.slice(2);
    } else if (!qty && bare.length >= 1) {
      var b0 = bare[0];
      if (section === 'top' && !rate && !amount) { rate = b0; }
      else if (gramSet.indexOf(Math.round(b0)) >= 0 || b0 >= 50) { qty = b0; unit = 'g'; }
      else { qty = b0; unit = 'pcs'; }
      bare = bare.slice(1);
      if (!rate && !amount && bare.length >= 1) { rate = bare[0]; bare = bare.slice(1); }
    } else if (qty && !rate && !amount && bare.length >= 1) {
      rate = bare[0]; bare = bare.slice(1);
    }
    /* name */
    var name = s.replace(FILLER, ' ')
      .replace(new RegExp('\\b(?:' + RATE_WORDS + '|' + RS_WORDS + ')\\b', 'gi'), ' ')
      .replace(/[₹.,!?\/#]/g, ' ')
      .replace(/\s+/g, ' ').trim();
    /* drop leftover unit words */
    name = name.split(' ').filter(function (w) {
      return w && !new RegExp('^(?:' + Object.keys(UNIT_ALT).map(function (k) { return UNIT_ALT[k]; }).join('|') + ')$').test(w);
    }).join(' ');
    if (!name && !qty && !rate && !amount) return null;
    return { name: name, qty: qty, unit: unit, rate: rate, amount: amount };
  }

  function factorOf(qty, unit) { return (unit === 'g' || unit === 'ml') ? qty / 1000 : qty; }

  function applyLoose83(section, raw) {
    var p = parseLoose83(raw, section);
    if (!p) return false;
    var nameEl = el('looseCustomName'), rateEl = el('looseRatePerKg'),
        qtyEl = el('looseGrams'), rsEl = el('looseRupees'),
        unitEl = el('looseUnitTypeSel'), selEl = el('looseProductSelect');
    if (!nameEl || !qtyEl || !rsEl) return false;
    var curName = String(nameEl.value || '').trim();
    if (!p.name && !curName) return false;
    if (!p.qty && !p.rate && !p.amount && !p.name) return false;

    var prod = null;
    var spokenName = p.name || curName;
    var products = (window.currentUser && Array.isArray(currentUser.products)) ? currentUser.products : [];
    prod = products.find(function (x) { return norm(x.name) === norm(spokenName); }) || null;
    if (!prod && typeof window.matchStoreStockItem === 'function') {
      try { prod = window.matchStoreStockItem(spokenName); } catch (e) {}
    }
    var finalName = prod ? prod.name
      : spokenName.split(' ').map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ');
    nameEl.value = finalName;
    if (selEl) selEl.value = prod ? String(prod.id) : '';
    if (catAuto && typeof window.autoDetectLooseCategory === 'function') {
      try { window.autoDetectLooseCategory(finalName); } catch (e) {}
    }
    var stockRate = prod ? (Number(prod.ratePerKg) > 0 ? Number(prod.ratePerKg) : Number(prod.sell) || 0) : 0;
    var rate = p.rate || stockRate || Number(rateEl && rateEl.value || 0);
    if (rate > 0 && rateEl) {
      rateEl.value = rate;
      if (p.rate) rateEl.dataset.userLocked = '1';
    }
    if (p.unit && unitEl) unitEl.value = p.unit;
    var unit = p.unit || (unitEl ? unitEl.value : 'g');
    if (p.qty > 0) qtyEl.value = p.qty;
    if (p.amount > 0) {
      rsEl.value = Math.round(p.amount);
      rsEl.dataset.manualOverride = '1';
      if (!(p.qty > 0) && rate > 0) {
        var f = p.amount / rate;
        qtyEl.value = (unit === 'g' || unit === 'ml') ? Math.round(f * 1000) : Number(f.toFixed(3));
      }
    } else if (p.qty > 0 && rate > 0) {
      rsEl.value = Math.round(factorOf(p.qty, unit) * rate);
      rsEl.dataset.manualOverride = '';
    }
    var hint = el('looseAutoHint');
    var rp = Number(rsEl.value || 0), wt = Number(qtyEl.value || 0);
    var autoAdd = el('looseVoiceAutoAddChk') && el('looseVoiceAutoAddChk').checked;
    if (autoAdd && finalName && rp > 0 && (wt > 0 || rsEl.dataset.manualOverride === '1') &&
        typeof window.addLooseToCart === 'function') {
      window.addLooseToCart();
      if (hint && window._looseMicTarget) {
        hint.textContent = '✅ Added "' + finalName + '" (₹' + rp + ') to Bill Cart! 🔴 Still listening — say next item...';
      }
    } else if (hint) {
      hint.textContent = '✓ ' + finalName +
        (wt > 0 ? ' ' + wt + unit : '') +
        (rate > 0 ? ' @ ₹' + rate + (unit === 'ml' || unit === 'l' ? '/L' : unit === 'g' || unit === 'kg' ? '/kg' : '') : '') +
        (rp > 0 ? ' = ₹' + rp : ' — say weight or ₹ amount');
    }
    return true;
  }

  /* ================= live words: show while speaking, hide after ================= */
  function hideLooseWords() {
    var cap = el('looseLiveSpokenCaption');
    if (cap) {
      var span = cap.querySelector('span:last-child');
      if (span) span.textContent = '';
      cap.style.display = 'none';
    }
    ['looseTopVoiceCmd', 'looseBottomVoiceCmd'].forEach(function (id) {
      var i = el(id); if (i) i.value = '';
    });
  }
  function showLooseWords() {
    var cap = el('looseLiveSpokenCaption');
    if (cap) cap.style.display = '';
  }
  function hideStockWords() {
    var cap = el('stockLiveSpokenCaption');
    if (cap) { cap.textContent = ''; cap.style.display = 'none'; }
  }

  /* ================= GST / Category on-off ================= */
  function syncToggleBtns() {
    var c = el('vbkLooseCatAutoBtn'), g = el('vbkLooseGstAutoBtn');
    if (c) {
      c.textContent = 'Category Auto: ' + (catAuto ? 'ON' : 'OFF');
      c.style.background = catAuto ? 'rgba(16,185,129,.25)' : 'rgba(244,63,94,.25)';
    }
    if (g) {
      g.textContent = 'GST Auto: ' + (gstAuto ? 'ON' : 'OFF');
      g.style.background = gstAuto ? 'rgba(16,185,129,.25)' : 'rgba(244,63,94,.25)';
    }
  }
  function enforceGstOff() {
    if (gstAuto) return;
    var inp = el('looseGstPct');
    if (inp) {
      inp.__s58Manual = 1;
      if (String(inp.value) !== String(gstManualVal)) inp.value = gstManualVal;
      inp.placeholder = 'GST % (manual)';
    }
    var note = document.querySelector('.v87-gst-note[data-for="looseCategorySel"]');
    if (note) note.textContent = '';
  }
  function buildToggles() {
    var cap = el('looseLiveSpokenCaption');
    if (!cap || el('vbkLooseAutoRow')) return;
    var row = document.createElement('div');
    row.id = 'vbkLooseAutoRow';
    row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:8px';
    [['vbkLooseCatAutoBtn', function () {
        catAuto = !catAuto; store('vbkLooseCatAuto', catAuto ? '1' : '0'); syncToggleBtns();
      }],
     ['vbkLooseGstAutoBtn', function () {
        gstAuto = !gstAuto; store('vbkLooseGstAuto', gstAuto ? '1' : '0');
        var inp = el('looseGstPct');
        if (!gstAuto) { gstManualVal = ''; if (inp) inp.value = ''; enforceGstOff(); }
        else if (inp) {
          delete inp.__s58Manual;
          var sel = el('looseCategorySel');
          if (sel) sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        syncToggleBtns();
      }]].forEach(function (cfg) {
      var b = document.createElement('button');
      b.type = 'button'; b.id = cfg[0];
      b.style.cssText = 'min-height:40px;padding:8px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.25);' +
        'color:#fff;font-size:12px;font-weight:900;cursor:pointer;touch-action:manipulation';
      b.addEventListener('click', cfg[1]);
      row.appendChild(b);
    });
    var goRow = el('vbkLooseGoRow');
    if (goRow && goRow.parentNode) goRow.parentNode.insertBefore(row, goRow.nextSibling);
    else cap.parentNode.insertBefore(row, cap.nextSibling);
    syncToggleBtns();
    enforceGstOff();
  }

  /* ================= stock duplicate: ask "Add pannava?" ================= */
  var pendingDup = null;      /* {text, prod} */
  var suppressAddedBanner = false;

  function stockNamePart(raw) {
    var s = normalize83(raw);
    s = s.replace(new RegExp('(?:' + RATE_WORDS + '|buy|sell|mrp|cost|purchase|stock|qty|quantity)\\s*(?:is|=|:)?\\s*(?:₹)?\\s*\\d+(?:\\.\\d+)?', 'gi'), ' ');
    s = s.replace(/₹\s*\d+(?:\.\d+)?/g, ' ')
         .replace(new RegExp('\\d+(?:\\.\\d+)?\\s*(?:' + RS_WORDS + ')\\b', 'gi'), ' ')
         .replace(/\d+(?:\.\d+)?/g, ' ')
         .replace(FILLER, ' ')
         .replace(/[₹.,!?\/#]/g, ' ')
         .replace(/\s+/g, ' ').trim();
    s = s.split(' ').filter(function (w) {
      return w && !new RegExp('^(?:' + Object.keys(UNIT_ALT).map(function (k) { return UNIT_ALT[k]; }).join('|') +
        '|buy|sell|mrp|cost|purchase|rate|price|stock|qty|quantity|serial|category|expiry|exp)$').test(w);
    }).join(' ');
    return s;
  }
  function findExistingStock(raw) {
    var name = stockNamePart(raw);
    if (!name || name.length < 2) return null;
    var products = (window.currentUser && Array.isArray(currentUser.products)) ? currentUser.products : [];
    var ex = products.find(function (x) { return norm(x.name) === norm(name); });
    if (ex) return ex;
    if (typeof window.matchStoreStockItem === 'function') {
      try {
        var m = window.matchStoreStockItem(name);
        if (m && (norm(m.name).indexOf(norm(name)) >= 0 || norm(name).indexOf(norm(m.name)) >= 0)) return m;
      } catch (e) {}
    }
    return null;
  }
  function showDupAsk(prod, raw) {
    pendingDup = { text: raw, prod: prod };
    var cap = el('stockLiveSpokenCaption');
    var bar = el('vbkStockDupAsk');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'vbkStockDupAsk';
      bar.style.cssText = 'margin-top:8px;padding:12px;border-radius:16px;background:rgba(120,53,15,.55);' +
        'border:1.5px solid rgba(251,191,36,.7);color:#fff';
      if (cap && cap.parentNode) cap.parentNode.insertBefore(bar, cap.nextSibling);
      else document.body.appendChild(bar);
    }
    bar.innerHTML =
      '<div style="font-size:14px;font-weight:900">🤔 ' + esc(prod.name) + ' already in stock (' +
        esc(prod.stock) + esc(prod.unit || '') + '). Add pannava?</div>' +
      '<div style="font-size:11.5px;color:#fde68a;margin-top:2px">Add press panna stock merge aagidum. Name / qty / price mathanum-na Cancel panni edit pannunga.</div>' +
      '<div style="display:flex;gap:8px;margin-top:10px">' +
      '<button type="button" id="vbkStockDupAdd" style="flex:1;min-height:48px;border-radius:14px;border:0;cursor:pointer;' +
        'background:linear-gradient(135deg,#059669,#10b981);color:#fff;font-size:15px;font-weight:900">✓ Add to Stock</button>' +
      '<button type="button" id="vbkStockDupCancel" style="flex:1;min-height:48px;border-radius:14px;cursor:pointer;' +
        'background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.3);color:#fff;font-size:15px;font-weight:900">✕ Cancel</button></div>';
    bar.style.display = '';
    el('vbkStockDupAdd').addEventListener('click', function () {
      var p = pendingDup; pendingDup = null;
      bar.style.display = 'none';
      if (!p) return;
      suppressAddedBanner = true;
      try { origParseStock(p.text); } finally { suppressAddedBanner = false; }
      hideStockWords();
      var st = el('stockAiStatusText');
      var now = (window.currentUser && currentUser.products || []).find(function (x) { return String(x.id) === String(p.prod.id); });
      if (st) st.textContent = '✓ Stock updated: ' + p.prod.name + ' now ' + (now ? now.stock : '') + (now ? (now.unit || '') : '') + ' — say next product...';
    });
    el('vbkStockDupCancel').addEventListener('click', function () {
      pendingDup = null;
      bar.style.display = 'none';
      hideStockWords();
      var st = el('stockAiStatusText');
      if (st) st.textContent = 'Cancelled — stock not changed. Say next product...';
    });
  }

  /* ================= wraps ================= */
  var origParseStock = null;
  var wrappedDone = {};
  function wrapAll() {
    /* category auto off -> autoDetect no-op */
    if (!wrappedDone.cat && typeof window.autoDetectLooseCategory === 'function') { wrappedDone.cat = 1;
      var origCat = window.autoDetectLooseCategory;
      var wCat = function () { if (!catAuto) return; return origCat.apply(this, arguments); };
      wCat.__vbk83 = true;
      window.autoDetectLooseCategory = wCat;
    }
    /* loose completed: our parser first, words hide after */
    if (!wrappedDone.handle && typeof window.handleLooseVoiceCompleted === 'function') { wrappedDone.handle = 1;
      var origHandle = window.handleLooseVoiceCompleted;
      var wHandle = function (section, txt, lang) {
        var t = String(txt || '').trim();
        var stop = /\b(stop mic|stop listening|podhum|niruthu|exit mic)\b/i.test(t);
        var done = false;
        if (t && !stop) { try { done = applyLoose83(section, t); } catch (e) {} }
        if (!done) origHandle.apply(this, arguments);
        hideLooseWords();
      };
      wHandle.__vbk83 = true;
      window.handleLooseVoiceCompleted = wHandle;
    }
    /* typed loose commands same parser */
    ['applyLooseTopTextCommand', 'applyLooseBottomTextCommand'].forEach(function (fn, idx) {
      if (!wrappedDone[fn] && typeof window[fn] === 'function') { wrappedDone[fn] = 1;
        var orig = window[fn];
        var wrapped = function (rawText) {
          var inp = el(idx === 0 ? 'looseTopVoiceCmd' : 'looseBottomVoiceCmd');
          var txt = String(rawText != null ? rawText : (inp ? inp.value : '')).trim();
          var done = false;
          if (txt) { try { done = applyLoose83(idx === 0 ? 'top' : 'bottom', txt); } catch (e) {} }
          if (!done) return orig.apply(this, arguments);
        };
        wrapped.__vbk83 = true;
        window[fn] = wrapped;
      }
    });
    /* loose caption show while speaking */
    if (!wrappedDone.caption && typeof window.setLooseLiveCaptionText === 'function') { wrappedDone.caption = 1;
      var origCap = window.setLooseLiveCaptionText;
      var wCap = function (msg) {
        if (String(msg || '').trim()) showLooseWords();
        return origCap.apply(this, arguments);
      };
      wCap.__vbk83 = true;
      window.setLooseLiveCaptionText = wCap;
    }
    /* loose mic start: auto-na Tamil recognition (iPhone English-la Tamil puriyadhu) */
    if (!wrappedDone.toggle && typeof window.toggleLooseVoiceMode === 'function') { wrappedDone.toggle = 1;
      var origToggle = window.toggleLooseVoiceMode;
      var wToggle = function (section) {
        var chosen = window.looseMicLang ||
          (window.currentUser && currentUser.looseMicLang) || 'auto';
        if ((!chosen || chosen === 'auto') && !window._looseMicTarget &&
            typeof window.setLooseMicLang === 'function') {
          try { window.setLooseMicLang('ta-IN'); } catch (e) {}
        }
        showLooseWords();
        return origToggle.apply(this, arguments);
      };
      wToggle.__vbk83 = true;
      window.toggleLooseVoiceMode = wToggle;
    }
    /* stock parse: duplicate ask, words hide after */
    if (!wrappedDone.parseStock && typeof window.parseStockAiUtterance === 'function') { wrappedDone.parseStock = 1;
      origParseStock = window.parseStockAiUtterance;
      var wParse = function (rawText) {
        var t = String(rawText || '').trim();
        if (t && !/\b(stop|podhum|bye|close|exit|niruthu)\b/i.test(t)) {
          var ex = null;
          try { ex = findExistingStock(t); } catch (e) {}
          if (ex) { showDupAsk(ex, t); hideStockWords(); return; }
        }
        var r = origParseStock.apply(this, arguments);
        hideStockWords();
        return r;
      };
      wParse.__vbk83 = true;
      window.parseStockAiUtterance = wParse;
    }
    /* duplicate merge-la "Product Added" banner kaata koodadhu */
    if (!wrappedDone.banner && typeof window.showStockAddedConfirmBanner === 'function') { wrappedDone.banner = 1;
      var origBanner = window.showStockAddedConfirmBanner;
      var wBanner = function () {
        if (suppressAddedBanner) return;
        return origBanner.apply(this, arguments);
      };
      wBanner.__vbk83 = true;
      window.showStockAddedConfirmBanner = wBanner;
    }
    /* GST manual typing track */
    var gstInp = el('looseGstPct');
    if (gstInp && !gstInp.__vbk83Wired) {
      gstInp.__vbk83Wired = 1;
      gstInp.addEventListener('input', function () { gstManualVal = gstInp.value; });
    }
  }

  function build() {
    wrapAll();
    buildToggles();
    enforceGstOff();
  }
  build();
  /* words box initial placeholder hide — pesa pesa mattum theriyum */
  hideLooseWords();
  hideStockWords();
  var tries = 0;
  var iv = setInterval(function () {
    build();
    if (++tries > 40) clearInterval(iv);
  }, 500);
  setInterval(function () { wrapAll(); buildToggles(); enforceGstOff(); }, 1500);

  window.__vbkStep83Test = {
    parseLoose83: parseLoose83, applyLoose83: applyLoose83,
    findExistingStock: findExistingStock, stockNamePart: stockNamePart,
    hideLooseWords: hideLooseWords, hideStockWords: hideStockWords,
    getCatAuto: function () { return catAuto; },
    getGstAuto: function () { return gstAuto; }
  };
})();
