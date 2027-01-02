/* Step60: train tharaiya pogama fly pannudhu fix + Top Sales/Fast20 press add.
   Train root cause: step58 phone min-height:158px (content 135px) —
   step59 speed pill remove panni padding-bottom mattum 14-ku maathuchu,
   aana periya min-height appadiye irundhudhu. Track top-la ninnu,
   wheels rail-ku ~23px mela parandhudhu phone-la.
   Fix: wrapper flex column + justify-content:flex-end — track eppovum
   keezha ottum, height maarinaalum wheels rail mela dhaan. Ore baseline:
   padding-bottom 14 = platform 14 = rail top (bottom 6 + height 8)
   = engine wheel bottom (SVG viewBox bottom) = box wheel bottom
   (car margin-bottom 7 + wheel bottom:-7). */
(function () {
  'use strict';
  if (window.__step60Track) return;
  window.__step60Track = true;

  var css =
    '#b2bTrainWrapSimple,#b2bTrainWrapAdvance{display:flex!important;flex-direction:column!important;' +
    'justify-content:flex-end!important;box-sizing:border-box!important;' +
    'padding:44px 0 14px!important;min-height:155px!important;max-height:155px!important;height:155px!important}' +
    '#b2bTrainWrapSimple .b2b-train-track,#b2bTrainWrapAdvance .b2b-train-track{' +
    'align-self:flex-start!important;align-items:flex-end!important;margin:0!important;padding:0!important}' +
    '#b2bTrainWrapSimple .vsmart-train-unit,#b2bTrainWrapAdvance .vsmart-train-unit{align-items:flex-end!important}' +
    '#b2bTrainWrapSimple .vsmart-train-loco,#b2bTrainWrapAdvance .vsmart-train-loco{' +
    'align-self:flex-end!important;animation:none!important;transform:none!important;margin:0 2px!important;line-height:0!important}' +
    '#b2bTrainWrapSimple .vsmart-train-loco svg,#b2bTrainWrapAdvance .vsmart-train-loco svg{display:block!important}' +
    '#b2bTrainWrapSimple .vsmart-train-car,#b2bTrainWrapAdvance .vsmart-train-car{' +
    'align-self:flex-end!important;animation:none!important;transform:none!important;' +
    'height:46px!important;min-height:46px!important;margin:0 0 7px!important;overflow:visible!important}' +
    '#b2bTrainWrapSimple .vsmart-train-car::before,#b2bTrainWrapAdvance .vsmart-train-car::before,' +
    '#b2bTrainWrapSimple .vsmart-train-car::after,#b2bTrainWrapAdvance .vsmart-train-car::after{' +
    'box-sizing:border-box!important;width:12px!important;height:12px!important;bottom:-7px!important;animation:none!important}' +
    '#b2bTrainWrapSimple .vsmart-train-rail,#b2bTrainWrapAdvance .vsmart-train-rail{' +
    'bottom:6px!important;height:8px!important}' +
    '#b2bTrainWrapSimple .vbk-station-platform,#b2bTrainWrapAdvance .vbk-station-platform{height:14px!important}' +
    '@media(max-width:640px){' +
    '#b2bTrainWrapSimple,#b2bTrainWrapAdvance{padding:42px 0 14px!important;' +
    'min-height:135px!important;max-height:135px!important;height:135px!important}' +
    '#b2bTrainWrapSimple .vsmart-train-car,#b2bTrainWrapAdvance .vsmart-train-car{' +
    'height:42px!important;min-height:42px!important;margin:0 0 6px!important}' +
    '#b2bTrainWrapSimple .vsmart-train-car::before,#b2bTrainWrapAdvance .vsmart-train-car::before,' +
    '#b2bTrainWrapSimple .vsmart-train-car::after,#b2bTrainWrapAdvance .vsmart-train-car::after{' +
    'width:11px!important;height:11px!important;bottom:-6px!important}}' +
    /* Top Sales / Fast20 press: img drag click-a cancel panna koodadhu */
    '.vb-tile,.v2-board-tile,#fastMovingPhotoPad .vbk-fast-pad-chip{' +
    'touch-action:manipulation!important;-webkit-tap-highlight-color:transparent;pointer-events:auto!important;cursor:pointer}' +
    '.vb-tile img,.v2-board-tile img,#fastMovingPhotoPad .vbk-fast-pad-chip img{' +
    'pointer-events:none!important;-webkit-user-drag:none!important;user-select:none!important}';
  var st = document.createElement('style');
  st.id = 'step60TrackStyle';
  st.textContent = css;
  document.head.appendChild(st);

  /* ---- Top Sales + Fast20 press cart add ----
     Board/pad re-render naduvula phone click miss aagalam (step52
     vb-tile-ku mattum fallback irundhudhu, Fast20 chip-ku illa).
     Pointer tap record panni, click add pannalana fallback add.
     Click already add pannirundha qty maarirukkum — double add illa. */
  function cartQty(id) {
    var u = window.currentUser;
    if (!u || !Array.isArray(u.cart)) return 0;
    var c = u.cart.find(function (x) {
      return String(x.productId || x.id) === String(id) && !x.customSubtotal;
    });
    return c ? Number(c.qty || 0) : 0;
  }
  function parseFastId(tile) {
    var oc = tile.getAttribute && tile.getAttribute('onclick') || '';
    var m = oc.match(/addToCart\(\s*'([^']+)'/) || oc.match(/addToCart\(\s*"([^"]+)"/) ||
            oc.match(/addToCart\(\s*([A-Za-z0-9_-]+)/);
    return m ? m[1] : null;
  }
  function tileId(t) {
    return t.getAttribute('data-add') || t.getAttribute('data-qb-add') ||
           t.getAttribute('data-fast-add') || parseFastId(t);
  }
  var SEL = '.vb-tile[data-add],.v2-board-tile[data-qb-add],' +
            '#fastMovingPhotoPad .vbk-fast-pad-chip,[data-fast-add]';
  var down = null;
  document.addEventListener('pointerdown', function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest(SEL) : null;
    if (!t) { down = null; return; }
    if (t.disabled) t.disabled = false;
    var id = tileId(t);
    if (id == null || id === '') { down = null; return; }
    down = { id: String(id), x: ev.clientX, y: ev.clientY, qty: cartQty(id), tile: t };
  }, true);
  document.addEventListener('pointerup', function (ev) {
    if (!down) return;
    var d = down; down = null;
    if (Math.abs(ev.clientX - d.x) > 14 || Math.abs(ev.clientY - d.y) > 14) return; /* scroll */
    setTimeout(function () {
      if (cartQty(d.id) !== d.qty) return; /* click/step52 already add panniduchu */
      var tile = d.tile && d.tile.isConnected ? d.tile : null;
      if (typeof window.v2QuickBoardAdd === 'function') window.v2QuickBoardAdd(d.id, tile);
      else if (typeof window.addToCart === 'function') window.addToCart(d.id, 1);
    }, 340);
  }, true);
  document.addEventListener('pointercancel', function () { down = null; }, true);

  window.__step60Test = { parseFastId: parseFastId, cartQty: cartQty, css: css };
})();
