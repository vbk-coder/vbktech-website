/* VBK External Devices — unified honest status + connection logic.
   Devices: external camera, QR scanner, printer, payment machine (sandbox),
   external mic, barcode scanner machine (+ weighing scale row).
   Rules: green Connected ONLY from a live signal (live GATT, granted USB/HID/
   Serial device, selected media device present, remote QR session, wedge
   burst seen this session). Saved/paired-in-past state is shown as
   "Not Connected — reconnect", never fake green. Unsupported browser APIs
   (iOS: no WebUSB/WebBluetooth/WebSerial) show guidance, not fake status.
   Pure logic is exported for Node simulation tests (module.exports). */
(function (root) {
  'use strict';

  /* ---------------- pure logic (testable) ---------------- */

  function supportMatrix(nav, ua) {
    nav = nav || {};
    ua = String(ua || '');
    var isIos = /iPhone|iPad|iPod/i.test(ua);
    return {
      isIos: isIos,
      mediaDevices: !!(nav.mediaDevices && nav.mediaDevices.getUserMedia),
      enumerateDevices: !!(nav.mediaDevices && nav.mediaDevices.enumerateDevices),
      bluetooth: !!(nav.bluetooth && nav.bluetooth.requestDevice),
      usb: !!(nav.usb && nav.usb.requestDevice),
      hid: !!(nav.hid && nav.hid.requestDevice),
      serial: !!(nav.serial && nav.serial.requestPort),
      speech: !!(root.SpeechRecognition || root.webkitSpeechRecognition),
      barcodeDetector: typeof root.BarcodeDetector === 'function',
      guidance: isIos
        ? 'iPhone/iPad: WebUSB, Web Bluetooth and Web Serial are not available in Safari. Use camera QR scan, Remote Phone QR pairing, AirPrint/system print, and a Bluetooth HID barcode gun paired in iOS Settings (it types like a keyboard).'
        : 'Use Chrome or Edge on Android/Windows for WebUSB, Web Bluetooth and Web Serial device pairing.'
    };
  }

  var EXTERNAL_RE = /usb|webcam|external|continuity|hdmi|capture|logitech|microsoft.*cam|headset|airpods|bluetooth|wireless|jabra|plantronics|poly|rode|fifine|maono/i;
  var BUILTIN_RE = /facetime|built-?in|integrated|internal|front camera|back camera|rear camera|iphone|ipad|macbook/i;
  function isExternalLabel(label) {
    label = String(label || '');
    if (!label) return false;
    if (EXTERNAL_RE.test(label)) return true;
    if (BUILTIN_RE.test(label)) return false;
    return false;
  }

  /* Classify media devices: selected present = connected; external-looking
     present but not selected = available; built-in only = not external. */
  function classifyMedia(devices, kind, selectedId) {
    var list = (devices || []).filter(function (d) { return d && d.kind === kind && d.deviceId; });
    var selected = null, external = null;
    list.forEach(function (d) {
      if (selectedId && d.deviceId === selectedId) selected = d;
      if (!external && isExternalLabel(d.label)) external = d;
    });
    if (selected) return { state: 'connected', device: selected, list: list, detail: selected.label || 'Selected device' };
    if (external) return { state: 'available', device: external, list: list, detail: (external.label || 'External device') + ' found — select it to use' };
    if (list.length) return { state: 'not', device: null, list: list, detail: 'Built-in only — no external device detected' };
    return { state: 'not', device: null, list: list, detail: 'No device detected (allow permission first)' };
  }

  /* Keyboard-wedge barcode gun detector: rapid burst (inter-key <= maxGapMs)
     ending with Enter/Tab, or long burst with no suffix. Human typing
     (slow gaps) never triggers. feed() returns scanned code or null. */
  function createWedgeDetector(opts) {
    opts = opts || {};
    var maxGap = opts.maxGapMs || 65, minLen = opts.minLen || 4;
    var buf = '', lastAt = 0, startedAt = 0;
    return {
      feed: function (key, ts, inEditable) {
        ts = typeof ts === 'number' ? ts : Date.now();
        if (key === 'Enter' || key === 'Tab') {
          var code = buf; buf = '';
          if (!inEditable && code.length >= minLen && lastAt && (ts - startedAt) <= Math.max(300, code.length * maxGap * 2)) return code;
          return null;
        }
        if (!key || key.length !== 1 || inEditable) { if (inEditable) buf = ''; return null; }
        if (lastAt && ts - lastAt > maxGap) { buf = ''; startedAt = ts; }
        if (!buf) startedAt = ts;
        lastAt = ts; buf += key;
        return null;
      },
      flush: function (ts) { /* no-Enter suffix guns */
        var code = buf; buf = '';
        if (code.length >= 6 && lastAt && ts - lastAt >= 90) return code;
        return null;
      },
      reset: function () { buf = ''; lastAt = 0; }
    };
  }

  function parseQrPayload(text) {
    var t = String(text || '').trim();
    if (!t) return { type: 'invalid', raw: t };
    if (/^upi:\/\/pay\?/i.test(t)) {
      var q = {};
      t.slice(t.indexOf('?') + 1).split('&').forEach(function (kv) {
        var i = kv.indexOf('=');
        if (i > 0) q[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' '));
      });
      return { type: 'upi', raw: t, pa: q.pa || '', pn: q.pn || '', amount: q.am ? Number(q.am) : null, note: q.tn || '', valid: !!q.pa };
    }
    if (/[?&]vbk_extcam=/.test(t)) {
      var m = t.match(/[?&]vbk_extcam=([^&]+)/), mm = t.match(/[?&]mode=([^&]+)/);
      return { type: 'pairing', raw: t, pairId: m ? decodeURIComponent(m[1]) : '', mode: mm ? decodeURIComponent(mm[1]) : '' };
    }
    if (/^https?:\/\//i.test(t)) return { type: 'url', raw: t };
    return { type: 'barcode', raw: t, code: t };
  }

  function buildUpiUri(o) {
    o = o || {};
    if (!o.pa) return '';
    var p = ['pa=' + encodeURIComponent(o.pa), 'pn=' + encodeURIComponent(o.pn || 'VBK Store')];
    if (o.am != null && Number(o.am) > 0) p.push('am=' + encodeURIComponent(Number(o.am).toFixed(2)));
    p.push('cu=INR');
    if (o.tn) p.push('tn=' + encodeURIComponent(o.tn));
    return 'upi://pay?' + p.join('&');
  }

  function gatewayMode(keyId) {
    var k = String(keyId || '');
    if (/rzp_test_|test/i.test(k)) return 'sandbox';
    if (/rzp_live_/i.test(k)) return 'live';
    return k ? 'configured' : 'none';
  }

  /* Sandbox payment state machine. Explicitly test-only: it can never mark a
     real bill paid and carries sandbox:true on every state. */
  function createSandboxPayment(opts) {
    opts = opts || {};
    var state = 'idle';
    var order = { id: opts.orderId || ('SANDBOX-' + Date.now()), amount: Number(opts.amount) || 0, sandbox: true, realCharge: false };
    var allowed = { idle: ['start'], awaiting: ['paid', 'failed', 'expired', 'cancel'], paid: [], failed: ['start'], expired: ['start'], cancel: ['start'] };
    return {
      order: order,
      get state() { return state; },
      send: function (ev) {
        if ((allowed[state] || []).indexOf(ev) === -1) return { ok: false, state: state, sandbox: true, error: 'Invalid transition ' + state + ' -> ' + ev };
        state = ev === 'start' ? 'awaiting' : ev;
        return { ok: true, state: state, sandbox: true, realCharge: false, label: 'SANDBOX TEST — no real money moved' };
      }
    };
  }

  /* ESC/POS receipt bytes (58mm = 32 cols default). */
  function escPosReceiptBytes(sale, shopName, cols) {
    cols = cols || 32;
    sale = sale || {};
    var lines = [];
    lines.push('\x1B\x40');            // init
    lines.push('\x1B\x61\x01');        // center
    lines.push('\x1B\x45\x01' + String(shopName || 'VBK STORE').toUpperCase().slice(0, cols) + '\x1B\x45\x00\n');
    lines.push('\x1B\x61\x00');        // left
    if (sale.id || sale.time) lines.push(String(sale.id || '') + '  ' + String(sale.time || '') + '\n');
    lines.push('-'.repeat(cols) + '\n');
    (sale.items || []).forEach(function (i) {
      var amt = i.customSubtotal != null ? i.customSubtotal : Math.round((Number(i.qty) || 0) * (Number(i.price) || 0));
      var name = String(i.name || '').slice(0, cols - 14).padEnd(cols - 14);
      lines.push(name + ' x' + String(i.qty).padEnd(4) + 'Rs.' + amt + '\n');
    });
    lines.push('-'.repeat(cols) + '\n');
    lines.push('\x1B\x45\x01TOTAL: Rs.' + (sale.total || 0) + (sale.mode ? ' (' + sale.mode + ')' : '') + '\x1B\x45\x00\n');
    lines.push('Thank you! Visit Again!\n\n\n');
    lines.push('\x1D\x56\x00');        // cut (ignored by printers without cutter)
    var text = lines.join('');
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text);
    var arr = new Uint8Array(text.length);
    for (var i = 0; i < text.length; i++) arr[i] = text.charCodeAt(i) & 0xff;
    return arr;
  }
  function chunkBytes(bytes, size) {
    size = size || 100;
    var out = [];
    for (var i = 0; i < bytes.length; i += size) out.push(bytes.slice(i, i + size));
    return out;
  }

  /* Bluetooth thermal printer: connect (or reuse live), find writable
     characteristic, write ESC/POS in chunks. nav injectable for mocks. */
  var PRINTER_SERVICES = ['000018f0-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
    '0000ff00-0000-1000-8000-00805f9b34fb', '49535343-fe7d-4ae5-8fa9-9fafd205e455'];
  function connectBluetoothPrinter(nav, existing) {
    if (existing && existing.gatt && existing.gatt.connected) return Promise.resolve(existing);
    if (!nav || !nav.bluetooth || !nav.bluetooth.requestDevice) {
      return Promise.reject(new Error('Web Bluetooth not supported in this browser. Use Chrome on Android/Windows, or system Print.'));
    }
    return nav.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: PRINTER_SERVICES })
      .then(function (device) {
        return device.gatt.connect().then(function () { return device; });
      });
  }
  function writeToPrinter(device, bytes) {
    return device.gatt.connect().then(function (server) {
      return server.getPrimaryServices();
    }).then(function (services) {
      var chain = Promise.resolve(null);
      services.forEach(function (svc) {
        chain = chain.then(function (found) {
          if (found) return found;
          return svc.getCharacteristics().then(function (chars) {
            return chars.find(function (c) { return c.properties && (c.properties.write || c.properties.writeWithoutResponse); }) || null;
          }).catch(function () { return null; });
        });
      });
      return chain;
    }).then(function (ch) {
      if (!ch) throw new Error('Printer connected, but no writable thermal characteristic found.');
      var chunks = chunkBytes(bytes, ch.properties.writeWithoutResponse ? 100 : 20);
      var seq = Promise.resolve();
      chunks.forEach(function (c) {
        seq = seq.then(function () {
          return (ch.properties.writeWithoutResponse && ch.writeValueWithoutResponse)
            ? ch.writeValueWithoutResponse(c) : ch.writeValue(c);
        });
      });
      return seq.then(function () { return { written: bytes.length, chunks: chunks.length }; });
    });
  }

  /* Serial barcode/scale reader: line-split Uint8Array stream. */
  function readSerialLines(port, onLine, shouldContinue) {
    var reader = port.readable.getReader();
    var dec = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;
    var buf = '';
    function pump() {
      return reader.read().then(function (r) {
        if (r.done) return;
        if (r.value) {
          buf += dec ? dec.decode(r.value, { stream: true }) : String(r.value);
          var parts = buf.split(/[\r\n]+/);
          buf = parts.pop() || '';
          parts.forEach(function (p) { if (p.trim().length >= 3) onLine(p.trim()); });
        }
        if (!shouldContinue || shouldContinue()) return pump();
      });
    }
    return pump().then(function () { return reader; });
  }

  function probeDevices(nav, ctx) {
    nav = nav || {}; ctx = ctx || {};
    var sup = supportMatrix(nav, ctx.ua);
    var out = {};
    function media(kind) {
      if (!sup.enumerateDevices) return Promise.resolve([]);
      return nav.mediaDevices.enumerateDevices().catch(function () { return []; });
    }
    var usbP = (nav.usb && nav.usb.getDevices) ? nav.usb.getDevices().catch(function () { return []; }) : Promise.resolve([]);
    var hidP = (nav.hid && nav.hid.getDevices) ? nav.hid.getDevices().catch(function () { return []; }) : Promise.resolve([]);
    return Promise.all([media('videoinput'), usbP, hidP]).then(function (r) {
      var devs = r[0] || [], usbs = r[1] || [], hids = r[2] || [];
      var cam = classifyMedia(devs, 'videoinput', ctx.selectedCameraId);
      var mic = classifyMedia(devs, 'audioinput', ctx.selectedMicId);
      out.ext_camera = ctx.remoteConnected
        ? { state: 'connected', detail: 'Remote phone (QR pairing) live', method: 'QR pairing' }
        : { state: sup.mediaDevices ? cam.state : 'unsupported', detail: cam.detail, method: 'USB webcam / Remote QR', list: cam.list };
      out.ext_mic = { state: sup.mediaDevices ? mic.state : 'unsupported', detail: mic.detail + (sup.speech ? '' : ' · Voice recognition not in this browser'), method: 'USB/BT mic (system) + selection', list: mic.list };
      out.qr_scanner = {
        state: (sup.barcodeDetector || sup.mediaDevices) ? 'ready' : 'unsupported',
        detail: sup.barcodeDetector ? 'Camera QR + BarcodeDetector ready' : (sup.mediaDevices ? 'Camera QR ready (software decoder)' : 'No camera API in this browser'),
        method: 'Camera / external cam'
      };
      var gunUsb = usbs.concat(hids).find(function (d) { return /bar|scan/i.test(d.productName || ''); });
      out.barcode_machine = ctx.serialConnected
        ? { state: 'connected', detail: 'USB Serial COM scanner live', method: 'Web Serial' }
        : gunUsb ? { state: 'connected', detail: gunUsb.productName, method: 'USB/HID' }
        : ctx.wedgeSeen ? { state: 'connected', detail: 'HID gun scan received this session', method: 'Keyboard wedge' }
        : { state: 'not', detail: 'Plug USB gun or pair BT gun in HID mode, then scan once', method: 'Keyboard wedge / Serial' };
      var prnUsb = usbs.find(function (d) { return /print|thermal|pos|epson|tvs/i.test(d.productName || ''); });
      out.printer = (ctx.btPrinterLive)
        ? { state: 'connected', detail: ctx.btPrinterName || 'Bluetooth printer live', method: 'Web Bluetooth ESC/POS' }
        : prnUsb ? { state: 'connected', detail: prnUsb.productName, method: 'WebUSB granted' }
        : { state: sup.bluetooth || sup.usb ? 'not' : 'unsupported', detail: sup.bluetooth ? 'Tap BT Print / Connect to pair' : 'Use system Print (AirPrint/Wi-Fi)', method: 'Web Bluetooth / system print' };
      var gm = gatewayMode(ctx.gatewayKeyId);
      out.payment_machine = gm === 'sandbox'
        ? { state: 'sandbox', detail: 'SANDBOX gateway key configured — test only, no real charge', method: 'Gateway sandbox' }
        : gm === 'live' ? { state: 'configured', detail: 'LIVE gateway key configured — real money', method: 'Gateway live' }
        : ctx.shopUpiId ? { state: 'configured', detail: 'UPI QR ready: ' + ctx.shopUpiId + ' (verify on soundbox, tap Paid)', method: 'Dynamic UPI QR' }
        : { state: 'not', detail: 'Set Shop UPI ID or gateway key; card terminal needs provider SDK', method: 'UPI QR / gateway' };
      out.weighing_scale = ctx.scaleConnected
        ? { state: 'connected', detail: 'Scale live', method: 'Web Bluetooth / Serial' }
        : { state: sup.bluetooth || sup.serial ? 'not' : 'unsupported', detail: 'Connect from Loose Weight scale pill', method: 'Web Bluetooth / Serial' };
      out._support = sup;
      return out;
    });
  }

  var api = {
    supportMatrix: supportMatrix, isExternalLabel: isExternalLabel, classifyMedia: classifyMedia,
    createWedgeDetector: createWedgeDetector, parseQrPayload: parseQrPayload, buildUpiUri: buildUpiUri,
    gatewayMode: gatewayMode, createSandboxPayment: createSandboxPayment,
    escPosReceiptBytes: escPosReceiptBytes, chunkBytes: chunkBytes,
    connectBluetoothPrinter: connectBluetoothPrinter, writeToPrinter: writeToPrinter,
    readSerialLines: readSerialLines, probeDevices: probeDevices, PRINTER_SERVICES: PRINTER_SERVICES
  };
  root.VBKDevices = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  /* ---------------- browser UI layer ---------------- */
  if (typeof document === 'undefined' || !document.addEventListener) return;
  if (root.__vbkDevicesInit) return;
  root.__vbkDevicesInit = true;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hwState() {
    try {
      if (typeof getHwState === 'function') return getHwState();
      if (root.currentUser) { root.currentUser.hardwareConnections = root.currentUser.hardwareConnections || {}; return root.currentUser.hardwareConnections; }
    } catch (_) {}
    return {};
  }
  var LABELS = {
    ext_camera: '📸 External Camera', qr_scanner: '🔳 Camera QR', printer: '🧾 Printer',
    payment_machine: '💳 Payment Machine', ext_mic: '🎙️ External Mic',
    barcode_machine: '🔫 Barcode Scanner Machine', weighing_scale: '⚖️ Weighing Scale'
  };
  var STATE_UI = {
    connected: ['🟢 Connected', '#34d399'], ready: ['🟢 Ready', '#34d399'],
    available: ['🟡 Found — select to use', '#fbbf24'], configured: ['🟡 Configured', '#fbbf24'],
    sandbox: ['🧪 SANDBOX (test only)', '#38bdf8'], not: ['⚪ Not Connected', '#94a3b8'],
    unsupported: ['⚪ Not Supported here', '#94a3b8']
  };

  function ctxNow() {
    var u = root.currentUser || {};
    var bt = root._vbkBtPrinterLive;
    return {
      ua: navigator.userAgent,
      selectedCameraId: root._vbkSelectedCameraDeviceId || '',
      selectedMicId: root._vbkSelectedMicDeviceId || '',
      remoteConnected: !!root._vbkExtCamRemoteConnected,
      serialConnected: !!(root._vbkHardwareBarcodeMachine && root._vbkHardwareBarcodeMachine.serialConnected),
      wedgeSeen: !!root.__vbkWedgeSeen,
      btPrinterLive: !!(bt && bt.gatt && bt.gatt.connected),
      btPrinterName: bt && bt.name,
      gatewayKeyId: u.byokPaymentGateway && u.byokPaymentGateway.keyId,
      shopUpiId: u.shopUpiId || '',
      scaleConnected: !!root._looseScaleConn
    };
  }

  var lastProbe = null;
  function refresh() {
    return probeDevices(navigator, ctxNow()).then(function (p) {
      lastProbe = p;
      root._vbkDeviceProbe = p;
      /* Correct the older probe's fake positives (built-in cam/mic, any
         serial port, saved state) so Hardware Hub badges stay honest. */
      if (root._vbkLiveHwProbe) {
        var map = { ext_camera: 'ext_camera', ext_mic: 'ext_mic', barcode_machine: 'barcode_machine', thermal_printer: 'printer' };
        Object.keys(map).forEach(function (k) {
          if (root._vbkLiveHwProbe[k]) root._vbkLiveHwProbe[k].connected = p[map[k]].state === 'connected';
        });
        if (root._vbkLiveHwProbe.upi_terminal) root._vbkLiveHwProbe.upi_terminal.connected = false;
        if (root._vbkLiveHwProbe.weighing_scale) root._vbkLiveHwProbe.weighing_scale.connected = p.weighing_scale.state === 'connected';
      }
      renderSummary(p);
      renderPills(p);
      updateReceiptBadges(p);
      return p;
    }).catch(function () { return lastProbe; });
  }
  root.vbkRefreshDevices = refresh;

  function pillHtml(id, p) {
    var s = p[id]; if (!s || s.state !== 'connected') return ''; /* indication only after live connect; no space before */
    var ui = STATE_UI[s.state] || STATE_UI.not;
    return '<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;border:1px solid ' + ui[1] + '66;background:' + ui[1] + '22;color:' + ui[1] + ';font-size:10px;font-weight:800">' + LABELS[id] + ': ' + ui[0] + '</span>';
  }
  function ensurePill(hostSel, elId, ids, p) {
    var host = document.querySelector(hostSel);
    if (!host) return;
    var el = document.getElementById(elId);
    if (!el) {
      el = document.createElement('div');
      el.id = elId;
      el.style.cssText = 'display:none;flex-wrap:wrap;gap:6px;margin:6px 0';
      host.prepend(el);
    }
    var html = ids.map(function (id) { return pillHtml(id, p); }).join('');
    el.style.display = html ? 'flex' : 'none';
    el.style.margin = html ? '6px 0' : '0';
    if (el.__vbkPillSig !== html) { el.__vbkPillSig = html; el.innerHTML = html; }
  }
  function renderPills(p) {
    ensurePill('#vbkBarcodeModal > div, #vbkBarcodeModal .p-3', 'vbkDevPillsBarcode', ['barcode_machine', 'qr_scanner', 'ext_camera'], p);
    ensurePill('#vbkPhotoBillingModal .space-y-3, #vbkPhotoBillingModal > div', 'vbkDevPillsPhoto', ['ext_camera', 'qr_scanner'], p);
    ensurePill('#vbkFullBillingAiModal .vbk-fs-ai-studio-top, #fsBillingAiModal > div', 'vbkDevPillsVoice', ['ext_mic'], p);
  }
  function updateReceiptBadges(p) {
    var upiEl = document.getElementById('recHwUpiBadge');
    var prnEl = document.getElementById('recHwPrnBadge');
    if (upiEl) {
      var s = p.payment_machine;
      upiEl.textContent = s.state === 'sandbox' ? '🧪 Payment: SANDBOX test only'
        : s.state === 'configured' ? '🟡 UPI QR Ready (verify & tap Paid)'
        : '⚪ UPI Machine: Not Connected';
    }
    if (upiEl) upiEl.style.display = (p.payment_machine.state === 'sandbox' || p.payment_machine.state === 'configured') ? '' : 'none';
    if (prnEl) { prnEl.style.display = p.printer.state === 'connected' ? '' : 'none'; prnEl.textContent = '🟢 Printer: Connected'; }
  }
  /* Receipt badges must reflect live probe, not saved state. */
  var _origRecHw = root.refreshReceiptHwStatus;
  root.refreshReceiptHwStatus = function () {
    if (lastProbe) updateReceiptBadges(lastProbe);
    refresh();
  };

  function selectHtml(kind, list, selectedId) {
    if (!list || !list.length) return '<div style="font-size:10px;color:#94a3b8">No devices listed yet — allow camera/mic permission, then Refresh.</div>';
    return '<select data-vbk-dev-select="' + kind + '" style="width:100%;padding:6px;border-radius:8px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;font-size:11px;font-weight:700">' +
      '<option value="">Auto (built-in / system default)</option>' +
      list.map(function (d, i) {
        return '<option value="' + esc(d.deviceId) + '"' + (d.deviceId === selectedId ? ' selected' : '') + '>' + esc(d.label || ((kind === 'videoinput' ? 'Camera ' : 'Microphone ') + (i + 1))) + (isExternalLabel(d.label) ? ' (external)' : '') + '</option>';
      }).join('') + '</select>';
  }

  function renderSummary(p) {
    var panel = document.getElementById('leftHubToolPanel');
    if (!panel || !panel.innerHTML || panel.innerHTML.indexOf('Hardware Hub') === -1 && panel.innerHTML.indexOf('ஹார்டுவேர்') === -1) {
      var old = document.getElementById('vbkDevicesSummary');
      if (old && (!panel || !panel.contains(old))) old.remove();
      if (!panel) return;
      if (panel.innerHTML.indexOf('Store Hardware') === -1) return;
    }
    var el = document.getElementById('vbkDevicesSummary');
    if (!el) {
      el = document.createElement('div');
      el.id = 'vbkDevicesSummary';
      panel.prepend(el);
    }
    var rows = Object.keys(LABELS).map(function (id) {
      var s = p[id]; var ui = STATE_UI[s.state] || STATE_UI.not;
      return '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 8px;border:1px solid #ffffff1a;border-radius:10px;background:#ffffff08">' +
        '<div style="min-width:0"><div style="font-size:11px;font-weight:800;color:#fff">' + LABELS[id] + '</div>' +
        '<div style="font-size:9.5px;color:#94a3b8">' + esc(s.method) + ' · ' + esc(s.detail) + '</div></div>' +
        '<span style="font-size:10px;font-weight:900;color:' + ui[1] + ';white-space:nowrap">' + ui[0] + '</span></div>';
    }).join('');
    el.innerHTML =
      '<div style="border:1px solid #f59e0b55;border-radius:14px;padding:10px;background:#f59e0b0d;margin-bottom:10px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
      '<b style="color:#fde68a;font-size:12px">🔌 External Devices — Live Status</b>' +
      '<button type="button" id="vbkDevRefreshBtn" style="padding:4px 10px;border-radius:8px;background:#f59e0b;color:#111827;font-size:10px;font-weight:900;border:0">↻ Refresh</button></div>' +
      '<div style="display:grid;gap:6px;margin-top:8px">' + rows + '</div>' +
      '<div style="margin-top:8px;display:grid;gap:6px">' +
      '<button type="button" id="vbkDevAllowBtn" style="padding:6px 12px;border-radius:8px;background:#334155;color:#e2e8f0;font-size:11px;font-weight:900;border:1px solid #475569">📷🎙️ Allow Camera/Mic &amp; List Devices</button>' +
      '<label style="font-size:10px;font-weight:800;color:#cbd5e1">External Camera selection' + selectHtml('videoinput', p.ext_camera.list, root._vbkSelectedCameraDeviceId) + '</label>' +
      '<label style="font-size:10px;font-weight:800;color:#cbd5e1">External Mic selection' + selectHtml('audioinput', p.ext_mic.list, root._vbkSelectedMicDeviceId) + '</label></div>' +
      '<div style="margin-top:8px;border:1px dashed #38bdf866;border-radius:10px;padding:8px;background:#38bdf80d">' +
      '<b style="color:#7dd3fc;font-size:11px">🧪 Sandbox Payment Test</b>' +
      '<div style="font-size:10px;color:#cbd5e1;margin:4px 0">Test flow only — no real money, bill will NOT be marked paid.</div>' +
      '<button type="button" id="vbkSandboxPayBtn" style="padding:6px 12px;border-radius:8px;background:#0284c7;color:#fff;font-size:11px;font-weight:900;border:0">Run Sandbox Payment ₹1 Test</button>' +
      '<div id="vbkSandboxPayOut" style="font-size:10.5px;font-weight:800;color:#7dd3fc;margin-top:6px"></div></div>' +
      '<div style="font-size:9.5px;color:#94a3b8;margin-top:8px;line-height:1.5">' + esc(p._support.guidance) + '</div></div>';
    var rb = document.getElementById('vbkDevRefreshBtn');
    if (rb) rb.onclick = function () { refresh(); };
    var ab = document.getElementById('vbkDevAllowBtn');
    if (ab) ab.onclick = function () {
      ab.textContent = 'Requesting permission…';
      var jobs = [];
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        jobs.push(navigator.mediaDevices.getUserMedia({ video: true }).then(function (st) { st.getTracks().forEach(function (t) { t.stop(); }); }).catch(function () {}));
        jobs.push(navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) { st.getTracks().forEach(function (t) { t.stop(); }); }).catch(function () {}));
      }
      Promise.all(jobs).then(function () { refresh(); });
    };
    el.querySelectorAll('[data-vbk-dev-select]').forEach(function (sel) {
      sel.onchange = function () {
        var kind = sel.getAttribute('data-vbk-dev-select');
        var label = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].textContent : '';
        if (kind === 'videoinput') {
          root._vbkSelectedCameraDeviceId = sel.value;
          root._vbkSelectedCameraLabel = label;
          if (typeof root.vbkRefreshExtCamBadges === 'function') root.vbkRefreshExtCamBadges();
        } else {
          root._vbkSelectedMicDeviceId = sel.value;
        }
        var st = hwState();
        var key = kind === 'videoinput' ? 'ext_camera' : 'ext_mic';
        if (sel.value) st[key] = { connected: true, via: label, deviceId: sel.value, connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
        else delete st[key];
        if (typeof root.saveUser === 'function') root.saveUser();
        refresh();
      };
    });
    var sb = document.getElementById('vbkSandboxPayBtn');
    if (sb) sb.onclick = function () {
      var out = document.getElementById('vbkSandboxPayOut');
      var pay = createSandboxPayment({ amount: 1 });
      out.textContent = '🧪 SANDBOX: creating test order ' + pay.order.id + ' …';
      pay.send('start');
      setTimeout(function () {
        var r = pay.send('paid');
        out.textContent = '🧪 SANDBOX ' + r.state.toUpperCase() + ' — ' + r.label + '. Bill NOT marked paid.';
      }, 700);
    };
  }

  /* Wedge gun passive detection -> honest connected signal (no duplicate emit;
     app-13 handler still does the actual scan add). */
  var wedge = createWedgeDetector({});
  var wedgeTimer = null;
  document.addEventListener('keydown', function (ev) {
    if (!ev.isTrusted || ev.ctrlKey || ev.altKey || ev.metaKey) return;
    var ae = document.activeElement;
    var editable = !!(ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT' || ae.isContentEditable));
    var code = wedge.feed(ev.key, Date.now(), editable);
    clearTimeout(wedgeTimer);
    wedgeTimer = setTimeout(function () {
      var c = wedge.flush(Date.now());
      if (c) markWedge(c);
    }, 120);
    if (code) markWedge(code);
  }, true);
  function markWedge(code) {
    if (!root.__vbkWedgeSeen) {
      root.__vbkWedgeSeen = code;
      var st = hwState();
      st.barcode_machine = { connected: true, via: 'HID Barcode Gun (scan received)', connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
      refresh();
    }
  }

  /* QR payload guard: a scanned UPI QR / pairing QR must not become a cart
     product via the unknown-barcode path. */
  var _origScan = root.handleScannedBarcodeValue;
  if (typeof _origScan === 'function' && !_origScan.__vbkDevWrapped) {
    var wrapped = function (raw) {
      var parsed = parseQrPayload(raw);
      if (parsed.type === 'upi') {
        var msg = parsed.valid
          ? '💳 UPI QR scanned: ' + parsed.pa + (parsed.amount ? ' · ₹' + parsed.amount : '') + '. This is a payment QR, not a product — use Go to Bill → UPI to collect.'
          : '⚠️ Invalid UPI QR (no payee ID). Not added to cart.';
        if (typeof root.showBillingAiToast === 'function') root.showBillingAiToast(msg, true); else alert(msg);
        return;
      }
      if (parsed.type === 'pairing') {
        var m2 = '📱 External device pairing QR (' + (parsed.mode || 'device') + '). Open Ext Cam connect on the main device and scan with the second phone.';
        if (typeof root.showBillingAiToast === 'function') root.showBillingAiToast(m2, true); else alert(m2);
        return;
      }
      return _origScan.apply(this, arguments);
    };
    wrapped.__vbkDevWrapped = true;
    root.handleScannedBarcodeValue = wrapped;
  }

  /* BT thermal print: reuse live device, ESC/POS builder, honest state. */
  root.printBluetoothThermalReceipt = function () {
    var sale = root.lastGeneratedSaleObj || (root.currentUser && root.currentUser.sales && root.currentUser.sales[0]);
    if (!sale) { alert('No bill to print.'); return Promise.resolve(false); }
    var shop = (root.currentUser && root.currentUser.shopName) || 'VBK STORE';
    var bytes = escPosReceiptBytes(sale, shop, 32);
    return connectBluetoothPrinter(navigator, root._vbkBtPrinterLive).then(function (device) {
      root._vbkBtPrinterLive = device;
      if (device.addEventListener && !device.__vbkDevDisc) {
        device.__vbkDevDisc = true;
        device.addEventListener('gattserverdisconnected', function () {
          var st = hwState(); delete st.thermal_printer;
          refresh();
        });
      }
      return writeToPrinter(device, bytes).then(function () {
        var st = hwState();
        st.thermal_printer = { connected: true, via: 'Bluetooth (' + (device.name || 'Thermal Printer') + ')', connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
        if (typeof root.saveUser === 'function') root.saveUser();
        refresh();
        alert('✅ Sent to Bluetooth Thermal Printer!');
        return true;
      });
    }).catch(function (err) {
      if (err && err.name === 'NotFoundError') return false; // user cancelled picker
      if (confirm(((err && err.message) || 'Bluetooth printer could not connect.') + '\nOpen standard print instead?')) root.print();
      refresh();
      return false;
    });
  };

  /* Real disconnect behind the existing Hardware Hub Disconnect button:
     drop live GATT / serial / scale / remote session, not just saved state. */
  var _origDisconnectHw = root.disconnectHardwareDevice;
  root.disconnectHardwareDevice = function (devId) {
    try {
      if ((devId === 'thermal_printer' || devId === 'std_printer') && root._vbkBtPrinterLive && root._vbkBtPrinterLive.gatt && root._vbkBtPrinterLive.gatt.connected) {
        root._vbkBtPrinterLive.gatt.disconnect();
      }
      if (devId === 'barcode_machine' && typeof root.disconnectVbkSerialBarcodeMachine === 'function') root.disconnectVbkSerialBarcodeMachine();
      if (devId === 'weighing_scale' && root._looseScaleConn) {
        var sc = root._looseScaleConn; root._looseScaleConn = null;
        try { if (sc.device && sc.device.gatt && sc.device.gatt.connected) sc.device.gatt.disconnect(); } catch (_) {}
        try { if (sc.reader) sc.reader.cancel(); } catch (_) {}
        try { if (sc.port) sc.port.close(); } catch (_) {}
      }
      if ((devId === 'ext_camera' || devId === 'ext_mic') && root._vbkExtCamRemoteConnected && typeof root.disconnectExternalDevice === 'function') root.disconnectExternalDevice();
      if (devId === 'barcode_machine') root.__vbkWedgeSeen = null;
    } catch (_) {}
    if (typeof _origDisconnectHw === 'function') _origDisconnectHw(devId);
    setTimeout(refresh, 150);
  };

  /* Reconnect / hot-plug refresh */
  try {
    if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', function () { refresh(); });
    }
    ['usb', 'hid', 'serial'].forEach(function (k) {
      if (navigator[k] && navigator[k].addEventListener) {
        navigator[k].addEventListener('connect', function () { refresh(); });
        navigator[k].addEventListener('disconnect', function () { refresh(); });
      }
    });
  } catch (_) {}

  /* Inject summary when Hardware Hub renders; keep pills fresh. */
  var panelObs = null;
  function watchPanel() {
    var panel = document.getElementById('leftHubToolPanel');
    if (!panel || panelObs) return;
    panelObs = new MutationObserver(function () {
      if (panel.innerHTML.indexOf('Store Hardware') !== -1 && !document.getElementById('vbkDevicesSummary')) {
        if (lastProbe) renderSummary(lastProbe); else refresh();
      }
    });
    panelObs.observe(panel, { childList: true });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { watchPanel(); refresh(); });
  } else { watchPanel(); refresh(); }
})(typeof window !== 'undefined' ? window : globalThis);
