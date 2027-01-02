
        (function () {
            'use strict';

            // ------------------------------------------------------------------
            // PHOTO AI: one live-photo analysis, explicit object-level detections,
            // bbox de-duplication, bounded request time, no weak local auto guesses.
            // ------------------------------------------------------------------
            const v83PhotoBusy = { file: false };
            const v83LivePresence = new Map();
            let v83LiveBusy = false;

            function v83GetProducts() {
                const u = window.currentUser || (typeof currentUser !== 'undefined' ? currentUser : null);
                return u && Array.isArray(u.products) ? u.products : [];
            }
            // VM / VAUTO guard (mode: localStorage vbk_voice_billing_mode, voice-modes asset owns toggle).
            // VAUTO: stocks la irukura product mattum, rate stocks lendhu — non-stock voice item add panna koodadhu.
            // VM: manual peru + qty + rate, stock la irukkanum nu illa.
            function v83VoiceBillingMode() {
                try {
                    if (typeof window.vbkGetVoiceBillingMode === 'function') return window.vbkGetVoiceBillingMode() === 'vm' ? 'vm' : 'vauto';
                    return localStorage.getItem('vbk_voice_billing_mode') === 'vm' ? 'vm' : 'vauto';
                } catch (_) { return 'vauto'; }
            }
            function v83PromptVoiceNotInStock(name) {
                const clean = String(name || '').trim() || 'Item';
                const msg = `❌ "${clean}" is not in stock — please add it to stock`;
                const st = document.getElementById('fsAiStatusLine');
                if (st) st.textContent = msg;
                if (typeof window.setBillingAiStatus === 'function') { try { window.setBillingAiStatus(msg); } catch (_) {} }
                if (typeof window.showBillingAiToast === 'function') { try { window.showBillingAiToast(msg, false); } catch (_) {} }
                try {
                    const ln = document.getElementById('billLeftCustomName');
                    if (ln) ln.value = clean;
                    const lb = document.getElementById('billLeftUnmatchedBadge');
                    if (lb) lb.classList.remove('hidden');
                } catch (_) {}
                if (window._vbkVoiceDiag) window._vbkVoiceDiag.status = msg.slice(0, 60);
                return msg;
            }
            window.vbkPromptVoiceNotInStock = v83PromptVoiceNotInStock;
            function v83ImageFromSrc(src) {
                return new Promise((resolve, reject) => {
                    const im = new Image();
                    if (src && !/^data:|^blob:/i.test(String(src))) {
                        try { im.crossOrigin = 'anonymous'; } catch (_) { }
                    }
                    im.onload = () => resolve(im);
                    im.onerror = reject;
                    im.src = src;
                });
            }
            let v83ReferenceSheetCache = { key: '', value: null, pending: null };
            try {
                window.addEventListener('vbk:products-updated', () => {
                    v83ReferenceSheetCache = { key: '', value: null, pending: null };
                    v83LivePresence.clear();
                });
            } catch (_) { }
            function v83ReferenceSheetKey(rows) {
                const u = window.currentUser || (typeof currentUser !== 'undefined' ? currentUser : null);
                const uid = String(u && (u.uniqueId || u.id) || '');
                return uid + '::' + rows.map(p => {
                    const im = String(p._localThumb || p.image || '');
                    let h = 2166136261;
                    for (let i = 0; i < im.length; i += Math.max(1, Math.floor(im.length / 96))) { h ^= im.charCodeAt(i); h = Math.imul(h, 16777619); }
                    return `${p.id}:${String(p.name || '')}:${im.length}:${h >>> 0}`;
                }).join('|');
            }
            async function v83BuildReferenceSheet(products) {
                const rows = (products || []).filter(p => {
                    const src = p && (p._localThumb || p.image);
                    return src && typeof src === 'string' && !src.startsWith('data:image/svg');
                }).slice(0, 48);
                if (!rows.length) return null;
                const cacheKey = v83ReferenceSheetKey(rows);
                if (v83ReferenceSheetCache.key === cacheKey && v83ReferenceSheetCache.value) return v83ReferenceSheetCache.value;
                if (v83ReferenceSheetCache.key === cacheKey && v83ReferenceSheetCache.pending) return v83ReferenceSheetCache.pending;
                v83ReferenceSheetCache.key = cacheKey;
                v83ReferenceSheetCache.pending = (async () => {
                    try {
                        const cols = 8, cw = 88, ch = 106, canvas = document.createElement('canvas');
                        canvas.width = cols * cw; canvas.height = Math.ceil(rows.length / cols) * ch;
                        const ctx = canvas.getContext('2d');
                        ctx.fillStyle = '#101827'; ctx.fillRect(0, 0, canvas.width, canvas.height);
                        const loaded = new Array(rows.length).fill(null);
                        let loadCursor = 0;
                        const workers = Array.from({ length: Math.min(6, rows.length) }, async () => {
                            while (true) {
                                const i = loadCursor++;
                                if (i >= rows.length) break;
                                const src = rows[i]._localThumb || rows[i].image;
                                try { loaded[i] = await v83ImageFromSrc(src); } catch (_) { loaded[i] = null; }
                            }
                        });
                        await Promise.all(workers);
                        for (let i = 0; i < rows.length; i++) {
                            const p = rows[i], im = loaded[i], x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
                            ctx.fillStyle = '#fff'; ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
                            if (im) {
                                try {
                                    const maxW = cw - 10, maxH = ch - 28, sc = Math.min(maxW / im.width, maxH / im.height);
                                    const dw = im.width * sc, dh = im.height * sc;
                                    ctx.drawImage(im, x + (cw - dw) / 2, y + 3 + (maxH - dh) / 2, dw, dh);
                                } catch (_) { }
                            }
                            ctx.fillStyle = '#0b1220'; ctx.fillRect(x + 2, y + ch - 22, cw - 4, 18);
                            ctx.fillStyle = '#fff'; ctx.font = 'bold 8px sans-serif';
                            ctx.fillText(`ID:${String(p.id)} ${String(p.name || '').slice(0, 11)}`, x + 4, y + ch - 9, cw - 8);
                        }
                        return canvas.toDataURL('image/jpeg', 0.58).split(',')[1];
                    } catch (sheetErr) {
                        console.warn('VBK reference sheet skipped (non-fatal):', sheetErr);
                        return null;
                    }
                })();
                try {
                    v83ReferenceSheetCache.value = await v83ReferenceSheetCache.pending;
                    return v83ReferenceSheetCache.value;
                } finally { v83ReferenceSheetCache.pending = null; }
            }
            function v83ImageBase64(source, w, h, maxDim = 1600, quality = 0.85) {
                const max = maxDim || 1024, scale = Math.min(1, max / Math.max(w || 640, h || 480, 1));
                const c = document.createElement('canvas');
                c.width = Math.max(1, Math.round((w || 640) * scale));
                c.height = Math.max(1, Math.round((h || 480) * scale));
                const ctx = c.getContext('2d', { willReadFrequently: false });
                if (ctx) {
                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = 'medium';
                    ctx.drawImage(source, 0, 0, c.width, c.height);
                }
                return c.toDataURL('image/jpeg', quality).split(',')[1];
            }
            function v83ExtractJson(txt) {
                const cleaned = String(txt || '').replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
                const start = cleaned.indexOf('{'), end = cleaned.lastIndexOf('}');
                if (start < 0 || end <= start) return null;
                try { return JSON.parse(cleaned.slice(start, end + 1)); } catch (_) { return null; }
            }
            function v83Box(item) {
                let b = item && (item.bbox || item.box || item.boundingBox || item.bounding_box);
                if (Array.isArray(b) && b.length >= 4) {
                    let a = b.slice(0, 4).map(Number); if (a.every(Number.isFinite)) {
                        // Accept normalized [x1,y1,x2,y2] or [x,y,width,height].
                        if (a[2] <= 1 && a[3] <= 1 && a[2] > a[0] && a[3] > a[1]) return a;
                        if (a[0] >= 0 && a[1] >= 0 && a[2] > 0 && a[3] > 0) return [a[0], a[1], a[0] + a[2], a[1] + a[3]];
                    }
                }
                if (b && typeof b === 'object') {
                    const x = Number(b.x ?? b.left), y = Number(b.y ?? b.top), w = Number(b.width ?? b.w), h = Number(b.height ?? b.h);
                    if ([x, y, w, h].every(Number.isFinite) && w > 0 && h > 0) return [x, y, x + w, y + h];
                }
                return null;
            }
            function v83IoU(a, b) {
                if (!a || !b) return 0;
                const x1 = Math.max(a[0], b[0]), y1 = Math.max(a[1], b[1]), x2 = Math.min(a[2], b[2]), y2 = Math.min(a[3], b[3]);
                const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
                const areaA = Math.max(0, a[2] - a[0]) * Math.max(0, a[3] - a[1]);
                const areaB = Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
                return inter / Math.max(1e-9, areaA + areaB - inter);
            }

            window._vbkBuildCompactEdgeInventory = function (products, maxItems = 500, opts) {
                const list = (Array.isArray(products) ? products.slice() : []).sort((a, b) => (opts && opts.photoOnly) ? ((Number(b.stock || 0) > 0) - (Number(a.stock || 0) > 0)) : 0);
                const out = [];
                for (let i = 0; i < list.length && out.length < maxItems; i++) {
                    const p = list[i];
                    if (!p || p.id == null || !p.name) continue;
                    if (opts && opts.photoOnly) { out.push({ id: String(p.id), name: String(p.name || '').slice(0, 100) }); continue; }
                    out.push({
                        id: String(p.id),
                        name: String(p.name || '').slice(0, 100),
                        brand: String(p.brand || '').slice(0, 60),
                        category: String(p.category || '').slice(0, 60),
                        sell_price: Number(p.sell_price ?? p.sell ?? 0) || 0,
                        price_per_kg: Number(p.ratePerKg ?? p.price_per_kg ?? (String(p.unit || '').toLowerCase() === 'kg' ? p.sell : 0)) || 0,
                        unit: String(p.unit || (typeof getProductUnit === 'function' ? getProductUnit(p) : 'pcs') || 'pcs').slice(0, 16),
                        stock: Number(p.stock ?? 0) || 0
                    });
                }
                return out;
            };

            window._vbkEdgeDiagnostics = window._vbkEdgeDiagnostics || { lastUrl: '', lastMode: '', lastStatus: 0, lastError: '', lastDurationMs: 0, at: 0 };
            window._vbkInvokeEdgeAiBilling = async function (payload, timeoutMs = 18000) {
                if (!navigator.onLine) return { ok: false, status: 0, reason: 'offline' };
                const mode = payload?.mode || 'unknown';
                const now = Date.now();
                // Fast-fail for 45s on repeated voice/audio requests if Edge Function returned 404 (not deployed) so UI never stalls
                if ((mode === 'voice' || mode === 'audio') && window._vbkEdgeNotDeployedUntil && now < window._vbkEdgeNotDeployedUntil) {
                    return { ok: false, status: 404, reason: 'Edge Function vbk-ai-billing not deployed (HTTP 404)' };
                }

                let client = window.supabaseClient || null;
                if (!client && window.__vbkSupabaseReady) {
                    try {
                        client = await Promise.race([
                            window.__vbkSupabaseReady,
                            new Promise(r => setTimeout(() => r(null), 1000))
                        ]);
                    } catch (_) { }
                }

                const cfg = window.__vbkSupabaseConfig || {};
                const baseUrl = String(cfg.url || 'https://zcwzdwnwxnpimqpcggxn.supabase.co').replace(/\/+$/, '');
                const anonKey = String(cfg.anonKey || 'sb_publishable_Gzt-BOxcGM9xGI4Oj5407g_buVMB8ys').trim();
                const edgeUrl = `${baseUrl}/functions/v1/vbk-ai-billing`;
                const startedAt = Date.now();
                const recordDiag = (status, reason) => {
                    window._vbkEdgeDiagnostics = {
                        lastUrl: edgeUrl,
                        lastMode: mode,
                        lastStatus: status || 0,
                        lastError: reason ? String(reason).slice(0, 120) : '',
                        lastDurationMs: Date.now() - startedAt,
                        at: Date.now()
                    };
                };

                let accessToken = anonKey;
                const tokCache = window._vbkCachedEdgeAuth;
                if (tokCache && tokCache.token && (Date.now() - tokCache.at) < 45000) {
                    accessToken = tokCache.token;
                } else {
                    try {
                        if (client && client.auth && typeof client.auth.getSession === 'function') {
                            const sessRes = await Promise.race([
                                client.auth.getSession(),
                                new Promise(r => setTimeout(() => r(null), 500))
                            ]);
                            const tok = sessRes?.data?.session?.access_token;
                            if (tok) {
                                accessToken = tok;
                                window._vbkCachedEdgeAuth = { token: tok, at: Date.now() };
                            }
                        }
                    } catch (_) { }
                }

                // Invoke mockable client.functions.invoke first if overridden in test/runtime, else single direct HTTPS fetch with bounded transient retry
                if (client && client.functions && typeof client.functions.invoke === 'function') {
                    try {
                        const invokePromise = client.functions.invoke('vbk-ai-billing', { body: payload });
                        const timeoutPromise = new Promise((_, rej) => setTimeout(() => rej(new Error('edge-timeout')), timeoutMs));
                        const res = await Promise.race([invokePromise, timeoutPromise]);
                        if (res && !res.error && res.data && (Array.isArray(res.data.items) || typeof res.data.transcript === 'string' || res.data.ok)) {
                            window._vbkEdgeNotDeployedUntil = 0;
                            recordDiag(200, '');
                            return { ok: true, status: 200, data: res.data };
                        }
                        const statusNum = Number(res?.error?.context?.status || res?.error?.status || 0);
                        const errMsg = String(res?.error?.message || '');
                        // Do NOT fire a duplicate identical HTTP request for permanent HTTP client/deploy statuses (400/401/403/404)
                        if (statusNum === 404 || /requested function was not found|\b404\b/i.test(errMsg)) {
                            window._vbkEdgeNotDeployedUntil = Date.now() + 60000;
                            const msg404 = 'Voice AI service is not ready yet.';
                            recordDiag(404, msg404);
                            return { ok: false, status: 404, reason: msg404 };
                        }
                        if (statusNum === 401 || statusNum === 403 || statusNum === 400) {
                            const msgClient = res?.error?.context?.statusText || errMsg || `HTTP ${statusNum}`;
                            recordDiag(statusNum, msgClient);
                            return { ok: false, status: statusNum, reason: msgClient };
                        }
                        // For transient invoke/network wrapper errors (FunctionsFetchError), fall through to direct HTTPS POST below!
                    } catch (err) {
                        const msg = (err && err.message) || 'edge-network-error';
                        if (/timeout/i.test(msg)) {
                            recordDiag(504, 'edge-timeout');
                        }
                    }
                }

                // Direct HTTPS POST fallback (recovers from supabase-js wrapper issues; single-shot fast-fail for audio/voice)
                const maxAttempts = (mode === 'voice' || mode === 'audio') ? 1 : 2;
                let lastStatus = 0;
                let lastReason = 'edge-network-error';
                for (let attempt = 0; attempt < maxAttempts; attempt++) {
                    if (attempt > 0) await new Promise(r => setTimeout(r, 300));
                    const ctrl = new AbortController();
                    const perAttemptMs = attempt === 0 ? timeoutMs : Math.min(timeoutMs, 5500);
                    const timer = setTimeout(() => ctrl.abort(), perAttemptMs);
                    try {
                        const directRes = await fetch(edgeUrl, {
                            method: 'POST',
                            mode: 'cors',
                            headers: {
                                'Content-Type': 'application/json',
                                'apikey': anonKey,
                                'Authorization': `Bearer ${accessToken}`
                            },
                            body: JSON.stringify(payload),
                            signal: ctrl.signal
                        });
                        lastStatus = directRes.status;
                        let directJson = null;
                        try { directJson = await directRes.json(); } catch (_) { }
                        if (directRes.ok && directJson && (Array.isArray(directJson.items) || typeof directJson.transcript === 'string' || directJson.ok)) {
                            window._vbkEdgeNotDeployedUntil = 0;
                            recordDiag(directRes.status, '');
                            return { ok: true, status: directRes.status, data: directJson };
                        }
                        lastReason = String(directJson?.error || directJson?.message || (directRes.ok ? 'invalid-edge-payload' : `HTTP ${directRes.status}`));
                        if (directRes.status === 404) {
                            window._vbkEdgeNotDeployedUntil = Date.now() + 60000;
                        }
                        // Never retry non-transient 4xx errors
                        if (directRes.status >= 400 && directRes.status < 500) break;
                    } catch (directErr) {
                        const isAbort = directErr && directErr.name === 'AbortError';
                        lastStatus = isAbort ? 504 : 404;
                        lastReason = isAbort
                            ? 'edge-timeout'
                            : 'Voice AI service could not be reached. Please check your connection or add the AI key in Settings.';
                        if (!isAbort && navigator.onLine) {
                            window._vbkEdgeNotDeployedUntil = Date.now() + 60000;
                            break;
                        }
                    } finally {
                        clearTimeout(timer);
                    }
                }
                recordDiag(lastStatus, lastReason);
                return { ok: false, status: lastStatus, reason: lastReason };
            };

            let v83AiRequestBusy = false;
            let v83PhotoEdgeCooldownUntil = 0;
            let v83ActivePhotoControllers = [];
            const V83_NON_PRODUCT_SURFACE_RE = /\b(cloth|clothes|clothing|fabric|bedsheet|bed sheet|sheet|towel|napkin|blanket|curtain|mat|doormat|floor mat|carpet|rug|table|desk|counter|countertop|surface|wood|tile|floor|ground|wall|background|backdrop|hand|hands|finger|fingers|arm|palm|person|wire|cable|cord|charger|shadow|furniture|sofa|bed|chair|shelf|tray|empty)\b/i;

            function v83AbortActivePhotoRequests() {
                while (v83ActivePhotoControllers.length) {
                    try { v83ActivePhotoControllers.pop().abort(); } catch (_) { }
                }
                v83AiRequestBusy = false;
            }

            window.analyzeFrameWithVisionVaultV73 = async function (source, w, h) {
                const products = v83GetProducts();
                window._lastPhotoAiErr75 = '';
                window._vbkLastVisionUnmatched = [];
                if (!products.length) return [];
                if (!navigator.onLine) { window._lastPhotoAiErr75 = 'No internet connection'; return []; }
                if (v83AiRequestBusy) { window._lastPhotoAiErr75 = 'Scan already running. Please wait a moment.'; return []; }
                const rawKey = (typeof getCheckAiGeminiKey === 'function' ? getCheckAiGeminiKey() : '') || localStorage.getItem('vbk_gemini_api_key') || '';
                const defaultKey = (typeof CHECK_AI_DEFAULT_KEY !== 'undefined' ? CHECK_AI_DEFAULT_KEY : '');
                const key = String(rawKey || defaultKey || '').replace(/[^\x21-\x7E]/g, '').trim();

                v83AiRequestBusy = true;
                window._lastPhotoAiErr75 = '';
                try {
                    const isIosCam = typeof isVbkIosDevice === 'function' && isVbkIosDevice();
                    const liveB64 = v83ImageBase64(source, w, h, 1280, 0.80);
                    let _compactB64Cache = null;
                    const getCompactB64 = () => (_compactB64Cache || (_compactB64Cache = v83ImageBase64(source, w, h, 600, 0.66)));
                    let refB64 = null;
                    try {
                        refB64 = await v83BuildReferenceSheet(products);
                        if (isIosCam && refB64 && refB64.length > 68000) refB64 = null;
                    } catch (_) { refB64 = null; }
                    let parsed = null;
                    let lastApiErr = '';

                    // 1) Try Supabase Edge Function (`vbk-ai-billing`, mode: 'photo') unless temporarily cooled down while direct key is available
                    let edgeRes = { ok: false, reason: 'edge-cooldown' };
                    const shouldSkipEdge = Boolean(key && key.length >= 15 && Date.now() < v83PhotoEdgeCooldownUntil);
                    if (!shouldSkipEdge && typeof window._vbkInvokeEdgeAiBilling === 'function') {
                        edgeRes = await window._vbkInvokeEdgeAiBilling({
                            mode: 'photo',
                            imageBase64: liveB64,
                            mimeType: 'image/jpeg',
                            referenceSheetBase64: refB64 || undefined,
                            inventory: window._vbkBuildCompactEdgeInventory(products, 800, { photoOnly: true })
                        }, 9000);
                        // If full photo + refSheet timed out or failed network upload, retry Edge once with compact single frame
                        if (!edgeRes.ok && refB64 && /timeout|network|fetch/i.test(String(edgeRes.reason || ''))) {
                            edgeRes = await window._vbkInvokeEdgeAiBilling({
                                mode: 'photo',
                                imageBase64: getCompactB64(),
                                mimeType: 'image/jpeg',
                                inventory: window._vbkBuildCompactEdgeInventory(products, 800, { photoOnly: true })
                            }, 8000);
                        }
                        if (!edgeRes.ok) {
                            v83PhotoEdgeCooldownUntil = Date.now() + 60000;
                        }
                    }

                    if (edgeRes.ok && Array.isArray(edgeRes.data?.items)) {
                        const expanded = [];
                        for (const it of edgeRes.data.items) {
                            const rep = it && !it.bbox && Number(it.quantity) > 1 ? Math.min(100, Math.round(Number(it.quantity))) : 1;
                            for (let k = 0; k < rep; k++) {
                                expanded.push({
                                    is_retail_product: true,
                                    productId: it.matched_product_id || '',
                                    productName: it.label || '',
                                    bbox: it.bbox || null,
                                    confidence: Number(it.confidence ?? 0.5)
                                });
                            }
                        }
                        parsed = { detections: expanded };
                    } else if (key && key.length >= 15) {
                        // 2) Direct Gemini Vision fallback with per-attempt fresh AbortController & compact single-frame retry
                        const catalog = products.slice().sort((a, b) => (Number(b.stock || 0) > 0) - (Number(a.stock || 0) > 0)).slice(0, 800).map(p => ({ id: String(p.id), name: String(p.name || '').slice(0, 100) }));
                        const makePrompt = (withRef) => withRef
                            ? `Strict retail checkout product Vision AI. IMAGE 1 is the ONLY checkout scene. IMAGE 2 is a visual reference catalog (NEVER count items from IMAGE 2). Identify ONLY actual retail store products physically visible in IMAGE 1 (groceries, packaged snacks, bottles, medicines, cosmetics, fruits, vegetables). COMPLETELY IGNORE AND NEVER RETURN background surfaces or non-retail objects such as cloth, floor mats, carpets, bedsheets, towels, tables, desks, countertops, hands, fingers, arms, wires, cables, floors, tiles, walls, or shadows. Return every clearly visible genuine retail unit (including repeated units), matching against: ${JSON.stringify(catalog)}. For a real retail product not in catalog, set "productId": "" and give its concise product name in "productName". Output JSON only: {"detections":[{"is_retail_product":true,"productId":"exact ID or empty","productName":"product name","bbox":[left,top,right,bottom],"confidence":0.0}]}. Coordinates normalized 0..1. Return empty detections if only background or unsure.`
                            : `Strict retail checkout product Vision AI. Identify ONLY actual retail store products physically visible in IMAGE 1 (groceries, packaged snacks, bottles, medicines, cosmetics, fruits, vegetables). COMPLETELY IGNORE AND NEVER RETURN background surfaces or non-retail objects such as cloth, floor mats, carpets, bedsheets, towels, tables, desks, countertops, hands, fingers, arms, wires, cables, floors, tiles, walls, or shadows. Count every clearly visible genuine retail unit and match against: ${JSON.stringify(catalog)}. For a real retail product not in catalog, set "productId": "" and give its concise product name in "productName". Output JSON only: {"detections":[{"is_retail_product":true,"productId":"exact ID or empty","productName":"product name","bbox":[left,top,right,bottom],"confidence":0.0}]}. Coordinates normalized 0..1. Return empty detections if only background or unsure.`;

                        const isAiza = /^AIza/i.test(key);
                        const attemptPlans = [];
                        attemptPlans.push({ model: 'gemini-3.5-flash-lite', getB64: () => liveB64, ref: refB64 });
                        if (refB64) {
                            // Try compact single-frame right next in case mobile network choked on the multi-image payload
                            attemptPlans.push({ model: 'gemini-3.5-flash-lite', getB64: getCompactB64, ref: null });
                        }
                        attemptPlans.push({ model: 'gemini-2.5-flash', getB64: refB64 ? getCompactB64 : () => liveB64, ref: null });
                        attemptPlans.push({ model: 'gemini-flash-latest', getB64: getCompactB64, ref: null });

                        for (const plan of attemptPlans) {
                            const ctrl = new AbortController();
                            v83ActivePhotoControllers.push(ctrl);
                            const timer = setTimeout(() => ctrl.abort(), 9000);
                            try {
                                const parts = [{ text: makePrompt(Boolean(plan.ref)) }, { inlineData: { mimeType: 'image/jpeg', data: plan.getB64() } }];
                                if (plan.ref) parts.push({ inlineData: { mimeType: 'image/jpeg', data: plan.ref } });
                                const body = JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { temperature: 0, maxOutputTokens: 8192, responseMimeType: 'application/json' } });
                                const url = isAiza
                                    ? `https://generativelanguage.googleapis.com/v1beta/models/${plan.model}:generateContent?key=${encodeURIComponent(key)}`
                                    : `https://generativelanguage.googleapis.com/v1beta/models/${plan.model}:generateContent`;
                                const headers = isAiza
                                    ? { 'Content-Type': 'application/json' }
                                    : { 'Content-Type': 'application/json', 'X-goog-api-key': key };

                                const res = await fetch(url, { method: 'POST', headers, body, signal: ctrl.signal });
                                if (!res.ok) {
                                    let detail = '';
                                    try { const errBody = await res.json(); detail = String(errBody?.error?.message || errBody?.message || '').slice(0, 140); } catch (_) { }
                                    lastApiErr = `API ${res.status}${detail ? ': ' + detail : ''}`;
                                    if (res.status === 401 || res.status === 403) break;
                                    continue;
                                }
                                const responseData = await res.json();
                                const txt = (responseData?.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('\n');
                                parsed = v83ExtractJson(txt);
                                if (parsed) { lastApiErr = ''; break; }
                                lastApiErr = 'AI response format error';
                            } catch (reqErr) {
                                if (ctrl.signal.aborted && reqErr && reqErr.name === 'AbortError') {
                                    lastApiErr = 'AI request timed out. Tap Retry Photo.';
                                } else {
                                    const msg = reqErr && reqErr.message ? String(reqErr.message).slice(0, 60) : '';
                                    lastApiErr = `Network/connection issue${msg ? ' (' + msg + ')' : ''}. Check internet or tap Retry.`;
                                }
                            } finally {
                                clearTimeout(timer);
                                v83ActivePhotoControllers = v83ActivePhotoControllers.filter(x => x !== ctrl);
                            }
                        }
                    } else {
                        const r = edgeRes && edgeRes.reason ? String(edgeRes.reason) : '';
                        window._lastPhotoAiErr75 = r && /offline/i.test(r)
                            ? 'Offline mode — running local Photo/Barcode match'
                            : ((typeof getGeminiKeys === 'function' && !getGeminiKeys().length)
                                ? 'Gemini API key missing — add it in VBK AI settings, or use local Photo/Barcode match'
                                : 'Cloud AI unavailable — running local Photo/Barcode match');
                        return [];
                    }

                    if (!parsed) {
                        window._lastPhotoAiErr75 = lastApiErr || 'AI recognition failed — tap Retry Photo';
                        return [];
                    }

                    const raw = Array.isArray(parsed.detections) ? parsed.detections : (Array.isArray(parsed.items) ? parsed.items : []);
                    const byId = new Map();
                    const unmatchedMap = new Map();
                    for (const d of raw) {
                        if (d && d.is_retail_product === false) continue;
                        const idRaw = String(d.productId ?? d.product_id ?? d.id ?? '').trim();
                        const dName = String(d.productName ?? d.name ?? d.label ?? '').trim();
                        const dNameLow = dName.toLowerCase();
                        const prodById = products.find(x => String(x.id) === idRaw);
                        const prodExact = !prodById && dNameLow ? products.find(x => String(x.name || '').trim().toLowerCase() === dNameLow) : null;
                        const prodSubstring = !prodById && !prodExact && dNameLow ? products.find(x => { const pn = String(x.name || '').trim().toLowerCase(); return pn && (pn.includes(dNameLow) || dNameLow.includes(pn)); }) : null;
                        const prod = prodById || prodExact || prodSubstring;
                        const matchKind = prodById ? 'id' : (prodExact ? 'exact' : (prodSubstring ? 'substring' : ''));
                        const conf = Number(d.confidence ?? d.score ?? 0);
                        if (conf < 0.65) continue;
                        const box = v83Box(d);
                        if (prod) {
                            const id = String(prod.id);
                            if (!byId.has(id)) byId.set(id, []);
                            const arr = byId.get(id);
                            if (box && arr.some(x => x.box && v83IoU(x.box, box) > 0.38)) continue;
                            arr.push({ box, confidence: conf, matchKind });
                        } else if (dName && !V83_NON_PRODUCT_SURFACE_RE.test(dNameLow)) {
                            const uKey = dNameLow;
                            if (!unmatchedMap.has(uKey)) unmatchedMap.set(uKey, { name: dName, qty: 0, confidence: conf });
                            unmatchedMap.get(uKey).qty += Math.max(1, Math.round(Number(d.quantity || 1)));
                        }
                    }
                    window._vbkLastVisionUnmatched = Array.from(unmatchedMap.values());
                    const hits = [];
                    for (const [id, arr] of byId) {
                        const prod = products.find(x => String(x.id) === id); if (!prod) continue;
                        if (arr.length) {
                            const minConf = Math.min(...arr.map(x => x.confidence));
                            // Substring / low-confidence match: auto-add panna koodadhu, operator confirm pannanum.
                            const needsConfirm = arr.some(x => x.matchKind === 'substring') || minConf < 0.85;
                            hits.push({ prod, qty: Math.min(99, arr.length), confidence: minConf, needsConfirm, matchKind: arr.some(x => x.matchKind === 'substring') ? 'substring' : (arr[0].matchKind || 'id') });
                        }
                    }
                    return hits;
                } catch (err) {
                    const msg = err && err.message ? String(err.message).slice(0, 70) : '';
                    window._lastPhotoAiErr75 = (err && err.name === 'AbortError')
                        ? 'VBK AI request timed out. Tap Retry and try again.'
                        : `Photo scan error${msg ? ' (' + msg + ')' : ''}. Check internet and tap Retry.`;
                    return [];
                } finally {
                    v83AiRequestBusy = false;
                }
            };

            function v83RenderPhotoResults(hits, status, list, footer) {
                if (!list) return;
                const esc = (s) => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
                const unmatched = Array.isArray(window._vbkLastVisionUnmatched) ? window._vbkLastVisionUnmatched : [];
                let html = '';
                if (hits.length > 1) {
                    html += `<button type="button" id="v83AddAllPhotoBtn" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 font-black text-xs shadow mb-2">✓ Add All ${hits.length} Product Types to Bill</button>`;
                }
                html += hits.map((h, i) => {
                    const p = h.prod, img = typeof getProductImageSrc === 'function' ? getProductImageSrc(p) : (p.image || '');
                    const price = Number(p.sell || 0), qty = Number(h.qty || 1);
                    const needsConfirm = Boolean(h.needsConfirm) || Number(h.confidence || 0) < 0.85;
                    return `<div class="p-2.5 rounded-xl border ${needsConfirm ? 'border-amber-400/60' : 'border-emerald-400/35'} bg-white/5 flex items-center gap-2">
        ${img ? `<img src="${img}" class="w-10 h-10 rounded-lg object-cover shrink-0">` : ''}
        <div class="min-w-0 flex-1"><b class="block truncate text-white text-xs">${esc(p.name || 'Product')}</b><small class="${needsConfirm ? 'text-amber-300' : 'text-emerald-300'}">₹${price} × ${qty} = ₹${Math.round(price * qty)} • ${Math.round((h.confidence || 0.8) * 100)}% match${needsConfirm ? ' • ⚠️ Please confirm' : ''}</small></div>
        <button type="button" data-v83-add="${i}" data-v83-confirm="${needsConfirm ? '1' : ''}" class="px-3 py-2 rounded-lg ${needsConfirm ? 'bg-amber-400' : 'bg-emerald-400'} text-slate-950 font-black text-xs shrink-0">${needsConfirm ? 'CONFIRM ADD' : 'ADD'}</button>
      </div>`;
                }).join('');

                if (unmatched.length) {
                    html += unmatched.map((u, idx) => `
      <div id="photoUnmatchedRow_v18_${idx}" class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/35 flex items-center gap-2">
        <div class="min-w-0 flex-1">
          <div class="font-bold text-amber-200 text-xs truncate">❓ ${esc(u.name)} (×${u.qty})</div>
          <div class="text-[10px] text-slate-300">Retail product not in stock — enter rate ₹</div>
        </div>
        <input id="photoUnmatchedRate_v18_${idx}" type="number" min="0" step="any" placeholder="₹*" class="w-16 px-2 py-1.5 rounded-lg bg-black/60 border border-white/20 text-xs text-white text-center shrink-0" />
        <button type="button" data-v83-uadd="${idx}" class="px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-black text-[11px] shrink-0">+ Add</button>
      </div>`).join('');
                }

                list.innerHTML = html;
                list.querySelectorAll('[data-v83-add]').forEach(btn => btn.addEventListener('click', () => {
                    const h = hits[Number(btn.getAttribute('data-v83-add'))]; if (!h) return;
                    addToCart(h.prod.id, h.qty); btn.disabled = true; btn.textContent = 'ADDED'; btn.closest('div')?.classList.add('opacity-60');
                    if (typeof saveUser === 'function') saveUser();
                    if (typeof renderAll === 'function') renderAll();
                    if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                }));
                const addAllBtn = document.getElementById('v83AddAllPhotoBtn');
                if (addAllBtn) {
                    addAllBtn.addEventListener('click', () => {
                        // Add All: substring/low-confidence rows operator thaniya confirm pannanum.
                        list.querySelectorAll('[data-v83-add]').forEach(btn => { if (!btn.disabled && !btn.getAttribute('data-v83-confirm')) btn.click(); });
                        addAllBtn.disabled = true;
                        addAllBtn.textContent = '✓ All Matched Items Added to Cart';
                        addAllBtn.classList.add('opacity-60');
                    });
                }
                hits.forEach((h, i) => { if (!h.needsConfirm && Number(h.confidence || 0) >= 0.85) { const b = list.querySelector('[data-v83-add="' + i + '"]'); if (b && !b.disabled) b.click(); } });
                list.querySelectorAll('[data-v83-uadd]').forEach(btn => btn.addEventListener('click', () => {
                    const idx = Number(btn.getAttribute('data-v83-uadd'));
                    const u = unmatched[idx]; if (!u || !window.currentUser) return;
                    const pr = Number(document.getElementById('photoUnmatchedRate_v18_' + idx)?.value || 0);
                    if (!Number.isFinite(pr) || pr <= 0) return alert('Enter valid rate ₹ (> 0) for ' + u.name);
                    currentUser.cart = currentUser.cart || [];
                    window.vbkMergeOrPushCartItem(currentUser.cart, { productId: 'PHOTO-CUSTOM-' + Date.now() + '-' + idx, name: u.name, qty: u.qty || 1, price: pr, buy: 0, isManual: true, _baseProductName: u.name });
                    if (typeof saveUser === 'function') saveUser();
                    if (typeof renderAll === 'function') renderAll();
                    if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                    const row = document.getElementById('photoUnmatchedRow_v18_' + idx);
                    if (row) row.innerHTML = `<div class="text-emerald-300 font-bold text-xs">✅ Added ${esc(u.name)} ×${u.qty} (₹${Math.round(pr * (u.qty || 1))}) to Bill Cart!</div>`;
                }));
                if (footer) footer.classList.remove('hidden');
                if (status) {
                    const totalQty = hits.reduce((s, h) => s + Number(h.qty || 1), 0);
                    status.textContent = hits.length
                        ? `✅ ${hits.length} retail product type(s), ${totalQty} item(s) detected. Tap ADD or Add All.`
                        : `❓ ${unmatched.length} unstocked retail product(s) found — enter rate ₹ to bill.`;
                }
            }

            window.handlePhotoBillingImage = async function (ev) {
                const isRetry = Boolean(ev && ev._isRetry);
                const cachedDataUrl = (ev && ev._dataUrl) || (isRetry ? window._vbkLastPhotoDataUrl : '');
                const file = ev && ev.target && ev.target.files && ev.target.files[0];
                if ((!file && !cachedDataUrl) || !window.currentUser) return;
                if (v83PhotoBusy.file) {
                    if (!isRetry) return;
                    v83AbortActivePhotoRequests();
                    v83PhotoBusy.file = false;
                }
                if (file) window._vbkLastPhotoFile = file;
                v83PhotoBusy.file = true;
                const forceOffline = Boolean(window._vbkForceOfflineVisualOnce);
                const status = document.getElementById('photoBillStatusBox'), list = document.getElementById('photoBillResultsList'), preview = document.getElementById('photoBillPreviewImg'), wrap = document.getElementById('photoBillPreviewWrap'), footer = document.getElementById('photoBillFooter');
                if (list) list.innerHTML = ''; if (footer) footer.classList.add('hidden');
                if (!isRetry && ev && ev.target && 'value' in ev.target) { try { ev.target.value = ''; } catch (_) { } }
                let objectUrl = '';
                try {
                    const loadImgFromSrc = (src) => new Promise((resolve, reject) => {
                        const x = new Image(); x.onload = () => resolve(x); x.onerror = reject; x.src = src;
                    });
                    let im = null;
                    let resizedCanvas = null;
                    let displaySrc = cachedDataUrl || '';
                    if (!displaySrc && file) {
                        try {
                            objectUrl = URL.createObjectURL(file);
                            im = await loadImgFromSrc(objectUrl);
                        } catch (_) {
                            displaySrc = await new Promise((resolve, reject) => {
                                const r = new FileReader(); r.onload = () => resolve(String(r.result || '')); r.onerror = reject; r.readAsDataURL(file);
                            });
                            im = await loadImgFromSrc(displaySrc);
                        }
                        // Fast single-pass resize (max 1024px @ 0.78 JPEG) for crisp label OCR + dramatic upload speed boost, saved for Retry
                        try {
                            const maxD = 1600, sc = Math.min(1, maxD / Math.max(im.naturalWidth || im.width || 640, im.naturalHeight || im.height || 480, 1));
                            const c = document.createElement('canvas');
                            c.width = Math.max(1, Math.round((im.naturalWidth || 640) * sc));
                            c.height = Math.max(1, Math.round((im.naturalHeight || 480) * sc));
                            const rctx = c.getContext('2d');
                            if (rctx) {
                                rctx.imageSmoothingEnabled = true;
                                rctx.imageSmoothingQuality = 'medium';
                                rctx.drawImage(im, 0, 0, c.width, c.height);
                            }
                            displaySrc = c.toDataURL('image/jpeg', 0.78);
                            window._vbkLastPhotoDataUrl = displaySrc;
                            resizedCanvas = c;
                        } catch (_) { }
                    } else if (displaySrc) {
                        im = await loadImgFromSrc(displaySrc);
                    }
                    if (!im) throw new Error('Image could not be loaded');
                    const analyzeSource = resizedCanvas || im;
                    const analyzeW = analyzeSource.width || im.naturalWidth || 640;
                    const analyzeH = analyzeSource.height || im.naturalHeight || 480;
                    if (preview) preview.src = displaySrc || objectUrl;
                    if (wrap) wrap.classList.remove('hidden');
                    if (status) status.textContent = '🔍 Analyzing retail products in photo...';
                    const hits = await window.analyzeFrameWithVisionVaultV73(analyzeSource, analyzeW, analyzeH);
                    window._vbkForceOfflineVisualOnce = false;
                    const unmatched = Array.isArray(window._vbkLastVisionUnmatched) ? window._vbkLastVisionUnmatched : [];
                    if (hits.length || unmatched.length) v83RenderPhotoResults(hits, status, list, footer);
                    else if (status) {
                        if (footer) footer.classList.remove('hidden');
                        status.textContent = window._lastPhotoAiErr75 ? `⚠️ ${window._lastPhotoAiErr75}` : '⚠️ There is no stock in list — product not found in your store inventory.';
                    }
                } catch (err) {
                    console.error('VBK V18/V83 photo', err);
                    if (footer) footer.classList.remove('hidden');
                    if (status) status.textContent = '⚠️ Photo load/analysis failed — tap Retry Photo or re-upload image.';
                }
                finally {
                    window._vbkForceOfflineVisualOnce = false;
                    if (objectUrl) { try { URL.revokeObjectURL(objectUrl); } catch (_) { } }
                    v83PhotoBusy.file = false;
                }
            };

            window.vbkRetryLastPhotoScan = function () {
                v83AbortActivePhotoRequests();
                v83PhotoBusy.file = false;
                v83PhotoEdgeCooldownUntil = 0; // Always retry Edge + Gemini fresh on explicit Retry tap
                const dUrl = window._vbkLastPhotoDataUrl || '';
                const f = window._vbkLastPhotoFile || null;
                if (!dUrl && !f) {
                    const inp = document.getElementById('photoBillUploadInpV87') || document.getElementById('photoBillCameraInpV87');
                    if (inp) inp.click();
                    return;
                }
                return window.handlePhotoBillingImage({ _isRetry: true, _dataUrl: dUrl, target: { files: f ? [f] : [], value: '' } });
            };

            // Live scanner: clean temporary toast fadeout + duplicate confirmation prompt + inline quick-edit bar
            let v83LiveAddedSessionCount = 0;
            window._vbkLiveDupQueue = window._vbkLiveDupQueue || [];
            window._vbkLiveDupDismissedUntil = window._vbkLiveDupDismissedUntil || {};

            window._fsPbStackedItems = window._fsPbStackedItems || [];

            window.resetFsPbStackedSessionV73 = function () {
                window._fsPbStackedItems = [];
                window._fsPbActiveEditProductId = null;
                window._vbkLiveDupQueue = [];
                window._vbkLiveDupDismissedUntil = {};
                if (typeof v83LivePresence !== 'undefined' && v83LivePresence && typeof v83LivePresence.clear === 'function') {
                    v83LivePresence.clear();
                }
                if (typeof v83LiveAddedSessionCount !== 'undefined') v83LiveAddedSessionCount = 0;
                const tray = document.getElementById('fsPbLiveAddedTrayV73');
                if (tray) { tray.innerHTML = ''; tray.classList.add('hidden'); }
                window.renderFsPbStackedCardsV73();
            };

            window.renderFsPbStackedCardsV73 = function () {
                const host = document.getElementById('fsPbStackedCardsV73');
                const cntEl = document.getElementById('fsPbStackedCountV73');
                const list = window._fsPbStackedItems || [];
                if (cntEl) cntEl.textContent = String(list.length);
                if (!host) return;
                if (!list.length) {
                    host.innerHTML = `<div class="px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-slate-400 text-center">Point camera at products — each scanned item stacks here for inline editing</div>`;
                    return;
                }
                const esc = (v) => String(v || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
                host.innerHTML = list.map((item, idx) => {
                    const isActive = (window._fsPbActiveEditProductId != null && String(item.id) === String(window._fsPbActiveEditProductId)) || (idx === list.length - 1 && window._fsPbActiveEditProductId == null);
                    const nameIdAttr = isActive ? 'id="fsPbQuickEditName"' : '';
                    const rateIdAttr = isActive ? 'id="fsPbQuickEditRate"' : '';
                    const qtyIdAttr = isActive ? 'id="fsPbQuickEditQty"' : '';
                    return `
                    <div data-fspb-card="${esc(item.id)}" class="p-2 rounded-xl border ${isActive ? 'border-amber-300/65 bg-white/[0.08]' : 'border-white/12 bg-white/[0.04]'} flex flex-wrap sm:flex-nowrap items-center gap-1.5 transition">
                        <span class="px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-black text-[9.5px] shrink-0">#${idx + 1}</span>
                        <input ${nameIdAttr} data-card-name="${esc(item.id)}" type="text" value="${esc(item.name)}"
                            onfocus="window._fsPbActiveEditProductId='${esc(item.id)}';"
                            placeholder="Product Name"
                            class="flex-1 min-w-[110px] px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-white/15 text-xs font-bold text-white focus:outline-none focus:border-emerald-400" />
                        <input ${qtyIdAttr} data-card-qty="${esc(item.id)}" type="number" min="0.1" step="any" value="${Number(item.qty || 1)}"
                            onfocus="window._fsPbActiveEditProductId='${esc(item.id)}';"
                            title="Qty"
                            class="w-14 px-1.5 py-1.5 rounded-lg bg-slate-900/90 border border-white/15 text-xs font-black text-cyan-300 text-center" />
                        <input ${rateIdAttr} data-card-rate="${esc(item.id)}" type="number" min="0" step="any" value="${Number(item.rate || 0)}"
                            onfocus="window._fsPbActiveEditProductId='${esc(item.id)}';"
                            placeholder="₹ Rate"
                            class="w-20 px-2 py-1.5 rounded-lg bg-slate-900/90 border border-amber-300/35 text-xs font-black text-emerald-300 text-center focus:outline-none focus:border-emerald-400" />
                        <button type="button" onclick="saveFsPbStackedCard('${esc(item.id)}')"
                            class="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-[#fbf2d0] to-[#e5be5c] text-[#06070a] font-black text-[10.5px] shrink-0 active:scale-95 transition">✓ Save</button>
                        <button type="button" onclick="removeFsPbStackedCard('${esc(item.id)}')" aria-label="Remove stacked item"
                            class="px-2 py-1.5 rounded-lg bg-white/10 hover:bg-rose-500/30 text-slate-300 hover:text-white font-black text-[10.5px] shrink-0">✕</button>
                    </div>`;
                }).join('');
                host.scrollTop = host.scrollHeight;
            };

            function upsertFsPbStackedItem(prod, qtyAdded) {
                if (!prod) return;
                window._fsPbStackedItems = window._fsPbStackedItems || [];
                const pidStr = String(prod.id);
                const ex = window._fsPbStackedItems.find(x => String(x.id) === pidStr);
                if (ex) {
                    ex.name = prod.name || ex.name;
                    ex.rate = Number(prod.sell || ex.rate || 0);
                    ex.qty = Number(((Number(ex.qty || 0)) + Number(qtyAdded || 0)).toFixed(3)) || 1;
                } else {
                    window._fsPbStackedItems.push({
                        id: pidStr,
                        name: prod.name || 'Item',
                        qty: Number(qtyAdded || 1),
                        rate: Number(prod.sell || 0)
                    });
                }
                window._fsPbActiveEditProductId = pidStr;
                window.renderFsPbStackedCardsV73();
            }

            function populateFsPbQuickEditBar(prod, qtyAdded) {
                if (!prod) return;
                upsertFsPbStackedItem(prod, qtyAdded || 0);
            }
            window.populateFsPbQuickEditBar = populateFsPbQuickEditBar;

            window.saveFsPbStackedCard = function (pidStr) {
                if (!window.currentUser) return;
                const card = document.querySelector(`[data-fspb-card="${CSS.escape ? CSS.escape(String(pidStr)) : pidStr}"]`);
                const nameInp = card ? card.querySelector('[data-card-name]') : document.getElementById('fsPbQuickEditName');
                const rateInp = card ? card.querySelector('[data-card-rate]') : document.getElementById('fsPbQuickEditRate');
                const qtyInp = card ? card.querySelector('[data-card-qty]') : null;
                const newName = (nameInp ? nameInp.value : '').trim();
                const newRate = Number(rateInp ? rateInp.value : NaN);
                const newQty = qtyInp ? Math.max(0.01, Number(qtyInp.value) || 1) : null;
                if (!newName) return alert('Enter Product Name first.');
                if (isNaN(newRate) || newRate < 0) return alert('Enter a valid selling rate (₹).');

                const stackEntry = (window._fsPbStackedItems || []).find(x => String(x.id) === String(pidStr));
                if (stackEntry) {
                    stackEntry.name = newName;
                    stackEntry.rate = newRate;
                    if (newQty !== null) stackEntry.qty = newQty;
                }

                let targetProd = (currentUser.products || []).find(p => String(p.id) === String(pidStr))
                    || (currentUser.products || []).find(p => String(p.name || '').trim().toLowerCase() === newName.toLowerCase());
                if (targetProd) {
                    targetProd.name = newName;
                    targetProd.sell = newRate;
                    (currentUser.cart || []).forEach(c => {
                        if (String(c.productId) === String(targetProd.id)) {
                            c.name = newName;
                            if (!c.customSubtotal) c.price = newRate;
                            if (newQty !== null) c.qty = newQty;
                        }
                    });
                    const toast = document.getElementById('fsPbLiveToastV73');
                    if (toast) {
                        toast.innerHTML = `<div class="flex items-center justify-center gap-2"><span class="inline-flex w-5 h-5 rounded-full bg-amber-400 text-slate-950 font-black items-center justify-center text-[11px]">✓</span><span>Updated: ${newName} · ₹${newRate}</span></div>`;
                        toast.classList.remove('hidden', 'vbk-live-toast-pop');
                        void toast.offsetWidth;
                        toast.classList.add('vbk-live-toast-pop');
                        clearTimeout(window._vbkLiveToastHideTimer);
                        window._vbkLiveToastHideTimer = setTimeout(() => toast.classList.add('hidden'), 1800);
                    }
                } else {
                    targetProd = {
                        id: Date.now() + Math.floor(Math.random() * 1000),
                        name: newName,
                        buy: Math.round(newRate * 0.8),
                        sell: newRate,
                        stock: 10,
                        unit: (typeof detectProductUnitFromSheet === 'function' ? detectProductUnitFromSheet(newName).unit : 'pcs'),
                        image: (typeof generateProductAutoImage === 'function' ? generateProductAutoImage(newName) : ''),
                        expiry: ''
                    };
                    currentUser.products.push(targetProd);
                    addToCart(targetProd.id, newQty || 1);
                    window._fsPbActiveEditProductId = String(targetProd.id);
                    if (stackEntry) stackEntry.id = String(targetProd.id);
                }
                if (typeof saveUser === 'function') saveUser();
                if (window.vbkSupabaseSync) window.vbkSupabaseSync.flushUserSync();
                if (typeof renderAll === 'function') renderAll();
                if (typeof updateAllTopCartCounters === 'function') updateAllTopCartCounters(true);
                if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                window.renderFsPbStackedCardsV73();
            };

            window.removeFsPbStackedCard = function (pidStr) {
                window._fsPbStackedItems = (window._fsPbStackedItems || []).filter(x => String(x.id) !== String(pidStr));
                if (String(window._fsPbActiveEditProductId) === String(pidStr)) {
                    const last = window._fsPbStackedItems[window._fsPbStackedItems.length - 1];
                    window._fsPbActiveEditProductId = last ? last.id : null;
                }
                window.renderFsPbStackedCardsV73();
            };

            window.saveFsPbInlineQuickEdit = function () {
                const pid = window._fsPbActiveEditProductId || ((window._fsPbStackedItems || [])[0]?.id) || '';
                if (!pid && !document.getElementById('fsPbQuickEditName')) return;
                window.saveFsPbStackedCard(String(pid));
            };

            function renderLiveDupPromptNext() {
                const box = document.getElementById('fsPbLiveDupPromptV73');
                const txt = document.getElementById('fsPbLiveDupPromptText');
                if (!box || !txt) return;
                const next = (window._vbkLiveDupQueue || [])[0];
                if (!next) {
                    box.classList.add('hidden');
                    return;
                }
                txt.textContent = next.confirmReason
                    ? `⚠️ ${next.prod.name} — ${next.confirmReason}. Please confirm: add this item?`
                    : `This product is already added (${next.prod.name}). Do you want to add it again?`;
                box.classList.remove('hidden');
            }

            window.resolveLivePhotoDuplicate = function (shouldAddAgain) {
                const q = window._vbkLiveDupQueue || [];
                const item = q.shift();
                if (item && item.prod) {
                    const id = String(item.prod.id);
                    if (shouldAddAgain) {
                        addToCart(item.prod.id, item.qty || 1);
                        v83LiveAddedSessionCount += (item.qty || 1);
                        v83LivePresence.set(id, { misses: 0, qty: item.qty || 1, at: Date.now() });
                        populateFsPbQuickEditBar(item.prod, item.qty || 1);
                        if (typeof saveUser === 'function') saveUser();
                        if (typeof renderAll === 'function') renderAll();
                        if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                        if (typeof updateAllTopCartCounters === 'function') updateAllTopCartCounters(true);
                        v83TriggerLiveAddedFeedback([{ name: item.prod.name, qty: item.qty || 1, price: Number(item.prod.sell || 0) }]);
                    } else {
                        window._vbkLiveDupDismissedUntil[id] = Date.now() + 8000;
                    }
                }
                renderLiveDupPromptNext();
            };

            function v83TriggerLiveAddedFeedback(addedItems) {
                const toast = document.getElementById('fsPbLiveToastV73');
                const tray = document.getElementById('fsPbLiveAddedTrayV73');
                const pill = document.getElementById('fsPbCartPillV73');
                const reticle = document.getElementById('fsPbLiveReticleV73');

                if (typeof updateAllTopCartCounters === 'function') updateAllTopCartCounters(true);
                if (pill) {
                    pill.classList.remove('vbk-cart-pill-bump');
                    void pill.offsetWidth;
                    pill.classList.add('vbk-cart-pill-bump');
                }
                if (reticle) {
                    reticle.classList.remove('vbk-live-frame-flash');
                    void reticle.offsetWidth;
                    reticle.classList.add('vbk-live-frame-flash');
                }
                if (toast && addedItems.length) {
                    toast.innerHTML = `<div class="flex items-center justify-center gap-2"><span class="inline-flex w-5 h-5 rounded-full bg-emerald-400 text-slate-950 font-black items-center justify-center text-[11px]">✓</span><span>Product Added: ${addedItems.map(x => `${admEscHtml(x.name)} ×${x.qty} (₹${Math.round(x.price * x.qty)})`).join(' · ')}</span></div>`;
                    toast.classList.remove('hidden', 'vbk-live-toast-pop');
                    void toast.offsetWidth;
                    toast.classList.add('vbk-live-toast-pop');
                    clearTimeout(window._vbkLiveToastHideTimer);
                    window._vbkLiveToastHideTimer = setTimeout(() => toast.classList.add('hidden'), 1800);
                }
                if (tray && addedItems.length) {
                    tray.classList.remove('hidden');
                    for (const it of addedItems) {
                        const chip = document.createElement('div');
                        chip.className = 'vbk-live-chip-in shrink-0 px-3 py-1.5 rounded-full bg-emerald-500/95 text-slate-950 font-black text-[11px] shadow-lg border border-white/40 whitespace-nowrap transition-opacity duration-300';
                        chip.textContent = `✅ +${it.qty} ${it.name} · ₹${Math.round(it.price * it.qty)}`;
                        tray.prepend(chip);
                        setTimeout(() => {
                            chip.style.opacity = '0';
                            setTimeout(() => {
                                if (chip.parentNode) chip.parentNode.removeChild(chip);
                                if (!tray.children.length) tray.classList.add('hidden');
                            }, 320);
                        }, 3000);
                    }
                    while (tray.children.length > 8) tray.removeChild(tray.lastChild);
                }
            }

            window.captureAndAnalyzeFullFrameV73 = async function (isManualTap) {
                const vid = document.getElementById('fsPbLiveVideoV73'), st = document.getElementById('fsPbLiveStatusV73');
                if (v83LiveBusy || !vid || vid.readyState < 2 || !vid.videoWidth) return;
                v83LiveBusy = true;
                try {
                    if (st) st.textContent = '🔍 Fast frame scan active...';
                    const isTarget = !isManualTap;
                    const hits = await window.analyzeFrameWithVisionVaultV73(vid, vid.videoWidth, vid.videoHeight);
                    // On live camera auto-scan, guard against single-frame local visual hallucinations on empty Windows/laptop webcams:
                    // Vision AI & Barcode hits confirm immediately; local-visual requires 2 consecutive frames matching the same item.
                    let confirmedHits = hits;
                    if (isTarget && window._lastPhotoMatchModeV86 === 'local-visual') {
                        const prevMap = window._v83LocalVisualStreak || new Map();
                        const nextMap = new Map();
                        confirmedHits = [];
                        for (const h of hits) {
                            const id = String(h.prod.id);
                            const count = (prevMap.get(id) || 0) + 1;
                            nextMap.set(id, count);
                            if (count >= 2) confirmedHits.push(h);
                        }
                        window._v83LocalVisualStreak = nextMap;
                    } else if (hits.length) {
                        window._v83LocalVisualStreak = new Map();
                    }
                    const presentIds = new Set(confirmedHits.filter(h => (h.confidence || 0) >= 0.68).map(h => String(h.prod.id)));
                    for (const [id, state] of v83LivePresence) {
                        if (!presentIds.has(id)) {
                            state.misses++;
                            if (state.misses >= 1) v83LivePresence.delete(id);
                        }
                    }
                    const addedItems = [];
                    for (const h of confirmedHits) {
                        const id = String(h.prod.id);
                        if ((h.confidence || 0) < 0.68) continue;
                        const qtyToAdd = Math.max(1, Math.min(100, Number(h.qty || 1)));
                        const state = v83LivePresence.get(id);
                        // Substring / low-confidence photo match: silent auto-add illa, confirm prompt.
                        if ((h.needsConfirm || Number(h.confidence || 0) < 0.85) && !state) {
                            const dismissedUntilC = (window._vbkLiveDupDismissedUntil && window._vbkLiveDupDismissedUntil[id]) || 0;
                            const alreadyQueuedC = (window._vbkLiveDupQueue || []).some(q => String(q.prod.id) === id);
                            if ((isManualTap || Date.now() > dismissedUntilC) && !alreadyQueuedC) {
                                window._vbkLiveDupQueue.push({ prod: h.prod, qty: qtyToAdd, confirmReason: h.matchKind === 'substring' ? 'name substring match' : `low confidence ${Math.round((h.confidence || 0) * 100)}%` });
                                renderLiveDupPromptNext();
                            }
                            continue;
                        }
                        // Prevent silent duplicate auto-adding: pause and show confirmation prompt if already scanned/in-cart
                        const inCartAlready = (currentUser && Array.isArray(currentUser.cart)) && currentUser.cart.some(c => String(c.productId) === id);
                        if (state || inCartAlready) {
                            if (state) state.misses = 0;
                            const dismissedUntil = (window._vbkLiveDupDismissedUntil && window._vbkLiveDupDismissedUntil[id]) || 0;
                            const alreadyQueued = (window._vbkLiveDupQueue || []).some(q => String(q.prod.id) === id);
                            if ((isManualTap || Date.now() > dismissedUntil) && !alreadyQueued) {
                                window._vbkLiveDupQueue.push({ prod: h.prod, qty: qtyToAdd });
                                renderLiveDupPromptNext();
                            }
                            continue;
                        }

                        addToCart(h.prod.id, qtyToAdd);
                        v83LivePresence.set(id, { misses: 0, qty: qtyToAdd, at: Date.now() });
                        v83LiveAddedSessionCount += qtyToAdd;
                        populateFsPbQuickEditBar(h.prod, qtyToAdd);
                        addedItems.push({ name: h.prod.name, qty: qtyToAdd, price: Number(h.prod.sell || 0) });
                    }
                    if (addedItems.length) {
                        if (typeof saveUser === 'function') saveUser();
                        if (typeof renderAll === 'function') renderAll();
                        if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                        if (typeof updateAllTopCartCounters === 'function') updateAllTopCartCounters(true);
                        v83TriggerLiveAddedFeedback(addedItems);
                        const summary = addedItems.map(x => `${x.name} ×${x.qty}`).join(', ');
                        if (st) st.textContent = `✅ Added: ${summary} — Ready for next product!`;
                    } else if (st) {
                        const already = hits.filter(h => (h.confidence || 0) >= 0.68).map(h => h.prod.name);
                        st.textContent = window._lastPhotoAiErr75
                            ? `⚠️ ${window._lastPhotoAiErr75}`
                            : (already.length
                                ? `⏸️ Duplicate detected (${already.join(', ')}) — Confirm below to add again`
                                : (isManualTap ? '⚠️ There is no stock in list — product not found in your store inventory.' : '⚡ Live Scan Active — Show 1 to 100 products continuously'));
                    }
                } catch (err) { console.error('VBK V18/V83 live scan', err); if (st) st.textContent = '⚠️ Live scan error. Try again.'; }
                finally { v83LiveBusy = false; }
            };

            // ------------------------------------------------------------------
            // BILLING AI: 80% minimum confidence + related suggestions below 80.
            // ------------------------------------------------------------------
            function v83ToIndicLatin(str) {
                let s = typeof tamilToLatin === 'function' ? tamilToLatin(String(str || '')) : String(str || '');
                // Handle Malayalam geminate റ്റ -> tt and chillu consonants cleanly before general syllabic walk
                if (/[\u0D00-\u0D7F]/.test(s)) {
                    s = s
                        .replace(/\u0D31\u0D4D\u0D31/g, 'tt')
                        .replace(/\u0D7A/g, 'n')
                        .replace(/\u0D7B/g, 'n')
                        .replace(/\u0D7C/g, 'r')
                        .replace(/\u0D7D/g, 'l')
                        .replace(/\u0D7E/g, 'l')
                        .replace(/\u0D7F/g, 'k');
                }
                // Transliterate Hindi (Devanagari), Malayalam, Kannada, and Telugu scripts so spoken native script matches English/Tanglish stock names!
                const mapRanges = [
                    // Devanagari (Hindi / Marathi)
                    { re: /[\u0900-\u097F]/, base: 0x0900 },
                    // Kannada
                    { re: /[\u0C80-\u0CFF]/, base: 0x0C80 },
                    // Telugu
                    { re: /[\u0C00-\u0C7F]/, base: 0x0C00 },
                    // Malayalam
                    { re: /[\u0D00-\u0D7F]/, base: 0x0D00 }
                ];
                const indVowels = { 5:'a',6:'aa',7:'i',8:'ee',9:'u',10:'oo',11:'ri',14:'e',15:'e',16:'ai',18:'o',19:'o',20:'au',12:'l' };
                const indCons = {
                    21:'k',22:'kh',23:'g',24:'gh',25:'ng',
                    26:'ch',27:'ch',28:'j',29:'jh',30:'nj',
                    31:'t',32:'th',33:'d',34:'dh',35:'n',
                    36:'t',37:'th',38:'d',39:'dh',40:'n',41:'n',
                    42:'p',43:'ph',44:'b',45:'bh',46:'m',
                    47:'y',48:'r',49:'r',50:'l',51:'l',52:'zh',53:'v',54:'sh',55:'sh',56:'s',57:'h'
                };
                const indSigns = {
                    62:'a',63:'i',64:'ee',65:'u',66:'oo',67:'ri',70:'e',71:'e',72:'ai',74:'o',75:'o',76:'au',77:'',
                    2:'n',3:'h'
                };
                const indDigits = { 102:'0',103:'1',104:'2',105:'3',106:'4',107:'5',108:'6',109:'7',110:'8',111:'9' };
                if (mapRanges.some(r => r.re.test(s))) {
                    const chars = Array.from(s);
                    let out = '';
                    for (let i = 0; i < chars.length; i++) {
                        const code = chars[i].charCodeAt(0);
                        const rng = mapRanges.find(r => code >= r.base && code <= r.base + 0x7F);
                        if (!rng) { out += chars[i]; continue; }
                        const off = code - rng.base;
                        if (indDigits[off]) { out += indDigits[off]; continue; }
                        if (indVowels[off]) { out += indVowels[off]; continue; }
                        if (indSigns[off] !== undefined) { out += indSigns[off]; continue; }
                        if (indCons[off]) {
                            const nextCode = (i + 1 < chars.length) ? chars[i + 1].charCodeAt(0) : 0;
                            const nextOff = (nextCode >= rng.base && nextCode <= rng.base + 0x7F) ? (nextCode - rng.base) : -1;
                            if (nextOff >= 0 && indSigns[nextOff] !== undefined) {
                                out += indCons[off] + indSigns[nextOff];
                                i++;
                            } else {
                                out += indCons[off] + 'a';
                            }
                            continue;
                        }
                        if (off === 2) out += 'n';
                    }
                    s = out;
                }
                return s;
            }
            const v83Aliases = {
                egg: ['egg', 'eggs', 'mutta', 'muttai', 'mottai', 'mota', 'mudda', 'mudde', 'mutte', 'motte', 'guddu', 'gudlu', 'ముட்டை', 'గుడ్డు', 'முட்டை', 'anda', 'ande', 'अंडा', 'अंडे', 'ಮೊಟ್ಟೆ', 'മുട്ട'],
                chicken: ['chicken', 'kozhi', 'koli', 'kari', 'kodi', 'chiken', 'కోడి', 'కోழி', 'கோழி', 'मुर्गा', 'मुर्गी', 'ಕೋಳಿ', 'കോഴി'],
                onion: ['onion', 'onions', 'vengayam', 'venkayam', 'vengaiyam', 'bengayam', 'ullipaya', 'ullipayalu', 'ఉల్లిపాయ', 'வெங்காயம்', 'pyaz', 'प्याज', 'eerulli', 'ಈರುಳ್ಳಿ', 'ulli', 'savala', 'സവാള', 'ഉള്ളി'],
                tomato: ['tomato', 'tomatoes', 'thakkali', 'takali', 'thakali', 'takkali', 'tamata', 'టమాటా', 'தக்காளி', 'tamatar', 'टमाटर', 'ಟೊಮೇಟೊ', 'തക്കാളി'],
                potato: ['potato', 'potatoes', 'urulai', 'urulaikizhangu', 'urulakilangu', 'bangaladumpa', 'aalugadda', 'బంగాళదుంప', 'உருளைக்கிழங்கு', 'aloo', 'आलू', 'aalugadde', 'ಆಲೂಗಡ್ಡೆ', 'urulakizhangu', 'ഉരുളക്കിഴങ്ങ്'],
                milk: ['milk', 'paal', 'pal', 'paalu', 'palu', 'பால்', 'doodh', 'दूध', 'haalu', 'ಹಾಲು', 'പാൽ'],
                curd: ['curd', 'thayir', 'tayir', 'perugu', 'yogurt', 'dahi', 'mosaru', 'పెరుగు', 'தயிர்', 'दही', 'ಮೊಸರು', 'തൈര്'],
                rice: ['rice', 'arisi', 'arasi', 'biyyam', 'akki', 'బియ్యం', 'அரிசி', 'chawal', 'चावल', 'ಅಕ್ಕಿ', 'ari', 'അരി'],
                oil: ['oil', 'ennai', 'yennai', 'nune', 'noone', 'எண்ணெய்', 'tel', 'तेल', 'enne', 'ಎಣ್ಣೆ', 'enna', 'എണ്ണ'],
                ghee: ['ghee', 'nei', 'ney', 'neyyi', 'నెయ్యి', 'நெய்', 'घी', 'tuppa', 'ತುಪ್ಪ', 'നെയ്യ്'],
                butter: ['butter', 'vennai', 'venna', 'వెన్న', 'வெண்ணெய்', 'makkhan', 'मक्खन', 'benne', 'ಬೆಣ್ಣೆ', 'വെണ്ണ'],
                sugar: ['sugar', 'sakkarai', 'sarkarai', 'cheeni', 'panchadara', 'chakkara', 'చక్కెర', 'சர்க்கரை', 'चीनी', 'sakkare', 'ಸಕ್ಕರೆ', 'panchasara', 'പഞ്ചസാര'],
                jaggery: ['jaggery', 'vellam', 'bellam', 'sharkara', 'బెల్లం', 'வெல்லம்', 'gud', 'गुड़', 'bella', 'ಬೆಲ್ಲ', 'ശർക്കര'],
                salt: ['salt', 'uppu', 'ఉప్పు', 'உப்பு', 'namak', 'नमक', 'ಉಪ್ಪು', 'ഉപ്പ്'],
                garlic: ['garlic', 'garlik', 'poondu', 'pundu', 'pondu', 'vellulli', 'వెల్లుల్లి', 'பூண்டு', 'lahsun', 'लहसुन', 'bellulli', 'ಬೆಳ್ಳುಳ್ಳಿ', 'veluthulli', 'വെളുത്തുള്ളി'],
                ginger: ['ginger', 'inji', 'injee', 'allam', 'అల్లం', 'இஞ்சி', 'adrak', 'अदरक', 'shunti', 'ಶುಂಠಿ', 'ഇഞ്ചി'],
                chilli: ['chilli', 'chili', 'chillies', 'milagai', 'molaga', 'milakai', 'mirapakaya', 'mirchi', 'మిరపకాయ', 'மிளகாய்', 'mirch', 'मिर्च', 'menasinakayi', 'ಮೆಣಸಿನಕಾಯಿ', 'mulaku', 'മുളക്'],
                turmeric: ['turmeric', 'manjal', 'manja', 'pasupu', 'పసుపు', 'மஞ்சள்', 'haldi', 'हल्दी', 'arishina', 'ಅರಿಶಿನ', 'മഞ്ഞൾ'],
                cumin: ['cumin', 'jeera', 'seeragam', 'jeeragam', 'jeelakarra', 'జీలకర్ర', 'சீரகம்', 'जीरा', 'jeerige', 'ಜೀರಿಗೆ', 'ജീരകം'],
                pepper: ['pepper', 'milagu', 'melagu', 'miriyalu', 'మిరియాలు', 'மிளகு', 'kali mirch', 'काली मिर्च', 'menasu', 'ಮೆಣಸು', 'കുരുമുളക്'],
                coriander: ['coriander', 'dhaniya', 'kothamalli', 'malli', 'dhaniyalu', 'కొత్తిమీర', 'கொத்தமல்லி', 'தனியா', 'धनिया', 'ಕೊತ್ತಂಬರಿ', 'മല്ലി'],
                mustard: ['mustard', 'kadugu', 'aavalu', 'సోర్సో', 'ఆవాలు', 'கடுகு', 'सरसों', 'sasive'],
                tamarind: ['tamarind', 'puli', 'chintapandu', 'చింతపండు', 'புளி', 'इमली', 'hunase'],
                dal: ['dal', 'dhal', 'paruppu', 'parupu', 'pappu', 'toor', 'moong', 'urad', 'పప్పు', 'பருப்பு', 'दाल', 'bele'],
                masala: ['masala', 'masalaa', 'மசாலா', 'मसाला', 'మసాలా', 'മസാല'],
                powder: ['powder', 'podi', 'பொடி', 'పొడి'],
                sakthi: ['sakthi', 'shakti', 'sakti', 'சக்தி', 'शक्ति'],
                atta: ['atta', 'aata', 'wheat', 'godhumai', 'godhuma', 'கோதுமை', 'आटा'],
                maida: ['maida', 'மைதா', 'मैदा', 'మైదా'],
                lemon: ['lemon', 'lemons', 'elumichai', 'elumbu', 'nimmakaya', 'ఎలుమిచ్చై', 'எலுமிச்சை', 'नींबू', 'ನಿಂಬೆ', 'നാരങ്ങ'],
                coconut: ['coconut', 'coconuts', 'thengai', 'tengai', 'thenga', 'tenkaya', 'kobbari', 'కొబ్బరి', 'தேங்காய்', 'नारियल', 'ತೆಂಗಿನಕಾಯಿ', 'തേങ്ങ'],
                banana: ['banana', 'bananas', 'vazhaipazham', 'vazhapazham', 'valaipazham', 'aratipandu', 'అరటిపండు', 'பழம்', 'வாழைப்பழம்', 'केला', 'ಬಾಳೆಹಣ್ಣು', 'വാഴപ്പഴം'],
                grapes: ['grapes', 'grape', 'thiratchai', 'drakshai', 'draksha', 'திராட்சை', 'अंगूर', 'ದ್ರಾಕ್ಷಿ', 'മുന്തിരി'],
                mango: ['mango', 'mangoes', 'maampazham', 'mangai', 'mamidikaya', 'மாம்பழம்', 'आम', 'ಮಾವು', 'മാങ്ങ'],
                apple: ['apple', 'apples', 'appil', 'aapil', 'ஆப்பிள்', 'सेब', 'ಸೇಬು', 'ആപ്പിൾ'],
                orange: ['orange', 'oranges', 'oranj', 'ஆரஞ்சு', 'संतरा', 'ಕಿತ್ತಳೆ', 'ഓറഞ്ച്'],
                carrot: ['carrot', 'carrots', 'கேரட்', 'गाजर', 'క్యారెట్'],
                brinjal: ['brinjal', 'kathirikai', 'kathiri', 'eggplant', 'vankaya', 'கத்திரிக்காய்', 'बैंगन'],
                drumstick: ['drumstick', 'murungakkai', 'murungai', 'mulakkada', 'முருங்கைக்காய்'],
                soap: ['soap', 'soaps', 'soappu', 'soppu', 'sop', 'sabu', 'sabbu', 'சோப்பு', 'साबुन'],
                shampoo: ['shampoo', 'shampu', 'ஷாம்பு', 'शैम्पू', 'షాంపూ'],
                toothpaste: ['toothpaste', 'paste', 'பேஸ்ட்'],
                biscuit: ['biscuit', 'biscuits', 'bisket', 'piskat', 'பிஸ்கட்', 'बिस्कुट', 'బిస్కెట్'],
                tea: ['tea', 'chai', 'teapowder', 'தேநீர்', 'டீ', 'चाय', 'టీ'],
                coffee: ['coffee', 'kapi', 'kaapi', 'காபி', 'कॉफी', 'కాఫీ'],
                bread: ['bread', 'bun', 'பிரெட்', 'ब्रेड', 'బ్రెడ్'],
                water: ['water', 'thanni', 'tanni', 'neellu', 'தண்ணீர்', 'पानी', 'నీళ్ళు'],
                noodles: ['noodles', 'noodle', 'நூடுல்ஸ்'],
                medicine: ['medicine', 'marundhu', 'marunthu', 'மருந்து', 'balm', 'tablet', 'tablets', 'pill', 'painkiller'],
                pain: ['pain', 'vali', 'வலி', 'ache', 'relief']
            };
            const v83Stop = new Set(['hello', 'hi', 'hey', 'hlo', 'hai', 'vanakkam', 'ok', 'okay', 'sari', 'seri', 'umm', 'uh', 'uhh', 'ah', 'hmm', 'mm', 'yes', 'no', 'add', 'pannu', 'pannunga', 'panna', 'podunga', 'seru', 'serunga', 'vai', 'vainga', 'bill', 'podu', 'kudu', 'kudunga', 'please', 'pls', 'sir', 'madam', 'bhai', 'anna', 'akka', 'bro', 'item', 'items', 'nos', 'numbers', 'venum', 'vendum', 'appuram', 'apram', 'aduthu', 'vera', 'enna', 'iruku', 'next', 'then', 'oru', 'onnu', 'onru', 'rendu', 'irandu', 'moonu', 'moondru', 'naalu', 'naanku', 'nangu', 'anju', 'ainthu', 'aaru', 'ezhu', 'ettu', 'onbathu', 'ombathu', 'pathu', 'paththu', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'kg', 'kilo', 'kilos', 'gm', 'gms', 'gram', 'grams', 'g', 'ml', 'ltr', 'litre', 'liter', 'litres', 'liters', 'packet', 'packets', 'pack', 'packs', 'pkt', 'piece', 'pieces', 'pcs', 'pc', 'box', 'boxes', 'bottle', 'bottles', 'remove', 'delete', 'minus', 'drop', 'edu', 'neekku', 'kurai', 'kammi', 'vendam', 'venam', 'venda', 'kalayu', 'hatado', 'hatao', 'nikalo', 'kam', 'beda', 'tege', 'cancel', 'plus', 'extra', 'innum', 'increase', 'வேண்டாம்', 'வேணாம்', 'நீக்கு', 'குறை', 'हटाओ', 'कम', 'വേണ്ട', 'കളയൂ', 'ಬೇಡ', 'ತೆಗೆ', 'cash', 'upi', 'card', 'kadan', 'the', 'and', 'with', 'only', 'ku', 'rs', 'rupees', 'ruba', 'there', 'here', 'what', 'that', 'this', 'which', 'from', 'your', 'have', 'just', 'like', 'thank', 'thanks', 'sorry', 'wait', 'hold', 'moment', 'good', 'bye', 'da', 'di', 'pa', 'ma', 'na', 'la', 'thaan', 'illa', 'aama', 'you', 'are', 'for', 'not']);
            function v83Norm(s) {
                let raw = String(s || '');
                if (typeof window.vbkCleanVoiceHomophones === 'function') raw = window.vbkCleanVoiceHomophones(raw);
                const t = v83ToIndicLatin(raw);
                return t.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
            }
            function v83Canonical(word) { for (const [key, arr] of Object.entries(v83Aliases)) if (arr.includes(word) || word === key) return key; return word; }
            function v83PhoneticKey(word) {
                let s = v83Canonical(String(word || '').toLowerCase().trim())
                    .replace(/ph/g, 'f')
                    .replace(/th|dh/g, 't')
                    .replace(/bh/g, 'b')
                    .replace(/gh/g, 'g')
                    .replace(/kh|ck|qu|q|c/g, 'k')
                    .replace(/zh/g, 'l')
                    .replace(/sh|ch|z/g, 's')
                    .replace(/w/g, 'v')
                    .replace(/ai|ey|ay/g, 'i')
                    .replace(/aa+/g, 'a')
                    .replace(/ee+|ea|ie/g, 'i')
                    .replace(/oo+|ou/g, 'u')
                    .replace(/([a-z0-9])\1+/g, '$1');
                if (s.length > 3) s = s[0] + s.slice(1).replace(/[aeiou]+/g, '');
                return s;
            }
            // Cross-script Indian consonant collapse (Tamil ட=t/d, ப=p/b, க=k/g, ச=s/c/j) so spoken branded items match across scripts!
            function v83IndicSoftKey(word) {
                let s = v83PhoneticKey(word)
                    .replace(/d/g, 't')
                    .replace(/b/g, 'p')
                    .replace(/g/g, 'k')
                    .replace(/j/g, 's');
                return s.replace(/([a-z0-9])\1+/g, '$1');
            }
            function v83LevenshteinSim(a, b) {
                if (!a || !b) return 0;
                if (a === b) return 1;
                const m = a.length, n = b.length;
                const dp = Array.from({ length: n + 1 }, (_, j) => j);
                for (let i = 1; i <= m; i++) {
                    let prev = dp[0];
                    dp[0] = i;
                    for (let j = 1; j <= n; j++) {
                        const tmp = dp[j];
                        dp[j] = (a[i - 1] === b[j - 1]) ? prev : (1 + Math.min(prev, dp[j], dp[j - 1]));
                        prev = tmp;
                    }
                }
                return 1 - dp[n] / Math.max(m, n, 1);
            }
            function v83TokenSimilarity(a, b) {
                if (!a || !b) return 0;
                if (a === b) return 1;
                let best = v83LevenshteinSim(a, b);
                if (typeof fuzzyWordScore === 'function' && a.length >= 4 && b.length >= 4) {
                    best = Math.max(best, fuzzyWordScore(a, b) * 0.90);
                }
                if (a.length >= 3 && b.length >= 3 && (a.includes(b) || b.includes(a))) {
                    const ratio = Math.min(a.length, b.length) / Math.max(a.length, b.length);
                    best = Math.max(best, 0.72 + 0.25 * ratio);
                }
                const pa = v83PhoneticKey(a), pb = v83PhoneticKey(b);
                if (pa && pb) {
                    if (pa === pb) best = Math.max(best, 0.86);
                    else {
                        const pSim = v83LevenshteinSim(pa, pb);
                        if (pSim >= 0.75 || (pa[0] === pb[0] && pSim >= 0.67 && Math.min(pa.length, pb.length) >= 4)) {
                            best = Math.max(best, pSim * 0.9);
                        }
                    }
                }
                const sa = v83IndicSoftKey(a), sb = v83IndicSoftKey(b);
                if (sa && sb && Math.min(sa.length, sb.length) >= 3) {
                    if (sa === sb) best = Math.max(best, 0.85);
                    else {
                        const sSim = v83LevenshteinSim(sa, sb);
                        if (sSim >= 0.76) best = Math.max(best, sSim * 0.86);
                    }
                }
                return Math.min(1, best);
            }
            function v83RankProducts(raw) {
                const query = v83Norm(raw), tokens = query.split(' ').filter(w => w.length >= 2 && !v83Stop.has(w) && !/^\d/.test(w)); if (!tokens.length) return [];
                const products = v83GetProducts();
                // 0. Check Self-Learning Shop Alias Dictionary FIRST (0ms exact match!)
                if (window.currentUser && currentUser.voiceAliases && typeof currentUser.voiceAliases === 'object') {
                    const aliasKey = tokens.join(' ');
                    const fullKey = query;
                    const hitAlias = currentUser.voiceAliases[aliasKey] || currentUser.voiceAliases[fullKey];
                    if (hitAlias && hitAlias.productId) {
                        const ap = products.find(x => String(x.id) === String(hitAlias.productId));
                        if (ap) return [{ prod: ap, score: 1, strongHits: tokens.length, fromAlias: true }];
                    }
                }
                const qCanon = tokens.map(v83Canonical), qJoined = qCanon.join(''), ranked = [];
                for (const p of products) {
                    const cleanBaseName = String(p.name || '').replace(/\b\d+(?:\.\d+)?\s*(?:kg|kilo|kilos|kilogram|g|gm|gms|gram|grams|l|ltr|litre|liter|litres|liters|ml|pcs|pc|piece|pieces|pkt|pack|packet|box|dozen)\b/gi, ' ');
                    const pn = v83Norm([cleanBaseName, p.brand || '', p.aliases || '', p.pronunciation || ''].filter(Boolean).join(' '));
                    const pNameOnly = v83Norm(cleanBaseName) || v83Norm(p.name || '');
                    const pTokensRaw = pNameOnly.split(' ').filter(w => w.length >= 2 && !v83Stop.has(w) && !/^\d/.test(w));
                    const pTokens = pTokensRaw.length ? pTokensRaw : pNameOnly.split(' ').filter(w => w.length >= 2);
                    const pAllTokens = pn.split(' ').filter(w => w.length >= 2 && !v83Stop.has(w) && !/^\d/.test(w));
                    const pCanon = (pTokens.length ? pTokens : pAllTokens).map(v83Canonical);
                    if (!pCanon.length) continue;
                    let weightedSum = 0, strongHits = 0;
                    for (const pt of pCanon) {
                        let best = 0;
                        for (const qt of qCanon) best = Math.max(best, v83TokenSimilarity(pt, qt));
                        if (best >= 0.72) strongHits++;
                        weightedSum += best;
                    }
                    let revSum = 0;
                    for (const qt of qCanon) {
                        let best = 0;
                        for (const pt of pAllTokens.map(v83Canonical)) best = Math.max(best, v83TokenSimilarity(qt, pt));
                        revSum += best;
                    }
                    const forwardAvg = weightedSum / Math.max(1, pCanon.length);
                    const reverseAvg = revSum / Math.max(1, qCanon.length);
                    const exactPhrase = pNameOnly && (query.includes(pNameOnly) || pNameOnly.includes(query));
                    const wholePhonetic = qJoined && pCanon.length ? v83TokenSimilarity(qJoined, pCanon.join('')) : 0;
                    let score = exactPhrase ? 1 : Math.max(0.62 * forwardAvg + 0.38 * reverseAvg, wholePhonetic * 0.92);
                    if (pCanon.length === 1 && strongHits === 1) score = Math.max(score, 0.92);
                    if (pCanon.length > 1 && strongHits === pCanon.length) score = Math.max(score, 0.9);
                    if (pCanon.length > 1 && strongHits === 1 && qCanon.length === 1) {
                        const tokBest = Math.max(...pCanon.map(pt => v83TokenSimilarity(pt, qCanon[0])));
                        if (tokBest >= 0.84 && qCanon[0].length >= 4) score = Math.max(score, 0.68);
                        else score = Math.min(score, 0.56);
                    }
                    if (pCanon.length >= 2 && qCanon.length >= 2 && strongHits <= 1 && v83TokenSimilarity(pCanon[0], qCanon[0]) < 0.45 && !exactPhrase) {
                        score *= 0.65;
                    }
                    ranked.push({ prod: p, score: Math.min(1, score), strongHits });
                }
                const sorted = ranked.sort((a, b) => b.score - a.score);
                // If only ONE multi-word product matches a single >=4-char exact token strongly with a wide margin, allow confident match
                if (qCanon.length === 1 && qCanon[0].length >= 4 && sorted[0] && sorted[0].score >= 0.64 && sorted[0].score < 0.72) {
                    const runnerUp = sorted[1] ? sorted[1].score : 0;
                    if (sorted[0].score - runnerUp >= 0.16) sorted[0].score = 0.76;
                }
                return sorted.slice(0, 4);
            }
            window.matchStoreStockItemWithScore = function (text) {
                const ranked = v83RankProducts(text), best = ranked[0], second = ranked[1];
                if (!best || best.score < 0.60) return null;
                if (best.score < 0.72 && second && (best.score - second.score) < 0.08) return null;
                return { prod: best.prod, product: best.prod, score: best.score };
            };
            window.matchStoreStockItem = function (text) { const r = window.matchStoreStockItemWithScore(text); return r ? r.prod : null; };

            function v83Escape(s) { return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
            function v83ShowSuggestions(raw, ranked) {
                const host = document.getElementById('fsAiSideNotifs'); if (!host || !ranked.length) return;
                host.innerHTML = '';
                const card = document.createElement('div');
                card.className = 'px-2.5 py-1.5 rounded-xl border border-amber-300/60 bg-slate-950/95 text-white shadow-lg flex items-center gap-1.5 overflow-x-auto';
                card.innerHTML = `<span class="text-[10px] font-black text-amber-200 shrink-0 whitespace-nowrap">🤔 Confirm:</span>${ranked.slice(0, 3).map((r, i) => `<button type="button" data-v83-suggest="${i}" class="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-bold whitespace-nowrap shrink-0">${v83Escape(r.prod.name)} <span class="text-amber-200">+${Math.round(r.score * 100)}%</span></button>`).join('')}<button type="button" data-v83-dismiss class="ml-auto px-1.5 py-0.5 rounded bg-white/10 text-[10px] shrink-0">✕</button>`;
                card.querySelector('[data-v83-dismiss]').onclick = () => card.remove();
                card.querySelectorAll('[data-v83-suggest]').forEach(b => b.addEventListener('click', () => {
                    const r = ranked[Number(b.getAttribute('data-v83-suggest'))];
                    if (!r) return;
                    // Auto-learn spoken alias into Shop Dictionary for instant 0ms match next time!
                    if (typeof window.vbkLearnVoiceAlias === 'function') window.vbkLearnVoiceAlias(raw, r.prod);
                    addToCart(r.prod.id, 1);
                    if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                    if (typeof window.showFsAiUndoToast === 'function') window.showFsAiUndoToast(`✅ Learned & added ${r.prod.name}`, true);
                    card.remove();
                }));
                host.appendChild(card);
                setTimeout(() => { if (card.parentElement) card.remove(); }, 9000);
            }

            const V83_UNITS_RE = /^(?:kg|kilo|kilos|kilogram|kilograms|g|gm|gms|gram|grams|l|ltr|litre|liter|litres|liters|ml|pcs|pc|piece|pieces|packet|packets|pack|packs|pkt|bottle|bottles|bag|bags|bar|bars|tin|cans?|dozen|dajan|box|boxes)$/i;
            const V83_NUM_WORDS = {
                zero: 0, a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
                eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
                twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
                'two hundred': 200, 'three hundred': 300, 'four hundred': 400, 'five hundred': 500, 'one hundred': 100,
                hundred: 100, irunooru: 200, erandunooru: 200, munooru: 300, munnooru: 300, naanooru: 400, nanooru: 400,
                ainooru: 500, aimnooru: 500, arunooru: 600, ezhunooru: 700, ettnooru: 800, thollayiram: 900,
                half: 0.5, quarter: 0.25,
                // Tamil (Tanglish)
                oru: 1, onnu: 1, onru: 1, ondu: 1, rendu: 2, rentu: 2, irandu: 2, irantu: 2, moonu: 3, moondru: 3, moonru: 3,
                naalu: 4, nalu: 4, nangu: 4, naanku: 4, nanku: 4, anju: 5, anjsu: 5, ainthu: 5, ainju: 5,
                aaru: 6, aru: 6, ezhu: 7, elu: 7, yelu: 7, ettu: 8, yettu: 8, ombathu: 9, onbathu: 9, onbadhu: 9, onpathu: 9, ombodhu: 9,
                pathu: 10, pattu: 10, paththu: 10, padhinonnu: 11, pannendu: 12, padhinanju: 15, irubadhu: 20, iruvadhu: 20, muppadhu: 30, naarpadhu: 40, aimbadhu: 50,
                arai: 0.5, ara: 0.5, kaal: 0.25, kal: 0.25, mukkal: 0.75,
                // Hindi
                ek: 1, do: 2, dho: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, saat: 7, sat: 7, aath: 8, aat: 8, nau: 9, das: 10,
                gyarah: 11, barah: 12, pandrah: 15, bees: 20, pachaas: 50, sau: 100, dhosau: 200, teensau: 300, paanchsau: 500,
                // Kannada & Malayalam & Telugu
                eradu: 2, randu: 2, mooru: 3, moonnu: 3, nalku: 4, naalku: 4, naalugu: 4, moodu: 3,
                aidu: 5, anj: 5, aaru: 6, edu: 7, enimidi: 8, entu: 8, ettu: 8, ombattu: 9, onbath: 9, tommidi: 9, hattu: 10, path: 10, padi: 10,
                okati: 1, onnu: 1, onn: 1, nooru: 100
            };
            // Universal 6-language number converter (Unicode Indic digits + native script number words + Tanglish/English words -> ASCII digits!)
            window.vbkConvertAllLangNumbers = function (raw) {
                let s = String(raw || '');
                // 1) Convert all Indic Unicode digits (Tamil, Devanagari, Malayalam, Kannada, Telugu) -> ASCII 0-9
                const digitBases = [0x0BE6, 0x0966, 0x0D66, 0x0CE6, 0x0C66];
                s = s.replace(/[\u0BE6-\u0BEF\u0966-\u096F\u0D66-\u0D6F\u0CE6-\u0CEF\u0C66-\u0C6F]/g, ch => {
                    const cp = ch.charCodeAt(0);
                    for (const b of digitBases) { if (cp >= b && cp <= b + 9) return String(cp - b); }
                    return ch;
                });
                // 2) Convert native Indic script number words directly BEFORE transliteration
                const scriptWordMap = [
                    // Tamil (longer first!)
                    [/பதினைந்து/g, ' 15 '], [/பன்னிரண்டு/g, ' 12 '], [/பதினொன்று|பதினொண்ணு/g, ' 11 '], [/இருபது/g, ' 20 '], [/முப்பது/g, ' 30 '], [/ஐம்பது/g, ' 50 '],
                    [/ஒன்பது|ஒம்போது|ஒம்பது/g, ' 9 '], [/இரண்டு|ரெண்டு/g, ' 2 '], [/மூன்று|மூணு/g, ' 3 '], [/நான்கு|நாலு/g, ' 4 '],
                    [/ஐந்து|அஞ்சு/g, ' 5 '], [/எட்டு/g, ' 8 '], [/பத்து/g, ' 10 '], [/ஏழு/g, ' 7 '], [/ஆறு/g, ' 6 '], [/ஒன்று|ஒண்ணு|ஒரு/g, ' 1 '],
                    // Hindi
                    [/पंद्रह/g, ' 15 '], [/बारह/g, ' 12 '], [/ग्यारह/g, ' 11 '], [/बीस/g, ' 20 '], [/पचास/g, ' 50 '],
                    [/एक/g, ' 1 '], [/दो/g, ' 2 '], [/तीन/g, ' 3 '], [/चार/g, ' 4 '], [/पांच|पाँच/g, ' 5 '], [/छह|छे/g, ' 6 '], [/सात/g, ' 7 '], [/आठ/g, ' 8 '], [/नौ/g, ' 9 '], [/दस/g, ' 10 '],
                    // Malayalam
                    [/ഒന്ന്|ഒരു/g, ' 1 '], [/രണ്ട്/g, ' 2 '], [/മൂന്ന്/g, ' 3 '], [/നാല്/g, ' 4 '], [/അഞ്ച്/g, ' 5 '], [/ആറ്/g, ' 6 '], [/ഏഴ്/g, ' 7 '], [/എട്ട്/g, ' 8 '], [/ഒമ്പത്/g, ' 9 '], [/പത്ത്/g, ' 10 '],
                    // Kannada
                    [/ಒಂದು/g, ' 1 '], [/ಎರಡು/g, ' 2 '], [/ಮೂರು/g, ' 3 '], [/ನಾಲ್ಕು/g, ' 4 '], [/ಐದು/g, ' 5 '], [/ಆರು/g, ' 6 '], [/ಏಳು/g, ' 7 '], [/ಎಂಟು/g, ' 8 '], [/ಒಂಬತ್ತು/g, ' 9 '], [/ಹತ್ತು/g, ' 10 '],
                    // Telugu
                    [/ఒకటి/g, ' 1 '], [/రెండు/g, ' 2 '], [/మూడు/g, ' 3 '], [/నాలుగు/g, ' 4 '], [/ఐదు/g, ' 5 '], [/ఆరు/g, ' 6 '], [/ఏడు/g, ' 7 '], [/ఎనిమిది/g, ' 8 '], [/తొమ్మిది/g, ' 9 '], [/పది/g, ' 10 ']
                ];
                for (const [re, rep] of scriptWordMap) s = s.replace(re, rep);
                return s.replace(/\s+/g, ' ').trim();
            };
            function v83ToLatinLower(str) {
                const numNorm = window.vbkConvertAllLangNumbers(str);
                const lat = typeof v83ToIndicLatin === 'function' ? v83ToIndicLatin(numNorm) : (typeof tamilToLatin === 'function' ? tamilToLatin(numNorm) : numNorm);
                return lat.toLowerCase();
            }
            function v83ExtractSpokenQty(cleanChunk) {
                const s = v83ToLatinLower(cleanChunk);
                const gm = s.match(/(\d+(?:\.\d+)?)\s*(g|gm|gms|gram|grams|ml)\b/i);
                if (gm) return { qty: Math.max(0.01, Number((parseFloat(gm[1]) / 1000).toFixed(3))), explicit: true, unitLabel: gm[2] };
                const kgm = s.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|kilogram|l|ltr|litre|liter|litres|liters)\b/i);
                if (kgm) return { qty: Math.max(0.01, parseFloat(kgm[1])), explicit: true, unitLabel: kgm[2] };
                const dm = s.match(/(\d+(?:\.\d+)?)/);
                if (dm) return { qty: Math.max(0.01, parseFloat(dm[1])), explicit: true, unitLabel: '' };
                for (const w of s.split(/\s+/)) {
                    const cw = w.replace(/[^a-z0-9]/g, '');
                    if (V83_NUM_WORDS[cw] !== undefined && cw !== 'a') return { qty: V83_NUM_WORDS[cw], explicit: true, unitLabel: '' };
                }
                return { qty: 1, explicit: false, unitLabel: '' };
            }

            // Unified weight + explicit spoken price override parser for Billing AI & Loose Items
            window.vbkParseSpokenWeightAndOverride = function (rawChunk) {
                const orig = String(rawChunk || '').trim()
                    .replace(/இருநூறு/g, ' 200 ').replace(/முந்நூறு|முன்னூறு/g, ' 300 ').replace(/நானூறு/g, ' 400 ').replace(/ஐநூறு|ஐந்நூறு/g, ' 500 ').replace(/நூறு/g, ' 100 ')
                    .replace(/\b(two|2)\s*hundred\b/gi, ' 200 ').replace(/\b(three|3)\s*hundred\b/gi, ' 300 ').replace(/\b(four|4)\s*hundred\b/gi, ' 400 ').replace(/\b(five|5)\s*hundred\b/gi, ' 500 ').replace(/\b(one|1)\s*hundred\b/gi, ' 100 ')
                    .replace(/\b(irunooru|erandunooru)\b/gi, ' 200 ').replace(/\b(munooru|munnooru)\b/gi, ' 300 ').replace(/\b(naanooru|nanooru)\b/gi, ' 400 ').replace(/\b(ainooru|aimnooru)\b/gi, ' 500 ').replace(/\bnooru\b/gi, ' 100 ');
                const s = v83ToLatinLower(typeof normalizeSpokenNumbers === 'function' ? normalizeSpokenNumbers(orig) : orig);
                let overridePrice = 0;
                // Pattern 1: Explicit currency marker: "₹210", "rs 210", "250 rupees", "250 ruba"
                const mCurr = s.match(/(?:₹|rs\.?|rupees?|ruba|inr)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:₹|rs\.?|rupees?|ruba|inr)\b/i);
                if (mCurr) {
                    overridePrice = Math.round(Number(mCurr[1] || mCurr[2]) || 0);
                }
                // Strip currency phrase so weight parsing never confuses ₹ amount with gram/kg qty
                let cleanedForWeight = s
                    .replace(/(?:₹|rs\.?|rupees?|ruba|inr)\s*\d+(?:\.\d+)?/gi, ' ')
                    .replace(/\d+(?:\.\d+)?\s*(?:₹|rs\.?|rupees?|ruba|inr)\b/gi, ' ');

                let isWeight = false;
                let weightKg = 0;
                let qty = 1;
                let unitLabel = '';
                let explicitQty = false;

                const gm = cleanedForWeight.match(/(\d+(?:\.\d+)?)\s*(g|gm|gms|gram|grams|gr|ml)\b/i);
                const kgm = cleanedForWeight.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|kili|kil|kilogram|kilograms|l|ltr|litre|liter|litres|liters)\b/i);
                const hasExplicitPieceWord = /\b(pcs?|piece|pieces|pack|packet|packets|box|boxes|bottle|bottles|bag|bags|dozen|nos?)\b/i.test(cleanedForWeight);
                if (gm) {
                    const rawVal = parseFloat(gm[1]);
                    const u = gm[2].toLowerCase();
                    isWeight = (u !== 'ml');
                    weightKg = Math.max(0.001, Number((rawVal / 1000).toFixed(3)));
                    qty = weightKg;
                    unitLabel = u === 'ml' ? (rawVal + 'ml') : (rawVal + 'g');
                    explicitQty = true;
                    if (!overridePrice) {
                        const afterWeight = cleanedForWeight.slice(gm.index + gm[0].length).trim();
                        const trail = afterWeight.match(/^(?:@|for\s+(?:₹|rs\.?)|price|rate|₹|rs\.?|rupees?|ruba|inr)\s*(\d+(?:\.\d+)?)\b/i);
                        if (trail) overridePrice = Math.round(Number(trail[1]) || 0);
                    }
                } else if (kgm) {
                    const rawVal = parseFloat(kgm[1]);
                    const u = kgm[2].toLowerCase();
                    isWeight = !u.startsWith('l');
                    weightKg = Math.max(0.01, Number(rawVal.toFixed(3)));
                    qty = weightKg;
                    unitLabel = u.startsWith('l') ? (rawVal + 'L') : (rawVal + 'kg');
                    explicitQty = true;
                    if (!overridePrice) {
                        const afterWeight = cleanedForWeight.slice(kgm.index + kgm[0].length).trim();
                        const trail = afterWeight.match(/^(?:@|for\s+(?:₹|rs\.?)|price|rate|₹|rs\.?|rupees?|ruba|inr)\s*(\d+(?:\.\d+)?)\b/i);
                        if (trail) overridePrice = Math.round(Number(trail[1]) || 0);
                    }
                } else {
                    const info = v83ExtractSpokenQty(cleanedForWeight);
                    qty = info.qty;
                    explicitQty = info.explicit;
                    unitLabel = info.unitLabel;
                    // Check spoken Tamil/English/Hindi/Malayalam/Kannada fractional weights (including phonetic "alf", "kili", "kil")
                    if (/\b(onnara|onnarai|onru\s*ara|1\.5)\s*(kg|kilo|kilos|kili|kil)?\b/i.test(cleanedForWeight)) {
                        isWeight = true; weightKg = 1.5; qty = 1.5; unitLabel = '1.5kg'; explicitQty = true;
                    } else if (/\b(rendara|rendarai|rendu\s*ara|2\.5)\s*(kg|kilo|kilos|kili|kil)?\b/i.test(cleanedForWeight)) {
                        isWeight = true; weightKg = 2.5; qty = 2.5; unitLabel = '2.5kg'; explicitQty = true;
                    } else if (/\b(arai|ara|half|alf|haf|aadha|pakuthi|ardha)\s*(kg|kilo|kilos|kili|kil)?\b/i.test(cleanedForWeight) && !/\b(dozen|litre|liter|ltr)\b/i.test(cleanedForWeight)) {
                        isWeight = true; weightKg = 0.5; qty = 0.5; unitLabel = '500g'; explicitQty = true;
                    } else if (/\b(kaal|kal|quarter|paav|pavu|kaalu)\s*(kg|kilo|kilos|kili|kil)?\b/i.test(cleanedForWeight)) {
                        isWeight = true; weightKg = 0.25; qty = 0.25; unitLabel = '250g'; explicitQty = true;
                    } else if (/\b(mukkal|mukkaal|muppavu|mukkalu)\s*(kg|kilo|kilos|kili|kil)?\b/i.test(cleanedForWeight)) {
                        isWeight = true; weightKg = 0.75; qty = 0.75; unitLabel = '750g'; explicitQty = true;
                    } else if (!hasExplicitPieceWord && explicitQty && !overridePrice) {
                        // Shorthand gram numbers! e.g. "venkayam 200", "onion 500", "thakkali 250", "sugar 100" -> grams!
                        const bareGrams = [50, 75, 100, 125, 150, 200, 250, 300, 350, 400, 450, 500, 600, 650, 700, 750, 800, 850, 900];
                        if (bareGrams.includes(Math.round(Number(qty)))) {
                            const gVal = Math.round(Number(qty));
                            isWeight = true;
                            weightKg = Number((gVal / 1000).toFixed(3));
                            qty = weightKg;
                            unitLabel = gVal + 'g';
                        }
                    }
                }

                // Clean spoken product name without numbers, weights, units, and prices
                const cleanName = cleanedForWeight
                    .replace(/\b(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|kilogram|kilograms|g|gm|gms|gram|grams|ml|l|ltr|litre|liter|pcs|pc|pkt)\b/gi, ' ')
                    .replace(/\b\d+(?:\.\d+)?\b/g, ' ')
                    .replace(/\b(kg|kilo|kilos|g|gm|gms|gram|grams|ml|l|ltr|litre|liter|pcs|pc|pkt|add|pannu|pannunga|panna|podunga|seru|serunga|vai|vainga|please|pls|give|want|need|put|podu|kudu|kudunga|venum|vendum|remove|delete|minus|drop|cancel|edu|neekku|kurai|kammi|vendam|venam|venda|kalayu|hatado|hatao|nikalo|beda|tege|price|rate|for|at|one|two|three|four|five|six|seven|eight|nine|ten|oru|onnu|rendu|moonu|naalu|anju|aaru|ezhu|ettu|pathu|arai|ara|kaal|mukkal|half|quarter)\b/gi, ' ')
                    .replace(/[^\p{L}\p{M}\s]/gu, ' ')
                    .replace(/\s+/g, ' ')
                    .trim();

                return {
                    isWeight,
                    weightKg,
                    qty,
                    explicitQty,
                    unitLabel,
                    overridePrice: overridePrice > 0 ? overridePrice : 0,
                    cleanName: cleanName.split(' ').filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
                };
            };

            function v83AddWeightedOrOverrideItem(prod, spokenName, wInfo) {
                if (!window.currentUser) return null;
                currentUser.cart = currentUser.cart || [];
                const qtyVal = Math.max(0.001, Number(wInfo.weightKg || wInfo.qty || 1));
                const wLabel = wInfo.unitLabel || (wInfo.isWeight ? (qtyVal < 1 ? Math.round(qtyVal * 1000) + 'g' : qtyVal + 'kg') : String(qtyVal));
                const baseName = (prod && prod.name) ? prod.name : (spokenName || 'Custom Item');

                // Case 2B: Explicit spoken price override.
                // VAUTO: non-stock item add panna koodadhu (prompt); stock product-na spoken rate ignore,
                //        stock rate lendhu Case 2A / normal merge. VM: manual peru+qty+rate allowed.
                if (wInfo.overridePrice && wInfo.overridePrice > 0 && v83VoiceBillingMode() === 'vauto') {
                    if (!prod) { v83PromptVoiceNotInStock(baseName); return null; }
                    // fall through to stock-rate weight calc below (override ignored)
                } else if (wInfo.overridePrice && wInfo.overridePrice > 0) {
                    const displayName = wInfo.explicitQty ? `${baseName} (${wLabel})` : baseName;
                    const mergedOv = window.vbkMergeOrPushCartItem(currentUser.cart, {
                        productId: prod ? prod.id : ('VOICE-CUSTOM-' + Date.now() + '-' + Math.floor(Math.random() * 100)),
                        name: displayName,
                        qty: qtyVal,
                        price: wInfo.overridePrice,
                        buy: prod ? Number(prod.buy || 0) : 0,
                        customSubtotal: wInfo.overridePrice,
                        isManual: !prod,
                        isOverridePrice: true,
                        _baseProductName: baseName
                    });
                    return { name: mergedOv ? mergedOv.name : displayName, qty: wLabel, subtotal: mergedOv ? mergedOv.customSubtotal : wInfo.overridePrice };
                }

                // Case 2A: Stock-linked proportional weight calculation from 1 kg base price (merges with existing same product!)
                if (prod) {
                    const pUnit = String((typeof getProductUnit === 'function' ? getProductUnit(prod) : prod.unit) || 'pcs').toLowerCase();
                    const kgRate = Number(prod.ratePerKg || 0) > 0 ? Number(prod.ratePerKg) : Number(prod.sell || 0);
                    if ((wInfo.isWeight || pUnit === 'kg' || pUnit === 'l') && wInfo.explicitQty && kgRate > 0) {
                        const factor = Number((wInfo.weightKg > 0 ? wInfo.weightKg : qtyVal).toFixed(3));
                        const computedSub = Math.max(1, Math.round(factor * kgRate));
                        const displayName = `${prod.name} (${wLabel})`;
                        const merged = window.vbkMergeOrPushCartItem(currentUser.cart, {
                            productId: prod.id,
                            name: displayName,
                            qty: factor,
                            price: kgRate,
                            buy: Number(prod.buy || 0),
                            customSubtotal: computedSub,
                            isLooseWeight: true,
                            _baseProductName: prod.name
                        });
                        return { name: merged ? merged.name : displayName, qty: wLabel, subtotal: merged ? merged.customSubtotal : computedSub };
                    }
                }
                return null;
            }
            window._v83AddWeightedOrOverrideItem = v83AddWeightedOrOverrideItem;

            // State-machine splitter for natural continuous multi-item sentences (handles Tamil Unicode + Tanglish + English cleanly)
            function v83SplitContinuousVoice(raw) {
                const preBase = v83ToLatinLower(typeof normalizeSpokenNumbers === 'function' ? normalizeSpokenNumbers(raw) : String(raw || ''))
                    .replace(/[,;+]+/g, ' , ')
                    .replace(/\b(and|plus|apram|appuram|aur|mattu|matrum|then|next)\b/gi, ' , ');
                const rawTokens = preBase.trim().split(/\s+/).filter(Boolean);
                const tokens = rawTokens.map(tok => {
                    const low = tok.toLowerCase().replace(/[^a-z0-9]/g, '');
                    if (tok === ',') return ',';
                    if (V83_NUM_WORDS[low] !== undefined && low !== 'a') return String(V83_NUM_WORDS[low]);
                    return tok;
                });

                const out = [];
                let cur = [];
                let seenWord = false;
                let seenQty = false;
                let prevWasUnitOrNum = false;
                const isNum = t => /^\d+(?:\.\d+)?$/.test(t);
                const isCurrencyTok = t => /^(?:₹|rs\.?|rupees?|ruba|inr)$/i.test(t) || /^₹\d+/.test(t);
                const isFillerStart = t => /^(add|please|pls|give|want|need|put|podu|kudu|kudunga|venum|vendum|bill)$/i.test(t);
                const isActionModifier = t => /^(remove|delete|minus|drop|cancel|kurai|kammi|vendam|venam|edu|neekku|hatado|hatao|nikalo|kam|venda|kalayu|beda|tege|plus|extra|innum|increase|வேண்டாம்|வேணாம்|நீக்கு|குறை|हटाओ|വേണ്ട|കളയൂ|ಬೇಡ|ತೆಗೆ)$/i.test(t);

                const flush = () => {
                    const joined = cur.join(' ').trim();
                    if (joined) out.push(joined);
                    cur = []; seenWord = false; seenQty = false; prevWasUnitOrNum = false;
                };

                for (let i = 0; i < tokens.length; i++) {
                    const tok = tokens[i];
                    if (tok === ',') { flush(); continue; }
                    if (!cur.length && isFillerStart(tok)) continue;

                    const num = isNum(tok);
                    const unit = V83_UNITS_RE.test(tok);
                    const currTok = isCurrencyTok(tok);
                    const prevTok = cur.length ? cur[cur.length - 1] : '';
                    const prevWasCurrency = isCurrencyTok(prevTok);
                    const mod = isActionModifier(tok);

                    // Keep serial code ("serial 109") attached as product identifier (never mark it as seenQty!)
                    const prevIsSerialPrefix = /^(?:serial|seriyal|sno|sl|no|number|num)$/i.test(prevTok)
                        && /\b(?:serial|seriyal|s\.?\s*no\.?|sl\.?\s*no\.?|சீரியல்)\b/i.test(cur.join(' '));
                    if ((num || /^[a-z0-9-]+$/i.test(tok)) && prevIsSerialPrefix && !seenQty) {
                        cur.push(tok);
                        seenWord = true;
                        prevWasUnitOrNum = false;
                        continue;
                    }

                    // Keep explicit currency price attached to the active item ("250g ₹ 210" / "500 g 210 rupees")
                    if (currTok || prevWasCurrency) {
                        cur.push(tok);
                        prevWasUnitOrNum = false;
                        continue;
                    }
                    // If previous token was a weight+unit (e.g. "250g" or "500 g") and current is a standalone price followed by currency word or end of chunk, keep attached!
                    if (seenWord && num && /\d+(?:\.\d+)?\s*(g|gm|gms|gram|grams|kg|kilo|ml|l)$/i.test(cur.join(' ')) &&
                        (i + 1 >= tokens.length || isCurrencyTok(tokens[i + 1]) || tokens[i + 1] === ',')) {
                        cur.push(tok);
                        continue;
                    }

                    // Boundary 1: we already saw product word(s) + qty (e.g. "rice 1 kg") and a new item starts ("2 milk" or "soap 3")
                    if (seenWord && seenQty && !unit) {
                        if (num || prevWasUnitOrNum) {
                            flush();
                        } else if (i + 1 < tokens.length && isNum(tokens[i + 1])) {
                            flush();
                        }
                    }
                    // Boundary 2: qty-first item ("5 milk packets") followed immediately by next qty ("3 soaps")
                    else if (seenWord && !seenQty && num && i + 1 < tokens.length && !V83_UNITS_RE.test(tokens[i + 1])) {
                        // Look back: if current buffer already started with a leading qty or has >= 1 product word before this number followed by another product word, split cleanly!
                        const prevHasNum = cur.some(isNum);
                        if (prevHasNum) flush();
                    }
                    // Boundary 3: keep <product> [qty] <modifier> together as ONE command (e.g. "onion vendam", "egg hatado"); only split if cur already has its own modifier!
                    if (cur.length && mod && seenWord && cur.some(isActionModifier)) flush();

                    cur.push(tok);
                    if (num) { seenQty = true; prevWasUnitOrNum = true; }
                    else if (unit) { prevWasUnitOrNum = true; }
                    else if (!mod) { seenWord = true; prevWasUnitOrNum = false; }
                }
                flush();
                return out;
            }
            window._v83SplitContinuousVoice = v83SplitContinuousVoice;

            window._vbkVoiceDiag = window._vbkVoiceDiag || {
                status: 'idle',
                listening: false,
                liveTranscript: '',
                lastSentence: '',
                sessionTranscript: '',
                identified: [],
                added: [],
                unmatched: [],
                errors: []
            };

            function v83UpdateVoiceDiagUi() {
                const d = window._vbkVoiceDiag;
                const live = document.getElementById('fsAiLiveWords');
                if (live && d.liveTranscript) live.textContent = '🎤 ' + d.liveTranscript;
                const oldBar = document.getElementById('fsAiVoiceDiagBar');
                if (oldBar) oldBar.remove();
            }

            function v83ShowUnmatchedVoiceCard(spokenText, guessedName, qty, unit) {
                const d = window._vbkVoiceDiag;
                const cleanGuess = String(guessedName || '').trim();
                if (!cleanGuess) return;
                if (v83VoiceBillingMode() === 'vauto') {
                    if (!d.unmatched.some(u => u.name.toLowerCase() === cleanGuess.toLowerCase())) {
                        d.unmatched.push({ id: 'VU-' + Date.now(), name: cleanGuess, qty, unit: unit || 'pc', raw: spokenText });
                    }
                    v83PromptVoiceNotInStock(cleanGuess);
                    return;
                }
                if (!d.unmatched.some(u => u.name.toLowerCase() === cleanGuess.toLowerCase())) {
                    d.unmatched.push({ id: 'VU-' + Date.now(), name: cleanGuess, qty, unit: unit || 'pc', raw: spokenText });
                }
                const host = document.getElementById('fsAiSideNotifs');
                if (!host) return;
                // Keep UI clutter-free: never stack giant warning boxes covering the Live Bill Cart — keep ONE compact inline entry row!
                host.querySelectorAll('[data-vu-card]').forEach(el => el.remove());
                const card = document.createElement('div');
                card.setAttribute('data-vu-card', '1');
                card.className = 'px-2.5 py-1.5 rounded-xl border border-amber-400/55 bg-[#0e1526] text-white shadow-lg pointer-events-auto flex items-center gap-1.5 min-w-0';
                card.innerHTML = `<span class="text-xs text-amber-300 shrink-0" title="Not in stock: ${v83Escape(spokenText)}">❓</span>
                    <input type="text" data-vu-name value="${v83Escape(cleanGuess)}" placeholder="Item*" class="flex-1 min-w-0 px-2 py-1 rounded-lg bg-slate-900 border border-white/20 text-[11px] font-bold text-white" />
                    <input type="number" min="0" step="any" data-vu-price placeholder="₹*" class="w-16 shrink-0 px-1.5 py-1 rounded-lg bg-slate-900 border border-amber-300/40 text-[11px] font-bold text-amber-200" />
                    <input type="number" min="0.1" step="any" data-vu-qty value="${Number(qty || 1)}" class="w-12 shrink-0 px-1 py-1 rounded-lg bg-slate-900 border border-white/20 text-[11px] font-bold text-center text-white" />
                    <button type="button" data-vu-add class="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10.5px] shrink-0 whitespace-nowrap">+ Add</button>
                    <button type="button" data-vu-close aria-label="Dismiss unmatched item" class="px-1.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] shrink-0">✕</button>`;
                card.querySelector('[data-vu-close]').onclick = () => card.remove();
                card.querySelector('[data-vu-add]').onclick = () => {
                    const nm = String(card.querySelector('[data-vu-name]').value || '').trim();
                    const pr = Number(card.querySelector('[data-vu-price]').value);
                    const qv = Math.max(0.01, Number(card.querySelector('[data-vu-qty]').value) || 1);
                    if (!nm) return alert('Enter product name.');
                    if (!Number.isFinite(pr) || pr <= 0) return alert('Enter valid price ₹ (> 0).');
                    currentUser.cart = currentUser.cart || [];
                    window.vbkMergeOrPushCartItem(currentUser.cart, { productId: 'VOICE-CUSTOM-' + Date.now(), name: nm, qty: qv, price: pr, buy: 0, unit: unit || 'pc', isManual: true, _baseProductName: nm });
                    d.added.push({ name: nm, qty: qv, price: pr });
                    if (typeof saveUser === 'function') saveUser();
                    if (typeof renderAll === 'function') renderAll();
                    if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                    if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                    v83MicStatus(`✅ ${nm} +${qv}`);
                    v83UpdateVoiceDiagUi();
                    card.remove();
                };
                host.prepend(card);

                // Mirror onto Left-Side Billing Quick-Add Panel so the operator can always add/save unlisted products cleanly on the left!
                try {
                    const ln = document.getElementById('billLeftCustomName');
                    const lq = document.getElementById('billLeftCustomQty');
                    const lb = document.getElementById('billLeftUnmatchedBadge');
                    const stage = document.getElementById('billLeftUnmatchedStage');
                    if (ln) ln.value = cleanGuess;
                    if (lq) lq.value = Number(qty || 1);
                    if (lb) lb.classList.remove('hidden');
                    if (stage) {
                        stage.classList.add('ring-2', 'ring-amber-400/75');
                        setTimeout(() => stage.classList.remove('ring-2', 'ring-amber-400/75'), 2200);
                    }
                } catch (_) { }
            }

            window.addBillLeftCustomProduct = function () {
                if (!window.currentUser) return;
                const nmEl = document.getElementById('billLeftCustomName');
                const prEl = document.getElementById('billLeftCustomPrice');
                const qEl = document.getElementById('billLeftCustomQty');
                const saveChk = document.getElementById('billLeftSaveStockChk');
                const nm = String(nmEl?.value || '').trim();
                const pr = Number(prEl?.value || 0);
                const qv = Math.max(0.01, Number(qEl?.value || 1) || 1);
                if (!nm) return alert('Enter product name.');
                if (!Number.isFinite(pr) || pr <= 0) return alert('Enter valid rate ₹.');
                let pid = 'CUSTOM-' + Date.now();
                if (saveChk && saveChk.checked) {
                    currentUser.products = currentUser.products || [];
                    const ex = currentUser.products.find(p => String(p.name || '').toLowerCase() === nm.toLowerCase());
                    if (ex) {
                        ex.sell = pr;
                        ex.stock = Math.max(0, Number(ex.stock || 0)) + Math.max(10, Math.ceil(qv));
                        pid = ex.id;
                    } else {
                        const created = { id: 'PRD-' + Date.now(), name: nm, sell: pr, buy: Math.round(pr * 0.8), stock: Math.max(20, Math.ceil(qv)), unit: 'pcs' };
                        currentUser.products.push(created);
                        pid = created.id;
                    }
                }
                currentUser.cart = currentUser.cart || [];
                window.vbkMergeOrPushCartItem(currentUser.cart, { productId: pid, name: nm, qty: qv, price: pr, buy: 0, isManual: true, _baseProductName: nm });
                if (nmEl) nmEl.value = '';
                if (prEl) prEl.value = '';
                if (qEl) qEl.value = '1';
                const lb = document.getElementById('billLeftUnmatchedBadge');
                if (lb) lb.classList.add('hidden');
                if (typeof saveUser === 'function') saveUser();
                if (typeof renderAll === 'function') renderAll();
                if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                if (typeof updateAllTopCartCounters === 'function') updateAllTopCartCounters();
                if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                if (typeof showBillingAiToast === 'function') showBillingAiToast(`✅ Added ${nm} (₹${pr}) to Bill Cart!`, true);
            };

            window.quickRefillStockFromVoice = function (prodId, addQty, targetCustomId) {
                if (!window.currentUser) return;
                const p = (currentUser.products || []).find(x => String(x.id) === String(prodId));
                if (!p) return;
                let extra = Number(addQty || 0);
                if (!extra && targetCustomId) {
                    extra = Number(document.getElementById(targetCustomId)?.value || 0);
                }
                if (!Number.isFinite(extra) || extra <= 0) return alert('Enter a valid stock quantity to add.');
                p.stock = Number((Math.max(0, Number(p.stock || 0)) + extra).toFixed(3));
                if (typeof saveUser === 'function') saveUser();
                if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.flushUserSync === 'function') window.vbkSupabaseSync.flushUserSync();
                if (typeof renderAll === 'function') renderAll();
                if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                ['fsAiStockAlertHost', 'billStockAlertHost'].forEach(hid => {
                    const el = document.getElementById(hid);
                    if (el) { el.innerHTML = ''; el.classList.add('hidden'); }
                });
                if (typeof showBillingAiToast === 'function') showBillingAiToast(`📦 ${p.name} stock updated to ${p.stock}!`, true);
            };

            window.dismissVoiceStockAlert = function () {
                ['fsAiStockAlertHost', 'billStockAlertHost'].forEach(hid => {
                    const el = document.getElementById(hid);
                    if (el) { el.innerHTML = ''; el.classList.add('hidden'); }
                });
            };

            window.showVoiceStockRefillAlert = function () {
                // Popup notifications intentionally removed: stock shortfall & empty indicators render inline inside all 3 Bill Carts in the active language.
                ['fsAiStockAlertHost', 'billStockAlertHost', 'billingStockOverflowAlert'].forEach(hid => {
                    const el = document.getElementById(hid);
                    if (el) { el.innerHTML = ''; el.classList.add('hidden'); }
                });
            };

            /* =========================================================================
               VBK VOICE BILLING POWER SUITE:
               - "Bill" command + Past Bill Recall + Bill & Log Auto-Audit / Self-Repair
               - Self-Learning Shop Alias Dictionary (auto-saved on tap!)
               - Undo Last Item (Voice + 3s Toast) + Hold / Recall / Next Customer
               - Voice Discount & Round-off + Cash Tendered Balance Calculator
               - Beep / Short / Full Readout Mode + Cross-Sell Chips + Noise Mode + Spacebar Hold
               ========================================================================= */
            window._vbkVoiceLog = window._vbkVoiceLog || [];
            window._vbkVoiceUndoStack = window._vbkVoiceUndoStack || [];
            window._vbkLastVoiceCheckoutAt = 0;

            window.vbkGetVoiceReadMode = function () {
                try { return localStorage.getItem('vbk_voice_read_mode') || 'beep'; } catch (_) { return 'beep'; }
            };
            function vbkSyncReadModeBtn() {
                const btn = document.getElementById('fsAiReadModeBtn');
                if (!btn) return;
                const m = window.vbkGetVoiceReadMode();
                btn.textContent = m === 'full' ? '📢 Full' : (m === 'short' ? '🗣️ Short' : '🔔 Beep');
            }
            window.cycleFsAiReadMode = function () {
                const order = ['beep', 'short', 'full'];
                const cur = window.vbkGetVoiceReadMode();
                const next = order[(order.indexOf(cur) + 1) % order.length];
                try { localStorage.setItem('vbk_voice_read_mode', next); } catch (_) { }
                vbkSyncReadModeBtn();
                v83MicStatus(next === 'full' ? '📢 Full voice readout ON' : (next === 'short' ? '🗣️ Short item readout ON' : '🔔 Fast beep-only mode ON'));
            };
            setTimeout(vbkSyncReadModeBtn, 200);

            function vbkSpeakVoiceCue(text, isShort) {
                const mode = window.vbkGetVoiceReadMode();
                if (mode === 'beep') return;
                if (mode === 'short' && !isShort) return;
                if (!text || !('speechSynthesis' in window)) return;
                try {
                    const lang = (typeof billingMicLang !== 'undefined' && billingMicLang && billingMicLang !== 'auto') ? billingMicLang : ((window.currentUser && currentUser.lang) || 'en-IN');
                    const u = new SpeechSynthesisUtterance(String(text));
                    u.lang = lang;
                    const voices = window._vbkCachedSynthVoices || window.speechSynthesis.getVoices() || [];
                    const pref = String(lang).slice(0, 2).toLowerCase();
                    const v = voices.find(x => (x.lang || '').toLowerCase().startsWith(pref));
                    if (pref === 'en' || v) {
                        if (v) u.voice = v;
                        u.rate = 1.05;
                        window.speechSynthesis.cancel();
                        window.speechSynthesis.speak(u);
                    }
                } catch (_) { }
            }

            window.vbkLearnVoiceAlias = function (spokenPhrase, prod) {
                if (!window.currentUser || !prod || !prod.id) return false;
                const cleanTokens = v83Norm(spokenPhrase).split(' ').filter(w => w.length >= 2 && !v83Stop.has(w) && !/^\d/.test(w) && !V83_UNITS_RE.test(w));
                const key = cleanTokens.join(' ').trim();
                if (!key || key.length < 2) return false;
                currentUser.voiceAliases = (currentUser.voiceAliases && typeof currentUser.voiceAliases === 'object') ? currentUser.voiceAliases : {};
                currentUser.voiceAliases[key] = { productId: prod.id, label: prod.name, hits: (currentUser.voiceAliases[key]?.hits || 0) + 1, ts: Date.now() };
                if (typeof saveUser === 'function') saveUser();
                window.renderFsAiVoiceLogDrawer();
                return true;
            };

            window.vbkDeleteVoiceAlias = function (key) {
                if (!window.currentUser || !currentUser.voiceAliases) return;
                delete currentUser.voiceAliases[key];
                if (typeof saveUser === 'function') saveUser();
                window.renderFsAiVoiceLogDrawer();
            };

            window.vbkPushVoiceLog = function (spoken, status, detail) {
                window._vbkVoiceLog.unshift({
                    ts: Date.now(),
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                    spoken: String(spoken || '').trim(),
                    status: status || 'info', // added | fixed | unmatched | bill | cmd | warn
                    detail: String(detail || '').trim()
                });
                if (window._vbkVoiceLog.length > 60) window._vbkVoiceLog.length = 60;
                const dr = document.getElementById('fsAiVoiceLogDrawer');
                if (dr && !dr.classList.contains('hidden')) window.renderFsAiVoiceLogDrawer();
            };

            window.renderFsAiVoiceLogDrawer = function () {
                const logEl = document.getElementById('fsAiVoiceLogList');
                if (logEl) {
                    const logs = window._vbkVoiceLog || [];
                    const badgeCls = {
                        added: 'bg-emerald-500/20 text-emerald-300',
                        fixed: 'bg-cyan-500/20 text-cyan-200',
                        bill: 'bg-amber-400/20 text-amber-200',
                        cmd: 'bg-indigo-400/20 text-indigo-200',
                        unmatched: 'bg-rose-500/20 text-rose-300',
                        warn: 'bg-orange-500/20 text-orange-200'
                    };
                    logEl.innerHTML = logs.length
                        ? logs.slice(0, 25).map(l => `<div class="flex items-start justify-between gap-2 px-2 py-1 rounded-lg bg-white/[0.04] border border-white/5"><div class="min-w-0"><span class="text-[9.5px] text-slate-400 mr-1">${v83Escape(l.time)}</span><b class="text-white break-words">${v83Escape(l.spoken)}</b>${l.detail ? `<div class="text-[9.5px] text-slate-300">${v83Escape(l.detail)}</div>` : ''}</div><span class="px-1.5 py-0.5 rounded text-[9px] font-black uppercase shrink-0 ${badgeCls[l.status] || 'bg-white/10 text-slate-300'}">${v83Escape(l.status)}</span></div>`).join('')
                        : '<div class="text-slate-500 text-center py-1">No spoken commands yet.</div>';
                }
                const alEl = document.getElementById('fsAiVoiceAliasList');
                if (alEl) {
                    const entries = Object.entries((window.currentUser && currentUser.voiceAliases) || {});
                    alEl.innerHTML = entries.length
                        ? entries.map(([k, v]) => `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-500/15 border border-teal-400/35 text-teal-200 font-bold"><b>${v83Escape(k)}</b> → ${v83Escape(v.label || '')} <button type="button" onclick="vbkDeleteVoiceAlias('${v83Escape(k)}')" class="text-rose-300 hover:text-rose-200 font-black">✕</button></span>`).join('')
                        : '<span class="text-slate-500">Tap any "Confirm" suggestion to teach your shop dictionary.</span>';
                }
                const cbEl = document.getElementById('fsAiVoiceComboList');
                if (cbEl) {
                    const combos = window.vbkGetVoiceCombos();
                    cbEl.innerHTML = combos.map(c => `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200 font-bold"><button type="button" onclick="vbkApplyVoiceCombo('${v83Escape(c.name)}')" class="hover:underline">🎁 ${v83Escape(c.name)} (${(c.items || []).length})</button>${c.custom ? `<button type="button" onclick="vbkDeleteVoiceCombo('${v83Escape(c.name)}')" class="text-rose-300 font-black">✕</button>` : ''}</span>`).join('');
                }
            };

            // #4 Spoken Combo / Pack Shortcuts (Built-in + User Custom Combos)
            const DEFAULT_VOICE_COMBOS = [
                { name: 'Tea Set', keys: ['tea set', 'tea combo', 'tea pack', 'chai set'], items: ['tea', 'milk', 'sugar'] },
                { name: 'Pooja Kit', keys: ['pooja kit', 'pooja set', 'pooja pack', 'puja kit', 'puja set'], items: ['camphor', 'agarbatti', 'oil', 'flower', 'match'] },
                { name: 'Festival Pack', keys: ['festival pack', 'festival kit', 'pongal pack', 'diwali pack'], items: ['rice', 'jaggery', 'ghee', 'sugar', 'dal'] }
            ];
            window.vbkGetVoiceCombos = function () {
                const custom = (window.currentUser && Array.isArray(currentUser.voiceCombos)) ? currentUser.voiceCombos : [];
                return [...DEFAULT_VOICE_COMBOS, ...custom.map(c => ({ ...c, custom: true }))];
            };
            window.vbkSaveVoiceCombo = function (name, itemsArr) {
                if (!window.currentUser) return false;
                const cleanName = String(name || '').trim();
                const items = (Array.isArray(itemsArr) ? itemsArr : String(itemsArr || '').split(',')).map(x => String(x || '').trim()).filter(Boolean);
                if (!cleanName || !items.length) return false;
                currentUser.voiceCombos = Array.isArray(currentUser.voiceCombos) ? currentUser.voiceCombos : [];
                const idx = currentUser.voiceCombos.findIndex(c => c.name.toLowerCase() === cleanName.toLowerCase());
                const rec = { name: cleanName, keys: [cleanName.toLowerCase()], items };
                if (idx >= 0) currentUser.voiceCombos[idx] = rec; else currentUser.voiceCombos.push(rec);
                if (typeof saveUser === 'function') saveUser();
                window.renderFsAiVoiceLogDrawer();
                return true;
            };
            window.vbkAddVoiceComboFromUi = function () {
                const nm = document.getElementById('fsComboNameInp')?.value || '';
                const it = document.getElementById('fsComboItemsInp')?.value || '';
                if (!window.vbkSaveVoiceCombo(nm, it)) return alert('Enter combo name & comma-separated item names.');
                document.getElementById('fsComboNameInp').value = '';
                document.getElementById('fsComboItemsInp').value = '';
                v83MicStatus(`🎁 Saved combo "${nm.trim()}"`);
            };
            window.vbkDeleteVoiceCombo = function (name) {
                if (!window.currentUser || !Array.isArray(currentUser.voiceCombos)) return;
                currentUser.voiceCombos = currentUser.voiceCombos.filter(c => c.name.toLowerCase() !== String(name || '').toLowerCase());
                if (typeof saveUser === 'function') saveUser();
                window.renderFsAiVoiceLogDrawer();
            };
            window.vbkApplyVoiceCombo = function (comboNameOrText) {
                if (!window.currentUser) return { matched: false, added: [] };
                const low = String(comboNameOrText || '').toLowerCase().trim();
                const combo = window.vbkGetVoiceCombos().find(c =>
                    c.name.toLowerCase() === low || (c.keys || []).some(k => low.includes(k))
                );
                if (!combo) return { matched: false, added: [] };
                const prods = v83GetProducts();
                const added = [];
                currentUser.cart = currentUser.cart || [];
                vbkSaveUndoSnapshot(`Combo: ${combo.name}`);
                for (const kw of (combo.items || [])) {
                    const kwLow = String(kw).toLowerCase();
                    const hit = prods.find(p => String(p.name || '').toLowerCase().includes(kwLow))
                        || (v83RankProducts(kw)[0]?.score >= 0.62 ? v83RankProducts(kw)[0].prod : null);
                    if (hit) {
                        window.vbkMergeOrPushCartItem(currentUser.cart, {
                            productId: hit.id, name: hit.name, qty: 1,
                            price: Number(hit.ratePerKg || 0) > 0 ? Number(hit.ratePerKg) : Number(hit.sell || 0),
                            buy: Number(hit.buy || 0), _baseProductName: hit.name
                        });
                        added.push(hit.name);
                    }
                }
                if (added.length) {
                    if (typeof saveUser === 'function') saveUser();
                    if (typeof renderAll === 'function') renderAll();
                    if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                    if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                    const msg = `🎁 ${combo.name}: added ${added.join(', ')}`;
                    v83MicStatus(msg);
                    window.showFsAiUndoToast(msg, false);
                    window.vbkPushVoiceLog(comboNameOrText, 'added', msg);
                } else {
                    const msg = `ℹ️ ${combo.name} matched, no matching stock items found.`;
                    v83MicStatus(msg);
                    window.vbkPushVoiceLog(comboNameOrText, 'warn', msg);
                }
                return { matched: true, combo: combo.name, added };
            };

            // #6 Fake / Wrong Quantity Guard Card (protects against accidental "Milk 200" instead of "Milk 2")
            window.v83ShowHighQtyGuard = function (prod, suspectQty, unitLabel) {
                const host = document.getElementById('fsAiSideNotifs');
                if (!host || !prod) return;
                const suggested = suspectQty >= 100 && suspectQty % 100 === 0 ? Math.max(1, suspectQty / 100)
                    : (suspectQty >= 50 && suspectQty % 10 === 0 ? Math.max(1, suspectQty / 10) : 1);
                host.querySelectorAll('[data-qty-guard]').forEach(el => el.remove());
                const card = document.createElement('div');
                card.setAttribute('data-qty-guard', '1');
                card.className = 'px-2.5 py-2 rounded-xl border border-rose-400/70 bg-rose-950/90 text-white shadow-lg flex flex-wrap items-center gap-1.5 text-[11px] font-bold';
                card.innerHTML = `<span class="text-rose-200">⚠️ <b>${v83Escape(prod.name)} × ${suspectQty}</b> (${unitLabel || 'pcs'})?</span>
                    <button type="button" data-qg-fix class="px-2 py-1 rounded-lg bg-emerald-400 text-slate-950 font-black text-[10px]">Fix → ${suggested}</button>
                    <button type="button" data-qg-ok class="px-2 py-1 rounded-lg bg-amber-300 text-slate-950 font-black text-[10px]">Confirm ${suspectQty}</button>
                    <button type="button" data-qg-x class="ml-auto px-1.5 py-0.5 rounded bg-white/10 text-[10px]">✕</button>`;
                const commit = (q) => {
                    vbkSaveUndoSnapshot(`${prod.name} × ${q}`);
                    window.vbkMergeOrPushCartItem(currentUser.cart, {
                        productId: prod.id, name: prod.name, qty: q,
                        price: Number(prod.ratePerKg || 0) > 0 ? Number(prod.ratePerKg) : Number(prod.sell || 0),
                        buy: Number(prod.buy || 0), _baseProductName: prod.name
                    });
                    if (typeof saveUser === 'function') saveUser();
                    if (typeof renderAll === 'function') renderAll();
                    if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                    if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                    v83MicStatus(`✅ ${prod.name} +${q}`);
                    card.remove();
                };
                card.querySelector('[data-qg-fix]').onclick = () => commit(suggested);
                card.querySelector('[data-qg-ok]').onclick = () => commit(suspectQty);
                card.querySelector('[data-qg-x]').onclick = () => card.remove();
                host.prepend(card);
            };

            // #10 Daily WhatsApp Owner Closing Report
            window.vbkBuildDailyClosingSummary = function () {
                const u = window.currentUser || {};
                const sales = Array.isArray(u.sales) ? u.sales : [];
                const exps = Array.isArray(u.expenses) ? u.expenses : [];
                const prods = Array.isArray(u.products) ? u.products : [];
                const start = new Date(); start.setHours(0, 0, 0, 0);
                const startMs = start.getTime();
                const isToday = (ts) => !ts || Number(ts) >= startMs;
                const tSales = sales.filter(s => isToday(s.ts));
                const tExps = exps.filter(e => isToday(e.id));
                let totalSales = 0, cash = 0, upi = 0, card = 0, kadan = 0, profit = 0;
                tSales.forEach(s => {
                    const amt = Number(s.total || 0);
                    totalSales += amt;
                    profit += Number(s.profit || 0);
                    const m = String(s.mode || 'Cash');
                    const spM = m.match(/Cash\s*₹?\s*(\d+).*?UPI\s*₹?\s*(\d+)/i);
                    if (spM) { cash += Number(spM[1] || 0); upi += Number(spM[2] || 0); }
                    else if (/upi|qr|gpay|phonepe/i.test(m)) upi += amt;
                    else if (/card/i.test(m)) card += amt;
                    else if (/kadan|credit/i.test(m)) kadan += amt;
                    else cash += amt;
                });
                const expTotal = tExps.reduce((a, e) => a + Number(e.amt || 0), 0);
                const netProfit = profit - expTotal;
                const lowCount = prods.filter(p => Number(p.stock || 0) < 10).length;
                const dateStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
                const text = [
                    `📊 *${u.shopName || 'VSmart Store'} — Daily Closing (${dateStr})*`,
                    `🧾 Bills: ${tSales.length}`,
                    `💰 Total Sales: ₹${totalSales}`,
                    `💵 Cash in Box: ₹${cash}`,
                    `📱 UPI / Online: ₹${upi}`,
                    card ? `💳 Card: ₹${card}` : '',
                    kadan ? `📒 Credit: ₹${kadan}` : '',
                    `💸 Expenses: ₹${expTotal}`,
                    `📈 Net Profit: ₹${netProfit}`,
                    `⚠️ Low/Empty Stock Items: ${lowCount}`
                ].filter(Boolean).join('\n');
                return { text, bills: tSales.length, totalSales, cash, upi, card, kadan, expTotal, netProfit, lowCount };
            };
            window.vbkSendDailyClosingWhatsapp = function () {
                const sum = window.vbkBuildDailyClosingSummary();
                const ownerPhone = String((window.currentUser && (currentUser.ownerPhone || currentUser.phone)) || '').replace(/\D/g, '');
                const waUrl = ownerPhone.length >= 10
                    ? `https://wa.me/${ownerPhone.length === 10 ? '91' + ownerPhone : ownerPhone}?text=${encodeURIComponent(sum.text)}`
                    : `https://wa.me/?text=${encodeURIComponent(sum.text)}`;
                window._vbkLastClosingReportUrl = waUrl;
                window.vbkPushVoiceLog('Closing Report', 'bill', `Sales ₹${sum.totalSales} • Profit ₹${sum.netProfit}`);
                window.showFsAiUndoToast(`📊 Closing: Sales ₹${sum.totalSales} | Cash ₹${sum.cash} | UPI ₹${sum.upi}`, true);
                try { window.open(waUrl, '_blank', 'noopener'); } catch (_) { }
                return sum;
            };

            // #12 Live Customer-Facing 2nd Screen (BroadcastChannel + localStorage live sync + Saved Shop QR)
            const _vbkCustChannel = (typeof BroadcastChannel !== 'undefined') ? new BroadcastChannel('vsmart_customer_display') : null;
            window.vbkBroadcastCustomerDisplay = function () {
                if (!window.currentUser) return;
                const payload = {
                    shopName: currentUser.shopName || 'VSmart Store',
                    cart: (currentUser.cart || []).map(i => ({ name: i.name, qty: i.qty, amt: i.customSubtotal || Math.round(i.qty * i.price) })),
                    total: typeof getCartTotal === 'function' ? getCartTotal() : 0,
                    savedQr: currentUser.shopSavedQr || '',
                    upiId: (currentUser.shopUpiId || '').trim(),
                    ts: Date.now()
                };
                try { localStorage.setItem('vbk_customer_display_state', JSON.stringify(payload)); } catch (_) { }
                try { if (_vbkCustChannel) _vbkCustChannel.postMessage(payload); } catch (_) { }
                const cdM = document.getElementById('customerDisplayModal');
                if (cdM && !cdM.classList.contains('hidden')) window.vbkPaintCustomerDisplay(payload);
            };
            window.vbkPaintCustomerDisplay = function (data) {
                if (!data) return;
                const sn = document.getElementById('cdShopName'); if (sn) sn.textContent = data.shopName || 'VSmart Store';
                const ta = document.getElementById('cdTotalAmt'); if (ta) ta.textContent = '₹' + (data.total || 0);
                const list = document.getElementById('cdItemsList');
                if (list) {
                    list.innerHTML = (data.cart || []).length
                        ? data.cart.map(i => `<div class="flex justify-between border-b border-white/10 pb-1.5"><span><b>${v83Escape(i.name)}</b> ×${i.qty}</span><span class="font-black text-emerald-300">₹${i.amt}</span></div>`).join('')
                        : '<div class="text-slate-400">Ready for your next bill...</div>';
                }
                const qrImg = document.getElementById('cdQrImg');
                if (qrImg) {
                    if (data.savedQr) {
                        qrImg.src = data.savedQr;
                    } else if (data.upiId && data.upiId.includes('@')) {
                        const upiUrl = `upi://pay?pa=${encodeURIComponent(data.upiId)}&pn=${encodeURIComponent(data.shopName || 'VSmart')}&am=${data.total || 1}&cu=INR`;
                        qrImg.src = (window.vbkLocalQrImgSrc && window.vbkLocalQrImgSrc(upiUrl)) || `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUrl)}`;
                    }
                }
            };
            window.vbkOpenLiveCustomerDisplay = function () {
                window.vbkBroadcastCustomerDisplay();
                if (typeof openCustomerSecondScreen === 'function') openCustomerSecondScreen();
                try {
                    const saved = JSON.parse(localStorage.getItem('vbk_customer_display_state') || 'null');
                    if (saved) window.vbkPaintCustomerDisplay(saved);
                } catch (_) { }
            };
            if (_vbkCustChannel) {
                _vbkCustChannel.onmessage = (ev) => {
                    if (location.hash === '#customer-display' || !document.getElementById('customerDisplayModal')?.classList.contains('hidden')) {
                        window.vbkPaintCustomerDisplay(ev.data);
                    }
                };
            }
            window.addEventListener('storage', (ev) => {
                if (ev.key === 'vbk_customer_display_state' && ev.newValue) {
                    try { window.vbkPaintCustomerDisplay(JSON.parse(ev.newValue)); } catch (_) { }
                }
            });
            if (location.hash === '#customer-display') {
                setTimeout(() => {
                    document.getElementById('customerDisplayModal')?.classList.remove('hidden');
                    try { window.vbkPaintCustomerDisplay(JSON.parse(localStorage.getItem('vbk_customer_display_state') || '{}')); } catch (_) { }
                }, 400);
            }
            const _prevFsRenderCust = window.renderFsAiCartV62;
            if (typeof _prevFsRenderCust === 'function') {
                window.renderFsAiCartV62 = function () {
                    const r = _prevFsRenderCust.apply(this, arguments);
                    try { window.vbkBroadcastCustomerDisplay(); } catch (_) { }
                    return r;
                };
            }

            window.toggleFsAiVoiceLogDrawer = function (forceOpen) {
                const el = document.getElementById('fsAiVoiceLogDrawer');
                if (!el) return;
                const willOpen = typeof forceOpen === 'boolean' ? forceOpen : el.classList.contains('hidden');
                el.classList.toggle('hidden', !willOpen);
                if (willOpen) {
                    document.getElementById('fsAiLooseCheckDrawer')?.classList.add('hidden');
                    window.renderFsAiVoiceLogDrawer();
                }
            };

            window.setVbkVoiceNoiseMode = function (mode) {
                const clean = ['quiet', 'normal', 'busy'].includes(mode) ? mode : 'normal';
                try { localStorage.setItem('vbk_voice_noise_mode', clean); } catch (_) { }
                window._vbkVoiceNoiseMode = clean;
                document.querySelectorAll('[data-noise-mode]').forEach(b => {
                    const active = b.getAttribute('data-noise-mode') === clean;
                    b.className = active
                        ? 'px-2 py-0.5 rounded-lg bg-indigo-400 text-slate-950 font-black'
                        : 'px-2 py-0.5 rounded-lg bg-white/10 text-slate-200';
                });
                v83MicStatus(`🎚️ Noise Mode: ${clean.toUpperCase()}`);
            };

            function vbkSaveUndoSnapshot(label) {
                if (!window.currentUser) return;
                window._vbkVoiceUndoStack.push({
                    label: label || 'Last change',
                    cart: JSON.parse(JSON.stringify(currentUser.cart || [])),
                    extraCharge: Number(currentUser.extraCharge || 0)
                });
                if (window._vbkVoiceUndoStack.length > 12) window._vbkVoiceUndoStack.shift();
            }

            window.vbkUndoLastVoiceAction = function () {
                if (!window.currentUser || !window._vbkVoiceUndoStack.length) {
                    v83MicStatus('ℹ️ Nothing to undo');
                    return false;
                }
                const snap = window._vbkVoiceUndoStack.pop();
                currentUser.cart = snap.cart;
                currentUser.extraCharge = snap.extraCharge;
                if (typeof saveUser === 'function') saveUser();
                if (typeof renderAll === 'function') renderAll();
                if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                const msg = `↶ Undid: ${snap.label}`;
                v83MicStatus(msg);
                window.vbkPushVoiceLog('Undo', 'cmd', snap.label);
                const host = document.getElementById('fsAiUndoToastHost');
                if (host) host.innerHTML = '';
                return true;
            };

            let _fsAiUndoTimer = null;
            window.showFsAiUndoToast = function (label, hideUndoBtn) {
                const host = document.getElementById('fsAiUndoToastHost');
                if (!host) return;
                host.innerHTML = `<div class="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-100 text-[11px] font-extrabold shadow">
                    <span class="truncate">${v83Escape(label)}</span>
                    ${hideUndoBtn ? '' : '<button type="button" onclick="vbkUndoLastVoiceAction()" class="px-2.5 py-0.5 rounded-lg bg-amber-300 text-slate-950 font-black text-[10px] shrink-0 active:scale-95 transition">↶ Undo</button>'}
                </div>`;
                clearTimeout(_fsAiUndoTimer);
                _fsAiUndoTimer = setTimeout(() => { if (host) host.innerHTML = ''; }, 3600);
            };

            window.vbkUpdateCrossSellHints = function () {
                const host = document.getElementById('fsAiCrossSellHost');
                if (!host || !window.currentUser) return;
                const cart = currentUser.cart || [];
                const prods = currentUser.products || [];
                if (!cart.length || !prods.length) { host.innerHTML = ''; return; }
                const rules = [
                    { match: /bread/i, pair: ['butter', 'jam', 'egg'] },
                    { match: /\btea\b|coffee/i, pair: ['milk', 'sugar', 'biscuit'] },
                    { match: /rice|ponni|basmati/i, pair: ['dal', 'oil', 'salt'] },
                    { match: /idli|dosa|batter/i, pair: ['sambar', 'chutney', 'coconut'] },
                    { match: /milk/i, pair: ['bread', 'tea', 'sugar'] }
                ];
                const cartNames = cart.map(c => String(c.name || '').toLowerCase()).join(' ');
                const inCartIds = new Set(cart.map(c => String(c.productId)));
                const suggestions = [];
                for (const r of rules) {
                    if (!r.match.test(cartNames)) continue;
                    for (const kw of r.pair) {
                        const hit = prods.find(p => !inCartIds.has(String(p.id)) && String(p.name || '').toLowerCase().includes(kw));
                        if (hit && !suggestions.some(s => String(s.id) === String(hit.id))) {
                            suggestions.push(hit);
                            if (suggestions.length >= 3) break;
                        }
                    }
                    if (suggestions.length >= 3) break;
                }
                if (!suggestions.length) { host.innerHTML = ''; return; }
                host.innerHTML = `<span class="text-[9.5px] font-black text-slate-400 shrink-0">💡 Often bought:</span>` +
                    suggestions.map(p => `<button type="button" onclick="addToCart('${v83Escape(p.id)}', 1); renderFsAiCartV62(); vbkUpdateCrossSellHints();" class="px-2 py-0.5 rounded-full bg-white/10 hover:bg-emerald-500/25 border border-white/15 text-[10px] font-bold text-amber-100 whitespace-nowrap shrink-0">+ ${v83Escape(p.name)} ₹${Number(p.sell || p.ratePerKg || 0)}</button>`).join('');
            };

            // Self-Check & Auto-Repair Current Bill + Recent Spoken Voice Log
            window.vbkAuditAndRepairCurrentBill = function (spokenText, opts = {}) {
                const fixes = [];
                const warnings = [];
                if (!window.currentUser) return { ok: false, fixes, warnings };
                const prods = v83GetProducts();
                currentUser.cart = currentUser.cart || [];

                // 1) Fix missing/invalid qty, rate, or loose subtotal against Stock
                currentUser.cart.forEach(it => {
                    if (!it) return;
                    const p = prods.find(x => String(x.id) === String(it.productId));
                    const q = Number(it.qty);
                    if (!Number.isFinite(q) || q <= 0) {
                        it.qty = 1;
                        fixes.push(`Reset invalid qty for ${it.name || 'item'}`);
                    }
                    const rate = Number(it.price);
                    if ((!Number.isFinite(rate) || rate <= 0) && p) {
                        it.price = Number(p.ratePerKg || 0) > 0 ? Number(p.ratePerKg) : Number(p.sell || 0);
                        if (it.price > 0) fixes.push(`Restored rate ₹${it.price} for ${it.name}`);
                    }
                    if (it.isLooseWeight && !it.isOverridePrice && Number(it.price || 0) > 0) {
                        const expected = Math.max(1, Math.round(Number(it.qty) * Number(it.price)));
                        if (!Number.isFinite(Number(it.customSubtotal)) || Math.abs(Number(it.customSubtotal) - expected) > 1) {
                            it.customSubtotal = expected;
                            fixes.push(`Fixed weight total ₹${expected} for ${it.name}`);
                        }
                    }
                });

                // 2) Check recent voice log for unmatched items since last bill so nothing gets silently missed
                const lastBillAt = window._vbkLastVoiceCheckoutAt || 0;
                const unmatchedRecent = (window._vbkVoiceLog || [])
                    .filter(l => l.status === 'unmatched' && l.ts > lastBillAt)
                    .map(l => l.spoken);
                if (unmatchedRecent.length) {
                    warnings.push(`Unmatched in log: ${[...new Set(unmatchedRecent)].slice(0, 3).join(', ')}`);
                }

                // 3) Recompute safe extraCharge
                if (!Number.isFinite(Number(currentUser.extraCharge || 0))) {
                    currentUser.extraCharge = 0;
                    fixes.push('Cleared invalid extra/discount value');
                }

                if (fixes.length) {
                    if (typeof saveUser === 'function') saveUser();
                    if (typeof renderAll === 'function') renderAll();
                    if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                    window.vbkPushVoiceLog(spokenText || 'Auto-Audit', 'fixed', fixes.join('; '));
                }
                return { ok: true, fixes, warnings, total: typeof getCartTotal === 'function' ? getCartTotal() : 0 };
            };

            window.vbkRunManualBillAudit = function () {
                const res = window.vbkAuditAndRepairCurrentBill('Manual Audit', { apply: true });
                const summary = [
                    res.fixes.length ? `✅ Fixed ${res.fixes.length}: ${res.fixes.join(', ')}` : '✅ Bill items & rates verified OK',
                    res.warnings.length ? `⚠️ ${res.warnings.join(' | ')}` : ''
                ].filter(Boolean).join(' • ');
                v83MicStatus(summary);
                window.showFsAiUndoToast(summary, true);
                window.renderFsAiVoiceLogDrawer();
                return res;
            };

            window.vbkOpenSaleReceipt = function (sale) {
                if (!sale || !window.currentUser) return false;
                window.vbkVtTag(sale); window._vbkActiveReceiptSaleId = sale.id;
                document.getElementById('recShopName').textContent = currentUser.shopName || 'VSmart Store';
                const statusTag = sale.status === 'CANCELLED' ? ' • ❌ CANCELLED / NOT PAID' : '';
                document.getElementById('recDate').textContent = `${sale.id} • ${sale.time || ''}${statusTag}`;
                document.getElementById('recItems').innerHTML = (sale.items || []).map(i => {
                    const qtyLbl = (i.qty < 1 && i.qty > 0) ? `${Math.round(i.qty * 1000)}g` : `${i.qty}`;
                    const amt = i.customSubtotal ? i.customSubtotal : Math.round(i.qty * i.price);
                    return `<div class="grid grid-cols-12 items-center py-0.5"><span class="col-span-6 font-bold text-slate-900">${v83Escape(i.name)}</span><span class="col-span-3 text-center text-slate-600 font-semibold">${qtyLbl}</span><span class="col-span-3 text-right font-extrabold text-slate-900">₹${amt}</span></div>`;
                }).join('');
                document.getElementById('recTotal').textContent = `₹${sale.total}`;
                document.getElementById('recPayMode').textContent = sale.status === 'CANCELLED'
                    ? `Mode: ${sale.mode || 'Cash'} • ❌ CANCELLED / NOT PAID`
                    : `Mode: ${sale.mode || 'Cash'}${sale.note ? ' • ' + sale.note : ''}`;
                document.getElementById('receiptModal')?.classList.remove('hidden');
                const cmdInp = document.getElementById('recActionCmdInp'); if (cmdInp) cmdInp.value = '';
                if (typeof window.refreshReceiptHwStatus === 'function') setTimeout(() => window.refreshReceiptHwStatus(), 40);
                return true;
            };

            // ❌ Cancel / Not Paid handler for ALL Bill Formats (Cash / UPI / Online / Card / Kadan / Split)
            // Restores stock for all items in the bill and removes it from active sales/profit totals!
            window.vbkCancelNotPaidReceiptBill = function (reasonNote) {
                if (!window.currentUser) return false;
                currentUser.sales = Array.isArray(currentUser.sales) ? currentUser.sales : [];
                const targetId = window._vbkActiveReceiptSaleId || (currentUser.sales[0] && currentUser.sales[0].id);
                const idx = currentUser.sales.findIndex(s => String(s.id) === String(targetId));
                if (idx < 0) {
                    if (typeof closeReceiptModal === 'function') closeReceiptModal();
                    return false;
                }
                const sale = currentUser.sales[idx];
                const note = String(reasonNote || document.getElementById('recActionCmdInp')?.value || 'Not Paid / Cancelled').trim();
                // Restore exact deducted stock cleanly for every item in the cancelled bill (never invents phantom stock!)
                (sale.items || []).forEach(it => {
                    const p = (currentUser.products || []).find(x => String(x.id) === String(it.productId));
                    const backQty = (typeof it._stockDeducted === 'number') ? it._stockDeducted : Number(it.qty || 0);
                    if (p && backQty > 0) p.stock = Number((Math.max(0, Number(p.stock || 0)) + backQty).toFixed(3));
                });
                // Archive into cancelledBills audit log & remove from active sales so today profit/totals stay 100% accurate
                currentUser.cancelledBills = Array.isArray(currentUser.cancelledBills) ? currentUser.cancelledBills : [];
                currentUser.cancelledBills.unshift({ ...sale, status: 'CANCELLED', cancelledAt: Date.now(), reason: note });
                currentUser.sales.splice(idx, 1);
                window._vbkActiveReceiptSaleId = null;
                if (typeof saveUser === 'function') saveUser();
                if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.flushUserSync === 'function') window.vbkSupabaseSync.flushUserSync();
                if (typeof renderAll === 'function') renderAll();
                if (typeof window.vbkPushVoiceLog === 'function') window.vbkPushVoiceLog(`Cancel ${sale.id}`, 'warn', `${sale.mode} ₹${sale.total} — ${note} (Stock restored)`);
                const cmdInp = document.getElementById('recActionCmdInp'); if (cmdInp) cmdInp.value = '';
                if (typeof closeReceiptModal === 'function') closeReceiptModal();
                if (typeof showBillingAiToast === 'function') showBillingAiToast(`❌ ${sale.id} Cancelled (Not Paid) — Stock Restored!`, true);
                return sale;
            };

            // Quick Manual Type Command inside #receiptModal (cancel / not paid / done / upi / online / cash / kadan / card / note)
            window.vbkApplyReceiptTypeCmd = function () {
                const inp = document.getElementById('recActionCmdInp');
                const raw = String(inp?.value || '').trim();
                if (!raw || !window.currentUser) return false;
                const low = raw.toLowerCase();
                if (/\b(cancel|canel|not\s*paid|unpaid|void|wrong|vendam|venam|radd|raddh|delete|remove|கேன்சல்|வேண்டாம்)\b/i.test(low)) {
                    return window.vbkCancelNotPaidReceiptBill(raw);
                }
                if (/\b(done|paid|ok|close|finish|complete|முடிந்தது|முடி)\b/i.test(low)) {
                    if (inp) inp.value = '';
                    if (typeof closeReceiptModal === 'function') closeReceiptModal();
                    return true;
                }
                const targetId = window._vbkActiveReceiptSaleId || (currentUser.sales?.[0]?.id);
                const sale = (currentUser.sales || []).find(s => String(s.id) === String(targetId));
                if (!sale) return false;
                if (/\b(upi|online|gpay|google\s*pay|phonepe|phone\s*pay|paytm|qr)\b/i.test(low)) {
                    sale.mode = /\bonline\b/i.test(low) ? 'Online' : 'UPI';
                } else if (/\b(kadan|kaan|kadam|credit|udhar|கடன்)\b/i.test(low)) {
                    sale.mode = 'Kadan';
                } else if (/\b(card|debit|swipe)\b/i.test(low)) {
                    sale.mode = 'Card';
                } else if (/\b(cash|cas|kas|kash|கேஷ்)\b/i.test(low)) {
                    sale.mode = 'Cash';
                } else {
                    sale.note = raw;
                }
                if (typeof saveUser === 'function') saveUser();
                if (typeof renderAll === 'function') renderAll();
                window.vbkOpenSaleReceipt(sale);
                return sale;
            };

            function vbkParsePayModeFromVoice(low) {
                if (/\b(online|ஆன்லைன்|ऑनलाइन|ഓൺലൈൻ|ಆನ್‌ಲೈನ್|ఆన్లైన్)\b/i.test(low)) return 'Online';
                if (/\b(upi|gpay|gp|google\s*pay|phonepe|phone\s*pay|paytm|qr|யூபிஐ)\b/i.test(low)) return 'UPI';
                if (/\b(card|debit|credit\s*card|swipe|கார்டு)\b/i.test(low)) return 'Card';
                if (/\b(kadan|kaan|kadam|kadhan|credit|udhar|debt|account|கடன்|उधार|കടം|ಸಾಲ|అప్పు)\b/i.test(low)) return 'Kadan';
                return 'Cash';
            }

            // Desktop Spacebar Hold-to-Talk while Voice Billing modal is open
            if (!window._vbkSpaceHoldBound) {
                window._vbkSpaceHoldBound = true;
                let _spaceHeldActive = false;
                document.addEventListener('keydown', (e) => {
                    if (e.code !== 'Space' || e.repeat) return;
                    const modal = document.getElementById('vbkFullBillingAiModal');
                    if (!modal || modal.classList.contains('hidden')) return;
                    const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
                    if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) return;
                    if (typeof v83Mic !== 'undefined' && v83Mic.active && v83Mic.paused) {
                        e.preventDefault();
                        _spaceHeldActive = true;
                        window.toggleFsAiMicPauseV62();
                    }
                });
                document.addEventListener('keyup', (e) => {
                    if (e.code === 'Space' && _spaceHeldActive) {
                        _spaceHeldActive = false;
                        if (typeof v83Mic !== 'undefined' && v83Mic.active && !v83Mic.paused) {
                            window.toggleFsAiMicPauseV62();
                        }
                    }
                });
            }

            const v83OldVoiceHandler = window.handleBillingVoiceSpoken;
            window.handleBillingVoiceSpoken = function (raw) {
                const text = String(raw || '').trim();
                if (!text || !window.currentUser) return;
                const d = window._vbkVoiceDiag;
                d.lastSentence = text;

                // Stop / Clear / Undo / Discount / Hold / Cash Balance / Bill voice commands delegate cleanly
                const low = text.toLowerCase();
                const isTamilOrTanglish = window.vbkDetectReplyLang
                    ? window.vbkDetectReplyLang(text, typeof billingMicLang !== 'undefined' ? billingMicLang : 'auto') === 'ta-IN'
                    : /[\u0B80-\u0BFF]/.test(text);

                // A0. #10 Daily WhatsApp Closing Report
                if (/\b(closing\s*report|night\s*closing|day\s*closing|today\s*summary|whatsapp\s*report|owner\s*report)\b/i.test(low)) {
                    const sum = window.vbkSendDailyClosingWhatsapp();
                    v83MicStatus(`📊 Closing Report ready: Sales ₹${sum.totalSales} | Net ₹${sum.netProfit}`);
                    v83UpdateVoiceDiagUi();
                    return;
                }

                // A1. #2 Voice Split Payment ("200 cash meedhi UPI", "cash 200 upi rest", "300 upi balance cash")
                const splitCashFirst = low.match(/(?:₹|rs\.?)?\s*(\d{2,5})\s*(?:ruba|rupees|rs)?\s*cash\s*(?:and|meedhi|remaining|rest|balance|baaki|மட்டும்|மீதி)?\s*(?:₹|rs\.?)?\s*(\d{0,5})\s*(upi|gpay|phonepe|card|online|kadan)/i)
                    || low.match(/cash\s*(?:₹|rs\.?)?\s*(\d{2,5})\s*(?:and|meedhi|remaining|rest|balance|baaki|மீதி)?\s*(?:₹|rs\.?)?\s*(\d{0,5})\s*(upi|gpay|phonepe|card|online|kadan)/i);
                const splitUpiFirst = !splitCashFirst && (
                    low.match(/(?:₹|rs\.?)?\s*(\d{2,5})\s*(?:ruba|rupees|rs)?\s*(upi|gpay|phonepe|card|online)\s*(?:and|meedhi|remaining|rest|balance|baaki|மீதி)?\s*cash/i)
                    || low.match(/(upi|gpay|phonepe|card|online)\s*(?:₹|rs\.?)?\s*(\d{2,5})\s*(?:and|meedhi|remaining|rest|balance|baaki|மீதி)?\s*cash/i)
                );
                if ((splitCashFirst || splitUpiFirst) && (currentUser.cart || []).length > 0 && !window.matchStoreStockItem(text)) {
                    const audit = window.vbkAuditAndRepairCurrentBill(text, { apply: true });
                    const tot = audit.total;
                    let cashAmt = 0, otherAmt = 0, otherMode = 'UPI';
                    if (splitCashFirst) {
                        cashAmt = Math.min(tot, Number(splitCashFirst[1]) || 0);
                        const rawOther = Number(splitCashFirst[2]) || 0;
                        otherMode = /card/i.test(splitCashFirst[3]) ? 'Card' : (/kadan/i.test(splitCashFirst[3]) ? 'Kadan' : 'UPI');
                        otherAmt = rawOther > 0 ? rawOther : Math.max(0, tot - cashAmt);
                    } else {
                        const isNumFirst = /^\d/.test(String(splitUpiFirst[1] || ''));
                        otherAmt = Math.min(tot, Number(isNumFirst ? splitUpiFirst[1] : splitUpiFirst[2]) || 0);
                        otherMode = /card/i.test(isNumFirst ? splitUpiFirst[2] : splitUpiFirst[1]) ? 'Card' : 'UPI';
                        cashAmt = Math.max(0, tot - otherAmt);
                    }
                    const modeStr = `Split (Cash ₹${cashAmt} + ${otherMode} ₹${otherAmt})`;
                    window._vbkLastVoiceCheckoutAt = Date.now();
                    window.vbkPushVoiceLog(text, 'bill', modeStr);
                    vbkSpeakVoiceCue(isTamilOrTanglish ? `கேஷ் ${cashAmt}, ${otherMode} ${otherAmt} பில் ரெடி.` : `Split bill cash ${cashAmt} and ${otherMode} ${otherAmt} ready.`, true);
                    if (typeof window.stopFullBillingAiV62 === 'function') window.stopFullBillingAiV62();
                    if (typeof window.checkoutBill === 'function') window.checkoutBill(modeStr);
                    v83UpdateVoiceDiagUi();
                    return;
                }

                // A2. #5 Voice Expense Entry ("tea 30 ruba selavu", "diesel 500 expense", "chai 20 kharcha")
                const expM = low.match(/\b(selavu|expense|exp|kharcha|spent|spend|petty\s*cash|செலவு|खर्च)\b/i);
                if (expM && !/\b(bill|cart|add\s+to\s+cart)\b/i.test(low) && !window.matchStoreStockItem(text.replace(expM[0], ''))) {
                    const amtM = low.match(/(\d+(?:\.\d+)?)/);
                    const amt = amtM ? Math.round(Number(amtM[1]) || 0) : 0;
                    if (amt > 0) {
                        const note = text.replace(/(\d+(?:\.\d+)?)/g, '').replace(/\b(selavu|expense|exp|kharcha|spent|spend|petty\s*cash|ruba|rupees?|rs\.?|₹|podu|pannu|add|note|செலவு|खर्च)\b/gi, '').replace(/\s+/g, ' ').trim() || 'Shop Expense';
                        currentUser.expenses = Array.isArray(currentUser.expenses) ? currentUser.expenses : [];
                        currentUser.expenses.push({ id: Date.now(), note, amt });
                        if (typeof saveUser === 'function') saveUser();
                        if (typeof renderAll === 'function') renderAll();
                        const msg = `💸 Expense saved: ${note} — ₹${amt}`;
                        v83MicStatus(msg);
                        window.showFsAiUndoToast(msg, true);
                        window.vbkPushVoiceLog(text, 'cmd', msg);
                        vbkSpeakVoiceCue(isTamilOrTanglish ? `${note} ${amt} ரூபாய் செலவில் சேர்த்தாச்சு.` : `Saved ${note} expense ${amt} rupees.`, true);
                        v83UpdateVoiceDiagUi();
                        return;
                    }
                }

                // A3. #8 Voice-to-Stock Purchase ("aavin milk 20 packet vandhuruchu rate 26", "stock add sugar 10 kg rate 38")
                const isPurchase = /\b(vandhuruchu|vandhuduchu|vandhuchu|vanthuruchu|vanthuduchu|purchased?|stock\s*add|add\s*stock|supply|restock|inward|arrived|came|aaya|stock\s*in|வந்துருச்சு|வந்துடுச்சு)\b/i.test(low);
                if (isPurchase) {
                    const rateM = low.match(/\b(?:rate|buy|cost|price|vilai|rs\.?|₹)\s*(\d+(?:\.\d+)?)\b|\b(\d+(?:\.\d+)?)\s*(?:ruba|rupees?|rs\.?|₹)\b/i);
                    const buyRate = rateM ? Number(rateM[1] || rateM[2]) || 0 : 0;
                    const cleanedForProd = text.replace(/\b(vandhuruchu|vandhuduchu|vandhuchu|vanthuruchu|vanthuduchu|purchased?|stock\s*add|add\s*stock|supply|restock|inward|arrived|came|aaya|stock\s*in|rate|buy|cost|price|vilai|packet|packets|pcs|pc|kg|kilo|bag|bags|box|boxes|வந்துருச்சு|வந்துடுச்சு)\b/gi, ' ');
                    const rankedP = v83RankProducts(cleanedForProd);
                    const hitP = rankedP[0];
                    const strippedQtySrc = rateM ? cleanedForProd.replace(rateM[0], ' ') : cleanedForProd;
                    const qObj = v83ExtractSpokenQty(strippedQtySrc);
                    if (hitP && hitP.score >= 0.54 && qObj.explicit && qObj.qty > 0) {
                        const p = hitP.prod;
                        const oldStk = Number(p.stock || 0);
                        p.stock = Number((oldStk + qObj.qty).toFixed(3));
                        if (buyRate > 0) p.buy = buyRate;
                        const sellR = Number(p.ratePerKg || p.sell || 0);
                        const margin = (buyRate > 0 && sellR > 0) ? Math.round(sellR - buyRate) : null;
                        currentUser.stockHistory = Array.isArray(currentUser.stockHistory) ? currentUser.stockHistory : [];
                        currentUser.stockHistory.unshift({
                            id: Date.now(), supplier: 'Voice Stock In', date: new Date().toLocaleDateString('en-IN'),
                            itemsSummary: `${p.name} +${qObj.qty}${buyRate > 0 ? ` @ ₹${buyRate}` : ''}`,
                            totalCost: Math.round(qObj.qty * (buyRate || Number(p.buy || 0)))
                        });
                        if (typeof saveUser === 'function') saveUser();
                        if (typeof renderAll === 'function') renderAll();
                        const msg = `📦 Stock +${qObj.qty} ${p.name} (Now: ${p.stock})${buyRate > 0 ? ` • Buy ₹${buyRate}` : ''}${margin !== null ? ` • Margin ₹${margin}` : ''}`;
                        v83MicStatus(msg);
                        window.showFsAiUndoToast(msg, true);
                        window.vbkPushVoiceLog(text, 'cmd', msg);
                        v83UpdateVoiceDiagUi();
                        return;
                    }
                }

                // A4. #4 Spoken Combo / Pack Shortcuts ("pooja kit", "tea set", "festival pack")
                const comboTry = window.vbkApplyVoiceCombo(text);
                if (comboTry && comboTry.matched) {
                    v83UpdateVoiceDiagUi();
                    return;
                }

                // A. Undo Last Voice Action
                if (/^(?:undo|last\s*cancel|last\s*item\s*cancel|kadaisi\s*item\s*(?:vendam|cancel|remove)|pichla\s*(?:hatao|cancel)|cancel\s*last)$/i.test(text.replace(/[.!?]/g, '').trim())) {
                    window.vbkUndoLastVoiceAction();
                    v83UpdateVoiceDiagUi();
                    return;
                }

                // B. Hold Bill / Next Customer / Recall Bill
                if (/\b(hold\s*bill|bill\s*hold|next\s*customer|adutha\s*customer|bill\s*vai)\b/i.test(low) && !window.matchStoreStockItem(text)) {
                    if (typeof holdCurrentBill === 'function') {
                        holdCurrentBill();
                        if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                        const msg = `⏸️ Bill held (${(currentUser.heldBills || []).length}) — Ready for next customer!`;
                        v83MicStatus(msg);
                        window.showFsAiUndoToast(msg, true);
                        window.vbkPushVoiceLog(text, 'cmd', 'Held bill');
                        vbkSpeakVoiceCue(isTamilOrTanglish ? 'பில் ஹோல்ட் பண்ணியாச்சு. அடுத்த கஸ்டமர் சொல்லுங்க.' : 'Bill held. Ready for next customer.', true);
                    }
                    v83UpdateVoiceDiagUi();
                    return;
                }
                if (/\b(recall\s*bill|held\s*bill|old\s*cart|mudinja\s*bill\s*edu)\b/i.test(low) && !window.matchStoreStockItem(text)) {
                    if (typeof recallHeldBill === 'function') {
                        recallHeldBill();
                        if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                        const msg = `🔁 Recalled held bill! Total: ₹${typeof getCartTotal === 'function' ? getCartTotal() : 0}`;
                        v83MicStatus(msg);
                        window.showFsAiUndoToast(msg, true);
                        window.vbkPushVoiceLog(text, 'cmd', 'Recalled held bill');
                    }
                    v83UpdateVoiceDiagUi();
                    return;
                }

                // C. Voice Discount & Round-Off
                const discPctM = low.match(/\b(?:discount|less|offer|kammi)\s*(\d+(?:\.\d+)?)\s*(?:%|percent|percentage)\b|\b(\d+(?:\.\d+)?)\s*(?:%|percent|percentage)\s*(?:discount|less|offer)\b/i);
                const discRsM = !discPctM && low.match(/\b(?:discount|less|offer|kammi)\s*(?:₹|rs\.?|ruba|rupees)?\s*(\d+(?:\.\d+)?)\b|\b(\d+(?:\.\d+)?)\s*(?:₹|rs\.?|ruba|rupees)?\s*(?:discount|less|offer)\b/i);
                if ((discPctM || discRsM || /\bround\s*off\b/i.test(low)) && !window.matchStoreStockItem(text)) {
                    vbkSaveUndoSnapshot('Discount / Round-off');
                    const curTot = (currentUser.cart || []).reduce((s, it) => s + (it.customSubtotal ? it.customSubtotal : Math.round(it.qty * it.price)), 0);
                    let discAmt = 0;
                    if (discPctM) {
                        const pct = Math.min(90, Number(discPctM[1] || discPctM[2]) || 0);
                        discAmt = Math.round((curTot * pct) / 100);
                    } else if (discRsM) {
                        discAmt = Math.min(curTot, Math.round(Number(discRsM[1] || discRsM[2]) || 0));
                    } else {
                        discAmt = curTot % 10;
                    }
                    currentUser.extraCharge = -Math.max(0, discAmt);
                    if (typeof saveUser === 'function') saveUser();
                    if (typeof renderAll === 'function') renderAll();
                    if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                    const newTot = typeof getCartTotal === 'function' ? getCartTotal() : 0;
                    const msg = `🏷️ Discount -₹${discAmt} • New Total: ₹${newTot}`;
                    v83MicStatus(msg);
                    window.showFsAiUndoToast(msg, false);
                    window.vbkPushVoiceLog(text, 'cmd', msg);
                    vbkSpeakVoiceCue(isTamilOrTanglish ? `${discAmt} ரூபாய் தள்ளுபடி. மொத்தம் ${newTot} ரூபாய்.` : `${discAmt} rupees discount applied. Total ${newTot}.`, true);
                    v83UpdateVoiceDiagUi();
                    return;
                }

                // D. Cash Tendered Balance Calculator ("cash 500", "500 kuduthanga", "gave 500")
                const cashGivenM = low.match(/\b(?:cash|gave|given|paid|received|kuduthanga|kodutha|koduthanga|note)\s*(?:₹|rs\.?)?\s*(\d{2,5})\b|\b(\d{2,5})\s*(?:ruba|rupees|rs|₹)?\s*(?:cash\s*)?(?:kuduthanga|kodutha|koduthanga|gave|paid)\b/i);
                const wantsBillAlso = /\b(bill|பில்|बिल|ബിൽ|ಬಿಲ್ಲು|checkout|save)\b/i.test(low);
                if (cashGivenM && !window.matchStoreStockItem(text)) {
                    const tendered = Number(cashGivenM[1] || cashGivenM[2]) || 0;
                    const tot = typeof getCartTotal === 'function' ? getCartTotal() : 0;
                    const bal = tendered - tot;
                    if (tendered >= tot && tot > 0) {
                        const balMsg = `💵 Cash ₹${tendered} − Total ₹${tot} = Balance ₹${bal}`;
                        v83MicStatus(balMsg);
                        window.showFsAiUndoToast(balMsg, true);
                        window.vbkPushVoiceLog(text, 'cmd', balMsg);
                        vbkSpeakVoiceCue(isTamilOrTanglish ? `மீதி ${bal} ரூபாய் கொடுங்க.` : `Give balance ${bal} rupees.`, true);
                        if (!wantsBillAlso) { v83UpdateVoiceDiagUi(); return; }
                    } else if (tot > 0 && tendered < tot) {
                        const shortMsg = `⚠️ Need ₹${tot - tendered} more (Received ₹${tendered}, Total ₹${tot})`;
                        v83MicStatus(shortMsg);
                        window.showFsAiUndoToast(shortMsg, true);
                        window.vbkPushVoiceLog(text, 'warn', shortMsg);
                        if (!wantsBillAlso) { v83UpdateVoiceDiagUi(); return; }
                    }
                }

                // Multilingual Full Clear Cart / Cancel Entire Bill (all 6 languages!)
                const isFullClearCmd = /\b(clear\s*cart|cart\s*clear|empty\s*cart|full\s*clear|clear\s*bill|bill\s*clear|cancel\s*bill|bill\s*cancel|canel\s*bill|bill\s*canel|bill\s*vendam|bill\s*venam|ellam\s*vendam|ellam\s*venam|ellam\s*remove|ellam\s*clear|ellam\s*cancel|sab\s*hatao|bill\s*radd|poora\s*clear|ellaam\s*kalayu|ella\s*beda|anni\s*vaddu|clear\s*all|remove\s*all)\b/i.test(low)
                    || /^(?:clear|empty|காலி|கிளியர்|क्लियर)$/i.test(text.replace(/[.!?,]/g, '').trim())
                    || /(எல்லாம்\s*வேண்டாம்|எல்லாம்\s*வேணாம்|பில்\s*கேன்சல்|பில்\s*வேண்டாம்|மொத்தம்\s*காலி|सब\s*हटाओ|बिल\s*कैंसल|बिल\s*रद्द|എല്ലാം\s*വേണ്ട|ബിൽ\s*ക്യാൻസൽ|ಎಲ್ಲಾ\s*ಬೇಡ|ಬಿಲ್\s*ಕ್ಯಾನ್ಸಲ್|అన్నీ\s*వద్దు|బిల్\s*క్యాన్సిల్)/i.test(text);
                if (isFullClearCmd) {
                    vbkSaveUndoSnapshot('Clear Cart');
                    currentUser.cart = [];
                    currentUser.extraCharge = 0;
                    if (typeof saveUser === 'function') saveUser();
                    if (typeof renderAll === 'function') renderAll();
                    if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                    const msg = isTamilOrTanglish ? '🧹 கார்ட் முழுக்க காலி பண்ணியாச்சு (Undo available)' : '🧹 Cart completely cleared (Undo available)';
                    v83MicStatus(msg);
                    window.showFsAiUndoToast(msg, false);
                    window.vbkPushVoiceLog(text, 'cmd', 'Full Cart Clear');
                    vbkSpeakVoiceCue(isTamilOrTanglish ? 'கார்ட் முழுசா கிளியர் பண்ணியாச்சு.' : 'Cart cleared.', true);
                    v83UpdateVoiceDiagUi();
                    return;
                }

                if (/\b(stop mic|podhum|exit voice|niruthu)\b/i.test(low)) {
                    window.vbkPushVoiceLog(text, 'cmd', 'System control');
                    if (typeof v83OldVoiceHandler === 'function') v83OldVoiceHandler(text);
                    v83UpdateVoiceDiagUi();
                    return;
                }

                // E. "BILL" COMMAND (ALL ASR VARIANTS + ONLINE / UPI / KAAN / KADAN / CAS / CASH / CARD) + PAST BILL RECALL!
                const cleanBare = text.replace(/[.!?,]/g, '').trim();
                const pastBillIdM = low.match(/\b(?:bill|bil|bell|pill|billu|billa|பில்|பில்லு|बिल|ബിൽ|ಬಿಲ್ಲು|బిల్లు|invoice|receipt)\s*(?:no\.?|number|#|-)?\s*(\d{1,6})\b/i);
                const isLastBillAsk = /\b(last\s*bill|previous\s*bill|pazhaya\s*bill|prev\s*bill|recent\s*bill)\b/i.test(low);
                const hasPayModeWord = /\b(upi|online|gpay|gp|google\s*pay|phonepe|phone\s*pay|paytm|qr|card|debit|swipe|kadan|kaan|kadam|kadhan|credit|udhar|cash|cas|kas|kash|கேஷ்|கடன்|ஆன்லைன்|யூபிஐ|ऑनलाइन|उधार|ഓൺലൈൻ|കടം|ಆನ್‌ಲೈನ್|ಸಾಲ|ఆన్లైన్|అప్పు)\b/i.test(text);
                const hasBillWord = /\b(bill|bil|bell|pill|bille|billu|billa|billi|checkout|invoice|receipt)\b/i.test(low)
                    || /(பில்|பில்லு|பில்ல|बिल|ബിൽ|ബില്ലು|ಬಿಲ್ಲು|బిల్లు)/i.test(text);
                const isBillCmd = /^(?:bill|bil|bell|pill|bille|billu|billa|open\s*bill|show\s*bill|bill\s*please|bill\s*pls|upi|online|cash|cas|kadan|kaan|பில்|பில்லு|बिल|ബിൽ|ಬಿಲ್ಲು|బిల్లు|ஆன்லைன்|கடன்|கேஷ்)$/i.test(cleanBare)
                    || (hasBillWord && !/\b(cancel|canel|clear|delete|remove|vendam|venam|hold|recall|radd|கேன்சல்|வேண்டாம்)\b/i.test(text))
                    || (hasPayModeWord && /\b(bill|bil|podu|pannu|save|done|final|print|open|show|please|pls|பில்|போடு|பண்ணு)\b/i.test(text))
                    || (wantsBillAlso && cashGivenM);
                // Smart guard: only block bill command if spoken text is STRICTLY a high-confidence product (>= 0.85) with NO bill/pay-mode word!
                const exactProdHit = (!hasBillWord && !hasPayModeWord) ? window.matchStoreStockItemWithScore(text) : null;
                const blockedByExactProd = Boolean(exactProdHit && exactProdHit.score >= 0.85);

                if (pastBillIdM && !window.matchStoreStockItem(text)) {
                    const num = pastBillIdM[1];
                    const sales = (currentUser.sales || []);
                    const hit = sales.find(s => String(s.id || '').toUpperCase().replace(/[^0-9]/g, '') === String(num));
                    if (hit) {
                        window.vbkOpenSaleReceipt(hit);
                        const msg = `🧾 Opened ${hit.id} — ₹${hit.total} (${hit.mode})`;
                        v83MicStatus(msg);
                        window.vbkPushVoiceLog(text, 'bill', msg);
                        vbkSpeakVoiceCue(isTamilOrTanglish ? `பில் ${num}, மொத்தம் ${hit.total} ரூபாய்.` : `Opened bill ${num}, total ${hit.total}.`, true);
                    } else {
                        const msg = `⚠️ Bill #${num} not found in history (${sales.length} saved)`;
                        v83MicStatus(msg);
                        window.showFsAiUndoToast(msg, true);
                        window.vbkPushVoiceLog(text, 'warn', msg);
                    }
                    v83UpdateVoiceDiagUi();
                    return;
                }

                if (isLastBillAsk && !window.matchStoreStockItem(text)) {
                    const lastSale = (currentUser.sales || [])[0];
                    if (lastSale) {
                        window.vbkOpenSaleReceipt(lastSale);
                        const msg = `🧾 Last Bill: ${lastSale.id} — ₹${lastSale.total} (${lastSale.mode})`;
                        v83MicStatus(msg);
                        window.vbkPushVoiceLog(text, 'bill', msg);
                    } else {
                        v83MicStatus('ℹ️ No saved bills yet.');
                    }
                    v83UpdateVoiceDiagUi();
                    return;
                }

                if (isBillCmd && !blockedByExactProd) {
                    // Prevent accidental duplicate checkout inside 2.5s
                    if ((Date.now() - (window._vbkLastVoiceCheckoutAt || 0)) < 2500) {
                        v83UpdateVoiceDiagUi();
                        return;
                    }
                    const cartHasItems = Array.isArray(currentUser.cart) && currentUser.cart.length > 0;
                    if (!cartHasItems) {
                        // Cart empty? Open the most recent saved bill cleanly so saying "bill" always shows a bill!
                        const lastSale = (currentUser.sales || [])[0];
                        if (lastSale) {
                            window.vbkOpenSaleReceipt(lastSale);
                            const msg = `🧾 Opened last bill ${lastSale.id} (₹${lastSale.total})`;
                            v83MicStatus(msg);
                            window.vbkPushVoiceLog(text, 'bill', msg);
                        } else {
                            v83MicStatus('⚠️ Cart empty — say item name & qty first!');
                            window.showFsAiUndoToast('⚠️ Cart empty — add items first', true);
                        }
                        v83UpdateVoiceDiagUi();
                        return;
                    }
                    // Run Bill & Log Auto-Audit + Self-Repair before checkout!
                    const audit = window.vbkAuditAndRepairCurrentBill(text, { apply: true });
                    const mode = vbkParsePayModeFromVoice(low);
                    const totalNow = audit.total;
                    window._vbkLastVoiceCheckoutAt = Date.now();
                    const noteParts = [`${mode} ₹${totalNow}`];
                    if (audit.fixes.length) noteParts.push(`Auto-fixed ${audit.fixes.length}`);
                    if (audit.warnings.length) noteParts.push(audit.warnings[0]);
                    window.vbkPushVoiceLog(text, 'bill', noteParts.join(' • '));
                    vbkSpeakVoiceCue(isTamilOrTanglish ? `${mode} பில் ரெடி. மொத்தம் ${totalNow} ரூபாய்.` : `${mode} bill ready. Total ${totalNow} rupees.`, true);
                    if (typeof window.stopFullBillingAiV62 === 'function') window.stopFullBillingAiV62();
                    if (typeof window.checkoutBill === 'function') window.checkoutBill(mode);
                    v83UpdateVoiceDiagUi();
                    return;
                }

                // Interactive AI Assistant (visual observe-only mode — zero unsolicited voice replies)
                if (/^(?:hi|hey|hello|hlo|hai|ok|okay)?\s*(?:vbk|vee\s*store|vanakkam|வணக்கம்|நமஸ்தே|namaste|ai)\s*[!.?]*$/i.test(text)) {
                    const reply = isTamilOrTanglish
                        ? 'வணக்கம்! விபிகே தயாராக உள்ளது. பொருட்களைச் சொல்லுங்கள்.'
                        : 'Hello! VBK AI is listening. Please tell me your items.';
                    v83MicStatus(`💬 ${reply}`);
                    if (typeof setBillingAiStatus === 'function') setBillingAiStatus(`💬 ${reply}`);
                    v83UpdateVoiceDiagUi();
                    return;
                }
                if (/\b(total|bill\s+evlo|motham|how\s+much|evvalavu)\b/i.test(low) && !/\b(add|pannu|podu|kudu)\b/i.test(low) && !window.matchStoreStockItem(text)) {
                    const totalNow = typeof getCartTotal === 'function' ? getCartTotal() : 0;
                    const itemCnt = (currentUser.cart || []).length;
                    const reply = isTamilOrTanglish
                        ? `மொத்த பில் ${totalNow} ரூபாய், ${itemCnt} பொருட்கள் உள்ளது.`
                        : `Current bill total is ${totalNow} rupees with ${itemCnt} items.`;
                    v83MicStatus(`💬 ${reply}`);
                    v83UpdateVoiceDiagUi();
                    return;
                }
                if (/\b(rate|price|cost|vilai|stock|iruppu|evlo|enna\s+rate|விலை|இருப்பு|எவ்வளவு)\b/i.test(low) && !/\b(add|pannu|podu|kudu|minus|remove)\b/i.test(low)) {
                    const hit = v83RankProducts(text)[0];
                    if (hit && hit.score >= 0.62) {
                        const p = hit.prod;
                        const reply = isTamilOrTanglish
                            ? `${p.name} விலை ${p.sell || 0} ரூபாய், இருப்பு ${p.stock || 0}.`
                            : `${p.name} rate is ${p.sell || 0} rupees, stock ${p.stock || 0}.`;
                        v83MicStatus(`💬 ${reply}`);
                        v83UpdateVoiceDiagUi();
                        return;
                    }
                }

                // A5. Standalone Follow-Up Quantity Update (e.g. user said "milk" [pause] "7" or "ஏழு" or "10" within 5 seconds!)
                const bareNumStr = window.vbkConvertAllLangNumbers(text).toLowerCase().replace(/[.!?,]/g, '').replace(/\b(add|pannu|podu|kudu|please|pls|pcs|pc|packets?|pack|pkt)\b/g, ' ').trim();
                const bareNumWords = bareNumStr.split(/\s+/).filter(Boolean);
                const lastVp = window._vbkLastVoiceCartProd;
                if (lastVp && (Date.now() - lastVp.at) <= 6000 && bareNumWords.length === 1) {
                    const bnVal = /^\d+(?:\.\d+)?$/.test(bareNumWords[0]) ? Number(bareNumWords[0]) : V83_NUM_WORDS[bareNumWords[0]];
                    if (Number.isFinite(bnVal) && bnVal > 0 && bnVal < 50 && !/\b(bill|cash|upi|online|kadan|kaan)\b/i.test(low)) {
                        const cartItem = (currentUser.cart || []).find(c => String(c.productId) === String(lastVp.productId));
                        if (cartItem) {
                            vbkSaveUndoSnapshot(`Qty ${lastVp.name} → ${bnVal}`);
                            cartItem.qty = bnVal;
                            if (cartItem.isLooseWeight && !cartItem.isOverridePrice && Number(cartItem.price || 0) > 0) {
                                cartItem.customSubtotal = Math.max(1, Math.round(bnVal * Number(cartItem.price)));
                            }
                            lastVp.qty = bnVal; lastVp.at = Date.now();
                            if (typeof saveUser === 'function') saveUser();
                            if (typeof renderAll === 'function') renderAll();
                            if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                            if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                            const qMsg = `✅ ${lastVp.name} qty → ${bnVal} • Total: ₹${typeof getCartTotal === 'function' ? getCartTotal() : 0}`;
                            v83MicStatus(qMsg);
                            window.showFsAiUndoToast(qMsg, false);
                            window.vbkPushVoiceLog(text, 'fixed', qMsg);
                            v83UpdateVoiceDiagUi();
                            return;
                        }
                    }
                }

                const parts = v83SplitContinuousVoice(text);
                const goodParts = [], uncertain = [], unmatched = [];
                const addedMessages = [];

                const v83MatchSerialSpoken = (partStr) => {
                    const m = String(partStr || '').match(/\b(?:serial|seriyal|s\.?\s*no\.?|sl\.?\s*no\.?|சீரியல்)\s*(?:no\.?|number|num|#)?\s*[:#-]?\s*([a-z0-9-]+)\b/i);
                    if (!m) return null;
                    const spokenRaw = String(m[1] || '').trim().toLowerCase();
                    const spokenNoZero = spokenRaw.replace(/^0+(?=\d)/, '');
                    const prods = v83GetProducts();
                    const found = prods.find(p => {
                        const rawSn = String(p.serialNo || '').replace(/\|\|BC:[\s\S]*$/, '').trim().toLowerCase();
                        if (!rawSn) return false;
                        return rawSn === spokenRaw || rawSn.replace(/^0+(?=\d)/, '') === spokenNoZero;
                    });
                    if (!found) return null;
                    const remainder = String(partStr || '').replace(m[0], ' ').trim();
                    const remQtyInfo = remainder ? v83ExtractSpokenQty(remainder) : { qty: 1, explicit: false, unitLabel: '' };
                    return { prod: found, qty: remQtyInfo.explicit ? remQtyInfo.qty : 1, explicitQty: remQtyInfo.explicit, serialToken: m[1], remainder };
                };

                currentUser.cart = currentUser.cart || [];
                const _preCartSnap = JSON.parse(JSON.stringify(currentUser.cart));
                const _preExtraSnap = Number(currentUser.extraCharge || 0);
                for (const part of parts) {
                    const serialHit = v83MatchSerialSpoken(part);
                    const wInfo = window.vbkParseSpokenWeightAndOverride(serialHit ? serialHit.remainder : part);
                    const ranked = serialHit ? [{ prod: serialHit.prod, score: 1, strongHits: 1 }] : v83RankProducts(wInfo.cleanName || part), best = ranked[0], second = ranked[1];
                    const qtyInfo = serialHit ? { qty: serialHit.qty, explicit: serialHit.explicitQty, unitLabel: 'pc' } : v83ExtractSpokenQty(part);
                    const hasStrongMatch = Boolean(serialHit || (best && (best.score >= 0.68 || (best.score >= 0.58 && (!second || (best.score - second.score) >= 0.08)))));
                    const isMinus = /(?:^|[\s,])(minus|remove|delete|cancel|canel|drop|kurai|kammi|vendam|venam|edu|neekku|hatado|hatao|nikalo|nahi|kam\s+karo|venda|kalayu|beda|tege|vaddu|tisi|theesi|வேண்டாம்|வேணாம்|நீக்கு|குறை|கேன்சல்|வேணா|हटाओ|कैंसल|नहीं|कम|വേണ്ട|കളയൂ|ക്യാൻസൽ|ಬೇಡ|ತೆಗೆ|ಕ್ಯಾನ್ಸಲ್|వద్దు|తీసివేయి|క్యాన్సిల్)(?:$|[\s,])/i.test(part);

                    // Priority 1: Direct price override (e.g. "Sakthi Masala 250g ₹250").
                    // VAUTO: stock product mattum, rate stock lendhu; non-stock-na prompt, add illa.
                    // VM: manual peru + qty + rate, stock thevai illa (weight illanalum ok).
                    if (!isMinus && wInfo.overridePrice > 0) {
                        const prodForOverride = (best && best.score >= 0.70) ? best.prod : null;
                        const cleanToks = String(wInfo.cleanName || '').toLowerCase().split(/\s+/).filter(w => w.length >= 2 && !v83Stop.has(w) && w !== 'override' && w !== 'custom');
                        if (!prodForOverride && v83VoiceBillingMode() === 'vauto') {
                            if (cleanToks.length >= 1) {
                                unmatched.push({ raw: part, guessedName: cleanToks.join(' '), qty: qtyInfo.qty, unit: qtyInfo.unitLabel || 'pc' });
                                continue;
                            }
                        } else if (prodForOverride || (cleanToks.length >= 1 && (wInfo.isWeight || v83VoiceBillingMode() === 'vm'))) {
                            const ovAdded = v83AddWeightedOrOverrideItem(prodForOverride, cleanToks.join(' ') || wInfo.cleanName, wInfo);
                            if (ovAdded) {
                                d.added.push({ id: prodForOverride ? prodForOverride.id : 'custom', name: ovAdded.name, qty: wInfo.qty });
                                addedMessages.push(`✅ ${ovAdded.name} ₹${ovAdded.subtotal}`);
                                continue;
                            }
                        }
                    }

                    if (hasStrongMatch) {
                        goodParts.push(part);
                        const prod = best.prod;
                        d.identified.push({ id: prod.id, name: prod.name, qty: qtyInfo.qty, score: best.score });
                        const idx = currentUser.cart.findIndex(c => String(c.productId) === String(prod.id));
                        if (isMinus) {
                            if (idx >= 0) {
                                const removeAll = /(?:^|[\s,])(remove|delete|cancel|canel|drop|edu|vendam|venam|neekku|hatado|hatao|nikalo|nahi|venda|kalayu|beda|tege|vaddu|tisi|theesi|வேண்டாம்|வேணாம்|நீக்கு|கேன்சல்|வேணா|हटाओ|कैंसल|नहीं|വേണ്ട|കളയൂ|ക്യാൻസൽ|ಬೇಡ|ತೆಗೆ|ಕ್ಯಾನ್ಸಲ್|వద్దు|తీసివేయి|క్యాన్సిల్)(?:$|[\s,])/i.test(part) && !qtyInfo.explicit;
                                const nextQ = removeAll ? 0 : Number((Number(currentUser.cart[idx].qty || 0) - qtyInfo.qty).toFixed(3));
                                if (nextQ <= 0) currentUser.cart.splice(idx, 1);
                                else {
                                    const remItem = currentUser.cart[idx];
                                    remItem.qty = nextQ;
                                    if (!remItem.isOverridePrice && (remItem.isLooseWeight || remItem.customSubtotal) && Number(remItem.price || 0) > 0) {
                                        remItem.customSubtotal = Math.max(1, Math.round(nextQ * Number(remItem.price)));
                                        const wStr = nextQ < 1 ? `${Math.round(nextQ * 1000)}g` : `${nextQ}kg`;
                                        remItem.name = `${prod.name} (${wStr})`;
                                    }
                                }
                                addedMessages.push(`➖ ${prod.name}`);
                            }
                        } else {
                            // #6 Fake / Wrong Quantity Guard: check raw spoken count BEFORE bare-gram coercion on pcs/packed items!
                            // (e.g. "Milk 200" or "TestSoap 200" pauses for confirm, while "venkayam 200" on kg stock or "soap 200g" adds normally!)
                            const prodUnitLow = String((typeof getProductUnit === 'function' ? getProductUnit(prod) : prod.unit) || 'pcs').toLowerCase();
                            const isLooseOrWeightProd = /^(kg|g|gm|gms|gram|l|ltr|litre|liter|ml)$/.test(prodUnitLow) || Number(prod.ratePerKg || 0) > 0;
                            const hasExplicitWeightUnit = /\d+(?:\.\d+)?\s*(g|gm|gms|gram|grams|gr|kg|kilo|kilos|kili|kil|kilogram|ml|l|ltr|litre|liter)\b/i.test(part);
                            const rawNumMatch = String(part || '').match(/(?:^|\s)(\d+(?:\.\d+)?)(?:\s|$)/);
                            const rawNumVal = rawNumMatch ? Number(rawNumMatch[1]) : 0;
                            if (!isLooseOrWeightProd && !hasExplicitWeightUnit && rawNumVal >= 50) {
                                window.v83ShowHighQtyGuard(prod, rawNumVal, qtyInfo.unitLabel || prodUnitLow || 'pcs');
                                window.vbkPushVoiceLog(part, 'warn', `Qty Guard paused: ${prod.name} × ${rawNumVal}`);
                                v83MicStatus(`⚠️ Confirm ${prod.name} × ${rawNumVal}?`);
                                continue;
                            }
                            const wAdded = v83AddWeightedOrOverrideItem(prod, prod.name, wInfo);
                            if (wAdded) {
                                d.added.push({ id: prod.id, name: wAdded.name, qty: wInfo.qty });
                                addedMessages.push(`✅ ${wAdded.name} ₹${wAdded.subtotal}`);
                                const totalInCart = currentUser.cart.filter(c => String(c.productId) === String(prod.id)).reduce((s, c) => s + Number(c.qty || 0), 0);
                                if (Number(prod.stock || 0) <= 0 || totalInCart > Number(prod.stock || 0)) {
                                    window.showVoiceStockRefillAlert(prod, totalInCart);
                                }
                            } else {
                                const addQ = qtyInfo.qty;
                                if (addQ >= 50 && !wInfo.isWeight && qtyInfo.explicit) {
                                    window.v83ShowHighQtyGuard(prod, addQ, qtyInfo.unitLabel || 'pcs');
                                    window.vbkPushVoiceLog(part, 'warn', `Qty Guard paused: ${prod.name} × ${addQ}`);
                                    v83MicStatus(`⚠️ Confirm ${prod.name} × ${addQ}?`);
                                    continue;
                                }
                                const stock = Number(prod.stock || 0);
                                const curInCart = currentUser.cart.filter(c => String(c.productId) === String(prod.id)).reduce((s, c) => s + Number(c.qty || 0), 0);
                                if (stock <= 0 || (curInCart + addQ) > stock) {
                                    window.showVoiceStockRefillAlert(prod, curInCart + addQ);
                                }
                                window.vbkMergeOrPushCartItem(currentUser.cart, {
                                    productId: prod.id,
                                    name: prod.name,
                                    qty: addQ,
                                    price: Number(prod.ratePerKg || 0) > 0 ? Number(prod.ratePerKg) : Number(prod.sell || 0),
                                    buy: Number(prod.buy || 0),
                                    _baseProductName: prod.name,
                                    _maxStock: stock > 0 ? stock : 0
                                });
                                d.added.push({ id: prod.id, name: prod.name, qty: addQ });
                                addedMessages.push(`✅ ${prod.name} +${addQ}`);
                                window._vbkLastVoiceCartProd = { productId: prod.id, name: prod.name, qty: addQ, at: Date.now() };
                            }
                        }
                    } else if (best && (best.score >= 0.54 || (best.score >= 0.48 && (best.strongHits || 0) >= 1))) {
                        uncertain.push({ part, ranked });
                    } else {
                        // Extract non-stopword product words for manual Unmatched entry
                        const cleanWords = v83Norm(part).split(' ').filter(w => w.length >= 2 && !v83Stop.has(w) && !/^\d/.test(w) && !V83_UNITS_RE.test(w));
                        if (cleanWords.length) {
                            unmatched.push({ raw: part, guessedName: cleanWords.join(' '), qty: qtyInfo.qty, unit: qtyInfo.unitLabel || 'pc' });
                        }
                    }
                }

                if (addedMessages.length) {
                    // Save previous cart snapshot so "Undo" / 3s Undo button restores cleanly!
                    window._vbkVoiceUndoStack.push({ label: addedMessages.join(', '), cart: _preCartSnap, extraCharge: _preExtraSnap });
                    if (window._vbkVoiceUndoStack.length > 12) window._vbkVoiceUndoStack.shift();
                    if (typeof saveUser === 'function') saveUser();
                    if (typeof renderAll === 'function') renderAll();
                    if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                    if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                    const totalNow = typeof getCartTotal === 'function' ? getCartTotal() : 0;
                    const msg = `${addedMessages.join(' | ')} • Total: ₹${totalNow}`;
                    v83MicStatus(msg);
                    if (typeof setBillingAiStatus === 'function') setBillingAiStatus(msg);
                    window.showFsAiUndoToast(`${addedMessages.join(' | ')} — Total ₹${totalNow}`, false);
                    window.vbkUpdateCrossSellHints();
                    window.vbkPushVoiceLog(text, 'added', msg);
                    const readMode = window.vbkGetVoiceReadMode();
                    if (readMode === 'short') {
                        vbkSpeakVoiceCue(addedMessages.map(m => m.replace(/[✅➖➕₹]/g, '')).join(', '), true);
                    } else if (readMode === 'full') {
                        vbkSpeakVoiceCue(`${addedMessages.map(m => m.replace(/[✅➖➕]/g, '')).join(', ')}. ${isTamilOrTanglish ? 'மொத்தம் ' + totalNow + ' ரூபாய்' : 'Total ' + totalNow + ' rupees'}.`, false);
                    }
                }
                uncertain.forEach(x => { v83ShowSuggestions(x.part, x.ranked); window.vbkPushVoiceLog(x.part, 'warn', 'Needs confirm'); });
                unmatched.forEach(u => { v83ShowUnmatchedVoiceCard(u.raw, u.guessedName, u.qty, u.unit); window.vbkPushVoiceLog(u.raw, 'unmatched', u.guessedName); });
                if (!addedMessages.length && !uncertain.length && !unmatched.length) {
                    v83MicStatus(parts.length ? '🟢 Live' : '⚠️ Say product + qty');
                }
                v83UpdateVoiceDiagUi();
            };

            // Full-screen continuous live mic engine: persistent session transcript, safe non-blocking FIFO queue, >2.5s auto-reset watchdog
            const v83Mic = {
                active: false, paused: false, rec: null, token: 0, restart: null, interimTimer: null, watchdog: null,
                recentMap: new Map(), queue: [], queueBusy: false, queueBusySince: 0, queueEpoch: 0,
                sessionTranscript: '', pendingTail: '', lastSpeechAt: 0,
                media: null, stream: null, chunks: [], forceRecorder: false
            };
            function v83MicStatus(t) {
                const el = document.getElementById('fsAiStatusLine');
                if (el) el.textContent = t;
                if (window._vbkVoiceDiag) window._vbkVoiceDiag.status = String(t || '').slice(0, 60);
            }
            function v83ScheduleRestart(delayMs) {
                if (!v83Mic.active || v83Mic.paused || v83Mic.forceRecorder) return;
                clearTimeout(v83Mic.restart);
                const minGap = (typeof window.isVbkAndroidDevice === 'function' && window.isVbkAndroidDevice()) ? 190 : 140;
                v83Mic.restart = setTimeout(() => {
                    v83Mic.restart = null;
                    v83StartMic();
                }, Math.max(minGap, delayMs || minGap));
            }
            function v83DetachRec(recObj) {
                if (!recObj) return;
                try { recObj.onstart = null; recObj.onaudiostart = null; recObj.onsoundstart = null; recObj.onspeechstart = null; recObj.onresult = null; recObj.onerror = null; recObj.onend = null; } catch (_) { }
            }
            function v83ConvertSpokenQtyToProductUnit(qtyVal, spokenUnit, prodUnit) {
                const q = Math.max(0.01, Number(qtyVal) || 1);
                const su = String(spokenUnit || '').toLowerCase();
                const pu = String(prodUnit || '').toLowerCase();
                if (su === 'g' && pu === 'kg') return Number((q / 1000).toFixed(3));
                if (su === 'kg' && pu === 'g') return Number((q * 1000).toFixed(3));
                if (su === 'ml' && (pu === 'l' || pu === 'ltr' || pu === 'litre' || pu === 'liter')) return Number((q / 1000).toFixed(3));
                if ((su === 'l' || su === 'ltr' || su === 'litre' || su === 'liter') && pu === 'ml') return Number((q * 1000).toFixed(3));
                return Number(q.toFixed(3));
            }

            function v83ApplyEdgeVoiceItems(edgeItems, rawTranscript, assistantReply) {
                if (!window.currentUser) return true;
                const d = window._vbkVoiceDiag;
                d.lastSentence = rawTranscript;
                const products = v83GetProducts();
                currentUser.cart = currentUser.cart || [];
                const addedMessages = [];

                for (const it of edgeItems) {
                    if (!it) continue;
                    const pid = it.matched_product_id == null ? '' : String(it.matched_product_id).trim();
                    const spokenName = String(it.spoken_name || '').trim();
                    const rawQty = Math.max(0.01, Number(it.quantity) || 1);
                    const spUnit = String(it.unit || 'pcs').trim();
                    const conf = Number(it.confidence ?? 0.85);
                    const overridePrice = Number(it.override_price || 0);
                    const prod = pid ? products.find(p => String(p.id) === pid) : null;
                    const localW = window.vbkParseSpokenWeightAndOverride(rawTranscript);
                    const effectiveOverride = overridePrice > 0 ? Math.round(overridePrice) : ((edgeItems.length === 1 && localW.overridePrice > 0) ? localW.overridePrice : 0);

                    const edgeMode = v83VoiceBillingMode();
                    if (!prod && String(it.action || 'add').toLowerCase() !== 'remove' && edgeMode === 'vauto') {
                        // VAUTO Edge/Gemini path: non-stock item add panna koodadhu.
                        if (spokenName || localW.cleanName) v83PromptVoiceNotInStock(spokenName || localW.cleanName);
                        continue;
                    }
                    if (String(it.action || 'add').toLowerCase() !== 'remove' && effectiveOverride > 0 && (edgeMode === 'vm' || !prod)) {
                        const weightKgVal = (spUnit.toLowerCase() === 'g' || spUnit.toLowerCase() === 'ml')
                            ? Number((rawQty / 1000).toFixed(3))
                            : rawQty;
                        const wObj = {
                            isWeight: spUnit.toLowerCase() === 'g' || spUnit.toLowerCase() === 'kg',
                            weightKg: weightKgVal,
                            qty: weightKgVal,
                            explicitQty: true,
                            unitLabel: (spUnit.toLowerCase() === 'g' || spUnit.toLowerCase() === 'ml') ? `${rawQty}${spUnit}` : `${rawQty}${spUnit}`,
                            overridePrice: effectiveOverride
                        };
                        const ovRes = v83AddWeightedOrOverrideItem(prod, spokenName || localW.cleanName, wObj);
                        if (ovRes) {
                            d.added.push({ id: prod ? prod.id : 'edge-custom', name: ovRes.name, qty: weightKgVal });
                            addedMessages.push(`✅ ${ovRes.name} ₹${ovRes.subtotal}`);
                            continue;
                        }
                    }

                    if (prod && conf >= 0.66) {
                        const prodUnit = String((typeof getProductUnit === 'function' ? getProductUnit(prod) : prod.unit) || 'pcs').trim();
                        const suLow = spUnit.toLowerCase();
                        const puLow = prodUnit.toLowerCase();
                        const normSpUnit = (puLow === 'kg' && (!suLow || suLow === 'pcs' || suLow === 'pc' || suLow === 'piece' || suLow === 'unit')) ? 'kg' : suLow;
                        const finalQty = v83ConvertSpokenQtyToProductUnit(rawQty, normSpUnit || spUnit, prodUnit);
                        d.identified.push({ id: prod.id, name: prod.name, qty: finalQty, score: conf, source: 'edge' });
                        const idx = currentUser.cart.findIndex(c => String(c.productId) === String(prod.id));
                        if (String(it.action || 'add').toLowerCase() === 'remove') {
                            if (idx >= 0) {
                                const nextQ = Number((Number(currentUser.cart[idx].qty || 0) - finalQty).toFixed(3));
                                if (nextQ <= 0) currentUser.cart.splice(idx, 1);
                                else {
                                    const remItem = currentUser.cart[idx];
                                    remItem.qty = nextQ;
                                    if (!remItem.isOverridePrice && (remItem.isLooseWeight || remItem.customSubtotal) && Number(remItem.price || 0) > 0) {
                                        remItem.customSubtotal = Math.max(1, Math.round(nextQ * Number(remItem.price)));
                                        const wStr = nextQ < 1 ? `${Math.round(nextQ * 1000)}g` : `${nextQ}kg`;
                                        remItem.name = `${prod.name} (${wStr})`;
                                    }
                                }
                                addedMessages.push(`➖ ${prod.name}`);
                            }
                        } else {
                            const isWUnit = normSpUnit === 'g' || normSpUnit === 'kg' || (puLow === 'kg' && rawQty !== Math.floor(rawQty));
                            const kgRate = Number(prod.ratePerKg || 0) > 0 ? Number(prod.ratePerKg) : Number(prod.sell || 0);
                            if (isWUnit && kgRate > 0) {
                                const factor = normSpUnit === 'g' ? Number((rawQty / 1000).toFixed(3)) : rawQty;
                                const wAdded = v83AddWeightedOrOverrideItem(prod, prod.name, {
                                    isWeight: true,
                                    weightKg: factor,
                                    qty: factor,
                                    explicitQty: true,
                                    unitLabel: normSpUnit === 'g' ? `${rawQty}g` : `${rawQty}${normSpUnit || 'kg'}`,
                                    overridePrice: 0
                                });
                                if (wAdded) {
                                    d.added.push({ id: prod.id, name: wAdded.name, qty: factor });
                                    addedMessages.push(`✅ ${wAdded.name} ₹${wAdded.subtotal}`);
                                    continue;
                                }
                            }
                            const stock = Number(prod.stock || 0);
                            const curInCartEdge = currentUser.cart.filter(c => String(c.productId) === String(prod.id)).reduce((s, c) => s + Number(c.qty || 0), 0);
                            if ((stock <= 0 || (curInCartEdge + finalQty) > stock) && typeof window.showVoiceStockRefillAlert === 'function') {
                                window.showVoiceStockRefillAlert(prod, curInCartEdge + finalQty);
                            }
                            window.vbkMergeOrPushCartItem(currentUser.cart, {
                                productId: prod.id,
                                name: prod.name,
                                qty: finalQty,
                                price: Number(prod.ratePerKg || 0) > 0 ? Number(prod.ratePerKg) : Number(prod.sell || 0),
                                buy: Number(prod.buy || 0),
                                _baseProductName: prod.name,
                                _maxStock: stock > 0 ? stock : 0
                            });
                            d.added.push({ id: prod.id, name: prod.name, qty: finalQty });
                            addedMessages.push(`✅ ${prod.name} +${finalQty}`);
                        }
                    } else if (prod && conf >= 0.45) {
                        v83ShowSuggestions(rawTranscript, [{ prod, score: conf }]);
                    } else if (spokenName) {
                        v83ShowUnmatchedVoiceCard(rawTranscript, spokenName, rawQty, spUnit || 'pcs');
                    }
                }

                const cleanReply = String(assistantReply || '').trim();
                if (addedMessages.length) {
                    if (typeof saveUser === 'function') saveUser();
                    if (typeof renderAll === 'function') renderAll();
                    if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                    if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                    const totalNow = typeof getCartTotal === 'function' ? getCartTotal() : 0;
                    const msg = cleanReply
                        ? `✨ ${addedMessages.join(' | ')} • Total: ₹${totalNow} — ${cleanReply}`
                        : `✨ ${addedMessages.join(' | ')} • Total: ₹${totalNow}`;
                    v83MicStatus(msg);
                    if (typeof setBillingAiStatus === 'function') setBillingAiStatus(msg);
                } else if (cleanReply) {
                    v83MicStatus(`💬 ${cleanReply}`);
                    if (typeof setBillingAiStatus === 'function') setBillingAiStatus(`💬 ${cleanReply}`);
                } else if (!edgeItems.length) {
                    v83MicStatus('🟢 Live');
                }
                v83UpdateVoiceDiagUi();
                return true;
            }

            async function v83ProcessSegmentWithEdgeFallback(seg, myEpoch) {
                const low = String(seg || '').toLowerCase();
                if (!seg) return;
                // VM: Edge/Gemini stock-match path-ku pogama, manual peru+qty+rate handler (voice-modes wrap)
                // vazhiya po. Commands (bill/clear/remove...) keezha normal route la pogum.
                if (v83VoiceBillingMode() === 'vm'
                    && !/\b(bill|checkout|clear|empty|cancel|undo|discount|hold|recall|stop mic|podhum|niruthu|remove|minus|delete|vendam|venam|expense|selavu|closing|vandhuruchu|stock add|add stock)\b/i.test(low)) {
                    window.handleBillingVoiceSpoken(seg);
                    return;
                }
                if (window._vbkForceOfflineVoiceOnce || !navigator.onLine ||
                    /\b(stop mic|podhum|exit voice|niruthu|clear|empty|cancel|canel|remove|minus|delete|vendam|venam|beda|vaddu|hatado|hatao|nikalo|kalayu|bill|bil|bell|pill|billu|billa|checkout|online|upi|gpay|phonepe|kadan|kaan|cash|cas|card|undo|discount|hold|recall|selavu|expense|closing|tea set|pooja kit|festival pack|vandhuruchu)\b/i.test(low) ||
                    /(பில்|பில்லு|வேண்டாம்|வேணாம்|நீக்கு|கேன்சல்|ஆன்லைன்|கடன்|கேஷ்|बिल|हटाओ|कैंसल|ബിൽ|വേണ്ട|കളയൂ|ಬಿಲ್ಲು|ಬೇಡ|ತೆಗೆ|బిల్లు|వద్దు)/.test(String(seg || ''))) {
                    window.handleBillingVoiceSpoken(seg);
                    return;
                }
                // Fast Single-Pass Local Accuracy Gate:
                // Only auto-commit when local match is clearly accurate (>= 0.68, or >= 0.58 with >= 0.08 lead over #2)!
                // Borderline/uncertain speech goes to Confirm chips instead of billing the wrong product.
                const splitParts = v83SplitContinuousVoice(seg);
                const allStrongLocal = splitParts.length > 0 && splitParts.every(part => {
                    const wInfo = window.vbkParseSpokenWeightAndOverride(part);
                    // VAUTO override mattum strong illa: stock match illana Edge/local guard prompt kaattum.
                    if (wInfo && wInfo.overridePrice > 0 && v83VoiceBillingMode() === 'vm') return true;
                    const ranked = v83RankProducts((wInfo && wInfo.cleanName) || part);
                    const b = ranked[0], s2 = ranked[1];
                    return Boolean(b && (b.score >= 0.68 || (b.score >= 0.58 && (!s2 || (b.score - s2.score) >= 0.08))));
                });
                if (allStrongLocal) {
                    window.handleBillingVoiceSpoken(seg);
                    return;
                }
                if (window.__v183OfflineVoiceMode || !navigator.onLine) {
                    if (typeof window.__v183HandleOfflineVoiceText === 'function' && window.__v183HandleOfflineVoiceText(seg)) {
                        if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                        v83UpdateVoiceDiagUi();
                        return;
                    }
                }
                const nowMs = Date.now();
                const inEdgeCooldown = window._vbkVoiceEdgeCooldownUntil && nowMs < window._vbkVoiceEdgeCooldownUntil;
                if (!inEdgeCooldown && typeof window._vbkInvokeEdgeAiBilling === 'function' && window.supabaseClient) {
                    const prods = v83GetProducts();
                    if (prods.length) {
                        v83MicStatus('✨ AI...');
                        const edgeRes = await window._vbkInvokeEdgeAiBilling({
                            mode: 'voice',
                            transcript: seg,
                            langHint: 'auto-multilingual',
                            inventory: window._vbkBuildCompactEdgeInventory(prods, 1000)
                        }, 4500);
                        if (myEpoch !== v83Mic.queueEpoch) return;
                        if (edgeRes && edgeRes.ok && Array.isArray(edgeRes.data?.items)) {
                            window._vbkVoiceEdgeCooldownUntil = 0;
                            v83ApplyEdgeVoiceItems(edgeRes.data.items, seg, edgeRes.data?.assistant_reply);
                            return;
                        }
                        // Circuit-break failing/un-deployed Edge calls for 5 min so speech runs at 0ms locally with zero freeze
                        window._vbkVoiceEdgeCooldownUntil = Date.now() + 300000;
                    }
                }
                if (myEpoch !== v83Mic.queueEpoch) return;
                // Secondary AI bridge (BYOK Gemini key if configured) when local confidence was < 0.58 across unfamiliar languages
                if (typeof parseBillingWithGeminiAI === 'function' && typeof executeGeminiBillingActions === 'function') {
                    try {
                        const geminiActs = await Promise.race([
                            parseBillingWithGeminiAI(seg),
                            new Promise(r => setTimeout(() => r(null), 3500))
                        ]);
                        if (myEpoch !== v83Mic.queueEpoch) return;
                        if (Array.isArray(geminiActs) && geminiActs.length) {
                            if (executeGeminiBillingActions(geminiActs, seg)) {
                                if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                                v83UpdateVoiceDiagUi();
                                return;
                            }
                        }
                    } catch (_) { }
                }
                if (myEpoch !== v83Mic.queueEpoch) return;
                // Automatic local fuzzy/phonetic multilingual fallback when offline or AI unavailable/slow
                window.handleBillingVoiceSpoken(seg);
            }

            async function v83DrainQueue() {
                if (v83Mic.queueBusy) {
                    if (v83Mic.queueBusySince && (Date.now() - v83Mic.queueBusySince) > 3600) {
                        v83Mic.queueEpoch++;
                        v83Mic.queueBusy = false;
                        v83Mic.queueBusySince = 0;
                        v83MicStatus('🟢 Live');
                    } else {
                        return;
                    }
                }
                v83Mic.queueBusy = true;
                v83Mic.queueBusySince = Date.now();
                const myEpoch = v83Mic.queueEpoch;
                try {
                    while (v83Mic.queue.length > 0) {
                        if (myEpoch !== v83Mic.queueEpoch) break;
                        v83Mic.queueBusySince = Date.now();
                        const seg = v83Mic.queue.shift();
                        const normKey = seg.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
                        if (!normKey) continue;
                        const now = Date.now();
                        const prevAt = v83Mic.recentMap.get(normKey) || 0;
                        if (now - prevAt < 350) continue; // block duplicate ASR bursts while allowing intentional repeated item quantity merges
                        v83Mic.recentMap.set(normKey, now);
                        if (v83Mic.recentMap.size > 120) {
                            for (const [k, ts] of v83Mic.recentMap) if (now - ts > 6000) v83Mic.recentMap.delete(k);
                        }
                        v83Mic.sessionTranscript = (v83Mic.sessionTranscript ? v83Mic.sessionTranscript + ', ' : '') + seg;
                        window._vbkVoiceDiag.sessionTranscript = v83Mic.sessionTranscript;
                        await v83ProcessSegmentWithEdgeFallback(seg, myEpoch);
                    }
                } finally {
                    if (myEpoch === v83Mic.queueEpoch) {
                        v83Mic.queueBusy = false;
                        v83Mic.queueBusySince = 0;
                    }
                }
            }
            function v83EnqueueSegment(text) {
                const clean = String(text || '').trim();
                if (!clean) return;
                v83Mic.queue.push(clean);
                // Process asynchronously so SpeechRecognition events never freeze!
                Promise.resolve().then(v83DrainQueue);
            }
            window.vbkOfferGeminiKeyOnEdge404 = function (reason, onSaved) {
                if (!navigator.onLine || /offline|no internet/i.test(String(reason || ''))) return false;
                if (window._vbkOfferedKeyOn404) return false;
                window._vbkOfferedKeyOn404 = true;
                const val = window.prompt(
                    'Voice AI service is not ready yet.\n\nPaste your AI key here to activate Voice and Photo AI now (or click Cancel):',
                    ''
                );
                const clean = String(val || '').replace(/[^\x21-\x7E]/g, '').trim();
                if (clean.length >= 15) {
                    try { localStorage.setItem('vbk_gemini_api_key', clean); } catch (_) { }
                    if (window.currentUser) {
                        window.currentUser.geminiApiKey = clean;
                        try { if (typeof saveUser === 'function') saveUser(); } catch (_) { }
                        try { if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.flushUserSync === 'function') window.vbkSupabaseSync.flushUserSync(); } catch (_) { }
                    }
                    if (typeof onSaved === 'function') onSaved(clean);
                    return true;
                }
                return false;
            };

            function v83SetLiveWordsDisplay(text) {
                const msg = String(text || '').trim();
                const lv = document.getElementById('fsAiLiveWords');
                if (lv) lv.textContent = msg;
                const cap = document.getElementById('billingLiveSpokenCaption');
                if (cap) {
                    const span = cap.querySelector('span:last-child');
                    if (span) span.textContent = msg;
                    else cap.textContent = msg;
                }
            }

            async function v83StartRecorderFallback() {
                if (!v83Mic.active || v83Mic.paused || v83Mic.iosVadController) return;
                if (!navigator.onLine) {
                    const msg = '📴 Offline mode — Cloud voice transcription needs internet (or OS Offline Voice Pack). Use Quick Search / Barcode / Loose tab.';
                    v83Mic.active = false;
                    v83Mic.paused = true;
                    window._vbkVoiceDiag.listening = false;
                    v83MicStatus(msg);
                    v83UpdateVoiceDiagUi();
                    return;
                }
                if (typeof window.vbkCreateContinuousAudioMic !== 'function') {
                    const msg = '⚠️ Voice billing requires HTTPS, microphone permission, and a supported browser.';
                    v83Mic.active = false;
                    v83Mic.paused = true;
                    window._vbkVoiceDiag.listening = false;
                    v83MicStatus(msg);
                    v83UpdateVoiceDiagUi();
                    alert(msg);
                    return;
                }
                const curLang = (typeof billingMicLang !== 'undefined' && billingMicLang) ? billingMicLang : 'auto';
                v83Mic.iosVadController = window.vbkCreateContinuousAudioMic({
                    langHint: curLang,
                    targetMode: 'billing',
                    onStatus: (s) => v83MicStatus(s),
                    onLiveMeter: (_lvl, _el, isVoice) => {
                        v83Mic.lastEventAt = Date.now();
                        if (isVoice) {
                            v83Mic.lastSpeechAt = Date.now();
                            v83MicStatus('🎙️ Hearing voice...');
                        }
                    },
                    onHearing: () => {
                        v83Mic.lastEventAt = Date.now();
                        v83Mic.lastSpeechAt = Date.now();
                        v83MicStatus('🟢 Listening');
                    },
                    onRichResult: (txt, edgeItems, assistantReply) => {
                        if (!v83Mic.active || v83Mic.paused || !txt) return;
                        window._vbkVoiceDiag.liveTranscript = txt;
                        v83Mic.sessionTranscript = (v83Mic.sessionTranscript ? v83Mic.sessionTranscript + ', ' : '') + txt;
                        window._vbkVoiceDiag.sessionTranscript = v83Mic.sessionTranscript;
                        v83SetLiveWordsDisplay('🎤 ' + txt);
                        /* Step80 VM: iPhone rich result-um manual name+qty+rate
                           handler vazhiya poganum (non-stock add aaganum).
                           VAUTO rich guard stock-only appadiye. */
                        if (v83VoiceBillingMode() === 'vm') v83EnqueueSegment(txt);
                        else v83ApplyEdgeVoiceItems(edgeItems, txt, assistantReply);
                        v83UpdateVoiceDiagUi();
                    },
                    onTranscript: (txt) => {
                        if (!v83Mic.active || v83Mic.paused || !txt) return;
                        window._vbkVoiceDiag.liveTranscript = txt;
                        v83SetLiveWordsDisplay('🎤 ' + txt);
                        v83EnqueueSegment(txt);
                        v83UpdateVoiceDiagUi();
                    },
                    onAudioFallbackNeeded: (reason) => {
                        v83Mic.iosVadController = null;
                        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
                        if (SR && !v83Mic._triedWebSpeechAfter404 && v83Mic.active && !v83Mic.paused) {
                            v83Mic._triedWebSpeechAfter404 = true;
                            v83Mic.forceRecorder = false;
                            v83MicStatus('🔄 Switching to Browser Voice Recognition...');
                            v83StartMic();
                            return;
                        }
                        if (window.vbkOfferGeminiKeyOnEdge404(reason, () => {
                            if (v83Mic.active && !v83Mic.paused) v83StartRecorderFallback();
                        })) return;
                        // Keep native SR alive on transient fallback errors instead of permanently killing the mic!
                        if (SR && v83Mic.active && !v83Mic.paused) {
                            v83Mic.forceRecorder = false;
                            v83MicStatus('🟡 Sleep — Reconnecting mic...');
                            if (typeof window.setVsmartMicStateBadge === 'function') window.setVsmartMicStateBadge('sleep', 'SLEEP');
                            v83ScheduleRestart(900);
                            return;
                        }
                        v83Mic.active = false;
                        v83Mic.paused = true;
                        window._vbkVoiceDiag.listening = false;
                        if (typeof window.setVsmartMicStateBadge === 'function') window.setVsmartMicStateBadge('off', 'OFF');
                        v83MicStatus(!navigator.onLine
                            ? '📴 Offline mode — Mic transcription needs internet (or OS Offline Voice Pack).'
                            : '⚠️ Voice AI is not ready yet. Please add the AI key in Settings.');
                        v83UpdateVoiceDiagUi();
                    },
                    onError: (msg) => {
                        v83Mic.active = false;
                        v83Mic.paused = true;
                        v83Mic.iosVadController = null;
                        window._vbkVoiceDiag.listening = false;
                        window._vbkVoiceDiag.errors.push(msg);
                        v83MicStatus(msg);
                        v83UpdateVoiceDiagUi();
                        alert(msg);
                    }
                });
                const ok = await v83Mic.iosVadController.start();
                window._vbkVoiceDiag.listening = Boolean(ok);
                v83UpdateVoiceDiagUi();
            }
            function v83StartMic() {
                if (!v83Mic.active || v83Mic.paused || v83Mic.rec || v83Mic.media || v83Mic.iosVadController) return;
                try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (_) { }
                const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
                if (!window.isSecureContext && location.hostname !== '127.0.0.1' && location.hostname !== 'localhost') {
                    const msg = '⚠️ Mic requires HTTPS (Netlify / localhost).';
                    v83Mic.active = false;
                    v83Mic.paused = true;
                    window._vbkVoiceDiag.listening = false;
                    window._vbkVoiceDiag.errors.push(msg);
                    v83MicStatus(msg);
                    v83UpdateVoiceDiagUi();
                    alert(msg);
                    return;
                }
                if (!SR || v83Mic.forceRecorder) { v83StartRecorderFallback(); return; }
                clearTimeout(v83Mic.restart);
                v83Mic.restart = null;
                if (v83Mic.rec) {
                    v83DetachRec(v83Mic.rec);
                    try { v83Mic.rec.abort(); } catch (_) { }
                    v83Mic.rec = null;
                }
                const myToken = ++v83Mic.token;
                const androidMode = typeof window.isVbkAndroidDevice === 'function' && window.isVbkAndroidDevice();
                const iosMode = typeof isVbkIosDevice === 'function' && isVbkIosDevice();
                try {
                    const rec = new SR();
                    v83Mic.rec = rec;
                    const activeMicLang = (typeof billingMicLang !== 'undefined' && billingMicLang) ? billingMicLang : 'auto';
                    const normBcpLang = (l) => (l === 'ta' ? 'ta-IN' : (l === 'en' ? 'en-IN' : l));
                    const userIndianPref = (window.currentUser && currentUser.lang && ['ta-IN', 'hi-IN', 'ml-IN', 'kn-IN'].includes(currentUser.lang)) ? currentUser.lang : '';
                    if (v83Mic._forceEnInFallback) {
                        rec.lang = 'en-IN';
                    } else if (androidMode) {
                        rec.lang = activeMicLang === 'auto' ? (userIndianPref || 'en-IN') : normBcpLang(activeMicLang);
                    } else if (iosMode) {
                        rec.lang = (activeMicLang === 'auto' || activeMicLang === 'tanglish') ? (userIndianPref || 'en-IN') : normBcpLang(activeMicLang);
                    } else {
                        const rawPref = (window.currentUser && currentUser.lang && currentUser.lang !== 'tanglish') ? currentUser.lang : 'en-IN';
                        const userPreferred = normBcpLang(rawPref) || 'en-IN';
                        rec.lang = (activeMicLang === 'auto' || activeMicLang === 'tanglish') ? userPreferred : normBcpLang(activeMicLang);
                    }
                    rec.continuous = !iosMode;
                    rec.interimResults = true;
                    rec.maxAlternatives = iosMode ? 1 : 5;
                    const processedFinals = new Set();
                    const committedSlots = new Map();
                    let lastInterim = '';
                    let lastInterimSlot = -1;
                    let lastInterimAt = 0;
                    let hadRecError = false;
                    v83Mic.hasLiveInterim = false;
                    const normSegKey = (t) => String(t || '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
                    const commitSlotText = (slotIdx, rawTxt) => {
                        const txt = String(rawTxt || '').trim();
                        const k = normSegKey(txt);
                        if (!k || k.length < 2) return;
                        const prevRec = committedSlots.get(slotIdx);
                        if (prevRec && prevRec.key === k) return;
                        // CRITICAL FIX: If the same slot grew after an interim flush (e.g. "milk" -> "milk 7" or "milk 10"):
                        // NEVER drop trailing numbers! Check if delta is a qty/number update and upgrade the cart item cleanly!
                        if (prevRec && k.startsWith(prevRec.key + ' ')) {
                            const prevTokens = prevRec.key.split(' ').filter(Boolean);
                            const nextTokens = k.split(' ').filter(Boolean);
                            const deltaTxt = nextTokens.slice(prevTokens.length).join(' ').trim();
                            committedSlots.set(slotIdx, { key: k, raw: txt });
                            const deltaNumNorm = window.vbkConvertAllLangNumbers(deltaTxt).toLowerCase();
                            const deltaHasWord = deltaNumNorm.split(' ').some(w => w.length >= 2 && !v83Stop.has(w) && !/^\d/.test(w));
                            if (deltaHasWord) {
                                v83EnqueueSegment(deltaTxt);
                            } else {
                                // Bare trailing number/qty (e.g. "7", "10", "500g", "ஏழு") -> send directly so follow-up qty upgrade sets Milk to 7 / 10!
                                const deltaHasQty = /\d/.test(deltaNumNorm) || deltaNumNorm.split(/\s+/).some(w => V83_NUM_WORDS[w] !== undefined);
                                if (deltaHasQty) v83EnqueueSegment(deltaTxt);
                            }
                            return;
                        }
                        committedSlots.set(slotIdx, { key: k, raw: txt });
                        v83EnqueueSegment(txt);
                    };

                    rec.onstart = () => {
                        if (myToken !== v83Mic.token) return;
                        hadRecError = false;
                        v83Mic.hadSuccessOnce = true;
                        v83Mic.permRetryCount = 0;
                        v83Mic.lastEventAt = Date.now();
                        v83Mic.startedOkAt = Date.now();
                        v83Mic.srServiceFailures = 0;
                        window._vbkVoiceDiag.listening = true;
                        v83MicStatus('🟢 Live');
                        if (typeof window.setVsmartMicStateBadge === 'function') window.setVsmartMicStateBadge('live', 'LIVE');
                        v83UpdateVoiceDiagUi();
                    };
                    rec.onaudiostart = () => { if (myToken === v83Mic.token) v83Mic.lastEventAt = Date.now(); };
                    rec.onsoundstart = () => { if (myToken === v83Mic.token) v83Mic.lastEventAt = Date.now(); };
                    rec.onspeechstart = () => { if (myToken === v83Mic.token) { v83Mic.lastEventAt = Date.now(); v83Mic.hadSuccessOnce = true; } };

                    rec.onresult = (ev) => {
                        if (myToken !== v83Mic.token || !v83Mic.active || v83Mic.paused) return;
                        hadRecError = false;
                        v83Mic.lastEventAt = Date.now();
                        v83Mic.lastSpeechAt = Date.now();
                        for (let i = ev.resultIndex; i < ev.results.length; i++) {
                            const res = ev.results[i];
                            const alts = [];
                            for (let a = 0; a < res.length; a++) {
                                const t = (res[a] && res[a].transcript || '').trim();
                                if (t) alts.push(t);
                            }
                            if (!alts.length) continue;
                            let chosen = alts[0];
                            const primaryScore = (window.matchStoreStockItemWithScore(alts[0]) || {}).score || 0;
                            let bestCandScore = primaryScore;
                            for (let a = 1; a < alts.length; a++) {
                                const m = window.matchStoreStockItemWithScore(alts[a]);
                                if (m && m.score >= 0.55 && m.score > bestCandScore + 0.04) {
                                    bestCandScore = m.score;
                                    chosen = alts[a];
                                }
                            }

                            window._vbkVoiceDiag.liveTranscript = chosen;
                            v83SetLiveWordsDisplay('🎤 ' + chosen);

                            /* Step87 noise: final confidence romba kammi + qty/number
                               illana background satham dhaan — cart-ku anuppadha. */
                            const _conf = Number(res[0] && res[0].confidence || 0);
                            if (res.isFinal && _conf > 0 && _conf < 0.3 &&
                                !/\d|one|two|three|four|five|six|seven|eight|nine|ten|oru|rendu|moonu|naalu|anju|kilo|gram|rate|rupees/i.test(chosen)) {
                                continue;
                            }
                            if (!res.isFinal) {
                                lastInterim = chosen;
                                lastInterimSlot = i;
                                v83Mic._goText = chosen; v83Mic._goSlot = i; v83Mic._goCommit = commitSlotText;
                                lastInterimAt = Date.now();
                                v83Mic.hasLiveInterim = true;
                                /* Step85: VM sonna odane cart add — interim-laye
                                   fast commit (final vandha reconcile, double illa). */
                                if (typeof window.vbkVoiceFastInterim === 'function') window.vbkVoiceFastInterim(chosen);
                                clearTimeout(v83Mic.interimTimer);
                                // VM: 350ms pause-la commit (rate illanalum theriyum, final rate update pannum).
                                // VAUTO: 900ms accuracy wait appadiye.
                                const fastDelay = v83VoiceBillingMode() === 'vm' ? 350 : 900;
                                v83Mic.interimTimer = setTimeout(() => {
                                    if (myToken === v83Mic.token && v83Mic.active && !v83Mic.paused && lastInterim) {
                                        const stallTxt = lastInterim;
                                        const stallSlot = lastInterimSlot;
                                        const hasItemWord = v83Norm(stallTxt).split(' ').some(w => w.length >= 2 && !v83Stop.has(w) && !/^\d/.test(w));
                                        lastInterim = '';
                                        lastInterimSlot = -1;
                                        v83Mic.hasLiveInterim = false;
                                        if (hasItemWord) commitSlotText(stallSlot, stallTxt);
                                    }
                                }, fastDelay);
                            } else {
                                const finalKey = i + '::' + chosen.toLowerCase();
                                if (!processedFinals.has(finalKey)) {
                                    processedFinals.add(finalKey);
                                    clearTimeout(v83Mic.interimTimer);
                                    v83Mic._goText = '';
                                    const alreadyCommitted = committedSlots.get(i)?.key || '';
                                    lastInterim = '';
                                    lastInterimSlot = -1;
                                    v83Mic.hasLiveInterim = false;
                                    if (alreadyCommitted !== normSegKey(chosen)) {
                                        commitSlotText(i, chosen);
                                    }
                                    setTimeout(() => {
                                        if (myToken === v83Mic.token && !lastInterim && v83Mic.active && !v83Mic.paused) {
                                            v83SetLiveWordsDisplay('🎤 Listening live...');
                                        }
                                    }, 1600);
                                }
                            }
                        }
                        v83UpdateVoiceDiagUi();
                    };

                    rec.onerror = (ev) => {
                        if (myToken !== v83Mic.token) return;
                        const speechError = ev && ev.error ? ev.error : 'unknown';
                        hadRecError = (speechError !== 'no-speech' && speechError !== 'aborted');
                        clearTimeout(v83Mic.interimTimer);
                        if (!hadRecError && v83Mic.active && !v83Mic.paused && lastInterim) {
                            const salvageTxt = lastInterim;
                            const salvageSlot = lastInterimSlot;
                            const hasWord = v83Norm(salvageTxt).split(' ').some(w => w.length >= 2 && !v83Stop.has(w) && !/^\d/.test(w));
                            if (hasWord) commitSlotText(salvageSlot, salvageTxt);
                        }
                        lastInterim = '';
                        lastInterimSlot = -1;
                        v83DetachRec(rec);
                        if (v83Mic.rec === rec) v83Mic.rec = null;
                        window._vbkVoiceDiag.listening = false;
                        if (speechError !== 'no-speech') window._vbkVoiceDiag.errors.push(speechError);

                        const needThreshold = (speechError === 'service-not-allowed' || speechError === 'language-not-supported') ? 1 : 2;
                        if (!navigator.onLine && speechError === 'network') {
                            // Never kill the mic permanently on a transient internet blip! Auto-resumes immediately when online!
                            v83MicStatus('🟡 Waiting for internet (auto-resumes)');
                            if (typeof window.setVsmartMicStateBadge === 'function') window.setVsmartMicStateBadge('sleep', 'WAIT · NET');
                            v83UpdateVoiceDiagUi();
                            v83ScheduleRestart(1400);
                            return;
                        }
                        if (v83Mic.iosVadController) return;
                        const isElectronApp = typeof window.isVbkElectronApp === 'function' && window.isVbkElectronApp();
                        const canUseBrowserSr = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition) && !isElectronApp;
                        if (speechError === 'service-not-allowed' || (!androidMode && !canUseBrowserSr && (speechError === 'network' || speechError === 'audio-capture' || speechError === 'language-not-supported'))) {
                            v83Mic.srServiceFailures = (v83Mic.srServiceFailures || 0) + 1;
                            // NEVER permanently abandon fast native SpeechRecognition once it has already worked or on Android!
                            // If a desktop browser genuinely rejects service-not-allowed on very first start (!hadSuccessOnce), switch to Audio Recorder AI cleanly.
                            const switchThreshold = (androidMode || v83Mic.hadSuccessOnce) ? 4 : needThreshold;
                            if (v83Mic.srServiceFailures >= switchThreshold) {
                                if (v83Mic._triedWebSpeechAfter404 || androidMode || v83Mic.hadSuccessOnce) {
                                    // Keep native SpeechRecognition cycling seamlessly across brief gaps instead of shutting down!
                                    v83Mic.srServiceFailures = 0;
                                    v83MicStatus('🟢 Live');
                                    if (typeof window.setVsmartMicStateBadge === 'function') window.setVsmartMicStateBadge('live', 'LIVE');
                                    v83ScheduleRestart(30);
                                    return;
                                }
                                v83Mic.forceRecorder = true;
                                v83MicStatus('ℹ️ Switching to Audio Recorder AI mode…');
                                clearTimeout(v83Mic.restart);
                                v83StartRecorderFallback();
                            } else {
                                v83MicStatus('🟢 Live');
                                if (typeof window.setVsmartMicStateBadge === 'function') window.setVsmartMicStateBadge('live', 'LIVE');
                                v83ScheduleRestart(60);
                            }
                        } else if (speechError === 'language-not-supported') {
                            v83Mic.srServiceFailures = (v83Mic.srServiceFailures || 0) + 1;
                            v83Mic._forceEnInFallback = true;
                            v83MicStatus('🔄 Switching mic language to en-IN...');
                            v83ScheduleRestart(60);
                        } else if (speechError === 'network' || speechError === 'audio-capture') {
                            v83Mic.srServiceFailures = (v83Mic.srServiceFailures || 0) + 1;
                            if (!navigator.onLine && speechError === 'network') {
                                if (v83Mic.srServiceFailures >= 2) {
                                    v83Mic.active = false;
                                    v83Mic.paused = true;
                                    clearTimeout(v83Mic.restart);
                                    v83MicStatus('📴 Offline speech pack unavailable in this browser — type or use Offline Barcode / Search');
                                    v83UpdateVoiceDiagUi();
                                    if (typeof window.vbkSyncVoicePauseButtonsUi === 'function') window.vbkSyncVoicePauseButtonsUi();
                                    return;
                                }
                            } else if (navigator.onLine && speechError === 'network' && !androidMode && v83Mic.srServiceFailures >= 2 && typeof v83StartRecorderFallback === 'function') {
                                v83Mic.forceRecorder = true;
                                v83MicStatus('🔄 Switching to Direct Audio AI mic...');
                                clearTimeout(v83Mic.restart);
                                v83StartRecorderFallback();
                                return;
                            } else if (speechError === 'audio-capture' && typeof window.__v183EnsureMicPermission === 'function') {
                                window.__v183EnsureMicPermission(true);
                            }
                            v83MicStatus('🔄 Reconnecting Mic...');
                            const backoff = Math.min(350, 90 + (v83Mic.srServiceFailures * 60));
                            v83ScheduleRestart(backoff);
                        } else if (speechError === 'not-allowed' || speechError === 'permission-denied') {
                            v83Mic.permRetryCount = (v83Mic.permRetryCount || 0) + 1;
                            // On Android WebView/APK, SpeechRecognizer frequently emits spurious not-allowed when restarting after a silence gap!
                            // Only stop permanently when mic permission is genuinely denied and has not worked in this session.
                            if (v83Mic.hadSuccessOnce || v83Mic.permRetryCount <= 2) {
                                v83MicStatus('🔄 Reconnecting Mic...');
                                v83ScheduleRestart(200);
                                return;
                            }
                            if (navigator.permissions && typeof navigator.permissions.query === 'function') {
                                navigator.permissions.query({ name: 'microphone' }).then((pStat) => {
                                    if (!v83Mic.active || myToken !== v83Mic.token) return;
                                    if (pStat && pStat.state === 'granted' && typeof window.vbkCreateIosContinuousMic === 'function') {
                                        v83Mic.forceRecorder = true;
                                        v83MicStatus('🔄 Switching to Direct Audio Mic...');
                                        v83StartRecorderFallback();
                                    } else {
                                        v83Mic.active = false;
                                        v83Mic.paused = true;
                                        clearTimeout(v83Mic.restart);
                                        v83MicStatus('⚠️ Allow Microphone in App/Browser Settings, then tap Resume');
                                        v83UpdateVoiceDiagUi();
                                        if (typeof window.vbkSyncVoicePauseButtonsUi === 'function') window.vbkSyncVoicePauseButtonsUi();
                                    }
                                }).catch(() => {
                                    v83Mic.active = false;
                                    v83Mic.paused = true;
                                    clearTimeout(v83Mic.restart);
                                    v83MicStatus('⚠️ Allow Microphone in App/Browser Settings, then tap Resume');
                                    v83UpdateVoiceDiagUi();
                                    if (typeof window.vbkSyncVoicePauseButtonsUi === 'function') window.vbkSyncVoicePauseButtonsUi();
                                });
                                return;
                            }
                            v83Mic.active = false;
                            v83Mic.paused = true;
                            clearTimeout(v83Mic.restart);
                            v83MicStatus('⚠️ Allow Microphone in App/Browser Settings, then tap Resume');
                            v83UpdateVoiceDiagUi();
                            if (typeof window.vbkSyncVoicePauseButtonsUi === 'function') window.vbkSyncVoicePauseButtonsUi();
                        } else {
                            // Brief pauses (no-speech / aborted) keep LIVE badge steady and instantly re-arm listening!
                            v83MicStatus('🟢 Live');
                            if (typeof window.setVsmartMicStateBadge === 'function') window.setVsmartMicStateBadge('live', 'LIVE');
                            v83UpdateVoiceDiagUi();
                            const delay = 30;
                            v83ScheduleRestart(delay);
                        }
                    };

                    rec.onend = () => {
                        if (myToken !== v83Mic.token || v83Mic.iosVadController) return;
                        v83Mic.lastEventAt = Date.now();
                        clearTimeout(v83Mic.interimTimer);
                        v83DetachRec(rec);
                        if (v83Mic.rec === rec) v83Mic.rec = null;
                        window._vbkVoiceDiag.listening = false;
                        // Commit trailing interim only on clean end without error, after user pause, and if not already committed
                        if (!hadRecError && v83Mic.active && !v83Mic.paused && lastInterim && lastInterim.length >= 3 && (Date.now() - lastInterimAt >= 260)) {
                            const endTxt = lastInterim;
                            const endSlot = lastInterimSlot;
                            lastInterim = ''; lastInterimSlot = -1;
                            const hasWord = v83Norm(endTxt).split(' ').some(w => w.length >= 2 && !v83Stop.has(w) && !/^\d/.test(w));
                            if (hasWord) commitSlotText(endSlot, endTxt);
                        } else {
                            lastInterim = ''; lastInterimSlot = -1;
                        }
                        if (v83Mic.active && !v83Mic.paused && !v83Mic.forceRecorder) {
                            v83ScheduleRestart(30);
                        } else if (!v83Mic.active) {
                            v83MicStatus('⏹️ Stopped');
                            v83UpdateVoiceDiagUi();
                        }
                    };

                    v83Mic.lastEventAt = Date.now();
                    v83Mic.startedOkAt = 0;
                    rec.start();
                } catch (err) {
                    v83Mic.rec = null;
                    window._vbkVoiceDiag.listening = false;
                    const errName = err && err.name ? String(err.name) : '';
                    // InvalidStateError happens when Chrome hasn't finished tearing down the previous session — just retry smoothly!
                    if (androidMode || v83Mic.hadSuccessOnce || errName === 'InvalidStateError') {
                        v83ScheduleRestart(30);
                    } else {
                        v83Mic.srServiceFailures = (v83Mic.srServiceFailures || 0) + 1;
                        if (v83Mic.srServiceFailures >= 3) {
                            v83Mic.forceRecorder = true;
                            v83StartRecorderFallback();
                        } else {
                            v83ScheduleRestart(30);
                        }
                    }
                }
            }
            window.vbkExposeVoiceDebug = () => ({ mic: v83Mic, diag: window._vbkVoiceDiag });
            window.toggleFsAiMicLangV83 = function () {
                const cycle = ['auto', 'en-IN', 'ta-IN', 'hi-IN', 'ml-IN', 'kn-IN', 'te-IN'];
                const cur = (typeof billingMicLang !== 'undefined' && billingMicLang) ? billingMicLang : 'auto';
                const idx = cycle.indexOf(cur);
                const next = cycle[(idx + 1) % cycle.length];
                if (typeof setBillingMicLang === 'function') setBillingMicLang(next);
                else window.billingMicLang = next;
            };
            window._v83RestartMicForLang = function () {
                if (v83Mic.iosVadController && v83Mic.iosVadController.isLive) { const l = (typeof billingMicLang !== 'undefined' && billingMicLang) || 'auto'; v83Mic.iosVadController.setLang(l); return l; } // mic stays on, only the connection changes
                const cur = (typeof billingMicLang !== 'undefined' && billingMicLang) ? billingMicLang : 'auto';
                if (window._vbkSuppressLangRestart) return cur;
                if (v83Mic.active && !v83Mic.paused) {
                    if (v83Mic.iosVadController) {
                        const wasIos = typeof isVbkIosDevice === 'function' && isVbkIosDevice();
                        try { v83Mic.iosVadController.stop(); } catch (_) { }
                        v83Mic.iosVadController = null;
                        if (wasIos) window.openFullBillingAiV62();
                        else v83StartRecorderFallback();
                    } else if (cur !== 'en-IN' && typeof isVbkIosDevice === 'function' && isVbkIosDevice()) {
                        // iPhone: non-English goes through the AI recorder
                        clearTimeout(v83Mic.restart); v83Mic.restart = null;
                        if (v83Mic.rec) { v83DetachRec(v83Mic.rec); try { v83Mic.rec.abort(); } catch (_) { } v83Mic.rec = null; }
                        window.openFullBillingAiV62();
                    } else if (!v83Mic.forceRecorder) {
                        if (v83Mic.rec) { v83DetachRec(v83Mic.rec); try { v83Mic.rec.abort(); } catch (_) { } v83Mic.rec = null; }
                        v83ScheduleRestart(30);
                    }
                }
                return cur;
            };
            if (!window._vbkVoiceVisListenerAdded) {
                window._vbkVoiceVisListenerAdded = true;
                const vbkHandleBgMic = () => {
                    if (document.hidden) {
                        if (v83Mic.active && !v83Mic.paused) {
                            v83Mic._autoBgPaused = true;
                            try {
                                if (v83Mic.iosVadController && typeof v83Mic.iosVadController.pause === 'function') v83Mic.iosVadController.pause();
                                if (v83Mic.rec) { v83DetachRec(v83Mic.rec); try { v83Mic.rec.abort(); } catch (_) { } v83Mic.rec = null; }
                                if (v83Mic.media && v83Mic.media.state !== 'inactive') { try { v83Mic.media.stop(); } catch (_) { } }
                            } catch (_) { }
                        }
                        return;
                    }
                    // Returned from background / phone call / other app -> wake audio session & restart live mic cleanly!
                    if (v83Mic.active && (!v83Mic.paused || v83Mic._autoBgPaused)) {
                        v83Mic._autoBgPaused = false;
                        v83Mic.paused = false;
                        if (typeof window.vbkUnlockVoiceAudioSession === 'function') window.vbkUnlockVoiceAudioSession();
                        if (v83Mic.iosVadController && typeof v83Mic.iosVadController.resume === 'function') {
                            v83Mic.iosVadController.resume();
                        } else if (!v83Mic.rec && !v83Mic.media) {
                            if (v83Mic.forceRecorder) v83StartRecorderFallback();
                            else v83StartMic();
                        }
                        if (typeof window.vbkSyncVoicePauseButtonsUi === 'function') window.vbkSyncVoicePauseButtonsUi();
                    }
                };
                document.addEventListener('visibilitychange', vbkHandleBgMic);
                window.addEventListener('focus', () => {
                    if (!document.hidden && v83Mic.active && !v83Mic.paused) {
                        if (typeof window.vbkUnlockVoiceAudioSession === 'function') window.vbkUnlockVoiceAudioSession();
                        if (!v83Mic.iosVadController && !v83Mic.rec && !v83Mic.media && !v83Mic.restart) {
                            if (v83Mic.forceRecorder) v83StartRecorderFallback();
                            else v83StartMic();
                        }
                    }
                });
                window.addEventListener('pageshow', (ev) => {
                    if (ev && ev.persisted && v83Mic.active && !v83Mic.paused) {
                        v83Mic._autoBgPaused = true;
                        vbkHandleBgMic();
                    }
                });
                window.addEventListener('online', () => {
                    if (v83Mic.active && !v83Mic.paused && !v83Mic.iosVadController) {
                        v83Mic.srServiceFailures = 0;
                        if (typeof window.setVsmartMicStateBadge === 'function') window.setVsmartMicStateBadge('live', 'LIVE');
                        v83MicStatus('🟢 Live');
                        if (!v83Mic.rec) v83ScheduleRestart(60);
                    }
                });
            }

            window.vbkSyncVoicePauseButtonsUi = function () {
                const paused = Boolean(v83Mic.paused);
                const hdrBtn = document.getElementById('fsAiMicPauseHeaderBtn');
                if (hdrBtn) {
                    hdrBtn.textContent = paused ? '▶ Resume' : '⏸ Pause';
                    hdrBtn.className = paused
                        ? 'px-2.5 py-1.5 rounded-xl bg-emerald-400 text-slate-950 font-black text-[11px] whitespace-nowrap shadow active:scale-95 transition'
                        : 'px-2.5 py-1.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/55 text-amber-200 font-black text-[11px] whitespace-nowrap active:scale-95 transition';
                }
                const inlinePause = document.getElementById('btnBillingAiPause');
                if (inlinePause) {
                    inlinePause.classList.toggle('hidden', !v83Mic.active);
                    inlinePause.textContent = paused ? '▶ Resume' : '⏸ Pause';
                    inlinePause.className = (!v83Mic.active ? 'hidden ' : '') + (paused
                        ? 'px-3 py-1.5 rounded-full bg-emerald-400 text-slate-950 font-black text-xs shadow transition active:scale-95'
                        : 'px-3 py-1.5 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-200 font-black text-xs transition active:scale-95');
                }
                if (typeof window.setVsmartMicStateBadge === 'function') window.setVsmartMicStateBadge(paused ? 'paused' : 'live', paused ? 'PAUSED' : 'LIVE');
                const orbIc = document.getElementById('fsAiMicOrbIcon');
                if (orbIc) orbIc.textContent = paused ? '⏸️' : '🎙️';
                const wRow = document.getElementById('fsAiWaveRow');
                if (wRow) wRow.classList.toggle('hidden', paused);
            };
            window.openFullBillingAiV62 = async function () {
                try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (_) { }
                if (typeof window.__v183EnsureMicPermission === 'function') await window.__v183EnsureMicPermission(false);
                if (typeof window.vbkUnlockVoiceAudioSession === 'function') window.vbkUnlockVoiceAudioSession();
                if (typeof window.vbkReleaseAllActiveMics === 'function') window.vbkReleaseAllActiveMics('billing');
                if (typeof stopBillingAi === 'function') { try { stopBillingAi(); } catch (_) { } }
                clearTimeout(v83Mic.restart); v83Mic.restart = null;
                if (v83Mic.rec) { v83DetachRec(v83Mic.rec); try { v83Mic.rec.abort(); } catch (_) { } v83Mic.rec = null; }
                v83Mic.token++;
                v83Mic.active = true; v83Mic.paused = false; v83Mic.forceRecorder = false; v83Mic.srServiceFailures = 0; v83Mic.hadSuccessOnce = false; v83Mic.permRetryCount = 0;
                window._vbkVoiceEdgeCooldownUntil = 0;
                if (typeof window.setFsAiMobileTab === 'function') window.setFsAiMobileTab('cart');
                window._vbkLastVoiceCartProd = null;
                v83Mic.queue = []; v83Mic.queueBusy = false; v83Mic.queueBusySince = 0; v83Mic.queueEpoch++; v83Mic.lastEventAt = Date.now(); v83Mic.startedOkAt = 0;
                v83Mic.recentMap.clear(); v83Mic.sessionTranscript = '';
                window._vbkVoiceDiag = { status: 'live', listening: false, liveTranscript: '', lastSentence: '', sessionTranscript: '', identified: [], added: [], unmatched: [], errors: [] };
                const curLang = (typeof billingMicLang !== 'undefined' && billingMicLang) ? billingMicLang : 'auto';
                if (typeof window.billingMicLang === 'undefined' || !billingMicLang) window.billingMicLang = 'auto';
                if (typeof setBillingMicLang === 'function') {
                    // Refresh pill active styles across modal + card without recursively starting/restarting mic
                    const prevActive = billingAiActive;
                    billingAiActive = false;
                    window._vbkSuppressLangRestart = true;
                    try { setBillingMicLang(curLang); } finally { window._vbkSuppressLangRestart = false; }
                    billingAiActive = prevActive;
                }
                document.getElementById('vbkFullBillingAiModal')?.classList.remove('hidden');
                if (typeof window.closeFsAiStocksDrawer === 'function') window.closeFsAiStocksDrawer();
                if (typeof window.toggleFsAiQuickAddPanel === 'function') window.toggleFsAiQuickAddPanel(false);
                if (typeof window.vbkSyncVoicePauseButtonsUi === 'function') window.vbkSyncVoicePauseButtonsUi();
                v83SetLiveWordsDisplay('🎤 Speak now — words appear live below (EN, தமிழ், हिन्दी, മലയാളം, ಕನ್ನಡ)...');
                const notifs = document.getElementById('fsAiSideNotifs'); if (notifs) notifs.innerHTML = '';
                if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                if (!stockWrapHiddenCheck()) window.renderFsAiLeftStockBrowser();

                // On iPhone/iPad AND Electron Desktop (.exe has no Google WebSpeech key), run continuous MediaStream VAD + Audio AI loop
                const hasMediaMicApi = Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');
                let handledIosEngine = false;
                const vbkIosDev = typeof isVbkIosDevice === 'function' && isVbkIosDevice();
                // iPhone: live mic everywhere; Safari dictation only while live is failing.
                const vbkIosNativeLive = vbkIosDev && window._vbkLiveFailed && Boolean(window.webkitSpeechRecognition) && navigator.standalone !== true && !window.matchMedia('(display-mode: standalone)').matches;
                const useContinuousAudioMic = (vbkIosDev && !vbkIosNativeLive) || (typeof window.isVbkElectronApp === 'function' && window.isVbkElectronApp());
                if (hasMediaMicApi && useContinuousAudioMic && typeof window.vbkCreateIosContinuousMic === 'function') {
                    handledIosEngine = true;
                    if (v83Mic.iosVadController) { try { v83Mic.iosVadController.stop(); } catch (_) { } v83Mic.iosVadController = null; }
                    let _lastAudioPhraseKey = '';
                    let _lastAudioPhraseAt = 0;
                    const allowAudioPhrase = (rawTxt) => {
                        const t = String(rawTxt || '').trim();
                        if (!t || !/[\p{L}]/u.test(t)) return false;
                        const k = t.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
                        if (!k || k.length < 2) return false;
                        const now = Date.now();
                        if (k === _lastAudioPhraseKey && (now - _lastAudioPhraseAt) < 3500) return false;
                        _lastAudioPhraseKey = k;
                        _lastAudioPhraseAt = now;
                        return true;
                    };
                    let vbkUseLive = vbkIosDev && !window._vbkLiveFailed && typeof window.vbkCreateLiveMic === 'function'; // iPhone: live words, old recorder if it fails
                    let vbkCapSeq = 0;
                    const vbkCaption = async (t) => {
                        const n = ++vbkCapSeq, out = t; // shown at once, no translation step
                        if (n === vbkCapSeq) v83SetLiveWordsDisplay('🎤 ' + out);
                    };
                    const vbkMicOpts = {
                        onInterim: (t) => { if (v83Mic.active && !v83Mic.paused) { v83Mic.lastEventAt = Date.now(); vbkCaption(t); if (typeof window.vbkVoiceFastInterim === 'function') window.vbkVoiceFastInterim(t); } },
                        langHint: curLang,
                        targetMode: 'billing',
                        onStatus: (s) => v83MicStatus(s),
                        onLiveMeter: (_lvl, _el, isVoice) => {
                            v83Mic.lastEventAt = Date.now();
                            const meterEl = document.getElementById('fsAiMicMeterBar');
                            if (meterEl) {
                                const pct = Math.round(Math.max(0.04, Math.min(1, _lvl || 0)) * 100);
                                meterEl.style.width = `${pct}%`;
                            }
                            if (isVoice) {
                                v83Mic.lastSpeechAt = Date.now();
                                v83MicStatus('🎙️ Hearing voice...');
                            }
                        },
                        onHearing: () => {
                            v83Mic.lastEventAt = Date.now();
                            v83Mic.lastSpeechAt = Date.now();
                            v83MicStatus('🟢 Listening');
                        },
                        onRichResult: (txt, edgeItems, assistantReply) => {
                            if (!v83Mic.active || v83Mic.paused || !allowAudioPhrase(txt)) return;
                            window._vbkVoiceDiag.liveTranscript = txt;
                            v83SetLiveWordsDisplay('🎤 ' + txt);
                            v83Mic.sessionTranscript = (v83Mic.sessionTranscript ? v83Mic.sessionTranscript + ', ' : '') + txt;
                            window._vbkVoiceDiag.sessionTranscript = v83Mic.sessionTranscript;
                            /* Step85: VM rich result-um manual handler vazhiya dhaan
                               (munnaadi edge stock-match-ku poi slow / add aagala).
                               Interim fast-add already irundha reconcile double illa. */
                            if (v83VoiceBillingMode() === 'vm') v83EnqueueSegment(txt);
                            else v83ApplyEdgeVoiceItems(edgeItems, txt, assistantReply);
                            v83UpdateVoiceDiagUi();
                        },
                        onTranscript: (txt) => {
                            if (!v83Mic.active || v83Mic.paused || !allowAudioPhrase(txt)) return;
                            window._vbkVoiceDiag.liveTranscript = txt;
                            vbkCaption(txt);
                            v83EnqueueSegment(txt);
                            v83UpdateVoiceDiagUi();
                        },
                        onError: (msg) => {
                            if (vbkUseLive) { // live failed: switch to the old recorder
                                vbkUseLive = false; window._vbkLiveFailed = true; setTimeout(() => { window._vbkLiveFailed = false; }, 20000);
                                console.warn(msg); window._vbkVoiceDiag.errors.push(msg);
                                if (!v83Mic.active || v83Mic.paused) { v83Mic.iosVadController = null; return; }
                                v83Mic.iosVadController = window.vbkCreateIosContinuousMic(vbkMicOpts);
                                v83Mic.iosVadController.start();
                                return;
                            }
                            v83Mic.active = false;
                            v83Mic.paused = true;
                            window._vbkVoiceDiag.listening = false;
                            window._vbkVoiceDiag.errors.push(msg);
                            v83MicStatus(msg);
                            v83UpdateVoiceDiagUi();
                            alert(msg);
                        },
                        onAudioFallbackNeeded: () => {
                            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
                            if (SR && v83Mic.active && !v83Mic.paused) {
                                v83Mic.iosVadController = null;
                                v83MicStatus('🔄 Switching to iPhone Safari Dictation...');
                                v83StartMic();
                            } else if (v83Mic.active) {
                                const msg = `⚠️ ${window._lastIosAudioErr || 'Voice AI backend unavailable — deploy vbk-ai-billing or add Gemini key in Settings.'}`;
                                v83Mic.active = false;
                                v83Mic.paused = true;
                                v83Mic.iosVadController = null;
                                window._vbkVoiceDiag.listening = false;
                                v83MicStatus(msg);
                                v83UpdateVoiceDiagUi();
                            }
                        }
                    };
                    v83Mic.iosVadController = (vbkUseLive ? window.vbkCreateLiveMic : window.vbkCreateIosContinuousMic)(vbkMicOpts);
                    const ok = await v83Mic.iosVadController.start();
                    window._vbkVoiceDiag.listening = Boolean(ok);
                    v83UpdateVoiceDiagUi();
                } else {
                    v83StartMic();
                }
                clearInterval(v83Mic.watchdog);
                const isAndroid = typeof window.isVbkAndroidDevice === 'function' && window.isVbkAndroidDevice();
                v83Mic.watchdog = setInterval(() => {
                    const modal = document.getElementById('vbkFullBillingAiModal');
                    if (!modal || modal.classList.contains('hidden')) { clearInterval(v83Mic.watchdog); v83Mic.watchdog = null; return; }
                    // 1) Auto-recover rapidly if AI understanding / processing stalls > 2.2s
                    if (v83Mic.queueBusy && v83Mic.queueBusySince && (Date.now() - v83Mic.queueBusySince) > 2200) {
                        v83Mic.queueEpoch++;
                        v83Mic.queueBusy = false;
                        v83Mic.queueBusySince = 0;
                        v83MicStatus('🟢 Live');
                        if (v83Mic.queue.length > 0) v83DrainQueue();
                    }
                    // 2) NON-STOP CONTINUOUS MIC (zero premature abort on normal counter pauses!):
                    //    - Never abort a healthy listening socket just because the shopkeeper paused 10-20s between customers!
                    //    - Recycle silently only if genuinely frozen (>55s zero events), onstart hung (>6.5s), frozen interim (>4.5s), or every 10 min!
                    if (v83Mic.active && !v83Mic.paused && !v83Mic.forceRecorder && v83Mic.rec) {
                        const nowMs = Date.now();
                        const ageSinceStart = v83Mic.startedOkAt ? (nowMs - v83Mic.startedOkAt) : 0;
                        const idleMs = v83Mic.lastEventAt ? (nowMs - v83Mic.lastEventAt) : 0;
                        const recycleFor10Min = ageSinceStart > 600000 && !v83Mic.hasLiveInterim;
                        const deadSocketIdle = 20000;
                        if (recycleFor10Min
                            || (!v83Mic.startedOkAt && idleMs > 3000)
                            || (v83Mic.hasLiveInterim && idleMs > 4500)
                            || (idleMs > deadSocketIdle && !v83Mic.hasLiveInterim)) {
                            v83Mic.hasLiveInterim = false;
                            v83DetachRec(v83Mic.rec);
                            try { v83Mic.rec.abort(); } catch (_) { }
                            v83Mic.rec = null;
                            v83Mic.startedOkAt = 0;
                            v83Mic.lastEventAt = nowMs;
                            v83Mic.srServiceFailures = 0;
                            v83MicStatus('🟢 Live');
                            if (typeof window.setVsmartMicStateBadge === 'function') window.setVsmartMicStateBadge('live', 'LIVE');
                            v83ScheduleRestart(isAndroid ? 80 : 60);
                            return;
                        }
                    }
                    if (v83Mic.active && !v83Mic.paused && v83Mic.iosVadController && typeof v83Mic.iosVadController.isRunning === 'function' && !v83Mic.iosVadController.isRunning()) {
                        try { v83Mic.iosVadController.start(); } catch (_) { }
                    }
                    if (v83Mic.active && !v83Mic.paused && !v83Mic.rec && !v83Mic.media && !v83Mic.iosVadController && !v83Mic.restart) {
                        v83StartMic();
                    }
                }, 700);
            };
            window.stopFullBillingAiV62 = function () {
                v83Mic.active = false; v83Mic.paused = false; v83Mic.token++; v83Mic.queueEpoch++;
                v83Mic.queueBusy = false; v83Mic.queueBusySince = 0; v83Mic.queue = [];
                clearTimeout(v83Mic.restart); v83Mic.restart = null;
                clearTimeout(v83Mic.interimTimer); v83Mic.interimTimer = null;
                clearInterval(v83Mic.watchdog); v83Mic.watchdog = null;
                window._vbkVoiceDiag.listening = false;
                window._vbkVoiceDiag.status = 'stopped';
                if (v83Mic.iosVadController) { try { v83Mic.iosVadController.stop(); } catch (_) { } v83Mic.iosVadController = null; }
                if (v83Mic.rec) { v83DetachRec(v83Mic.rec); try { v83Mic.rec.abort(); } catch (_) { } v83Mic.rec = null; }
                if (v83Mic.media && v83Mic.media.state !== 'inactive') { try { v83Mic.media.stop(); } catch (_) { } }
                try { v83Mic.stream?.getTracks().forEach(t => t.stop()); } catch (_) { }
                v83Mic.stream = null; v83Mic.media = null;
                v83UpdateVoiceDiagUi();
                if (typeof window.vbkSyncVoicePauseButtonsUi === 'function') window.vbkSyncVoicePauseButtonsUi();
                if (typeof window.setVsmartMicStateBadge === 'function') window.setVsmartMicStateBadge('off', 'OFF');
                document.getElementById('vbkFullBillingAiModal')?.classList.add('hidden');
                if (typeof renderAll === 'function') renderAll();
            };
            window.addEventListener('beforeunload', () => {
                try { window.stopFullBillingAiV62(); } catch (_) { }
                try { if (typeof window.stopVbkBarcodeCameraOnly === 'function') window.stopVbkBarcodeCameraOnly(); } catch (_) { }
                try { if (typeof window.stopFullPhotoLiveScanV73 === 'function') window.stopFullPhotoLiveScanV73(); } catch (_) { }
            });
            window.vbkWakeMicInstantly = function () {
                if (!window.currentUser) return;
                clearTimeout(v83Mic.restart); v83Mic.restart = null;
                clearTimeout(v83Mic.interimTimer); v83Mic.interimTimer = null;
                v83Mic.queueEpoch++; v83Mic.queueBusy = false; v83Mic.queueBusySince = 0;
                v83Mic.srServiceFailures = 0;
                v83Mic.active = true;
                v83Mic.paused = false;
                v83Mic._autoBgPaused = false;
                const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
                if (SR && !(typeof window.isVbkElectronApp === 'function' && window.isVbkElectronApp())) {
                    v83Mic.forceRecorder = false;
                }
                if (typeof window.vbkUnlockVoiceAudioSession === 'function') window.vbkUnlockVoiceAudioSession();
                if (typeof window.vbkSyncVoicePauseButtonsUi === 'function') window.vbkSyncVoicePauseButtonsUi();
                if (typeof window.setVsmartMicStateBadge === 'function') window.setVsmartMicStateBadge('live', 'LIVE');
                v83Mic.lastEventAt = Date.now();
                v83MicStatus('🟢 Live — Awake & Listening');
                if (v83Mic.iosVadController && typeof v83Mic.iosVadController.resume === 'function') {
                    try { v83Mic.iosVadController.resume(); } catch (_) { }
                    return;
                }
                if (v83Mic.rec) { v83DetachRec(v83Mic.rec); try { v83Mic.rec.abort(); } catch (_) { } v83Mic.rec = null; }
                if (v83Mic.forceRecorder) v83StartRecorderFallback();
                else v83StartMic();
            };
            /* Step77 GO: product solite mudinju — current words odane process.
               Same slot final/timer apram vandhalum commitSlot dedupe pannum,
               double add aagadhu. Mic break aagadhu, observe continue. */
            window.vbkVoiceGoFlush = function () {
                const txt = String(v83Mic._goText || '').trim();
                if (!txt || typeof v83Mic._goCommit !== 'function') return '';
                v83Mic._goText = '';
                v83Mic._goCommit(v83Mic._goSlot, txt);
                return txt;
            };
            window.toggleFsAiMicPauseV62 = function () {
                if (!v83Mic.active) {
                    if (v83Mic.iosVadController && typeof v83Mic.iosVadController.isRunning === 'function' && v83Mic.iosVadController.isRunning()) {
                        v83Mic.active = true;
                    } else {
                        if (typeof window.openFullBillingAiV62 === 'function') window.openFullBillingAiV62();
                        return;
                    }
                }
                v83Mic.paused = !v83Mic.paused;
                v83Mic._autoBgPaused = false;
                if (typeof window.vbkSyncVoicePauseButtonsUi === 'function') window.vbkSyncVoicePauseButtonsUi();
                if (v83Mic.iosVadController) {
                    if (v83Mic.paused) {
                        v83Mic.iosVadController.pause();
                        v83MicStatus('⏸️ Mic paused — talk freely, tap Resume to continue billing');
                    } else {
                        if (typeof window.vbkUnlockVoiceAudioSession === 'function') window.vbkUnlockVoiceAudioSession();
                        v83Mic.iosVadController.resume();
                        v83MicStatus('🟢 Mic resumed — listening...');
                    }
                    return;
                }
                if (v83Mic.paused) {
                    clearTimeout(v83Mic.restart); v83Mic.restart = null;
                    clearTimeout(v83Mic.interimTimer); v83Mic.interimTimer = null;
                    if (v83Mic.rec) { v83DetachRec(v83Mic.rec); try { v83Mic.rec.abort(); } catch (_) { } v83Mic.rec = null; }
                    if (v83Mic.media && v83Mic.media.state !== 'inactive') { try { v83Mic.media.stop(); } catch (_) { } v83Mic.media = null; }
                    try { v83Mic.stream?.getTracks().forEach(t => t.stop()); v83Mic.stream = null; } catch (_) { }
                    window._vbkVoiceDiag.listening = false;
                    v83MicStatus('⏸️ Mic paused — tap ▶ Resume when ready');
                } else {
                    // Instant zero-lag wake & continuous re-arm on Resume!
                    v83Mic.active = true;
                    v83Mic.paused = true;
                    window.vbkWakeMicInstantly();
                }
            };
            window.toggleBillingAiStart = function () { window.openFullBillingAiV62(); };
        })();
    