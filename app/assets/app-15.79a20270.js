
        // =========================================================================
        // 1. MULTI-UNIT LOOSE CALCULATOR (Kg, g, L, ml, pcs, pkt, box, dozen, m, bundle)
        // =========================================================================
        function onLooseUnitTypeChanged() {
            const unit = document.getElementById('looseUnitTypeSel')?.value || 'g';
            const rateInp = document.getElementById('looseRatePerKg');
            const qtyInp = document.getElementById('looseGrams');
            const presets = document.getElementById('looseQuickPresetsBar');
            const unitMeta = {
                g: { ratePh: 'Rate per 1 Kg ₹', qtyPh: 'Grams (e.g. 250g)', btns: [[50, '50g'], [100, '100g'], [250, '250g'], [500, '500g'], [1000, '1kg']] },
                kg: { ratePh: 'Rate per 1 Kg ₹', qtyPh: 'Kilograms (e.g. 2.5)', btns: [[0.5, '0.5kg'], [1, '1kg'], [2, '2kg'], [5, '5kg'], [10, '10kg']] },
                ml: { ratePh: 'Rate per 1 Litre ₹', qtyPh: 'Millilitres (e.g. 250ml)', btns: [[100, '100ml'], [200, '200ml'], [250, '250ml'], [500, '500ml'], [1000, '1L']] },
                l: { ratePh: 'Rate per 1 Litre ₹', qtyPh: 'Litres (e.g. 1.5L)', btns: [[0.5, '0.5L'], [1, '1L'], [2, '2L'], [5, '5L'], [10, '10L']] },
                pcs: { ratePh: 'Rate per 1 Piece ₹', qtyPh: 'Pieces count (e.g. 4)', btns: [[1, '1 pc'], [2, '2 pcs'], [5, '5 pcs'], [6, '6 pcs'], [12, '12 pcs']] },
                pkt: { ratePh: 'Rate per 1 Packet ₹', qtyPh: 'Packets count (e.g. 3)', btns: [[1, '1 pkt'], [2, '2 pkt'], [5, '5 pkt'], [10, '10 pkt'], [20, '20 pkt']] },
                box: { ratePh: 'Rate per 1 Box ₹', qtyPh: 'Boxes count (e.g. 2)', btns: [[1, '1 box'], [2, '2 box'], [3, '3 box'], [5, '5 box'], [10, '10 box']] },
                dozen: { ratePh: 'Rate per 1 Dozen ₹', qtyPh: 'Dozens (e.g. 1.5)', btns: [[0.5, '½ doz'], [1, '1 doz'], [2, '2 doz'], [3, '3 doz'], [5, '5 doz']] },
                m: { ratePh: 'Rate per 1 Metre ₹', qtyPh: 'Metres / Feet (e.g. 3.5)', btns: [[1, '1m'], [2, '2m'], [5, '5m'], [10, '10m'], [25, '25m']] },
                bundle: { ratePh: 'Rate per 1 Bundle/Set ₹', qtyPh: 'Bundles / Sets (e.g. 2)', btns: [[1, '1'], [2, '2'], [3, '3'], [5, '5'], [10, '10']] }
            };
            const cfg = unitMeta[unit] || unitMeta.g;
            if (rateInp) rateInp.placeholder = cfg.ratePh;
            if (qtyInp) qtyInp.placeholder = cfg.qtyPh;
            if (presets) {
                presets.innerHTML = cfg.btns.map(([val, lbl]) =>
                    `<button type="button" onclick="quickUnitPreset(${val})" class="px-2 py-0.5 rounded bg-emerald-500/25 text-emerald-200 text-[10px] font-bold">${lbl}</button>`
                ).join('');
            }
            calcLooseFromGrams();
        }

        function quickUnitPreset(val) {
            const qtyInp = document.getElementById('looseGrams');
            if (qtyInp) {
                qtyInp.value = val;
                calcLooseFromGrams();
            }
        }

        function onLooseStockSelected() {
            const sel = document.getElementById('looseProductSelect');
            const pid = String(sel && sel.value || '');
            const p = (window.currentUser && currentUser.products || []).find(x => String(x.id) === pid);
            if (p) {
                const baseKgRate = Number(p.ratePerKg || 0) > 0 ? Number(p.ratePerKg) : Number(p.sell || 0);
                const nmEl = document.getElementById('looseCustomName');
                const rtEl = document.getElementById('looseRatePerKg');
                if (nmEl) nmEl.value = p.name;
                if (rtEl) {
                    rtEl.value = baseKgRate;
                    rtEl.dataset.userLocked = '';
                }
                if (typeof autoDetectLooseCategory === 'function') autoDetectLooseCategory(p.name);
                calcLooseFromGrams();
            }
        }
        window.onLooseStockSelected = onLooseStockSelected;

        function getActiveLooseRate() {
            const manualRate = Number(document.getElementById('looseRatePerKg')?.value || 0);
            if (manualRate > 0) return manualRate;
            const pid = String(document.getElementById('looseProductSelect')?.value || '');
            const p = (window.currentUser && currentUser.products || []).find(x => String(x.id) === pid);
            return p ? Number((Number(p.ratePerKg || 0) > 0 ? p.ratePerKg : p.sell) || 0) : 0;
        }
        window.getActiveLooseRate = getActiveLooseRate;

        function calcLooseFromGrams() {
            const rate = getActiveLooseRate();
            const q = Number(document.getElementById('looseGrams')?.value || 0);
            const unit = document.getElementById('looseUnitTypeSel')?.value || 'g';
            const rpEl = document.getElementById('looseRupees');
            if (rpEl) rpEl.dataset.manualOverride = '';
            if (rate > 0 && q > 0) {
                const factor = (unit === 'g' || unit === 'ml') ? (q / 1000) : q;
                const amt = Math.round(factor * rate);
                if (rpEl) rpEl.value = amt;
                const scaleRupeesEl = document.getElementById('looseScaleLiveRupees');
                if (scaleRupeesEl) scaleRupeesEl.textContent = '₹' + amt;
            }
        }

        function calcLooseFromRupees() {
            const rate = getActiveLooseRate();
            const r = Number(document.getElementById('looseRupees')?.value || 0);
            const rpEl = document.getElementById('looseRupees');
            const unit = document.getElementById('looseUnitTypeSel')?.value || 'g';
            if (rpEl) rpEl.dataset.manualOverride = r > 0 ? '1' : '';
            if (rate > 0 && r > 0 && !Number(document.getElementById('looseGrams')?.value || 0)) {
                if (unit === 'g' || unit === 'ml') {
                    document.getElementById('looseGrams').value = Math.round((r / rate) * 1000);
                } else {
                    document.getElementById('looseGrams').value = Number((r / rate).toFixed(2));
                }
            }
        }

        function addLooseToCart() {
            if (!window.currentUser) return;
            const pidRaw = String(document.getElementById('looseProductSelect')?.value || '');
            const customName = (document.getElementById('looseCustomName')?.value || '').trim();
            const stockProd = pidRaw
                ? (currentUser.products || []).find(x => String(x.id) === pidRaw)
                : (customName && typeof matchStoreStockItem === 'function' ? matchStoreStockItem(customName) : null);
            const cat = document.getElementById('looseCategorySel')?.value || 'Grocery';
            const unit = document.getElementById('looseUnitTypeSel')?.value || 'g';
            const rate = getActiveLooseRate();
            const q = Number(document.getElementById('looseGrams')?.value || 0);
            const rpEl = document.getElementById('looseRupees');
            const r = Number(rpEl?.value || 0);
            const finalName = customName || (stockProd ? stockProd.name : '');
            if (!finalName) return alert('Enter Item Name or pick from Stock!');
            if (q < 0 || r < 0 || rate < 0) return alert('Negative weight / rate is not allowed!');
            const factor = (unit === 'g' || unit === 'ml') ? (q / 1000) : q;
            const computedRs = (rate > 0 && q > 0) ? Math.round(factor * rate) : 0;
            const finalRs = r > 0 ? Math.round(r) : computedRs;
            if (!finalRs) return alert('Enter Weight/Qty + 1 Kg Rate, or direct Final Price ₹');
            const isOverride = (r > 0 && (rpEl?.dataset.manualOverride === '1' || (computedRs > 0 && Math.round(r) !== computedRs) || rate <= 0));

            const unitLabels = {
                g: q >= 1000 ? `${q / 1000}kg` : `${q}g`,
                kg: `${q}kg`,
                ml: q >= 1000 ? `${q / 1000}L` : `${q}ml`,
                l: `${q}L`,
                pcs: `${q} pcs`,
                pkt: `${q} pkt`,
                box: `${q} box`,
                dozen: `${q} dozen`,
                m: `${q} m`,
                bundle: `${q} bundle`
            };
            const qtyDisplay = q > 0 ? (unitLabels[unit] || `${q} ${unit}`) : '1 unit';
            const cartQty = q > 0 ? Number(factor.toFixed(3)) : 1;

            currentUser.cart = currentUser.cart || [];
            window.vbkMergeOrPushCartItem(currentUser.cart, {
                productId: stockProd ? stockProd.id : ('LOOSE-' + Date.now()),
                name: `${finalName} (${qtyDisplay} • ${cat})`,
                qty: cartQty,
                price: isOverride ? finalRs : (rate || finalRs),
                buy: stockProd ? (stockProd.buy || 0) : 0,
                customSubtotal: finalRs,
                isOverridePrice: isOverride,
                isLooseWeight: !isOverride,
                _looseUnit: unit,
                _baseProductName: finalName
            });
            document.getElementById('looseGrams').value = '';
            document.getElementById('looseRupees').value = '';
            if (rpEl) rpEl.dataset.manualOverride = '';
            const hint = document.getElementById('looseAutoHint');
            if (hint) hint.textContent = `✅ Added "${finalName} (${qtyDisplay})" ₹${finalRs} to Bill Cart! Tap Next Product for the next item.`;
            saveUser();
            renderAll();
            if (typeof updateAllTopCartCounters === 'function') updateAllTopCartCounters(true);
            if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
        }

        function resetLooseForNextProduct() {
            const ids = ['looseCustomName', 'looseRatePerKg', 'looseGrams', 'looseRupees', 'looseTopVoiceCmd', 'looseBottomVoiceCmd'];
            ids.forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
            const rtEl = document.getElementById('looseRatePerKg');
            if (rtEl) rtEl.dataset.userLocked = '';
            const sel = document.getElementById('looseProductSelect');
            if (sel) sel.value = '';
            const rpEl = document.getElementById('looseRupees');
            if (rpEl) rpEl.dataset.manualOverride = '';
            const scaleRupeesEl = document.getElementById('looseScaleLiveRupees');
            if (scaleRupeesEl) scaleRupeesEl.textContent = '₹0';
            const hint = document.getElementById('looseAutoHint');
            if (hint) hint.textContent = '✨ Ready for Next Loose Product — speak/type Item + 1 kg rate or pick from Stock.';
            document.getElementById('looseCustomName')?.focus();
        }

        function applyLooseTopTextCommand(rawText) {
            const inp = document.getElementById('looseTopVoiceCmd');
            const rawStr = String(rawText != null ? rawText : (inp ? inp.value : '')).trim();
            if (!rawStr) return;
            const text = (typeof normalizeSpokenNumbers === 'function') ? normalizeSpokenNumbers(rawStr) : rawStr;
            const wInfo = (typeof window.vbkParseSpokenWeightAndOverride === 'function') ? window.vbkParseSpokenWeightAndOverride(rawStr) : null;
            let rate = wInfo && wInfo.overridePrice ? wInfo.overridePrice : 0;
            if (!rate) {
                const nums = (text.match(/\d+(?:\.\d+)?/g) || []).map(Number).filter(n => n > 0);
                if (nums.length >= 2) rate = nums[nums.length - 1];
                else if (nums.length === 1 && !/\b\d+(?:\.\d+)?\s*(kg|g|gm|gram|grams|l|ltr|ml)\b/i.test(text)) rate = nums[0];
            }
            const rateExplicitlySpoken = rate > 0;
            const nameCand = (wInfo && wInfo.cleanName) ? wInfo.cleanName : text.replace(/[\d₹.,]+/g, ' ').replace(/\b(kg|kilo|kilos|g|gm|gram|grams|l|ltr|ml|rate|price|rs|rupees|ruba|one|two|for)\b/gi, ' ').trim();
            if (nameCand) {
                const matchProd = (typeof matchStoreStockItem === 'function') ? matchStoreStockItem(nameCand) : null;
                document.getElementById('looseCustomName').value = matchProd ? matchProd.name : nameCand.replace(/\b\w/g, c => c.toUpperCase());
                if (matchProd && document.getElementById('looseProductSelect')) {
                    document.getElementById('looseProductSelect').value = String(matchProd.id);
                    if (!rate) rate = Number(matchProd.ratePerKg || matchProd.sell || 0);
                }
                autoDetectLooseCategory(nameCand);
            }
            if (rate > 0 && document.getElementById('looseRatePerKg')) {
                const rEl = document.getElementById('looseRatePerKg');
                rEl.value = rate;
                if (rateExplicitlySpoken) rEl.dataset.userLocked = '1';
            }
            // Treat "1 kg" as unit-label only when user ALSO spoke a rate (e.g. "Garlic 1 kg ₹250");
            // when user speaks only "<Item> 1kg" (e.g. "Onion 1kg"), fill 1 kg weight so it bills/adds immediately.
            const isOneKgRateSetup = rateExplicitlySpoken && wInfo && wInfo.weightKg === 1 && /\b1\s*(kg|kilo)\b/i.test(text);
            if (wInfo && wInfo.weightKg > 0 && wInfo.isWeight && !isOneKgRateSetup) {
                const unitSel = document.getElementById('looseUnitTypeSel');
                const qtyEl = document.getElementById('looseGrams');
                if (qtyEl) {
                    if (wInfo.weightKg < 1 && (!unitSel || unitSel.value === 'g' || unitSel.value === 'kg')) {
                        if (unitSel) unitSel.value = 'g';
                        qtyEl.value = Math.round(wInfo.weightKg * 1000);
                    } else if (unitSel) {
                        unitSel.value = 'kg';
                        qtyEl.value = wInfo.weightKg;
                    }
                }
            }
            calcLooseFromGrams();
            const hint = document.getElementById('looseAutoHint');
            if (hint) hint.textContent = `✓ Base Rate Ready: ${document.getElementById('looseCustomName')?.value || 'Item'} @ ₹${document.getElementById('looseRatePerKg')?.value || 0}/kg`;
        }

        function applyLooseBottomTextCommand(rawText) {
            const inp = document.getElementById('looseBottomVoiceCmd');
            const rawStr = String(rawText != null ? rawText : (inp ? inp.value : '')).trim();
            if (!rawStr) return;
            const text = (typeof normalizeSpokenNumbers === 'function') ? normalizeSpokenNumbers(rawStr) : rawStr;
            const wInfo = (typeof window.vbkParseSpokenWeightAndOverride === 'function') ? window.vbkParseSpokenWeightAndOverride(rawStr) : null;
            if (!wInfo) return;
            if (!wInfo.isWeight && !wInfo.overridePrice && (!wInfo.qty || wInfo.qty === 1)) {
                const fallbackNum = (text.match(/\d+(?:\.\d+)?/g) || []).map(Number).find(n => n > 0);
                if (fallbackNum >= 50 && fallbackNum <= 2000 && !/\b(?:rs|rupees|ruba|₹)\b/i.test(text)) {
                    wInfo.qty = fallbackNum / 1000;
                    wInfo.weightKg = fallbackNum / 1000;
                    wInfo.isWeight = true;
                    wInfo.unitLabel = `${fallbackNum}g`;
                }
            }
            if (wInfo.cleanName && wInfo.cleanName.length >= 2) {
                const matchProd = (typeof matchStoreStockItem === 'function') ? matchStoreStockItem(wInfo.cleanName) : null;
                const nameEl = document.getElementById('looseCustomName');
                const prevNameNorm = String(nameEl?.value || '').trim().toLowerCase();
                if (matchProd) {
                    const nextNameNorm = String(matchProd.name || '').trim().toLowerCase();
                    if (nameEl) nameEl.value = matchProd.name;
                    if (document.getElementById('looseProductSelect')) document.getElementById('looseProductSelect').value = String(matchProd.id);
                    const rateEl = document.getElementById('looseRatePerKg');
                    const curRateVal = Number(rateEl?.value || 0);
                    const isSameItem = Boolean(prevNameNorm && (prevNameNorm === nextNameNorm || prevNameNorm === wInfo.cleanName.toLowerCase()));
                    // Keep the user's Step-1 rate intact when moving to Step-2 weight entry! Only autofill if rate was empty OR user switched to a completely different product without locking rate.
                    if (rateEl && (!curRateVal || (!isSameItem && rateEl.dataset.userLocked !== '1'))) {
                        rateEl.value = Number(matchProd.ratePerKg || matchProd.sell || 0);
                    }
                } else if (nameEl && !nameEl.value.trim()) {
                    nameEl.value = wInfo.cleanName;
                }
            }
            const unitSel = document.getElementById('looseUnitTypeSel');
            const qtyEl = document.getElementById('looseGrams');
            const rpEl = document.getElementById('looseRupees');
            if (wInfo.weightKg > 0 && qtyEl) {
                if (wInfo.weightKg < 1 && (!unitSel || unitSel.value === 'g' || unitSel.value === 'kg')) {
                    if (unitSel) unitSel.value = 'g';
                    qtyEl.value = Math.round(wInfo.weightKg * 1000);
                } else if (wInfo.isWeight && unitSel) {
                    unitSel.value = 'kg';
                    qtyEl.value = wInfo.weightKg;
                } else {
                    qtyEl.value = wInfo.qty;
                }
            }
            if (wInfo.overridePrice > 0 && rpEl) {
                rpEl.value = wInfo.overridePrice;
                rpEl.dataset.manualOverride = '1';
                const hint = document.getElementById('looseAutoHint');
                if (hint) hint.textContent = `💰 Direct Price Override Applied: ₹${wInfo.overridePrice} (${wInfo.unitLabel || qtyEl?.value || 1})`;
            } else {
                calcLooseFromGrams();
                const hint = document.getElementById('looseAutoHint');
                if (hint) hint.textContent = `⚖️ Weight Calculated: ${qtyEl?.value || ''}${unitSel?.value || 'g'} → ₹${rpEl?.value || 0}`;
            }
        }

        // Cross-platform voice capture dedicated to Loose Items Top (Base Rate) and Bottom (Weight/Price)
        window._looseMicTarget = null;
        window._looseRecObj = null;
        window._looseAudioCtrl = null;
        window._looseMicTimeout = null;
        let looseMicLang = 'auto';

        function setLooseLiveCaptionText(msg) {
            const box = document.getElementById('looseLiveSpokenCaption');
            if (!box) return;
            const span = box.querySelector('span:last-child');
            if (span) span.textContent = String(msg || '');
            else box.textContent = String(msg || '');
        }

        function setLooseMicLang(lang) {
            looseMicLang = (typeof VBK_ALLOWED_VOICE_LANGS !== 'undefined' && VBK_ALLOWED_VOICE_LANGS.has(lang)) ? lang : 'auto';
            window.looseMicLang = looseMicLang;
            if (currentUser) {
                currentUser.looseMicLang = looseMicLang;
                saveUser();
            }
            if (typeof updateVoiceLangPillGroup === 'function') {
                updateVoiceLangPillGroup('looseMicLang', looseMicLang);
            }
            if (window._looseMicTarget) {
                const activeSec = window._looseMicTarget;
                stopLooseVoiceMode();
                toggleLooseVoiceMode(activeSec);
            }
        }
        window.setLooseMicLang = setLooseMicLang;

        function resetLooseMicLabels() {
            const topLbl = document.getElementById('looseTopMicLabel');
            const botLbl = document.getElementById('looseBottomMicLabel');
            if (topLbl) topLbl.textContent = 'Speak Base Rate';
            if (botLbl) botLbl.textContent = 'Speak Weight / ₹';
        }

        function stopLooseVoiceMode() {
            clearTimeout(window._looseMicTimeout);
            window._looseMicTimeout = null;
            clearTimeout(window._looseInterimTimer);
            window._looseInterimTimer = null;
            window._looseMicTarget = null;
            if (window._looseRecObj) {
                try { window._looseRecObj.onend = null; window._looseRecObj.onerror = null; window._looseRecObj.abort(); } catch (_) { }
                window._looseRecObj = null;
            }
            if (window._looseAudioCtrl) {
                try { window._looseAudioCtrl.stop(); } catch (_) { }
                window._looseAudioCtrl = null;
            }
            resetLooseMicLabels();
        }
        window.stopLooseVoiceMode = stopLooseVoiceMode;

        function handleLooseVoiceCompleted(section, rawTranscript, rawLang) {
            const txt = String(rawTranscript || '').trim();
            if (!txt) return;
            setLooseLiveCaptionText('🎤 ' + txt);
            const low = txt.toLowerCase();
            if (/\b(stop mic|stop listening|podhum|niruthu|exit mic)\b/i.test(low)) {
                stopLooseVoiceMode();
                const hint = document.getElementById('looseAutoHint');
                if (hint) hint.textContent = '⏹️ Loose Mic Stopped.';
                return;
            }
            const inp = document.getElementById(section === 'top' ? 'looseTopVoiceCmd' : 'looseBottomVoiceCmd');
            if (inp) inp.value = txt;
            if (section === 'top') applyLooseTopTextCommand(txt);
            else applyLooseBottomTextCommand(txt);

            const autoAdd = document.getElementById('looseVoiceAutoAddChk')?.checked;
            const nm = (document.getElementById('looseCustomName')?.value || '').trim();
            const rp = Number(document.getElementById('looseRupees')?.value || 0);
            const wt = Number(document.getElementById('looseGrams')?.value || 0);
            if (autoAdd && nm && rp > 0 && (wt > 0 || document.getElementById('looseRupees')?.dataset.manualOverride === '1')) {
                addLooseToCart();
                const hint = document.getElementById('looseAutoHint');
                if (hint && window._looseMicTarget) {
                    hint.textContent = `✅ Added "${nm}" (₹${rp}) to Bill Cart! 🔴 Still listening — say next item...`;
                }
            } else {
                if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
            }
        }

        async function startLooseAudioRecorderFallback(section, rawLang) {
            const hint = document.getElementById('looseAutoHint');
            if (!navigator.onLine) {
                stopLooseVoiceMode();
                if (hint) hint.textContent = '📴 Offline mode — Please type loose item / weight directly or connect USB/BT Weighing Machine.';
                setLooseLiveCaptionText('📴 Offline — Type item / weight above or use scale.');
                return;
            }
            if (typeof window.vbkCreateContinuousAudioMic !== 'function') {
                stopLooseVoiceMode();
                if (hint) hint.textContent = '⚠️ Voice recognition unavailable — please type directly above.';
                return;
            }
            const lbl = document.getElementById(section === 'top' ? 'looseTopMicLabel' : 'looseBottomMicLabel');
            if (lbl) lbl.textContent = '🔴 Listening (Tap Stop)';
            setLooseLiveCaptionText('🎤 Listening live — speak item, rate, or weight...');
            const ctrl = window.vbkCreateContinuousAudioMic({
                langHint: (looseMicLang && looseMicLang !== 'auto') ? looseMicLang : rawLang,
                targetMode: 'loose',
                onStatus: (s) => { if (hint) hint.textContent = s; },
                onLiveMeter: (_lvl, _el, isVoice) => {
                    if (isVoice && hint) hint.textContent = '🎙️ Hearing voice — speak item, rate or weight...';
                },
                onHearing: () => {
                    if (hint) hint.textContent = '🟢 Listening...';
                },
                onTranscript: (txt) => {
                    if (!txt || window._looseMicTarget !== section) return;
                    handleLooseVoiceCompleted(section, txt, rawLang);
                },
                onAudioFallbackNeeded: (reason) => {
                    stopLooseVoiceMode();
                    if (typeof window.vbkOfferGeminiKeyOnEdge404 === 'function' && window.vbkOfferGeminiKeyOnEdge404(reason, () => {
                        toggleLooseVoiceMode(section);
                    })) return;
                    if (hint) hint.textContent = !navigator.onLine
                        ? '📴 Offline mode — Please type loose item / weight directly above.'
                        : '⚠️ Add Gemini API Key in Settings (or deploy vbk-ai-billing)';
                },
                onError: (msg) => {
                    stopLooseVoiceMode();
                    if (hint) hint.textContent = msg;
                    setLooseLiveCaptionText(msg);
                }
            });
            window._looseAudioCtrl = ctrl;
            const ok = await ctrl.start();
            if (!ok) stopLooseVoiceMode();
        }

        function spawnLooseSpeechRecognition(section, rawLang) {
            if (window._looseMicTarget !== section) return;
            const isAndroid = typeof window.isVbkAndroidDevice === 'function' && window.isVbkAndroidDevice();
            const isIos = typeof isVbkIosDevice === 'function' && isVbkIosDevice();
            const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRec) return;

            const topLbl = document.getElementById('looseTopMicLabel');
            const botLbl = document.getElementById('looseBottomMicLabel');
            if (section === 'top' && topLbl) topLbl.textContent = '🔴 Listening...';
            if (section === 'bottom' && botLbl) botLbl.textContent = '🔴 Listening...';
            const hint = document.getElementById('looseAutoHint');

            const rec = new SpeechRec();
            window._looseRecObj = rec;
            rec.lang = rawLang;
            rec.continuous = !isIos && !isAndroid; // Android Chrome continuous broken; onend restart loop handles it
            rec.interimResults = true;
            rec.maxAlternatives = isIos ? 1 : 4;

            const looseCommittedSlots = new Map();
            let lastInterim = '';
            let lastInterimSlot = -1;

            const commitLooseSlot = (slotIdx, phrase) => {
                const clean = String(phrase || '').trim();
                const normK = clean.toLowerCase().replace(/\s+/g, ' ');
                if (!normK || normK.length < 2) return;
                if (looseCommittedSlots.get(slotIdx) === normK) return;
                looseCommittedSlots.set(slotIdx, normK);
                handleLooseVoiceCompleted(section, clean, rawLang);
            };

            rec.onresult = (ev) => {
                if (window._looseRecObj !== rec || window._looseMicTarget !== section) return;
                for (let i = ev.resultIndex; i < ev.results.length; i++) {
                    const res = ev.results[i];
                    const txt = String(res[0]?.transcript || '').trim();
                    if (!txt) continue;
                    const targetInp = document.getElementById(section === 'top' ? 'looseTopVoiceCmd' : 'looseBottomVoiceCmd');
                    if (targetInp) targetInp.value = txt;
                    setLooseLiveCaptionText('🎤 ' + txt);
                    if (hint) hint.textContent = `🎤 Hearing: ${txt}`;

                    if (!res.isFinal) {
                        lastInterim = txt;
                        lastInterimSlot = i;
                        clearTimeout(window._looseInterimTimer);
                        window._looseInterimTimer = setTimeout(() => {
                            if (window._looseRecObj === rec && window._looseMicTarget === section && lastInterim) {
                                const t = lastInterim, sIdx = lastInterimSlot;
                                lastInterim = ''; lastInterimSlot = -1;
                                commitLooseSlot(sIdx, t);
                            }
                        }, 650);
                    } else {
                        clearTimeout(window._looseInterimTimer);
                        lastInterim = ''; lastInterimSlot = -1;
                        commitLooseSlot(i, txt);
                    }
                }
            };

            rec.onend = () => {
                clearTimeout(window._looseInterimTimer);
                if (window._looseRecObj !== rec) return;
                window._looseRecObj = null;
                if (lastInterim && window._looseMicTarget === section) {
                    const t = lastInterim, sIdx = lastInterimSlot;
                    lastInterim = ''; lastInterimSlot = -1;
                    commitLooseSlot(sIdx, t);
                }
                if (window._looseMicTarget === section) {
                    setTimeout(() => spawnLooseSpeechRecognition(section, rawLang), isAndroid ? 60 : 30); /* step79 instant observe, gap illa */
                } else {
                    stopLooseVoiceMode();
                }
            };

            rec.onerror = (ev) => {
                const err = ev && ev.error ? ev.error : '';
                if (window._looseRecObj !== rec) return;
                clearTimeout(window._looseInterimTimer);
                if (err === 'service-not-allowed' || (!isAndroid && (err === 'network' || err === 'language-not-supported' || err === 'audio-capture'))) {
                    window._looseRecObj = null;
                    startLooseAudioRecorderFallback(section, rawLang);
                    return;
                }
                if (err === 'not-allowed' || err === 'permission-denied') {
                    if (hint) hint.textContent = '⚠️ Allow microphone permission in browser settings.';
                    stopLooseVoiceMode();
                    return;
                }
            };

            try {
                rec.start();
            } catch (_) {
                window._looseRecObj = null;
                if (!isAndroid) startLooseAudioRecorderFallback(section, rawLang);
                else stopLooseVoiceMode();
            }
        }

        function toggleLooseVoiceMode(section) {
            if (typeof window.vbkUnlockVoiceAudioSession === 'function') window.vbkUnlockVoiceAudioSession();
            const isSame = window._looseMicTarget === section && (window._looseRecObj || window._looseAudioCtrl);
            if (typeof window.vbkReleaseAllActiveMics === 'function') window.vbkReleaseAllActiveMics('loose');
            stopLooseVoiceMode();
            if (isSame) return;

            window._looseMicTarget = section;
            const isAndroid = typeof window.isVbkAndroidDevice === 'function' && window.isVbkAndroidDevice();
            const chosenLoose = (typeof looseMicLang !== 'undefined' && looseMicLang && looseMicLang !== 'auto') ? looseMicLang : '';
            const profPref = (typeof currentUser !== 'undefined' && currentUser?.lang && currentUser.lang !== 'tanglish') ? currentUser.lang : '';
            const rawLang = chosenLoose || (isAndroid ? (profPref || 'ta-IN') : (profPref || 'en-IN'));
            const isIos = typeof isVbkIosDevice === 'function' && isVbkIosDevice();
            const isElectron = typeof window.isVbkElectronApp === 'function' && window.isVbkElectronApp();
            const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

            setLooseLiveCaptionText('🎤 Listening live — speak item, rate, or weight...');
            if (isIos || isElectron || !SpeechRec) {
                startLooseAudioRecorderFallback(section, rawLang);
                return;
            }
            spawnLooseSpeechRecognition(section, rawLang);
        }

        // Weighing Machine Integration (Web Bluetooth GATT Weight Scale + Web Serial USB OTG)
        window._looseScaleConn = null;
        window.vbkOnScaleWeightKg = function (kgVal) {
            const kg = Math.max(0, Number(kgVal) || 0);
            const g = Math.round(kg * 1000);
            const readoutEl = document.getElementById('looseScaleLiveReadout');
            const rupeesEl = document.getElementById('looseScaleLiveRupees');
            if (readoutEl) readoutEl.textContent = `${kg.toFixed(3)} kg (${g} g)`;
            const unitSel = document.getElementById('looseUnitTypeSel');
            const qtyEl = document.getElementById('looseGrams');
            if (qtyEl && g > 0) {
                if (unitSel && unitSel.value === 'kg') qtyEl.value = Number(kg.toFixed(3));
                else {
                    if (unitSel) unitSel.value = 'g';
                    qtyEl.value = g;
                }
                calcLooseFromGrams();
            }
            const rate = getActiveLooseRate();
            if (rupeesEl) rupeesEl.textContent = `₹${rate > 0 ? Math.round(kg * rate) : (Number(document.getElementById('looseRupees')?.value || 0))}`;
        };
        window.vbkFeedScaleWeightKg = window.vbkOnScaleWeightKg;

        function setLooseScaleUiState(connected, labelText) {
            const stEl = document.getElementById('looseScaleStatus');
            const discBtn = document.getElementById('looseScaleDisconnectBtn');
            const connBtn = document.getElementById('btnConnectLooseScale');
            if (stEl) {
                stEl.textContent = labelText || (connected ? '🟢 Connected Live' : 'Standby');
                stEl.className = connected
                    ? 'px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-emerald-300 text-[9px] font-black'
                    : 'px-2 py-0.5 rounded-full bg-white/10 text-slate-300 text-[9px] font-bold';
            }
            if (discBtn) discBtn.classList.toggle('hidden', !connected);
            if (connBtn) connBtn.textContent = connected ? '🔄 Switch Scale' : '🔗 Connect Weighing Machine';
        }

        async function disconnectLooseWeighingScale() {
            const c = window._looseScaleConn;
            window._looseScaleConn = null;
            try { if (c && c.type === 'bt' && c.device?.gatt?.connected) c.device.gatt.disconnect(); } catch (_) { }
            try { if (c && c.type === 'serial' && c.reader) await c.reader.cancel(); } catch (_) { }
            try { if (c && c.type === 'serial' && c.port) await c.port.close(); } catch (_) { }
            setLooseScaleUiState(false, 'Disconnected');
        }

        function parseScalePacketBytes(dataView) {
            if (!dataView || !dataView.byteLength) return null;
            try {
                const txt = new TextDecoder().decode(new Uint8Array(dataView.buffer, dataView.byteOffset, dataView.byteLength)).trim();
                const mKg = txt.match(/(-?\d+(?:\.\d+)?)\s*(kg|g|gm)?/i);
                if (mKg && /[0-9]/.test(txt) && /^[\s+\-:=A-Za-z0-9.]+$/.test(txt)) {
                    let v = parseFloat(mKg[1]);
                    if (Number.isFinite(v) && v >= 0) {
                        if (mKg[2] && mKg[2].toLowerCase().startsWith('g')) v = v / 1000;
                        return v;
                    }
                }
            } catch (_) { }
            // IEEE 11073 Weight Measurement (GATT 0x2A9D): bytes[1..2] uint16 * 0.005 kg (SI)
            if (dataView.byteLength >= 3) {
                const raw = dataView.getUint16(1, true);
                if (raw > 0 && raw < 65000) return Number((raw * 0.005).toFixed(3));
            }
            return null;
        }

        async function connectLooseWeighingScale() {
            const hint = document.getElementById('looseAutoHint');
            // 1. Prefer Web Bluetooth on Android/Chrome/Desktop when available
            if (navigator.bluetooth && typeof navigator.bluetooth.requestDevice === 'function') {
                try {
                    setLooseScaleUiState(false, 'Pairing BT...');
                    const device = await navigator.bluetooth.requestDevice({
                        acceptAllDevices: true,
                        optionalServices: ['0000181d-0000-1000-8000-00805f9b34fb', '0000ffe0-0000-1000-8000-00805f9b34fb', '6e400001-b5a3-f393-e0a9-e50e24dcca9e']
                    });
                    await disconnectLooseWeighingScale();
                    const server = await device.gatt.connect();
                    window._looseScaleConn = { type: 'bt', device };
                    device.addEventListener('gattserverdisconnected', () => setLooseScaleUiState(false, 'Scale Disconnected'), { once: true });
                    const services = await server.getPrimaryServices();
                    for (const svc of services) {
                        const chars = await svc.getCharacteristics();
                        for (const ch of chars) {
                            if (ch.properties.notify || ch.properties.indicate) {
                                await ch.startNotifications();
                                ch.addEventListener('characteristicvaluechanged', (ev) => {
                                    const kg = parseScalePacketBytes(ev.target.value);
                                    if (kg !== null) window.vbkOnScaleWeightKg(kg);
                                });
                            }
                        }
                    }
                    setLooseScaleUiState(true, `🟢 BT: ${device.name || 'Scale'}`);
                    if (hint) hint.textContent = `🟢 Bluetooth scale "${device.name || 'Weighing Machine'}" connected! Place item to compute rate.`;
                    return;
                } catch (err) {
                    if (err && err.name === 'NotFoundError') {
                        setLooseScaleUiState(false, 'Standby');
                        return;
                    }
                }
            }
            // 2. Fallback to Web Serial (USB OTG wired weighing machine)
            if (navigator.serial && typeof navigator.serial.requestPort === 'function') {
                try {
                    setLooseScaleUiState(false, 'Pairing USB...');
                    const port = await navigator.serial.requestPort();
                    await port.open({ baudRate: 9600 });
                    await disconnectLooseWeighingScale();
                    const reader = port.readable.getReader();
                    window._looseScaleConn = { type: 'serial', port, reader };
                    setLooseScaleUiState(true, '🟢 USB Scale Live');
                    if (hint) hint.textContent = '🟢 USB OTG Weighing Machine connected!';
                    (async () => {
                        let buf = '';
                        const dec = new TextDecoder();
                        while (window._looseScaleConn && window._looseScaleConn.port === port) {
                            const { value, done } = await reader.read();
                            if (done) break;
                            buf += dec.decode(value, { stream: true });
                            const lines = buf.split(/[\r\n]+/);
                            buf = lines.pop() || '';
                            for (const ln of lines) {
                                const m = ln.match(/(\d+(?:\.\d+)?)\s*(kg|g|gm)?/i);
                                if (m) {
                                    let kg = parseFloat(m[1]);
                                    if (m[2] && m[2].toLowerCase().startsWith('g')) kg = kg / 1000;
                                    if (Number.isFinite(kg)) window.vbkOnScaleWeightKg(kg);
                                }
                            }
                        }
                    })().catch(() => setLooseScaleUiState(false, 'Disconnected'));
                    return;
                } catch (err) {
                    setLooseScaleUiState(false, 'Standby');
                    if (err && err.name === 'NotFoundError') return;
                }
            }
            setLooseScaleUiState(false, 'Manual Mode');
            if (hint) hint.textContent = 'ℹ️ No Bluetooth/USB scale detected on this browser — use Android Chrome/APK for hardware scales, or enter/speak weight manually above.';
        }

        // =========================================================================
        // 2. BARCODE SCANNER 1-SECOND ALIGNMENT REMINDER NOTE
        // =========================================================================
        const _origOpenBcV6 = window.openVbkBarcodeScanner;
        window.openVbkBarcodeScanner = async function () {
            const toast = document.getElementById('bcAlignQuickToast');
            const toastTxt = document.getElementById('bcAlignQuickToastText');
            const lang = (currentUser && currentUser.lang) || 'en-IN';
            if (toast && toastTxt) {
                toastTxt.textContent = lang === 'ta-IN'
                    ? 'பார்கோடை சரியாக காட்டுகிறீர்களா என உறுதிப்படுத்திக் கொள்ளுங்கள்!'
                    : lang === 'kn-IN'
                        ? 'ಬಾರ್‌ಕೋಡ್ ಅನ್ನು ಸರಿಯಾಗಿ ತೋರಿಸುತ್ತಿದ್ದೀರಾ ಎಂದು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ!'
                        : 'Make sure you show the barcode clearly inside the frame!';
                toast.classList.remove('hidden');
                clearTimeout(window._bcToastTimer);
                window._bcToastTimer = setTimeout(() => {
                    toast.classList.add('hidden');
                }, 1200);
            }
            if (typeof _origOpenBcV6 === 'function') {
                return _origOpenBcV6.apply(this, arguments);
            }
        };

        // =========================================================================
        // 3. STRICT 3-LANGUAGE ENGINE (ENGLISH / TAMIL / KANNADA) — ZERO ENGLISH IN TAMIL/KANNADA
        // =========================================================================
        const VBK_FULL_DICT = {
            'ta-IN': {
                'Smart': 'ஸ்மார்ட்',
                'Advance': 'அட்வான்ஸ்',
                'Command Center': 'கட்டளை மையம்',
                'Choose your workspace mode or jump directly to billing': 'உங்கள் பணிப் பயன்முறையைத் தேர்ந்தெடுக்கவும் அல்லது நேரடியாக பில்லிங் செல்லவும்',
                'Today Sales': 'இன்றைய விற்பனை',
                'Stocks': 'சரக்குகள்',
                'SMART BILLING': 'ஸ்மார்ட் பில்லிங்',
                'Voice AI • Barcode • Fast Cart': 'குரல் ஏஐ • பார்கோடு • விரைவு கார்ட்',
                'ADVANCE SUITE': 'அட்வான்ஸ் தொகுப்பு',
                'Analytics • Stock AI • Cash Tally': 'பகுப்பாய்வு • சரக்கு ஏஐ • பணக் கணக்கு',
                'Quick Launch': 'விரைவு தொடக்கம்',
                'All 37 Tools ›': 'அனைத்து 37 கருவிகள் ›',
                'Billing AI': 'பில்லிங் ஏஐ',
                'Voice Cart': 'குரல் கார்ட்',
                'Barcode Scan': 'பார்கோடு ஸ்கேன்',
                '0.5s Auto-Add': '0.5 வினாடி தானியங்கி சேர்ப்பு',
                'Photo Billing': 'புகைப்பட பில்லிங்',
                'Snap & Bill': 'படம் பிடித்து பில்',
                'All Stocks': 'அனைத்து சரக்குகள்',
                'Stock & Rates': 'சரக்கு & விலைகள்',
                'Stock Update': 'சரக்கு புதுப்பிப்பு',
                'Add / Bill OCR': 'சேர் / பில் ஸ்கேன்',
                'Bill History': 'பில் வரலாறு',
                'Past Receipts': 'பழைய ரசீதுகள்',
                'Billing': 'பில்லிங்',
                'Profit': 'லாபம்',
                'Analysis': 'பகுப்பாய்வு',
                'History': 'வரலாறு',
                'B2B': 'பி2பி சந்தை',
                'Interactive Voice Billing AI': 'ஊடாடும் குரல் பில்லிங் ஏஐ',
                'Start': 'தொடங்கு',
                'Stop': 'நிறுத்து',
                'Instant Scan & Billing': 'உடனடி ஸ்கேன் & பில்லிங்',
                'Barcode Billing': 'பார்கோடு பில்லிங்',
                'Tap to Scan Product': 'பொருளை ஸ்கேன் செய்ய தட்டவும்',
                'Snap & Auto-Bill': 'படம் பிடித்து தானியங்கி பில்',
                'Bill Cart': 'பில் கார்ட்',
                'Hold': 'நிறுத்தி வை',
                'Clear': 'அழி',
                'Total': 'மொத்தம்',
                'Extra': 'கூடுதல்',
                'Set': 'அமை',
                'Cash': 'பணம்',
                'UPI QR': 'யூபிஐ க்யூஆர்',
                'Card': 'கார்டு',
                'Credit': 'கடன்',
                'Home': 'முகப்பு',
                'Cart': 'கார்ட்',
                'Inventory': 'சரக்கு',
                'Analytics': 'பகுப்பாய்வு',
                'Chat': 'அரட்டை',
                'Check AI': 'செக் ஏஐ',
                'Total Sales': 'மொத்த விற்பனை',
                'Net Profit': 'நிகர லாபம்',
                'Current Cart Profit': 'தற்போதைய கார்ட் லாபம்',
                'Completed Sales Total': 'முடிந்த விற்பனை மொத்தம்',
                'Completed Profit': 'முடிந்த லாபம்',
                'Essential Daily Tools': 'அன்றாட முக்கிய கருவிகள்',
                'My Customers & Notes': 'என் வாடிக்கையாளர்கள் & குறிப்புகள்',
                'Photos Library': 'புகைப்பட நூலகம்',
                'Credit Ledger': 'கடன் கணக்கு',
                'Calculator': 'கால்குலேட்டர்',
                'Notes': 'குறிப்புகள்',
                'Calendar': 'நாட்காட்டி',
                'Reminder': 'நினைவூட்டல்',
                'Orders': 'ஆர்டர்கள்',
                'GST & CA Export': 'ஜிஎஸ்டி & சிஏ ஏற்றுமதி',
                'Theme Studio': 'தீம் ஸ்டுடியோ',
                'More Utilities & Staff Controls (11)': 'மேலும் கருவிகள் & பணியாளர் கட்டுப்பாடுகள் (11)',
                'My Posts': 'என் பதிவுகள்',
                'Notification': 'அறிவிப்பு',
                'Day-End Tally': 'நாள் இறுதி கணக்கு',
                'Barcode Maker': 'பார்கோடு உருவாக்கி',
                'Offer Poster': 'சலுகை போஸ்டர்',
                'Multi-Branch': 'பல கிளைகள்',
                'Cashier Mode': 'காசாளர் பயன்முறை',
                'Requests': 'கோரிக்கைகள்',
                'Time Pass': 'நேரம்போக்கு',
                'Watch & Earn': 'பார்த்து சம்பாதி',
                'Special Access (Employee Link)': 'சிறப்பு அணுகல் (பணியாளர் இணைப்பு)',
                'Refer to Friend': 'நண்பருக்கு பரிந்துரை',
                'Account Menu': 'கணக்கு பட்டி',
                'Personal Info (Editable)': 'தனிப்பட்ட தகவல் (திருத்தலாம்)',
                'Language Change': 'மொழி மாற்றம்',
                'Help & Support': 'உதவி & ஆதரவு',
                'Funds For Us': 'எங்களுக்கான நிதி',
                'About & Updates': 'பற்றி & புதுப்பிப்புகள்',
                'Logout': 'வெளியேறு',
                'Temp Deactivate': 'தற்காலிக முடக்கம்',
                'Delete Account': 'கணக்கை நீக்கு',
                'Save Changes': 'மாற்றங்களைச் சேமி',
                'Departmental Store': 'டிபார்ட்மென்டல் ஸ்டோர்',
                'Supermarket': 'சூப்பர் மார்க்கெட்',
                'Mini Supermarket': 'மினி சூப்பர் மார்க்கெட்',
                'Retail Store': 'சில்லறை விற்பனை கடை',
                'Wholesale Shop': 'மொத்த விற்பனை கடை',
                'Pharmacy': 'மருந்தகம்',
                'Login': 'உள்நுழை',
                'Sign Up': 'பதிவு செய்',
                'Unique ID': 'தனிப்பட்ட ஐடி',
                'Password': 'கடவுச்சொல்',
                'Forgot Password?': 'கடவுச்சொல் மறந்துவிட்டதா?',
                'Help': 'உதவி',
                'All': 'அனைத்தும்',
                'Low (<10)': 'குறைவு (<10)',
                'Empty (0)': 'காலி (0)',
                'Expiring Soon': 'விரைவில் காலாவதி',
                'Expired': 'காலாவதியானது',
                'High (100+)': 'அதிகம் (100+)',
                'Manual Product Entry': 'கைமுறை பொருள் பதிவு',
                'Add to Stocks': 'சரக்கில் சேர்',
                'Bill Photo / Camera Scanner': 'பில் புகைப்படம் / கேமரா ஸ்கேனர்',
                'Upload Bill Photo': 'பில் புகைப்படம் பதிவேற்று',
                'Camera Capture': 'கேமரா படம் பிடி',
                'Daily Shop Expenses': 'தினசரி கடை செலவுகள்',
                'Stock Purchase History': 'சரக்கு கொள்முதல் வரலாறு',
                'Save Stock Purchase Entry': 'சரக்கு கொள்முதல் பதிவைச் சேமி',
                'Top Sales Today (Quick Board)': 'இன்றைய அதிக விற்பனை (விரைவு பலகை)',
                'Daily Cash Tally & Owner Alert': 'தினசரி Cash கணக்கு & Owner Alert',
                'End-of-day drawer tally & WhatsApp mismatch alert': 'நாள் இறுதி கேஷ் பாக்ஸ் கணக்கு & WhatsApp அலர்ட்',
                'Z-Report History ↗': 'Z-ரிப்போர்ட் வரலாறு ↗',
                '1️⃣ Opening Cash (₹)': '1️⃣ தொடக்க ரொக்கம் (₹)',
                '2️⃣ + Cash Sales (Auto)': '2️⃣ + ரொக்க விற்பனை (Auto)',
                '3️⃣ − Cash Expenses (Auto)': '3️⃣ − ரொக்க செலவுகள் (Auto)',
                '3️⃣b − Cash Withdrawals (₹)': '3️⃣b − எடுத்த பணம் (₹)',
                '4️⃣ − Cash Refunds (₹)': '4️⃣ − திருப்பிய பணம் (₹)',
                'Expected Box Cash': 'எதிர்பார்க்கப்படும் பாக்ஸ் பணம்',
                '5️⃣ Actual Box Cash at End of Day (₹)': '5️⃣ நாள் முடிவில் உண்மையில் இருக்கும் Cash (Actual Box Cash ₹)',
                '6️⃣ Difference': '6️⃣ வித்தியாசம் (Difference)',
                '🚨 OWNER CASH MISMATCH ALERT!': '🚨 உரிமையாளர் பண வித்தியாச எச்சரிக்கை!',
                'WhatsApp Owner Alert': 'WhatsApp உரிமையாளர் அலர்ட்',
                '✓ Save End-of-Day Cash Tally': '✓ தினசரி Cash கணக்கு சேமி',
                'Pin': 'பின் செய்',
                'Show ▾': 'காட்டு ▾',
                'Open ▾': 'திற ▾',
                'Open →': 'திற →'
            },
            'kn-IN': {
                'Smart': 'ಸ್ಮಾರ್ಟ್',
                'Advance': 'ಅಡ್ವಾನ್ಸ್',
                'Command Center': 'ಕಮಾಂಡ್ ಸೆಂಟರ್',
                'Choose your workspace mode or jump directly to billing': 'ನಿಮ್ಮ ಕಾರ್ಯಕ್ಷೇತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ನೇರವಾಗಿ ಬಿಲ್ಲಿಂಗ್‌ಗೆ ಹೋಗಿ',
                'Today Sales': 'ಇಂದಿನ ಮಾರಾಟ',
                'Stocks': 'ದಾಸ್ತಾನು',
                'SMART BILLING': 'ಸ್ಮಾರ್ಟ್ ಬಿಲ್ಲಿಂಗ್',
                'Voice AI • Barcode • Fast Cart': 'ಧ್ವನಿ ಎಐ • ಬಾರ್‌ಕೋಡ್ • ವೇಗದ ಕಾರ್ಟ್',
                'ADVANCE SUITE': 'ಅಡ್ವಾನ್ಸ್ ಸೂಟ್',
                'Analytics • Stock AI • Cash Tally': 'ವಿಶ್ಲೇಷಣೆ • ಸ್ಟಾಕ್ ಎಐ • ನಗದು ಲೆಕ್ಕ',
                'Quick Launch': 'ತ್ವರಿತ ಪ್ರಾರಂಭ',
                'All 37 Tools ›': 'ಎಲ್ಲಾ 37 ಪರಿಕರಗಳು ›',
                'Billing AI': 'ಬಿಲ್ಲಿಂಗ್ ಎಐ',
                'Voice Cart': 'ಧ್ವನಿ ಕಾರ್ಟ್',
                'Barcode Scan': 'ಬಾರ್‌ಕೋಡ್ ಸ್ಕ್ಯಾನ್',
                '0.5s Auto-Add': '0.5 ಸೆಕೆಂಡ್ ಸ್ವಯಂ ಸೇರ್ಪಡೆ',
                'Photo Billing': 'ಫೋಟೋ ಬಿಲ್ಲಿಂಗ್',
                'Snap & Bill': 'ಫೋಟೋ ತೆಗೆದು ಬಿಲ್',
                'All Stocks': 'ಎಲ್ಲಾ ದಾಸ್ತಾನು',
                'Stock & Rates': 'ದಾಸ್ತಾನು ಮತ್ತು ದರಗಳು',
                'Stock Update': 'ದಾಸ್ತಾನು ನವೀಕರಣ',
                'Add / Bill OCR': 'ಸೇರಿಸಿ / ಬಿಲ್ ಸ್ಕ್ಯಾನ್',
                'Bill History': 'ಬಿಲ್ ಇತಿಹಾಸ',
                'Past Receipts': 'ಹಳೆಯ ರಸೀದಿಗಳು',
                'Billing': 'ಬಿಲ್ಲಿಂಗ್',
                'Profit': 'ಲಾಭ',
                'Analysis': 'ವಿಶ್ಲೇಷಣೆ',
                'History': 'ಇತಿಹಾಸ',
                'B2B': 'ಬಿ2ಬಿ ಮಾರುಕಟ್ಟೆ',
                'Interactive Voice Billing AI': 'ಸಂವಾದಾತ್ಮಕ ಧ್ವನಿ ಬಿಲ್ಲಿಂಗ್ ಎಐ',
                'Start': 'ಪ್ರಾರಂಭಿಸಿ',
                'Stop': 'ನಿಲ್ಲಿಸಿ',
                'Instant Scan & Billing': 'ತಕ್ಷಣ ಸ್ಕ್ಯಾನ್ ಮತ್ತು ಬಿಲ್ಲಿಂಗ್',
                'Barcode Billing': 'ಬಾರ್‌ಕೋಡ್ ಬಿಲ್ಲಿಂಗ್',
                'Tap to Scan Product': 'ಉತ್ಪನ್ನ ಸ್ಕ್ಯಾನ್ ಮಾಡಲು ಒತ್ತಿರಿ',
                'Snap & Auto-Bill': 'ಫೋಟೋ ತೆಗೆದು ಸ್ವಯಂ ಬಿಲ್',
                'Bill Cart': 'ಬಿಲ್ ಕಾರ್ಟ್',
                'Hold': 'ಹಿಡಿದಿಡಿ',
                'Clear': 'ತೆರವುಗೊಳಿಸಿ',
                'Total': 'ಒಟ್ಟು',
                'Extra': 'ಹೆಚ್ಚುವರಿ',
                'Set': 'ಹೊಂದಿಸಿ',
                'Cash': 'ನಗದು',
                'UPI QR': 'ಯುಪಿಐ ಕ್ಯೂಆರ್',
                'Card': 'ಕಾರ್ಡ್',
                'Credit': 'ಸಾಲ',
                'Home': 'ಮುಖಪುಟ',
                'Cart': 'ಕಾರ್ಟ್',
                'Inventory': 'ದಾಸ್ತಾನು',
                'Analytics': 'ವಿಶ್ಲೇಷಣೆ',
                'Chat': 'ಚಾಟ್',
                'Check AI': 'ಚೆಕ್ ಎಐ',
                'Total Sales': 'ಒಟ್ಟು ಮಾರಾಟ',
                'Net Profit': 'ನಿವ್ವಳ ಲாಭ',
                'Current Cart Profit': 'ಪ್ರಸ್ತುತ ಕಾರ್ಟ್ ಲಾಭ',
                'Completed Sales Total': 'ಪೂರ್ಣಗೊಂಡ ಮಾರಾಟ ಒಟ್ಟು',
                'Completed Profit': 'ಪೂರ್ಣಗೊಂಡ ಲಾಭ',
                'Essential Daily Tools': 'ದೈನಂದಿನ ಅಗತ್ಯ ಪರಿಕರಗಳು',
                'My Customers & Notes': 'ನನ್ನ ಗ್ರಾಹಕರು ಮತ್ತು ಟಿಪ್ಪಣಿಗಳು',
                'Photos Library': 'ಫೋಟೋ ಲೈಬ್ರರಿ',
                'Credit Ledger': 'ಸಾಲದ ಲೆಕ್ಕ',
                'Calculator': 'ಕ್ಯಾಲ್ಕುಲೇಟರ್',
                'Notes': 'ಟಿಪ್ಪಣಿಗಳು',
                'Calendar': 'ಕ್ಯಾಲೆಂಡರ್',
                'Reminder': 'ಜ್ಞಾಪನೆ',
                'Orders': 'ಆರ್ಡರ್‌ಗಳು',
                'GST & CA Export': 'ಜಿಎಸ್‌ಟಿ ಮತ್ತು ಸಿಎ ರಫ್ತು',
                'Theme Studio': 'ಥೀಮ್ ಸ್ಟುಡಿಯೋ',
                'More Utilities & Staff Controls (11)': 'ಹೆಚ್ಚಿನ ಪರಿಕರಗಳು ಮತ್ತು ಸಿಬ್ಬಂದಿ ನಿಯಂತ್ರಣಗಳು (11)',
                'My Posts': 'ನನ್ನ ಪೋಸ್ಟ್‌ಗಳು',
                'Notification': 'ಅಧಿಸೂಚನೆ',
                'Day-End Tally': 'ದಿನದ ಅಂತ್ಯದ ಲೆಕ್ಕ',
                'Barcode Maker': 'ಬಾರ್‌ಕೋಡ್ ತಯಾರಕ',
                'Offer Poster': 'ಆಫರ್ ಪೋಸ್ಟರ್',
                'Multi-Branch': 'ಬಹು-ಶಾಖೆ',
                'Cashier Mode': 'ಕ್ಯಾಷಿಯರ್ ಮೋಡ್',
                'Requests': 'ವಿನಂತಿಗಳು',
                'Time Pass': 'ಟೈಮ್ ಪಾಸ್',
                'Watch & Earn': 'ನೋಡಿ ಗಳಿಸಿ',
                'Special Access (Employee Link)': 'ವಿಶೇಷ ಪ್ರವೇಶ (ಸಿಬ್ಬಂದಿ ಲಿಂಕ್)',
                'Refer to Friend': 'ಸ್ನೇಹಿತರಿಗೆ ಶಿಫಾರಸು ಮಾಡಿ',
                'Account Menu': 'ಖಾತೆ ಮೆನು',
                'Personal Info (Editable)': 'ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ (ತಿದ್ದುಪಡಿ)',
                'Language Change': 'ಭಾಷೆ ಬದಲಾವಣೆ',
                'Help & Support': 'ಸಹಾಯ ಮತ್ತು ಬೆಂಬಲ',
                'Funds For Us': 'ನಮಗಾಗಿ ನಿಧಿ',
                'About & Updates': 'ಬಗ್ಗೆ ಮತ್ತು ನವೀಕರಣಗಳು',
                'Logout': 'ಲಾಗ್ ಔಟ್',
                'Temp Deactivate': 'ತಾತ್ಕಾಲಿಕ ನಿಷ್ಕ್ರಿಯಗೊಳಿಸಿ',
                'Delete Account': 'ಖಾತೆಯನ್ನು ಅಳಿಸಿ',
                'Save Changes': 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ',
                'Departmental Store': 'ಡಿಪಾರ್ಟ್‌ಮೆಂಟಲ್ ಸ್ಟೋರ್',
                'Supermarket': 'ಸೂಪರ್ ಮಾರ್ಕೆಟ್',
                'Mini Supermarket': 'ಮಿನಿ ಸೂಪರ್ ಮಾರ್ಕೆಟ್',
                'Retail Store': 'ಚಿಲ್ಲರೆ ಅಂಗಡಿ',
                'Wholesale Shop': 'ಸಗಟು ಅಂಗಡಿ',
                'Pharmacy': 'ಔಷಧಾಲಯ',
                'Login': 'ಲಾಗಿನ್',
                'Sign Up': 'ಸೈನ್ ಅಪ್',
                'Unique ID': 'ವಿಶಿಷ್ಟ ಐಡಿ',
                'Password': 'ಪಾಸ್‌ವರ್ಡ್',
                'Forgot Password?': 'ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿರುವಿರಾ?',
                'Help': 'ಸಹಾಯ',
                'All': 'ಎಲ್ಲಾ',
                'Low (<10)': 'ಕಡಿಮೆ (<10)',
                'Empty (0)': 'ಖಾಲಿ (0)',
                'Expiring Soon': 'ಶೀಘ್ರದಲ್ಲೇ ಮುಕ್ತಾಯ',
                'Expired': 'ಮುಕ್ತಾಯವಾಗಿದೆ',
                'High (100+)': 'ಹೆಚ್ಚು (100+)',
                'Manual Product Entry': 'ಹಸ್ತಚಾಲಿತ ಉತ್ಪನ್ನ ನಮೂದು',
                'Add to Stocks': 'ದಾಸ್ತಾನಿಗೆ ಸೇರಿಸಿ',
                'Bill Photo / Camera Scanner': 'ಬಿಲ್ ಫೋಟೋ / ಕ್ಯಾಮೆರಾ ಸ್ಕ್ಯಾನರ್',
                'Upload Bill Photo': 'ಬಿಲ್ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ',
                'Camera Capture': 'ಕ್ಯಾಮೆರಾ ಫೋಟೋ ತೆಗೆಯಿರಿ',
                'Daily Shop Expenses': 'ದೈನಂದಿನ ಅಂಗಡಿ ವೆಚ್ಚಗಳು',
                'Stock Purchase History': 'ದಾಸ್ತಾನು ಖರೀದಿ ಇತಿಹಾಸ',
                'Save Stock Purchase Entry': 'ದಾಸ್ತಾನು ಖರೀದಿ ನಮೂದನ್ನು ಉಳಿಸಿ',
                'Top Sales Today (Quick Board)': 'ಇಂದಿನ ಅತಿ ಹೆಚ್ಚು ಮಾರಾಟ (ತ್ವರಿತ ಬೋರ್ಡ್)',
                'Daily Cash Tally & Owner Alert': 'ದೈನಂದಿನ ನಗದು ಲೆಕ್ಕ ಮತ್ತು ಮಾಲೀಕರ ಎಚ್ಚರಿಕೆ',
                'End-of-day drawer tally & WhatsApp mismatch alert': 'ದಿನದ ಅಂತ್ಯದ ಕ್ಯಾಶ್ ಬಾಕ್ಸ್ ಲೆಕ್ಕ ಮತ್ತು WhatsApp ಎಚ್ಚರಿಕೆ',
                'Z-Report History ↗': 'Z-ವರದಿ ಇತಿಹಾಸ ↗',
                '1️⃣ Opening Cash (₹)': '1️⃣ ಆರಂಭಿಕ ನಗದು (₹)',
                '2️⃣ + Cash Sales (Auto)': '2️⃣ + ನಗದು ಮಾರಾಟ (Auto)',
                '3️⃣ − Cash Expenses (Auto)': '3️⃣ − ನಗದು ವೆಚ್ಚಗಳು (Auto)',
                '3️⃣b − Cash Withdrawals (₹)': '3️⃣b − ನಗದು ಹಿಂಪಡೆಯುವಿಕೆ (₹)',
                '4️⃣ − Cash Refunds (₹)': '4️⃣ − ನಗದು ಮರುಪಾವತಿ (₹)',
                'Expected Box Cash': 'ನಿರೀಕ್ಷಿತ ಬಾಕ್ಸ್ ನಗದು',
                '5️⃣ Actual Box Cash at End of Day (₹)': '5️⃣ ದಿನದ ಅಂತ್ಯದ ನಿಜವಾದ ಬಾಕ್ಸ್ ನಗದು (₹)',
                '6️⃣ Difference': '6️⃣ ವ್ಯತ್ಯಾಸ',
                '🚨 OWNER CASH MISMATCH ALERT!': '🚨 ಮಾಲೀಕರ ನಗದು ವ್ಯತ್ಯಾಸ ಎಚ್ಚರಿಕೆ!',
                'WhatsApp Owner Alert': 'WhatsApp ಮಾಲೀಕರ ಎಚ್ಚರಿಕೆ',
                '✓ Save End-of-Day Cash Tally': '✓ ದೈನಂದಿನ ನಗದು ಲೆಕ್ಕ ಉಳಿಸಿ',
                'Pin': 'ಪಿನ್ ಮಾಡಿ',
                'Show ▾': 'ತೋರಿಸಿ ▾',
                'Open ▾': 'ತೆರೆಯಿರಿ ▾',
                'Open →': 'ತೆರೆಯಿರಿ →'
            }
        };

        const VBK_WORD_FALLBACK = {
            'ta-IN': {
                'Search': 'தேடு', 'Add': 'சேர்', 'Edit': 'திருத்து', 'Delete': 'நீக்கு', 'Save': 'சேமி',
                'Close': 'மூடு', 'Cancel': 'ரத்து', 'Update': 'புதுப்பி', 'Stock': 'சரக்கு', 'Rate': 'விலை',
                'Price': 'விலை', 'Qty': 'அளவு', 'Total': 'மொத்தம்', 'Bill': 'பில்', 'Bills': 'பில்கள்',
                'Profit': 'லாபம்', 'Loss': 'நஷ்டம்', 'Sales': 'விற்பனை', 'Today': 'இன்று', 'Week': 'வாரம்',
                'Month': 'மாதம்', 'Day': 'நாள்', 'Customer': 'வாடிக்கையாளர்', 'Shop': 'கடை', 'Store': 'கடை',
                'Name': 'பெயர்', 'Phone': 'தொலைபேசி', 'State': 'மாநிலம்', 'District': 'மாவட்டம்', 'City': 'நகரம்',
                'Date': 'தேதி', 'Time': 'நேரம்', 'Mode': 'முறை', 'Status': 'நிலை', 'Active': 'செயலில்',
                'Apply': 'பயன்படுத்து', 'Tools': 'கருவிகள்', 'Settings': 'அமைப்புகள்', 'Profile': 'சுயவிவரம்',
                'Voice': 'குரல்', 'Scan': 'ஸ்கேன்', 'Photo': 'புகைப்படம்', 'Camera': 'கேமரா', 'Upload': 'பதிவேற்று',
                'Print': 'அச்சிடு', 'Share': 'பகிர்', 'Copy': 'நகலெடு', 'Send': 'அனுப்பு', 'Back': 'பின்செல்',
                'Done': 'முடிந்தது', 'Ready': 'தயார்', 'Items': 'பொருட்கள்', 'Item': 'பொருள்', 'Amount': 'தொகை'
            },
            'kn-IN': {
                'Search': 'ಹುಡುಕಿ', 'Add': 'ಸೇರಿಸಿ', 'Edit': 'ತಿದ್ದುಪಡಿ', 'Delete': 'ಅಳಿಸಿ', 'Save': 'ಉಳಿಸಿ',
                'Close': 'ಮುಚ್ಚಿ', 'Cancel': 'ರದ್ದು', 'Update': 'ನವೀಕರಿಸಿ', 'Stock': 'ದಾಸ್ತಾನು', 'Rate': 'ದರ',
                'Price': 'ಬೆಲೆ', 'Qty': 'ಪ್ರಮಾಣ', 'Total': 'ಒಟ್ಟು', 'Bill': 'ಬಿಲ್', 'Bills': 'ಬಿಲ್‌ಗಳು',
                'Profit': 'ಲಾಭ', 'Loss': 'ನಷ್ಟ', 'Sales': 'ಮಾರಾಟ', 'Today': 'ಇಂದು', 'Week': 'ವಾರ',
                'Month': 'ತಿಂಗಳು', 'Day': 'ದಿನ', 'Customer': 'ಗ್ರಾಹಕ', 'Shop': 'ಅಂಗಡಿ', 'Store': 'ಅಂಗಡಿ',
                'Name': 'ಹೆಸರು', 'Phone': 'ಫೋನ್', 'State': 'ರಾಜ್ಯ', 'District': 'ಜಿಲ್ಲೆ', 'City': 'ನಗರ',
                'Date': 'ದಿನಾಂಕ', 'Time': 'ಸಮಯ', 'Mode': 'ವಿಧಾನ', 'Status': 'ಸ್ಥಿತಿ', 'Active': 'ಸಕ್ರಿಯ',
                'Apply': 'ಅನ್ವಯಿಸಿ', 'Tools': 'ಪರಿಕರಗಳು', 'Settings': 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು', 'Profile': 'ಪ್ರೊಫೈಲ್',
                'Voice': 'ಧ್ವನಿ', 'Scan': 'ಸ್ಕ್ಯಾನ್', 'Photo': 'ಫೋಟೋ', 'Camera': 'ಕ್ಯಾಮೆರಾ', 'Upload': 'ಅಪ್‌ಲೋಡ್',
                'Print': 'ಮುದ್ರಿಸಿ', 'Share': 'ಹಂಚಿಕೊಳ್ಳಿ', 'Copy': 'ನಕಲಿಸಿ', 'Send': 'ಕಳುಹಿಸಿ', 'Back': 'ಹಿಂದೆ',
                'Done': 'ಮುಗಿದಿದೆ', 'Ready': 'ಸಿದ್ಧ', 'Items': 'ವಸ್ತುಗಳು', 'Item': 'ವಸ್ತು', 'Amount': 'ಮೊತ್ತ'
            }
        };

        const VBK_PLACEHOLDER_DICT = {
            'ta-IN': {
                'Search stock item to add...': 'சேர்க்க வேண்டிய சரக்கு பொருளைத் தேடுங்கள்...',
                'Search stock items...': 'சரக்கு பொருட்களைத் தேடுங்கள்...',
                'Search bill ID, item name, or payment mode...': 'பில் ஐடி, பொருள் பெயர் அல்லது பணம் செலுத்தும் முறையைத் தேடுங்கள்...',
                'Enter your Unique ID': 'உங்கள் தனிப்பட்ட ஐடியை உள்ளிடவும்',
                'Enter your Password': 'உங்கள் கடவுச்சொல்லை உள்ளிடவும்',
                'Expense note': 'செலவு குறிப்பு',
                'Type your note...': 'உங்கள் குறிப்பை தட்டச்சு செய்யவும்...',
                'Customer': 'வாடிக்கையாளர்',
                'Shop Name': 'கடையின் பெயர்',
                'Name': 'பெயர்',
                'Phone': 'தொலைபேசி எண்',
                'Counted Cash in Drawer ₹': 'பாக்ஸில் எண்ணிய ரொக்கம் ₹'
            },
            'kn-IN': {
                'Search stock item to add...': 'ಸೇರಿಸಲು ದಾಸ್ತಾನು ವಸ್ತುವನ್ನು ಹುಡುಕಿ...',
                'Search stock items...': 'ದಾಸ್ತಾನು ವಸ್ತುಗಳನ್ನು ಹುಡುಕಿ...',
                'Search bill ID, item name, or payment mode...': 'ಬಿಲ್ ಐಡಿ, ವಸ್ತುವಿನ ಹೆಸರು ಅಥವಾ ಪಾವತಿ ವಿಧಾನ ಹುಡುಕಿ...',
                'Enter your Unique ID': 'ನಿಮ್ಮ ವಿಶಿಷ್ಟ ಐಡಿ ನಮೂದಿಸಿ',
                'Enter your Password': 'ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ',
                'Expense note': 'ವೆಚ್ಚದ ಟಿಪ್ಪಣಿ',
                'Type your note...': 'ನಿಮ್ಮ ಟಿಪ್ಪಣಿಯನ್ನು ಟೈಪ್ ಮಾಡಿ...',
                'Customer': 'ಗ್ರಾಹಕ',
                'Shop Name': 'ಅಂಗಡಿಯ ಹೆಸರು',
                'Name': 'ಹೆಸರು',
                'Phone': 'ಫೋನ್ ಸಂಖ್ಯೆ',
                'Counted Cash in Drawer ₹': 'ಡ್ರಾಯರ್‌ನಲ್ಲಿ ಎಣಿಸಿದ ನಗದು ₹'
            }
        };

        function translateUiString(raw, lang) {
            if (!raw || lang === 'en-IN') return raw;
            const dict = VBK_FULL_DICT[lang];
            const wdict = VBK_WORD_FALLBACK[lang];
            if (!dict) return raw;
            const trimmed = raw.trim();
            if (!trimmed || /^[0-9₹.,:%+\-•→›▾‹()/\s]+$/.test(trimmed)) return raw;
            if (trimmed === 'VBK') return raw;
            if (dict[trimmed]) return raw.replace(trimmed, dict[trimmed]);

            // Word-level replacement so zero English words remain in Tamil / Kannada mode
            let out = raw;
            if (wdict) {
                Object.keys(wdict).sort((a, b) => b.length - a.length).forEach(engWord => {
                    const rx = new RegExp('\\b' + engWord + '\\b', 'gi');
                    out = out.replace(rx, wdict[engWord]);
                });
            }
            return out;
        }

        let _vbkApplyingI18n = false;
        function applyStrictAppLanguage(lang) {
            if (_vbkApplyingI18n) return;
            _vbkApplyingI18n = true;
            try {
                const targetLang = (lang === 'ta-IN' || lang === 'kn-IN') ? lang : 'en-IN';
                document.documentElement.lang = targetLang;
                const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
                let node;
                while ((node = walker.nextNode())) {
                    const parentEl = node.parentElement;
                    const parentTag = parentEl ? parentEl.tagName : '';
                    if (parentTag === 'SCRIPT' || parentTag === 'STYLE' || parentTag === 'NOSCRIPT') continue;
                    if (parentEl && parentEl.closest('#dcDiffStatusBadge, #dcMismatchDetailTxt, #dcMismatchPill, #dcCashSalesAuto, #dcCashExpensesAuto, #dcExpectedCashDisplay')) continue;
                    if (!node._origEnText) node._origEnText = node.nodeValue;
                    const base = node._origEnText;
                    if (!base || !base.trim()) continue;
                    node.nodeValue = targetLang === 'en-IN' ? base : translateUiString(base, targetLang);
                }

                // Translate input placeholders
                document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach(el => {
                    if (!el.dataset.origPh) el.dataset.origPh = el.placeholder;
                    const origPh = el.dataset.origPh;
                    if (targetLang === 'en-IN') {
                        el.placeholder = origPh;
                    } else {
                        const pMap = VBK_PLACEHOLDER_DICT[targetLang] || {};
                        el.placeholder = pMap[origPh] || translateUiString(origPh, targetLang);
                    }
                });

                // Update top header store category in chosen language
                const hdrSub = document.getElementById('hdrSubInfo');
                if (hdrSub && currentUser) {
                    const catRaw = currentUser.storeCategory || 'Departmental Store';
                    hdrSub.textContent = targetLang === 'en-IN' ? catRaw.toUpperCase() : translateUiString(catRaw, targetLang);
                }
                if (typeof recalcDailyCashLedger === 'function') recalcDailyCashLedger();
            } finally {
                _vbkApplyingI18n = false;
            }
        }

        // Hook into `saveLangChange` and incrementally translate new dynamic subtrees without freezing
        const _origSaveLangChangeV6 = window.saveLangChange;
        window.saveLangChange = function () {
            const sel = document.getElementById('profLangSelect');
            const chosen = sel ? sel.value : 'en-IN';
            if (currentUser) {
                currentUser.lang = chosen;
                saveUser();
            }
            if (recognition) recognition.lang = chosen;
            if (typeof _origSaveLangChangeV6 === 'function') {
                try { _origSaveLangChangeV6.apply(this, arguments); } catch (e) { }
            }
            applyStrictAppLanguage(chosen);
        };

        // Coalesced incremental MutationObserver: translates only newly added nodes when language != en-IN
        const _vbkPendingLangNodes = new Set();
        const _vbkLangObserver = new MutationObserver((mutations) => {
            if (!currentUser || !currentUser.lang || currentUser.lang === 'en-IN') return;
            if (window._vbkApplyingI18nGlobal) return;
            for (let i = 0; i < mutations.length; i++) {
                const added = mutations[i].addedNodes;
                if (!added || !added.length) continue;
                for (let j = 0; j < added.length; j++) {
                    const n = added[j];
                    if (n && (n.nodeType === 1 || n.nodeType === 3)) _vbkPendingLangNodes.add(n);
                }
            }
            if (!_vbkPendingLangNodes.size) return;
            clearTimeout(window._vbkLangObsTimer);
            window._vbkLangObsTimer = setTimeout(() => {
                const batch = Array.from(_vbkPendingLangNodes);
                _vbkPendingLangNodes.clear();
                if (!currentUser || !currentUser.lang || currentUser.lang === 'en-IN') return;
                if (typeof window.applyStrictAppLanguageNodes === 'function') {
                    window.applyStrictAppLanguageNodes(batch, currentUser.lang);
                } else {
                    applyStrictAppLanguage(currentUser.lang);
                }
            }, 90);
        });
        window.addEventListener('DOMContentLoaded', () => {
            _vbkLangObserver.observe(document.body, { childList: true, subtree: true });
            if (currentUser && currentUser.lang && currentUser.lang !== 'en-IN') {
                applyStrictAppLanguage(currentUser.lang);
            }
        });
    