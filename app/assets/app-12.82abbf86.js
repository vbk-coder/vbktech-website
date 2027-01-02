
        (function () {
            /* =========================================================================
               HELPER: TOP NOTIFICATION TOAST + OPTIONAL BROWSER NOTIFICATION
               ========================================================================= */
            let _v54ToastTimer = null;
            window.showVbkPayNotification = function (title, body, isSuccess) {
                const el = document.getElementById('vbkPayNotifToast');
                if (el) {
                    el.className = isSuccess
                        ? 'fixed top-4 left-1/2 -translate-x-1/2 z-[120] w-[92%] max-w-sm px-4 py-3 rounded-2xl shadow-2xl border-2 border-emerald-400 bg-emerald-950/95 text-emerald-100 flex items-center gap-3 text-xs font-extrabold vbk-top-toast'
                        : 'fixed top-4 left-1/2 -translate-x-1/2 z-[120] w-[92%] max-w-sm px-4 py-3 rounded-2xl shadow-2xl border-2 border-rose-500 bg-rose-950/95 text-rose-100 flex items-center gap-3 text-xs font-extrabold vbk-top-toast';
                    el.innerHTML = `<span class="text-xl shrink-0">${isSuccess ? '✅' : '❌'}</span><div class="min-w-0"><div class="font-black text-xs">${title}</div><div class="text-[11px] opacity-90 truncate">${body}</div></div>`;
                    el.classList.remove('hidden');
                    clearTimeout(_v54ToastTimer);
                    _v54ToastTimer = setTimeout(() => el.classList.add('hidden'), 3800);
                }
                try {
                    if ('Notification' in window && Notification.permission === 'granted') {
                        new Notification(title, { body });
                    }
                } catch (e) { }
            };

            /* =========================================================================
               UPGRADE 1: UPI VERIFICATION MODAL (PAID GREEN STAMP / NOT PAID RED STAMP)
               ========================================================================= */
            const _origCheckoutBeforeV54 = window.checkoutBill;
            let _upiCheckoutPending = false;

            // Single source of truth for every UPI QR: the SAVED
            // currentUser.shopUpiId. (Previously this read masterUpiId /
            // vbk_master_upi_id, which nothing ever saves, ignored shopUpiId,
            // and fell back to a hardcoded UPI ID = wrong account.)
            function getShopUpiIdForQr() {
                const saved = (window.currentUser && currentUser.shopUpiId) || '';
                const upi = String(saved).trim();
                return upi.includes('@') ? upi : '';
            }
            window.vbkGetShopUpiId = getShopUpiIdForQr;

            function openUpiVerificationModal() {
                if (!window.currentUser || !currentUser.cart || !currentUser.cart.length) {
                    return alert('Cart is empty');
                }
                const total = typeof getCartTotal === 'function' ? getCartTotal() : 0;
                const upiId = getShopUpiIdForQr();
                const shopName = (currentUser.shopName || 'VBK Store').trim();
                const customQrImg = (currentUser && currentUser.masterBankQrImg) || '';
                if (!upiId && !customQrImg) {
                    // No saved UPI ID and no uploaded bank QR: show NO QR at
                    // all rather than a QR paying some hardcoded account.
                    _upiCheckoutPending = false;
                    return alert('⚠️ Please set your UPI ID!\n\nSave your Shop UPI ID (e.g. myshop@okicici) in About → Bank QR & Master UPI Settings, then make the UPI bill. Your cart is safe.');
                }
                _upiCheckoutPending = true;

                document.getElementById('upiVerShopName').textContent = shopName;
                document.getElementById('upiVerAmount').textContent = `₹${total.toLocaleString('en-IN')}`;
                document.getElementById('upiVerIdText').textContent = upiId
                    ? `UPI ID: ${upiId}`
                    : '🏦 Bank QR — Please set your UPI ID (About → Bank QR & Master UPI Settings)';
                document.getElementById('upiVerRefInput').value = '';
                const qrImgEl = document.getElementById('upiVerQrImg');
                if (customQrImg) {
                    qrImgEl.src = customQrImg;
                } else {
                    const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(shopName)}&am=${total}&cu=INR&tn=${encodeURIComponent('VBK Bill')}`;
                    qrImgEl.src = (window.vbkLocalQrImgSrc && window.vbkLocalQrImgSrc(upiUri)) || `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUri)}`;
                }

                // Reset stamp overlay & status pill to RED NOT PAID
                const overlay = document.getElementById('upiStampOverlay');
                if (overlay) overlay.classList.add('hidden');
                const pill = document.getElementById('upiVerStatusPill');
                if (pill) {
                    pill.className = 'px-2.5 py-1 rounded-full bg-rose-500/20 border border-rose-400/50 text-rose-300 text-[10px] font-black flex items-center gap-1.5';
                    pill.innerHTML = '<span class="w-2 h-2 rounded-full bg-rose-400 animate-ping"></span><span>NOT PAID</span>';
                }
                const bPaid = document.getElementById('btnUpiMarkPaid');
                const bUnpaid = document.getElementById('btnUpiMarkUnpaid');
                if (bPaid) bPaid.disabled = false;
                if (bUnpaid) bUnpaid.disabled = false;

                document.getElementById('vbkUpiVerifyModal').classList.remove('hidden');
                if (typeof window.vbkStartAutoPaymentListener === 'function') {
                    window.vbkStartAutoPaymentListener('VBKORD-' + Date.now(), typeof getCartTotal === 'function' ? getCartTotal() : 0);
                }
            }

            window.saveByokPaymentGatewaySettings = function () {
                if (!currentUser) return;
                const provider = document.getElementById('byokPayProvider')?.value || 'none';
                const keyId = (document.getElementById('byokPayKeyId')?.value || '').trim();
                const webhookUrl = (document.getElementById('byokPayWebhookUrl')?.value || '').trim();
                currentUser.byokPaymentGateway = { provider, keyId, webhookUrl, savedAt: Date.now() };
                if (provider !== 'none' && keyId) {
                    const st = typeof getHwState === 'function' ? getHwState() : (currentUser.hardwareConnections = currentUser.hardwareConnections || {});
                    st.upi_terminal = { connected: true, via: `${provider.toUpperCase()} (${keyId.slice(0, 12)}…)`, connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
                }
                if (typeof saveUser === 'function') saveUser();
                const sEl = document.getElementById('byokPayStatusTxt');
                if (sEl) {
                    sEl.textContent = provider === 'none'
                        ? '✅ Saved: Manual Soundbox / GPay / PhonePe mode (₹0 Fee).'
                        : `✅ Saved: ${provider.toUpperCase()} Auto-UPI ready (money settles directly to your bank!).`;
                    sEl.className = 'text-[10px] font-bold text-emerald-600';
                }
                if (typeof window.vbkRefreshModeHardwareBadges === 'function') window.vbkRefreshModeHardwareBadges();
            };

            let _vbkAutoPayCh = null;
            window.vbkStopAutoPaymentListener = function () {
                try {
                    if (_vbkAutoPayCh && window.supabaseClient) {
                        window.supabaseClient.removeChannel(_vbkAutoPayCh);
                    }
                } catch (_) { }
                _vbkAutoPayCh = null;
            };
            window.vbkStartAutoPaymentListener = function (orderId, expectedAmount) {
                window.vbkStopAutoPaymentListener();
                window._vbkActiveAutoPayOrderId = orderId;
                const gw = currentUser && currentUser.byokPaymentGateway;
                if (!gw || gw.provider === 'none' || !gw.keyId) return;
                try {
                    if (window.supabaseClient && typeof window.supabaseClient.channel === 'function') {
                        _vbkAutoPayCh = window.supabaseClient.channel('vbk-pay-' + orderId)
                            .on('broadcast', { event: 'payment_captured' }, (msg) => {
                                const p = msg && msg.payload ? msg.payload : msg;
                                if (p && p.status === 'PAID') {
                                    const refInp = document.getElementById('upiVerRefInput');
                                    if (refInp && p.ref) refInp.value = p.ref;
                                    if (typeof window.confirmUpiPaymentPaid === 'function') window.confirmUpiPaymentPaid();
                                }
                            })
                            .subscribe();
                    }
                } catch (_) { }
            };

            window.confirmUpiPaymentPaid = function () {
                if (!_upiCheckoutPending) return;
                _upiCheckoutPending = false;
                const total = typeof getCartTotal === 'function' ? getCartTotal() : 0;
                const refVal = (document.getElementById('upiVerRefInput')?.value || '').trim();

                const bPaid = document.getElementById('btnUpiMarkPaid');
                const bUnpaid = document.getElementById('btnUpiMarkUnpaid');
                if (bPaid) bPaid.disabled = true;
                if (bUnpaid) bUnpaid.disabled = true;

                // Slam GREEN PAID Rubber Stamp Animation!
                const pill = document.getElementById('upiVerStatusPill');
                if (pill) {
                    pill.className = 'px-2.5 py-1 rounded-full bg-emerald-500/25 border border-emerald-400 text-emerald-300 text-[10px] font-black flex items-center gap-1.5';
                    pill.innerHTML = '<span>✓</span><span>PAID</span>';
                }
                const overlay = document.getElementById('upiStampOverlay');
                const badge = document.getElementById('upiStampBadge');
                if (overlay && badge) {
                    badge.className = 'px-5 py-2.5 rounded-xl font-black text-2xl tracking-widest uppercase vbk-stamp-paid';
                    badge.textContent = '✓ PAID';
                    overlay.classList.remove('hidden');
                }

                if (typeof window.vbkShowPaySuccessAnimation === 'function') window.vbkShowPaySuccessAnimation(total, 'UPI (Paid)', '');
                if (typeof window.vbkStopAutoPaymentListener === 'function') window.vbkStopAutoPaymentListener();
                if (typeof playWelcomeChime === 'function') playWelcomeChime();
                window.showVbkPayNotification(
                    `💰 PAID — ₹${total.toLocaleString('en-IN')}`,
                    `UPI Payment Verified${refVal ? ' • Ref: ' + refVal : ''} • Bill Generated!`,
                    true
                );

                setTimeout(() => {
                    document.getElementById('vbkUpiVerifyModal').classList.add('hidden');
                    const modeTag = refVal ? `UPI (Paid • ${refVal})` : 'UPI (Paid)';
                    if (typeof _origCheckoutBeforeV54 === 'function') {
                        _origCheckoutBeforeV54(modeTag);
                    }
                }, 950);
            };

            window.rejectUpiPaymentNotPaid = function () {
                if (!_upiCheckoutPending) {
                    document.getElementById('vbkUpiVerifyModal').classList.add('hidden');
                    return;
                }
                _upiCheckoutPending = false;
                const total = typeof getCartTotal === 'function' ? getCartTotal() : 0;

                const bPaid = document.getElementById('btnUpiMarkPaid');
                const bUnpaid = document.getElementById('btnUpiMarkUnpaid');
                if (bPaid) bPaid.disabled = true;
                if (bUnpaid) bUnpaid.disabled = true;

                // Slam RED NOT PAID Rubber Stamp Animation!
                const overlay = document.getElementById('upiStampOverlay');
                const badge = document.getElementById('upiStampBadge');
                if (overlay && badge) {
                    badge.className = 'px-4 py-2.5 rounded-xl font-black text-xl tracking-widest uppercase vbk-stamp-unpaid';
                    badge.textContent = '✕ NOT PAID';
                    overlay.classList.remove('hidden');
                }

                window.showVbkPayNotification(
                    `❌ NOT PAID — ₹${total.toLocaleString('en-IN')}`,
                    'UPI payment not received. Your bill cart is safe.',
                    false
                );

                setTimeout(() => {
                    document.getElementById('vbkUpiVerifyModal').classList.add('hidden');
                }, 1050);
            };

            // Intercept checkoutBill('UPI') so UPI NEVER auto-marks paid without verification!
            window.checkoutBill = function (mode) {
                if (mode === 'UPI') {
                    openUpiVerificationModal();
                    return;
                }
                if (typeof _origCheckoutBeforeV54 === 'function') {
                    _origCheckoutBeforeV54(mode);
                }
            };

            /* =========================================================================
               UPGRADE 2: PHOTO BILLING (1 TO 100 ITEMS AI VISION -> AUTO BILL CART)
               ========================================================================= */
            window.openPhotoBillingModal = function () {
                const m = document.getElementById('vbkPhotoBillingModal');
                if (!m) return;
                window._vbkLastPhotoFile = null;
                window._vbkLastPhotoDataUrl = '';
                window._vbkLastPhotoCanvas = null;
                window._vbkLastDetectedHits = [];
                window._vbkForceOfflineVisualOnce = false;
                window._lastPhotoAiErr75 = '';
                const prev = document.getElementById('photoBillPreviewImg');
                if (prev) {
                    if (prev.dataset && prev.dataset.vbkObjectUrl) {
                        try { URL.revokeObjectURL(prev.dataset.vbkObjectUrl); } catch (_) { }
                        delete prev.dataset.vbkObjectUrl;
                    }
                    prev.removeAttribute('src');
                }
                const camInp = document.getElementById('photoBillCameraInpV87'); if (camInp) camInp.value = '';
                const upInp = document.getElementById('photoBillUploadInpV87'); if (upInp) upInp.value = '';
                document.getElementById('photoBillPreviewWrap')?.classList.add('hidden');
                document.getElementById('photoBillFooter')?.classList.add('hidden');
                const list = document.getElementById('photoBillResultsList');
                if (list) list.innerHTML = '';
                const st = document.getElementById('photoBillStatusBox');
                if (st) st.textContent = 'Take a photo of 1 to 100 items — stock rates will be taken automatically and added to the Bill Cart!';
                if (typeof window.stopPhotoExtCamPreviewV87 === 'function') window.stopPhotoExtCamPreviewV87();
                if (typeof window.vbkRefreshExtCamBadges === 'function') window.vbkRefreshExtCamBadges();
                m.classList.remove('hidden');
            };

            let _photoSnapStreamV87 = null;
            window.stopPhotoExtCamPreviewV87 = function () {
                if (_photoSnapStreamV87) {
                    try { _photoSnapStreamV87.getTracks().forEach(t => t.stop()); } catch (_) { }
                    _photoSnapStreamV87 = null;
                }
                const v = document.getElementById('photoBillSnapVideo');
                if (v) v.srcObject = null;
                document.getElementById('photoBillLiveSnapStage')?.classList.add('hidden');
            };

            window.startPhotoExtCamPreviewV87 = async function () {
                const stage = document.getElementById('photoBillLiveSnapStage');
                const vid = document.getElementById('photoBillSnapVideo');
                const st = document.getElementById('photoBillStatusBox');
                if (!stage || !vid) return;
                window.stopPhotoExtCamPreviewV87();
                stage.classList.remove('hidden');
                if (st) st.textContent = '📡 Starting Selected Camera preview...';
                try {
                    vid.muted = true; vid.autoplay = true; vid.playsInline = true;
                    _photoSnapStreamV87 = typeof window.vbkAcquireCameraStream === 'function'
                        ? await window.vbkAcquireCameraStream('environment')
                        : await navigator.mediaDevices.getUserMedia({ video: window._vbkSelectedCameraDeviceId ? { deviceId: { exact: window._vbkSelectedCameraDeviceId } } : true, audio: false });
                    vid.srcObject = _photoSnapStreamV87;
                    try { await vid.play(); } catch (_) { }
                    if (st) st.textContent = '📸 Camera Ready — Point at products & tap "Snap & Bill"!';
                } catch (err) {
                    stage.classList.add('hidden');
                    if (st) st.textContent = '⚠️ Selected camera busy/denied — falling back to Upload/Take Photo.';
                    document.getElementById('photoBillCameraInpV87')?.click();
                }
            };

            window.captureExtCamPhotoSnapV87 = async function () {
                const vid = document.getElementById('photoBillSnapVideo');
                if (!vid || vid.readyState < 2) return alert('Camera frame not ready yet.');
                const c = document.createElement('canvas');
                c.width = vid.videoWidth || 1280;
                c.height = vid.videoHeight || 720;
                c.getContext('2d').drawImage(vid, 0, 0, c.width, c.height);
                window.stopPhotoExtCamPreviewV87();
                const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.88));
                if (!blob) return;
                const file = new File([blob], 'ext_cam_snap.jpg', { type: 'image/jpeg' });
                if (typeof window.handlePhotoBillingImage === 'function') {
                    await window.handlePhotoBillingImage({ target: { files: [file] } });
                }
            };

            window.triggerPhotoTakeWithExtSupport = function () {
                if (window._vbkSelectedCameraDeviceId) {
                    window.startPhotoExtCamPreviewV87();
                } else {
                    document.getElementById('photoBillCameraInpV87')?.click();
                }
            };

            window.closePhotoBillingModal = function () {
                window.stopPhotoExtCamPreviewV87();
                document.getElementById('vbkPhotoBillingModal')?.classList.add('hidden');
            };

            window.finishPhotoBillingToCart = function () {
                window.closePhotoBillingModal();
                if (typeof setAppMode === 'function') setAppMode('simple');
                if (typeof setSimpleTab === 'function') setSimpleTab('billing');
                setTimeout(() => {
                    document.getElementById('billCartHeading')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 120);
            };

            function resizeImageFileToBase64Jpeg(file, maxDim) {
                return new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => {
                        const img = new Image();
                        img.onload = () => {
                            const limit = maxDim || 1280;
                            const scale = Math.min(1, limit / Math.max(img.width, img.height, 1));
                            const cvs = document.createElement('canvas');
                            cvs.width = Math.round(img.width * scale);
                            cvs.height = Math.round(img.height * scale);
                            const ctx = cvs.getContext('2d');
                            ctx.drawImage(img, 0, 0, cvs.width, cvs.height);
                            const dataUrl = cvs.toDataURL('image/jpeg', 0.88);
                            resolve({ dataUrl, base64: dataUrl.split(',')[1] });
                        };
                        img.onerror = reject;
                        img.src = reader.result;
                    };
                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                });
            }

            async function analyzePhotoBillingWithGemini(base64Jpeg) {
                const key = typeof getCheckAiGeminiKey === 'function' ? getCheckAiGeminiKey() : '';
                if (!key) { window._lastPhotoAiErr75 = 'Gemini API key missing — add it in VBK AI settings, or use local Photo/Barcode match'; return null; }
                if (!navigator.onLine) { window._lastPhotoAiErr75 = 'Offline mode — running local Photo/Barcode match'; return null; }

                const prods = (window.currentUser && currentUser.products) || [];
                const catalog = prods.slice().sort((a, b) => (Number(b.stock || 0) > 0) - (Number(a.stock || 0) > 0)).slice(0, 1600).map(p => ({
                    id: String(p.id),
                    name: String(p.name || '').slice(0, 80)
                }));

                const prompt = `You are a strict Indian retail store Photo Billing Vision AI.
Analyze this photo carefully. Identify ONLY actual retail store products for billing: groceries, packaged items, medicines, bottles, fruits, and vegetables (1 up to 100 items, including handwritten/printed store item lists).
STRICTLY IGNORE AND NEVER RETURN background surfaces or non-retail objects: cloth, floor mats, carpets, bedsheets, towels, tables, desks, countertops, hands, fingers, wires, cables, floors, walls, trays, or shadows.
Store Stock Catalog JSON: ${JSON.stringify(catalog)}

Instructions:
1. Identify EVERY visible genuine retail product in the photo and count its exact quantity (or weight in kg for loose vegetables/fruits).
2. Match each detected product to the closest exact product "id" in the Store Stock Catalog JSON (understand Tamil, Tanglish, English & Indian brand names). Read the printed size/weight/variant on the pack (e.g. 40g, 500ml, 1kg) and match that exact variant; never invent an id that is not in the catalog. Count duplicate packs of the same product as qty, do not merge different sizes.
3. Only if a genuine retail store product is clearly visible and NOT in the Store Stock Catalog, return it with "productId": null and an estimated "name" and "qty". Never return cloth, mats, tables, hands, wires, or shadows!
4. Return ONLY raw valid JSON (no markdown, no explanation):
{"items":[{"productId":123,"name":"Exact Name","qty":2,"unit":"pcs"}]}`;

                const payload = {
                    contents: [{
                        role: 'user',
                        parts: [
                            { text: prompt },
                            { inline_data: { mime_type: 'image/jpeg', data: base64Jpeg } }
                        ]
                    }],
                    generationConfig: { temperature: 0.05, topP: 0.1, maxOutputTokens: 2048, responseMimeType: 'application/json' }
                };

                const encKey = encodeURIComponent(key);
                const routes = [
                    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encKey}`,
                    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encKey}`
                ];

                for (const url of routes) {
                    const ctrl = new AbortController();
                    const timer = setTimeout(() => ctrl.abort(), 12000);
                    try {
                        const res = await fetch(url, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(payload),
                            signal: ctrl.signal
                        });
                        clearTimeout(timer);
                        if (!res.ok) continue;
                        const data = await res.json();
                        const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
                        const clean = txt.replace(/```json|```/gi, '').trim();
                        const parsed = JSON.parse(clean);
                        if (parsed && Array.isArray(parsed.items)) return parsed.items;
                    } catch (e) {
                        clearTimeout(timer);
                    }
                }
                return null;
            }

            window.addUnmatchedPhotoItemToCart = function (idx, itemName, qty) {
                const rateInp = document.getElementById('photoUnmatchedRate_' + idx);
                const price = Number(rateInp ? rateInp.value : 0);
                if (!price || price <= 0) return alert('Enter rate ₹ for ' + itemName);
                if (!window.currentUser) return;
                currentUser.cart.push({
                    productId: Date.now() + idx,
                    name: itemName,
                    qty: Number(qty) || 1,
                    price: price,
                    buy: 0
                });
                if (typeof saveUser === 'function') saveUser();
                if (window.vbkSupabaseSync) window.vbkSupabaseSync.flushUserSync();
                if (typeof renderAll === 'function') renderAll();
                if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                const row = document.getElementById('photoUnmatchedRow_' + idx);
                if (row) row.innerHTML = `<div class="text-emerald-300 font-bold">✅ Added ${itemName} ×${qty} (₹${Math.round(price * qty)}) to Bill Cart!</div>`;
            };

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
                if (statusBox) statusBox.innerHTML = '⏳ <b>AI Photo Billing Scanning...</b> Detecting all products & matching store rates...';

                try {
                    const { dataUrl, base64 } = await resizeImageFileToBase64Jpeg(file, 1600);
                    if (prevImg && prevWrap) {
                        prevImg.src = dataUrl;
                        prevWrap.classList.remove('hidden');
                    }

                    const aiItems = await analyzePhotoBillingWithGemini(base64);
                    if (!aiItems || !aiItems.length) {
                        if (statusBox) {
                            statusBox.innerHTML = '⚠️ ' + (window._lastPhotoAiErr75 || 'Products were not detected clearly (check internet or VBK AI settings) — please take a clear photo in good light.');
                        }
                        return;
                    }

                    let addedCount = 0;
                    let addedTotal = 0;
                    const matchedHtml = [];
                    const unmatchedHtml = [];

                    aiItems.forEach((it, idx) => {
                        const qty = Number(it.qty) > 0 ? Number(Number(it.qty).toFixed(3)) : 1;
                        let prod = null;
                        if (it.productId !== null && it.productId !== undefined) {
                            prod = (currentUser.products || []).find(p => String(p.id) === String(it.productId));
                        }
                        if (!prod && it.name && typeof matchStoreStockItemWithScore === 'function') {
                            const m = matchStoreStockItemWithScore(it.name);
                            if (m && m.product && m.score >= 0.78) prod = m.product;
                        }

                        if (prod) {
                            if (typeof addToCart === 'function') addToCart(prod.id, qty);
                            const sub = Math.round(qty * Number(prod.sell || 0));
                            addedCount++;
                            addedTotal += sub;
                            matchedHtml.push(`
              <div class="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="font-extrabold text-emerald-200 truncate">✅ ${admEscHtml(prod.name)}</div>
                  <div class="text-[10px] text-slate-300">Qty: ${qty} × ₹${prod.sell}</div>
                </div>
                <div class="font-black text-amber-200 shrink-0">₹${sub}</div>
              </div>`);
                        } else if (it.name) {
                            const safeName = String(it.name).replace(/'/g, '');
                            unmatchedHtml.push(`
              <div id="photoUnmatchedRow_${idx}" class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 flex items-center justify-between gap-2">
                <div class="min-w-0 flex-1">
                  <div class="font-bold text-amber-200 truncate">⚠️ ${admEscHtml(it.name)} (×${qty})</div>
                  <div class="text-[10px] text-slate-400">Not in stock — enter rate to add</div>
                </div>
                <input id="photoUnmatchedRate_${idx}" type="number" placeholder="₹" class="w-16 px-2 py-1 rounded-lg bg-black/60 border border-white/20 text-xs text-white text-center" />
                <button type="button" onclick="addUnmatchedPhotoItemToCart(${idx}, '${safeName}', ${qty})" class="px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-black text-[10px] shrink-0">+ Add</button>
              </div>`);
                        }
                    });

                    if (addedCount > 0 && typeof playQuickAddBeep === 'function') playQuickAddBeep();

                    if (statusBox) {
                        statusBox.innerHTML = addedCount > 0
                            ? `✅ <b>${addedCount} product(s)</b> auto-added to Bill Cart! Total Added: <b class="text-emerald-300">₹${addedTotal.toLocaleString('en-IN')}</b>`
                            : `⚠️ Detected ${aiItems.length} item(s), but they did not match your store stock. Enter the rate below to add.`;
                    }
                    if (listBox) {
                        listBox.innerHTML = matchedHtml.join('') + unmatchedHtml.join('');
                    }
                    if (footer) footer.classList.remove('hidden');
                } catch (err) {
                    if (statusBox) statusBox.textContent = '⚠️ Photo scan failed — try again with clear lighting.';
                } finally {
                    if (ev && ev.target) ev.target.value = '';
                }
            };

            /* =========================================================================
               UPGRADE 3: ROCK-SOLID VBK AI FIX FOR ANDROID & iOS
               - Fixes AudioContext chime blocking mic start
               - Fixes Android InvalidStateError on language switch / re-tap
               - Fixes missing onend interim fallback (when isFinal never fires on Android/iOS)
               - Uses maxAlternatives = 5 against full A-Z VBK AI Navigator
               ========================================================================= */
            let _v54SiriRec = null;
            let _v54SiriTimer = null;

            window.openVbkSiriAi = function () {
                if (typeof billingAiActive !== 'undefined' && billingAiActive && typeof stopBillingAi === 'function') stopBillingAi();
                if (typeof stockAiActive !== 'undefined' && stockAiActive && typeof stopStockAi === 'function') stopStockAi();
                const modal = document.getElementById('vbkSiriAiModal');
                if (!modal) return;
                modal.classList.remove('hidden');
                // Delay mic start slightly so modal renders & no audio chime conflicts with Android/iOS mic
                clearTimeout(_v54SiriTimer);
                _v54SiriTimer = setTimeout(() => {
                    window.startVbkSiriListening();
                }, 220);
            };

            window.closeVbkSiriAi = function () {
                clearTimeout(_v54SiriTimer);
                if (_v54SiriRec) {
                    try { _v54SiriRec.abort(); } catch (e) { }
                    _v54SiriRec = null;
                }
                if (typeof vbkSiriRec !== 'undefined' && vbkSiriRec) {
                    try { vbkSiriRec.abort(); } catch (e) { }
                    vbkSiriRec = null;
                }
                const modal = document.getElementById('vbkSiriAiModal');
                if (modal) modal.classList.add('hidden');
            };

            window.setVbkSiriLang = function (lang) {
                window.vbkSiriLang = (lang === 'ta-IN') ? 'ta-IN' : 'en-IN';
                if (_v54SiriRec) {
                    try { _v54SiriRec.abort(); } catch (e) { }
                    _v54SiriRec = null;
                }
                clearTimeout(_v54SiriTimer);
                // Wait 240ms before restarting so Android Chrome never throws InvalidStateError
                _v54SiriTimer = setTimeout(() => {
                    window.startVbkSiriListening();
                }, 240);
            };

            let _v54SiriAudioCtrl = null;
            window.startVbkSiriListening = function () {
                const statusEl = document.getElementById('vbkSiriStatus');
                const capEl = document.getElementById('vbkSiriCaption');
                const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
                const isElectronApp = typeof window.isVbkElectronApp === 'function' && window.isVbkElectronApp();
                const isIos = typeof isVbkIosDevice === 'function' && isVbkIosDevice();

                if (_v54SiriRec) {
                    try { _v54SiriRec.abort(); } catch (e) { }
                    _v54SiriRec = null;
                }
                if (_v54SiriAudioCtrl) {
                    try { _v54SiriAudioCtrl.stop(); } catch (_) { }
                    _v54SiriAudioCtrl = null;
                }

                if ((isElectronApp || isIos || !SR) && typeof window.vbkCreateContinuousAudioMic === 'function') {
                    const langVal = (typeof vbkSiriLang !== 'undefined' && vbkSiriLang) ? vbkSiriLang : 'auto';
                    _v54SiriAudioCtrl = window.vbkCreateContinuousAudioMic({
                        langHint: langVal,
                        onStatus: (s) => { if (statusEl) statusEl.textContent = s; },
                        onLiveMeter: (_lvl, _el, isVoice) => {
                            if (isVoice && statusEl) statusEl.textContent = '🎙️ Hearing command...';
                        },
                        onHearing: () => { if (statusEl) statusEl.textContent = '✨ Understanding command...'; },
                        onTranscript: (txt) => {
                            if (!txt) return;
                            if (capEl) capEl.textContent = '🎤 "' + txt + '"';
                            try { if (_v54SiriAudioCtrl) { _v54SiriAudioCtrl.stop(); _v54SiriAudioCtrl = null; } } catch (_) { }
                            window.executeVbkSiriCommand(txt);
                        },
                        onError: (msg) => {
                            if (statusEl) statusEl.textContent = msg;
                        }
                    });
                    _v54SiriAudioCtrl.start();
                    return;
                }

                if (!SR || !window.isSecureContext) {
                    if (statusEl) statusEl.textContent = 'Type any option name below or tap a quick chip';
                    return;
                }

                try {
                    const rec = new SR();
                    rec.lang = (typeof vbkSiriLang !== 'undefined' && vbkSiriLang) ? vbkSiriLang : 'en-IN';
                    rec.continuous = false;
                    rec.interimResults = true;
                    rec.maxAlternatives = 5;

                    let executed = false;
                    let lastAlts = [];

                    const runBestAlternative = (alts) => {
                        if (executed || !alts || !alts.length) return;
                        executed = true;
                        // Pick the alternative that matches any A-Z VBK AI route first
                        for (const a of alts) {
                            if (typeof vbkAiOpenAnythingV49 === 'function' && vbkAiOpenAnythingV49(a)) {
                                window.executeVbkSiriCommand(a);
                                return;
                            }
                        }
                        window.executeVbkSiriCommand(alts[0]);
                    };

                    rec.onstart = () => {
                        if (statusEl) {
                            statusEl.textContent = rec.lang === 'ta-IN'
                                ? '🔴 Listening (தமிழ்)... எந்த விருப்பம் வேண்டுமானாலும் சொல்லுங்கள்!'
                                : '🔴 Listening... Say any app option, tab or tool!';
                        }
                    };

                    rec.onresult = (ev) => {
                        if (executed) return;
                        let finalAlts = [];
                        let interimAlts = [];
                        for (let i = 0; i < ev.results.length; i++) {
                            const r = ev.results[i];
                            const alts = [];
                            for (let a = 0; a < r.length; a++) {
                                const t = (r[a] && r[a].transcript || '').trim();
                                if (t) alts.push(t);
                            }
                            if (!alts.length) continue;
                            if (r.isFinal) finalAlts = alts;
                            else interimAlts = alts;
                        }

                        if (finalAlts.length) {
                            if (capEl) capEl.textContent = '🎤 "' + finalAlts[0] + '"';
                            runBestAlternative(finalAlts);
                        } else if (interimAlts.length) {
                            lastAlts = interimAlts;
                            if (capEl) capEl.textContent = '🎤 "' + interimAlts[0] + '"';
                        }
                    };

                    rec.onerror = (ev) => {
                        if (ev && ev.error === 'not-allowed') {
                            if (statusEl) statusEl.textContent = '⚠️ Please allow mic permission — or type below';
                        } else if (!executed && lastAlts.length) {
                            runBestAlternative(lastAlts);
                        } else {
                            if (statusEl) statusEl.textContent = 'Tap orb to speak again — or type any option below';
                        }
                    };

                    // Critical Android & iOS fix: if mic ends with interim text and never fired isFinal, execute it!
                    rec.onend = () => {
                        if (!executed && lastAlts.length) {
                            runBestAlternative(lastAlts);
                        }
                    };

                    _v54SiriRec = rec;
                    if (typeof vbkSiriRec !== 'undefined') vbkSiriRec = rec;
                    rec.start();
                } catch (e) {
                    if (statusEl) statusEl.textContent = 'Tap orb to speak — or type any option below';
                }
            };

            /* =========================================================================
               UPGRADE 4: BILLING AI — 2-SEC PRESS-TO-HOLD MULTI-ITEM MODE (10+ ITEMS)
               + SMART UNIT-BOUNDARY & TAMIL SEPARATOR SPLITTER
               Understands BOTH:
               - "thakkali 1kg aprm vengayam 1kg aprm lays aprm masala aprm lemon"
               - "thakkali 250g vengayam 1kg mutta 6 pcs paal 1 litre" (NO separator needed!)
               ========================================================================= */
            let _holdPressTimer = null;
            let _holdCountdownInterval = null;
            let _holdLockedActive = false;
            let _holdJustLockedAt = 0;
            let _holdMultiRec = null;
            let _holdAccumulatedText = '';
            let _holdInterimText = '';

            function updateHoldBtnUi(state, text) {
                const btn = document.getElementById('btnBillingHoldMic');
                const icon = document.getElementById('btnBillingHoldIcon');
                const lbl = document.getElementById('btnBillingHoldLabel');
                if (!btn || !icon || !lbl) return;

                if (state === 'charging') {
                    btn.className = 'px-3.5 py-2.5 rounded-full bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg ring-4 ring-amber-300/60 scale-105 transition select-none touch-none';
                    icon.textContent = '⏳';
                    lbl.textContent = text || 'Hold...';
                } else if (state === 'locked') {
                    btn.className = 'px-3.5 py-2.5 rounded-full bg-rose-500 text-white font-black text-xs flex items-center gap-1.5 shadow-lg mic-listening-glow transition select-none touch-none';
                    icon.textContent = '✅';
                    lbl.textContent = 'Done';
                } else {
                    btn.className = 'px-3.5 py-2.5 rounded-full bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg transition select-none touch-none';
                    icon.textContent = '✊';
                    lbl.textContent = 'Hold 2s';
                }
            }

            function startHold2SecMultiListening() {
                if (typeof billingAiActive !== 'undefined' && billingAiActive && typeof stopBillingAi === 'function') {
                    stopBillingAi();
                }
                const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
                if (!SR || !window.isSecureContext) {
                    if (typeof setBillingAiStatus === 'function') {
                        setBillingAiStatus('⚠️ Multi-item voice needs Chrome on HTTPS');
                    }
                    _holdLockedActive = false;
                    updateHoldBtnUi('idle');
                    return;
                }

                _holdLockedActive = true;
                _holdJustLockedAt = Date.now();
                _holdAccumulatedText = '';
                _holdInterimText = '';
                updateHoldBtnUi('locked');
                if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                if (navigator.vibrate) { try { navigator.vibrate(60); } catch (e) { } }

                if (typeof setBillingAiStatus === 'function') {
                    setBillingAiStatus('🔴 Multi-Item ON! Say 10+ items (e.g. "Thakkali 250g vengayam 1kg aprm lays") — when done, tap "✅ Done"!');
                }

                const startCycle = () => {
                    if (!_holdLockedActive) return;
                    try {
                        const rec = new SR();
                        rec.lang = (typeof billingMicLang !== 'undefined' && billingMicLang && billingMicLang !== 'auto' && billingMicLang !== 'tanglish') ? billingMicLang : 'en-IN';
                        rec.continuous = true;
                        rec.interimResults = true;
                        rec.maxAlternatives = 3;

                        rec.onresult = (ev) => {
                            if (!_holdLockedActive) return;
                            let localInterim = '';
                            for (let i = ev.resultIndex; i < ev.results.length; i++) {
                                const t = (ev.results[i][0] && ev.results[i][0].transcript || '').trim();
                                if (!t) continue;
                                if (ev.results[i].isFinal) {
                                    _holdAccumulatedText = (_holdAccumulatedText + ' ' + t).trim();
                                } else {
                                    localInterim += (localInterim ? ' ' : '') + t;
                                }
                            }
                            _holdInterimText = localInterim;
                            const liveFull = (_holdAccumulatedText + ' ' + _holdInterimText).trim();
                            if (liveFull && typeof setBillingAiCaption === 'function') {
                                setBillingAiCaption('🎤 ' + liveFull);
                            }
                        };

                        rec.onerror = (ev) => {
                            if (ev && ev.error === 'not-allowed') {
                                _holdLockedActive = false;
                                updateHoldBtnUi('idle');
                                if (typeof setBillingAiStatus === 'function') setBillingAiStatus('⚠️ Allow Microphone permission');
                            }
                        };

                        rec.onend = () => {
                            if (_holdInterimText) {
                                _holdAccumulatedText = (_holdAccumulatedText + ' ' + _holdInterimText).trim();
                                _holdInterimText = '';
                            }
                            // Keep listening continuously until user taps "✅ Done"!
                            if (_holdLockedActive) {
                                setTimeout(startCycle, 160);
                            }
                        };

                        _holdMultiRec = rec;
                        rec.start();
                    } catch (e) {
                        if (_holdLockedActive) setTimeout(startCycle, 250);
                    }
                };

                startCycle();
            }

            // Smart Multi-Item Splitter: Splits by Tamil/English separators AND right after Units (kg, kilo, g, gram, pc, pcs, litre, ml, ruba)!
            function splitMultiItemUtteranceV54(rawText) {
                let s = String(rawText || '').trim();
                if (!s) return [];

                // Normalize Tamil script + spoken words
                if (typeof tamilToLatin === 'function') s = tamilToLatin(s);
                s = s.toLowerCase();

                // 1. Replace natural Tamil shop separators with "|"
                s = s.replace(/\b(aprm|appuram|apparam|apram|next|and|marrum|matrum|kooda|kuda|pinnaadi|pinnadi|plus|then|aduthu|aduthathu)\b/gi, '|');
                s = s.replace(/[,;+&/\n]+/g, '|');

                // 2. Smart Unit-Boundary Split: Whenever a unit word (kg, kilo, g, gram, pcs, piece, packet, pkt, litre, liter, l, ml, ruba, rs, rupees)
                //    is followed by another word (the next product name!), automatically insert "|" right after the unit!
                const unitPattern = /(\b\d+(?:\.\d+)?\s*(?:kg|kilo|kilos|g|gm|gms|gram|grams|pc|pcs|piece|pieces|pkt|packet|packets|l|ltr|litre|litres|liter|liters|ml|rs|ruba|rupees|rupee)\b|\b(?:arai\s*kilo|kaal\s*kilo|mukkal\s*kilo|half\s*kg|quarter\s*kg)\b)\s+(?=[a-z])/gi;
                s = s.replace(unitPattern, '$1 | ');

                // 3. Also split when a standalone number is followed by a non-unit product word (e.g. "mutta 6 lays 2")
                s = s.replace(/(\b\d+(?:\.\d+)?\b)\s+(?!(?:kg|kilo|kilos|g|gm|gms|gram|grams|pc|pcs|piece|pieces|pkt|packet|packets|l|ltr|litre|litres|liter|liters|ml|rs|ruba|rupees|rupee|vendam|venda|minus|remove)\b)([a-z]{2,})/gi, '$1 | $2');

                return s.split('|').map(x => x.trim()).filter(x => x.length >= 2);
            }

            async function finishHold2SecMultiListening() {
                _holdLockedActive = false;
                updateHoldBtnUi('idle');

                if (_holdMultiRec) {
                    try { _holdMultiRec.stop(); } catch (e) { }
                    _holdMultiRec = null;
                }

                // Small wait for final chunk flush
                await new Promise(r => setTimeout(r, 220));
                const fullText = (_holdAccumulatedText + ' ' + _holdInterimText).trim();
                _holdAccumulatedText = '';
                _holdInterimText = '';

                if (!fullText) {
                    if (typeof setBillingAiStatus === 'function') {
                        setBillingAiStatus('⚠️ Nothing was heard — hold for 2s and say the items');
                    }
                    return;
                }

                if (typeof setBillingAiCaption === 'function') setBillingAiCaption('📝 ' + fullText);

                // 1. Try VBK AI Multi-Item Parser first when online (handles 10-30 items effortlessly!)
                if (navigator.onLine && typeof parseBillingWithGeminiAI === 'function' && typeof executeGeminiBillingActions === 'function') {
                    if (typeof setBillingAiStatus === 'function') setBillingAiStatus('✨ VBK AI parsing all items...');
                    const aiActs = await parseBillingWithGeminiAI(fullText);
                    if (aiActs && aiActs.length > 0) {
                        if (executeGeminiBillingActions(aiActs, fullText)) return;
                    }
                }

                // 2. Offline / Fallback: Smart Unit-Boundary + Tamil Separator Splitter
                const chunks = splitMultiItemUtteranceV54(fullText);
                if (!chunks.length) {
                    if (typeof handleBillingVoiceSpoken === 'function') handleBillingVoiceSpoken(fullText);
                    return;
                }

                let added = 0;
                const beforeLen = (window.currentUser && currentUser.cart) ? currentUser.cart.reduce((s, c) => s + Number(c.qty || 0), 0) : 0;
                for (const ch of chunks) {
                    if (typeof handleBillingVoiceSpoken === 'function') {
                        handleBillingVoiceSpoken(ch);
                        added++;
                    }
                }
                const afterLen = (window.currentUser && currentUser.cart) ? currentUser.cart.reduce((s, c) => s + Number(c.qty || 0), 0) : 0;
                if (afterLen > beforeLen && typeof setBillingAiStatus === 'function') {
                    setBillingAiStatus(`✅ Multi-Item Done (${chunks.length} parts processed) • Cart Total: ₹${typeof getCartTotal === 'function' ? getCartTotal() : 0}`);
                }
            }

            window.vbkHold2SecDown = function (e) {
                if (e) e.preventDefault();
                // If already locked & listening, tapping Done finishes & bills all spoken items!
                if (_holdLockedActive) {
                    if (Date.now() - _holdJustLockedAt > 450) {
                        finishHold2SecMultiListening();
                    }
                    return;
                }
                clearTimeout(_holdPressTimer);
                clearInterval(_holdCountdownInterval);

                let secLeft = 2;
                updateHoldBtnUi('charging', 'Hold 2s');
                _holdCountdownInterval = setInterval(() => {
                    secLeft--;
                    if (secLeft > 0) updateHoldBtnUi('charging', `Hold ${secLeft}s`);
                }, 1000);

                _holdPressTimer = setTimeout(() => {
                    clearInterval(_holdCountdownInterval);
                    startHold2SecMultiListening();
                }, 2000);
            };

            window.vbkHold2SecUp = function (e) {
                if (e) e.preventDefault();
                if (_holdLockedActive) return;
                if (_holdPressTimer) {
                    clearTimeout(_holdPressTimer);
                    _holdPressTimer = null;
                    clearInterval(_holdCountdownInterval);
                    updateHoldBtnUi('idle');
                    if (typeof setBillingAiStatus === 'function') {
                        setBillingAiStatus('ℹ️ Press and hold the button for 2 seconds — you can bill 10+ items in one line!');
                    }
                }
            };

            window.vbkHold2SecCancel = function () {
                if (_holdLockedActive) return;
                clearTimeout(_holdPressTimer);
                _holdPressTimer = null;
                clearInterval(_holdCountdownInterval);
                updateHoldBtnUi('idle');
            };

            window.vbkHold2SecClick = function (e) {
                if (e) e.preventDefault();
            };

            // Quick-win guards for functions defined in later-loaded files
            // (addLooseToCart: app-15, barcode Zoom/Snap: app-13 + index).
            // Wrapping after all scripts load; each wrap is idempotent and
            // only blocks the broken case, otherwise calls through unchanged.
            function vbkInstallLateGuards() {
                const wrap = (name, guard) => {
                    const orig = window[name];
                    if (typeof orig !== 'function' || orig._vbkGuarded) return;
                    const wrapped = function (...args) {
                        if (guard() === false) return;
                        return orig.apply(this, args);
                    };
                    wrapped._vbkGuarded = true;
                    window[name] = wrapped;
                };
                // Loose items: negative qty / amount / rate must not reach cart
                // (old code: qty<0 with amount>0 added a negative-qty cart row).
                wrap('addLooseToCart', () => {
                    const q = Number(document.getElementById('looseGrams')?.value || 0);
                    const r = Number(document.getElementById('looseRupees')?.value || 0);
                    const rate = Number(document.getElementById('looseRatePerKg')?.value || 0);
                    if (q < 0 || r < 0 || rate < 0) {
                        alert('⚠️ Negative qty / amount / rate is not allowed. Please enter correct weight & amount.');
                        return false;
                    }
                });
                // Barcode Zoom/Snap before the camera is running: previously
                // Zoom cycled + CSS-scaled a blank video, Snap scanned nothing.
                const cameraReady = () => {
                    const video = document.getElementById('vbkBarcodeVideo');
                    if (video && video.srcObject && video.readyState >= 2) return true;
                    const status = document.getElementById('barcodeCamStatus');
                    if (status) status.textContent = '⚠️ Please turn the camera ON first — then use Zoom / Snap.';
                    else alert('⚠️ Please turn the camera ON first — then use Zoom / Snap.');
                    return false;
                };
                wrap('toggleBarcodeZoom', cameraReady);
                wrap('toggleBarcodeCamZoomV57', cameraReady);
                wrap('snapScanCurrentBarcodeFrame', cameraReady);
            }
            window.addEventListener('DOMContentLoaded', vbkInstallLateGuards);
            window.addEventListener('load', vbkInstallLateGuards);
        })();
    