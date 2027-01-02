
        (function () {
            /* =========================================================================
               PART 1: 0.5-SEC UNIVERSAL BARCODE SCANNER (iOS + ANDROID + DESKTOP)
               ========================================================================= */
            let _v49ZxingPromise = null;
            let _v49ZxingReader = null;
            let _v49NativeTimer = null;
            let _v49ScanningActive = false;
            let _v49LastCode = '';
            let _v49LastTime = 0;

            function loadV49Zxing() {
                if (window.ZXing) return Promise.resolve(true);
                if (_v49ZxingPromise) return _v49ZxingPromise;
                _v49ZxingPromise = new Promise((resolve) => {
                    const sc = document.createElement('script');
                    sc.src = 'https://unpkg.com/@zxing/library@0.21.3/umd/index.min.js';
                    sc.async = true;
                    sc.onload = () => resolve(Boolean(window.ZXing));
                    sc.onerror = () => resolve(false);
                    document.head.appendChild(sc);
                });
                return _v49ZxingPromise;
            }

            // Preload ZXing in background on iOS / browsers without native BarcodeDetector
            if (!('BarcodeDetector' in window)) {
                setTimeout(() => { loadV49Zxing(); }, 1200);
            }

            function normalizeBarcodeStr(val) {
                return String(val || '').replace(/[^0-9A-Za-z]/g, '').trim().toLowerCase();
            }

            function findStockByBarcodeV49(rawCode) {
                const clean = normalizeBarcodeStr(rawCode);
                if (!clean || !window.currentUser || !Array.isArray(currentUser.products)) return null;
                const noLeadingZero = clean.replace(/^0+/, '');
                /* Step16: fast-bill barcode index (O(1)) first — 100k stock
                   la-yum scan odane match. Illana pazhaya linear fallback. */
                try {
                    if (window.vbkFastBill && typeof window.vbkFastBill.ensureIndex === 'function') {
                        const ix = window.vbkFastBill.ensureIndex();
                        if (ix && ix.byBarcode) {
                            const hit = ix.byBarcode.get(clean) || ix.byBarcode.get(noLeadingZero) ||
                                ix.byBarcode.get('0' + clean) || ix.byBarcode.get(String(rawCode || '').trim().toLowerCase());
                            if (hit) return hit;
                        }
                    }
                } catch (_) { }
                return currentUser.products.find(p => {
                    const pbc = normalizeBarcodeStr(p.barcode);
                    if (pbc && (pbc === clean || pbc.replace(/^0+/, '') === noLeadingZero)) return true;
                    const pname = String(p.name || '').trim().toLowerCase();
                    return pname === String(rawCode || '').trim().toLowerCase();
                }) || null;
            }

            // Clean stop helper for both native & ZXing engines
            const _origStopCamV49 = window.stopVbkBarcodeCameraOnly;
            window.stopVbkBarcodeCameraOnly = function () {
                _v49ScanningActive = false;
                if (_v49NativeTimer) {
                    clearTimeout(_v49NativeTimer);
                    _v49NativeTimer = null;
                }
                if (_v49ZxingReader) {
                    try { _v49ZxingReader.reset(); } catch (e) { }
                    _v49ZxingReader = null;
                }
                if (typeof _origStopCamV49 === 'function') {
                    _origStopCamV49();
                }
            };

            window.quickAddMissingBarcodeToStockV49 = function (code) {
                if (typeof closeVbkBarcodeScanner === 'function') closeVbkBarcodeScanner();
                if (typeof setAppMode === 'function') setAppMode('advance');
                if (typeof setAdvanceTab === 'function') setAdvanceTab('scan');
                setTimeout(() => {
                    const bcEl = document.getElementById('newProdBarcode');
                    if (bcEl) {
                        bcEl.value = code;
                        bcEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        bcEl.focus();
                    }
                }, 220);
            };

            // Instant 0.5-sec barcode handler -> directly adds to Bill Cart & opens Billing!
            window.handleScannedBarcodeValue = function (rawCode) {
                const code = String(rawCode || '').trim();
                if (!code) return;

                const now = Date.now();
                if (code === _v49LastCode && (now - _v49LastTime) < 1100) return;
                _v49LastCode = code;
                _v49LastTime = now;

                if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                const banner = document.getElementById('barcodeDetectedBanner');

                // Mode A: Capturing barcode into a target input (e.g. Stock Update -> newProdBarcode)
                if (typeof vbkBarcodeTargetInputId !== 'undefined' && vbkBarcodeTargetInputId) {
                    const targetEl = document.getElementById(vbkBarcodeTargetInputId);
                    if (targetEl) {
                        targetEl.value = code;
                        targetEl.dispatchEvent(new Event('input', { bubbles: true }));
                        targetEl.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                    if (banner) {
                        banner.classList.remove('hidden');
                        banner.innerHTML = `✅ Barcode <b>${code}</b> captured!`;
                    }
                    setTimeout(() => {
                        if (typeof closeVbkBarcodeScanner === 'function') closeVbkBarcodeScanner();
                    }, 420);
                    return;
                }

                // Mode B: Billing Scan -> Match product & add to Bill Cart in 0.5 sec!
                if (!window.currentUser) return;
                const found = findStockByBarcodeV49(code);
                if (found) {
                    if (typeof addToCart === 'function') addToCart(found.id, 1);
                    const mInp = document.getElementById('manualBarcodeInput');
                    if (mInp) mInp.value = '';
                    if (banner) {
                        banner.classList.remove('hidden');
                        banner.innerHTML = `✅ <b>${admEscHtml(found.name)}</b> (₹${found.sell}) → Added to Bill Cart!`;
                    }
                    setTimeout(() => {
                        if (typeof closeVbkBarcodeScanner === 'function') closeVbkBarcodeScanner();
                        if (typeof setAppMode === 'function') setAppMode('simple');
                        if (typeof setSimpleTab === 'function') setSimpleTab('billing');
                        setTimeout(() => {
                            document.getElementById('billCartHeading')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }, 120);
                    }, 480);
                } else {
                    if (banner) {
                        banner.classList.remove('hidden');
                        banner.innerHTML = `⚠️ Barcode <b>${code}</b> is not in stock! <button type="button" onclick="quickAddMissingBarcodeToStockV49('${code.replace(/'/g, '')}')" class="ml-2 px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-[10px]">+ Add Stock →</button>`;
                    }
                }
            };

            // Upgrade camera launcher to support BOTH Native BarcodeDetector AND iOS ZXing Live Auto-Scan
            window.startVbkBarcodeCamera = async function () {
                window.stopVbkBarcodeCameraOnly();
                _v49LastCode = '';
                _v49ScanningActive = true;

                const status = document.getElementById('barcodeCamStatus');
                const video = document.getElementById('vbkBarcodeVideo');
                if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                    if (status) status.textContent = '⚠️ Camera needs HTTPS (Netlify / localhost) — type barcode below';
                    return;
                }

                try {
                    if (status) status.textContent = '⏳ Starting fast 0.5s barcode camera...';
                    const facing = (typeof vbkCamFacing !== 'undefined' && vbkCamFacing) ? vbkCamFacing : 'environment';
                    window.vbkCamStream = await navigator.mediaDevices.getUserMedia({
                        video: {
                            facingMode: { ideal: facing },
                            width: { ideal: 1280 },
                            height: { ideal: 720 },
                            focusMode: 'continuous'
                        },
                        audio: false
                    });
                    video.srcObject = window.vbkCamStream;
                    await video.play();

                    // Engine 1: Native BarcodeDetector (Android Chrome / Desktop) — 120ms fast loop
                    if ('BarcodeDetector' in window) {
                        if (status) status.textContent = '🟢 Fast Auto-Scan ON (0.5s) — Point at barcode';
                        const detector = new window.BarcodeDetector({
                            formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code', 'itf']
                        });
                        const tickNative = async () => {
                            if (!_v49ScanningActive || !window.vbkCamStream) return;
                            try {
                                if (video.readyState >= 2) {
                                    const codes = await detector.detect(video);
                                    if (codes && codes.length > 0 && codes[0].rawValue) {
                                        window.handleScannedBarcodeValue(codes[0].rawValue);
                                        return;
                                    }
                                }
                            } catch (e) { }
                            if (_v49ScanningActive) {
                                _v49NativeTimer = setTimeout(tickNative, 120);
                            }
                        };
                        tickNative();
                        return;
                    }

                    // Engine 2: ZXing Multi-Format Live Decoder (iPhone Safari / iOS Chrome / Firefox)
                    if (status) status.textContent = '⏳ Activating iPhone/Universal Auto-Scanner...';
                    const zxingOk = await loadV49Zxing();
                    if (zxingOk && window.ZXing && _v49ScanningActive) {
                        if (status) status.textContent = '🟢 iOS/Universal Fast Auto-Scan ON (0.5s) — Point at barcode';
                        const hints = new Map();
                        hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [
                            ZXing.BarcodeFormat.EAN_13,
                            ZXing.BarcodeFormat.EAN_8,
                            ZXing.BarcodeFormat.UPC_A,
                            ZXing.BarcodeFormat.UPC_E,
                            ZXing.BarcodeFormat.CODE_128,
                            ZXing.BarcodeFormat.CODE_39,
                            ZXing.BarcodeFormat.QR_CODE,
                            ZXing.BarcodeFormat.ITF
                        ]);
                        hints.set(ZXing.DecodeHintType.TRY_HARDER, true);

                        _v49ZxingReader = new ZXing.BrowserMultiFormatReader(hints, 120);
                        _v49ZxingReader.decodeFromStream(window.vbkCamStream, video, (result) => {
                            if (!_v49ScanningActive) return;
                            if (result && typeof result.getText === 'function') {
                                const txt = result.getText();
                                if (txt) window.handleScannedBarcodeValue(txt);
                            }
                        });
                    } else {
                        if (status) status.textContent = '🟡 Camera ON (Type barcode below if offline)';
                    }
                } catch (err) {
                    if (status) status.textContent = '⚠️ Allow Camera permission or type barcode below';
                }
            };

            // Ensure manual "Add Bill" button in barcode modal bypasses debounce
            const _origSubmitManualBc = window.submitManualBarcode;
            window.submitManualBarcode = function () {
                _v49LastCode = '';
                const inp = document.getElementById('manualBarcodeInput');
                const val = (inp ? inp.value : '').trim();
                if (val) {
                    window.handleScannedBarcodeValue(val);
                } else if (typeof _origSubmitManualBc === 'function') {
                    _origSubmitManualBc();
                }
            };

            /* =========================================================================
               PART 2: VBK AI UNIVERSAL A-Z ALL-OPTIONS NAVIGATOR
               Understands EVERY Mode, Tab, Section, Drawer Tool, Left Hub Tool,
               37 Pro Store Suite Tools, 20 Games, Account Menu & Any DOM Button!
               ========================================================================= */
            function v49CleanCommand(raw) {
                let q = (typeof tamilToLatin === 'function' ? tamilToLatin(raw || '') : String(raw || '')).toLowerCase();
                q = q.replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
                const fillers = [
                    'hey vbk', 'vbk ai', 'vbk', 'please', 'open pannu', 'open panna', 'open panu', 'open pannunga',
                    'open', 'show me', 'show', 'go to', 'goto', 'switch to', 'switch', 'launch', 'start',
                    'kaattu', 'kattu', 'kaatu', 'poganum', 'poga', 'po', 'edu', 'thira', 'pannu', 'venum',
                    'tab', 'page', 'section', 'option', 'screen', 'menu', 'tool', 'mode'
                ];
                let stripped = q;
                fillers.forEach(f => {
                    stripped = stripped.replace(new RegExp('\\b' + f + '\\b', 'g'), ' ');
                });
                return { raw: q, clean: stripped.replace(/\s+/g, ' ').trim() || q };
            }

            function v49CloseOverlays() {
                [
                    'profileDrawer', 'leftHubDrawer', 'chatDrawer', 'checkAiModal',
                    'myPostsManagerModal', 'identitySessionModal', 'timePassModal',
                    'vbkProSuiteModal', 'vbkFullScreenCalcModal', 'vbkBarcodeModal'
                ].forEach(id => {
                    const el = document.getElementById(id);
                    if (el) el.classList.add('hidden');
                });
            }

            const V49_AZ_ROUTES = [
                // --- MODES ---
                { label: 'Simple Mode', keys: ['simple mode', 'simple', 'satharana', 'eliya'], run: () => { v49CloseOverlays(); setAppMode('simple'); } },
                { label: 'Advance Mode', keys: ['advance mode', 'advance', 'advanced', 'pro mode'], run: () => { v49CloseOverlays(); setAppMode('advance'); } },

                // --- SIMPLE MODE TABS & BILLING ACTIONS ---
                { label: 'Billing', keys: ['billing', 'bill', 'bill cart', 'cart', 'pos', 'counter', 'home'], run: () => { v49CloseOverlays(); setAppMode('simple'); setSimpleTab('billing'); } },
                { label: 'Fast-20 Top Selling', keys: ['fast 20', 'fast20', 'top selling', 'fast moving', 'fast pad', 'pin product'], run: () => { v49CloseOverlays(); setAppMode('simple'); setSimpleTab('billing'); setTimeout(() => document.getElementById('fastMovingPhotoPad')?.scrollIntoView({ behavior: 'smooth' }), 120); } },
                { label: 'Barcode Scanner', keys: ['barcode', 'barcode scan', 'scan barcode', 'scanner', 'scan', 'camera scan'], run: () => { v49CloseOverlays(); openVbkBarcodeScanner(); } },
                { label: 'Loose / Gram Calculator', keys: ['loose', 'loose calc', 'gram', 'grams', 'weight', 'edai', 'non barcode', 'kg'], run: () => { v49CloseOverlays(); setAppMode('simple'); setSimpleTab('billing'); const b = document.getElementById('looseCalcBox'); if (b && b.classList.contains('hidden')) toggleLooseCalc(); } },
                { label: 'Cart Tools', keys: ['cart tools', 'counter tools', 'discount', 'carry bag', 'bag', 'token'], run: () => { v49CloseOverlays(); setAppMode('simple'); setSimpleTab('billing'); const d = document.getElementById('cartToolsDrawer'); if (d && d.classList.contains('hidden') && typeof toggleCartToolsDrawer === 'function') toggleCartToolsDrawer(); } },
                { label: 'Split Payment', keys: ['split pay', 'split payment', 'split'], run: () => { v49CloseOverlays(); if (typeof openSplitPaymentModal === 'function') openSplitPaymentModal(); } },
                { label: 'Self Billing', keys: ['self bill', 'self billing'], run: () => { v49CloseOverlays(); if (typeof openSelfBillingModal === 'function') openSelfBillingModal(); } },
                { label: 'Hold Bill', keys: ['hold bill', 'hold'], run: () => { if (typeof holdCurrentBill === 'function') holdCurrentBill(); } },
                { label: 'Recall Held Bill', keys: ['recall bill', 'recall'], run: () => { if (typeof recallHeldBill === 'function') recallHeldBill(); } },
                { label: 'Customer Slot C1', keys: ['customer 1', 'c1', 'slot 1'], run: () => { v49CloseOverlays(); setAppMode('simple'); setSimpleTab('billing'); if (typeof switchParallelCustomer === 'function') switchParallelCustomer(1); } },
                { label: 'Customer Slot C2', keys: ['customer 2', 'c2', 'slot 2'], run: () => { v49CloseOverlays(); setAppMode('simple'); setSimpleTab('billing'); if (typeof switchParallelCustomer === 'function') switchParallelCustomer(2); } },
                { label: 'Customer Slot C3', keys: ['customer 3', 'c3', 'slot 3'], run: () => { v49CloseOverlays(); setAppMode('simple'); setSimpleTab('billing'); if (typeof switchParallelCustomer === 'function') switchParallelCustomer(3); } },
                { label: 'Simple Stocks', keys: ['simple stocks', 'all stocks', 'simple stock'], run: () => { v49CloseOverlays(); setAppMode('simple'); setSimpleTab('stocks_ai'); } },
                { label: 'Profit', keys: ['profit', 'laabam', 'labam', 'cart profit', 'today profit', 'income'], run: () => { v49CloseOverlays(); setAppMode('simple'); setSimpleTab('profit'); } },

                // --- ADVANCE MODE TABS & SECTIONS ---
                { label: 'Analysis', keys: ['analysis', 'analytics', 'report', 'dashboard', 'sales report'], run: () => { v49CloseOverlays(); setAppMode('advance'); setAdvanceTab('analysis'); } },
                { label: 'Analysis More Charts', keys: ['analysis more', 'visual chart', 'charts', 'chart', 'graph', 'week chart', 'month chart'], run: () => { v49CloseOverlays(); setAppMode('advance'); setAdvanceTab('analysis'); const p = document.getElementById('analysisMorePanel'); if (p && p.classList.contains('hidden')) toggleAnalysisMorePanel(); } },
                { label: 'Stock Sales Vision', keys: ['sales vision', 'stock vision', 'vision', 'top sale', 'consistent', 'slow stock'], run: () => { v49CloseOverlays(); setAppMode('advance'); setAdvanceTab('analysis'); setTimeout(() => document.getElementById('stockSalesVisionCard')?.scrollIntoView({ behavior: 'smooth' }), 150); } },
                { label: 'Daily Cash Tally', keys: ['daily cash', 'cash kanakku', 'cash tally', 'owner alert', 'box cash', 'end of day'], run: () => { v49CloseOverlays(); setAppMode('advance'); setAdvanceTab('analysis'); setTimeout(() => document.getElementById('dailyCashOwnerTallyCard')?.scrollIntoView({ behavior: 'smooth' }), 150); } },
                { label: 'Daily Shop Expenses', keys: ['expense', 'expenses', 'selavu', 'daily expense', 'shop expense'], run: () => { v49CloseOverlays(); setAppMode('advance'); setAdvanceTab('analysis'); setTimeout(() => document.getElementById('expNote')?.scrollIntoView({ behavior: 'smooth' }), 150); } },
                { label: 'Stock Purchase History', keys: ['stock history', 'purchase history', 'stock purchase'], run: () => { v49CloseOverlays(); setAppMode('advance'); setAdvanceTab('analysis'); setTimeout(() => document.getElementById('shSupplier')?.scrollIntoView({ behavior: 'smooth' }), 150); } },
                { label: 'Stock Update & Bill Scan', keys: ['stock update', 'add stock', 'new product', 'manual entry', 'bill scan', 'ocr', 'stock ai', 'voice stock', 'scan bill'], run: () => { v49CloseOverlays(); setAppMode('advance'); setAdvanceTab('scan'); } },
                { label: 'Stocks', keys: ['stocks', 'stock', 'sarakku', 'inventory', 'advance stocks', 'stock check'], run: () => { v49CloseOverlays(); setAppMode('advance'); setAdvanceTab('stocks'); setStockFilter('all'); } },
                { label: 'Low Stocks', keys: ['low stock', 'low stocks', 'kuraivu stock', 'kammi stock'], run: () => { v49CloseOverlays(); setAppMode('advance'); setAdvanceTab('stocks'); setStockFilter('low'); } },
                { label: 'Empty Stocks', keys: ['empty stock', 'empty stocks', 'zero stock', 'out of stock', 'kaali stock'], run: () => { v49CloseOverlays(); setAppMode('advance'); setAdvanceTab('stocks'); setStockFilter('empty'); } },
                { label: 'Expiring Soon Stocks', keys: ['expiring', 'expiring soon', 'expiry'], run: () => { v49CloseOverlays(); setAppMode('advance'); setAdvanceTab('stocks'); setStockFilter('expiring'); } },
                { label: 'Expired Stocks', keys: ['expired', 'kalavathi'], run: () => { v49CloseOverlays(); setAppMode('advance'); setAdvanceTab('stocks'); setStockFilter('expired'); } },
                { label: 'High Stocks', keys: ['high stock', 'adhiga stock'], run: () => { v49CloseOverlays(); setAppMode('advance'); setAdvanceTab('stocks'); setStockFilter('high'); } },
                { label: 'Billing History', keys: ['history', 'billing history', 'bill history', 'old bills', 'past bills', 'bills'], run: () => { v49CloseOverlays(); setAppMode('advance'); setAdvanceTab('history'); } },
                { label: 'B2B Marketplace', keys: ['b2b', 'wholesale', 'vbk wholesale', 'marketplace'], run: () => { v49CloseOverlays(); setAppMode('advance'); setAdvanceTab('b2b'); setB2BSubTab('vbk_wholesale'); } },
                { label: 'Dealers Wholesale', keys: ['dealers', 'dealer wholesale', 'post dealer', 'sell wholesale', 'dealer'], run: () => { v49CloseOverlays(); setAppMode('advance'); setAdvanceTab('b2b'); setB2BSubTab('dealers_wholesale'); } },

                // --- FLOATING MODALS & CHAT CHANNELS ---
                { label: 'Check AI', keys: ['check ai', 'assistant', 'jokes', 'joke', 'tamil jokes', 'ask ai'], run: () => { v49CloseOverlays(); if (typeof openCheckAiModal === 'function') openCheckAiModal(); } },
                { label: 'Live Chat', keys: ['chat', 'live chat', 'messages', 'message', 'normal chat'], run: () => { v49CloseOverlays(); openChatDrawer(); setChatChannel('Chat'); } },
                { label: 'Buy Stock Chat', keys: ['buy stock chat', 'buy chat', 'buy stock'], run: () => { v49CloseOverlays(); openChatDrawer(); setChatChannel('Buy Stock'); } },
                { label: 'Sell Stock Chat', keys: ['sell stock chat', 'sell chat', 'sell stock'], run: () => { v49CloseOverlays(); openChatDrawer(); setChatChannel('Sell Stock'); } },
                { label: 'Whole Chat', keys: ['whole chat', 'group chat', 'shopkeepers chat'], run: () => { v49CloseOverlays(); openChatDrawer(); setChatChannel('Whole Chat'); } },
                { label: 'VBK Pro Store Suite (37 Tools)', keys: ['pro suite', 'pro store suite', 'store suite', '37 tools', 'suite', 'supermarket tools'], run: () => { v49CloseOverlays(); if (typeof openProSuiteHub === 'function') openProSuiteHub('all'); } },

                // --- RIGHT DRAWER TOOLS (ALL 18+ TOOLS) ---
                { label: 'Profile & Tools Drawer', keys: ['profile', 'drawer', 'settings', 'tools', 'right menu'], run: () => { v49CloseOverlays(); openProfileDrawer(); } },
                { label: 'My Customers & CRM', keys: ['my customers', 'customers', 'customer', 'crm', 'customer notes'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('my_customers'); } },
                { label: 'Credit Ledger', keys: ['kadan', 'kadan kanakku', 'credit', 'udhar', 'ledger'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('kadan'); } },
                { label: 'HD Voice Settings', keys: ['voice', 'hd voice', 'gemini voice', 'voice settings'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('voice'); } },
                { label: 'Full Screen Calculator', keys: ['calculator', 'calc', 'kanakku'], run: () => { v49CloseOverlays(); if (typeof openFullScreenCalculator === 'function') openFullScreenCalculator(); else { openProfileDrawer(); openAdvTool('calc'); } } },
                { label: 'Notes', keys: ['notes', 'note', 'typing notes', 'kurippu'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('notes'); } },
                { label: 'Hand Sketch Pad', keys: ['sketch', 'sketching', 'draw', 'drawing', 'hand sketch', 'varai'], run: () => { v49CloseOverlays(); if (typeof openSketchPad === 'function') openSketchPad(); } },
                { label: 'Calendar', keys: ['calendar', 'date', 'schedule', 'thedhi'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('calendar'); } },
                { label: 'My Posts', keys: ['my posts', 'posts', 'my deals'], run: () => { v49CloseOverlays(); openMyPostsManagerModal(); } },
                { label: 'Reminder', keys: ['reminder', 'reminders', 'alarm'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('reminder'); } },
                { label: 'Orders', keys: ['orders', 'my orders', 'b2b orders', 'order'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('orders'); } },
                { label: 'Requests', keys: ['requests', 'request'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('requests'); } },
                { label: 'Notifications', keys: ['notification', 'notifications', 'alerts', 'alert'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('notification'); } },
                { label: 'Time Pass Games (50)', keys: ['time pass', 'games', 'game', 'play', 'arcade', 'vilayattu'], run: () => { v49CloseOverlays(); if (typeof openTimePassModal === 'function') openTimePassModal(); } },
                { label: 'Watch & Earn', keys: ['watch and earn', 'watch earn', 'ads', 'earn'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('watch_earn'); } },
                { label: 'GST & CA Export', keys: ['gst', 'ca export', 'tax', 'gst report'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('gst'); } },
                { label: 'Day-End Tally / Z-Report', keys: ['z report', 'zreport', 'day end', 'day end tally'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('zreport'); } },
                { label: 'Barcode Maker', keys: ['barcode maker', 'barcode gen', 'label maker', 'print barcode'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('barcode_gen'); } },
                { label: 'Offer Poster', keys: ['offer poster', 'poster', 'banner'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('poster'); } },
                { label: 'Multi-Branch', keys: ['multi branch', 'branch', 'branches', 'kilai'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('branches'); } },
                { label: 'Cashier Mode', keys: ['cashier', 'cashier mode', 'staff mode'], run: () => { v49CloseOverlays(); if (typeof toggleCashierMode === 'function') toggleCashierMode(); } },
                { label: 'Special Access (Employee Link)', keys: ['special access', 'employee link', 'employee', 'staff link', 'temp link'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('special_access'); } },
                { label: 'App Theme Studio', keys: ['theme', 'themes', 'theme studio', 'color', 'dark mode', 'light mode', 'pearl', 'emerald', 'sapphire', 'titanium', 'champagne'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('theme'); } },
                { label: 'Refer to Friend', keys: ['refer', 'refer friend', 'refer to friend', 'referral'], run: () => { v49CloseOverlays(); openProfileDrawer(); openAdvTool('refer_store'); } },

                // --- LEFT HUB DRAWER (ALL 16 TOOLS) ---
                { label: 'VBK Left Hub', keys: ['left hub', 'vbk hub', 'hub', 'left menu'], run: () => { v49CloseOverlays(); if (typeof openLeftHubDrawer === 'function') openLeftHubDrawer(); } },
                { label: 'Rewards & Coins', keys: ['rewards', 'reward', 'coins', 'coin'], run: () => { v49CloseOverlays(); openLeftHubDrawer(); openLeftHubTool('rewards'); } },
                { label: 'Secret Door / Vault', keys: ['secret', 'secret door', 'vault', 'lock'], run: () => { v49CloseOverlays(); openLeftHubDrawer(); openLeftHubTool('secret'); } },
                { label: 'Trust Score', keys: ['trust', 'trust score'], run: () => { v49CloseOverlays(); openLeftHubDrawer(); openLeftHubTool('trust'); } },
                { label: 'Hardware & Printer Hub', keys: ['hardware', 'hardware hub', 'printer', 'bluetooth', 'usb', 'thermal'], run: () => { v49CloseOverlays(); openLeftHubDrawer(); openLeftHubTool('printer'); } },
                { label: 'Screen & Display Dimension', keys: ['screen', 'display', 'dimension', 'screen size', 'ipad', 'windows', 'android', 'ios'], run: () => { v49CloseOverlays(); openLeftHubDrawer(); openLeftHubTool('screen'); } },
                { label: 'Data Backup & Export', keys: ['data', 'backup', 'export', 'import', 'restore'], run: () => { v49CloseOverlays(); openLeftHubDrawer(); openLeftHubTool('data'); } },
                { label: 'Fun AI', keys: ['fun ai', 'fun'], run: () => { v49CloseOverlays(); openLeftHubDrawer(); openLeftHubTool('fun_ai'); } },
                { label: 'Doubts AI', keys: ['doubts ai', 'doubts', 'doubt'], run: () => { v49CloseOverlays(); openLeftHubDrawer(); openLeftHubTool('doubts_ai'); } },
                { label: 'B2B Partner', keys: ['b2b partner', 'partner', 'partners'], run: () => { v49CloseOverlays(); openLeftHubDrawer(); openLeftHubTool('b2b_partner'); } },
                { label: 'Jobs & Hiring', keys: ['jobs', 'job', 'hiring', 'velai'], run: () => { v49CloseOverlays(); openLeftHubDrawer(); openLeftHubTool('jobs'); } },
                { label: 'News & Market Updates', keys: ['news', 'market news', 'seithi'], run: () => { v49CloseOverlays(); openLeftHubDrawer(); openLeftHubTool('news'); } },
                { label: 'Live Updates', keys: ['live', 'live updates'], run: () => { v49CloseOverlays(); openLeftHubDrawer(); openLeftHubTool('live'); } },
                { label: 'VBK Apps', keys: ['apps', 'vbk apps'], run: () => { v49CloseOverlays(); openLeftHubDrawer(); openLeftHubTool('apps'); } },
                { label: 'Company Info', keys: ['company', 'vbk company'], run: () => { v49CloseOverlays(); openLeftHubDrawer(); openLeftHubTool('company'); } },
                { label: 'Feedback', keys: ['feedback', 'review'], run: () => { v49CloseOverlays(); openLeftHubDrawer(); openLeftHubTool('feedback'); } },

                // --- ACCOUNT MENU SECTIONS ---
                { label: 'Personal Info', keys: ['personal info', 'edit profile', 'my profile', 'account details'], run: () => { v49CloseOverlays(); openProfileDrawer(); document.getElementById('psec_personal')?.classList.remove('hidden'); } },
                { label: 'Language Change', keys: ['language', 'language change', 'mozhi', 'tamil', 'english'], run: () => { v49CloseOverlays(); openProfileDrawer(); document.getElementById('psec_lang')?.classList.remove('hidden'); } },
                { label: 'Help & Support', keys: ['help', 'support', 'help and support', 'contact'], run: () => { v49CloseOverlays(); openProfileDrawer(); document.getElementById('psec_help')?.classList.remove('hidden'); } },
                { label: 'Funds For Us', keys: ['funds', 'funds for us', 'donate'], run: () => { v49CloseOverlays(); openProfileDrawer(); document.getElementById('psec_funds')?.classList.remove('hidden'); } },
                { label: 'About & Bank QR Settings', keys: ['about', 'bank qr', 'master upi', 'upi qr', 'updates'], run: () => { v49CloseOverlays(); openProfileDrawer(); document.getElementById('psec_about')?.classList.remove('hidden'); } },
                { label: 'Logout', keys: ['logout', 'log out', 'sign out'], run: () => { if (confirm('Do you want to log out?')) logoutToAuth(); } }
            ];

            // Add all 20 Time Pass Games into A-Z Routes
            const V49_GAMES_MAP = [
                ['fruit_cut', 'Fruit Cut', ['fruit cut', 'fruit']],
                ['shop_rush', 'Shopkeeper Rush', ['shop rush', 'shopkeeper rush']],
                ['cash_change', 'Cash Counter Game', ['cash counter', 'cash change']],
                ['stock_catcher', 'Stock Catcher', ['stock catcher', 'catcher']],
                ['shelf_stack', 'Shelf Stacker', ['shelf stacker', 'shelf stack', 'stacker']],
                ['memory', 'Memory Match', ['memory match', 'memory']],
                ['tictactoe', 'Tic-Tac-Toe', ['tic tac toe', 'tictactoe', 'x o']],
                ['speed_math', 'Speed Billing Math', ['speed math', 'billing math']],
                ['snake', 'Snake Classic', ['snake', 'snake game']],
                ['reflex', 'Tap Reflex', ['tap reflex', 'reflex']],
                ['whack_mole', 'Whack-a-Mole', ['whack a mole', 'whack mole', 'mole']],
                ['color_rush', 'Color Rush', ['color rush']],
                ['emoji_spin', 'Lucky Emoji Spin', ['emoji spin', 'lucky spin', 'spin']],
                ['balloon_pop', 'Balloon Pop', ['balloon pop', 'balloon']],
                ['num_guess', 'Number Guess', ['number guess', 'guess number']],
                ['rps_battle', 'Rock Paper Scissors', ['rock paper scissors', 'rps']],
                ['jump_dodge', 'Jump & Dodge', ['jump dodge', 'jump']],
                ['word_scramble', 'Shop Word Puzzle', ['word scramble', 'word puzzle']],
                ['dice_hl', 'Dice High-Low', ['dice', 'dice high low']],
                ['aim_rush', 'Bullseye Rush', ['bullseye', 'aim rush']]
            ];
            V49_GAMES_MAP.forEach(([gid, glabel, gkeys]) => {
                V49_AZ_ROUTES.push({
                    label: glabel,
                    keys: gkeys,
                    run: () => {
                        v49CloseOverlays();
                        if (typeof openTimePassModal === 'function') openTimePassModal();
                        setTimeout(() => { if (typeof launchGame === 'function') launchGame(gid); }, 120);
                    }
                });
            });

            function v49ScoreText(query, target) {
                if (!query || !target) return 0;
                if (query === target) return 1.0;
                if (target.includes(query) && query.length >= 3) return 0.92;
                if (query.includes(target) && target.length >= 3) return 0.90;
                const fn = typeof fuzzyWordScore === 'function'
                    ? fuzzyWordScore
                    : (a, b) => (a === b ? 1 : (a.includes(b) || b.includes(a) ? 0.82 : 0));

                const qWords = query.split(' ').filter(w => w.length >= 2);
                const tWords = target.split(' ').filter(w => w.length >= 2);
                if (!qWords.length || !tWords.length) return fn(query, target);

                let total = 0;
                qWords.forEach(qw => {
                    let best = 0;
                    tWords.forEach(tw => { best = Math.max(best, fn(qw, tw)); });
                    total += best;
                });
                return total / qWords.length;
            }

            // Dynamic Layer 2: Match ANY of the 37 Pro Store Suite Tools from VBK_PRO_CATALOG
            function matchProSuiteCatalogV49(cleanQuery) {
                if (typeof VBK_PRO_CATALOG === 'undefined' || !Array.isArray(VBK_PRO_CATALOG)) return null;
                let best = null;
                let bestScore = 0;
                VBK_PRO_CATALOG.forEach(item => {
                    const nameClean = v49CleanCommand(item.name || '').clean;
                    const idClean = String(item.id || '').replace(/_/g, ' ');
                    const sc = Math.max(
                        v49ScoreText(cleanQuery, nameClean),
                        v49ScoreText(cleanQuery, idClean)
                    );
                    if (sc > bestScore) {
                        bestScore = sc;
                        best = item;
                    }
                });
                return (best && bestScore >= 0.78) ? { item: best, score: bestScore } : null;
            }

            // Dynamic Layer 3: Live DOM Auto-Discovery — finds & clicks ANY button/tile/option in the app!
            function matchAnyDomOptionV49(cleanQuery) {
                if (!cleanQuery || cleanQuery.length < 2) return null;
                const nodes = document.querySelectorAll('button, [onclick], .tool-tile, .vbk-pro-card');
                let bestEl = null;
                let bestScore = 0;
                let bestLabel = '';

                nodes.forEach(el => {
                    if (el.id === 'btnBillingAiStart' || el.id === 'btnBillingAiStop' || el.id === 'vbkSiriMicBtn') return;
                    const rawTxt = (el.innerText || el.getAttribute('title') || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
                    if (!rawTxt || rawTxt.length > 55) return;
                    const normTxt = v49CleanCommand(rawTxt).clean;
                    if (!normTxt || normTxt.length < 2) return;

                    const sc = v49ScoreText(cleanQuery, normTxt);
                    if (sc > bestScore) {
                        bestScore = sc;
                        bestEl = el;
                        bestLabel = rawTxt;
                    }
                });

                if (bestEl && bestScore >= 0.80) {
                    return {
                        label: bestLabel,
                        score: bestScore,
                        run: () => {
                            v49CloseOverlays();
                            if (bestEl.closest('#profileDrawer') && typeof openProfileDrawer === 'function') openProfileDrawer();
                            else if (bestEl.closest('#leftHubDrawer') && typeof openLeftHubDrawer === 'function') openLeftHubDrawer();
                            else if (bestEl.closest('#timePassModal') && typeof openTimePassModal === 'function') openTimePassModal();
                            else if (bestEl.closest('#vbkProSuiteModal') && typeof openProSuiteHub === 'function') openProSuiteHub('all');
                            setTimeout(() => { try { bestEl.click(); } catch (e) { } }, 90);
                        }
                    };
                }
                return null;
            }

            // Master VBK AI Universal Navigator (Works from Siri/Wake AI + Anywhere in App)
            window.vbkAiOpenAnythingV49 = function (rawCmd) {
                const { raw, clean } = v49CleanCommand(rawCmd);
                if (!clean) return null;

                // 1. Check A-Z Route Registry
                let bestRoute = null;
                let bestScore = 0;
                for (const r of V49_AZ_ROUTES) {
                    for (const k of r.keys) {
                        const sc = Math.max(v49ScoreText(clean, k), v49ScoreText(raw, k));
                        if (sc > bestScore) {
                            bestScore = sc;
                            bestRoute = r;
                        }
                    }
                }

                // 2. Check all 37 Pro Store Suite Tools
                const proHit = matchProSuiteCatalogV49(clean);
                if (proHit && proHit.score > bestScore) {
                    return {
                        label: proHit.item.name,
                        run: () => {
                            v49CloseOverlays();
                            if (typeof openProSuiteTool === 'function') openProSuiteTool(proHit.item.id);
                        }
                    };
                }

                if (bestRoute && bestScore >= 0.76) {
                    return bestRoute;
                }

                // 3. Fallback: Live DOM Auto-Discovery across every button/tile/card in the app
                const domHit = matchAnyDomOptionV49(clean);
                if (domHit) return domHit;

                return null;
            };

            // Override executeVbkSiriCommand so VBK AI supports 100% of A-Z app options!
            window.executeVbkSiriCommand = function (rawCmd) {
                const text = String(rawCmd || '').trim();
                if (!text) return;
                const statusEl = document.getElementById('vbkSiriStatus');
                const match = window.vbkAiOpenAnythingV49(text);

                if (match) {
                    if (statusEl) statusEl.textContent = `⚡ Opening ${match.label}...`;
                    if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                    setTimeout(() => {
                        if (typeof closeVbkSiriAi === 'function') closeVbkSiriAi();
                        match.run();
                    }, 180);
                    return;
                }

                if (statusEl) {
                    statusEl.textContent = `❓ "${text}" did not match — say any option/tab/tool name in the app`;
                }
            };
        })();
    