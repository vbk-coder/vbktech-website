/* step45 train rules: app decides train, customer cannot select.
   Wholesale = admin only (already enforced in publishOfficialWholesale).
   Dealer bulk only -> VBK DEALER EXPRESS.
   Small qty -> category: Superfast / Express / New Arrival. */
(function () {
  'use strict';
  var TRAINS = ['V SUPERFAST EXPRESS', 'VBK EXPRESS', 'VBK WHOLESALE EXPRESS', 'VBK DEALER EXPRESS', 'VBK NEW ARRIVAL EXPRESS'];
  /* A-Z product -> train category keywords (0 superfast perishable,
     1 express fast-sales daily, 4 new arrival / other) */
  var SUPERFAST = 'milk paal curd thayir yogurt paneer butter cheese cream bread bun cake pastry egg muttai vegetable veg fruit banana vazhai apple orange mango grapes lemon tomato onion potato carrot beans cabbage cauliflower brinjal ladies finger okra chilli ginger garlic coriander curry leaves greens spinach keerai coconut juice fresh fish chicken meat mutton prawn ice cream kulfi sweet laddu jaggery flower';
  var EXPRESS = 'rice arisi sugar sakkarai oil ennai dal paruppu atta maida rava sooji salt uppu tea coffee soap shampoo toothpaste detergent washing powder biscuit noodles pasta masala turmeric chilli powder pepper cumin mustard fenugreek tamarind puli ghee vanaspati milk powder horlicks boost bournvita health drink snack chips mixture namkeen chocolate candy toffee pickle papad appalam vermicelli semiya poha aval sago sabudana groundnut peanut cashew almond raisin dates honey jam sauce ketchup vinegar baking soda flour besan kadalai maavu';
  function words(s) { return ' ' + String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' '; }
  function hasAny(hay, list) {
    var w = words(hay), parts = list.split(' ');
    for (var i = 0; i < parts.length; i++) { if (parts[i] && w.indexOf(' ' + parts[i] + ' ') >= 0) return true; }
    /* multi-word / partial names: substring on squashed text */
    var sq = w.replace(/ /g, '');
    var phrases = list.split(' ');
    for (var j = 0; j < phrases.length; j++) { if (phrases[j].length > 4 && sq.indexOf(phrases[j]) >= 0) return true; }
    return false;
  }
  function categoryTrain(p) {
    var text = [p && p.name, p && p.category, p && p.notes].join(' ');
    var cat = String((p && p.category) || '').toLowerCase();
    if (/dairy|fruit|vegetable|veg|fresh|bakery|egg|meat|fish/.test(cat)) return 0;
    if (/new|arrival|offer|seasonal|launch/.test(cat + ' ' + String((p && p.name) || '').toLowerCase())) return 4;
    if (hasAny(text, SUPERFAST)) return 0;
    if (hasAny(text, EXPRESS)) return 1;
    if (/grocery|staple|snack|beverage|personal|home|household|pharmacy|stationery/.test(cat)) return 1;
    return 4; /* unknown / new product -> New Arrival */
  }
  /* Bulk check: 100kg / 100L / 100pc / 10 bag / 20 carton mela */
  function isBulk(p) {
    var text = [p && p.unit, p && p.name, p && p.notes, p && p.specs].join(' ').toLowerCase();
    var m, re = /(\d+(?:\.\d+)?)\s*(kg|kgs|kilogram|litre|liter|ltr|l|ml|pc|pcs|piece|pieces|nos|count|bag|bags|carton|cartons|box|boxes|case|cases|tin|tins|packet|packets|pack|packs|dozen)/g;
    while ((m = re.exec(text)) !== null) {
      var q = parseFloat(m[1]), u = m[2];
      if ((u === 'kg' || u === 'kgs' || u === 'kilogram') && q >= 100) return true;
      if ((u === 'litre' || u === 'liter' || u === 'ltr' || u === 'l') && q >= 100) return true;
      if (u === 'ml' && q >= 100000) return true;
      if ((u === 'pc' || u === 'pcs' || u === 'piece' || u === 'pieces' || u === 'nos' || u === 'count') && q >= 100) return true;
      if ((u === 'bag' || u === 'bags') && q >= 10) return true;
      if ((u === 'carton' || u === 'cartons' || u === 'box' || u === 'boxes' || u === 'case' || u === 'cases') && q >= 20) return true;
      if ((u === 'tin' || u === 'tins' || u === 'packet' || u === 'packets' || u === 'pack' || u === 'packs') && q >= 100) return true;
      if (u === 'dozen' && q * 12 >= 100) return true;
    }
    var moq = Number((p && (p.moq || p.minQty)) || 0);
    if (moq >= 100) return true;
    return false;
  }
  function trainIndexForPost(p, src) {
    if (!p) return 4;
    if (p._isPromo) return typeof p._train === 'number' ? p._train : 1;
    if (src === 'VBK Wholesale') return 2; /* admin only train */
    if (isBulk(p)) return 3; /* dealer bulk only */
    return categoryTrain(p); /* small qty: 0 / 1 / 4 */
  }
  window.vbkTrainNames = TRAINS;
  window.vbkTrainIndexForPost = trainIndexForPost;
  window.vbkTrainIsBulk = isBulk;
  window.vbkTrainNameForPost = function (p, src) { return TRAINS[trainIndexForPost(p, src)]; };

  /* Post card-la "Running in <train>" badge + no customer train select */
  function decorate() {
    try {
      document.querySelectorAll('select').forEach(function (s) {
        var t = (s.id + ' ' + s.name + ' ' + (s.getAttribute('aria-label') || '')).toLowerCase();
        if (t.indexOf('train') >= 0) { var w = s.closest('label,div'); (w || s).style.display = 'none'; }
      });
      if (!window.b2bStore) return;
      var all = []
        .concat((b2bStore.vbkWholesalePosts || []).map(function (p) { return { p: p, src: 'VBK Wholesale' }; }))
        .concat((b2bStore.dealerWholesalePosts || []).map(function (p) { return { p: p, src: 'Dealers Wholesale' }; }));
      all.forEach(function (it) { it.p.trainName = TRAINS[trainIndexForPost(it.p, it.src)]; });
      document.querySelectorAll('#vbkWholesaleGrid > div, #dealersWholesaleGrid > div').forEach(function (card) {
        if (card.querySelector('.vbk-train-badge')) return;
        var h = card.querySelector('h3'); if (!h) return;
        var name = h.textContent.trim();
        var found = all.filter(function (it) { return String(it.p.name || '').trim() === name; })[0];
        if (!found) return;
        var badge = document.createElement('div');
        badge.className = 'vbk-train-badge';
        badge.textContent = '🚂 Running in ' + found.p.trainName;
        badge.style.cssText = 'font-size:11px;font-weight:900;color:#92400e;background:#fef3c7;border:1px solid #f59e0b;border-radius:999px;padding:3px 10px;display:inline-block;margin-top:6px';
        h.parentNode.appendChild(badge);
      });
    } catch (e) {}
  }
  var timer = null;
  function queue() { clearTimeout(timer); timer = setTimeout(decorate, 350); }
  if (document.body) new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
  setInterval(decorate, 2500);
  queue();

  /* Post potta odane entha train nu sollum (app decide, no select) */
  function wrapPublish(fnName, src, nameId, unitId, catId) {
    var orig = window[fnName];
    if (typeof orig !== 'function' || orig._vbkTrainWrapped) return;
    var wrapped = function () {
      var p = {
        name: (document.getElementById(nameId) || {}).value || '',
        unit: (document.getElementById(unitId) || {}).value || '',
        category: (document.getElementById(catId) || {}).value || ''
      };
      var before = src === 'VBK Wholesale'
        ? ((window.b2bStore && b2bStore.vbkWholesalePosts) || []).length
        : ((window.b2bStore && b2bStore.dealerWholesalePosts) || []).length;
      var r = orig.apply(this, arguments);
      Promise.resolve(r).then(function () {
        try {
          var arr = src === 'VBK Wholesale' ? b2bStore.vbkWholesalePosts : b2bStore.dealerWholesalePosts;
          if (arr && arr.length > before) {
            var post = arr[0]; post.trainName = TRAINS[trainIndexForPost(post, src)];
            if (typeof window.renderB2bLiveTrainTicker === 'function') window.renderB2bLiveTrainTicker();
            setTimeout(function () { alert('🚂 Unga post ' + post.trainName + ' train la run aagudhu'); }, 60);
            queue();
          }
        } catch (e) {}
      });
      return r;
    };
    wrapped._vbkTrainWrapped = true;
    window[fnName] = wrapped;
  }
  function wrapAll() {
    wrapPublish('publishDealerWholesale', 'Dealers Wholesale', 'dlrProdName', 'dlrProdUnit', 'dlrProdCat');
    wrapPublish('publishOfficialWholesale', 'VBK Wholesale', 'offProdName', 'offProdUnit', 'offProdCat');
  }
  wrapAll(); setInterval(wrapAll, 2000);
})();
