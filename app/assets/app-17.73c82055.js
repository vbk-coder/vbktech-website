
        (function () {
            window._vbkSelectedCameraDeviceId = window._vbkSelectedCameraDeviceId || '';
            window._vbkExtCamPairId = window._vbkExtCamPairId || '';
            window._vbkExtCamCaller = 'photo';
            let extCamChannel = null;
            let extCamBroadcast = null;
            let remoteStream = null;

            // --- Pure-JS ISO/IEC 18004 Byte-Mode QR SVG Generator (V3-L / V5-L / V6-L) ---
            function qrGenerateMatrix(text) {
                const bytes = Array.from(new TextEncoder().encode(String(text || '')));
                const specs = [
                    { ver: 3, size: 29, align: [6, 22], dataCap: 55, blocks: 1, dpb: 55, eccpb: 15 },
                    { ver: 5, size: 37, align: [6, 30], dataCap: 108, blocks: 1, dpb: 108, eccpb: 26 },
                    { ver: 6, size: 41, align: [6, 34], dataCap: 136, blocks: 2, dpb: 68, eccpb: 18 }
                ];
                const spec = specs.find(s => bytes.length + 2 <= s.dataCap) || specs[specs.length - 1];
                const rawBytes = bytes.slice(0, spec.dataCap - 2);

                const bits = [];
                const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
                pushBits(0b0100, 4);
                pushBits(rawBytes.length, 8);
                rawBytes.forEach(b => pushBits(b, 8));
                pushBits(0, Math.min(4, spec.dataCap * 8 - bits.length));
                while (bits.length % 8 !== 0) bits.push(0);
                const codewords = [];
                for (let i = 0; i < bits.length; i += 8) {
                    let v = 0; for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j]; codewords.push(v);
                }
                for (let pad = 0; codewords.length < spec.dataCap; pad++) codewords.push(pad % 2 === 0 ? 0xEC : 0x11);

                // GF(256) math for Reed-Solomon ECC
                const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
                for (let i = 0, x = 1; i < 255; i++) {
                    EXP[i] = EXP[i + 255] = x; LOG[x] = i;
                    x <<= 1; if (x & 0x100) x ^= 0x11D;
                }
                const gfMul = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;
                const rsGenPoly = (deg) => {
                    let g = [1];
                    for (let i = 0; i < deg; i++) {
                        const ng = new Array(g.length + 1).fill(0);
                        for (let j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= gfMul(g[j], EXP[i]); }
                        g = ng;
                    }
                    return g;
                };
                const rsCompute = (data, eccLen) => {
                    const gen = rsGenPoly(eccLen);
                    const msg = data.concat(new Array(eccLen).fill(0));
                    for (let i = 0; i < data.length; i++) {
                        const factor = msg[i];
                        if (factor) for (let j = 0; j < gen.length; j++) msg[i + j] ^= gfMul(gen[j], factor);
                    }
                    return msg.slice(data.length);
                };

                const dBlocks = [], eBlocks = [];
                for (let b = 0; b < spec.blocks; b++) {
                    const chunk = codewords.slice(b * spec.dpb, (b + 1) * spec.dpb);
                    dBlocks.push(chunk);
                    eBlocks.push(rsCompute(chunk, spec.eccpb));
                }
                const interleaved = [];
                for (let i = 0; i < spec.dpb; i++) for (let b = 0; b < spec.blocks; b++) interleaved.push(dBlocks[b][i]);
                for (let i = 0; i < spec.eccpb; i++) for (let b = 0; b < spec.blocks; b++) interleaved.push(eBlocks[b][i]);

                const streamBits = [];
                interleaved.forEach(cw => { for (let i = 7; i >= 0; i--) streamBits.push((cw >> i) & 1); });

                const N = spec.size;
                const mat = Array.from({ length: N }, () => new Int8Array(N).fill(-1));
                const func = Array.from({ length: N }, () => new Uint8Array(N));

                const setFunc = (r, c, v) => { if (r >= 0 && r < N && c >= 0 && c < N) { mat[r][c] = v ? 1 : 0; func[r][c] = 1; } };
                const drawFinder = (r0, c0) => {
                    for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
                        const rr = r0 + dr, cc = c0 + dc;
                        if (rr < 0 || rr >= N || cc < 0 || cc >= N) continue;
                        const on = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
                        setFunc(rr, cc, on ? 1 : 0);
                    }
                };
                drawFinder(0, 0); drawFinder(0, N - 7); drawFinder(N - 7, 0);
                for (let i = 8; i < N - 8; i++) { setFunc(6, i, i % 2 === 0 ? 1 : 0); setFunc(i, 6, i % 2 === 0 ? 1 : 0); }
                const ac = spec.align[spec.align.length - 1];
                for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
                    const on = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
                    setFunc(ac + dr, ac + dc, on ? 1 : 0);
                }
                setFunc(4 * spec.ver + 9, 8, 1);
                for (let i = 0; i < 9; i++) { if (i !== 6) { if (!func[8][i]) setFunc(8, i, 0); if (!func[i][8]) setFunc(i, 8, 0); } }
                for (let i = N - 8; i < N; i++) { if (!func[8][i]) setFunc(8, i, 0); }
                for (let i = N - 7; i < N; i++) { if (!func[i][8]) setFunc(i, 8, 0); }

                let bIdx = 0;
                for (let col = N - 1; col >= 1; col -= 2) {
                    if (col === 6) col--;
                    const up = ((col + (col < 6 ? 1 : 0)) % 4) === 0 || (col > 6 && ((N - 1 - col) % 4) === 0);
                    for (let step = 0; step < N; step++) {
                        const r = (((N - 1 - col - (col < 6 ? 1 : 0)) >> 1) % 2 === 0) ? (N - 1 - step) : step;
                        for (let dc = 0; dc < 2; dc++) {
                            const c = col - dc;
                            if (!func[r][c]) { mat[r][c] = bIdx < streamBits.length ? streamBits[bIdx++] : 0; }
                        }
                    }
                }

                // Mask pattern 0 ((r + c) % 2 === 0) & Level L format info (111011111000100)
                for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
                    if (!func[r][c] && ((r + c) % 2 === 0)) mat[r][c] ^= 1;
                }
                const fmtBits = '111011111000100';
                const fCoords1 = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]];
                const fCoords2 = [[N - 1, 8], [N - 2, 8], [N - 3, 8], [N - 4, 8], [N - 5, 8], [N - 6, 8], [N - 7, 8], [8, N - 8], [8, N - 7], [8, N - 6], [8, N - 5], [8, N - 4], [8, N - 3], [8, N - 2], [8, N - 1]];
                for (let i = 0; i < 15; i++) {
                    const bit = Number(fmtBits[i]);
                    mat[fCoords1[i][0]][fCoords1[i][1]] = bit;
                    mat[fCoords2[i][0]][fCoords2[i][1]] = bit;
                }
                return mat;
            }

            window.vbkRenderQrSvg = function (text) {
                const mat = qrGenerateMatrix(text);
                const N = mat.length, pad = 2, vb = N + pad * 2;
                let d = '';
                for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
                    if (mat[r][c] === 1) d += `M${c + pad},${r + pad}h1v1h-1z`;
                }
                return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb} ${vb}" width="128" height="128" shape-rendering="crispEdges"><rect width="${vb}" height="${vb}" fill="#ffffff"/><path d="${d}" fill="#0f172a"/></svg>`;
            };

            function getExtPairId() {
                if (!/^ext_[0-9a-f]{32}$/.test(window._vbkExtCamPairId || '')) {
                    let saved = sessionStorage.getItem('vbk_extcam_pair_id') || '';
                    if (!/^ext_[0-9a-f]{32}$/.test(saved)) {
                        const b = new Uint8Array(16);
                        crypto.getRandomValues(b);
                        saved = 'ext_' + Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
                        sessionStorage.setItem('vbk_extcam_pair_id', saved);
                    }
                    window._vbkExtCamPairId = saved;
                }
                return window._vbkExtCamPairId;
            }

            const VBK_DEFAULT_PUBLIC_PAIR_BASE = 'https://vbktech.in/remote.html';
            function getExtCamBaseUrl() {
                const custom = String(localStorage.getItem('vbk_extcam_public_base') || '').trim();
                if (custom && /^https:\/\//i.test(custom)) {
                    // Auto-upgrade legacy bare https://vbktech.in/ override to /remote.html so QR always opens the app remote!
                    if (/^https:\/\/vbktech\.in\/?$/i.test(custom)) return VBK_DEFAULT_PUBLIC_PAIR_BASE;
                    return custom;
                }
                const host = String(location.hostname || '').toLowerCase();
                const proto = String(location.protocol || '').toLowerCase();
                const isPrivateOrLocal = proto === 'file:' || proto === 'capacitor:' || proto === 'ionic:'
                    || /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/.test(host);
                if (isPrivateOrLocal) return VBK_DEFAULT_PUBLIC_PAIR_BASE;
                return window.location.href.split('?')[0].split('#')[0];
            }
            window.saveExtCamPublicBase = function (val) {
                const clean = String(val || '').trim();
                if (!clean) {
                    try { localStorage.removeItem('vbk_extcam_public_base'); } catch (_) { }
                } else if (/^https:\/\//i.test(clean)) {
                    const normalized = /^https:\/\/vbktech\.in\/?$/i.test(clean) ? VBK_DEFAULT_PUBLIC_PAIR_BASE : clean;
                    try { localStorage.setItem('vbk_extcam_public_base', normalized); } catch (_) { }
                } else {
                    alert('Please enter a valid https:// URL (e.g. https://vbktech.in/remote.html).');
                    return;
                }
                const pairUrl = buildExtCamPairingUrl();
                const urlInp = document.getElementById('extCamPairUrlInp');
                const qrBox = document.getElementById('extCamQrBox');
                if (urlInp) urlInp.value = pairUrl;
                if (qrBox) qrBox.innerHTML = window.vbkRenderQrSvg(pairUrl);
            };
            function getExtPairPin() {
                if (!window._vbkExtPairPin || Date.now() > (window._vbkExtPairExp || 0)) {
                    window._vbkExtPairPin = String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000));
                    window._vbkExtPairExp = Date.now() + 15 * 60 * 1000; // 15-min security expiry!
                }
                return { pin: window._vbkExtPairPin, exp: window._vbkExtPairExp };
            }
            window.getExtPairPin = getExtPairPin;
            function buildExtCamPairingUrl() {
                const base = getExtCamBaseUrl();
                const sep = base.includes('?') ? '&' : '?';
                const mode = encodeURIComponent(window._vbkExtCamCaller || 'photo');
                const sec = getExtPairPin();
                return `${base}${sep}vbk_extcam=${encodeURIComponent(getExtPairId())}&mode=${mode}&pin=${sec.pin}&exp=${sec.exp}`;
            }

            function sendHostReply(pairId, payload) {
                try {
                    if (extCamBroadcast) extCamBroadcast.postMessage(payload);
                } catch (_) { }
                try {
                    if (extCamChannel) extCamChannel.send({ type: 'broadcast', event: 'ext_host_reply', payload });
                } catch (_) { }
            }
            window.disconnectExternalDevice = function () {
                const pairId = getExtPairId();
                sendHostReply(pairId, { type: 'disconnect', ts: Date.now() });
                window._vbkExtCamRemoteConnected = false;
                document.getElementById('vbkExtCamLiveBanner')?.classList.add('hidden');
                const badgeEl = document.getElementById('extCamSyncBadge');
                if (badgeEl) badgeEl.textContent = 'Live Sync Ready';
                const statusEl = document.getElementById('extCamSyncStatus');
                if (statusEl) statusEl.textContent = 'Disconnected. Scan QR to connect again.';
                if (typeof showBillingAiToast === 'function') showBillingAiToast('External device disconnected.', true);
            };

            function ensureHostSyncListener() {
                const pairId = getExtPairId();
                const statusEl = document.getElementById('extCamSyncStatus');
                const showExtCamLiveToast = (msg) => {
                    const b = document.getElementById('vbkExtCamLiveBanner');
                    const t = document.getElementById('vbkExtCamLiveTxt');
                    if (b) b.classList.remove('hidden');
                    if (t) t.textContent = msg;
                    if (typeof showBillingAiToast === 'function') showBillingAiToast(msg, true);
                };
                const modeLabelOf = (m) => m === 'voice' ? 'Voice AI' : (m === 'photo' ? 'Photo AI' : 'Barcode');
                const cartCountNow = () => (window.currentUser && Array.isArray(currentUser.cart))
                    ? currentUser.cart.reduce((s, c) => s + Number(c.qty || 0), 0) : 0;
                const routeHostToMainCartAfterExtConnect = (mode) => {
                    // Close QR modal & scanner overlays so operator sees the live Main Bill Cart updating in real time!
                    document.getElementById('vbkExternalCamModal')?.classList.add('hidden');
                    if (typeof window.stopVbkBarcodeCameraOnly === 'function') { try { window.stopVbkBarcodeCameraOnly(); } catch (_) { } }
                    document.getElementById('vbkBarcodeModal')?.classList.add('hidden');
                    if (typeof window.stopFullPhotoLiveScanV73 === 'function') { try { window.stopFullPhotoLiveScanV73(); } catch (_) { } }
                    document.getElementById('vbkFullPhotoLiveModalV73')?.classList.add('hidden');
                    if (typeof closePhotoBillingModal === 'function') { try { closePhotoBillingModal(); } catch (_) { } }
                    if (mode === 'voice' && !document.getElementById('fsBillingAiModal')?.classList.contains('hidden')) {
                        // Already on Voice AI Live Bill Cart — keep it open!
                        return;
                    }
                    if (typeof jumpToLiveBillCartHdr === 'function') { try { jumpToLiveBillCartHdr(); } catch (_) { } }
                    else if (typeof setSimpleTab === 'function') { try { setSimpleTab('billing'); } catch (_) { } }
                };
                const handleIncomingPayload = async (payload) => {
                    if (!payload || !payload.type) return;
                    const shopNm = (window.currentUser && currentUser.shopName) || 'VSmart Store';
                    // SECURITY: PIN mandatory on EVERY payload (connected/barcode/voice/photo/disconnect).
                    const pinOk = window._vbkExtPairPin
                        && Date.now() <= (window._vbkExtPairExp || 0)
                        && String(payload.pin || '') === String(window._vbkExtPairPin);
                    if (!pinOk) {
                        if (payload.type === 'connected') {
                            sendHostReply(pairId, { type: 'rejected', msg: 'Invalid/expired pairing PIN — scan latest QR code.' });
                            if (statusEl) statusEl.textContent = '⚠️ Pairing rejected — tap Manage to refresh QR.';
                        }
                        return;
                    }
                    window._vbkExtPairExp = Date.now() + 15 * 60 * 1000; // sliding expiry while session active
                    if (payload.type === 'connected') {
                        const alreadyConnected = Boolean(window._vbkExtCamRemoteConnected);
                        window._vbkExtCamRemoteConnected = true;
                        const m = payload.mode || window._vbkExtCamCaller || 'barcode';
                        window._vbkExtCamCaller = m;
                        const ml = modeLabelOf(m);
                        sendHostReply(pairId, { type: 'ack', mode: m, shopName: shopNm, cartCount: cartCountNow(), ts: Date.now() });
                        if (statusEl) statusEl.textContent = `✅ External ${ml} Connected! Opening Main Bill Cart...`;
                        const badgeEl = document.getElementById('extCamSyncBadge');
                        if (badgeEl) badgeEl.textContent = `🟢 ${ml} Live`;
                        showExtCamLiveToast(`✅ External ${ml} Connected — Adding live to Main Bill Cart`);
                        if (!alreadyConnected) routeHostToMainCartAfterExtConnect(m);
                    } else if (payload.type === 'disconnect') {
                        window._vbkExtCamRemoteConnected = false;
                        document.getElementById('vbkExtCamLiveBanner')?.classList.add('hidden');
                        if (statusEl) statusEl.textContent = 'External phone disconnected.';
                    } else if (payload.type === 'barcode' && payload.code) {
                        window._vbkExtCamRemoteConnected = true;
                        const codeStr = String(payload.code).trim();
                        if (statusEl) statusEl.textContent = `📡 External Barcode: ${codeStr}`;
                        if (typeof window.handleScannedBarcodeValue === 'function') {
                            window.handleScannedBarcodeValue(codeStr);
                        }
                        showExtCamLiveToast(`📊 Ext Barcode: ${codeStr}`);
                        sendHostReply(pairId, { type: 'feedback', ok: true, msg: `✅ Added barcode ${codeStr}`, cartCount: cartCountNow() });
                    } else if (payload.type === 'voice' && payload.text) {
                        window._vbkExtCamRemoteConnected = true;
                        const spoken = String(payload.text).trim();
                        const beforeQty = cartCountNow();
                        if (typeof window.handleBillingVoiceSpoken === 'function') {
                            try { window.handleBillingVoiceSpoken(spoken); } catch (_) { }
                        }
                        const afterQty = cartCountNow();
                        const added = afterQty !== beforeQty;
                        const fbMsg = added
                            ? `✅ "${spoken}" → Cart qty: ${afterQty}`
                            : `🎙️ Heard: "${spoken}"`;
                        if (statusEl) statusEl.textContent = fbMsg;
                        showExtCamLiveToast(`🎙️ Ext Voice: ${spoken}`);
                        sendHostReply(pairId, { type: 'feedback', ok: true, msg: fbMsg, cartCount: afterQty });
                    } else if (payload.type === 'photo' && payload.dataUrl) {
                        window._vbkExtCamRemoteConnected = true;
                        if (statusEl) statusEl.textContent = '📡 External Photo Received — Analyzing...';
                        try {
                            const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = payload.dataUrl; });
                            if (typeof window.analyzeFrameWithVisionVaultV73 === 'function' && window.currentUser) {
                                const hits = await window.analyzeFrameWithVisionVaultV73(im, im.naturalWidth || 560, im.naturalHeight || 420);
                                if (hits && hits.length) {
                                    hits.forEach(h => addToCart(h.prod.id, h.qty || 1));
                                    if (typeof saveUser === 'function') saveUser();
                                    if (typeof renderAll === 'function') renderAll();
                                    if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                                    if (typeof updateAllTopCartCounters === 'function') updateAllTopCartCounters(true);
                                    const nmList = hits.map(h => h.prod.name).join(', ');
                                    if (statusEl) statusEl.textContent = `✅ Ext Photo Added: ${nmList}`;
                                    showExtCamLiveToast(`📸 Ext Photo Added: ${nmList}`);
                                    sendHostReply(pairId, { type: 'feedback', ok: true, msg: `✅ Added: ${nmList}`, cartCount: cartCountNow() });
                                } else {
                                    if (statusEl) statusEl.textContent = '📡 Photo received — no match, move closer & retry.';
                                    sendHostReply(pairId, { type: 'feedback', ok: false, msg: 'No product match — hold closer & Snap again', cartCount: cartCountNow() });
                                }
                            }
                        } catch (e) { console.warn('Remote frame parse err', e); }
                    }
                };
                window._vbkHandleExtCamPayload = handleIncomingPayload;

                try {
                    if (!extCamBroadcast && 'BroadcastChannel' in window) {
                        extCamBroadcast = new BroadcastChannel('vbk_extcam_' + pairId);
                        extCamBroadcast.onmessage = (ev) => handleIncomingPayload(ev.data);
                    }
                } catch (_) { }

                try {
                    if (!extCamChannel && window.supabaseClient && typeof window.supabaseClient.channel === 'function') {
                        extCamChannel = window.supabaseClient.channel('vbk-extcam-' + pairId, { config: { broadcast: { self: false } } });
                        extCamChannel
                            .on('broadcast', { event: 'ext_scan' }, (msg) => {
                                handleIncomingPayload(msg && msg.payload ? msg.payload : msg);
                            })
                            .subscribe((st) => {
                                if (st === 'SUBSCRIBED' && statusEl && !window._vbkExtCamRemoteConnected) {
                                    statusEl.textContent = '🟢 Ready — Scan QR with second phone now!';
                                }
                            });
                    }
                } catch (_) { }
            }

            window.vbkRefreshExtCamBadges = function () {
                const active = Boolean(window._vbkSelectedCameraDeviceId);
                const lbl = active ? (`📡 Ext: ${window._vbkSelectedCameraLabel || 'External Cam'}`) : '📱 Auto Rear Cam';
                const pb = document.getElementById('photoBillExtCamBadge');
                if (pb) {
                    pb.textContent = lbl;
                    pb.className = active
                        ? 'px-2 py-0.5 rounded-full bg-cyan-500/25 border border-cyan-400/55 text-[9.5px] font-black text-cyan-200'
                        : 'px-2 py-0.5 rounded-full bg-white/10 border border-white/20 text-[9.5px] font-black text-slate-200';
                }
            };

            window.refreshExternalCameraDevices = async function (probeIfUnlabeled) {
                const box = document.getElementById('extCamDevicesList');
                if (!box) return;
                if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== 'function') {
                    box.innerHTML = '<div class="text-[11px] text-amber-300">Camera enumeration unavailable in this browser. Use QR Link below!</div>';
                    return;
                }
                try {
                    let devs = await navigator.mediaDevices.enumerateDevices();
                    let cams = devs.filter(d => d.kind === 'videoinput' && d.deviceId);
                    if (probeIfUnlabeled && (!cams.length || cams.every(c => !c.label))) {
                        try {
                            const probe = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                            probe.getTracks().forEach(t => t.stop());
                            devs = await navigator.mediaDevices.enumerateDevices();
                            cams = devs.filter(d => d.kind === 'videoinput' && d.deviceId);
                        } catch (_) { }
                    }
                    if (!cams.length) {
                        box.innerHTML = '<div class="text-[11px] text-slate-400">No USB / external webcam detected yet — plug in camera &amp; tap Scan, or scan QR below.</div>';
                        return;
                    }
                    box.innerHTML = cams.map((c, idx) => {
                        const active = window._vbkSelectedCameraDeviceId === c.deviceId;
                        const label = c.label || ('Camera ' + (idx + 1));
                        const safeId = c.deviceId.replace(/'/g, "\\'");
                        const safeLbl = label.replace(/'/g, "\\'");
                        return `<button type="button" onclick="switchToExternalCameraDevice('${safeId}', '${safeLbl}')" class="w-full px-3 py-2 rounded-xl border ${active ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200' : 'border-white/10 bg-white/5 hover:bg-white/10 text-slate-200'} flex items-center justify-between text-xs font-bold">
                            <span class="truncate">📸 ${admEscHtml(label)}</span>
                            <span class="text-[10px] shrink-0">${active ? '✓ Active' : 'Use Camera →'}</span>
                        </button>`;
                    }).join('');
                } catch (_) {
                    box.innerHTML = '';
                }
            };

            window.switchToExternalCameraDevice = async function (deviceId, label) {
                window._vbkSelectedCameraDeviceId = deviceId || '';
                window._vbkSelectedCameraLabel = label || (deviceId ? 'External Camera' : 'Default Auto');
                if (window.currentUser && typeof getHwState === 'function') {
                    const st = getHwState();
                    if (deviceId) {
                        st.ext_camera = { connected: true, via: window._vbkSelectedCameraLabel, deviceId, connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
                    } else {
                        delete st.ext_camera;
                    }
                    if (typeof saveUser === 'function') saveUser();
                }
                window.vbkRefreshExtCamBadges();
                window.closeExternalCameraConnectModal();
                const caller = window._vbkExtCamCaller || 'photo';
                if (caller === 'barcode' || !document.getElementById('vbkBarcodeModal')?.classList.contains('hidden')) {
                    if (typeof window.startVbkBarcodeCamera === 'function') setTimeout(() => window.startVbkBarcodeCamera(), 120);
                } else if (!document.getElementById('vbkFullPhotoLiveModalV73')?.classList.contains('hidden')) {
                    if (typeof window.stopFullPhotoLiveScanV73 === 'function') window.stopFullPhotoLiveScanV73();
                    if (typeof window.togglePhotoLiveScanV72 === 'function') setTimeout(() => window.togglePhotoLiveScanV72(), 150);
                } else if (caller === 'photo' && !document.getElementById('vbkPhotoBillingModal')?.classList.contains('hidden') && deviceId) {
                    if (typeof window.startPhotoExtCamPreviewV87 === 'function') setTimeout(() => window.startPhotoExtCamPreviewV87(), 120);
                }
            };

            window.openExternalCameraConnectModal = function (caller) {
                window._vbkExtCamCaller = caller || 'photo';
                const modal = document.getElementById('vbkExternalCamModal');
                const qrBox = document.getElementById('extCamQrBox');
                const urlInp = document.getElementById('extCamPairUrlInp');
                const baseInp = document.getElementById('extCamPublicBaseInp');
                const titleEl = document.getElementById('extCamModeTitle');
                const pillEl = document.getElementById('extCamQrModePill');
                if (!modal) return;
                const ml = window._vbkExtCamCaller === 'voice' ? 'Voice Billing AI' : (window._vbkExtCamCaller === 'photo' ? 'Photo AI Camera' : 'Barcode Scanner');
                if (titleEl) titleEl.innerHTML = `<span>📡</span><span>Connect External ${ml}</span>`;
                if (pillEl) pillEl.textContent = `📱 ${ml} QR`;
                if (baseInp) {
                    const cur = String(localStorage.getItem('vbk_extcam_public_base') || getExtCamBaseUrl());
                    baseInp.value = /^https:\/\/vbktech\.in\/?$/i.test(cur) ? VBK_DEFAULT_PUBLIC_PAIR_BASE : cur;
                }
                const pairUrl = buildExtCamPairingUrl();
                if (urlInp) urlInp.value = pairUrl;
                if (qrBox) qrBox.innerHTML = window.vbkRenderQrSvg(pairUrl);
                modal.classList.remove('hidden');
                window.refreshExternalCameraDevices(false);
                ensureHostSyncListener();
            };

            window.closeExternalCameraConnectModal = function () {
                document.getElementById('vbkExternalCamModal')?.classList.add('hidden');
            };

            window.vbkCopyTextSafe = async function (txt, statusEl, okMsg) {
                const v = String(txt || '');
                try {
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        await navigator.clipboard.writeText(v);
                    } else {
                        throw new Error('no clipboard');
                    }
                    if (statusEl && okMsg) statusEl.textContent = okMsg;
                    return true;
                } catch (_) {
                    try {
                        const ta = document.createElement('textarea');
                        ta.value = v;
                        ta.style.cssText = 'position:fixed;opacity:0;left:-9999px;';
                        document.body.appendChild(ta);
                        ta.select();
                        document.execCommand('copy');
                        ta.remove();
                        if (statusEl && okMsg) statusEl.textContent = okMsg;
                        return true;
                    } catch (_2) {
                        return false;
                    }
                }
            };
            window.copyExternalCameraLink = async function () {
                const inp = document.getElementById('extCamPairUrlInp');
                const statusEl = document.getElementById('extCamSyncStatus');
                if (!inp) return;
                const ok = await window.vbkCopyTextSafe(inp.value, statusEl, '📋 Pairing link copied! Open it on your second mobile camera.');
                if (!ok && statusEl) statusEl.textContent = 'Select & copy the link above to connect second mobile.';
            };
            window.copyExternalCamPairLink = window.copyExternalCameraLink;

            // --- Remote Mobile Camera Mode (?vbk_extcam=PAIR_ID) ---
            function sendRemotePayload(pairId, payload) {
                payload = { ...payload, pin: window._vbkRemotePairPin || '' };
                try {
                    if ('BroadcastChannel' in window) {
                        const bc = new BroadcastChannel('vbk_extcam_' + pairId);
                        bc.postMessage(payload);
                        bc.close();
                    }
                } catch (_) { }
                try {
                    if (window._vbkRemoteSbChannel) {
                        window._vbkRemoteSbChannel.send({ type: 'broadcast', event: 'ext_scan', payload });
                    }
                } catch (_) { }
            }

            let _remSentCount = 0;
            let _remFacing = 'environment';
            let _remTorchOn = false;
            let _remBoostOn = false;
            let _remMode = 'barcode';
            let _remBcTimer = null;
            let _remLivePhotoTimer = null;
            let _remHostAcked = false;
            let _remConnRetryTimer = null;
            let _remSbPollTimer = null;
            let _remVoiceRec = null;
            let _remVoiceActive = false;
            let _remVoiceLang = 'auto';

            function bumpRemSentBadge() {
                _remSentCount++;
                const b = document.getElementById('remoteCamSentBadge');
                if (b) b.textContent = `Sent: ${_remSentCount}`;
            }

            function handleRemoteHostReply(msg) {
                const payload = msg && msg.payload ? msg.payload : msg;
                if (!payload || !payload.type) return;
                const st = document.getElementById('remoteCamStatus');
                if (payload.type === 'ack') {
                    const wasAcked = _remHostAcked;
                    _remHostAcked = true;
                    if (_remConnRetryTimer) { clearInterval(_remConnRetryTimer); _remConnRetryTimer = null; }
                    const shop = payload.shopName || 'VSmart Store';
                    if (st) st.textContent = `✅ Connected to ${shop} — Live!`;
                    if (!wasAcked) {
                        const ov = document.getElementById('remConnSuccessOverlay');
                        const sub = document.getElementById('remConnSuccessSub');
                        if (sub) sub.textContent = `Paired with ${shop} · Live to Main Bill Cart`;
                        if (ov) {
                            ov.classList.remove('hidden');
                            setTimeout(() => ov.classList.add('hidden'), 2600);
                        }
                    }
                } else if (payload.type === 'feedback' && payload.msg) {
                    const fb = document.getElementById('remVoiceFeedbackBar');
                    const ls = document.getElementById('remLastSentBar');
                    const tr = document.getElementById('remPhotoTray');
                    if (st) st.textContent = payload.msg;
                    if (_remMode === 'voice' && fb) fb.textContent = payload.msg;
                    if (_remMode === 'barcode' && ls) ls.textContent = payload.msg;
                    if (_remMode === 'photo' && tr) tr.textContent = payload.msg;
                } else if (payload.type === 'disconnect') {
                    if (st) st.textContent = 'Host disconnected session.';
                    window.remoteCamStopVoice();
                }
            }

            async function startRemoteStream() {
                if (_remMode === 'voice') return;
                const st = document.getElementById('remoteCamStatus');
                const vid = document.getElementById('remoteCamVideo');
                try {
                    if (remoteStream) {
                        try { remoteStream.getTracks().forEach(t => t.stop()); } catch (_) { }
                        remoteStream = null;
                    }
                    const tries = [
                        { video: { facingMode: { exact: _remFacing }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
                        { video: { facingMode: { ideal: _remFacing } }, audio: false },
                        { video: true, audio: false }
                    ];
                    let got = null;
                    for (const c of tries) {
                        try { got = await navigator.mediaDevices.getUserMedia(c); break; } catch (_) { }
                    }
                    if (!got) throw new Error('camera-unavailable');
                    remoteStream = got;
                    if (vid) { vid.srcObject = remoteStream; await vid.play().catch(() => { }); }
                    _remTorchOn = false;
                    if (st && _remHostAcked) {
                        st.textContent = _remMode === 'photo'
                            ? '🟢 Connected · Photo AI Live!'
                            : '🟢 Connected · Barcode Live!';
                    }
                } catch (_) {
                    if (st) st.textContent = '⚠️ Allow camera access or use Upload / Manual input below.';
                }
            }

            window.remoteCamToggleBoost = function () {
                _remBoostOn = !_remBoostOn;
                const vid = document.getElementById('remoteCamVideo');
                const btn = document.getElementById('remBoostBtn');
                if (vid) vid.style.filter = _remBoostOn ? 'contrast(1.45) brightness(1.32)' : '';
                if (btn) btn.className = _remBoostOn
                    ? 'px-2 py-1 rounded-xl bg-amber-300 text-slate-950 font-black text-[10.5px]'
                    : 'px-2 py-1 rounded-xl bg-white/10 border border-white/15 text-amber-200 font-bold text-[10.5px]';
            };

            window.remoteCamStopVoice = function () {
                _remVoiceActive = false;
                try { if (_remVoiceRec) { _remVoiceRec.onend = null; _remVoiceRec.stop(); } } catch (_) { }
                _remVoiceRec = null;
                const lbl = document.getElementById('remVoiceMicLabel');
                const bd = document.getElementById('remVoiceStateBadge');
                const btn = document.getElementById('remVoiceMicBtn');
                if (lbl) lbl.textContent = 'Start Mic';
                if (bd) bd.textContent = 'Paused — tap Mic to speak live';
                if (btn) btn.classList.remove('animate-pulse');
            };

            window.remoteCamSetVoiceLang = function (lang) {
                _remVoiceLang = lang || 'auto';
                document.querySelectorAll('[data-rem-lang]').forEach(el => {
                    const active = el.getAttribute('data-rem-lang') === _remVoiceLang;
                    el.className = active
                        ? 'px-2.5 py-1 rounded-xl bg-amber-300 text-slate-950 font-black text-[11px]'
                        : 'px-2.5 py-1 rounded-xl bg-white/10 text-slate-200 font-bold text-[11px]';
                });
                if (_remVoiceActive) { window.remoteCamStopVoice(); setTimeout(() => window.remoteCamStartVoice(), 150); }
            };

            window.remoteCamStartVoice = function () {
                const pairId = window._vbkRemotePairId;
                const liveEl = document.getElementById('remVoiceLiveText');
                const bd = document.getElementById('remVoiceStateBadge');
                const lbl = document.getElementById('remVoiceMicLabel');
                const btn = document.getElementById('remVoiceMicBtn');
                const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
                if (!SR) {
                    if (bd) bd.textContent = 'Voice mic unavailable — use type box below!';
                    return;
                }
                _remVoiceActive = true;
                if (lbl) lbl.textContent = 'Listening';
                if (bd) bd.textContent = '🟢 Live — Speak items nonstop!';
                if (btn) btn.classList.add('animate-pulse');
                try {
                    const r = new SR();
                    _remVoiceRec = r;
                    r.continuous = true;
                    r.interimResults = true;
                    r.lang = _remVoiceLang === 'auto' ? (navigator.language || 'en-IN') : _remVoiceLang;
                    r.onresult = (ev) => {
                        let interim = '', finalTxt = '';
                        for (let i = ev.resultIndex; i < ev.results.length; i++) {
                            const t = (ev.results[i][0] && ev.results[i][0].transcript) || '';
                            if (ev.results[i].isFinal) finalTxt += t + ' ';
                            else interim += t + ' ';
                        }
                        if (liveEl) liveEl.textContent = (finalTxt || interim || '').trim() || 'Listening...';
                        const cleaned = finalTxt.trim();
                        if (cleaned && pairId) {
                            sendRemotePayload(pairId, { type: 'voice', text: cleaned, lang: r.lang, ts: Date.now() });
                            bumpRemSentBadge();
                        }
                    };
                    r.onerror = () => { };
                    r.onend = () => {
                        if (_remVoiceActive && _remMode === 'voice') {
                            setTimeout(() => { if (_remVoiceActive) window.remoteCamStartVoice(); }, 250);
                        }
                    };
                    r.start();
                } catch (_) {
                    if (bd) bd.textContent = '⚠️ Allow Microphone permission & tap Start Mic';
                    _remVoiceActive = false;
                }
            };

            window.remoteCamToggleVoice = function () {
                if (_remVoiceActive) window.remoteCamStopVoice();
                else window.remoteCamStartVoice();
            };

            window.remoteCamSendVoiceCmd = function () {
                const pairId = window._vbkRemotePairId;
                const inp = document.getElementById('remVoiceCmdInp');
                const txt = String(inp?.value || '').trim();
                if (!pairId || !txt) return;
                sendRemotePayload(pairId, { type: 'voice', text: txt, lang: _remVoiceLang, ts: Date.now() });
                bumpRemSentBadge();
                const liveEl = document.getElementById('remVoiceLiveText');
                if (liveEl) liveEl.textContent = `Sent: "${txt}"`;
                if (inp) inp.value = '';
            };

            window.remoteCamSetMode = function (mode) {
                _remMode = mode === 'photo' ? 'photo' : (mode === 'voice' ? 'voice' : 'barcode');
                const map = {
                    barcode: 'px-2.5 py-1.5 rounded-xl bg-cyan-400 text-slate-950 font-black text-[11px]',
                    photo: 'px-2.5 py-1.5 rounded-xl bg-amber-300 text-slate-950 font-black text-[11px]',
                    voice: 'px-2.5 py-1.5 rounded-xl bg-emerald-400 text-slate-950 font-black text-[11px]'
                };
                ['barcode', 'photo', 'voice'].forEach(m => {
                    const el = document.getElementById('remModeBtn_' + m);
                    if (el) el.className = _remMode === m ? map[m] : 'px-2.5 py-1.5 rounded-xl bg-white/10 text-slate-200 font-bold text-[11px]';
                    document.getElementById('remPanel_' + m)?.classList.toggle('hidden', _remMode !== m);
                });
                const hdr = document.getElementById('remoteCamHeaderTitle');
                if (hdr) hdr.textContent = _remMode === 'voice' ? '🎙️ VSmart External Voice AI' : (_remMode === 'photo' ? '📸 VSmart External Photo AI' : '📊 VSmart External Barcode');
                document.getElementById('remCameraStage')?.classList.toggle('hidden', _remMode === 'voice');
                document.getElementById('remCamToolBtns')?.classList.toggle('hidden', _remMode === 'voice');
                if (_remMode !== 'photo' && _remLivePhotoTimer) {
                    clearInterval(_remLivePhotoTimer); _remLivePhotoTimer = null;
                    const lb = document.getElementById('remLiveAutoBtn');
                    if (lb) lb.textContent = '▶ Auto';
                }
                if (_remMode === 'voice') {
                    try { remoteStream?.getTracks?.().forEach(t => t.stop()); } catch (_) { }
                    remoteStream = null;
                } else {
                    window.remoteCamStopVoice();
                    if (!remoteStream) startRemoteStream();
                }
            };

            window.remoteCamSwitchFacing = async function () {
                _remFacing = _remFacing === 'environment' ? 'user' : 'environment';
                await startRemoteStream();
            };

            window.remoteCamToggleTorch = async function () {
                try {
                    const tr = remoteStream?.getVideoTracks?.()[0];
                    if (!tr || typeof tr.getCapabilities !== 'function') return;
                    const caps = tr.getCapabilities();
                    if (!caps || !caps.torch) {
                        const st = document.getElementById('remoteCamStatus');
                        if (st) st.textContent = 'ℹ️ Flash/Torch not supported on this camera.';
                        return;
                    }
                    _remTorchOn = !_remTorchOn;
                    await tr.applyConstraints({ advanced: [{ torch: _remTorchOn }] });
                } catch (_) { }
            };

            window.remoteCamToggleLivePhoto = function () {
                const btn = document.getElementById('remLiveAutoBtn');
                const tray = document.getElementById('remPhotoTray');
                if (_remLivePhotoTimer) {
                    clearInterval(_remLivePhotoTimer);
                    _remLivePhotoTimer = null;
                    if (btn) btn.textContent = '▶ Live Auto';
                    if (tray) tray.textContent = 'Live Auto paused — tap Snap or ▶ Live Auto.';
                    return;
                }
                if (btn) btn.textContent = '⏸ Stop Live';
                if (tray) tray.textContent = '🟢 Live Auto-Scan ON (sending every 2.5s)...';
                window.remoteCamSendPhotoFrame();
                _remLivePhotoTimer = setInterval(() => {
                    if (_remMode === 'photo') window.remoteCamSendPhotoFrame();
                }, 2500);
            };

            window.remoteCamNextProduct = function () {
                const tray = document.getElementById('remPhotoTray');
                if (tray) tray.textContent = 'Ready for next product — aim camera & tap Snap!';
            };

            window.remoteCamExit = function () {
                if (_remBcTimer) { clearInterval(_remBcTimer); _remBcTimer = null; }
                if (_remLivePhotoTimer) { clearInterval(_remLivePhotoTimer); _remLivePhotoTimer = null; }
                if (_remConnRetryTimer) { clearInterval(_remConnRetryTimer); _remConnRetryTimer = null; }
                if (_remSbPollTimer) { clearInterval(_remSbPollTimer); _remSbPollTimer = null; }
                window.remoteCamStopVoice();
                if (window._vbkRemotePairId) sendRemotePayload(window._vbkRemotePairId, { type: 'disconnect', ts: Date.now() });
                try { remoteStream?.getTracks?.().forEach(t => t.stop()); } catch (_) { }
                remoteStream = null;
                document.getElementById('vbkRemoteCamClientView')?.classList.add('hidden');
                const cleanUrl = window.location.href.split('?')[0];
                try { window.location.replace(cleanUrl); } catch (_) { }
            };

            async function startRemotePhoneCameraClient(pairId, startMode) {
                document.getElementById('splashScreen')?.classList.add('hidden');
                document.getElementById('vbkWebsiteShell')?.classList.add('hidden');
                document.getElementById('authScreen')?.classList.add('hidden');
                document.getElementById('mainApp')?.classList.add('hidden');
                const view = document.getElementById('vbkRemoteCamClientView');
                if (!view) return;
                view.classList.remove('hidden');
                window._vbkRemotePairId = pairId;
                _remSentCount = 0;
                _remHostAcked = false;
                const initMode = startMode === 'voice' ? 'voice' : (startMode === 'photo' ? 'photo' : 'barcode');
                window.remoteCamSetMode(initMode);
                const st = document.getElementById('remoteCamStatus');
                const vid = document.getElementById('remoteCamVideo');

                try {
                    if ('BroadcastChannel' in window) {
                        const bcListen = new BroadcastChannel('vbk_extcam_' + pairId);
                        bcListen.onmessage = (ev) => handleRemoteHostReply(ev.data);
                    }
                } catch (_) { }

                const sendConnectedPing = () => sendRemotePayload(pairId, { type: 'connected', mode: _remMode, ts: Date.now() });

                const connectSb = () => {
                    try {
                        if (window.supabaseClient && !window._vbkRemoteSbChannel) {
                            const ch = window.supabaseClient.channel('vbk-extcam-' + pairId, { config: { broadcast: { self: false } } });
                            ch.on('broadcast', { event: 'ext_host_reply' }, handleRemoteHostReply);
                            ch.subscribe((s) => {
                                if (s === 'SUBSCRIBED') {
                                    window._vbkRemoteSbChannel = ch;
                                    if (_remSbPollTimer) { clearInterval(_remSbPollTimer); _remSbPollTimer = null; }
                                    sendConnectedPing();
                                    if (!_remConnRetryTimer) {
                                        let tries = 0;
                                        _remConnRetryTimer = setInterval(() => {
                                            tries++;
                                            if (_remHostAcked || tries > 10) {
                                                clearInterval(_remConnRetryTimer); _remConnRetryTimer = null;
                                                return;
                                            }
                                            sendConnectedPing();
                                        }, 1200);
                                    }
                                    if (st && !_remHostAcked) st.textContent = '📡 Pairing with Main POS...';
                                }
                            });
                            window._vbkRemoteSbChannel = ch;
                        }
                    } catch (_) { }
                };
                connectSb();
                window.addEventListener('vbk:supabase-ready', connectSb, { once: true });
                let pollTries = 0;
                _remSbPollTimer = setInterval(() => {
                    pollTries++;
                    if (window._vbkRemoteSbChannel || pollTries > 50) {
                        clearInterval(_remSbPollTimer); _remSbPollTimer = null;
                        return;
                    }
                    connectSb();
                }, 400);

                if (initMode !== 'voice') await startRemoteStream();

                if ('BarcodeDetector' in window && vid) {
                    const bd = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code'] });
                    let lastCode = '', lastAt = 0;
                    _remBcTimer = setInterval(async () => {
                        if (_remMode !== 'barcode') return;
                        try {
                            if (vid.readyState >= 2) {
                                const res = await bd.detect(vid);
                                if (res && res.length && res[0].rawValue) {
                                    const c = String(res[0].rawValue).trim();
                                    if (c && (c !== lastCode || Date.now() - lastAt > 1800)) {
                                        lastCode = c; lastAt = Date.now();
                                        sendRemotePayload(pairId, { type: 'barcode', code: c });
                                        bumpRemSentBadge();
                                        if (st) st.textContent = `📡 Sent Barcode: ${c}`;
                                        const ls = document.getElementById('remLastSentBar');
                                        if (ls) ls.textContent = `✅ Last sent: ${c}`;
                                    }
                                }
                            }
                        } catch (_) { }
                    }, 300);
                }
            }

            window.remoteCamSendPhotoFrame = function () {
                const pairId = window._vbkRemotePairId;
                const vid = document.getElementById('remoteCamVideo');
                const st = document.getElementById('remoteCamStatus');
                if (!pairId || !vid || vid.readyState < 2) return;
                const cvs = document.createElement('canvas');
                const maxD = 560, sc = Math.min(1, maxD / Math.max(vid.videoWidth || 640, vid.videoHeight || 480, 1));
                cvs.width = Math.max(1, Math.round((vid.videoWidth || 640) * sc));
                cvs.height = Math.max(1, Math.round((vid.videoHeight || 480) * sc));
                cvs.getContext('2d').drawImage(vid, 0, 0, cvs.width, cvs.height);
                const dataUrl = cvs.toDataURL('image/jpeg', 0.62);
                sendRemotePayload(pairId, { type: 'photo', dataUrl });
                bumpRemSentBadge();
                if (st) st.textContent = '📤 Photo sent to Main POS!';
                const tray = document.getElementById('remPhotoTray');
                if (tray) tray.textContent = `✅ Frame #${_remSentCount} sent — aim at next item!`;
            };

            window.remoteCamHandlePhotoUpload = function (e) {
                const pairId = window._vbkRemotePairId;
                const file = e && e.target && e.target.files && e.target.files[0];
                if (!pairId || !file) return;
                const reader = new FileReader();
                reader.onload = () => {
                    const im = new Image();
                    im.onload = () => {
                        const cvs = document.createElement('canvas');
                        const maxD = 560, sc = Math.min(1, maxD / Math.max(im.naturalWidth || 640, im.naturalHeight || 480, 1));
                        cvs.width = Math.max(1, Math.round((im.naturalWidth || 640) * sc));
                        cvs.height = Math.max(1, Math.round((im.naturalHeight || 480) * sc));
                        cvs.getContext('2d').drawImage(im, 0, 0, cvs.width, cvs.height);
                        const dataUrl = cvs.toDataURL('image/jpeg', 0.65);
                        sendRemotePayload(pairId, { type: 'photo', dataUrl });
                        bumpRemSentBadge();
                        const tr = document.getElementById('remPhotoTray');
                        if (tr) tr.textContent = `✅ Uploaded photo #${_remSentCount} sent to Main Bill Cart!`;
                    };
                    im.src = reader.result;
                };
                reader.readAsDataURL(file);
                try { e.target.value = ''; } catch (_) { }
            };

            window.remoteCamSendManualBarcode = function () {
                const pairId = window._vbkRemotePairId;
                const inp = document.getElementById('remManualBcInp');
                const code = String(inp?.value || '').trim();
                if (pairId && code) {
                    sendRemotePayload(pairId, { type: 'barcode', code });
                    bumpRemSentBadge();
                    const st = document.getElementById('remoteCamStatus');
                    if (st) st.textContent = `📡 Sent Barcode: ${code}`;
                    const ls = document.getElementById('remLastSentBar');
                    if (ls) ls.textContent = `✅ Last sent: ${code}`;
                    if (inp) inp.value = '';
                }
            };
            window.remoteCamManualBarcodePrompt = function () {
                const inp = document.getElementById('remManualBcInp');
                if (inp && inp.value.trim()) { window.remoteCamSendManualBarcode(); return; }
                const pairId = window._vbkRemotePairId;
                const code = prompt('Enter Barcode to send to VSmart Store:');
                if (pairId && code && code.trim()) {
                    sendRemotePayload(pairId, { type: 'barcode', code: code.trim() });
                    bumpRemSentBadge();
                }
            };

            try {
                const qp = new URLSearchParams(window.location.search || '');
                const extId = qp.get('vbk_extcam');
                const extMode = qp.get('mode') || 'barcode';
                window._vbkRemotePairPin = qp.get('pin') || '';
                if (extId && extId.trim()) {
                    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => startRemotePhoneCameraClient(extId.trim(), extMode), { once: true });
                    else startRemotePhoneCameraClient(extId.trim(), extMode);
                }
            } catch (_) { }
        })();
    