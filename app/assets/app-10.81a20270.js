
        // =========================================================================
        // VBK v47 UPGRADE:
        // 1. Optional Barcode in Manual Product Entry, Bill Photo/Camera OCR Barcode
        //    Auto-Extract + Edit, and Stock Card 🏷️ Barcode Link/Edit + Instant Scan Load
        // 2. Rock-Solid Continuous Hands-Free Billing AI (Never drops or stutters;
        //    auto-recovers on silence/end until "Bill" or "Exit/Stop" is spoken;
        //    full Tamil + English supermarket/dept/juice dictionary + 1..100000 numbers)
        // 3. Dedicated STOCK AI (Same hands-free engine for voice stock entry/update:
        //    "Thakkali, 10kg, 20, 25, 12 bar 26")
        // 4. Siri-like VBK AI Voice Navigator (5-tap on VBK Store header -> wakes up
        //    with Siri glow & jumps to any screen/tool in < 1 second)
        // =========================================================================

        // ---------- 1. COMPLETE BARCODE SYSTEM (MANUAL OPTIONAL + BILL OCR + STOCK CARD + INSTANT SCAN) ----------
        let vbkBarcodeTargetInputId = null;

        function openBarcodeScannerForTarget(inputId) {
            vbkBarcodeTargetInputId = inputId;
            openVbkBarcodeScanner();
        }

        const _origCloseVbkBarcodeScannerV47 = closeVbkBarcodeScanner;
        closeVbkBarcodeScanner = function () {
            vbkBarcodeTargetInputId = null;
            _origCloseVbkBarcodeScannerV47();
        };

        const _origHandleScannedBarcodeV47 = handleScannedBarcodeValue;
        handleScannedBarcodeValue = function (rawCode) {
            const code = (rawCode || '').trim();
            if (!code) return;
            if (vbkBarcodeTargetInputId) {
                const targetEl = document.getElementById(vbkBarcodeTargetInputId);
                if (targetEl) {
                    targetEl.value = code;
                    targetEl.dispatchEvent(new Event('change', { bubbles: true }));
                }
                if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                const banner = document.getElementById('barcodeDetectedBanner');
                if (banner) {
                    banner.classList.remove('hidden');
                    banner.innerHTML = `✅ Barcode <b>${code}</b> captured!`;
                }
                setTimeout(() => {
                    closeVbkBarcodeScanner();
                }, 450);
                return;
            }
            // Instant load & add to cart in Billing mode
            if (!currentUser) return;
            const banner = document.getElementById('barcodeDetectedBanner');
            const found = (currentUser.products || []).find(p =>
                (p.barcode && String(p.barcode).trim().toLowerCase() === code.toLowerCase()) ||
                (p.name && p.name.trim().toLowerCase() === code.toLowerCase())
            );
            if (found) {
                addToCart(found.id, 1);
                if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                if (banner) {
                    banner.classList.remove('hidden');
                    banner.innerHTML = `✅ Loaded <b>${admEscHtml(found.name)}</b> (₹${found.sell}) • Barcode: <b>${code}</b>`;
                }
                const mInp = document.getElementById('manualBarcodeInput');
                if (mInp) mInp.value = '';
            } else {
                _origHandleScannedBarcodeV47(code);
            }
        };

        // Enhance addNewProduct to save optional barcode
        const _origAddNewProductV47 = addNewProduct;
        addNewProduct = function () {
            const bcVal = (document.getElementById('newProdBarcode')?.value || '').trim();
            const nameVal = (document.getElementById('newProdName')?.value || '').trim();
            _origAddNewProductV47();
            if (bcVal && nameVal && currentUser && Array.isArray(currentUser.products)) {
                const saved = currentUser.products.find(p => p.name.toLowerCase() === nameVal.toLowerCase());
                if (saved) {
                    saved.barcode = bcVal;
                    saveUser();
                    renderAll();
                }
            }
            const bcInp = document.getElementById('newProdBarcode');
            if (bcInp) bcInp.value = '';
        };

        // Enhance Bill OCR Scanner to auto-detect barcodes (EAN-8/12/13/14) & allow manual/scan barcode per item
        const _origHandleSmartBillV47 = handleSmartBillRecognition;
        handleSmartBillRecognition = async function (e) {
            await _origHandleSmartBillV47(e);
            try {
                const raw = document.getElementById('rawOcrPreview')?.value || '';
                const lines = raw.split('\n').map(l => l.trim()).filter(Boolean);
                const bcMatches = raw.match(/\b\d{8,14}\b/g) || [];
                if (pendingScanItems && pendingScanItems.length > 0) {
                    pendingScanItems.forEach((it, idx) => {
                        if (!it.barcode) {
                            const lineMatch = lines.find(l => l.toLowerCase().includes((it.name || '').toLowerCase().slice(0, 5)));
                            const lineBc = lineMatch ? (lineMatch.match(/\b\d{8,14}\b/) || [])[0] : '';
                            it.barcode = lineBc || bcMatches[idx] || '';
                        }
                    });
                    renderScannedConfirmList(pendingScanItems);
                }
            } catch (err) { }
        };

        const _origRenderScannedConfirmV47 = renderScannedConfirmList;
        renderScannedConfirmList = function (items) {
            _origRenderScannedConfirmV47(items);
            const container = document.getElementById('scannedItemsList');
            if (!container) return;
            const cards = container.children;
            pendingScanItems.forEach((it, i) => {
                const card = cards[i];
                if (!card || card.querySelector('.vbk-ocr-bc-row')) return;
                const row = document.createElement('div');
                row.className = 'vbk-ocr-bc-row flex gap-1.5 items-center pt-1';
                row.innerHTML = `
          <input id="ocrBcInp_${i}" value="${admEscHtml(it.barcode || '')}" onchange="pendingScanItems[${i}].barcode=this.value.trim()" placeholder="Barcode (Auto / Optional)" class="flex-1 px-2 py-1 rounded bg-white border text-[11px] font-mono" />
          <button type="button" onclick="openBarcodeScannerForTarget('ocrBcInp_${i}')" class="px-2 py-1 rounded bg-amber-300 text-slate-950 font-black text-[10px]">📷 Scan</button>
        `;
                card.appendChild(row);
            });
        };

        const _origCommitScannedStockV47 = commitScannedStock;
        commitScannedStock = function () {
            const snapshot = (pendingScanItems || []).map(x => ({ name: (x.name || '').trim(), barcode: (x.barcode || '').trim() }));
            _origCommitScannedStockV47();
            if (currentUser && Array.isArray(currentUser.products)) {
                snapshot.forEach(s => {
                    if (s.name && s.barcode) {
                        const p = currentUser.products.find(x => x.name.toLowerCase() === s.name.toLowerCase());
                        if (p) p.barcode = s.barcode;
                    }
                });
                saveUser();
                renderAll();
            }
        };

        // Add 🏷️ Barcode link/edit button on every Stock Card in Simple & Advance Stocks
        function editStockProductBarcode(pid) {
            const p = (currentUser.products || []).find(x => String(x.id) === String(pid));
            if (!p) return;
            const val = prompt(`Enter or Scan Barcode for "${p.name}" (Leave blank to clear):`, p.barcode || '');
            if (val === null) return;
            p.barcode = val.trim();
            saveUser();
            renderAll();
            alert(p.barcode ? `✅ Barcode "${p.barcode}" linked to ${p.name}!` : `Barcode cleared for ${p.name}.`);
        }

        const _origRenderSimpleAllStocksV47 = renderSimpleAllStocks;
        renderSimpleAllStocks = function () {
            _origRenderSimpleAllStocksV47();
            const q = (document.getElementById('simStockSearch')?.value || '').trim().toLowerCase();
            const b = getStockBuckets();
            let arr = b[simpleStockFilter] || b.all;
            if (q) arr = window.vbkRankSearchResults(arr.filter(p => String(p.name || '').toLowerCase().includes(q) || String(p.serialNo || '').toLowerCase().includes(q) || String(p.barcode || '').toLowerCase().includes(q) || String(p.category || '').toLowerCase().includes(q)), q);
            const rows = document.getElementById('simpleAllStocksList')?.children || [];
            arr.forEach((p, idx) => {
                const row = rows[idx];
                if (!row || row.querySelector('.vbk-bc-tag-btn')) return;
                const rightGroup = row.lastElementChild;
                if (rightGroup) {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'vbk-bc-tag-btn px-2 py-1 rounded-lg bg-amber-400/20 border border-amber-300/40 text-amber-200 font-bold text-[10px]';
                    btn.title = p.barcode ? `Barcode: ${p.barcode}` : 'Add Barcode';
                    btn.textContent = p.barcode ? `🏷️ ${p.barcode.slice(-4)}` : '🏷️ +BC';
                    btn.onclick = () => editStockProductBarcode(p.id);
                    rightGroup.insertBefore(btn, rightGroup.firstChild);
                }
            });
        };

        const _origRenderProStocksV47 = renderProStocks;
        renderProStocks = function () {
            _origRenderProStocksV47();
            const b = getStockBuckets();
            const list = b[stockFilter] || b.all;
            const rows = document.getElementById('proStockList')?.children || [];
            list.forEach((p, idx) => {
                const row = rows[idx];
                if (!row || row.querySelector('.vbk-bc-tag-btn')) return;
                const rightGroup = row.lastElementChild;
                if (rightGroup) {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'vbk-bc-tag-btn px-2 py-1 rounded-xl bg-amber-400/20 border border-amber-300/40 text-amber-200 font-bold text-[10px]';
                    btn.title = p.barcode ? `Barcode: ${p.barcode}` : 'Add Barcode';
                    btn.textContent = p.barcode ? `🏷️ ${p.barcode}` : '🏷️ +Barcode';
                    btn.onclick = () => editStockProductBarcode(p.id);
                    rightGroup.insertBefore(btn, rightGroup.firstChild);
                }
            });
        };

        // ---------- 2. EXPANDED TAMIL + ENGLISH DICTIONARY (DEPT STORE + JUICE STORE + SPICES) ----------
        if (Array.isArray(VBK_SYNONYM_GROUPS)) {
            VBK_SYNONYM_GROUPS.push(
                ['manjal thool', 'manjal thul', 'manjal', 'turmeric powder', 'turmeric power', 'turmeric', 'மஞ்சள் தூள்', 'மஞ்சள்'],
                ['milagai thool', 'milagai thul', 'chilli powder', 'red chilli powder', 'மிளகாய் தூள்'],
                ['malli thool', 'malli thul', 'coriander powder', 'dhania powder', 'மல்லி தூள்', 'கொத்தமல்லி தூள்'],
                ['sambar thool', 'sambar thul', 'sambar powder', 'சாம்பார் தூள்'],
                ['rasam thool', 'rasam thul', 'rasam powder', 'ரசம் தூள்'],
                ['garam masala', 'கரம் மசாலா'],
                ['chicken masala', 'சிக்கன் மசாலா'],
                ['mutton masala', 'மட்டன் மசாலா'],
                ['biryani masala', 'பிரியாணி மசாலா'],
                ['pepper powder', 'milagu thool', 'milagu thul', 'மிளகு தூள்'],
                ['jeera powder', 'seeraga thool', 'seeraga thul', 'சீரக தூள்'],
                // Juice Store & Cool Bar Words
                ['lemon juice', 'elumichai juice', 'lime juice', 'fresh lime', 'எலுமிச்சை ஜூஸ்', 'லெமன் ஜூஸ்'],
                ['orange juice', 'ஆரஞ்சு ஜூஸ்'],
                ['apple juice', 'ஆப்பிள் ஜூஸ்'],
                ['mango juice', 'maampazha juice', 'மாம்பழ ஜூஸ்'],
                ['watermelon juice', 'tharpusani juice', 'தர்பூசணி ஜூஸ்'],
                ['pineapple juice', 'annasi juice', 'அன்னாசி ஜூஸ்'],
                ['grape juice', 'drakshai juice', 'திராட்சை ஜூஸ்'],
                ['pomegranate juice', 'madhulai juice', 'மாதுளை ஜூஸ்'],
                ['sugarcane juice', 'karumbu juice', 'கரும்பு ஜூஸ்'],
                ['rose milk', 'ரோஸ் மில்க்'],
                ['badam milk', 'பாதாம் பால்', 'பாதாம் மில்க்'],
                ['cold coffee', 'கோல்ட் காபி'],
                ['milkshake', 'milk shake', 'மில்க் ஷேக்'],
                ['chocolate milkshake', 'சாக்லேட் மில்க் ஷேக்'],
                ['vanilla milkshake', 'வெண்ணிலா மில்க் ஷேக்'],
                ['strawberry milkshake', 'ஸ்ட்ராபெர்ரி மில்க் ஷேக்'],
                ['oreo milkshake', 'ஓரியோ மில்க் ஷேக்'],
                ['lassi', 'sweet lassi', 'mango lassi', 'லஸ்ஸி'],
                ['falooda', 'பலூடா'],
                ['jigarthanda', 'ஜிகர்தண்டா'],
                ['sarbath', 'nannari sarbath', 'சர்பத்', 'நன்னாரி சர்பத்'],
                ['soda', 'lime soda', 'salt soda', 'sweet soda', 'சோடா'],
                ['tender coconut', 'elaneer', 'இளநீர்'],
                // Departmental Store Essentials
                ['toothpaste', 'colgate', 'pepsodent', 'close up', 'dabur red', 'பற்பசை', 'பேஸ்ட்'],
                ['toothbrush', 'brush', 'பிரஷ்'],
                ['bathing soap', 'hamam', 'lux', 'lifebuoy', 'cinthol', 'pears', 'dove', 'mysore sandal', 'சோப்பு'],
                ['washing powder', 'surf excel', 'ariel', 'rin', 'tide', 'wheel', 'சலவை தூள்'],
                ['dishwash', 'vim', 'pril', 'exo', 'பாத்திரம் கழுவும் சோப்பு'],
                ['shampoo', 'clinic plus', 'head and shoulders', 'sunsilk', 'meera', 'dove shampoo', 'ஷாம்பூ'],
                ['hair oil', 'parachute', 'coconut oil', 'வளர்ப்பு எண்ணெய்', 'தேங்காய் எண்ணெய்'],
                ['agarbathi', 'incense sticks', 'cycle agarbathi', 'ஊதுபத்தி'],
                ['camphor', 'karpooram', 'கற்பூரம்'],
                ['matchbox', 'theepetti', 'தீப்பெட்டி'],
                ['tissue', 'tissue paper', 'napkin', 'டிஷ்யூ'],
                ['diaper', 'pampers', 'mamy poko', 'டயபர்']
            );
        }

        // ---------- 2B. ROCK-SOLID CONTINUOUS BILLING AI (NO AUTO-STOP / NO STUTTER LOOP) ----------
        let billingWatchdogTimer = null;

        function startBillingWatchdog() {
            clearInterval(billingWatchdogTimer);
            billingWatchdogTimer = setInterval(() => {
                if (!billingAiActive) {
                    clearInterval(billingWatchdogTimer);
                    return;
                }
                // If browser silently dropped recognition without user tapping Stop or saying Bill/Exit, restart immediately!
                if (!billingAiListening && !isVbkIosDevice()) {
                    startBillingMicCycle();
                }
            }, 650);
        }

        const VBK_ALLOWED_VOICE_LANGS = new Set(['auto', 'en-IN', 'ta-IN', 'hi-IN', 'ml-IN', 'kn-IN', 'te-IN']);
        const VBK_VOICE_LANG_META = {
            'auto': { pillId: 'auto', shortLbl: '🌐 Auto', chipCls: 'bg-amber-300 text-slate-950' },
            'en-IN': { pillId: 'en', shortLbl: '🇬🇧 EN', chipCls: 'bg-cyan-300 text-slate-950' },
            'ta-IN': { pillId: 'ta', shortLbl: 'தமிழ்', chipCls: 'bg-emerald-400 text-slate-950' },
            'hi-IN': { pillId: 'hi', shortLbl: 'हिन्दी', chipCls: 'bg-amber-400 text-slate-950' },
            'ml-IN': { pillId: 'ml', shortLbl: 'മലയാളം', chipCls: 'bg-teal-300 text-slate-950' },
            'kn-IN': { pillId: 'kn', shortLbl: 'ಕನ್ನಡ', chipCls: 'bg-rose-300 text-slate-950' }
        };
        function updateVoiceLangPillGroup(prefix, activeLang, baseExtra = '') {
            ['auto', 'en', 'ta', 'hi', 'ml', 'kn'].forEach(k => {
                const full = k === 'auto' ? 'auto' : `${k}-IN`;
                const el = document.getElementById(`${prefix}_${k}`);
                if (!el) return;
                const isAct = activeLang === full;
                const cls = VBK_VOICE_LANG_META[full].chipCls;
                el.className = isAct
                    ? `px-2 py-0.5 rounded-full ${cls} font-black transition${baseExtra}`
                    : `px-2 py-0.5 rounded-full text-slate-200 transition${baseExtra}`;
            });
        }

        // Support seamless 6-Language switching: Auto, English, Tamil, Hindi, Malayalam, Kannada
        setBillingMicLang = function (lang) {
            billingMicLang = VBK_ALLOWED_VOICE_LANGS.has(lang) ? lang : 'auto';
            window.billingMicLang = billingMicLang;
            if (currentUser) {
                currentUser.billingMicLang = billingMicLang;
                saveUser();
            }
            updateVoiceLangPillGroup('billMicLang', billingMicLang);
            updateVoiceLangPillGroup('fsMicLang', billingMicLang);
            const fsBtn = document.getElementById('fsAiLangToggleBtn');
            if (fsBtn) fsBtn.textContent = (VBK_VOICE_LANG_META[billingMicLang] || VBK_VOICE_LANG_META['auto']).shortLbl;

            if (billingAiActive && billingAiRec) {
                try { billingAiRec.stop(); } catch (e) { }
            }
            if (typeof window._v83RestartMicForLang === 'function') window._v83RestartMicForLang();
            if (billingAiActive) {
                const lbl = (VBK_VOICE_LANG_META[billingMicLang] || VBK_VOICE_LANG_META['auto']).shortLbl;
                setBillingAiStatus(`🟢 ${lbl} Continuous Voice ON — Speak items clearly`);
            }
        };
        window.setBillingMicLang = setBillingMicLang;

        window.setAllVoiceLanguages = function (lang) {
            const clean = VBK_ALLOWED_VOICE_LANGS.has(lang) ? lang : 'auto';
            if (typeof setBillingMicLang === 'function') setBillingMicLang(clean);
            if (typeof setStockMicLang === 'function') setStockMicLang(clean);
            if (typeof setLooseMicLang === 'function') setLooseMicLang(clean);
        };

        // Stable continuous recognition for Android / Desktop (uses continuous = true + interim processing)
        startBillingMicCycle = function () {
            if (isVbkIosDevice()) {
                return _origStartBillingMicCycleIos();
            }
            if (!billingAiActive || billingAiListening) return;
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SR) {
                setBillingAiStatus('⚠️ Use Google Chrome for the live mic');
                return;
            }
            if (window.location.protocol === 'file:' || !window.isSecureContext) {
                setBillingAiStatus('⚠️ An HTTPS link is needed for the mic to work');
                billingAiActive = false;
                updateBillingAiUi();
                return;
            }

            try {
                const rec = new SR();
                rec.lang = (!billingMicLang || billingMicLang === 'auto' || billingMicLang === 'tanglish') ? 'en-IN' : billingMicLang;
                rec.continuous = true;
                rec.interimResults = true;
                rec.maxAlternatives = 5;

                let processedIndex = -1;

                rec.onstart = () => {
                    billingAiListening = true;
                    processedIndex = -1;
                    updateBillingAiUi();
                    setBillingAiStatus(billingMicLang === 'auto'
                        ? '🟢 Non-Stop Multi-Lang Mic ON — Speak Tamil, English or any language'
                        : (billingMicLang === 'ta-IN'
                            ? '🟢 Stable Mic ON — Solla solla accurate-aa bill aagum ("Bill" / "Exit" solra vara)'
                            : '🟢 Stable Mic ON — Speak items & qty ("Bill" or "Exit" to finish)'));
                };

                rec.onresult = (ev) => {
                    if (!billingAiActive) return;
                    for (let i = ev.resultIndex; i < ev.results.length; i++) {
                        const resObj = ev.results[i];
                        const alts = [];
                        for (let a = 0; a < resObj.length; a++) {
                            const t = (resObj[a]?.transcript || '').trim();
                            if (t) alts.push(t);
                        }
                        if (!alts.length) continue;

                        if (resObj.isFinal && i > processedIndex) {
                            processedIndex = i;
                            setBillingAiCaption('🎤 ' + alts[0]);
                            processBillingUtteranceOnce(alts);
                        } else if (!resObj.isFinal) {
                            setBillingAiCaption('🎤 ' + alts[0]);
                        }
                    }
                };

                rec.onerror = (ev) => {
                    billingAiListening = false;
                    if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
                        billingAiActive = false;
                        clearInterval(billingWatchdogTimer);
                        updateBillingAiUi();
                        setBillingAiStatus('⚠️ Allow Microphone in browser settings');
                    }
                    // For 'no-speech', 'aborted', or 'network', keep billingAiActive = true; watchdog/onend restarts seamlessly
                };

                rec.onend = () => {
                    billingAiListening = false;
                    if (billingAiActive) {
                        clearTimeout(billingAiRestartTimer);
                        billingAiRestartTimer = setTimeout(startBillingMicCycle, 80);
                    }
                };

                billingAiRec = rec;
                rec.start();
                startBillingWatchdog();
            } catch (e) {
                billingAiListening = false;
            }
        };

        const _origStopBillingAiV47 = stopBillingAi;
        stopBillingAi = function () {
            clearInterval(billingWatchdogTimer);
            _origStopBillingAiV47();
        };

        // Make sure saying "Bill" completes checkout and stops mic cleanly if requested, or keeps ready
        const _origHandleBillingSpokenV47 = handleBillingVoiceSpoken;
        handleBillingVoiceSpoken = function (raw) {
            const q = normalizeSpokenNumbers(raw);
            if (/\b(bill podu|bill pannu|save bill|complete bill|checkout|final bill|cash bill|upi bill|card bill|kadan bill)\b/i.test(q) && !matchStoreStockItem(q)) {
                if ((currentUser.cart || []).length > 0) {
                    const mode = (q.includes('upi') || q.includes('gpay') || q.includes('phonepe')) ? 'UPI' : q.includes('card') ? 'Card' : q.includes('kadan') ? 'Kadan' : 'Cash';
                    const tot = getCartTotal();
                    checkoutBill(mode);
                    playQuickAddBeep();
                    stopBillingAi();
                    setBillingAiStatus(`✅ ${mode} Bill ₹${tot} Generated!`);
                } else {
                    setBillingAiStatus('⚠️ Cart is empty — say an item');
                }
                return;
            }
            _origHandleBillingSpokenV47(raw);
        };

        // ---------- 3. STOCK AI (HANDS-FREE VOICE STOCK ENTRY & UPDATE) ----------
        // Format: "thakkali, 10kg, 20, 25, 12 bar 26" -> Name, Qty+Unit, Buy Rate, Sell Rate, Expiry (optional)
        let stockAiActive = false;
        let stockAiRec = null;
        let stockAiListening = false;
        let stockAiWatchdog = null;
        let stockMicLang = 'auto';

        function setStockMicLang(lang) {
            stockMicLang = VBK_ALLOWED_VOICE_LANGS.has(lang) ? lang : 'auto';
            window.stockMicLang = stockMicLang;
            if (currentUser) {
                currentUser.stockMicLang = stockMicLang;
                saveUser();
            }
            updateVoiceLangPillGroup('stkMicLang', stockMicLang);
            if (stockAiActive) {
                if (stockIosVadMic) {
                    const shouldRestart = Boolean(window.vbkCreateIosContinuousMic);
                    try { stockIosVadMic.stop(); } catch (_) { }
                    stockIosVadMic = null;
                    stockAiActive = false;
                    stockAiListening = false;
                    if (shouldRestart) toggleStockAiStart();
                } else if (stockAiRec) {
                    try { stockAiRec.stop(); } catch (e) { }
                }
            }
        }
        window.setStockMicLang = setStockMicLang;

        function updateStockAiUi() {
            const dot = document.getElementById('stockAiDot');
            const wave = document.getElementById('stockWaveAnim');
            const btnStart = document.getElementById('btnStockAiStart');
            const btnIcon = document.getElementById('btnStockAiIcon');
            const btnLbl = document.getElementById('btnStockAiLabel');
            const btnStop = document.getElementById('btnStockAiStop');
            if (!btnStart) return;

            if (stockAiActive) {
                btnStop.classList.remove('hidden');
                btnStart.className = 'px-3.5 py-2.5 rounded-full bg-rose-500 text-white font-black text-xs flex items-center gap-1.5 shadow-lg mic-listening-glow transition';
                btnIcon.textContent = '🔴';
                btnLbl.textContent = 'Listening';
                if (dot) dot.className = 'w-2.5 h-2.5 rounded-full bg-rose-400 animate-ping shrink-0';
                if (wave) { wave.classList.remove('hidden'); wave.classList.add('flex'); }
            } else {
                btnStop.classList.add('hidden');
                btnStart.className = 'px-3.5 py-2.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg transition active:scale-95';
                btnIcon.textContent = '🎙️';
                btnLbl.textContent = 'Start';
                if (dot) dot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0';
                if (wave) { wave.classList.add('hidden'); wave.classList.remove('flex'); }
            }
        }

        function setStockAiStatus(txt) {
            const el = document.getElementById('stockAiStatusText');
            if (el) el.textContent = txt;
        }

        let _stockLastWords = '';
        function setStockAiCaption(txt, hearing) {
            const el = document.getElementById('stockLiveSpokenCaption');
            if (!el) return;
            el.style.display = 'block';
            el.style.visibility = 'visible';
            el.style.opacity = '1';
            el.style.fontSize = '18px';
            el.style.lineHeight = '1.4';
            el.style.minHeight = '52px';
            el.style.color = '#ffffff';
            el.style.fontWeight = '800';
            el.style.border = '2px solid rgba(52,211,153,.75)';
            el.style.background = 'rgba(0,0,0,.55)';
            const clean = String(txt || '').trim();
            if (hearing) {
                el.textContent = _stockLastWords
                    ? '🎤 Hearing you… ' + _stockLastWords
                    : '🎤 Hearing you… speak product, qty, buy & sell rate';
                return;
            }
            if (clean && !/Listening|Live stock voice words/i.test(clean)) {
                _stockLastWords = clean.replace(/^📦🎤\s*/, '');
            }
            el.textContent = clean;
        }

        let stockIosVadMic = null;
        let stockRecFailures = 0;
        async function toggleStockAiStart() {
            if (!stockAiActive) {
                if (typeof window.vbkUnlockVoiceAudioSession === 'function') window.vbkUnlockVoiceAudioSession();
                if (typeof window.vbkReleaseAllActiveMics === 'function') window.vbkReleaseAllActiveMics('stock');
                else if (billingAiActive) stopBillingAi();
                stockAiActive = true;
                stockRecFailures = 0;
                updateStockAiUi();
                setStockAiStatus('🟢 Stock AI ON — Speak in English, Tamil, Hindi, Malayalam, or Kannada...');
                setStockAiCaption('📦🎤 Listening — speak product, weight/qty, buy & sell rate...');
                const isElectronDesk = typeof window.isVbkElectronApp === 'function' && window.isVbkElectronApp();
                if (((typeof isVbkIosDevice === 'function' && isVbkIosDevice()) || isElectronDesk) && typeof window.vbkCreateIosContinuousMic === 'function') {
                    stockIosVadMic = window.vbkCreateIosContinuousMic({
                        langHint: stockMicLang,
                        targetMode: 'stock',
                        onStatus: (s) => { if (stockAiActive) setStockAiStatus(s); },
                        onLiveMeter: (_lvl, _el, isVoice) => {
                            if (stockAiActive && isVoice) { setStockAiStatus('🎙️ Hearing voice — speak product & rate...'); setStockAiCaption('', true); }
                        },
                        onHearing: () => { if (stockAiActive) { setStockAiStatus('🟢 Listening'); setStockAiCaption('', true); } },
                        onTranscript: (txt) => {
                            if (!stockAiActive || !txt) return;
                            setStockAiCaption('📦🎤 ' + txt);
                            parseStockAiUtterance(txt);
                        },
                        onAudioFallbackNeeded: (reason) => {
                            stockIosVadMic = null;
                            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
                            if (SR && stockAiActive && !window._stkTriedWebSpeech404) {
                                window._stkTriedWebSpeech404 = true;
                                startStockMicCycle();
                                return;
                            }
                            if (typeof window.vbkOfferGeminiKeyOnEdge404 === 'function' && window.vbkOfferGeminiKeyOnEdge404(reason, () => {
                                if (stockAiActive) toggleStockAiStart();
                            })) return;
                            stockAiActive = false;
                            stockAiListening = false;
                            updateStockAiUi();
                            setStockAiStatus(!navigator.onLine
                                ? '📴 Offline mode — Voice mic needs internet (or OS Offline Voice). Type stock item below.'
                                : '⚠️ Voice AI is not ready yet. Please add the AI key in Settings.');
                        },
                        onError: (msg) => {
                            stockAiActive = false;
                            stockAiListening = false;
                            updateStockAiUi();
                            setStockAiStatus(msg);
                            alert(msg);
                        }
                    });
                    const ok = await stockIosVadMic.start();
                    stockAiListening = Boolean(ok);
                    updateStockAiUi();
                    return;
                }
                startStockMicCycle();
                clearInterval(stockAiWatchdog);
                stockAiWatchdog = setInterval(() => {
                    if (!stockAiActive) { clearInterval(stockAiWatchdog); return; }
                    if (!stockAiListening && !stockIosVadMic) startStockMicCycle();
                }, 700);
            }
        }

        function stopStockAi() {
            stockAiActive = false;
            stockAiListening = false;
            clearInterval(stockAiWatchdog);
            if (stockIosVadMic) {
                try { stockIosVadMic.stop(); } catch (e) { }
                stockIosVadMic = null;
            }
            if (stockAiRec) {
                try { stockAiRec.abort(); } catch (e) { }
                stockAiRec = null;
            }
            setStockAiCaption('');
            setStockAiStatus('Stopped — press Start to turn on Stock AI');
            updateStockAiUi();
        }

        function parseStockAiUtterance(rawText) {
            let s = normalizeSpokenNumbers(rawText);
            if (/(^|\s)(stop|podhum|bye|close|exit|niruthu)(\s|$)/.test(s)) {
                stopStockAi();
                return;
            }

            // Extract optional serial number ("serial 109" / "serial number 2")
            let spokenSerial = '';
            const snMatch = s.match(/\b(?:serial|seriyal|s\.?\s*no\.?|sl\.?\s*no\.?|சீரியல்)\s*(?:no\.?|number|num|#)?\s*[:#-]?\s*([a-z0-9-]+)\b/i);
            if (snMatch) {
                spokenSerial = String(snMatch[1] || '').trim();
                s = s.replace(snMatch[0], ' ');
            }

            // Extract optional category if spoken
            let spokenCategory = '';
            const catMatch = s.match(/\bcategory\s*(?:is|=|:)?\s*(vegetables|fruits|grocery|masalas|dairy|snacks|oils|beverages|personal care|general)\b/i);
            if (catMatch) {
                spokenCategory = catMatch[1].charAt(0).toUpperCase() + catMatch[1].slice(1).toLowerCase();
                s = s.replace(catMatch[0], ' ');
            }

            // Extract optional expiry like "12/26", "12 bar 26", "12 slash 26", "12/2026"
            let expiryIso = '';
            const expRegex = /(\d{1,2})\s*(?:\/|bar|by|slash|-)\s*(\d{2,4})/i;
            const expMatch = s.match(expRegex);
            if (expMatch) {
                const mm = String(Math.min(12, Math.max(1, Number(expMatch[1])))).padStart(2, '0');
                let yy = String(expMatch[2]);
                if (yy.length === 2) yy = '20' + yy;
                expiryIso = `${yy}-${mm}-28`;
                s = s.replace(expRegex, ' ');
            }

            // Extract unit + explicit quantity-unit pair first so rate never steals quantity
            let unit = '';
            let taggedQty = null;
            let sRem = s;

            const qtyUnitMatch = sRem.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|kilogram|kilograms|g|gm|gms|gram|grams|l|ltr|litre|liter|litres|liters|ml|millilitre|milliliter|pcs|pc|piece|pieces|packet|pack|box|bottle|qty|quantity)\b/i);
            if (qtyUnitMatch) {
                taggedQty = Number(qtyUnitMatch[1]);
                const uRaw = qtyUnitMatch[2].toLowerCase();
                if (/^(kg|kilo)/.test(uRaw)) unit = 'kg';
                else if (/^g/.test(uRaw)) unit = 'g';
                else if (/^(l|ltr|lit)/.test(uRaw)) unit = 'l';
                else if (/^ml|millilit/.test(uRaw)) unit = 'ml';
                else unit = 'pcs';
                sRem = sRem.replace(qtyUnitMatch[0], ' ');
            } else {
                if (/\b(kg|kilo|kilos|kilogram|kilograms)\b/i.test(sRem)) unit = 'kg';
                else if (/\b(g|gm|gms|gram|grams)\b/i.test(sRem)) unit = 'g';
                else if (/\b(l|ltr|litre|liter|litres|liters)\b/i.test(sRem)) unit = 'l';
                else if (/\b(ml|millilitre|milliliter)\b/i.test(sRem)) unit = 'ml';
                else if (/\b(pcs|pc|piece|pieces|packet|pack|box|bottle)\b/i.test(sRem)) unit = 'pcs';
            }

            const stockLblMatch = sRem.match(/\b(?:stock|qty|quantity|nos|numbers)\s*(?:is|=|:)?\s*(\d+(?:\.\d+)?)/i);
            if (stockLblMatch) {
                taggedQty = Number(stockLblMatch[1]);
                sRem = sRem.replace(stockLblMatch[0], ' ');
            }

            let taggedBuy = null;
            const buyLblMatch = sRem.match(/\b(?:buy|buying|cost|purchase)\s*(?:price|rate)?\s*(?:is|=|:)?\s*(?:₹|rs\.?|rupees?|ruba)?\s*(\d+(?:\.\d+)?)/i);
            if (buyLblMatch) {
                taggedBuy = Number(buyLblMatch[1]);
                sRem = sRem.replace(buyLblMatch[0], ' ');
            }

            let taggedSell = null;
            const sellLblMatch = sRem.match(/\b(?:sell|selling|mrp|rate|price)\s*(?:is|=|:)?\s*(?:₹|rs\.?|rupees?|ruba)?\s*(\d+(?:\.\d+)?)/i);
            if (sellLblMatch) {
                taggedSell = Number(sellLblMatch[1]);
                sRem = sRem.replace(sellLblMatch[0], ' ');
            } else {
                const currMatch = sRem.match(/(?:₹|rs\.?|rupees?|ruba)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:₹|rs\.?|rupees?|ruba)\b/i);
                if (currMatch) {
                    taggedSell = Number(currMatch[1] || currMatch[2]);
                    sRem = sRem.replace(currMatch[0], ' ');
                }
            }

            // Remaining unlabeled numbers in order
            const remNums = (sRem.match(/\d+(?:\.\d+)?/g) || []).map(Number);

            // Extract product name cleanly from remaining text (preserve Box/Pack words unless consumed as a qty unit)
            let namePart = sRem
                .replace(/₹\s*\d+(?:\.\d+)?/g, ' ')
                .replace(/\d+(?:\.\d+)?/g, ' ')
                .replace(/\b(kg|kilo|kilos|kilogram|kilograms|g|gm|gms|gram|grams|l|ltr|litre|liter|litres|liters|ml|millilitre|milliliter|pcs|pc|piece|pieces|buy|buying|cost|purchase|rate|sell|selling|mrp|price|per|ku|expiry|exp|bar|slash|ruba|rs|rupees|add|update|new|product|item|stock|qty|quantity|nos|numbers|category|serial|seriyal|pannu|pannunga|podu|podunga|vai|vainga|kudu)\b/gi, ' ')
                .replace(/[^\p{L}\p{M}\s]/gu, ' ')
                .replace(/\s+/g, ' ')
                .trim();

            if (!namePart) {
                setStockAiStatus('⚠️ Product name not understood — e.g. "Thakkali 5kg ₹40" or "Garlic Masala 1 kg 250"');
                return;
            }

            const existingMatch = matchStoreStockItem(namePart);
            const finalName = existingMatch
                ? existingMatch.name
                : namePart.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

            if (!unit) {
                unit = existingMatch ? getProductUnit(existingMatch) : detectProductUnitFromSheet(finalName).unit;
            }

            let qty = taggedQty;
            let buy = taggedBuy !== null ? taggedBuy : (existingMatch ? (existingMatch.buy || 0) : 0);
            let sell = taggedSell !== null ? taggedSell : (existingMatch ? (existingMatch.sell || 0) : 0);

            if (qty !== null) {
                if (taggedSell === null) {
                    if (taggedBuy === null && remNums.length >= 2) { buy = remNums[0]; sell = remNums[1]; }
                    else if (remNums.length >= 1) { sell = remNums[remNums.length - 1]; }
                } else if (taggedBuy === null && remNums.length >= 1) {
                    buy = remNums[0];
                }
            } else {
                if (taggedSell !== null) {
                    qty = remNums.length >= 1 ? remNums[0] : 1;
                    if (taggedBuy === null && remNums.length >= 2) buy = remNums[1];
                } else if (remNums.length >= 3) {
                    qty = remNums[0]; buy = remNums[1]; sell = remNums[2];
                } else if (remNums.length === 2) {
                    qty = remNums[0]; sell = remNums[1];
                } else if (remNums.length === 1) {
                    // Single number without qty keyword: treat as qty if existing item already has sell price, else rate? User says quantity + selling price -> default qty 1 if existing missing sell
                    if (existingMatch && existingMatch.sell > 0) { qty = remNums[0]; }
                    else { qty = 1; sell = remNums[0]; }
                } else {
                    qty = 1;
                }
            }
            if (!Number.isFinite(qty) || qty <= 0) qty = 1;

            let storedUnit = unit;
            if (unit === 'g') { qty = Number((qty / 1000).toFixed(3)); storedUnit = 'kg'; }
            else if (unit === 'ml') { qty = Number((qty / 1000).toFixed(3)); storedUnit = 'l'; }

            if (!sell || sell <= 0) {
                setStockAiStatus(`⚠️ Please say the Selling Price for ${finalName} (e.g. "${finalName} 5 kg ₹40")`);
                return;
            }

            const ratePerKg = (storedUnit === 'kg') ? sell : Number((existingMatch && existingMatch.ratePerKg) || 0);
            const resolvedCat = String(spokenCategory || (existingMatch && existingMatch.category) || '').trim();

            let savedProd = null;
            const ex = currentUser.products.find(p => p.name.toLowerCase() === finalName.toLowerCase());
            const defaultThumb = generateProductAutoImage(finalName);
            if (ex) {
                ex.stock = Number((Number(ex.stock || 0) + qty).toFixed(3));
                if (buy > 0) ex.buy = buy;
                ex.sell = sell;
                if (ratePerKg > 0) ex.ratePerKg = ratePerKg;
                ex.unit = storedUnit;
                if (spokenSerial) ex.serialNo = spokenSerial;
                if (spokenCategory) ex.category = resolvedCat;
                if (expiryIso) ex.expiry = expiryIso;
                if (!ex.image) ex.image = defaultThumb;
                savedProd = ex;
            } else {
                savedProd = {
                    id: Date.now() + Math.floor(Math.random() * 1000),
                    name: finalName,
                    buy,
                    sell,
                    ratePerKg,
                    stock: qty,
                    unit: storedUnit,
                    category: resolvedCat,
                    serialNo: spokenSerial,
                    image: defaultThumb,
                    expiry: expiryIso
                };
                currentUser.products.push(savedProd);
            }

            saveUser();
            if (window.vbkSupabaseSync) window.vbkSupabaseSync.flushUserSync();
            window.dispatchEvent(new CustomEvent('vbk:products-updated'));
            renderAll();
            if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
            if (typeof window.vbkSpeakVoiceConfirm === 'function') {
                window.vbkSpeakVoiceConfirm(`${savedProd.name} stocked, ${qty} ${storedUnit}`, stockMicLang);
            }
            setStockAiStatus(`🎙️ Listening continuously — Say next product...`);
            showStockAddedConfirmBanner(savedProd, qty, storedUnit, buy, sell);
        }

        function showStockAddedConfirmBanner(prod, qty, unit, buy, sell) {
            if (!prod) return;
            window._vbkLastVoiceAddedProductId = prod.id;
            const banner = document.getElementById('stockAiConfirmBanner');
            const thumb = document.getElementById('stockConfirmThumb');
            const title = document.getElementById('stockConfirmName');
            const meta = document.getElementById('stockConfirmMeta');
            if (!banner) return;
            const imgSrc = (typeof getProductImageSrc === 'function' ? getProductImageSrc(prod) : '') || prod.image || generateProductAutoImage(prod.name);
            if (thumb) thumb.src = imgSrc;
            if (title) title.textContent = `Product Added: ${prod.name}`;
            if (meta) meta.textContent = `+${qty}${unit} · Buy ₹${buy || 0} · Sell ₹${sell} · Stock: ${prod.stock}${unit}`;
            banner.classList.remove('hidden', 'vbk-live-toast-pop');
            void banner.offsetWidth;
            banner.classList.add('vbk-live-toast-pop');
        }
        window.showStockAddedConfirmBanner = showStockAddedConfirmBanner;

        function dismissStockAddedConfirmBanner() {
            const banner = document.getElementById('stockAiConfirmBanner');
            if (banner) banner.classList.add('hidden');
        }
        window.dismissStockAddedConfirmBanner = dismissStockAddedConfirmBanner;

        async function handleVoiceStockConfirmPhoto(ev) {
            const file = ev && ev.target && ev.target.files && ev.target.files[0];
            if (!file || !currentUser) return;
            if (ev && ev.target) { try { ev.target.value = ''; } catch (_) { } }
            const pid = window._vbkLastVoiceAddedProductId;
            const prod = (currentUser.products || []).find(p => String(p.id) === String(pid))
                || (currentUser.products || [])[(currentUser.products || []).length - 1];
            if (!prod) return;
            try {
                let dataUrl = '';
                const imgUrl = URL.createObjectURL(file);
                try {
                    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = imgUrl; });
                    const maxD = 640, sc = Math.min(1, maxD / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
                    const cvs = document.createElement('canvas');
                    cvs.width = Math.max(1, Math.round((im.naturalWidth || 320) * sc));
                    cvs.height = Math.max(1, Math.round((im.naturalHeight || 320) * sc));
                    cvs.getContext('2d').drawImage(im, 0, 0, cvs.width, cvs.height);
                    dataUrl = cvs.toDataURL('image/jpeg', 0.8);
                } finally {
                    try { URL.revokeObjectURL(imgUrl); } catch (_) { }
                }
                if (dataUrl) {
                    prod.image = dataUrl;
                    const thumb = document.getElementById('stockConfirmThumb');
                    const meta = document.getElementById('stockConfirmMeta');
                    if (thumb) thumb.src = dataUrl;
                    if (meta) meta.textContent = `📸 Real Photo Saved for ${prod.name}!`;
                    if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.uploadFileToStorage === 'function') {
                        window.vbkSupabaseSync.uploadFileToStorage(file, 'product_images').then(up => {
                            if (up && up.publicUrl) {
                                prod.image = up.publicUrl;
                                saveUser();
                                if (window.vbkSupabaseSync) window.vbkSupabaseSync.flushUserSync();
                            }
                        }).catch(() => { });
                    }
                    saveUser();
                    if (window.vbkSupabaseSync) window.vbkSupabaseSync.flushUserSync();
                    window.dispatchEvent(new CustomEvent('vbk:products-updated'));
                    renderAll();
                    if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                }
            } catch (err) {
                console.warn('Voice stock photo attach error', err);
            }
        }
        window.handleVoiceStockConfirmPhoto = handleVoiceStockConfirmPhoto;

        async function startStockRecorderFallback() {
            if (!stockAiActive || stockIosVadMic) return;
            if (!navigator.onLine) {
                stockAiActive = false;
                stockAiListening = false;
                clearInterval(stockAiWatchdog);
                updateStockAiUi();
                setStockAiStatus('📴 Offline mode — Cloud voice transcription needs internet (or OS Offline Voice).');
                return;
            }
            if (typeof window.vbkCreateContinuousAudioMic !== 'function') {
                stockAiActive = false;
                stockAiListening = false;
                clearInterval(stockAiWatchdog);
                updateStockAiUi();
                setStockAiStatus('⚠️ Speech recognition & audio fallback unavailable in this browser.');
                return;
            }
            stockIosVadMic = window.vbkCreateContinuousAudioMic({
                langHint: stockMicLang,
                targetMode: 'stock',
                onStatus: (s) => { if (stockAiActive) setStockAiStatus(s); },
                onLiveMeter: (_lvl, _el, isVoice) => {
                    if (stockAiActive && isVoice) { setStockAiStatus('🎙️ Hearing voice — speak product & rate...'); setStockAiCaption('', true); }
                },
                onHearing: () => { if (stockAiActive) { setStockAiStatus('🟢 Listening'); setStockAiCaption('', true); } },
                onTranscript: (txt) => {
                    if (!stockAiActive || !txt) return;
                    setStockAiCaption('📦🎤 ' + txt);
                    parseStockAiUtterance(txt);
                },
                onAudioFallbackNeeded: () => {
                    stockAiActive = false;
                    stockAiListening = false;
                    clearInterval(stockAiWatchdog);
                    stockIosVadMic = null;
                    updateStockAiUi();
                    setStockAiStatus('⚠️ Voice backend unavailable — deploy vbk-ai-billing or add Gemini Key in Settings.');
                },
                onError: (msg) => {
                    stockAiActive = false;
                    stockAiListening = false;
                    clearInterval(stockAiWatchdog);
                    stockIosVadMic = null;
                    updateStockAiUi();
                    setStockAiStatus(msg);
                    alert(msg);
                }
            });
            const ok = await stockIosVadMic.start();
            stockAiListening = Boolean(ok);
            updateStockAiUi();
        }

        function startStockMicCycle() {
            if (!stockAiActive || stockAiListening || stockIosVadMic) return;
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            const isAndroid = typeof window.isVbkAndroidDevice === 'function' && window.isVbkAndroidDevice();
            if (!SR) {
                startStockRecorderFallback();
                return;
            }
            try {
                const rec = new SR();
                const userPref = (window.currentUser && currentUser.lang && VBK_ALLOWED_VOICE_LANGS.has(currentUser.lang)) ? currentUser.lang : '';
                const normalizedLang = (!stockMicLang || stockMicLang === 'auto' || stockMicLang === 'tanglish')
                    ? (isAndroid ? (userPref || 'ta-IN') : (userPref || 'en-IN'))
                    : stockMicLang;
                rec.lang = normalizedLang;
                rec.continuous = !isAndroid;
                rec.interimResults = true;
                rec.maxAlternatives = isAndroid ? 4 : 2;

                let lastFinal = '';
                let stkInterim = '';
                let stkInterimTimer = null;

                rec.onstart = () => {
                    stockAiListening = true;
                    stockRecFailures = 0;
                    updateStockAiUi();
                    setStockAiStatus('🟢 Live Stock Voice ON — Words appear live below as you speak...');
                };

                rec.onresult = (ev) => {
                    if (!stockAiActive) return;
                    for (let i = ev.resultIndex; i < ev.results.length; i++) {
                        const t = (ev.results[i][0]?.transcript || '').trim();
                        if (!t) continue;
                        setStockAiCaption('📦🎤 ' + t);
                        if (!ev.results[i].isFinal) {
                            stkInterim = t;
                            clearTimeout(stkInterimTimer);
                            stkInterimTimer = setTimeout(() => {
                                if (stockAiActive && stkInterim && stkInterim !== lastFinal && /\d/.test(stkInterim)) {
                                    const commitTxt = stkInterim;
                                    stkInterim = '';
                                    lastFinal = commitTxt;
                                    parseStockAiUtterance(commitTxt);
                                }
                            }, 850);
                        } else {
                            clearTimeout(stkInterimTimer);
                            stkInterim = '';
                            if (t !== lastFinal) {
                                lastFinal = t;
                                parseStockAiUtterance(t);
                            }
                        }
                    }
                };

                rec.onerror = (ev) => {
                    stockAiListening = false;
                    clearTimeout(stkInterimTimer);
                    const errCode = ev && ev.error ? ev.error : '';
                    if (errCode === 'not-allowed' || errCode === 'permission-denied') {
                        stockAiActive = false;
                        clearInterval(stockAiWatchdog);
                        updateStockAiUi();
                        setStockAiStatus('⚠️ Please allow microphone permission');
                        return;
                    }
                    if (errCode === 'service-not-allowed' || (!isAndroid && (errCode === 'network' || errCode === 'audio-capture' || errCode === 'language-not-supported'))) {
                        stockRecFailures++;
                        if (stockRecFailures >= 1) {
                            try { rec.abort(); } catch (_) { }
                            stockAiRec = null;
                            clearInterval(stockAiWatchdog);
                            startStockRecorderFallback();
                            return;
                        }
                    }
                };

                rec.onend = () => {
                    clearTimeout(stkInterimTimer);
                    stockAiListening = false;
                    if (stockAiActive && !stockIosVadMic) {
                        setTimeout(startStockMicCycle, isAndroid ? 30 : 60);
                    }
                };

                stockAiRec = rec;
                rec.start();
            } catch (e) {
                stockAiListening = false;
                startStockRecorderFallback();
            }
        }

        // ---------- 4. SIRI-LIKE VBK AI VOICE NAVIGATOR (3-TAP ON VBK STORE HEADER + LONG-PRESS + INSTANT CHIPS) ----------
        let vbkBrandTapCount = 0;
        let vbkBrandTapTimer = null;
        let vbkSiriRec = null;
        let vbkSiriLang = 'en-IN';

        function handleVbkBrandFiveTap() {
            vbkBrandTapCount++;
            clearTimeout(vbkBrandTapTimer);
            vbkBrandTapTimer = setTimeout(() => { vbkBrandTapCount = 0; }, 1500);
            if (vbkBrandTapCount >= 3) {
                vbkBrandTapCount = 0;
                openVbkSiriAi();
            }
        }

        function setVbkSiriLang(lang) {
            vbkSiriLang = lang === 'ta-IN' ? 'ta-IN' : 'en-IN';
            if (vbkSiriRec) {
                try { vbkSiriRec.stop(); } catch (e) { }
            }
            startVbkSiriListening();
        }

        function openVbkSiriAi() {
            if (billingAiActive) stopBillingAi();
            if (stockAiActive) stopStockAi();
            const modal = document.getElementById('vbkSiriAiModal');
            if (!modal) return;
            modal.classList.remove('hidden');
            if (typeof playWelcomeChime === 'function') playWelcomeChime();
            startVbkSiriListening();
        }

        function closeVbkSiriAi() {
            if (vbkSiriRec) {
                try { vbkSiriRec.abort(); } catch (e) { }
                vbkSiriRec = null;
            }
            const modal = document.getElementById('vbkSiriAiModal');
            if (modal) modal.classList.add('hidden');
        }

        function startVbkSiriListening() {
            const statusEl = document.getElementById('vbkSiriStatus');
            const capEl = document.getElementById('vbkSiriCaption');
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SR) {
                if (statusEl) statusEl.textContent = 'Type command below or tap a quick chip';
                return;
            }
            try {
                const rec = new SR();
                rec.lang = vbkSiriLang || 'en-IN';
                rec.continuous = false;
                rec.interimResults = true;
                rec.maxAlternatives = 1;

                let executed = false;

                rec.onstart = () => {
                    if (statusEl) statusEl.textContent = 'Listening... Please speak!';
                };

                rec.onresult = (ev) => {
                    for (let i = 0; i < ev.results.length; i++) {
                        const txt = (ev.results[i][0]?.transcript || '').trim();
                        if (!txt) continue;
                        if (capEl) capEl.textContent = '🎤 "' + txt + '"';
                        if (ev.results[i].isFinal && !executed) {
                            executed = true;
                            executeVbkSiriCommand(txt);
                        }
                    }
                };

                rec.onerror = () => {
                    if (statusEl) statusEl.textContent = 'Tap orb to speak again or type below';
                };

                vbkSiriRec = rec;
                rec.start();
            } catch (e) { }
        }

        function executeVbkSiriCommand(rawCmd) {
            const cmd = tamilToLatin((rawCmd || '').toLowerCase()).trim();
            if (!cmd) return;
            const statusEl = document.getElementById('vbkSiriStatus');
            if (statusEl) statusEl.textContent = `⚡ Opening "${rawCmd}"...`;

            const finishJump = (label, fn) => {
                if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                setTimeout(() => {
                    closeVbkSiriAi();
                    fn();
                }, 250);
            };

            // Instant App-Wide Voice Routing (< 1 second)
            if (/calc|calculator|kanakku/.test(cmd)) {
                return finishJump('Calculator', () => { openProfileDrawer(); openAdvTool('calc'); });
            }
            if (/kadan|credit|ledger/.test(cmd)) {
                return finishJump('Credit Ledger', () => { openProfileDrawer(); openAdvTool('kadan'); });
            }
            if (/note|sketch/.test(cmd)) {
                return finishJump('Notes', () => { openProfileDrawer(); openAdvTool('notes'); });
            }
            if (/calendar|date|schedule/.test(cmd)) {
                return finishJump('Calendar', () => { openProfileDrawer(); openAdvTool('calendar'); });
            }
            if (/reminder|alarm/.test(cmd)) {
                return finishJump('Reminder', () => { openProfileDrawer(); openAdvTool('reminder'); });
            }
            if (/special access|employee|staff link/.test(cmd)) {
                return finishJump('Special Access', () => { openProfileDrawer(); openAdvTool('special_access'); });
            }
            if (/cash tally|z.?report|day.?end|daily cash/.test(cmd)) {
                return finishJump('Day-End Cash Tally', () => { setAppMode('advance'); setAdvanceTab('analysis'); });
            }
            if (/hardware|printer|bluetooth|usb/.test(cmd)) {
                return finishJump('Hardware Hub', () => { openLeftHubDrawer(); openLeftHubTool('printer'); });
            }
            if (/secret|vault/.test(cmd)) {
                return finishJump('Secret Door', () => { openLeftHubDrawer(); openLeftHubTool('secret'); });
            }
            if (/reward|coin/.test(cmd)) {
                return finishJump('Rewards', () => { openLeftHubDrawer(); openLeftHubTool('rewards'); });
            }
            if (/trust/.test(cmd)) {
                return finishJump('Trust Score', () => { openLeftHubDrawer(); openLeftHubTool('trust'); });
            }
            if (/theme|color/.test(cmd)) {
                return finishJump('Theme Studio', () => { openProfileDrawer(); openAdvTool('theme'); });
            }
            if (/chat|message/.test(cmd)) {
                return finishJump('Live Chat', () => { openChatDrawer(); });
            }
            if (/check ai|joke|assistant/.test(cmd)) {
                return finishJump('Check AI', () => { openCheckAiModal(); });
            }
            if (/barcode|scan/.test(cmd)) {
                return finishJump('Barcode Scanner', () => { openVbkBarcodeScanner(); });
            }
            if (/stock update|stock ai|add stock|scan bill/.test(cmd)) {
                return finishJump('Stock Update', () => { setAppMode('advance'); setAdvanceTab('scan'); });
            }
            if (/stock|inventory|sarakku/.test(cmd)) {
                return finishJump('Stocks', () => { setAppMode('advance'); setAdvanceTab('stocks'); });
            }
            if (/analysis|chart|report|expense/.test(cmd)) {
                return finishJump('Analysis', () => { setAppMode('advance'); setAdvanceTab('analysis'); });
            }
            if (/history|past bill|bills/.test(cmd)) {
                return finishJump('Billing History', () => { setAppMode('advance'); setAdvanceTab('history'); });
            }
            if (/b2b|wholesale|dealer/.test(cmd)) {
                return finishJump('B2B Marketplace', () => { setAppMode('advance'); setAdvanceTab('b2b'); });
            }
            if (/profit|laabam/.test(cmd)) {
                return finishJump('Profit', () => { setAppMode('simple'); setSimpleTab('profit'); });
            }
            if (/bill|home|simple/.test(cmd)) {
                return finishJump('Billing', () => { setAppMode('simple'); setSimpleTab('billing'); });
            }
            if (/pro suite|suite|37/.test(cmd)) {
                return finishJump('Pro Store Suite', () => { openProSuiteHub('all'); });
            }
            if (/game|time pass/.test(cmd)) {
                return finishJump('Time Pass Games', () => { openTimePassModal(); });
            }

            if (statusEl) {
                statusEl.textContent = `❓ "${rawCmd}" not understood — say e.g. "Open calculator", "Go to stocks", "Open credit"`;
            }
        }
    