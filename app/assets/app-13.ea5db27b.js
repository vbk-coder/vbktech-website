
        (function () {
            /* =========================================================================
               PART A: 0.5-SECOND LIVE BARCODE SCANNER (NATIVE + ZXING LIVE STREAM)
               ========================================================================= */
            let _v57Stream = null;
            let _v57Running = false;
            let _v57RafTimer = null;
            let _v57ZxingReader = null;
            let _v57Facing = 'environment';

            function stopV57BarcodeEngine() {
                _v57Running = false;
                if (_v57RafTimer) {
                    clearTimeout(_v57RafTimer);
                    _v57RafTimer = null;
                }
                if (_v57ZxingReader) {
                    try { _v57ZxingReader.reset(); } catch (e) { }
                    _v57ZxingReader = null;
                }
                if (_v57Stream) {
                    try { _v57Stream.getTracks().forEach(t => t.stop()); } catch (e) { }
                    _v57Stream = null;
                }
                const video = document.getElementById('vbkBarcodeVideo');
                if (video) video.srcObject = null;
            }

            window.stopVbkBarcodeCameraOnly = function () {
                stopV57BarcodeEngine();
            };

            window.flipVbkBarcodeCamera = function () {
                _v57Facing = (_v57Facing === 'environment') ? 'user' : 'environment';
                window.startVbkBarcodeCamera();
            };

            let _v57ZxingLoadPromise = null;
            function ensureV57Zxing() {
                if (window.ZXing && (window.ZXing.BrowserMultiFormatReader || window.ZXing.MultiFormatReader)) return Promise.resolve(true);
                if (_v57ZxingLoadPromise) return _v57ZxingLoadPromise;
                const cdns = [
                    'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js',
                    'https://unpkg.com/@zxing/library@0.21.3/umd/index.min.js'
                ];
                _v57ZxingLoadPromise = (async () => {
                    for (const src of cdns) {
                        const ok = await new Promise((resolve) => {
                            const script = document.createElement('script');
                            script.src = src;
                            script.async = true;
                            const t = setTimeout(() => resolve(false), 7000);
                            script.onload = () => { clearTimeout(t); resolve(!!(window.ZXing && (window.ZXing.BrowserMultiFormatReader || window.ZXing.MultiFormatReader))); };
                            script.onerror = () => { clearTimeout(t); resolve(false); };
                            document.head.appendChild(script);
                        });
                        if (ok) return true;
                    }
                    _v57ZxingLoadPromise = null;
                    return false;
                })();
                return _v57ZxingLoadPromise;
            }
            window.vbkEnsureZxingLoaded = ensureV57Zxing;

            let _v57ZxingMulti = null;
            let _v57ZxingHints = null;
            let _v57ZxingImgEl = null;
            function getV57ZxingTools() {
                if (!window.ZXing) return null;
                if (!_v57ZxingHints) {
                    const hints = new Map();
                    if (window.ZXing.DecodeHintType && window.ZXing.BarcodeFormat) {
                        hints.set(window.ZXing.DecodeHintType.POSSIBLE_FORMATS, [
                            window.ZXing.BarcodeFormat.EAN_13,
                            window.ZXing.BarcodeFormat.EAN_8,
                            window.ZXing.BarcodeFormat.UPC_A,
                            window.ZXing.BarcodeFormat.UPC_E,
                            window.ZXing.BarcodeFormat.CODE_128,
                            window.ZXing.BarcodeFormat.CODE_39,
                            window.ZXing.BarcodeFormat.ITF,
                            window.ZXing.BarcodeFormat.QR_CODE
                        ]);
                        hints.set(window.ZXing.DecodeHintType.TRY_HARDER, true);
                    }
                    _v57ZxingHints = hints;
                }
                if (!_v57ZxingMulti && window.ZXing.MultiFormatReader) {
                    try {
                        _v57ZxingMulti = new window.ZXing.MultiFormatReader();
                        _v57ZxingMulti.setHints(_v57ZxingHints);
                    } catch (_) { _v57ZxingMulti = null; }
                }
                if (!_v57ZxingReader && window.ZXing.BrowserMultiFormatReader) {
                    try { _v57ZxingReader = new window.ZXing.BrowserMultiFormatReader(_v57ZxingHints, 120); } catch (_) { }
                }
                return { multi: _v57ZxingMulti, reader: _v57ZxingReader, hints: _v57ZxingHints };
            }

            let _v57MirrorCvs = null;
            async function vbkDecodeCanvasAllEnginesOnce(frameCvs, frameCtx, opts = {}) {
                const w = frameCvs.width, h = frameCvs.height;
                if (!w || !h || !frameCtx) return '';
                const diag = window._vbkBarcodeLastDiagnostics = window._vbkBarcodeLastDiagnostics || {};
                let imgD = null;
                try { imgD = frameCtx.getImageData(0, 0, w, h); } catch (_) { }

                // Pass 1: ZBar WASM (ultra-fast for EAN-13, UPC, Code-128, QR — works 100% offline once WASM cached)
                if (imgD && window.zbarWasm && typeof window.zbarWasm.scanImageData === 'function') {
                    try {
                        const syms = await window.zbarWasm.scanImageData(imgD);
                        if (syms && syms.length && syms[0] && typeof syms[0].decode === 'function') {
                            const code = String(syms[0].decode() || '').trim();
                            if (code) { diag.lastPass = 'zbar-wasm'; return code; }
                        }
                    } catch (_) { }
                    if (opts.heavyPass) try { /*step18 heavy only*/ } catch(_){}
                    if (opts.heavyPass) {
                    // Pass 1B: High-contrast adaptive threshold pass for slightly blurry / low-light barcodes (Windows webcam & iPhone)
                    try {
                        const d = imgD.data;
                        let sumL = 0;
                        const pxCount = w * h;
                        const gray = new Uint8ClampedArray(d.length);
                        for (let i = 0; i < d.length; i += 4) {
                            const lum = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
                            sumL += lum;
                            gray[i] = lum;
                        }
                        const thr = Math.max(40, Math.min(210, Math.round(sumL / Math.max(1, pxCount))));
                        for (let i = 0; i < d.length; i += 4) {
                            const bw = gray[i] < thr ? 0 : 255;
                            gray[i] = gray[i + 1] = gray[i + 2] = bw;
                            gray[i + 3] = 255;
                        }
                        const bwImg = new ImageData(gray, w, h);
                        const symsBw = await window.zbarWasm.scanImageData(bwImg);
                        if (symsBw && symsBw.length && symsBw[0] && typeof symsBw[0].decode === 'function') {
                            const code = String(symsBw[0].decode() || '').trim();
                            if (code) { diag.lastPass = 'zbar-bw-threshold'; return code; }
                        }
                    } catch (_) { }
                }

                    }
                // Pass 2: ZXing UMD RGBLuminanceSource (true synchronous luminance array) + Luminance/Image fallbacks
                const zTools = getV57ZxingTools();
                if (zTools && window.ZXing) {
                    if (imgD && zTools.multi && window.ZXing.RGBLuminanceSource && window.ZXing.BinaryBitmap) {
                        try {
                            const rgba = imgD.data;
                            const len = w * h;
                            const luma = new Uint8ClampedArray(len);
                            for (let i = 0, p = 0; i < len; i++, p += 4) {
                                luma[i] = (rgba[p] * 77 + rgba[p + 1] * 150 + rgba[p + 2] * 29) >> 8;
                            }
                            const src = new window.ZXing.RGBLuminanceSource(luma, w, h);
                            if (window.ZXing.HybridBinarizer) {
                                try {
                                    const bmp = new window.ZXing.BinaryBitmap(new window.ZXing.HybridBinarizer(src));
                                    const res = zTools.multi.decode(bmp, zTools.hints);
                                    if (res && typeof res.getText === 'function') { diag.lastPass = 'zxing-rgb-hybrid'; return String(res.getText() || '').trim(); }
                                } catch (_) { }
                            }
                            if (opts.heavyPass && window.ZXing.GlobalHistogramBinarizer) {
                                try {
                                    const bmpG = new window.ZXing.BinaryBitmap(new window.ZXing.GlobalHistogramBinarizer(src));
                                    const resG = zTools.multi.decode(bmpG, zTools.hints);
                                    if (resG && typeof resG.getText === 'function') { diag.lastPass = 'zxing-rgb-global'; return String(resG.getText() || '').trim(); }
                                } catch (_) { }
                            }
                        } catch (_) { }
                    }
                    try {
                        if (zTools.multi && window.ZXing.HTMLCanvasElementLuminanceSource && window.ZXing.HybridBinarizer && window.ZXing.BinaryBitmap) {
                            const lum = new window.ZXing.HTMLCanvasElementLuminanceSource(frameCvs);
                            const bmp = new window.ZXing.BinaryBitmap(new window.ZXing.HybridBinarizer(lum));
                            const res = zTools.multi.decode(bmp, zTools.hints);
                            if (res && typeof res.getText === 'function') { diag.lastPass = 'zxing-luminance'; return String(res.getText() || '').trim(); }
                        }
                    } catch (_) { }
                    if (zTools.reader) {
                        try {
                            if (typeof zTools.reader.decodeFromCanvas === 'function') {
                                const zRes = await Promise.resolve(zTools.reader.decodeFromCanvas(frameCvs));
                                if (zRes && typeof zRes.getText === 'function') { diag.lastPass = 'zxing-canvas'; return String(zRes.getText() || '').trim(); }
                            } else if (opts.allowSlowZxingImg && typeof zTools.reader.decodeFromImageElement === 'function') {
                                if (!_v57ZxingImgEl) _v57ZxingImgEl = new Image();
                                _v57ZxingImgEl.src = frameCvs.toDataURL('image/png');
                                await new Promise(r => { if (_v57ZxingImgEl.complete) r(); else { _v57ZxingImgEl.onload = r; _v57ZxingImgEl.onerror = r; } });
                                const zRes = await zTools.reader.decodeFromImageElement(_v57ZxingImgEl);
                                if (zRes && typeof zRes.getText === 'function') { diag.lastPass = 'zxing-img'; return String(zRes.getText() || '').trim(); }
                            }
                        } catch (_) { }
                    }
                }

                // Pass 3: Quagga2 1D retail barcode decoder (alternates locate:true & locate:false center band for Windows webcams)
                if (opts.allowQuagga !== false && window.Quagga && typeof window.Quagga.decodeSingle === 'function') {
                    try {
                        const qCode = await new Promise((resolve) => {
                            let done = false;
                            const timer = setTimeout(() => { if (!done) { done = true; resolve(''); } }, 220);
                            window.Quagga.decodeSingle({
                                src: frameCvs.toDataURL('image/jpeg', 0.9),
                                numOfWorkers: 0,
                                locate: opts.quaggaLocate !== false,
                                locator: { patchSize: 'medium', halfSample: false },
                                inputStream: { size: Math.min(1024, Math.max(480, w)) },
                                decoder: {
                                    readers: ['ean_reader', 'ean_8_reader', 'upc_reader', 'upc_e_reader', 'code_128_reader', 'code_39_reader', 'i2of5_reader']
                                }
                            }, (result) => {
                                if (done) return;
                                done = true;
                                clearTimeout(timer);
                                const raw = result && result.codeResult && result.codeResult.code ? String(result.codeResult.code).trim() : '';
                                resolve(raw);
                            });
                        });
                        if (qCode) { diag.lastPass = 'quagga2'; return qCode; }
                    } catch (_) { }
                }

                // Pass 4: BarcodeDetector (native Desktop Chromium or polyfill backup)
                if (opts.polyDetector) {
                    try {
                        const bRes = await opts.polyDetector.detect(frameCvs);
                        if (bRes && bRes.length && bRes[0].rawValue) {
                            diag.lastPass = 'barcode-detector';
                            return String(bRes[0].rawValue || '').trim();
                        }
                    } catch (_) { }
                }
                return '';
            }

            async function vbkDecodeCanvasAllEngines(frameCvs, frameCtx, opts = {}) {
                const hit = await vbkDecodeCanvasAllEnginesOnce(frameCvs, frameCtx, opts);
                if (hit) return hit;
                if (opts.tryMirrored) {
                    if (!_v57MirrorCvs) _v57MirrorCvs = document.createElement('canvas');
                    _v57MirrorCvs.width = frameCvs.width;
                    _v57MirrorCvs.height = frameCvs.height;
                    const mctx = _v57MirrorCvs.getContext('2d', { willReadFrequently: true });
                    if (mctx) {
                        mctx.save();
                        mctx.scale(-1, 1);
                        mctx.drawImage(frameCvs, -frameCvs.width, 0);
                        mctx.restore();
                        return await vbkDecodeCanvasAllEnginesOnce(_v57MirrorCvs, mctx, Object.assign({}, opts, { tryMirrored: false, allowSlowZxingImg: false }));
                    }
                }
                return '';
            }
            window.vbkDecodeBarcodeFromCanvas = vbkDecodeCanvasAllEngines;

            window.vbkAcquireCameraStream = async function (preferredFacing = 'environment', opts = {}) {
                // Stop conflicting camera streams without clobbering the caller's own active barcode init
                let hadActiveOther = false;
                if (!opts || !opts.preserveBarcode) {
                    try {
                        if (typeof _v57Stream !== 'undefined' && _v57Stream) hadActiveOther = true;
                        if (typeof window.stopVbkBarcodeCameraOnly === 'function') window.stopVbkBarcodeCameraOnly();
                    } catch (_) { }
                    try {
                        if (window.vbkCamStream) { hadActiveOther = true; window.vbkCamStream.getTracks().forEach(t => t.stop()); window.vbkCamStream = null; }
                    } catch (_) { }
                }
                const isLocal = /^(localhost|127\.0\.0\.1)$/i.test(location.hostname || '');
                if (!window.isSecureContext && !isLocal && location.protocol !== 'https:') {
                    const secErr = new Error('SecureContextRequired');
                    secErr.name = 'SecurityError';
                    throw secErr;
                }
                if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
                    const supErr = new Error('CameraUnsupported');
                    supErr.name = 'NotSupportedError';
                    throw supErr;
                }
                if (hadActiveOther) {
                    // Brief iPhone AVFoundation hardware release window when switching cameras
                    await new Promise(r => setTimeout(r, 75));
                }
                const customDevId = (opts && opts.deviceId) || window._vbkSelectedCameraDeviceId || '';
                const isIosDev = typeof isVbkIosDevice === 'function' && isVbkIosDevice();
                const tries = [];
                if (customDevId) {
                    tries.push({ video: { deviceId: { exact: customDevId }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30, max: 30 }, resizeMode: { ideal: 'none' } }, audio: false });
                    tries.push({ video: { deviceId: { exact: customDevId }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
                    tries.push({ video: { deviceId: customDevId }, audio: false });
                }
                // On iPhone/Android, try sharp main Wide 1x camera first via enumerateDevices if labels are already visible
                if (!customDevId && preferredFacing === 'environment' && typeof navigator.mediaDevices.enumerateDevices === 'function') {
                    try {
                        const devsPre = await navigator.mediaDevices.enumerateDevices();
                        const labeledBack = devsPre.filter(d => d.kind === 'videoinput' && d.deviceId && /back|rear|environment/i.test(d.label || ''));
                        if (labeledBack.length > 1) {
                            const scoreLens = (lbl) => {
                                const l = (lbl || '').toLowerCase();
                                if (/ultra|telephoto|macro/.test(l)) return 5;
                                if (/back dual wide|back wide|back triple|back camera$/.test(l)) return 0;
                                if (/wide/.test(l)) return 1;
                                return 2;
                            };
                            labeledBack.sort((a, b) => scoreLens(a.label) - scoreLens(b.label));
                            if (labeledBack[0] && scoreLens(labeledBack[0].label) <= 2) {
                                tries.push({ video: { deviceId: { exact: labeledBack[0].deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30, max: 30 }, resizeMode: { ideal: 'none' } }, audio: false });
                            }
                        }
                    } catch (_) { }
                }
                tries.push(
                    { video: { facingMode: { ideal: preferredFacing }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30, max: 30 }, resizeMode: { ideal: 'none' }, frameRate: { ideal: 30, max: 30 }, resizeMode: { ideal: 'none' } }, audio: false },
                    { video: { facingMode: { ideal: preferredFacing }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
                    { video: { facingMode: preferredFacing }, audio: false },
                    { video: true, audio: false }
                );
                let lastErr = null;
                for (const c of tries) {
                    try {
                        const acquired = await navigator.mediaDevices.getUserMedia(c);
                        // If iPhone picked Ultra Wide camera on first permission grant, swap cleanly to Main Wide 1x lens now that labels are unlocked
                        if (!customDevId && isIosDev && preferredFacing === 'environment' && typeof navigator.mediaDevices.enumerateDevices === 'function') {
                            try {
                                const tr = acquired.getVideoTracks()[0];
                                const lbl = (tr && tr.label) || '';
                                if (/ultra/i.test(lbl)) {
                                    const postDevs = await navigator.mediaDevices.enumerateDevices();
                                    const mainCam = postDevs.find(d => d.kind === 'videoinput' && /back/i.test(d.label || '') && !/ultra|telephoto|front/i.test(d.label || ''));
                                    if (mainCam && mainCam.deviceId) {
                                        acquired.getTracks().forEach(t => t.stop());
                                        return await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: mainCam.deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30, max: 30 }, resizeMode: { ideal: 'none' } }, audio: false });
                                    }
                                }
                            } catch (_) { }
                        }
                        return acquired;
                    } catch (e) {
                        lastErr = e;
                        if (e && (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError' || e.name === 'SecurityError')) {
                            throw e;
                        }
                    }
                }
                // Device-ID enumeration fallback (handles front/back camera selection across laptops, Android & iPhone)
                if (typeof navigator.mediaDevices.enumerateDevices === 'function') {
                    try {
                        const devs = await navigator.mediaDevices.enumerateDevices();
                        const cams = devs.filter(d => d.kind === 'videoinput');
                        cams.sort((a, b) => {
                            const ba = /back|rear|environment/i.test(a.label || '') ? 0 : 1;
                            const bb = /back|rear|environment/i.test(b.label || '') ? 0 : 1;
                            return preferredFacing === 'environment' ? (ba - bb) : (bb - ba);
                        });
                        for (const cam of cams) {
                            try {
                                return await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: cam.deviceId } }, audio: false });
                            } catch (e) {
                                lastErr = e;
                                if (e && (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError')) throw e;
                            }
                        }
                    } catch (enumErr) {
                        if (enumErr && (enumErr.name === 'NotAllowedError' || enumErr.name === 'PermissionDeniedError')) throw enumErr;
                    }
                }
                throw lastErr || new Error('CameraUnavailable');
            };

            async function acquireBackCameraStreamV57(facing) {
                return await window.vbkAcquireCameraStream(facing, { preserveBarcode: true });
            }

            window.startVbkBarcodeCamera = async function () {
                stopV57BarcodeEngine();
                _v57Running = true;

                const status = document.getElementById('barcodeCamStatus');
                const video = document.getElementById('vbkBarcodeVideo');
                if (!video) return;

                const isLocal = /^(localhost|127\.0\.0\.1)$/i.test(location.hostname || '');
                if ((!window.isSecureContext && !isLocal && location.protocol !== 'https:') || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                    const msg = '⚠️ Camera needs a secure HTTPS connection (Netlify / localhost) — type barcode below.';
                    if (status) status.textContent = msg;
                    alert(msg);
                    return;
                }

                // Release any active Photo AI stream so barcode hardware opens cleanly
                try { if (typeof window.stopFullPhotoLiveScanV73 === 'function') window.stopFullPhotoLiveScanV73(); } catch (_) { }

                // Required before srcObject assignment on iPhone Safari / WebKit / Android
                video.muted = true;
                video.autoplay = true;
                video.playsInline = true;
                video.setAttribute('muted', '');
                video.setAttribute('autoplay', '');
                video.setAttribute('playsinline', 'true');
                video.setAttribute('webkit-playsinline', 'true');
                video.style.display = 'block';
                video.style.opacity = '1';

                try {
                    if (status) status.textContent = '⚡ Starting Camera...';
                    // Preload ZXing in parallel while hardware stream opens so Windows/iPhone decode immediately
                    ensureV57Zxing().catch(() => { }); try{if(window.__v140LoadScanLibs)window.__v140LoadScanLibs()}catch(_){}

                    // Request getUserMedia synchronously within tap gesture BEFORE async dynamic script load
                    _v57Stream = await acquireBackCameraStreamV57(_v57Facing);
                    if (!_v57Running) {
                        try { _v57Stream.getTracks().forEach(t => t.stop()); } catch (_) { }
                        _v57Stream = null;
                        return;
                    }

                    // Bind srcObject and call play() IMMEDIATELY on iPhone Safari before applying focus constraints
                    video.srcObject = _v57Stream;
                    try {
                        await video.play();
                    } catch (_) {
                        await new Promise(resolve => {
                            const finishPlay = () => { video.play().catch(() => { }).finally(resolve); };
                            video.onloadedmetadata = finishPlay;
                            setTimeout(finishPlay, 450);
                        });
                    }
                    if (video.paused) { try { await video.play(); } catch (_) { } }

                    // Non-blocking continuous autofocus + gentle crisp 1.5x zoom on iPhone if supported
                    window._vbkBarcodeZoomLevel = 1.5; // default inbuilt scan: hardware zoom when available
                    const applyBcCameraOptics = (targetZoom) => {
                        try {
                            const vidEl = document.getElementById('vbkBarcodeVideo');
                            const tr = _v57Stream && _v57Stream.getVideoTracks ? _v57Stream.getVideoTracks()[0] : null;
                            const caps = tr && tr.getCapabilities ? tr.getCapabilities() : {};
                            const adv = {};
                            if (caps.focusMode && caps.focusMode.includes('continuous')) adv.focusMode = 'continuous';
                            if (caps.zoom && targetZoom > 1) {
                                adv.zoom = Math.max(caps.zoom.min || 1, Math.min(caps.zoom.max || targetZoom, targetZoom));
                            }
                            if (Object.keys(adv).length) tr.applyConstraints({ advanced: [adv] }).catch(() => { });
                            if (vidEl && isVbkIosDevice() && (!caps.zoom || targetZoom === 1)) {
                                vidEl.style.transform = targetZoom > 1 ? `scale(${targetZoom})` : '';
                            } else if (vidEl && caps.zoom) {
                                vidEl.style.transform = '';
                            }
                        } catch (_) { }
                    };
                    setTimeout(() => applyBcCameraOptics(window._vbkBarcodeZoomLevel), 160);

                    window.toggleBarcodeCamZoomV57 = function () {
                        const levels = [1.0, 1.5, 2.0];
                        const cur = Number(window._vbkBarcodeZoomLevel || 1.0);
                        const next = levels[(levels.indexOf(cur) + 1) % levels.length] || 1.5;
                        window._vbkBarcodeZoomLevel = next;
                        const btn = document.getElementById('btnBcZoomToggle');
                        if (btn) btn.textContent = `🔍 ${next.toFixed(1)}x`;
                        applyBcCameraOptics(next);
                    };

                    window.toggleBarcodeMirrorV57 = function () {
                        window._vbkBarcodeMirrorMode = !window._vbkBarcodeMirrorMode;
                        const vidEl = document.getElementById('vbkBarcodeVideo');
                        const btn = document.getElementById('btnBcMirrorToggle');
                        if (vidEl) vidEl.dataset.mirrored = window._vbkBarcodeMirrorMode ? '1' : '';
                        if (btn) {
                            btn.className = window._vbkBarcodeMirrorMode
                                ? 'px-2 py-1.5 rounded-xl bg-cyan-500 text-slate-950 border border-cyan-300 text-[11px] font-black whitespace-nowrap active:scale-95 transition'
                                : 'px-2 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-slate-200 text-[11px] font-bold whitespace-nowrap active:scale-95 transition';
                        }
                    };

                    // Populate camera selector dropdown on Windows/multi-cam devices
                    if (typeof navigator.mediaDevices.enumerateDevices === 'function') {
                        navigator.mediaDevices.enumerateDevices().then((devs) => {
                            const cams = (devs || []).filter(d => d.kind === 'videoinput');
                            const row = document.getElementById('vbkBcCamPickerRow');
                            const sel = document.getElementById('vbkBcCameraSelect');
                            if (!row || !sel) return;
                            if (cams.length > 1) {
                                const activeId = (_v57Stream && _v57Stream.getVideoTracks()[0]?.getSettings?.()?.deviceId) || window._vbkSelectedCameraDeviceId || '';
                                sel.innerHTML = cams.map((c, idx) => `<option value="${c.deviceId}" ${c.deviceId === activeId ? 'selected' : ''}>${(c.label || ('Camera ' + (idx + 1))).replace(/</g, '&lt;')}</option>`).join('');
                                row.classList.remove('hidden');
                                row.classList.add('flex');
                            } else {
                                row.classList.add('hidden');
                            }
                        }).catch(() => { });
                    }

                    window.switchVbkBarcodeCameraById = function (deviceId) {
                        window._vbkSelectedCameraDeviceId = deviceId || '';
                        window.startVbkBarcodeCamera();
                    };

                    window.snapLiveBarcodeFrameV57 = async function () {
                        const vidEl = document.getElementById('vbkBarcodeVideo');
                        const st = document.getElementById('barcodeCamStatus');
                        if (!vidEl || vidEl.readyState < 2 || !vidEl.videoWidth) {
                            const fileInp = document.querySelector('#vbkBarcodeModal input[capture="environment"]');
                            if (fileInp) fileInp.click();
                            return;
                        }
                        if (st) st.textContent = 'Scanning frame...';
                        try {
                            const c = document.createElement('canvas');
                            const sc = Math.min(1, 1920 / Math.max(vidEl.videoWidth, 1));
                            c.width = Math.max(1, Math.round(vidEl.videoWidth * sc));
                            c.height = Math.max(1, Math.round(vidEl.videoHeight * sc));
                            const ctx = c.getContext('2d', { willReadFrequently: true });
                            ctx.drawImage(vidEl, 0, 0, c.width, c.height);
                            let polyDet = null;
                            try { if ('BarcodeDetector' in window) polyDet = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code'] }); } catch (_) { }
                            const cd = await vbkDecodeCanvasAllEngines(c, ctx, { polyDetector: polyDet, allowQuagga: true, allowSlowZxingImg: true, tryMirrored: true });
                            if (cd && cd.length >= 4) {
                                if (st) st.textContent = `✅ Scanned: ${cd}`;
                                window.handleScannedBarcodeValue(cd);
                                return;
                            }
                            if (typeof window.snapScanCurrentBarcodeFrame === 'function') {
                                await window.snapScanCurrentBarcodeFrame();
                            } else if (st) {
                                st.textContent = '⚠️ Hold barcode 15cm away in light, toggle 🪞 Mirror, or use 🔫 Machine';
                            }
                        } catch (_) {
                            if (st) st.textContent = '⚠️ Try Photo Barcode Scan button below or connect 🔫 Barcode Machine';
                        }
                    };

                    const isIos = typeof isVbkIosDevice === 'function' && isVbkIosDevice();
                    const isAndroid = typeof window.isVbkAndroidDevice === 'function' && window.isVbkAndroidDevice();
                    const hasNativeBarcodeDetector = 'BarcodeDetector' in window && !isIos && isAndroid;

                    // Engine 1 (Preserve Android native Chromium BarcodeDetector untouched)
                    if (hasNativeBarcodeDetector) {
                        window._vbkBarcodeLastDiagnostics = { engine: 'native-android', isAndroid: true, isIos: false };
                        const detector = new window.BarcodeDetector({
                            formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code']
                        });

                        if (status) status.textContent = '🟢 Live Camera ON — Show barcode inside frame!';

                        let nativeMissStreak = 0;
                        const tickNative = async () => {
                            if (!_v57Running || !_v57Stream) return;
                            try {
                                if (video.readyState >= 2 && video.videoWidth > 0) {
                                    const res = await detector.detect(video);
                                    if (res && res.length && res[0].rawValue && _v57Running) {
                                        nativeMissStreak = 0;
                                        const code = String(res[0].rawValue).trim();
                                        const isTargetMode = typeof vbkBarcodeTargetInputId !== 'undefined' && Boolean(vbkBarcodeTargetInputId);
                                        if (status) status.textContent = `✅ Scanned: ${code}`;
                                        window.handleScannedBarcodeValue(code);
                                        if (isTargetMode) {
                                            _v57Running = false;
                                            return;
                                        }
                                    } else {
                                        nativeMissStreak++;
                                        if (nativeMissStreak >= 20 && status) {
                                            status.textContent = '⚠️ Barcode not clear — hold steady ~15cm away in bright light!';
                                        }
                                    }
                                }
                            } catch (e) { }
                            if (_v57Running) _v57RafTimer = setTimeout(tickNative, 40) /* step16: faster native decode */;
                        };
                        tickNative();
                        return;
                    }

                    // Engine 2 (Windows Desktop + iPhone iOS Multi-Engine Canvas Scanner: ZBar + ZXing + Quagga2 + BarcodeDetector!)
                    window._vbkBarcodeLastDiagnostics = { engine: 'multi-engine', isAndroid: Boolean(isAndroid), isIos: Boolean(isIos) };
                    ensureV57Zxing().then((loaded) => {
                        if (loaded && _v57Running) getV57ZxingTools();
                    }).catch(() => { });

                    const hasAnyLocalEngine = () => Boolean((window.zbarWasm && typeof window.zbarWasm.scanImageData === 'function') || (window.ZXing && (_v57ZxingReader || _v57ZxingMulti)) || (window.Quagga && typeof window.Quagga.decodeSingle === 'function') || ('BarcodeDetector' in window));
                    if (status) status.textContent = '🟢 Live Camera ON — Hold barcode ~15cm away inside box!';
                    const frameCvs = document.createElement('canvas');
                    const frameCtx = frameCvs.getContext('2d', { willReadFrequently: true });
                    let polyDetector = null;
                    try {
                        if ('BarcodeDetector' in window) {
                            polyDetector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code'] });
                        }
                    } catch (_) { }
                    let imgBusy = false;
                    let tickIdx = 0;
                    let missStreak = 0;

                    const emitScannedCode = (raw) => {
                        const code = String(raw || '').trim();
                        if (!code || code.length < 4 || !_v57Running) return false;
                        missStreak = 0;
                        const isTargetMode = typeof vbkBarcodeTargetInputId !== 'undefined' && Boolean(vbkBarcodeTargetInputId);
                        if (status) status.textContent = `✅ Scanned: ${code}`;
                        window.handleScannedBarcodeValue(code);
                        if (isTargetMode) _v57Running = false;
                        return true;
                    };

                    const tickMultiEngine = async () => {
                        if (!_v57Running || !_v57Stream) return;
                        try {
                            if (!imgBusy && video.readyState >= 2 && video.videoWidth > 0 && frameCtx) {
                                imgBusy = true;
                                tickIdx++;
                                const vw = video.videoWidth, vh = video.videoHeight;
                                // Rotate between tight horizontal barcode band & wider center band for crisp iPhone/Windows focus
                                const cropBand = true; // v113 always center band: less pixels, faster+cooler
                                const sx = cropBand ? Math.round(vw * 0.08) : 0;
                                const sy = cropBand ? Math.round(vh * (isIos ? 0.28 : 0.22)) : 0;
                                const sw = cropBand ? Math.round(vw * 0.84) : vw;
                                const sh = cropBand ? Math.round(vh * (isIos ? 0.34 : 0.44)) : vh;
                                const maxW = isIos ? 960 : 1280, sc = Math.min(1, maxW / Math.max(sw, 1));
                                const _nw=Math.max(1,Math.round(sw*sc)),_nh=Math.max(1,Math.round(sh*sc));
                                if(frameCvs.width!==_nw)frameCvs.width=_nw;
                                if(frameCvs.height!==_nh)frameCvs.height=_nh;
                                try {
                                    frameCtx.filter = (tickIdx % 3 === 0) ? 'grayscale(1) contrast(1.45) brightness(1.05)' : 'none';
                                } catch (_) { }
                                frameCtx.drawImage(video, sx, sy, sw, sh, 0, 0, frameCvs.width, frameCvs.height);
                                try { frameCtx.filter = 'none'; } catch (_) { }

                                const hit = await vbkDecodeCanvasAllEngines(frameCvs, frameCtx, {
                                    polyDetector,
                                    allowQuagga: (isIos ? (tickIdx % 4 === 1) : (tickIdx % 2 === 1)), heavyPass: (tickIdx % 5 === 0),
                                    quaggaLocate: (tickIdx % 6 === 1),
                                    allowSlowZxingImg: (tickIdx % 6 === 0),
                                    tryMirrored: Boolean(window._vbkBarcodeMirrorMode)
                                });
                                if (hit) {
                                    emitScannedCode(hit);
                                } else {
                                    missStreak++;
                                    if (missStreak >= 14 && status) {
                                        status.textContent = '⚠️ Barcode not clear — hold steady ~15cm away in bright light!';
                                    }
                                }
                            }
                        } catch (_) { }
                        finally { imgBusy = false; }
                        if (_v57Running) _v57RafTimer = setTimeout(tickMultiEngine, hasAnyLocalEngine() ? (isIos ? 65 : 55) : 200);
                    };
                    tickMultiEngine();
                    return;
                } catch (err) {
                    stopV57BarcodeEngine();
                    const name = err && err.name ? err.name : 'UnknownError';
                    const messages = {
                        NotAllowedError: 'Camera permission denied. On iPhone: Settings → Safari → Camera → Allow.',
                        PermissionDeniedError: 'Camera permission denied. On iPhone: Settings → Safari → Camera → Allow.',
                        SecurityError: 'Camera requires HTTPS (Netlify / localhost).',
                        NotFoundError: 'No camera device found on this device.',
                        NotReadableError: 'Camera is already in use by another app or tab.',
                        OverconstrainedError: 'Requested camera mode not supported on this device.'
                    };
                    const friendly = '⚠️ ' + (messages[name] || ('Camera start error: ' + name + '. Please allow camera access and retry.'));
                    if (status) status.textContent = friendly;
                    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError' || name === 'NotFoundError') {
                        alert(friendly);
                    }
                }
            };

            /* =========================================================================
               HARDWARE BARCODE MACHINE ENGINE (USB / BLUETOOTH HID GUN + USB SERIAL COM)
               ========================================================================= */
            const vbkHwState = window._vbkHardwareBarcodeMachine = {
                mode: 'camera', // 'camera' | 'gun' | 'serial'
                bgActive: localStorage.getItem('vbk_hw_gun_bg_v1') === '1',
                serialPort: null,
                serialReader: null,
                serialConnected: false,
                buffer: '',
                lastKeyAt: 0,
                flushTimer: null
            };

            function emitHardwareMachineScan(code, sourceLabel) {
                const clean = String(code || '').replace(/[\r\n\t]+/g, '').trim();
                if (!clean || clean.length < 3 || !window.currentUser) return false;
                const statusEl = document.getElementById('barcodeCamStatus');
                const gunEl = document.getElementById('vbkBcGunStatus');
                const manEl = document.getElementById('manualBarcodeInput');
                if (statusEl) statusEl.textContent = `✅ ${sourceLabel}: ${clean}`;
                if (gunEl && sourceLabel.includes('Gun')) gunEl.textContent = `✅ Scanned: ${clean}`;
                if (manEl) manEl.value = '';
                if (typeof window.handleScannedBarcodeValue === 'function') {
                    window.handleScannedBarcodeValue(clean);
                }
                return true;
            }

            window.toggleVbkBarcodeMachinePanel = function (forceOpen) {
                const panel = document.getElementById('vbkBarcodeMachinePanel');
                const btn = document.getElementById('btnBcMachinePanel');
                if (!panel) return;
                const shouldShow = typeof forceOpen === 'boolean' ? forceOpen : panel.classList.contains('hidden');
                panel.classList.toggle('hidden', !shouldShow);
                if (btn) {
                    btn.className = shouldShow
                        ? 'px-2.5 py-1.5 rounded-xl bg-indigo-500 text-white border border-indigo-300 text-[11px] font-black whitespace-nowrap active:scale-95 transition'
                        : 'px-2.5 py-1.5 rounded-xl bg-indigo-500/25 hover:bg-indigo-500/35 border border-indigo-400/50 text-indigo-100 text-[11px] font-black whitespace-nowrap active:scale-95 transition';
                }
                const chk = document.getElementById('vbkHwGunBgChk');
                if (chk) chk.checked = vbkHwState.bgActive;
            };

            window.setVbkBarcodeMachineMode = function (mode) {
                vbkHwState.mode = (mode === 'gun' || mode === 'serial') ? mode : 'camera';
                ['camera', 'gun', 'serial'].forEach(m => {
                    const b = document.getElementById('bcModeBtn_' + m);
                    if (!b) return;
                    b.className = (m === vbkHwState.mode)
                        ? 'px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black text-[11px]'
                        : 'px-2.5 py-1 rounded-lg bg-white/10 text-slate-200 font-bold text-[11px]';
                });
                const statusEl = document.getElementById('barcodeCamStatus');
                const manEl = document.getElementById('manualBarcodeInput');
                if (vbkHwState.mode === 'gun') {
                    stopV57BarcodeEngine();
                    if (statusEl) statusEl.textContent = '🔫 USB / Bluetooth Barcode Gun Ready — Scan anytime!';
                    if (manEl) setTimeout(() => manEl.focus(), 60);
                } else if (vbkHwState.mode === 'serial') {
                    stopV57BarcodeEngine();
                    if (statusEl) statusEl.textContent = vbkHwState.serialConnected
                        ? '🔌 USB Serial Barcode Machine Connected — Scan anytime!'
                        : '🔌 Click "Connect Machine" to pair USB Serial / COM scanner';
                } else {
                    window.startVbkBarcodeCamera();
                }
            };

            window.toggleVbkHwGunBackground = function (enabled) {
                vbkHwState.bgActive = Boolean(enabled);
                try { localStorage.setItem('vbk_hw_gun_bg_v1', vbkHwState.bgActive ? '1' : '0'); } catch (_) { }
            };

            window.connectVbkSerialBarcodeMachine = async function () {
                const stEl = document.getElementById('vbkBcSerialStatus');
                const connBtn = document.getElementById('vbkBcSerialConnectBtn');
                const discBtn = document.getElementById('vbkBcSerialDisconnBtn');
                if (!('serial' in navigator) || typeof navigator.serial.requestPort !== 'function') {
                    const msg = '⚠️ Web Serial requires Chrome or Edge on Windows/Mac/Android. Tip: USB/Bluetooth HID guns still work in "🔫 USB / BT Gun" mode without drivers!';
                    if (stEl) stEl.textContent = '⚠️ Use Chrome/Edge or HID Gun';
                    alert(msg);
                    return;
                }
                try {
                    const port = await navigator.serial.requestPort();
                    const baud = Number(document.getElementById('vbkBcSerialBaud')?.value || 9600) || 9600;
                    await port.open({ baudRate: baud });
                    vbkHwState.serialPort = port;
                    vbkHwState.serialConnected = true;
                    if (stEl) stEl.textContent = `🟢 Connected (${baud})`;
                    if (connBtn) connBtn.classList.add('hidden');
                    if (discBtn) discBtn.classList.remove('hidden');
                    const statusEl = document.getElementById('barcodeCamStatus');
                    if (statusEl) statusEl.textContent = `🔌 Serial Barcode Machine Live (${baud} baud)`;
                    const decoder = new TextDecoderStream();
                    port.readable.pipeTo(decoder.writable).catch(() => { });
                    const reader = decoder.readable.getReader();
                    vbkHwState.serialReader = reader;
                    let lineBuf = '';
                    (async () => {
                        try {
                            while (vbkHwState.serialConnected) {
                                const { value, done } = await reader.read();
                                if (done) break;
                                if (!value) continue;
                                lineBuf += value;
                                const parts = lineBuf.split(/[\r\n]+/);
                                lineBuf = parts.pop() || '';
                                for (const p of parts) {
                                    if (p && p.trim().length >= 3) emitHardwareMachineScan(p, 'Serial Machine');
                                }
                            }
                        } catch (_) { }
                    })();
                } catch (e) {
                    if (e && e.name === 'NotFoundError') return; // User canceled picker
                    if (stEl) stEl.textContent = '⚠️ Port busy or denied';
                }
            };

            window.disconnectVbkSerialBarcodeMachine = async function () {
                vbkHwState.serialConnected = false;
                try { if (vbkHwState.serialReader) { await vbkHwState.serialReader.cancel(); vbkHwState.serialReader = null; } } catch (_) { }
                try { if (vbkHwState.serialPort) { await vbkHwState.serialPort.close(); vbkHwState.serialPort = null; } } catch (_) { }
                const stEl = document.getElementById('vbkBcSerialStatus');
                const connBtn = document.getElementById('vbkBcSerialConnectBtn');
                const discBtn = document.getElementById('vbkBcSerialDisconnBtn');
                if (stEl) stEl.textContent = '⚪ Not Connected';
                if (connBtn) connBtn.classList.remove('hidden');
                if (discBtn) discBtn.classList.add('hidden');
            };

            // Global USB/Bluetooth HID Barcode Gun Fast-Keystroke Capture
            document.addEventListener('keydown', function (ev) {
                const bcModal = document.getElementById('vbkBarcodeModal');
                const modalOpen = Boolean(bcModal && !bcModal.classList.contains('hidden'));
                if (!modalOpen && !vbkHwState.bgActive) return;
                if (!modalOpen && document.getElementById('mainApp')?.classList.contains('hidden')) return;
                if (ev.ctrlKey || ev.altKey || ev.metaKey) return;

                const ae = document.activeElement;
                const isManualBcInp = ae && ae.id === 'manualBarcodeInput';
                const inEditableField = ae && !isManualBcInp && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT' || ae.isContentEditable);

                if (ev.key === 'Enter' || ev.key === 'Tab') {
                    if (isManualBcInp && ae.value && ae.value.trim().length >= 3) {
                        ev.preventDefault();
                        const val = ae.value;
                        ae.value = '';
                        emitHardwareMachineScan(val, 'Barcode Gun');
                        vbkHwState.buffer = '';
                        return;
                    }
                    if (!inEditableField && vbkHwState.buffer.length >= 4) {
                        ev.preventDefault();
                        const code = vbkHwState.buffer;
                        vbkHwState.buffer = '';
                        clearTimeout(vbkHwState.flushTimer);
                        emitHardwareMachineScan(code, 'Barcode Gun');
                    } else {
                        vbkHwState.buffer = '';
                    }
                    return;
                }

                if (ev.key && ev.key.length === 1 && !inEditableField && !isManualBcInp) {
                    const now = Date.now();
                    if (now - vbkHwState.lastKeyAt > 65) vbkHwState.buffer = '';
                    vbkHwState.lastKeyAt = now;
                    vbkHwState.buffer += ev.key;
                    clearTimeout(vbkHwState.flushTimer);
                    vbkHwState.flushTimer = setTimeout(() => {
                        if (vbkHwState.buffer.length >= 6 && (modalOpen || vbkHwState.bgActive)) {
                            // Some barcode guns omit Enter suffix — auto-commit long rapid bursts safely
                            const code = vbkHwState.buffer;
                            vbkHwState.buffer = '';
                            emitHardwareMachineScan(code, 'Barcode Gun');
                        } else {
                            vbkHwState.buffer = '';
                        }
                    }, 95);
                }
            }, true);

            /* =========================================================================
               PART B: PURE MULTI-ITEM PHOTO BILLING (USES SAVED STOCK UPDATE PHOTOS)
               ========================================================================= */
            function loadImgV57(src) {
                return new Promise((resolve, reject) => {
                    const img = new Image();
                    img.crossOrigin = 'anonymous';
                    img.onload = () => resolve(img);
                    img.onerror = reject;
                    img.src = src;
                });
            }

            function fileToDataUrlV57(file) {
                return new Promise((resolve, reject) => {
                    const r = new FileReader();
                    r.onload = () => resolve(r.result);
                    r.onerror = reject;
                    r.readAsDataURL(file);
                });
            }

            function computeRegionFeature(img, rx, ry, rw, rh) {
                const S = 16;
                const cvs = document.createElement('canvas');
                cvs.width = S;
                cvs.height = S;
                const ctx = cvs.getContext('2d', { willReadFrequently: true });

                const iw = img.naturalWidth || img.width || 100;
                const ih = img.naturalHeight || img.height || 100;
                ctx.drawImage(
                    img,
                    Math.round(iw * rx),
                    Math.round(ih * ry),
                    Math.max(1, Math.round(iw * rw)),
                    Math.max(1, Math.round(ih * rh)),
                    0, 0, S, S
                );

                const d = ctx.getImageData(0, 0, S, S).data;
                const hist = new Float32Array(24);
                const grid = new Float32Array(S * S * 3);
                let mr = 0, mg = 0, mb = 0;
                const n = S * S;

                for (let i = 0; i < n; i++) {
                    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
                    mr += r; mg += g; mb += b;
                    hist[Math.min(7, r >> 5)]++;
                    hist[8 + Math.min(7, g >> 5)]++;
                    hist[16 + Math.min(7, b >> 5)]++;
                }
                mr /= n; mg /= n; mb /= n;
                for (let i = 0; i < n; i++) {
                    grid[i * 3] = (d[i * 4] - mr) / 128;
                    grid[i * 3 + 1] = (d[i * 4 + 1] - mg) / 128;
                    grid[i * 3 + 2] = (d[i * 4 + 2] - mb) / 128;
                }
                return { hist, grid };
            }

            function cosSimV57(a, b) {
                let dot = 0, na = 0, nb = 0;
                for (let i = 0; i < a.length; i++) {
                    dot += a[i] * b[i];
                    na += a[i] * a[i];
                    nb += b[i] * b[i];
                }
                return (!na || !nb) ? 0 : dot / (Math.sqrt(na) * Math.sqrt(nb));
            }

            function featureScore(f1, f2) {
                const h = cosSimV57(f1.hist, f2.hist);
                const g = Math.max(0, cosSimV57(f1.grid, f2.grid));
                return h * 0.68 + g * 0.32;
            }

            window.handlePhotoBillingImage = async function (ev) {
                const file = ev && ev.target && ev.target.files && ev.target.files[0];
                if (!file) return;

                const statusBox = document.getElementById('photoBillStatusBox');
                const listBox = document.getElementById('photoBillResultsList');
                const prevWrap = document.getElementById('photoBillPreviewWrap');
                const prevImg = document.getElementById('photoBillPreviewImg');
                const footer = document.getElementById('photoBillFooter');

                if (listBox) listBox.innerHTML = '';
                if (footer) footer.classList.add('hidden');

                const allProds = (window.currentUser && Array.isArray(currentUser.products)) ? currentUser.products : [];
                const photoProds = allProds.filter(p => p.image && typeof p.image === 'string' && !p.image.startsWith('data:image/svg'));

                if (!photoProds.length) {
                    if (statusBox) {
                        statusBox.innerHTML = '⚠️ <b>No product photo in Stock Update!</b> First upload product photos in Advance → Stock Update, then Photo Billing will auto-bill.';
                    }
                    if (ev && ev.target) ev.target.value = '';
                    return;
                }

                if (statusBox) statusBox.innerHTML = `⏳ <b>Matching against your ${photoProds.length} saved stock photo(s)...</b>`;

                try {
                    const dataUrl = await fileToDataUrlV57(file);
                    if (prevImg && prevWrap) {
                        prevImg.src = dataUrl;
                        prevWrap.classList.remove('hidden');
                    }
                    const capImg = await loadImgV57(dataUrl);

                    // Precompute features for all saved Stock Update product photos
                    const stockFps = [];
                    for (const p of photoProds) {
                        try {
                            const pImg = await loadImgV57(p.image);
                            stockFps.push({
                                product: p,
                                full: computeRegionFeature(pImg, 0, 0, 1, 1),
                                center: computeRegionFeature(pImg, 0.12, 0.12, 0.76, 0.76)
                            });
                        } catch (e) { }
                    }

                    // Scan multiple regions of the captured photo so MULTIPLE products in 1 photo are detected!
                    const regions = [
                        // Full + center
                        [0, 0, 1, 1],
                        [0.12, 0.12, 0.76, 0.76],
                        // 2x2 quadrants (for 2-4 items side by side)
                        [0, 0, 0.52, 0.52], [0.48, 0, 0.52, 0.52],
                        [0, 0.48, 0.52, 0.52], [0.48, 0.48, 0.52, 0.52],
                        // 3x3 tiles (for many items on counter)
                        [0, 0, 0.36, 0.36], [0.32, 0, 0.36, 0.36], [0.64, 0, 0.36, 0.36],
                        [0, 0.32, 0.36, 0.36], [0.32, 0.32, 0.36, 0.36], [0.64, 0.32, 0.36, 0.36],
                        [0, 0.64, 0.36, 0.36], [0.32, 0.64, 0.36, 0.36], [0.64, 0.64, 0.36, 0.36]
                    ];

                    const bestScoreByProdId = {};
                    regions.forEach(([rx, ry, rw, rh]) => {
                        const rf = computeRegionFeature(capImg, rx, ry, rw, rh);
                        let bestP = null;
                        let bestS = 0;
                        for (const sf of stockFps) {
                            const s = Math.max(featureScore(rf, sf.full), featureScore(rf, sf.center));
                            if (s > bestS) {
                                bestS = s;
                                bestP = sf.product;
                            }
                        }
                        if (bestP && bestS >= 0.62) {
                            if (!bestScoreByProdId[bestP.id] || bestS > bestScoreByProdId[bestP.id].score) {
                                bestScoreByProdId[bestP.id] = { product: bestP, score: bestS };
                            }
                        }
                    });

                    const matchedList = Object.values(bestScoreByProdId).sort((a, b) => b.score - a.score);

                    // If 1 or more products matched -> Auto-add ALL detected items to Bill Cart & jump to Bill Cart!
                    if (matchedList.length > 0) {
                        let totalAdded = 0;
                        matchedList.forEach(m => {
                            if (typeof addToCart === 'function') addToCart(m.product.id, 1);
                            totalAdded += Number(m.product.sell || 0);
                        });
                        if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                        if (typeof closePhotoBillingModal === 'function') closePhotoBillingModal();
                        if (typeof setAppMode === 'function') setAppMode('simple');
                        if (typeof setSimpleTab === 'function') setSimpleTab('billing');

                        const cartHeading = document.getElementById('billCartHeading');
                        if (cartHeading) cartHeading.scrollIntoView({ behavior: 'auto', block: 'center' });

                        const names = matchedList.map(m => m.product.name).join(', ');
                        if (typeof setBillingAiStatus === 'function') {
                            setBillingAiStatus(`📸 Photo Bill: ${matchedList.length} item(s) added (${names}) → Bill Cart!`);
                        }
                        if (typeof showVbkPayNotification === 'function') {
                            showVbkPayNotification(
                                `📸 Photo Bill Added (${matchedList.length} items)`,
                                `${names} — ₹${totalAdded.toLocaleString('en-IN')}`,
                                true
                            );
                        }
                        return;
                    }

                    // If lighting was too dim, show saved stock photo items for 1-tap instant Bill Cart add
                    if (statusBox) {
                        statusBox.innerHTML = '⚡ <b>Saved Stock Photos:</b> Tap once to add directly to the Bill Cart!';
                    }
                    if (listBox) {
                        listBox.innerHTML = photoProds.slice(0, 8).map(p => `
            <button type="button" onclick="v56QuickPickPhotoProduct(${vbkIdArg(p.id)})" class="w-full p-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 flex items-center justify-between gap-2 text-left active:scale-95 transition">
              <div class="flex items-center gap-2.5 min-w-0">
                <img src="${p.image}" class="w-10 h-10 rounded-lg object-cover border border-white/20 shrink-0" />
                <div class="min-w-0">
                  <div class="font-extrabold text-emerald-200 truncate">${admEscHtml(p.name)}</div>
                  <div class="text-[10px] text-slate-300">Rate: ₹${p.sell}</div>
                </div>
              </div>
              <span class="px-3 py-1.5 rounded-lg bg-emerald-400 text-slate-950 font-black text-[10px] shrink-0">+ Bill Cart</span>
            </button>`).join('');
                    }
                    if (footer) footer.classList.remove('hidden');
                } catch (err) {
                    if (statusBox) statusBox.textContent = '⚠️ Please retry the photo scan.';
                } finally {
                    if (ev && ev.target) ev.target.value = '';
                }
            };
        })();
    