
(function () {
  'use strict';

  // Exact 33 canonical columns (zero duplicates!)
  var COLS = [
    ['Type', 'itemtype,stocktype'],
    ['Group', 'category,groupcategory,department,cat'],
    ['Brand', 'company,manufacturer,make'],
    ['Item Code', 'sku,code,productcode,itemno'],
    ['Product Name', 'itemname,itemtitle,name,item,product,title,producttitle'],
    ['Print Name', 'shortname,receiptname,billname'],
    ['Unit', 'uom,measure,packingunit'],
    ['Opening Stock', 'qty,quantity,stock,openingqty,closingstock,stockqty,count'],
    ['Opening Value', 'openingstockvalue,stockvalue,openingval'],
    ['Purchase', 'purchaseprice,cost,costprice,buyrate,buy,buyingprice,cp'],
    ['Sale', 'saleprice,salerate,sellingprice,sellrate,rate,price,normalrate,retailrate,sell,saleprice1'],
    ['Min Sale', 'minimumsaleprice,minsaleprice,minrate'],
    ['MRP', 'maximumretailprice,mrprate'],
    ['Rate/kg', '1kgbaserate,kgrate,rateperkg,perkg'],
    ['HSN', 'hsnsac,hsncode,sac,hsnno'],
    ['GST', 'gstrate,tax,taxrate,gstpct,gstpercent,taxpct'],
    ['Cess', 'cessrate,cesspct'],
    ['Discount', 'salediscount,disc,discpct'],
    ['Dealer Rate', 'sale2,saleprice2,dealerprice,dlrrate,dlr'],
    ['Wholesale Rate', 'sale3,saleprice3,wholesaleprice,wsrate,wsprice,ws'],
    ['Agent Rate', 'agentprice,agtrate,agt'],
    ['Reorder', 'reorderlevel,minstock,lowstock'],
    ['Grade', 'productgrade,quality'],
    ['Expiry', 'expirydate,printexpiry,printexpirydate,expdate,bestbefore,exp'],
    ['Description', 'desc,details,remarks,note'],
    ['Print Desc', 'printdescription,billdesc'],
    ['Barcode', 'ean,upc,serialbarcode,serialno,serialnumber,barcodeno,serialnobarcode,barcodeserialno'],
    ['One Click', 'oneclicksale,quickadd'],
    ['Tracking', 'enabletracking,stocktrack'],
    ['Print Serial', 'showserial'],
    ['Not Sale', 'notforsale,inactive'],
    ['Product Type', 'prodtype,kind'],
    ['Image', 'photo,imageurl,img,picture']
  ];
  var HEADERS = COLS.map(function (x) { return x[0]; });
  var NUM_IDX = {};
  HEADERS.forEach(function (h, i) {
    if (/^(Opening|Purchase|Sale|Min|MRP|Rate|GST|Cess|Discount|Dealer|Wholesale|Agent|Reorder)/.test(h)) NUM_IDX[i] = true;
  });

  var COL_TO_PROP = {
    'Type': 'type', 'Group': 'category', 'Brand': 'brand', 'Item Code': 'itemCode',
    'Product Name': 'name', 'Print Name': 'printName', 'Unit': 'unit', 'Opening Stock': 'stock',
    'Opening Value': 'openingValue', 'Purchase': 'buy', 'Sale': 'sell', 'Min Sale': 'minSale',
    'MRP': 'mrp', 'Rate/kg': 'ratePerKg', 'HSN': 'hsn', 'GST': 'gstPct', 'Cess': 'cess',
    'Discount': 'discount', 'Dealer Rate': 'dealerRate', 'Wholesale Rate': 'wholesaleRate',
    'Agent Rate': 'agentRate', 'Reorder': 'reorder', 'Grade': 'grade', 'Expiry': 'expiry',
    'Description': 'description', 'Print Desc': 'printDesc', 'Barcode': 'barcode',
    'One Click': 'oneClick', 'Tracking': 'tracking', 'Print Serial': 'printSerial',
    'Not Sale': 'notSale', 'Product Type': 'productType', 'Image': 'image'
  };

  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function nk(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function cleanNum(v) {
    var s = String(v == null ? '' : v).replace(/[₹,%\s]|rs\.?/gi, '').trim();
    if (!s) return { empty: true, ok: true, val: 0 };
    var n = Number(s);
    if (!isFinite(n) || n < 0) return { empty: false, ok: false, val: 0 };
    return { empty: false, ok: true, val: n };
  }
  function simScore(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    var g = {}, n = 0, i;
    for (i = 0; i < a.length - 1; i++) { var k1 = a.substr(i, 2); g[k1] = (g[k1] || 0) + 1; }
    for (i = 0; i < b.length - 1; i++) { var k2 = b.substr(i, 2); if (g[k2] > 0) { g[k2]--; n++; } }
    return (2 * n) / Math.max(1, a.length + b.length - 2);
  }
  function cleanHeaderKey(rawHeader) {
    // Sheet headers carry notes: "Product Name*\n(Max. 50 Chars)", "GST Rate (%)*\n(Numeric)".
    // Match on the real name only, or every column fails auto-map and all rows show Error.
    var t = String(rawHeader == null ? '' : rawHeader).split(/\r?\n/)[0];
    t = t.replace(/\([^)]*\)/g, ' ');
    return nk(t);
  }
  function matchScore(rawHeader, colDef) {
    var a = cleanHeaderKey(rawHeader), best = 0;
    if (!a) return 0;
    var aliases = [colDef[0]].concat(colDef[1] ? colDef[1].split(',') : []);
    for (var i = 0; i < aliases.length; i++) {
      var x = nk(aliases[i]);
      if (!x) continue;
      if (a === x) return 1;
      var sc = simScore(a, x);
      // Containment: "saleprice" inside "minsaleprice" etc. Exact matches (1)
      // are claimed first by autoMap's greedy sort, so this cannot steal a column.
      if (x.length >= 3 && (a.indexOf(x) >= 0 || x.indexOf(a) >= 0)) {
        sc = Math.max(sc, 0.85 + 0.15 * (Math.min(a.length, x.length) / Math.max(a.length, x.length)));
      }
      if (sc > best) best = sc;
    }
    return best;
  }
  function nextFrame() { return new Promise(function (r) { requestAnimationFrame(function () { setTimeout(r, 0); }); }); }
  function csvEscape(v) {
    var s = String(v == null ? '' : v);
    if (/^[=+\-@]/.test(s) && isNaN(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function downloadBlob(name, blob) {
    var a = document.createElement('a');
    var url = URL.createObjectURL(blob);
    a.href = url;
    a.download = name;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 5000);
  }
  function makeCsvBlob(matrix) {
    var out = '\ufeff' + matrix.map(function (row) { return row.map(csvEscape).join(','); }).join('\n');
    return new Blob([out], { type: 'text/csv;charset=utf-8' });
  }
  function ensureSheetJs() {
    if (window.XLSX) return Promise.resolve(true);
    return new Promise(function (ok) {
      var tryLoad = function (src, fallback) {
        var s = document.createElement('script');
        s.src = src;
        s.onload = function () { ok(true); };
        s.onerror = function () { if (fallback) fallback(); else ok(false); };
        document.head.appendChild(s);
      };
      tryLoad('./xlsx.full.min.js', function () {
        if (navigator.onLine) tryLoad('https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js', null);
        else ok(false);
      });
    });
  }

  // Export mapping
  function productToRowArray(p) {
    return HEADERS.map(function (h) {
      var prop = COL_TO_PROP[h];
      if (h === 'Sale') return p.sell != null ? p.sell : (p.normalRate != null ? p.normalRate : '');
      if (h === 'Dealer Rate') return p.dealerRate != null ? p.dealerRate : (p.dealer_price || '');
      if (h === 'Wholesale Rate') return p.wholesaleRate != null ? p.wholesaleRate : (p.wholesale_price || '');
      if (h === 'Agent Rate') return p.agentRate != null ? p.agentRate : (p.agent_price || '');
      if (h === 'Group') return p.category || '';
      if (h === 'Expiry') return p.expiry || p.printExpiry || '';
      if (h === 'Image') { var img = p.image || p.image_url || ''; return /^data:/.test(img) ? '' : img; }
      return p[prop] != null ? p[prop] : '';
    });
  }

  // Render Dashboard inside #advSec_io
  function renderDashboard() {
    var sec = document.getElementById('v150IoScanHost') || document.getElementById('advSec_io');
    if (!sec) return;
    var u = window.currentUser || {};
    var count = Array.isArray(u.products) ? u.products.length : 0;
    var st = window.__vbkCloudStatus || { state: navigator.onLine ? 'idle' : 'offline', message: '', pending: 0 };
    var dotCls = st.state === 'syncing' ? 'syncing' : st.state === 'error' ? 'error' : (st.state === 'offline' || !navigator.onLine) ? 'offline' : '';

    sec.innerHTML =
      '<div class="v119-dash">' +
        '<div class="v119-head">' +
          '<div><h2 class="v119-title">📊 Import &amp; Export Center</h2><div class="v119-sub">33-Column Unified Excel/CSV Engine · Fast Sync · 10,000+ Products</div></div>' +
          '<span class="v119-badge" id="v119ProdCount">' + count.toLocaleString('en-IN') + ' Total Stocks</span>' +
        '</div>' +
        '<!-- v153: Cloud Sync UI removed -->' +
        '<div class="v119-grid">' +
          '<div class="v119-card">' +
            '<h3>📥 Import Stocks</h3>' +
            '<p>Import <b>.xlsx, .xls, or .csv</b> from any billing software. Smart fuzzy column mapping, inline cell editing, row validation, 60fps virtual scrolling &amp; 500-row batch saving.</p>' +
            '<div class="v119-badges"><span class="v119-badge">Web Worker</span><span class="v119-badge">Fuzzy Mapping</span><span class="v119-badge">Virtual Scroll</span><span class="v119-badge">Error CSV</span></div>' +
            '<button type="button" class="v119-btn v119-btn-green" id="v119OpenImpBtn" style="margin-top:auto">📥 Open Import Workspace</button>' +
          '</div>' +
          '<div class="v119-card">' +
            '<h3>📤 Export Stocks &amp; Template</h3>' +
            '<p>Exports all <b>' + count.toLocaleString('en-IN') + '</b> products using the exact 33 canonical column names &amp; order — re-import exported files back with zero manual changes.</p>' +
            '<div class="v119-btn-row">' +
              '<button type="button" class="v119-btn v119-btn-gold" id="v119ExpXlsx">Export .XLSX</button>' +
              '<button type="button" class="v119-btn v119-btn-dark" id="v119ExpCsv">Export .CSV</button>' +
              '<button type="button" class="v119-btn v119-btn-dark" id="v119TplXlsx">Template .XLSX</button>' +
              '<button type="button" class="v119-btn v119-btn-dark" id="v119TplCsv">Template .CSV</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="v119-card" style="margin-top:14px">' +
          '<div style="font-size:12px;font-weight:900;color:#fde68a">33 Unified Columns (No Duplicates)</div>' +
          '<div class="v119-cols-preview">' + HEADERS.map(function (h) { return '<span>' + esc(h) + '</span>'; }).join('') + '</div>' +
        '</div>' +
        '<div id="v119ExpProgWrap" style="display:none;margin-top:12px" class="v119-card">' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800"><span id="v119ExpProgTxt">Preparing sheet...</span><span id="v119ExpProgPct">0%</span></div>' +
          '<div class="v119-pbar"><i id="v119ExpProgBar"></i></div>' +
        '</div>' +
      '</div>';

    sec.querySelector('#v119OpenImpBtn').onclick = openImportWorkspace;
    /* v153: Cloud Sync button removed */
    sec.querySelector('#v119ExpXlsx').onclick = function () { runExport('xlsx', false); };
    sec.querySelector('#v119ExpCsv').onclick = function () { runExport('csv', false); };
    sec.querySelector('#v119TplXlsx').onclick = function () { runExport('xlsx', true); };
    sec.querySelector('#v119TplCsv').onclick = function () { runExport('csv', true); };
  }

  async function runExport(fmt, isTemplate) {
    var wrap = document.getElementById('v119ExpProgWrap');
    var txt = document.getElementById('v119ExpProgTxt');
    var pct = document.getElementById('v119ExpProgPct');
    var bar = document.getElementById('v119ExpProgBar');
    var showP = function (p, t) {
      if (wrap) wrap.style.display = 'flex';
      if (txt) txt.textContent = t;
      if (pct) pct.textContent = Math.round(p) + '%';
      if (bar) bar.style.width = p + '%';
    };
    var prods = isTemplate ? [] : ((window.currentUser && window.currentUser.products) || []);
    if (!isTemplate && !prods.length) { alert('No products to export yet.'); return; }
    if (!isTemplate) {
      try {
        if (typeof window.setAppMode === 'function') window.setAppMode('advance');
        if (typeof window.setAdvanceTab === 'function') window.setAdvanceTab('stocks');
      } catch (_) {}
      if (window.__v181StartProgress) window.__v181StartProgress('export', prods.length);
    }
    showP(10, isTemplate ? 'Building blank template...' : ('Preparing ' + prods.length + ' products...'));
    await nextFrame();
    var matrix = [HEADERS.slice()];
    for (var i = 0; i < prods.length; i++) {
      matrix.push(productToRowArray(prods[i]));
      if (!isTemplate && (i % 80 === 79 || i === prods.length - 1)) {
        if (window.__v181AdvanceProgress) window.__v181AdvanceProgress(i + 1, prods.length);
      }
      if (i % 500 === 499) {
        showP(10 + (i / prods.length) * 65, 'Building rows ' + (i + 1) + ' / ' + prods.length + '...');
        await new Promise(function (r) { setTimeout(r, 8); });
      }
    }
    var fname = isTemplate ? ('VSmart-Template-33col.' + fmt) : ('VSmart-Stocks-v119.' + fmt);
    if (fmt === 'csv') {
      showP(90, 'Creating CSV...');
      await nextFrame();
      downloadBlob(fname, makeCsvBlob(matrix));
      showP(100, 'Downloaded ' + fname);
    } else {
      showP(82, 'Loading Excel engine...');
      var ok = await ensureSheetJs();
      if (!ok || !window.XLSX) {
        downloadBlob(fname.replace(/\.xlsx$/i, '.csv'), makeCsvBlob(matrix));
        showP(100, 'Offline fallback — downloaded .CSV');
        return;
      }
      var ws = XLSX.utils.aoa_to_sheet(matrix);
      ws['!cols'] = HEADERS.map(function (h) { return { wch: h === 'Product Name' || h === 'Description' ? 24 : 15 }; });
      var wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Stocks');
      XLSX.writeFile(wb, fname);
      showP(100, 'Downloaded ' + fname);
    }
    if (!isTemplate && window.__v181FinishProgress) window.__v181FinishProgress(prods.length, prods.length, 'Done');
    setTimeout(function () { if (wrap) wrap.style.display = 'none'; }, 2600);
  }

  // ---- IMPORT WORKSPACE STATE ----
  var modal, wsState = { src: [], head: [], map: [], rows: [], view: [], filter: 'all', q: '', busy: false, selected: new Set(), lastErrors: [] };

  function validateRow(r) {
    var e = [], w = [];
    if (!String(r.v[4] || '').trim()) e.push('Missing Product Name');
    HEADERS.forEach(function (h, i) {
      if (!NUM_IDX[i]) return;
      var c = cleanNum(r.v[i]);
      if (!c.ok) e.push('Invalid ' + h);
    });
    var pur = cleanNum(r.v[9]), sal = cleanNum(r.v[10]);
    if (sal.empty) w.push('Sale rate empty');
    else if (pur.ok && sal.ok && !pur.empty && sal.val < pur.val) w.push('Sale < Purchase');
    r.msg = e.concat(w).join('; ');
    r.s = e.length ? 'Error' : w.length ? 'Warning' : 'Valid';
  }

  function autoMap() {
    var used = {}, cands = [];
    wsState.map = HEADERS.map(function () { return -1; });
    COLS.forEach(function (colDef, i) {
      wsState.head.forEach(function (h, j) {
        var sc = matchScore(h, colDef);
        if (sc >= 0.72) cands.push([sc, i, j]);
      });
    });
    cands.sort(function (a, b) { return b[0] - a[0]; });
    cands.forEach(function (c) {
      if (wsState.map[c[1]] < 0 && !used[c[2]]) { wsState.map[c[1]] = c[2]; used[c[2]] = 1; }
    });
    var mapped = wsState.map.filter(function (j) { return j >= 0; }).length;
    // Rescue: known 29-column Product Master layout, only when header matching
    // found almost nothing (preview stays editable, mapping can be overridden).
    if (mapped < 3 && wsState.head.length === 29) {
      var POS = [0,1,2,3,4,5,6,7,8,9,10,11,12,-1,13,14,24,15,26,27,-1,16,-1,25,17,18,28,19,20,21,22,23,-1];
      wsState.map = POS.slice();
    }
    // Rescue: Product Name still unmapped -> pick the unused column whose
    // first rows are mostly non-empty text (the name column in practice).
    if (wsState.map[4] < 0 && wsState.src.length) {
      var bestJ = -1, bestRatio = 0.5, sample = wsState.src.slice(0, 50);
      wsState.head.forEach(function (h, j) {
        if (wsState.map.indexOf(j) >= 0) return;
        var filled = sample.filter(function (r) { return r && String(r[j] == null ? '' : r[j]).trim() !== '' && isNaN(Number(r[j])); }).length;
        var ratio = filled / Math.max(1, sample.length);
        if (ratio > bestRatio) { bestRatio = ratio; bestJ = j; }
      });
      if (bestJ >= 0) wsState.map[4] = bestJ;
    }
  }

  function rebuildRowsFromMap() {
    wsState.rows = wsState.src.map(function (s, idx) {
      var v = wsState.map.map(function (j) {
        if (j < 0) return '';
        var val = s[j];
        if (val instanceof Date) return new Date(val.getTime() + 432e5).toISOString().slice(0, 10);
        return val == null ? '' : String(val);
      });
      var r = { _id: idx + 1, v: v, s: 'Valid', msg: '' };
      validateRow(r);
      return r;
    });
    wsState.selected.clear();
    applyFilter();
  }

  async function rebuildRowsChunked(onProgress) {
    var rows = new Array(wsState.src.length);
    for (var start = 0; start < wsState.src.length; start += 800) {
      var end = Math.min(wsState.src.length, start + 800);
      for (var idx = start; idx < end; idx++) {
        var srcRow = wsState.src[idx];
        var v = wsState.map.map(function (j) {
          if (j < 0) return '';
          var val = srcRow[j];
          if (val instanceof Date) return new Date(val.getTime() + 432e5).toISOString().slice(0, 10);
          return val == null ? '' : String(val);
        });
        var r = { _id: idx + 1, v: v, s: 'Valid', msg: '' };
        validateRow(r);
        rows[idx] = r;
      }
      if (onProgress) onProgress(end, wsState.src.length);
      if (end < wsState.src.length) await nextFrame();
    }
    wsState.rows = rows;
    wsState.selected.clear();
    applyFilter();
  }

  function applyFilter() {
    var q = wsState.q.toLowerCase();
    wsState.view = wsState.rows.filter(function (r) {
      if (wsState.filter !== 'all' && r.s !== wsState.filter) return false;
      if (q && r.v.join(' ').toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var vwrap = modal && modal.querySelector('#v119VWrap');
    if (vwrap) vwrap.scrollTop = 0;
    updateCounters();
    drawVirtual();
  }

  function updateCounters() {
    if (!modal) return;
    var c = { Valid: 0, Warning: 0, Error: 0 };
    wsState.rows.forEach(function (r) { c[r.s]++; });
    var el = modal.querySelector('#v119Counts');
    if (el) el.textContent = wsState.rows.length + ' rows · ✅ ' + c.Valid + ' · ⚠️ ' + c.Warning + ' · ❌ ' + c.Error;
  }

  function drawVirtual() {
    if (!modal) return;
    var wrap = modal.querySelector('#v119VWrap');
    var tb = modal.querySelector('#v119Tbody');
    if (!wrap || !tb) return;
    var ROW_H = 36, total = wsState.view.length, colSpan = HEADERS.length + 2;
    var start = Math.max(0, Math.floor(wrap.scrollTop / ROW_H) - 8);
    var end = Math.min(total, start + 42);
    var html = '<tr style="height:' + (start * ROW_H) + 'px"><td colspan="' + colSpan + '" style="padding:0;border:0"></td></tr>';
    for (var k = start; k < end; k++) {
      var r = wsState.view[k];
      var chk = wsState.selected.has(r._id) ? ' checked' : '';
      html += '<tr data-rk="' + k + '">' +
        '<td style="text-align:center"><input type="checkbox" data-sel="' + r._id + '"' + chk + ' style="width:15px;height:15px;accent-color:#f5d076"></td>' +
        '<td class="v119-st-' + r.s + '" title="' + esc(r.msg) + '">' + (k + 1) + ' ' + r.s + '</td>' +
        r.v.map(function (val, i) {
          var cls = (i === 4 || i === 5 || i === 24 || i === 25 || i === 26 || i === 32) ? ' class="wide"' : '';
          return '<td><input' + cls + ' data-k="' + k + '" data-i="' + i + '" value="' + esc(val) + '"></td>';
        }).join('') +
      '</tr>';
    }
    html += '<tr style="height:' + ((total - end) * ROW_H) + 'px"><td colspan="' + colSpan + '" style="padding:0;border:0"></td></tr>';
    tb.innerHTML = html;
  }

  function renderMapDropdowns() {
    var box = modal && modal.querySelector('#v119MapBox');
    if (!box) return;
    box.innerHTML = HEADERS.map(function (h, i) {
      return '<div class="v119-map-row"><span>' + h + '</span><select data-m="' + i + '">' +
        '<option value="-1">— Leave Empty —</option>' +
        wsState.head.map(function (ch, j) { return '<option value="' + j + '"' + (wsState.map[i] === j ? ' selected' : '') + '>' + esc(String(ch == null ? '' : ch).split(/\r?\n/)[0].trim() || ('Column ' + (j + 1))) + '</option>'; }).join('') +
      '</select></div>';
    }).join('');
  }

  function setProg(p, msg) {
    if (!modal) return;
    var bar = modal.querySelector('#v119Bar');
    var txt = modal.querySelector('#v119Status');
    if (bar) bar.style.width = Math.max(0, Math.min(100, p)) + '%';
    if (txt) txt.textContent = msg;
  }

  var sheetLoadTimer = 0;
  function showSheetLoading(title, sub, pct) {
    if (!modal) return;
    clearTimeout(sheetLoadTimer);
    var intro = modal.querySelector('#v119Intro');
    if (!intro) return;
    var t = intro.querySelector('#v129LoadTitle');
    var st = intro.querySelector('#v129LoadSub');
    var bar = intro.querySelector('#v129LoadBar');
    var pc = intro.querySelector('#v129LoadPct');
    if (t) t.firstChild.nodeValue = title;
    if (st) st.textContent = sub || '';
    var p = Math.max(4, Math.min(100, pct == null ? 12 : pct));
    if (bar) bar.style.width = p + '%';
    if (pc) pc.textContent = Math.round(p) + '%';
    intro.style.display = 'flex';
    intro.classList.remove('hide');
    intro.classList.remove('play');
    void intro.offsetWidth;
    intro.classList.add('play');
  }
  function updateSheetLoading(title, sub, pct) {
    if (!modal) return;
    var intro = modal.querySelector('#v119Intro');
    if (!intro || intro.style.display === 'none') { showSheetLoading(title, sub, pct); return; }
    var t = intro.querySelector('#v129LoadTitle');
    var st = intro.querySelector('#v129LoadSub');
    var bar = intro.querySelector('#v129LoadBar');
    var pc = intro.querySelector('#v129LoadPct');
    if (t) t.firstChild.nodeValue = title;
    if (st) st.textContent = sub || '';
    var p = Math.max(4, Math.min(100, pct == null ? 12 : pct));
    if (bar) bar.style.width = p + '%';
    if (pc) pc.textContent = Math.round(p) + '%';
  }
  function hideSheetLoading(delay) {
    if (!modal) return;
    var intro = modal.querySelector('#v119Intro');
    if (!intro) return;
    clearTimeout(sheetLoadTimer);
    sheetLoadTimer = setTimeout(function () {
      intro.classList.add('hide');
      sheetLoadTimer = setTimeout(function () { intro.style.display = 'none'; intro.classList.remove('play'); }, 400);
    }, delay == null ? 180 : delay);
  }

  // Web Worker with BUILT-IN offline RFC-4180 CSV parser + SheetJS XLSX/XLS parser!
  function parseFileInWorker(file) {
    if (wsState.busy) return;
    wsState.busy = true;
    var sumEl = modal.querySelector('#v119Summary');
    if (sumEl) sumEl.innerHTML = '';
    setProg(5, 'Loading...');
    showSheetLoading('Loading', file.name, 10);
    var isCsv = /\.csv$/i.test(file.name);
    function parseCsvWorker(text) {
      text = String(text || '').replace(/^\ufeff/, '');
      var rows = [], row = [], cur = '', q = false, i = 0, n = text.length;
      for (; i < n; i++) {
        var c = text[i];
        if (q) {
          if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
          else cur += c;
        } else if (c === '"') q = true;
        else if (c === ',') { row.push(cur); cur = ''; }
        else if (c === '\n') { row.push(cur); cur = ''; if (row.some(function (x) { return x.trim() !== ''; })) rows.push(row); row = []; }
        else if (c !== '\r') cur += c;
      }
      row.push(cur);
      if (row.some(function (x) { return x.trim() !== ''; })) rows.push(row);
      return rows;
    }
    function workerMain() {
      onmessage = function (e) {
        try {
          if (e.data.csv) {
            var txt = new TextDecoder('utf-8').decode(new Uint8Array(e.data.b));
            postMessage({ a: parseCsvWorker(txt) });
            return;
          }
          var base = e.data.base || '';
          try { importScripts(base + 'xlsx.full.min.js'); }
          catch (_) { importScripts('https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js'); }
          var wb = XLSX.read(e.data.b, { type: 'array', cellDates: true, codepage: 65001 });
          var best = [];
          wb.SheetNames.forEach(function (nm) {
            var a = XLSX.utils.sheet_to_json(wb.Sheets[nm], { header: 1, defval: '', blankrows: false });
            if (a.length > best.length) best = a;
          });
          postMessage({ a: best });
        } catch (err) {
          postMessage({ err: err.message || String(err) });
        }
      };
    }
    var wkCode = parseCsvWorker.toString() + ';(' + workerMain.toString() + ')();';
    var blobUrl = URL.createObjectURL(new Blob([wkCode], { type: 'text/javascript' }));
    var wk = new Worker(blobUrl);
    var done = function () { try { wk.terminate(); URL.revokeObjectURL(blobUrl); } catch (_) {} wsState.busy = false; };
    wk.onerror = function (err) { done(); hideSheetLoading(0); setProg(0, 'This file could not be read. Please check the file and try again.'); };
    wk.onmessage = async function (ev) {
      if (ev.data.err) { done(); hideSheetLoading(0); setProg(0, 'This file could not be read. Please check the file and try again.'); return; }
      updateSheetLoading('Opening Excel Sheet', 'Sheet loaded · checking columns...', 58);
      var a = ev.data.a || [];
      try { wk.terminate(); URL.revokeObjectURL(blobUrl); } catch (_) {}
      // Auto-detect header row in first 8 rows
      var hi = 0, bestScore = -1;
      for (var i = 0; i < Math.min(8, a.length); i++) {
        var hits = (a[i] || []).filter(function (cell) { return COLS.some(function (def) { return matchScore(cell, def) >= 0.72; }); }).length;
        if (hits > bestScore) { bestScore = hits; hi = i; }
      }
      wsState.head = (a[hi] || []).map(String);
      /* v176: drop completely blank/whitespace-only formatted Excel trailing rows */
      wsState.src = a.slice(hi + 1).filter(function (row) {
        return Array.isArray(row) && row.some(function (c) { return String(c == null ? '' : c).trim() !== ''; });
      });
      await nextFrame();
      autoMap();
      renderMapDropdowns();
      updateSheetLoading('Loading', 'Preparing rows · 0 / ' + wsState.src.length, 66);
      await rebuildRowsChunked(function (doneRows, totalRows) {
        var p = 66 + (doneRows / Math.max(1, totalRows)) * 30;
        setProg(p, 'Preparing... ' + doneRows + ' / ' + totalRows);
        updateSheetLoading('Loading', 'Preparing rows · ' + doneRows + ' / ' + totalRows, p);
      });
      wsState.busy = false;
      var _mc = wsState.map.filter(function (j) { return j >= 0; }).length;
      var _vc = wsState.rows.filter(function (r) { return r.s !== 'Error'; }).length;
      updateSheetLoading('Opening', wsState.src.length + ' rows ready', 100);
      setProg(100, wsState.src.length + ' rows ready \u00b7 ' + _mc + ' columns auto-mapped \u00b7 ' + _vc + ' ready to import \u2014 review/edit, then click Done');
      hideSheetLoading(260);
    };
    file.arrayBuffer().then(function (buf) {
      updateSheetLoading('Opening', 'Excel sheet opening', 34);
      setProg(34, 'Opening...');
      var _baseUrl = '';
      try { _baseUrl = location.href.split('?')[0].split('#')[0].replace(/[^/]*$/, ''); } catch (_) {}
      wk.postMessage({ b: buf, csv: isCsv, base: _baseUrl }, [buf]);
    }).catch(function (err) { done(); hideSheetLoading(0); setProg(0, 'This file could not be read. Please check the file and try again.'); });
  }

  // v178: O(1) Unicode-safe duplicate-free matching + canonical normUnit ('pc'=='pcs'=='pkt'=='nos')
  function buildProdIndex(list) {
    var byBarcode = new Map(), byCode = new Map(), byNameUnit = new Map(), byNameOnly = new Map();
    function nkName(v) { return String(v || '').trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').replace(/\s+/g, ''); }
    function validId(v) { var x = nk(v); return (x.length >= 3 && !/^(y|n|yes|no|0+|na|none|null)$/.test(x)) ? x : ''; }
    function normUnit(u) {
      var s = nk(u);
      if (!s || /^(pc|pcs|piece|pieces|pkt|packet|packets|pack|nos|no|unit|units|ea|each)$/.test(s)) return 'pcs';
      if (/^(kg|kgs|kilogram|kilograms)$/.test(s)) return 'kg';
      if (/^(g|gm|gms|gram|grams)$/.test(s)) return 'g';
      if (/^(l|lt|ltr|ltrs|liter|liters|litre|litres)$/.test(s)) return 'l';
      if (/^(ml|millilitre|milliliter)$/.test(s)) return 'ml';
      return s;
    }
    function add(p) {
      if (!p) return;
      var bc = validId(p.barcode); if (bc && !byBarcode.has(bc)) byBarcode.set(bc, p);
      var ic = validId(p.itemCode || p.sku || p.serialNo); if (ic && !byCode.has(ic)) byCode.set(ic, p);
      var baseNm = nkName(p.name);
      if (baseNm) {
        var nu = normUnit(p.unit);
        var key = baseNm + '||' + nu;
        if (!byNameUnit.has(key)) byNameUnit.set(key, p);
        if (!byNameOnly.has(baseNm)) byNameOnly.set(baseNm, p);
      }
    }
    list.forEach(add);
    return {
      find: function (obj) {
        var bc = validId(obj.barcode); if (bc && byBarcode.has(bc)) return byBarcode.get(bc);
        var ic = validId(obj.itemCode || obj.serialNo); if (ic && byCode.has(ic)) return byCode.get(ic);
        var baseNm = nkName(obj.name);
        if (baseNm) {
          var nu = normUnit(obj.unit);
          var key = baseNm + '||' + nu;
          if (byNameUnit.has(key)) return byNameUnit.get(key);
          if (!obj.unit && byNameOnly.has(baseNm)) return byNameOnly.get(baseNm);
        }
        return null;
      },
      add: add
    };
  }

  async function commitImport() {
    if (wsState.busy || !wsState.rows.length) return;
    var u = window.currentUser || null;
    try { if (!u && typeof currentUser !== 'undefined' && currentUser) u = currentUser; } catch (_) {}
    if (!u && window.usersDb) {
      var aid = '';
      try { aid = localStorage.getItem('vbk_active_id_v9') || localStorage.getItem('vbk_logged_in_user') || ''; } catch (_) {}
      if (aid && window.usersDb[aid]) u = window.usersDb[aid];
      else if (aid) u = Object.values(window.usersDb).find(function (x) { return x && x.uniqueId && String(x.uniqueId).toLowerCase() === String(aid).toLowerCase(); }) || null;
      if (u) { window.currentUser = u; try { currentUser = u; } catch (_) {} }
    }
    if (!u) { alert('Please login with your Unique ID and Password first.'); return; }

    if (!navigator.onLine) {
      alert('Internet connection required. Stocks are saved directly to Supabase.');
      return;
    }
    var sync = window.vbkSupabaseSync;
    var sbClient = sync && typeof sync.getClient === 'function' ? await sync.getClient() : null;
    var authUid = sync && typeof sync.getAuthUid === 'function' ? await Promise.resolve(sync.getAuthUid()) : null;
    if (!authUid && sbClient && sbClient.auth && typeof sbClient.auth.getUser === 'function') {
      try { var au = await sbClient.auth.getUser(); authUid = au && au.data && au.data.user && au.data.user.id; } catch (_) {}
    }
    if (!sbClient || !authUid) {
      alert('Please log in again to import stocks directly to Supabase.');
      return;
    }

    // 1. Close modal, show exact 2-second "Started" animation, and immediately navigate to Stocks tab!
    var batchRows = wsState.rows.slice();
    var totalBatch = batchRows.length;
    var tenantId = String(u.uniqueId || '');
    wsState.busy = false;
    if (modal) modal.classList.remove('open');

    if (window.__v153ShowStartedToast) window.__v153ShowStartedToast(totalBatch);
    await nextFrame();
    try {
      if (typeof window.setAppMode === 'function') window.setAppMode('advance');
      if (typeof window.setAdvanceTab === 'function') window.setAdvanceTab('stocks');
    } catch (_) {}

    // 2. Show animated progress tab inside Stocks ONLY for this active import
    window.__v178BulkBusy = true;
    try { document.body.classList.add('v169-uploading'); } catch (_) {}
    var job = window.__v153ImportJob = {
      running: true, paused: false, cancelled: false,
      total: totalBatch, added: 0, merged: 0, skipped: 0,
      tenantId: tenantId
    };
    if (window.__v181StartProgress) window.__v181StartProgress('import', totalBatch);

    var list = (Array.isArray(u.products) ? u.products : []).filter(function (p) {
      return !p || !p._ownerId || String(p._ownerId) === tenantId;
    });
    var idx = buildProdIndex(list);
    var nowIso = window.__v179FreshStamp ? window.__v179FreshStamp(tenantId) : new Date().toISOString();
    var touchedMap = new Map();

    try {
      for (var i = 0; i < batchRows.length; i++) {
        if (i % 250 === 0 && i > 0) await new Promise(function (r) { setTimeout(r, 4); });
        if (job.cancelled) break;

        var r = batchRows[i];
        if (!r || r.s === 'Error') { job.skipped++; continue; }

        var data = {};
        HEADERS.forEach(function (h, j) {
          var prop = COL_TO_PROP[h];
          var val = r.v[j];
          if (val === '' || val == null) return;
          data[prop] = NUM_IDX[j] ? cleanNum(val).val : String(val).trim();
        });
        if (!data.name) { job.skipped++; continue; }
        if (!data.unit) data.unit = 'pcs';
        if (data.sell != null) data.normalRate = data.sell;
        data.updatedAt = nowIso;
        data._ownerId = tenantId;

        var existing = idx.find(data);
        if (existing) {
          /* Buy-price placeholder guard: template files carry buy=0.5 (or 0)
             for unknown cost; never overwrite a real buy price with it.
             Empty buy cells are already omitted from data. Real imported
             buy (>0.5) still updates; new items keep imported 0.5. */
          var _prevBuy = Number(existing.buy != null ? existing.buy : existing.buy_price);
          if (data.buy != null && Number(data.buy) <= 0.5 && isFinite(_prevBuy) && _prevBuy > 0.5) {
            delete data.buy;
            job.buyPreserved = (job.buyPreserved || 0) + 1;
          }
          var prevStk = Number(existing.stock || 0);
          var addStk = (data.stock != null && data.stock !== '') ? Number(data.stock || 0) : null;
          var _oldSell = Number(existing.sell != null ? existing.sell : existing.normalRate) || 0;
          var _oldBuy = Number(existing.buy != null ? existing.buy : existing.buy_price) || 0;
          Object.assign(existing, data);
          if (window.vbkRecordPriceChange) window.vbkRecordPriceChange(existing, _oldSell, _oldBuy, 'import');
          if (addStk !== null && prevStk > 0) existing.stock = prevStk + addStk;
          if (window.vbkClearTombstoneForProduct) window.vbkClearTombstoneForProduct(existing);
          touchedMap.set(String(existing.id), existing);
          job.merged++;
        } else {
          var np = Object.assign({
            id: (window.vbkStableProductId ? window.vbkStableProductId(data) : ('imp-' + Date.now() + '-' + i)),
            category: '', unit: 'pcs', stock: 0, buy: 0, sell: 0, normalRate: 0,
            entryDate: nowIso,
            _ownerId: tenantId
          }, data);
          if (!np.entryDate) np.entryDate = nowIso;
          if (window.vbkRememberRate) window.vbkRememberRate(np);
          if (window.vbkClearTombstoneForProduct) window.vbkClearTombstoneForProduct(np);
          list.push(np);
          idx.add(np);
          touchedMap.set(String(np.id), np);
          job.added++;
        }
      }

      /* No post-import dedupe: buildProdIndex already merged existing
         name/barcode matches; dedupe here cloud-deleted distinct imported
         rows (1591 imported -> 1539 in DB in live test). */
      // 3. Upload directly to Supabase vbk_inventory while smoothly counting 1, 2, 3, ... total!
      var toUpload = Array.from(touchedMap.values());
      var uploadTotal = toUpload.length;
      if (window.__v181SetProgressTotal) window.__v181SetProgressTotal(uploadTotal || totalBatch, totalBatch, job.added, job.merged);

      var uploadedCount = 0;
      var BATCH = 50;
      for (var k = 0; k < toUpload.length; k += BATCH) {
        while (job.paused && !job.cancelled) {
          if (window.__v181PauseProgress) window.__v181PauseProgress(true);
          await new Promise(function (res) { setTimeout(res, 180); });
        }
        if (job.paused === false && window.__v181PauseProgress) window.__v181PauseProgress(false);
        if (job.cancelled) break;

        var slice = toUpload.slice(k, Math.min(k + BATCH, toUpload.length));
        if (window.vbkUpsertProductsDirect) {
          var upRes = await window.vbkUpsertProductsDirect(slice);
          if (upRes && !upRes.ok) {
            // Retry row-by-row if a single malformed row caused batch error
            for (var si = 0; si < slice.length; si++) {
              if (job.cancelled) break;
              var singleRes = await window.vbkUpsertProductsDirect([slice[si]]);
              if (singleRes && singleRes.ok) uploadedCount++;
              else job.skipped++;
              if (window.__v181AdvanceProgress) window.__v181AdvanceProgress(uploadedCount, uploadTotal, list.length);
            }
            continue;
          }
        }
        uploadedCount += slice.length;
        if (window.__v181AdvanceProgress) window.__v181AdvanceProgress(uploadedCount, uploadTotal, list.length);
        await new Promise(function (res) { setTimeout(res, 12); });
      }

      if (!job.cancelled && toUpload.length && sbClient && authUid) {
        /* Verify every imported row actually persisted; retry missing once.
           Toast counts must reflect DB reality, not attempted rows. */
        try {
          var wantIds = toUpload.map(function (p) { return String(p.id); });
          var missing = [];
          for (var vi = 0; vi < wantIds.length; vi += 200) {
            var vchunk = wantIds.slice(vi, vi + 200);
            var vres = await sbClient.from('vbk_inventory')
              .select('client_product_id')
              .eq('user_id', authUid)
              .in('client_product_id', vchunk);
            if (vres.error) { missing = null; break; }
            var got = new Set((vres.data || []).map(function (r) { return String(r.client_product_id); }));
            vchunk.forEach(function (id) { if (!got.has(id)) missing.push(id); });
          }
          if (missing && missing.length) {
            var retry = toUpload.filter(function (p) { return missing.indexOf(String(p.id)) >= 0; });
            for (var ri = 0; ri < retry.length; ri += 50) {
              if (window.vbkUpsertProductsDirect) await window.vbkUpsertProductsDirect(retry.slice(ri, ri + 50));
            }
            var stillMissing = [];
            for (var vj = 0; vj < missing.length; vj += 200) {
              var mchunk = missing.slice(vj, vj + 200);
              var mres = await sbClient.from('vbk_inventory')
                .select('client_product_id').eq('user_id', authUid).in('client_product_id', mchunk);
              if (mres.error) break;
              var mgot = new Set((mres.data || []).map(function (r) { return String(r.client_product_id); }));
              mchunk.forEach(function (id) { if (!mgot.has(id)) stillMissing.push(id); });
            }
            if (stillMissing.length) {
              job.skipped += stillMissing.length;
              job.added = Math.max(0, job.added - stillMissing.length);
              alert('Import warning: ' + stillMissing.length + ' product(s) could not be saved to cloud. They are in the list now but may disappear after refresh. Please re-import the file.');
            }
          }
        } catch (vex) { console.warn('[import verify]', vex); }
      }
      if (!job.cancelled) {
        u.products = list;
        if (window.__v153SyncExactCount) window.__v153SyncExactCount(list.length);
        try { if (typeof window.saveUser === 'function') window.saveUser(); } catch (_) {}
        try { window.dispatchEvent(new CustomEvent('vbk:import-complete', { detail: { added: job.added, updated: job.merged, skipped: job.skipped, total: list.length, cancelled: false } })); } catch (_) {}
        try { if (typeof window.renderProStocks === 'function') window.renderProStocks(); } catch (_) {}
        renderDashboard();
        if (window.__v181FinishProgress) await window.__v181FinishProgress(uploadTotal || totalBatch, list.length, 'Done');
      } else {
        if (window.__v181CancelProgress) window.__v181CancelProgress(uploadedCount, list.length);
      }
    } catch (ex) {
      if (window.__v181ErrorProgress) window.__v181ErrorProgress((ex && ex.message) || String(ex));
    } finally {
      job.running = false;
      job.paused = false;
      window.__v178BulkBusy = false;
      try { document.body.classList.remove('v169-uploading'); } catch (_) {}
      batchRows = null;
    }
  }

  function openImportWorkspace() {
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'v119Modal';
      modal.innerHTML =
        '<div id="v119Intro">' +
          '<div class="v148-xl-badge"><span>XLSX</span> <b>VSmart Excel Engine</b></div>' +
          '<div class="v129-load-title" id="v129LoadTitle">Opening Excel Sheet<span class="v129-dots"><i></i><i></i><i></i></span></div>' +
          '<div class="v119-sheet-anim v148-xl-grid">' +
            '<div class="v119-sheet-hdr v148-xl-cols"><i>#</i><i>A</i><i>B</i><i>C</i><i>D</i><i>E</i><i>F</i></div>' +
            '<div class="v119-sheet-row v148-xl-r"><i>1</i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
            '<div class="v119-sheet-row v148-xl-r"><i>2</i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
            '<div class="v119-sheet-row v148-xl-r"><i>3</i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
            '<div class="v119-sheet-row v148-xl-r"><i>4</i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
            '<div class="v119-sheet-row v148-xl-r"><i>5</i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
            '<div class="v119-sheet-row v148-xl-r"><i>6</i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
          '</div>' +
          '<div class="v129-load-sub" id="v129LoadSub">Excel sheet opening</div>' +
          '<div class="v129-load-track"><div class="v129-load-bar" id="v129LoadBar"></div></div>' +
          '<div class="v129-load-pct" id="v129LoadPct">8%</div>' +
        '</div>' +
        '<div class="v119-top">' +
          '<div style="min-width:0;flex:1"><div style="font-size:15px;font-weight:900;color:#fde68a">📥 Import Workspace (33 Columns)</div><div id="v119Status" style="font-size:11.5px;color:#94a3b8;font-weight:700">Add a .xlsx, .xls, or .csv file to start</div></div>' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
            '<span id="v119Counts" style="font-size:11.5px;font-weight:800;color:#cbd5e1">0 rows</span>' +
            '<button type="button" class="v119-btn v119-btn-green" id="v119SaveBtn" style="padding:8px 14px;font-size:12.5px">✓ Import &amp; Save</button>' +
            '<label for="v119FileInp" class="v119-btn v119-btn-gold" id="v153TopAddFileBtn" style="padding:8px 14px;font-size:12.5px;cursor:pointer">➕ Add File</label>' +
            '<button type="button" class="v119-btn v119-btn-dark" id="v119CloseBtn" style="padding:8px 12px;font-size:12.5px">✕ Close</button>' +
          '</div>' +
          '<div class="v119-pbar"><i id="v119Bar"></i></div>' +
        '</div>' +
        '<div id="v119Summary"></div>' +
        '<div class="v119-ws">' +
          '<aside class="v119-side">' +
            '<label class="v119-drop" id="v119DropZone">' +
              '<span style="font-size:24px">📂</span>' +
              '<b style="font-size:13.5px;color:#6ee7b7">➕ Add File</b>' +
              '<span style="font-size:10.5px;color:#94a3b8">.xlsx · .xls · .csv (drag &amp; drop)</span>' +
              '<input id="v119FileInp" type="file" accept=".xlsx,.xls,.csv" hidden />' +
            '</label>' +
            '<div style="font-size:11.5px;font-weight:900;color:#fde68a">Column Mapping Override</div>' +
            '<div id="v119MapBox" class="v119-map-box"><div style="font-size:11px;color:#64748b">Upload a file to auto-map columns.</div></div>' +
          '</aside>' +
          '<div class="v119-main">' +
            '<div class="v119-toolbar">' +
              '<input id="v119Search" type="search" class="v119-inp" style="flex:1;min-width:160px" placeholder="Search rows..." />' +
              '<select id="v119Filter" class="v119-inp"><option value="all">All Status</option><option value="Valid">✅ Valid</option><option value="Warning">⚠️ Warning</option><option value="Error">❌ Error</option></select>' +
              '<button type="button" class="v119-btn v119-btn-dark" id="v119AddRowBtn" style="padding:7px 10px;font-size:11.5px">+ Add Row</button>' +
              '<button type="button" class="v119-btn v119-btn-red" id="v119DelSelBtn" style="padding:7px 10px;font-size:11.5px">🗑 Delete Selected</button>' +
            '</div>' +
            '<div id="v119VWrap" class="v119-vwrap">' +
              '<table class="v119-tbl"><thead><tr><th>✓</th><th>Status</th>' + HEADERS.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody id="v119Tbody"></tbody></table>' +
            '</div>' +
          '</div>' +
        '</div>';
      document.body.appendChild(modal);

      var dz = modal.querySelector('#v119DropZone');
      dz.ondragover = function (e) { e.preventDefault(); dz.classList.add('drag'); };
      dz.ondragleave = function () { dz.classList.remove('drag'); };
      dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove('drag'); var f = e.dataTransfer && e.dataTransfer.files[0]; if (f) parseFileInWorker(f); };
      modal.querySelector('#v119FileInp').onchange = function () { var f = this.files[0]; this.value = ''; if (f) parseFileInWorker(f); };
      modal.querySelector('#v119SaveBtn').onclick = commitImport;
      modal.querySelector('#v119CloseBtn').onclick = function () { if (!wsState.busy) modal.classList.remove('open'); };
      modal.querySelector('#v119Search').oninput = function () { wsState.q = this.value; applyFilter(); };
      modal.querySelector('#v119Filter').onchange = function () { wsState.filter = this.value; applyFilter(); };
      modal.querySelector('#v119AddRowBtn').onclick = function () {
        var nr = { _id: Date.now() + Math.random(), v: HEADERS.map(function () { return ''; }), s: 'Error', msg: 'Missing Product Name' };
        wsState.rows.unshift(nr);
        applyFilter();
      };
      modal.querySelector('#v119DelSelBtn').onclick = function () {
        if (!wsState.selected.size) return;
        wsState.rows = wsState.rows.filter(function (r) { return !wsState.selected.has(r._id); });
        wsState.selected.clear();
        applyFilter();
      };
      var raf = 0;
      modal.querySelector('#v119VWrap').onscroll = function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(drawVirtual); };
      modal.querySelector('#v119MapBox').onchange = function (e) {
        if (e.target && e.target.dataset.m != null) {
          wsState.map[+e.target.dataset.m] = +e.target.value;
          rebuildRowsFromMap();
        }
      };
      modal.querySelector('#v119Tbody').onchange = function (e) {
        if (e.target && e.target.dataset.sel != null) {
          var id = Number(e.target.dataset.sel);
          if (e.target.checked) wsState.selected.add(id); else wsState.selected.delete(id);
        }
      };
      modal.querySelector('#v119Tbody').oninput = function (e) {
        if (e.target && e.target.dataset.k != null) {
          var r = wsState.view[+e.target.dataset.k];
          if (!r) return;
          r.v[+e.target.dataset.i] = e.target.value;
          validateRow(r);
          var tr = e.target.closest('tr');
          if (tr && tr.cells[1]) {
            tr.cells[1].className = 'v119-st-' + r.s;
            tr.cells[1].title = r.msg;
            tr.cells[1].textContent = (+e.target.dataset.k + 1) + ' ' + r.s;
          }
          updateCounters();
        }
      };
    }

    modal.classList.add('open');
    showSheetLoading('Opening Import Workspace...', 'Preparing spreadsheet columns & mapping', 0);
    var _openStart = performance.now();
    var _openDur = 680;
    function _stepOpen(now) {
      var p = Math.min(100, Math.round(((now - _openStart) / _openDur) * 100));
      updateSheetLoading('Opening Import Workspace...', p < 55 ? 'Drawing Excel grid & 33 columns...' : (p < 95 ? 'Initializing interactive workspace...' : 'Ready!'), p);
      if (p < 100) requestAnimationFrame(_stepOpen);
      else hideSheetLoading(180);
    }
    requestAnimationFrame(_stepOpen);
  }

  window.__v119 = {
    HEADERS: HEADERS, open: openImportWorkspace, runExport: runExport,
    renderDashboard: renderDashboard, buildProdIndex: buildProdIndex,
    matchScore: matchScore, validateRow: validateRow, state: wsState,
    parseFileInWorker: parseFileInWorker, commitImport: commitImport,
    makeCsvBlob: makeCsvBlob, productToRowArray: productToRowArray
  };

  // Refresh sync strip in-place (never wipe active export progress bar!)
  addEventListener('vbk:cloud-status', function (ev) {
    var st = (ev && ev.detail) || window.__vbkCloudStatus || {};
    var txtEl = document.getElementById('v119SyncTxt');
    var dotEl = document.getElementById('v119SyncDot');
    var cntEl = document.getElementById('v119ProdCount');
    if (txtEl) txtEl.textContent = st.message || (navigator.onLine ? 'Online · Direct Supabase Sync' : 'Offline · Connect to internet');
    if (dotEl) dotEl.className = 'v119-dot ' + (st.state === 'syncing' ? 'syncing' : st.state === 'error' ? 'error' : (st.state === 'offline' || !navigator.onLine) ? 'offline' : '');
    if (cntEl && window.currentUser && Array.isArray(window.currentUser.products)) {
      cntEl.textContent = window.currentUser.products.length.toLocaleString('en-IN') + ' Total Stocks';
    }
  });
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('#advModeTab_scan') : null;
    if (b) setTimeout(renderDashboard, 30);
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderDashboard);
  else renderDashboard();
})();
