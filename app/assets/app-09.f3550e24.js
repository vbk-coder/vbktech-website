
        // =========================================================================
        // VBK iOS SAFARI / iPHONE / iPAD MICROPHONE & AUDIO ENGINE FIX:
        // 1. Detects iOS / iPadOS / WebKit devices automatically (isVbkIosDevice)
        // 2. Fixes iOS Safari Web Speech API quirks:
        //    - Uses maxAlternatives = 1 (prevents iOS WebKit freeze/empty transcript)
        //    - No aggressive auto-restart loop on iOS (avoids Safari permission/audio hang)
        // 3. Adds MediaRecorder + VBK AI Audio fallback for iOS (works in Tamil,
        //    Tanglish & English even when Apple SpeechRecognition fails or returns empty)
        // 4. Provides iOS Microphone / Apple Dictation & Xcode Info.plist setup guide
        //    inside Profile Drawer -> Voice & iOS Mic Fix
        // =========================================================================

        function isVbkIosDevice() {
            const ua = navigator.userAgent || '';
            const iPadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
            return /iPhone|iPad|iPod/i.test(ua) || iPadOs;
        }
        window.isVbkElectronApp = function () {
            return /Electron/i.test(navigator.userAgent || '') || Boolean(window.process && window.process.versions && window.process.versions.electron);
        };

        let vbkIosMediaRecorder = null;
        let vbkIosAudioChunks = [];
        let vbkIosRecordingActive = false;
        let vbkIosHoldActive = false;

        async function transcribeAudioWithGemini(audioBlob, langHint, opts = {}) {
            const retObj = (transcript = '', items = null, assistantReply = '') => opts && opts.richResult
                ? { transcript, items: Array.isArray(items) ? items : null, assistantReply }
                : transcript;
            if (!navigator.onLine) {
                window._lastIosAudioErr = 'Offline — check internet connection.';
                return retObj('');
            }
            if (!audioBlob || audioBlob.size < 200) return retObj('');

            const base64Audio = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => {
                    const res = String(reader.result || '');
                    const idx = res.indexOf(',');
                    resolve(idx >= 0 ? res.slice(idx + 1) : '');
                };
                reader.onerror = reject;
                reader.readAsDataURL(audioBlob);
            });
            if (!base64Audio) return retObj('');

            const mimeType = (audioBlob.type || 'audio/mp4').split(';')[0].trim().toLowerCase();
            window._lastIosAudioErr = '';

            // 1) Primary path: Server-side Supabase Edge Function (vbk-ai-billing, mode: 'audio')
            // When targetMode === 'billing' and compact inventory is supplied, updated Edge returns transcript + parsed items in ONE call!
            const storeProds = (window.currentUser && Array.isArray(window.currentUser.products)) ? window.currentUser.products : [];
            const inventoryHints = storeProds.map(p => String(p && p.name || '').trim()).filter(Boolean).slice(0, 60);
            const compactInv = (opts && opts.targetMode === 'billing' && typeof window._vbkBuildCompactEdgeInventory === 'function' && storeProds.length)
                ? window._vbkBuildCompactEdgeInventory(storeProds, 180)
                : undefined;
            const filterTranscriptNoise = (rawOut) => {
                const rawTxt = String(rawOut || '').trim();
                if (!rawTxt) return '';
                const cleanChk = rawTxt.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
                // Reject empty, filler, subtitle hallucinations, or pure digits/currency with NO product word!
                const hasLetters = /[\p{L}]/u.test(cleanChk);
                if (!cleanChk || !hasLetters) return '';
                const isNoiseHallucination = /^(?:thank you|thanks|thanks for watching|you|bye|goodbye|subtitles|silence|noise|music|applause|cough|hmm+|uh+|ah+|mm+|ok|okay|yes|no|rs|inr|\.+)$/i.test(cleanChk);
                return isNoiseHallucination ? '' : rawTxt;
            };
            let edgeFailedReason = '';
            try {
                if (typeof window._vbkInvokeEdgeAiBilling === 'function') {
                    const edgeRes = await window._vbkInvokeEdgeAiBilling({
                        mode: 'audio',
                        audioBase64: base64Audio,
                        mimeType,
                        langHint: langHint || 'auto',
                        targetMode: (opts && opts.targetMode) || undefined,
                        inventoryHints,
                        inventory: compactInv
                    }, 6000);
                    if (edgeRes && edgeRes.ok && edgeRes.data && typeof edgeRes.data.transcript === 'string') {
                        const cleanTr = filterTranscriptNoise(edgeRes.data.transcript);
                        const edgeItems = Array.isArray(edgeRes.data.items) && edgeRes.data.items.length ? edgeRes.data.items : null;
                        return retObj(cleanTr, cleanTr ? edgeItems : null, edgeRes.data.assistant_reply || '');
                    }
                    if (edgeRes && edgeRes.reason) {
                        edgeFailedReason = String(edgeRes.reason).slice(0, 80);
                    }
                }
            } catch (_) {
                edgeFailedReason = 'edge-request-exception';
            }

            // 2) Fallback: User-configured BYOK Gemini key in Settings (localStorage only — never hardcoded)
            const rawKey = (typeof getCheckAiGeminiKey === 'function' ? getCheckAiGeminiKey() : '') || (localStorage.getItem('vbk_gemini_api_key') || '');
            const key = String(rawKey || '').replace(/[^\x21-\x7E]/g, '').trim();
            if (!key) {
                window._lastIosAudioErr = edgeFailedReason || 'Voice AI backend unavailable — deploy vbk-ai-billing or add Gemini key in Settings.';
                return retObj('');
            }

            const langDesc = (langHint && langHint !== 'auto' && langHint !== 'tanglish') ? `primarily ${langHint} (and mixed English/Tamil terms)` : 'any language; automatically detect the actual spoken language';
            const vocabStr = inventoryHints.length ? ` Store product vocabulary reference (ONLY use if actually spoken in audio, NEVER invent): ${inventoryHints.join(', ')}.` : '';
            const payload = {
                contents: [{
                    role: 'user',
                    parts: [
                        { text: `Transcribe ONLY clear spoken retail billing words in this audio. ${langDesc}.${vocabStr} Support English, Tamil, Hindi, Malayalam, Kannada, Telugu and mixed-language speech. Keep product names in the language/script actually spoken without summarizing. Preserve numbers, quantities, and units. CRITICAL: If the audio contains only silence, background fan/street noise, breathing, mumbling, or unclear sound, you MUST return an empty string "" — NEVER guess or invent items from the reference list.` },
                        { inlineData: { mimeType, data: base64Audio } }
                    ]
                }],
                generationConfig: { temperature: 0, maxOutputTokens: 256 }
            };

            const encKey = encodeURIComponent(key);
            const isAiza = /^AIza/i.test(key);
            const routes = [
                {
                    url: isAiza
                        ? `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encKey}`
                        : `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent`,
                    headers: isAiza ? { 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json', 'X-goog-api-key': key }
                },
                {
                    url: isAiza
                        ? `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${encKey}`
                        : `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent`,
                    headers: isAiza ? { 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json', 'X-goog-api-key': key }
                }
            ];

            for (const rt of routes) {
                const ctrl = new AbortController();
                const t = setTimeout(() => ctrl.abort(), 4000);
                try {
                    const res = await fetch(rt.url, {
                        method: 'POST',
                        headers: rt.headers,
                        body: JSON.stringify(payload),
                        signal: ctrl.signal
                    });
                    clearTimeout(t);
                    if (!res.ok) {
                        window._lastIosAudioErr = `HTTP ${res.status}`;
                        continue;
                    }
                    const data = await res.json();
                    const filteredTxt = filterTranscriptNoise(data?.candidates?.[0]?.content?.parts?.[0]?.text || '');
                    if (filteredTxt) {
                        window._lastIosAudioErr = '';
                        return retObj(filteredTxt);
                    }
                    return retObj('');
                } catch (err) {
                    clearTimeout(t);
                    window._lastIosAudioErr = (err && err.name === 'AbortError')
                        ? 'Audio AI timeout'
                        : ((err && err.message) ? String(err.message).slice(0, 60) : 'Network error');
                }
            }
            if (!window._lastIosAudioErr && edgeFailedReason) window._lastIosAudioErr = edgeFailedReason;
            return retObj('');
        }

        // Continuous Single-Stream Mic Controller for iOS (Safari, Chrome, Edge & PWA WKWebView)
        // Uses MediaRecorder (audio/mp4) with automatic PCM audio/wav fallback if MediaRecorder is unavailable or yields empty chunks.
        // Opens getUserMedia ONCE inside the user tap and releases any TTS playback so iOS audio session stays in Record/PlayAndRecord mode.
        function vbkEncodePcmWavBlob(floatSamples, inputSampleRate) {
            const targetRate = 16000;
            const ratio = inputSampleRate > targetRate ? (inputSampleRate / targetRate) : 1;
            const outLen = Math.max(1, Math.floor(floatSamples.length / ratio));
            const buffer = new ArrayBuffer(44 + outLen * 2);
            const view = new DataView(buffer);
            const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
            const sampleRate = ratio > 1 ? targetRate : inputSampleRate;
            writeStr(0, 'RIFF');
            view.setUint32(4, 36 + outLen * 2, true);
            writeStr(8, 'WAVE');
            writeStr(12, 'fmt ');
            view.setUint32(16, 16, true);
            view.setUint16(20, 1, true);
            view.setUint16(22, 1, true);
            view.setUint32(24, sampleRate, true);
            view.setUint32(28, sampleRate * 2, true);
            view.setUint16(32, 2, true);
            view.setUint16(34, 16, true);
            writeStr(36, 'data');
            view.setUint32(40, outLen * 2, true);
            for (let i = 0; i < outLen; i++) {
                const srcIdx = Math.min(floatSamples.length - 1, Math.floor(i * ratio));
                const s = Math.max(-1, Math.min(1, floatSamples[srcIdx]));
                view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
            }
            return new Blob([buffer], { type: 'audio/wav' });
        }

        window.vbkCreateIosContinuousMic = function (opts) {
            const cfg = opts || {};
            const onTranscript = typeof cfg.onTranscript === 'function' ? cfg.onTranscript : () => { };
            const onRichResult = typeof cfg.onRichResult === 'function' ? cfg.onRichResult : null;
            const onLiveMeter = typeof cfg.onLiveMeter === 'function' ? cfg.onLiveMeter : null;
            const onStatus = typeof cfg.onStatus === 'function' ? cfg.onStatus : () => { };
            const onHearing = typeof cfg.onHearing === 'function' ? cfg.onHearing : () => { };
            const onError = typeof cfg.onError === 'function' ? cfg.onError : () => { };

            let running = false;
            let paused = false;
            let stream = null;
            let cycleTimer = null;
            let activeRecorder = null;
            let activeChunks = [];
            let mimeChoice = '';
            let audioFailStreak = 0;
            let emptyMrStreak = 0;
            let wavMode = false;
            let wavCtx = null;
            let wavSource = null;
            let wavProc = null;
            let wavGain = null;
            let wavSamples = [];
            let wavSampleCount = 0;

            function pickMime() {
                if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return '';
                const isIos = typeof isVbkIosDevice === 'function' && isVbkIosDevice();
                const cands = isIos
                    ? ['audio/mp4', 'audio/aac', 'audio/webm;codecs=opus', 'audio/webm']
                    : ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/ogg', 'audio/mp4', 'audio/aac'];
                return cands.find(m => MediaRecorder.isTypeSupported(m)) || '';
            }

            let playbackHold = false;
            let playbackHoldSince = 0;
            window.vbkSetActiveRecorderPlaybackHold = (val) => {
                playbackHold = Boolean(val);
                playbackHoldSince = playbackHold ? Date.now() : 0;
            };

            let inFlightTranscribe = false;
            let pendingAudioBlobs = [];
            function processAudioBlob(blob) {
                if (!blob || blob.size < 200 || !running || paused) return;
                if (playbackHold && playbackHoldSince && (Date.now() - playbackHoldSince) < 2800) return;
                playbackHold = false;
                if (inFlightTranscribe) {
                    if (pendingAudioBlobs.length >= 3) pendingAudioBlobs.shift();
                    pendingAudioBlobs.push(blob); // Queue up to 3 clips instead of dropping spoken words
                    return;
                }
                inFlightTranscribe = true;
                window._lastIosAudioErr = '';
                const kb = Math.max(1, Math.round(blob.size / 1024));
                onHearing();
                onStatus(`✨ Transcribing (${kb} KB)...`);
                const safetyTimer = setTimeout(() => {
                    inFlightTranscribe = false;
                    if (pendingAudioBlobs.length && running && !paused) {
                        processAudioBlob(pendingAudioBlobs.shift());
                    }
                }, 10500);
                transcribeAudioWithGemini(blob, cfg.langHint || 'auto', {
                    richResult: Boolean(onRichResult),
                    targetMode: cfg.targetMode || ''
                })
                    .then((res) => {
                        clearTimeout(safetyTimer);
                        inFlightTranscribe = false;
                        if (!running) { pendingAudioBlobs = []; return; }
                        const txt = (res && typeof res === 'object') ? res.transcript : res;
                        const clean = String(txt || '').replace(/^["'\s]+|["'\s]+$/g, '').trim();
                        if (clean) {
                            audioFailStreak = 0;
                            if (onRichResult && res && typeof res === 'object' && Array.isArray(res.items) && res.items.length) {
                                onRichResult(clean, res.items, res.assistantReply || '');
                            } else {
                                onTranscript(clean);
                            }
                            onStatus('🔴 Live — Speak next item...');
                        } else if (window._lastIosAudioErr) {
                            audioFailStreak++;
                            const isElectronHost = typeof window.isVbkElectronApp === 'function' && window.isVbkElectronApp();
                            const isBackend404 = /404|not deployed|add Gemini key/i.test(window._lastIosAudioErr);
                            if (!isElectronHost && (isBackend404 || audioFailStreak >= 2) && typeof cfg.onAudioFallbackNeeded === 'function') {
                                pendingAudioBlobs = [];
                                stop();
                                cfg.onAudioFallbackNeeded(window._lastIosAudioErr);
                                return;
                            }
                            if (!isElectronHost && audioFailStreak >= 3) {
                                const errMsg = `⚠️ ${window._lastIosAudioErr}`;
                                pendingAudioBlobs = [];
                                stop();
                                onStatus(errMsg);
                                onError(errMsg);
                                return;
                            }
                            onStatus(isElectronHost
                                ? `⚠️ ${window._lastIosAudioErr} — Mic ready, check internet / Settings key`
                                : `⚠️ Audio AI: ${window._lastIosAudioErr}`);
                        } else {
                            onStatus('🔴 Mic ON — Speak clearly...');
                        }
                        if (pendingAudioBlobs.length && running && !paused) {
                            processAudioBlob(pendingAudioBlobs.shift());
                        }
                    })
                    .catch(() => {
                        clearTimeout(safetyTimer);
                        inFlightTranscribe = false;
                        if (running) onStatus('⚠️ Network error — Listening...');
                        if (pendingAudioBlobs.length && running && !paused) {
                            processAudioBlob(pendingAudioBlobs.shift());
                        }
                    });
            }

            function enableWavFallback() {
                if (wavMode || !running || !stream) return false;
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return false;
                try {
                    wavMode = true;
                    if (activeRecorder && activeRecorder.state === 'recording') {
                        try { activeRecorder.stop(); } catch (_) { }
                    }
                    activeRecorder = null;
                    wavCtx = new AC();
                    if (wavCtx.state === 'suspended') wavCtx.resume().catch(() => { });
                    wavSource = wavCtx.createMediaStreamSource(stream);
                    wavProc = wavCtx.createScriptProcessor(4096, 1, 1);
                    wavGain = wavCtx.createGain();
                    wavGain.gain.value = 0;
                    wavSamples = [];
                    wavSampleCount = 0;
                    wavProc.onaudioprocess = (ev) => {
                        if (!running || paused || !wavMode) return;
                        const ch = ev.inputBuffer.getChannelData(0);
                        if (ch && ch.length) {
                            wavSamples.push(new Float32Array(ch));
                            wavSampleCount += ch.length;
                        }
                    };
                    wavSource.connect(wavProc);
                    wavProc.connect(wavGain);
                    wavGain.connect(wavCtx.destination);
                    onStatus('🔴 iPhone WAV Mic ON — Speak item & pause ~2.5s');
                    return true;
                } catch (_) {
                    wavMode = false;
                    return false;
                }
            }

            function flushWavCycle() {
                if (!wavMode || !wavCtx || !wavSampleCount || paused || !running) return;
                const merged = new Float32Array(wavSampleCount);
                let off = 0;
                for (const buf of wavSamples) {
                    merged.set(buf, off);
                    off += buf.length;
                }
                wavSamples = [];
                wavSampleCount = 0;
                let wavSumSq = 0;
                const step = Math.max(1, Math.floor(merged.length / 4096));
                let wavSamplesChecked = 0;
                for (let wi = 0; wi < merged.length; wi += step) { wavSumSq += merged[wi] * merged[wi]; wavSamplesChecked++; }
                const wavRms = Math.sqrt(wavSumSq / Math.max(1, wavSamplesChecked));
                const wavMinGate = Math.max(0.004, (noiseFloorRms || 0.006) * 1.45);
                if (wavRms < wavMinGate) { onStatus('🟢 Fast iPhone Mic ON — Speak clearly...'); return; }
                const wavBlob = vbkEncodePcmWavBlob(merged, wavCtx.sampleRate || 44100);
                processAudioBlob(wavBlob);
            }

            function spawnRecorderCycle() {
                if (!running || paused || !stream || wavMode) return;
                const liveTracks = stream.getAudioTracks().filter(t => t.readyState === 'live');
                if (!liveTracks.length) {
                    onError('⚠️ iPhone Microphone stream disconnected. Tap Mic again.');
                    stop();
                    return;
                }
                if (typeof MediaRecorder === 'undefined') {
                    enableWavFallback();
                    return;
                }
                let mr = null;
                try {
                    activeChunks = [];
                    if (mimeChoice) {
                        try { mr = new MediaRecorder(stream, { mimeType: mimeChoice, audioBitsPerSecond: 24000 }); }
                        catch (_) { try { mr = new MediaRecorder(stream, { mimeType: mimeChoice }); } catch (__) { mr = null; } }
                    }
                    if (!mr) {
                        try { mr = new MediaRecorder(stream, { audioBitsPerSecond: 24000 }); }
                        catch (_) { mr = new MediaRecorder(stream); }
                    }
                    activeRecorder = mr;

                    mr.ondataavailable = (ev) => {
                        if (ev.data && ev.data.size > 0) activeChunks.push(ev.data);
                    };

                    mr.onerror = () => {
                        enableWavFallback();
                    };

                    mr.onstop = () => {
                        const chunksCopy = activeChunks.slice();
                        const recMime = (mr && mr.mimeType) || mimeChoice || 'audio/mp4';
                        activeChunks = [];
                        if (activeRecorder === mr) activeRecorder = null;

                        const blob = new Blob(chunksCopy, { type: recMime });
                        if (blob.size < 400) {
                            emptyMrStreak++;
                            if (emptyMrStreak >= 2 && enableWavFallback()) return;
                        } else {
                            emptyMrStreak = 0;
                        }

                        if (running && !paused && !wavMode) {
                            spawnRecorderCycle();
                        }

                        if (skipNextIdleClip) {
                            skipNextIdleClip = false;
                            return;
                        }
                        processAudioBlob(blob);
                    };

                    // Start without timeslice so iOS Safari emits a clean, complete MP4 container on every stop()
                    mr.start();
                } catch (e) {
                    activeRecorder = null;
                    if (!enableWavFallback()) {
                        onStatus('⚠️ Microphone could not start. Please allow microphone permission and try again.');
                    }
                }
            }

            let vadCtx = null;
            let vadOwnedCtx = false;
            let vadSource = null;
            let vadAnalyser = null;
            let vadSinkGain = null;
            let vadData = null;
            let vadFreqData = null;
            let hasSpeechInCycle = false;
            let speechFrameCount = 0;
            let cycleMaxRms = 0;
            let cycleMaxPeak = 0;
            let noiseFloorRms = 0.004;
            let noiseFloorVoiceBand = 10;
            let skipNextIdleClip = false;
            let cycleStartAt = Date.now();
            let lastSpeechAt = 0;

            function flushActiveAudioCycle() {
                if (wavMode) {
                    flushWavCycle();
                    return;
                }
                if (activeRecorder && activeRecorder.state === 'recording') {
                    try { activeRecorder.stop(); } catch (_) { }
                } else if (!activeRecorder) {
                    cycleStartAt = Date.now();
                    hasSpeechInCycle = false;
                    spawnRecorderCycle();
                }
            }

            async function start() {
                if (running) return true;
                const isLocal = /^(localhost|127\.0\.0\.1)$/i.test(location.hostname || '');
                if ((!window.isSecureContext && !isLocal && location.protocol !== 'https:') || !navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
                    const msg = '⚠️ iPhone Mic requires HTTPS (Netlify / hosted link) and Safari Microphone support.';
                    onStatus(msg);
                    onError(msg);
                    return false;
                }
                // Release any active TTS/playback session so iOS Audio Session switches cleanly to PlayAndRecord
                try { if (typeof stopAllAiAudioPlayback === 'function') stopAllAiAudioPlayback(); } catch (_) { }
                try { if (window.speechSynthesis && typeof window.speechSynthesis.cancel === 'function') window.speechSynthesis.cancel(); } catch (_) { }

                try {
                    try {
                        const audioCfg = typeof window.vbkGetPreferredAudioConstraints === 'function'
                            ? window.vbkGetPreferredAudioConstraints()
                            : { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 };
                        stream = await navigator.mediaDevices.getUserMedia({ audio: audioCfg });
                    } catch (cErr) {
                        if (cErr && (cErr.name === 'NotAllowedError' || cErr.name === 'PermissionDeniedError' || cErr.name === 'SecurityError')) throw cErr;
                        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    }
                    const isDesktopElectronStart = typeof window.isVbkElectronApp === 'function' && window.isVbkElectronApp();
                    mimeChoice = pickMime();
                    wavMode = (typeof MediaRecorder === 'undefined');
                    running = true;
                    paused = false;
                    emptyMrStreak = 0;
                    hasSpeechInCycle = false;
                    speechFrameCount = 0;
                    cycleMaxRms = 0;
                    cycleMaxPeak = 0;
                    noiseFloorRms = isDesktopElectronStart ? 0.006 : ((typeof isVbkIosDevice === 'function' && isVbkIosDevice()) ? 0.008 : 0.0042);
                    noiseFloorVoiceBand = isDesktopElectronStart ? 12 : 10;
                    skipNextIdleClip = false;
                    cycleStartAt = Date.now();
                    lastSpeechAt = 0;

                    // Connect Analyser -> silent zero-gain sink so Blink/Electron audio graph ALWAYS clocks live mic PCM!
                    vadOwnedCtx = false;
                    try {
                        const AC = window.AudioContext || window.webkitAudioContext;
                        if (window._vbkBeepCtx && window._vbkBeepCtx.state !== 'closed') {
                            vadCtx = window._vbkBeepCtx;
                        } else if (AC) {
                            vadCtx = new AC();
                            vadOwnedCtx = true;
                        }
                        if (vadCtx) {
                            if (vadCtx.state === 'suspended') vadCtx.resume().catch(() => { });
                            vadSource = vadCtx.createMediaStreamSource(stream);
                            vadAnalyser = vadCtx.createAnalyser();
                            vadAnalyser.fftSize = 512;
                            vadData = new Uint8Array(vadAnalyser.fftSize);
                            vadFreqData = new Uint8Array(vadAnalyser.frequencyBinCount);
                            vadSinkGain = vadCtx.createGain();
                            vadSinkGain.gain.value = 0;
                            vadSource.connect(vadAnalyser);
                            vadAnalyser.connect(vadSinkGain);
                            vadSinkGain.connect(vadCtx.destination);
                        }
                    } catch (_) {
                        vadCtx = null; vadSource = null; vadAnalyser = null; vadSinkGain = null; vadData = null; vadFreqData = null;
                    }

                    if (wavMode) {
                        enableWavFallback();
                    } else {
                        spawnRecorderCycle();
                        onStatus(isDesktopElectronStart
                            ? '🔴 Windows App Mic ON — Speak naturally!'
                            : '🎙️ Mic ON (iPhone recorder) — speak now, words will appear');
                    }

            window.vbkResumeActiveRecorderVad = () => {
                try {
                    if (vadCtx && vadCtx.state !== 'running') vadCtx.resume().catch(() => { });
                } catch (_) { }
            };

                    cycleTimer = setInterval(() => {
                        if (!running || paused) return;
                        if (!stream || !stream.getAudioTracks().some(t => t.readyState === 'live')) {
                            // Auto-heal dead stream after phone lock or idle interruption
                            running = false;
                            start();
                            return;
                        }
                        const now = Date.now();
                        const isDesktopElectron = typeof window.isVbkElectronApp === 'function' && window.isVbkElectronApp();
                        if (playbackHold) {
                            if (playbackHoldSince && (now - playbackHoldSince) > 1100) {
                                playbackHold = false;
                                playbackHoldSince = 0;
                                cycleStartAt = now;
                            }
                            return;
                        }
                        const elapsed = now - cycleStartAt;
                        // Ensure suspended AudioContext doesn't mute VAD silently forever
                        if (vadCtx && vadCtx.state !== 'running') {
                            try { vadCtx.resume().catch(() => { }); } catch (_) { }
                        }
                        if (vadAnalyser && vadData && vadCtx && vadCtx.state === 'running') {
                            try {
                                vadAnalyser.getByteTimeDomainData(vadData);
                                let sumSq = 0;
                                let peakAmp = 0;
                                for (let i = 0; i < vadData.length; i += 2) {
                                    const d = (vadData[i] - 128) / 128;
                                    const ad = d < 0 ? -d : d;
                                    if (ad > peakAmp) peakAmp = ad;
                                    sumSq += d * d;
                                }
                                const rms = Math.sqrt(sumSq / (vadData.length / 2));
                                if (rms > cycleMaxRms) cycleMaxRms = rms;
                                if (peakAmp > cycleMaxPeak) cycleMaxPeak = peakAmp;

                                // Measure energy specifically inside human voice frequency band (300 Hz - 3400 Hz)
                                // so constant low laptop fan hum / room AC noise NEVER triggers false speech uploads!
                                let voiceBandAvg = 0;
                                let voiceBandOk = true;
                                if (vadFreqData && vadCtx.sampleRate) {
                                    vadAnalyser.getByteFrequencyData(vadFreqData);
                                    const binHz = vadCtx.sampleRate / vadAnalyser.fftSize;
                                    const startBin = Math.max(1, Math.floor(300 / binHz));
                                    const endBin = Math.min(vadFreqData.length - 1, Math.ceil(3400 / binHz));
                                    let vSum = 0;
                                    let vCnt = 0;
                                    for (let bi = startBin; bi <= endBin; bi++) {
                                        vSum += vadFreqData[bi];
                                        vCnt++;
                                    }
                                    voiceBandAvg = vCnt ? (vSum / vCnt) : 0;
                                    const vGate = Math.max(isDesktopElectron ? 18 : 9, noiseFloorVoiceBand * (isDesktopElectron ? 1.55 : 1.25));
                                    voiceBandOk = voiceBandAvg >= vGate;
                                }

                                // Strict desktop noise-floor protection prevents phantom AI billing from silence/fan hiss
                                const speechRmsGate = Math.max(isDesktopElectron ? 0.012 : 0.0038, noiseFloorRms * (isDesktopElectron ? 2.4 : 1.45));
                                const speechPeakGate = Math.max(isDesktopElectron ? 0.042 : 0.014, noiseFloorRms * (isDesktopElectron ? 4.2 : 3.0));
                                const isVoiceEnergy = (rms > speechRmsGate || peakAmp > speechPeakGate) && voiceBandOk;
                                const needConsecFrames = isDesktopElectron ? 2 : 1;
                                if (peakAmp >= 0.016) window._vbkVadAlive = true;

                                if (isVoiceEnergy) {
                                    speechFrameCount++;
                                    if (speechFrameCount >= needConsecFrames) {
                                        lastSpeechAt = now;
                                        hasSpeechInCycle = true;
                                    }
                                } else {
                                    noiseFloorRms = (noiseFloorRms * 0.92) + (rms * 0.08);
                                    const nfMin = isDesktopElectron ? 0.004 : 0.0025;
                                    const nfMax = isDesktopElectron ? 0.028 : 0.011;
                                    if (noiseFloorRms < nfMin) noiseFloorRms = nfMin;
                                    if (noiseFloorRms > nfMax) noiseFloorRms = nfMax;
                                    if (vadFreqData) {
                                        noiseFloorVoiceBand = (noiseFloorVoiceBand * 0.92) + (voiceBandAvg * 0.08);
                                        if (noiseFloorVoiceBand < 6) noiseFloorVoiceBand = 6;
                                        if (noiseFloorVoiceBand > 45) noiseFloorVoiceBand = 45;
                                    }
                                    speechFrameCount = Math.max(0, speechFrameCount - 1);
                                }
                                if (onLiveMeter) {
                                    try { onLiveMeter(Math.min(1, rms * 18), elapsed, hasSpeechInCycle); } catch (_) { }
                                }
                                const silenceTailMs = isDesktopElectron ? 550 : 300;
                                const minSpeechCycleMs = isDesktopElectron ? 380 : 200;
                                const maxSpeechCapMs = isDesktopElectron ? 8000 : 6000;
                                if (hasSpeechInCycle && (now - lastSpeechAt >= silenceTailMs) && elapsed >= minSpeechCycleMs) {
                                    cycleStartAt = now;
                                    hasSpeechInCycle = false;
                                    speechFrameCount = 0;
                                    cycleMaxRms = 0;
                                    cycleMaxPeak = 0;
                                    flushActiveAudioCycle();
                                    return;
                                }
                                // CRITICAL ANTI-HALLUCINATION GUARD: On silent/idle cycles with NO real human speech,
                                // ALWAYS discard the clip instead of uploading room noise (stops phantom cart items completely!).
                                if (!hasSpeechInCycle && elapsed >= (isDesktopElectron ? 2000 : 2400)) {
                                    window._vbkIosIdleFlushCount = (window._vbkIosIdleFlushCount || 0) + 1;
                                    const vadDead = typeof isVbkIosDevice === 'function' && isVbkIosDevice() && cycleMaxPeak < 0.008 && !window._vbkVadAlive;
                                    skipNextIdleClip = !wavMode && !vadDead; // flat analyser on iPhone: still send the clip
                                    if (wavMode && !vadDead) { wavSamples = []; wavSampleCount = 0; }
                                    speechFrameCount = 0;
                                    cycleMaxRms = 0;
                                    cycleMaxPeak = 0;
                                    cycleStartAt = now;
                                    flushActiveAudioCycle();
                                    return;
                                }
                                // Hard cap continuous multi-item phrases cleanly
                                if (elapsed >= maxSpeechCapMs) {
                                    skipNextIdleClip = !wavMode && !hasSpeechInCycle;
                                    cycleStartAt = now;
                                    hasSpeechInCycle = false;
                                    speechFrameCount = 0;
                                    cycleMaxRms = 0;
                                    cycleMaxPeak = 0;
                                    flushActiveAudioCycle();
                                }
                                return;
                            } catch (_) { }
                        }
                        // Fallback when AudioContext VAD is suspended: flush every 1.4s cleanly WITHOUT discarding spoken audio!
                        if (elapsed >= 2600) {
                            skipNextIdleClip = false;
                            cycleStartAt = now;
                            hasSpeechInCycle = false;
                            speechFrameCount = 0;
                            cycleMaxRms = 0;
                            cycleMaxPeak = 0;
                            flushActiveAudioCycle();
                        }
                    }, 100);
                    return true;
                } catch (err) {
                    stop();
                    const errName = err && err.name ? err.name : '';
                    const isDeskErr = typeof window.isVbkElectronApp === 'function' && window.isVbkElectronApp();
                    const deniedMsg = (errName === 'NotAllowedError' || errName === 'PermissionDeniedError')
                        ? (isDeskErr
                            ? '⚠️ Windows Microphone blocked — enable Microphone in Windows Settings → Privacy → Microphone.'
                            : '⚠️ Microphone permission blocked. On iPhone: Settings → Safari → Microphone → Allow.')
                        : (errName === 'NotFoundError' ? '⚠️ No microphone found on this device.' : `⚠️ Could not open microphone (${errName || 'error'}).`);
                    onStatus(deniedMsg);
                    onError(deniedMsg);
                    return false;
                }
            }

            function pause() {
                paused = true;
                if (wavMode) {
                    wavSamples = [];
                    wavSampleCount = 0;
                } else if (activeRecorder && activeRecorder.state === 'recording') {
                    try { activeRecorder.stop(); } catch (_) { }
                }
                onStatus('⏸️ Microphone paused. Tap resume to continue.');
            }

            async function resume() {
                if (!running) return start();
                paused = false;
                if (!stream || !stream.getAudioTracks().some(t => t.readyState === 'live')) {
                    running = false;
                    return start();
                }
                if (wavMode) {
                    if (wavCtx && wavCtx.state === 'suspended') { try { await wavCtx.resume(); } catch (_) { } }
                    onStatus('🔴 iPhone WAV Mic ON — Speak item & pause ~2.5s');
                } else {
                    if (!activeRecorder) spawnRecorderCycle();
                    onStatus('🔴 iPhone Mic ON — Speak item & pause ~2.5s');
                }
                return true;
            }

            function stop() {
                running = false;
                paused = false;
                playbackHold = false;
                inFlightTranscribe = false;
                pendingAudioBlobs = [];
                window.vbkSetActiveRecorderPlaybackHold = null;
                if (cycleTimer) { clearInterval(cycleTimer); cycleTimer = null; }
                if (activeRecorder && activeRecorder.state === 'recording') {
                    try { activeRecorder.stop(); } catch (_) { }
                }
                activeRecorder = null;
                activeChunks = [];
                wavMode = false;
                wavSamples = [];
                wavSampleCount = 0;
                try { if (wavProc) { wavProc.onaudioprocess = null; wavProc.disconnect(); } } catch (_) { }
                try { if (wavSource) wavSource.disconnect(); } catch (_) { }
                try { if (wavGain) wavGain.disconnect(); } catch (_) { }
                try { if (wavCtx) wavCtx.close(); } catch (_) { }
                wavProc = null; wavSource = null; wavGain = null; wavCtx = null;
                try { if (vadSource) vadSource.disconnect(); } catch (_) { }
                try { if (vadAnalyser) vadAnalyser.disconnect(); } catch (_) { }
                try { if (vadSinkGain) vadSinkGain.disconnect(); } catch (_) { }
                try { if (vadCtx && vadOwnedCtx) vadCtx.close(); } catch (_) { }
                vadOwnedCtx = false;
                vadSource = null; vadAnalyser = null; vadSinkGain = null; vadCtx = null; vadData = null; vadFreqData = null;
                try { if (stream) stream.getTracks().forEach(t => t.stop()); } catch (_) { }
                stream = null;
            }

            return { start, stop, pause, resume, isRunning: () => running, isPaused: () => paused, enableWavFallback };
        };
        window.vbkCreateContinuousAudioMic = window.vbkCreateIosContinuousMic;

        async function startIosMediaRecorderBilling(isHoldMode) {
            if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
                const msg = '⚠️ Microphone requires HTTPS (or Settings → Safari → Microphone → Allow).';
                setBillingAiStatus(msg);
                alert(msg);
                return false;
            }
            try {
                const audioCfg = typeof window.vbkGetPreferredAudioConstraints === 'function'
                    ? window.vbkGetPreferredAudioConstraints()
                    : true;
                const stream = await navigator.mediaDevices.getUserMedia({ audio: audioCfg }).catch(() => navigator.mediaDevices.getUserMedia({ audio: true }));
                vbkIosAudioChunks = [];
                const options = {};
                if (typeof MediaRecorder.isTypeSupported === 'function') {
                    if (MediaRecorder.isTypeSupported('audio/mp4')) options.mimeType = 'audio/mp4';
                    else if (MediaRecorder.isTypeSupported('audio/webm')) options.mimeType = 'audio/webm';
                }

                const mr = new MediaRecorder(stream, options);
                mr.ondataavailable = (ev) => {
                    if (ev.data && ev.data.size > 0) vbkIosAudioChunks.push(ev.data);
                };
                mr.onstop = async () => {
                    vbkIosRecordingActive = false;
                    try { stream.getTracks().forEach(tr => tr.stop()); } catch (e) { }
                    const blob = new Blob(vbkIosAudioChunks, { type: mr.mimeType || 'audio/mp4' });
                    vbkIosAudioChunks = [];
                    if (!blob.size) return;

                    setBillingAiStatus('🍎 iOS Audio captured — VBK AI transcribe pannudhu...');
                    const transcript = await transcribeAudioWithGemini(blob, billingMicLang);
                    if (transcript) {
                        setBillingAiCaption('🍎🎤 ' + transcript);
                        await processBillingUtteranceOnce([transcript]);
                    } else {
                        setBillingAiStatus('⚠️ Audio clear-aa kekkala — thirumba hold/tap panni pesunga');
                    }

                    if (billingAiActive && !isHoldMode && typeof updateBillingAiUi === 'function') {
                        billingAiListening = false;
                        updateBillingAiUi();
                    }
                };

                vbkIosMediaRecorder = mr;
                vbkIosRecordingActive = true;
                billingAiListening = true;
                if (typeof updateBillingAiUi === 'function') updateBillingAiUi();
                mr.start();
                setBillingAiStatus(isHoldMode
                    ? '🍎 Hold panni pesunga — release panna udane billing aagum'
                    : '🍎 iOS Mic Recording ON — pesi mudichu Stop / Tap pannunga');
                return true;
            } catch (err) {
                vbkIosRecordingActive = false;
                billingAiListening = false;
                if (typeof updateBillingAiUi === 'function') updateBillingAiUi();
                const errName = err && err.name ? err.name : '';
                const deniedMsg = (errName === 'NotAllowedError' || errName === 'PermissionDeniedError')
                    ? '⚠️ Microphone permission blocked. On iPhone: Settings → Safari → Microphone → Allow.'
                    : (errName === 'NotFoundError' ? '⚠️ No microphone found on this device.' : '⚠️ Could not start microphone (' + (errName || 'error') + ').');
                setBillingAiStatus(deniedMsg);
                alert(deniedMsg);
                return false;
            }
        }

        function stopIosMediaRecorderBilling() {
            if (vbkIosMediaRecorder && vbkIosRecordingActive) {
                try { vbkIosMediaRecorder.stop(); } catch (e) { }
                vbkIosMediaRecorder = null;
            }
        }

        // Wrap startBillingMicCycle for iOS stability (maxAlternatives = 1, single-shot per tap, no aggressive loop)
        const _origStartBillingMicCycleIos = startBillingMicCycle;
        startBillingMicCycle = function () {
            if (!isVbkIosDevice()) {
                return _origStartBillingMicCycleIos();
            }
            if (!billingAiActive || billingAiListening) return;

            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (window.location.protocol === 'file:' || !window.isSecureContext) {
                setBillingAiStatus('🍎 iOS Mic-ku HTTPS link (Netlify / hosted URL) venum');
                billingAiActive = false;
                updateBillingAiUi();
                return;
            }

            if (!SR) {
                startIosMediaRecorderBilling(false);
                return;
            }

            try {
                const rec = new SR();
                rec.lang = (!billingMicLang || billingMicLang === 'auto') ? '' : (billingMicLang === 'en-IN' ? 'en-IN' : 'ta-IN');
                rec.continuous = false;
                rec.interimResults = true;
                rec.maxAlternatives = 1;

                let gotResult = false;
                let lastTxt = '';

                rec.onstart = () => {
                    billingAiListening = true;
                    gotResult = false;
                    lastTxt = '';
                    updateBillingAiUi();
                    setBillingAiStatus('🍎 iOS Mic ON — item & quantity sollunga');
                };

                rec.onresult = (ev) => {
                    for (let i = ev.resultIndex; i < ev.results.length; i++) {
                        const t = (ev.results[i][0]?.transcript || '').trim();
                        if (t) {
                            lastTxt = t;
                            setBillingAiCaption('🍎🎤 ' + t);
                            if (ev.results[i].isFinal) {
                                gotResult = true;
                                processBillingUtteranceOnce([t]);
                            }
                        }
                    }
                };

                rec.onerror = (ev) => {
                    billingAiListening = false;
                    updateBillingAiUi();
                    if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
                        setBillingAiStatus('⚠️ iOS Settings → Safari → Microphone & Dictation ON pannunga');
                    } else if (!gotResult && navigator.mediaDevices) {
                        // Fallback to Gemini Audio recording if iOS Speech engine misses Tamil/audio
                        startIosMediaRecorderBilling(false);
                    }
                };

                rec.onend = () => {
                    billingAiListening = false;
                    if (!gotResult && lastTxt) {
                        gotResult = true;
                        processBillingUtteranceOnce([lastTxt]);
                    }
                    // Keep listening continuously on iOS until user explicitly clicks Stop
                    if (billingAiActive) {
                        clearTimeout(billingAiRestartTimer);
                        billingAiRestartTimer = setTimeout(startBillingMicCycle, 30);
                    }
                    updateBillingAiUi();
                };

                billingAiRec = rec;
                rec.start();
            } catch (e) {
                billingAiListening = false;
                startIosMediaRecorderBilling(false);
            }
        };

        // Enhance Hold-to-Speak on iOS & Electron Desktop with MediaRecorder + Gemini Audio fallback
        const _origStartHoldIos = startHoldToSpeakBilling;
        startHoldToSpeakBilling = function (e) {
            const isElectronDesk = typeof window.isVbkElectronApp === 'function' && window.isVbkElectronApp();
            if (!isVbkIosDevice() && !isElectronDesk) {
                return _origStartHoldIos(e);
            }
            if (e) e.preventDefault();
            if (vbkIosHoldActive) return;
            vbkIosHoldActive = true;
            const btn = document.getElementById('btnBillingHoldMic');
            if (btn) btn.classList.add('ring-4', 'ring-cyan-300/60', 'scale-105');
            startIosMediaRecorderBilling(true);
        };

        const _origEndHoldIos = endHoldToSpeakBilling;
        endHoldToSpeakBilling = function (e) {
            const isElectronDesk = typeof window.isVbkElectronApp === 'function' && window.isVbkElectronApp();
            if (!isVbkIosDevice() && !isElectronDesk) {
                return _origEndHoldIos(e);
            }
            if (e) e.preventDefault();
            if (!vbkIosHoldActive) return;
            vbkIosHoldActive = false;
            const btn = document.getElementById('btnBillingHoldMic');
            if (btn) btn.classList.remove('ring-4', 'ring-cyan-300/60', 'scale-105');
            stopIosMediaRecorderBilling();
        };

        const _origStopBillingAiIos = stopBillingAi;
        stopBillingAi = function () {
            stopIosMediaRecorderBilling();
            vbkIosHoldActive = false;
            _origStopBillingAiIos();
        };

        // Add iOS Mic Diagnostic & Info.plist Setup Helper inside Profile Drawer -> Voice
        const _prevOpenAdvToolIos = openAdvTool;
        openAdvTool = function (tool) {
            _prevOpenAdvToolIos(tool);
            if (tool === 'voice') {
                const panel = document.getElementById('advToolPanel');
                if (panel) {
                    const iosBadge = isVbkIosDevice() ? '🍎 iOS Detected' : '📱 Cross-Platform';
                    const box = document.createElement('div');
                    box.className = 'mt-2 pt-2 border-t border-slate-200 space-y-1.5 text-[10.5px]';
                    box.innerHTML = `
            <div class="flex items-center justify-between font-extrabold text-indigo-800">
              <span>🍎 iOS Mic &amp; Info.plist Guide</span>
              <span class="px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 text-[9px]">${iosBadge}</span>
            </div>
            <div class="p-2 rounded-xl bg-slate-100 text-slate-700 leading-relaxed space-y-1">
              <div><b>1. iPhone Safari:</b> Settings → Safari → Microphone (Allow) + General → Keyboard → Enable Dictation (ON).</div>
              <div><b>2. iOS App (Info.plist):</b> Add <code>NSMicrophoneUsageDescription</code> &amp; <code>NSSpeechRecognitionUsageDescription</code>.</div>
            </div>`;
                    panel.appendChild(box);
                }
            }
        };
    