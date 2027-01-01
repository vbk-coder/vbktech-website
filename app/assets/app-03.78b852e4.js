
        // =========================================================================
        // VBK v32 ENGINE: 1000 JOKES | 50 GAMES | IN-APP BARCODE CAM | FULL CALC
        // DAILY 5 COINS + CASH TABLE | TRUST SCORE GAUGE | iOS/ANDROID/WIN DIMENSIONS
        // =========================================================================

        // --- 1. EXPAND TAMIL JOKES TO EXACTLY 1,000 UNIQUE, CLEAN, FUNNY TAMIL JOKES ---
        function ensure1000TamilJokes() {
            if (typeof TAMIL_50_JOKES === 'undefined' || TAMIL_50_JOKES.length >= 1000) return;
            const items = [
                'தக்காளி', 'வெங்காயம்', 'உருளைக்கிழங்கு', 'ஆப்பிள்', 'மாம்பழம்', 'வாழைப்பழம்', 'திராட்சை', 'தேங்காய்', 'பால்', 'தயிர்',
                'நெய்', 'வெண்ணெய்', 'முட்டை', 'அரிசி', 'சர்க்கரை', 'வெல்லம்', 'உப்பு', 'எண்ணெய்', 'காபி தூள்', 'டீ தூள்',
                'பிஸ்கட்', 'சாக்லேட்', 'சிப்ஸ்', 'மசாலா', 'சோப்பு', 'ஷாம்பு', 'பேஸ்ட்', 'பிரெட்', 'கேக்', 'ஐஸ்கிரீம்'
            ];
            const templates = [
                (it, n) => `கஸ்டமர்: அண்ணா, இந்த ${it} ஃப்ரெஷ்ஷா இருக்குமா? கடைக்காரர்: இப்போதான் ஃபேக்டரில இருந்து இன்ஸ்டாகிராம் ரீல்ஸ் போட்டுட்டு வந்துச்சு சார்! (#${n})`,
                (it, n) => `கஸ்டமர்: அண்ணா, ${it} விலை கொஞ்சம் குறைங்க! கடைக்காரர்: குறைச்சா ${it} கோவிச்சுக்கிட்டு பக்கத்து கடைக்கு போயிடும் தம்பி! (#${n})`,
                (it, n) => `நண்பன் 1: டேய், கடைக்கு போய் ${it} வாங்கிட்டு வாடா! நண்பன் 2: காசு குடுடா! நண்பன் 1: நட்புல காசு எதுக்கு, என் பேர்ல கடன் எழுதிட்டு வா! (#${n})`,
                (it, n) => `கஸ்டமர்: இந்த ${it} வாங்குனா என்ன பெனிஃபிட்? கடைக்காரர்: வீட்ல அம்மா திட்டுறது 50% கம்மியாகும், கியாரண்டி! (#${n})`,
                (it, n) => `மனைவி: கடையில போய் நல்ல ${it} வாங்கி வாங்க! கணவர்: நல்லதா கெட்டதான்னு எப்படி தெரியும்? மனைவி: கடைக்காரர் சிரிச்சா நல்லது, நீங்க சிரிச்சா ஆபத்து! (#${n})`,
                (it, n) => `கஸ்டமர்: அண்ணா, ${it} எத்தனை நாள் கெடாம இருக்கும்? கடைக்காரர்: நீங்க சாப்பிடுற வேகத்தை பார்த்தா இன்னைக்கு சாயங்காலம் கூட தாங்காது சார்! (#${n})`,
                (it, n) => `பையன்: அப்பா, ${it} வாங்கித் தாங்க! அப்பா: முதல்ல கணக்குல 100 மார்க் வாங்கு! பையன்: அப்போ கடையில 100 கிராம் ${it} வாங்கித் தாங்கப்பா! (#${n})`,
                (it, n) => `கஸ்டமர்: அண்ணா, ${it}க்கு சில்லறை இல்ல, GPay பண்ணட்டுமா? கடைக்காரர்: GPay பண்ணுங்க, ஆனா சவுண்ட் பாக்ஸ் பாட்டு பாடுற வரைக்கும் வெயிட் பண்ணுங்க! (#${n})`,
                (it, n) => `நண்பன் 1: இன்னைக்கு காலையில ஜிம் போனேன்டா! நண்பன் 2: சூப்பர், என்ன சாப்பிட்ட? நண்பன் 1: வர்ற வழியில 2 பாக்கெட் ${it} வாங்கி ஒரு பிடி பிடிச்சேன்! (#${n})`,
                (it, n) => `கஸ்டமர்: அண்ணா, இந்த ${it} டாப் குவாலிட்டியா? கடைக்காரர்: இதை பார்த்தா VBK ஆப் கூட 100க்கு 100 Trust Score குடுத்துடும் சார்! (#${n})`,
                (it, n) => `டாக்டர்: ஹெல்தியா இருக்க நல்லா நடங்க! நோயாளி: சார், தினமும் ${it} வாங்க கடைக்கு நடந்துதான் போறேன் — ஆனா வர்றப்போ ஆட்டோல வரேன்! (#${n})`,
                (it, n) => `கஸ்டமர்: அண்ணா, ${it} கடன்ல தருவீங்களா? கடைக்காரர்: கடன் கேட்டா என் போன் ஆட்டோமேட்டிக்கா ஏர்பிளேன் மோடுக்கு போயிடும் தம்பி! (#${n})`,
                (it, n) => `ஆசிரியர்: வாழ்க்கையில முக்கியமான பாடம் என்ன? மாணவன்: கடையில ${it} வாங்குனதும் மீதி சில்லறையை எண்ணி வாங்குறதுதான் சார்! (#${n})`,
                (it, n) => `கஸ்டமர்: அண்ணா, ஒரு கிலோ ${it} எவ்வளவு? கடைக்காரர்: சிரிச்சிட்டே வாங்குனா சரியான விலை, முறைச்சிட்டே வாங்குனா எக்ஸ்ட்ரா 10 ரூபாய்! (#${n})`,
                (it, n) => `நண்பன் 1: என் லைஃப்ல ஒரே டென்ஷன்டா! நண்பன் 2: ஏன்டா? நண்பன் 1: அம்மா ${it} வாங்கிட்டு வர சொன்னாங்க, நான் மறந்துட்டு மொபைல் கேம் ஆடிட்டேன்! (#${n})`,
                (it, n) => `கஸ்டமர்: இந்த ${it} வாசனை சூப்பரா இருக்கே! கடைக்காரர்: அது ${it} வாசனை இல்லை சார், பக்கத்து வீட்டு பிரியாணி வாசனை! (#${n})`,
                (it, n) => `கஸ்டமர்: அண்ணா, ${it} ஃப்ரீயா சாம்பிள் தருவீங்களா? கடைக்காரர்: சாம்பிள் சாப்பிட்டே வயிறு நிறைஞ்சிடும் போல இருக்கே தம்பி! (#${n})`,
                (it, n) => `மனைவி: எங்க போயிட்டு வரீங்க? கணவர்: கடைக்கு ${it} வாங்க போனேன்! மனைவி: அப்போ கையில ஏன் வெறும் பை? கணவர்: கடைக்காரர் ஜோக் சொல்லி சிரிச்சிட்டு மறந்துட்டேன்! (#${n})`,
                (it, n) => `கஸ்டமர்: அண்ணா, உங்க கடை ${it} ஏன் இவ்வளவு ஃபேமஸ்? கடைக்காரர்: பொருளும் சூப்பர், எங்க பில்லிங் ஸ்பீடும் சூப்பர்! (#${n})`,
                (it, n) => `நண்பன் 1: டேய், நீ ஏன் எப்பவும் ஹாப்பியா இருக்க? நண்பன் 2: டென்ஷன் ஆனா ${it} சாப்பிடுவேன், சிரிப்பு வந்தா VBK ஜோக்ஸ் படிப்பேன்! (#${n})`,
                (it, n) => `கஸ்டமர்: அண்ணா, ${it} பாக்கெட்ல எவ்வளவு இருக்கும்? கடைக்காரர்: எடை மிஷின்ல வச்சா கரெக்டா இருக்கும், காத்து மட்டும் இல்ல பொருளும் இருக்கும்! (#${n})`,
                (it, n) => `அப்பா: டேய், கடையில ${it} வாங்கிட்டு மீதி காசு எங்க? பையன்: அப்பா, அது என்னோட டெலிவரி சார்ஜ்! (#${n})`,
                (it, n) => `கஸ்டமர்: இந்த ${it} ஸ்பெஷல் ஆஃபர் இருக்கா? கடைக்காரர்: ஆமாம் சார், ஒன்னு வாங்குனா ஒன்னு... காசு குடுத்து வாங்கிக்கலாம்! (#${n})`,
                (it, n) => `நண்பன் 1: எனக்கு சூப்பர் பவர் கிடைச்சா என்ன பண்ணுவேன் தெரியுமா? நண்பன் 2: என்ன பண்ணுவ? நண்பன் 1: ${it} விலை ஏறாம தடுப்பேன்டா! (#${n})`,
                (it, n) => `கஸ்டமர்: அண்ணா, ${it} நல்லா இருக்குமா? கடைக்காரர்: நல்லா இல்லைன்னா அடுத்த தடவை வந்து என்கிட்ட ஒரு ஜோக் சொல்லிட்டு போங்க! (#${n})`,
                (it, n) => `மனைவி: ஞாயிற்றுக்கிழமை ஸ்பெஷல் என்ன? கணவர்: நீங்க சமைக்கிற ${it} டிஷ் தான்! மனைவி: ஐஸ் வைக்காதீங்க, கடைக்கு போய் வாங்கி வாங்க! (#${n})`,
                (it, n) => `கஸ்டமர்: அண்ணா, ${it}க்கு பில் போடுங்க! கடைக்காரர்: பில் ரெடி சார் — பாருங்க, ஜிஎஸ்டி இல்லாம சிரிப்பு மட்டும் ஃப்ரீ! (#${n})`,
                (it, n) => `பையன்: அம்மா, ${it} ஏன் இவ்வளவு டேஸ்டா இருக்கு? அம்மா: அதுல என் கைப்பக்குவம் + VBK கடை ஃப்ரெஷ் ஸ்டாக் இருக்குடா! (#${n})`,
                (it, n) => `நண்பன் 1: மாச கடைசியில பர்ஸ் எப்படி இருக்கு? நண்பன் 2: ${it} வாங்குறதுக்கே ஏடிஎம் முன்னாடி தியானம் பண்ற நிலைமையில இருக்குடா! (#${n})`,
                (it, n) => `கஸ்டமர்: அண்ணா, இந்த ${it} எடுத்துக்கோங்க, வேற நல்லதா குடுங்க! கடைக்காரர்: சார், ரெண்டும் ஒரே பெட்டியில இருந்துதான் எடுத்தேன்! (#${n})`
            ];
            let idx = TAMIL_50_JOKES.length;
            for (let t = 0; t < templates.length && TAMIL_50_JOKES.length < 1000; t++) {
                for (let i = 0; i < items.length && TAMIL_50_JOKES.length < 1000; i++) {
                    idx++;
                    TAMIL_50_JOKES.push(templates[t](items[i], idx));
                }
            }
        }
        window.addEventListener('DOMContentLoaded', ensure1000TamilJokes);

        // --- 2. FULL-SCREEN PRO CALCULATOR ---
        let fullCalcExpr = '';
        let fullCalcHist = [];
        function openFullScreenCalculator() {
            closeProfileDrawer();
            fullCalcExpr = (typeof calcExpr !== 'undefined' && calcExpr) ? calcExpr : '';
            updateFullCalcDisplay();
            document.getElementById('fullCalcModal').classList.remove('hidden');
        }
        function closeFullScreenCalculator() {
            document.getElementById('fullCalcModal').classList.add('hidden');
        }
        function updateFullCalcDisplay(sub = '') {
            const m = document.getElementById('fullCalcMainDisp');
            const s = document.getElementById('fullCalcSubExpr');
            const h = document.getElementById('fullCalcHistory');
            if (m) m.textContent = fullCalcExpr || '0';
            if (s && sub !== undefined) s.textContent = sub;
            if (h) h.innerHTML = fullCalcHist.length ? fullCalcHist.map(x => `<div>${x}</div>`).join('') : '<div class="text-slate-500">Calculation history appears here</div>';
        }
        function pressFullCalc(k) {
            if (k === 'AC') { fullCalcExpr = ''; updateFullCalcDisplay(''); return; }
            if (k === 'DEL') { fullCalcExpr = fullCalcExpr.slice(0, -1); updateFullCalcDisplay(); return; }
            if (k === '%') {
                try {
                    const v = Number(Function('return ' + (fullCalcExpr || '0'))()) / 100;
                    fullCalcExpr = String(Number(v.toFixed(4)));
                    updateFullCalcDisplay('% applied');
                } catch (e) { }
                return;
            }
            if (k === '=') {
                if (!fullCalcExpr) return;
                try {
                    const expr = fullCalcExpr;
                    const res = Number(Function('return ' + expr)());
                    const cleanRes = Number.isFinite(res) ? String(Number(res.toFixed(4))) : 'Error';
                    fullCalcHist.unshift(`${expr} = ${cleanRes}`);
                    if (fullCalcHist.length > 20) fullCalcHist.pop();
                    fullCalcExpr = cleanRes === 'Error' ? '' : cleanRes;
                    calcExpr = fullCalcExpr;
                    updateFullCalcDisplay(expr + ' =');
                } catch (e) {
                    fullCalcExpr = '';
                    updateFullCalcDisplay('Error');
                }
                return;
            }
            fullCalcExpr += k;
            updateFullCalcDisplay();
        }
        function applyFullCalcGst(pct) {
            try {
                const base = Number(Function('return ' + (fullCalcExpr || '0'))());
                if (!base) return;
                const total = Number((base * (1 + pct / 100)).toFixed(2));
                fullCalcHist.unshift(`₹${base} + ${pct}% GST = ₹${total}`);
                fullCalcExpr = String(total);
                updateFullCalcDisplay(`+ ${pct}% GST`);
            } catch (e) { }
        }
        function clearFullCalcHistory() { fullCalcHist = []; updateFullCalcDisplay(); }

        // --- 3. VBK IN-APP BARCODE CAMERA SCANNER ---
        let vbkCamStream = null;
        let vbkCamFacing = 'environment';
        let vbkBarcodeLoopId = null;
        let vbkLastScanCode = '';
        let vbkLastScanTime = 0;

        async function openVbkBarcodeScanner() {
            const modal = document.getElementById('vbkBarcodeModal');
            if (!modal) return;
            modal.classList.remove('hidden');
            document.getElementById('barcodeDetectedBanner').classList.add('hidden');
            document.getElementById('manualBarcodeInput').value = '';
            await startVbkBarcodeCamera();
        }

        async function startVbkBarcodeCamera() {
            stopVbkBarcodeCameraOnly();
            const status = document.getElementById('barcodeCamStatus');
            const video = document.getElementById('vbkBarcodeVideo');
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                if (status) status.textContent = '⚠️ Camera needs HTTPS (Netlify / localhost) — use manual box below';
                return;
            }
            try {
                if (status) status.textContent = 'Opening camera...';
                vbkCamStream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: { ideal: vbkCamFacing }, width: { ideal: 1280 }, height: { ideal: 720 } },
                    audio: false
                });
                video.srcObject = vbkCamStream;
                await video.play();

                if ('BarcodeDetector' in window) {
                    if (status) status.textContent = '🟢 Live VBK Barcode Camera Active — Point at barcode';
                    const detector = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code'] });
                    const scanFrame = async () => {
                        if (!vbkCamStream) return;
                        try {
                            const codes = await detector.detect(video);
                            if (codes && codes.length > 0 && codes[0].rawValue) {
                                const code = codes[0].rawValue.trim();
                                const now = Date.now();
                                if (code !== vbkLastScanCode || now - vbkLastScanTime > 2200) {
                                    vbkLastScanCode = code;
                                    vbkLastScanTime = now;
                                    handleScannedBarcodeValue(code);
                                }
                            }
                        } catch (e) { }
                        vbkBarcodeLoopId = requestAnimationFrame(scanFrame);
                    };
                    vbkBarcodeLoopId = requestAnimationFrame(scanFrame);
                } else {
                    if (status) status.textContent = '🟢 Camera ON (Type barcode below if browser lacks auto-decode)';
                }
            } catch (err) {
                if (status) status.textContent = '⚠️ Allow Camera permission or type barcode below';
            }
        }

        function stopVbkBarcodeCameraOnly() {
            if (vbkBarcodeLoopId) { cancelAnimationFrame(vbkBarcodeLoopId); vbkBarcodeLoopId = null; }
            if (vbkCamStream) {
                vbkCamStream.getTracks().forEach(t => t.stop());
                vbkCamStream = null;
            }
            const video = document.getElementById('vbkBarcodeVideo');
            if (video) video.srcObject = null;
        }

        function flipVbkBarcodeCamera() {
            vbkCamFacing = vbkCamFacing === 'environment' ? 'user' : 'environment';
            startVbkBarcodeCamera();
        }

        function closeVbkBarcodeScanner() {
            stopVbkBarcodeCameraOnly();
            const modal = document.getElementById('vbkBarcodeModal');
            if (modal) modal.classList.add('hidden');
        }

        function handleScannedBarcodeValue(rawCode) {
            const code = (rawCode || '').trim();
            if (!code || !currentUser) return;
            const banner = document.getElementById('barcodeDetectedBanner');
            const found = (currentUser.products || []).find(p =>
                (p.barcode && String(p.barcode).toLowerCase() === code.toLowerCase()) ||
                (p.name && p.name.toLowerCase() === code.toLowerCase())
            );
            if (found) {
                addToCart(found.id, 1);
                if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                if (banner) {
                    banner.classList.remove('hidden');
                    banner.innerHTML = `✅ Scanned <b>${admEscHtml(code)}</b> → Added <b>${admEscHtml(found.name)}</b> (₹${found.sell}) to Cart!`;
                }
                document.getElementById('manualBarcodeInput').value = '';
            } else {
                if (banner) {
                    banner.classList.remove('hidden');
                    banner.innerHTML = `🔍 Barcode <b>${code}</b> not in stock yet. <button type="button" onclick="quickRegisterBarcodeProduct('${code.replace(/'/g, '')}')" class="ml-2 px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-[10px]">+ Quick Add &amp; Bill</button>`;
                }
            }
        }

        async function quickRegisterBarcodeProduct(code) {
            const cleanCode = String(code || '').trim();
            const name = prompt(`New Product Name for Barcode ${cleanCode}:`, '');
            if (!name || !name.trim()) return;
            const sell = Number(prompt(`Sell Price ₹ for ${name.trim()}:`, '50'));
            if (!sell || sell <= 0) return;
            const stock = Number(prompt(`Opening Stock Qty for ${name.trim()}:`, '20')) || 10;
            const prod = {
                id: Date.now(),
                name: name.trim(),
                barcode: cleanCode,
                buy: Math.round(sell * 0.8),
                sell,
                stock,
                unit: detectProductUnitFromSheet(name.trim()).unit,
                image: generateProductAutoImage(name.trim()),
                expiry: ''
            };
            if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.upsertProductBarcodeToSupabase === 'function' && navigator.onLine && window.vbkSupabaseSync.getAuthUid && window.vbkSupabaseSync.getAuthUid()) {
                const cloudRes = await window.vbkSupabaseSync.upsertProductBarcodeToSupabase(prod);
                if (!cloudRes || !cloudRes.ok) {
                    console.error('[VBK Supabase] Quick barcode save failed:', cloudRes && cloudRes.error);
                    return alert('Barcode could not be saved. Please check your connection and try again.');
                }
            }
            currentUser.products.push(prod);
            saveUser();
            if (window.vbkSupabaseSync) {
                if (typeof window.vbkSupabaseSync.rebuildBarcodeCache === 'function') window.vbkSupabaseSync.rebuildBarcodeCache(currentUser.products);
                window.vbkSupabaseSync.flushUserSync();
            }
            try { window.dispatchEvent(new Event('vbk:products-updated')); } catch (_) { }
            addToCart(prod.id, 1);
            if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
            const inp = document.getElementById('manualBarcodeInput');
            if (inp) inp.value = '';
            const status = document.getElementById('barcodeCamStatus');
            if (status) status.textContent = `✅ Saved & Added: ${prod.name} (${cleanCode}) — Scan next product!`;
            const banner = document.getElementById('barcodeDetectedBanner');
            if (banner) {
                banner.classList.remove('hidden');
                banner.innerHTML = `✅ Saved &amp; Added <b>${admEscHtml(prod.name)}</b> (Barcode: ${cleanCode}) — Ready for next scan!`;
            }
            if (typeof window.updateBarcodeTopBarV61 === 'function') window.updateBarcodeTopBarV61(`✅ +1 ${prod.name} (₹${prod.sell})`);
        }

        // --- 4. OVERRIDE REWARDS (DAILY 5 COINS + COINS-TO-CASH TABLE & REDEEM), TRUST SCORE (RING GAUGE), DIMENSIONS (iOS/ANDROID/WINDOWS), AND BETTER FUN WITH AI ---
        function claimDailyCheckinReward() {
            const today = new Date().toISOString().slice(0, 10);
            if (currentUser.lastRewardClaimDate === today) return alert('Today 5 coins already claimed! Naalaiku vaanga.');
            currentUser.lastRewardClaimDate = today;
            currentUser.rewardPoints = (currentUser.rewardPoints || 0) + 5;
            saveUser();
            openLeftHubTool('rewards');
            alert('🎉 +5 VBK Daily Coins credited!');
        }

        function redeemCoinsToWallet(coinsNeeded, cashRs) {
            const cur = currentUser.rewardPoints || 0;
            if (cur < coinsNeeded) return alert(`Need ${coinsNeeded} Coins to redeem ₹${cashRs}. You have ${cur} Coins.`);
            currentUser.rewardPoints = cur - coinsNeeded;
            currentUser.walletBalance = (currentUser.walletBalance || 0) + cashRs;
            saveUser();
            openLeftHubTool('rewards');
            alert(`🎉 Redeemed ${coinsNeeded} Coins → ₹${cashRs} added to VBK Wallet!`);
        }

        function applyScreenDimension(mode, silent) {
            const classes = ['vbk-dim-ios-p', 'vbk-dim-ios-l', 'vbk-dim-ipad', 'vbk-dim-android-p', 'vbk-dim-android-l', 'vbk-dim-android-tab', 'vbk-dim-windows', 'vbk-dim-windows-wide'];
            document.body.classList.remove(...classes);
            if (mode && mode !== 'auto') document.body.classList.add('vbk-dim-' + mode);
            localStorage.setItem('vbk_screen_dim_v31', mode || 'auto');
            if (!silent && activeLeftHubTool === 'screen') openLeftHubTool('screen');
        }

        const _origExportJson = exportUserDataJson;
        exportUserDataJson = async function () {
            if (currentUser) { currentUser.hasExportedBackup = true; saveUser(); }
            return await _origExportJson();
        };

        function calculateTrustScore() {
            if (!currentUser) return { score: 0, tier: 'Starter', breakdown: [] };
            const prods = currentUser.products || [];
            const sales = currentUser.sales || [];
            const b = [
                { label: 'Verified VBK Account', pts: 15, max: 15, ok: true, action: '' },
                { label: 'Complete Shop Profile & Location', pts: (currentUser.name && currentUser.shopName && currentUser.place) ? 15 : 0, max: 15, ok: !!(currentUser.name && currentUser.shopName && currentUser.place), action: 'profile' },
                { label: 'Mobile Number Linked (+91)', pts: (currentUser.phone && String(currentUser.phone).length >= 10) ? 15 : 0, max: 15, ok: !!(currentUser.phone && String(currentUser.phone).length >= 10), action: 'profile' },
                { label: `Active Stock Catalog (${prods.length} items)`, pts: prods.length >= 5 ? 15 : prods.length > 0 ? 8 : 0, max: 15, ok: prods.length >= 5, action: 'stocks' },
                { label: `Billing Consistency (${sales.length} bills)`, pts: Math.min(20, sales.length * 4), max: 20, ok: sales.length >= 5, action: 'billing' },
                { label: 'Gmail Recovery Linked', pts: currentUser.gmail ? 10 : 0, max: 10, ok: !!currentUser.gmail, action: 'profile' },
                { label: 'Data Backup Exported', pts: currentUser.hasExportedBackup ? 10 : 0, max: 10, ok: !!currentUser.hasExportedBackup, action: 'backup' }
            ];
            const score = Math.min(100, b.reduce((s, x) => s + x.pts, 0));
            const tier = score >= 85 ? '💎 Platinum Merchant' : score >= 65 ? '🥇 Gold Merchant' : score >= 45 ? '🥈 Silver Merchant' : '🥉 Bronze Starter';
            return { score, tier, breakdown: b };
        }

        function fixTrustAction(act) {
            if (act === 'profile') { closeLeftHubDrawer(); openProfileDrawer(); openProfileSection('psec_personal'); }
            else if (act === 'stocks') { closeLeftHubDrawer(); setAppMode('advance'); setAdvanceTab('scan'); }
            else if (act === 'billing') { closeLeftHubDrawer(); setAppMode('simple'); setSimpleTab('billing'); }
            else if (act === 'backup') { openLeftHubTool('data'); }
        }

        // Smarter, Funnier VBK Fun AI with quick mood chips
        function sendFunAiQuickTopic(topic) {
            const inp = (typeof vbkFunAiInputEl === 'function') ? vbkFunAiInputEl() : document.getElementById('funAiInput');
            if (inp) inp.value = topic;
            sendFunAiMessage();
        }

        const _origSendFunAi = sendFunAiMessage;
        sendFunAiMessage = async function () {
            const inp = (typeof vbkFunAiInputEl === 'function') ? vbkFunAiInputEl() : document.getElementById('funAiInput');
            const msg = (inp ? inp.value : '').trim();
            if (!msg) return;
            inp.value = '';
            funAiHistory.push({ who: 'user', text: msg });
            renderFunAiChat();

            let reply = '';
            if (navigator.onLine && typeof getCheckAiGeminiKey === 'function') {
                try {
                    const key = getCheckAiGeminiKey();
                    if (key) {
                        const recentCtx = funAiHistory.slice(-4).map(x => (x.who === 'user' ? 'User: ' : 'VBK AI: ') + x.text).join('\n');
                        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`;
                        const ctrl = new AbortController();
                        const t = setTimeout(() => ctrl.abort(), 4500);
                        const res = await fetch(url, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                contents: [{ role: 'user', parts: [{ text: `You are VBK AI, a super funny, energetic, warm Tamil/Tanglish comedy friend (like Vadivelu + Santhanam clean wit). Reply in punchy contemporary Tanglish (2-3 lines max, genuinely funny & conversational).\nConversation:\n${recentCtx}` }] }]
                            }),
                            signal: ctrl.signal
                        });
                        clearTimeout(t);
                        if (res.ok) {
                            const d = await res.json();
                            reply = (d?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
                        }
                    }
                } catch (e) { }
            }
            if (!reply) {
                const lower = msg.toLowerCase();
                if (/puthir|riddle/.test(lower)) reply = '🧠 Puthir time: "Kooda iruppaan, pesuvaan, aana saapida maataan — yaaru?" Answer: Unga phone-la irukkara naan thaan (VBK AI)! 😂 Vera puthir venuma?';
                else if (/movie|cinema|punch|dialogue/.test(lower)) reply = '🎬 Mass Punch: "Naan oru thadava bill potta, nooru thadava profit vandha maari!" 😎🔥 Shop-la mass kaatunga thalaiva!';
                else if (/roast|kalai/.test(lower)) reply = '🔥 Light Roast: Morning 5 maniku alarm vachittu 8 maniku endhirikkura Legend neenga thaane boss? 😂 Aana kadai open panna udane full speed-la mass panniduveenga!';
                else if (/motivat|sad|stress|tired/.test(lower)) reply = '💪 Comedy Motivation: "Kastam ellam WiFi signal maari — konjam move aana full tower kidaichidum!" Oru strong tea saptu gethaa kelambunga boss! ☕✨';
                else if (/shop|kadai|customer|kadan/.test(lower)) reply = '🏪 Shop Comedy: Customer 10 ruba item vaangittu "Anna 500 ku change irukka?" nu kekkumbodhu varra feeling irukke — adha vida periya thriller padame illa! 🤣';
                else {
                    const witty = [
                        `Haha "${msg}" — Boss neenga pesura style paatha Vadivelu-ve ungaluku fan aagiduvaar pola! 😂 Next enna topic?`,
                        `"${msg}" — Sema matter thalaiva! Indha dialogue-ku oru cup filter coffee + 2 medhu vada award tharalam! ☕😄`,
                        `Adada! "${msg}" ketta udane en server-eh sirichittu reboot aaga paakudhu! 🤣 Vera edhaavadhu semmaiya podunga!`,
                        `Boss, "${msg}" ku simple answer: Neenga mass-aa irukinga, shop profit-um mass-aa varum — tension-a dustbin-la pottu chill pannunga! 😎🔥`
                    ];
                    reply = witty[Math.floor(Math.random() * witty.length)];
                }
            }
            funAiHistory.push({ who: 'ai', text: reply });
            renderFunAiChat();
        };

        // Enhance openLeftHubTool for upgraded Rewards (5 Coins + Cash Table), Trust Score Ring, iOS/Android/Windows Dimensions & Fun AI Chips
        const _origOpenLeftHubTool = openLeftHubTool;
        openLeftHubTool = function (tool) {
            _origOpenLeftHubTool(tool);
            const panel = document.getElementById('leftHubToolPanel');
            if (!panel) return;

            if (tool === 'rewards') {
                const coins = currentUser.rewardPoints || 0;
                const wal = currentUser.walletBalance || 0;
                const claimed = currentUser.lastRewardClaimDate === new Date().toISOString().slice(0, 10);
                const tiers = [
                    { coins: 100, cash: 10 },
                    { coins: 500, cash: 50 },
                    { coins: 1000, cash: 100 },
                    { coins: 5000, cash: 500 },
                    { coins: 10000, cash: 1000 }
                ];
                panel.innerHTML = `
          <div class="flex items-center justify-between">
            <span class="font-extrabold text-amber-200 text-sm">🏆 VBK Rewards Center</span>
            <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-black">10 Coins = ₹1</span>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div class="p-3 rounded-xl bg-white/5 border border-amber-300/25"><div class="text-[10px] text-slate-400">Your VBK Coins</div><div class="text-xl font-black text-amber-300">🪙 ${coins}</div></div>
            <div class="p-3 rounded-xl bg-white/5 border border-emerald-400/25"><div class="text-[10px] text-slate-400">VBK Wallet Cash</div><div class="text-xl font-black text-emerald-300">₹${wal}</div></div>
          </div>
          <button type="button" onclick="claimDailyCheckinReward()" class="w-full py-2.5 rounded-xl font-black text-xs ${claimed ? 'bg-slate-700 text-slate-400' : 'bg-gradient-to-r from-[#fbf2d0] to-[#e5be5c] text-slate-950 shadow'}">${claimed ? '✓ Daily 5 Coins Claimed Today' : '🎁 Claim Daily +5 Coins'}</button>
          <div class="space-y-1.5 pt-1">
            <div class="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">Coins → Real Cash Conversion</div>
            ${tiers.map(t => `
              <div class="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/10 text-[11px]">
                <span class="font-bold">🪙 ${t.coins.toLocaleString('en-IN')} Coins = <b class="text-emerald-300">₹${t.cash} Cash</b></span>
                <button type="button" onclick="redeemCoinsToWallet(${t.coins}, ${t.cash})" class="px-2.5 py-1 rounded-lg font-black text-[10px] ${coins >= t.coins ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-slate-400'}">Redeem</button>
              </div>`).join('')}
          </div>`;
            } else if (tool === 'trust') {
                const ts = calculateTrustScore();
                const dash = Math.round((ts.score / 100) * 251);
                panel.innerHTML = `
          <div class="flex items-center gap-3.5 p-3 rounded-2xl bg-white/[0.04] border border-emerald-400/25">
            <div class="relative w-20 h-20 flex items-center justify-center shrink-0">
              <svg class="w-20 h-20 -rotate-90" viewBox="0 0 90 90">
                <circle cx="45" cy="45" r="40" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="7"/>
                <circle cx="45" cy="45" r="40" fill="none" stroke="#34d399" stroke-width="7" stroke-linecap="round" stroke-dasharray="${dash} 251"/>
              </svg>
              <span class="absolute text-lg font-black text-amber-200">${ts.score}</span>
            </div>
            <div>
              <div class="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Live Store Trust Score</div>
              <div class="text-sm font-black text-emerald-300 mt-0.5">${ts.tier}</div>
              <div class="text-[10px] text-slate-400 mt-0.5">Complete items below to reach 100/100</div>
            </div>
          </div>
          <div class="space-y-1.5">${ts.breakdown.map(x => `
            <div class="flex items-center justify-between gap-2 text-[11px] p-2 rounded-xl bg-white/5 border border-white/10">
              <span>${x.ok ? '✅' : '⭕'} ${x.label}</span>
              <div class="flex items-center gap-1.5 shrink-0">
                <span class="font-bold text-amber-200">${x.pts}/${x.max}</span>
                ${!x.ok && x.action ? `<button type="button" onclick="fixTrustAction('${x.action}')" class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[9px]">Improve</button>` : ''}
              </div>
            </div>`).join('')}</div>`;
            } else if (tool === 'screen') {
                const cur = localStorage.getItem('vbk_screen_dim_v31') || 'auto';
                const groups = [
                    { title: 'Default', items: [{ id: 'auto', label: '✨ Auto Fit (Current Device)' }] },
                    {
                        title: '🍎 iOS Devices', items: [
                            { id: 'ios-p', label: '📱 iPhone Portrait (390px)' },
                            { id: 'ios-l', label: '📲 iPhone Landscape (844px)' },
                            { id: 'ipad', label: '📟 iPad Tablet (820px)' }
                        ]
                    },
                    {
                        title: '🤖 Android Devices', items: [
                            { id: 'android-p', label: '📱 Android Phone Portrait (360px)' },
                            { id: 'android-l', label: '📲 Android Landscape (800px)' },
                            { id: 'android-tab', label: '📟 Android Tablet (900px)' }
                        ]
                    },
                    {
                        title: '💻 Windows / Desktop', items: [
                            { id: 'windows', label: '💻 Windows Laptop (1280px)' },
                            { id: 'windows-wide', label: '🖥️ Windows Wide Desktop (1440px)' }
                        ]
                    }
                ];
                panel.innerHTML = `
          <div class="font-extrabold text-cyan-200 text-sm">📱 Screen Dimensions (Simple &amp; Advance)</div>
          <p class="text-[11px] text-slate-400">iOS, Android &amp; Windows — Simple &amp; Advance rendulayum apply aagum:</p>
          <div class="space-y-2.5">${groups.map(g => `
            <div class="space-y-1">
              <div class="text-[10px] font-extrabold text-amber-300 uppercase">${g.title}</div>
              ${g.items.map(m => `<button type="button" onclick="applyScreenDimension('${m.id}')" class="w-full p-2 rounded-xl border text-left font-bold text-[11px] flex justify-between ${cur === m.id ? 'border-cyan-300 bg-cyan-400/15 text-cyan-100' : 'border-white/10 bg-white/5 text-slate-300'}"><span>${m.label}</span><span>${cur === m.id ? '✓ Active' : ''}</span></button>`).join('')}
            </div>`).join('')}</div>`;
            } else if (tool === 'fun_ai') {
                panel.innerHTML = `
          <div class="flex items-center justify-between"><span class="font-extrabold text-fuchsia-200 text-sm">🎭 Fun with VBK AI</span><span class="text-[9px] px-2 py-0.5 rounded-full bg-fuchsia-500/20 text-fuchsia-200 font-bold">Tanglish Comedy</span></div>
          <div class="flex gap-1 overflow-x-auto no-scrollbar pb-1 text-[10px]">
            <button type="button" onclick="sendFunAiQuickTopic('Oru shop comedy sollunga')" class="px-2.5 py-1 rounded-full bg-white/10 shrink-0">🏪 Shop Comedy</button>
            <button type="button" onclick="sendFunAiQuickTopic('Enna light-aa roast pannunga')" class="px-2.5 py-1 rounded-full bg-white/10 shrink-0">🔥 Roast Me</button>
            <button type="button" onclick="sendFunAiQuickTopic('Oru mass movie punch sollunga')" class="px-2.5 py-1 rounded-full bg-white/10 shrink-0">🎬 Mass Punch</button>
            <button type="button" onclick="sendFunAiQuickTopic('Oru Tamil puthir kelunga')" class="px-2.5 py-1 rounded-full bg-white/10 shrink-0">🧠 Puthir</button>
            <button type="button" onclick="sendFunAiQuickTopic('Comedy motivation sollunga')" class="px-2.5 py-1 rounded-full bg-white/10 shrink-0">💪 Motivation</button>
          </div>
          <div id="funAiBox2" class="h-44 overflow-y-auto space-y-2 p-2.5 rounded-xl bg-[#060912] border border-white/10 flex flex-col"></div>
          <div class="flex gap-1.5">
            <input id="funAiInput2" onkeydown="if(event.key==='Enter') sendFunAiMessage()" type="text" placeholder="Enna venumnaalum kelunga..." class="flex-1 px-3 py-2 rounded-xl bg-[#05070d] border border-white/15 text-xs text-white" />
            <button type="button" onclick="sendFunAiMessage()" class="px-3.5 py-2 rounded-xl bg-fuchsia-500 text-white font-black text-xs">Send</button>
          </div>`;
                renderFunAiChat();
            }
        };

        // --- 5. EXPAND TIME PASS ARCADE TO 50 PLAYABLE GAMES (20 EXISTING + 30 NEW PLAYABLE GAMES!) ---
        const EXTRA_30_GAMES = [
            { id: 'coin_flip', num: 21, icon: '🪙', name: 'Coin Flip Streak', desc: 'Call Heads or Tails!', type: 'coin' },
            { id: 'odd_even', num: 22, icon: '🔢', name: 'Odd or Even Blitz', desc: 'Tap Odd/Even in 20s!', type: 'oddeven' },
            { id: 'emoji_hunt', num: 23, icon: '🔎', name: 'Find Odd Emoji', desc: 'Spot the different icon!', type: 'oddemoji' },
            { id: 'quick_type', num: 24, icon: '⌨️', name: 'Fast Shop Typing', desc: 'Type shop words fast!', type: 'typing' },
            { id: 'simon_tap', num: 25, icon: '🟢', name: 'Color Sequence', desc: 'Repeat glowing pattern!', type: 'simon' },
            { id: 'click_speed', num: 26, icon: '👆', name: '10s Speed Tapper', desc: 'How fast can you tap?', type: 'speedtap' },
            { id: 'true_false', num: 27, icon: '✅', name: 'Quick Math T/F', desc: 'True or False equations!', type: 'math_tf' },
            { id: 'price_guess', num: 28, icon: '🏷️', name: 'MRP Price Guesser', desc: 'Guess grocery MRP!', type: 'price' },
            { id: 'lucky_wheel', num: 29, icon: '🎡', name: 'Lucky Spin Wheel', desc: 'Spin for fun prizes!', type: 'wheel' },
            { id: 'star_catch', num: 30, icon: '⭐', name: 'Falling Stars', desc: 'Tap falling golden stars!', type: 'stars' },
            { id: 'pong_solo', num: 31, icon: '🏓', name: 'Paddle Bounce', desc: 'Keep the ball bouncing!', type: 'pong' },
            { id: 'bubble_pop', num: 32, icon: '🫧', name: 'Bubble Blaster', desc: 'Pop glowing bubbles!', type: 'bubbles' },
            { id: 'arrow_rush', num: 33, icon: '🧭', name: 'Direction Rush', desc: 'Tap the matching arrow!', type: 'arrows' },
            { id: 'tamil_quiz', num: 34, icon: '🇮🇳', name: 'Tamil GK Quiz', desc: 'Fun Tamil Nadu trivia!', type: 'gk_tn' },
            { id: 'shop_gk', num: 35, icon: '🛒', name: 'Business Smart Quiz', desc: 'Shopkeeper pro trivia!', type: 'gk_biz' },
            { id: 'emoji_math', num: 36, icon: '🍎', name: 'Fruit Math Puzzle', desc: 'Solve fruit equations!', type: 'emath' },
            { id: 'stop_clock', num: 37, icon: '⏱️', name: 'Stop at 5.00s', desc: 'Hit exact 5.00 seconds!', type: 'stopwatch' },
            { id: 'card_hl', num: 38, icon: '🃏', name: 'Card High-Low', desc: 'Next card higher/lower?', type: 'cardhl' },
            { id: 'meteor_tap', num: 39, icon: '☄️', name: 'Meteor Defense', desc: 'Tap meteors before impact!', type: 'meteors' },
            { id: 'grid_light', num: 40, icon: '💡', name: 'Lights Out 3x3', desc: 'Turn all lights green!', type: 'lights' },
            { id: 'vowel_cnt', num: 41, icon: '🔤', name: 'Letter Counter', desc: 'Count letters fast!', type: 'lcount' },
            { id: 'discount_q', num: 42, icon: '💸', name: 'Discount Master', desc: 'Calc quick % discounts!', type: 'disc' },
            { id: 'cup_shell', num: 43, icon: '🥤', name: 'Find the Coin Cup', desc: 'Pick the lucky cup!', type: 'cups' },
            { id: 'emoji_rain', num: 44, icon: '🌧️', name: 'Catch Snacks Rain', desc: 'Tap falling snacks!', type: 'snacks' },
            { id: 'pattern_nxt', num: 45, icon: '🧩', name: 'Number Pattern', desc: 'Find the next number!', type: 'pattern' },
            { id: 'mine_safe', num: 46, icon: '💎', name: 'Diamond Safe 4x4', desc: 'Find gems, avoid 💣!', type: 'mines' },
            { id: 'cricket_tap', num: 47, icon: '🏏', name: 'Super Over Cricket', desc: 'Score runs in 6 balls!', type: 'cricket' },
            { id: 'penalty_kick', num: 48, icon: '⚽', name: 'Penalty Shootout', desc: 'Beat the goalkeeper!', type: 'penalty' },
            { id: 'maze_tap', num: 49, icon: '🎯', name: 'Fastest Green Box', desc: 'Wait for green & tap!', type: 'reaction' },
            { id: 'fortune_cookie', num: 50, icon: '🥠', name: 'Daily Lucky Fortune', desc: 'Crack your fun fortune!', type: 'fortune' }
        ];

        window.addEventListener('DOMContentLoaded', () => {
            const lobby = document.getElementById('tpLobbyView');
            if (!lobby || document.getElementById('tpExtra30Wrap')) return;
            const wrap = document.createElement('div');
            wrap.id = 'tpExtra30Wrap';
            wrap.innerHTML = `
        <div class="text-[10px] font-black uppercase tracking-wider text-cyan-300 mb-2">Mega Joy Collection (Games 21 – 50)</div>
        <div class="grid grid-cols-2 gap-2.5">
          ${EXTRA_30_GAMES.map(g => `
            <button type="button" onclick="launchGame('${g.id}')" class="tool-tile p-3 rounded-2xl bg-slate-800/90 hover:bg-slate-700/80 border border-white/10 text-left space-y-1">
              <div class="text-xl">${g.icon}</div>
              <div class="font-extrabold text-white">${g.num}. ${admEscHtml(g.name)}</div>
              <div class="text-[10px] text-slate-400">${g.desc}</div>
            </button>`).join('')}
        </div>`;
            lobby.appendChild(wrap);
        });

        const _origLaunchGame = launchGame;
        launchGame = function (id) {
            const extra = EXTRA_30_GAMES.find(g => g.id === id);
            if (!extra) return _origLaunchGame(id);
            stopActiveGame();
            document.getElementById('tpLobbyView').classList.add('hidden');
            const stage = document.getElementById('tpGameStage');
            stage.classList.remove('hidden');
            document.getElementById('tpBackBtn').classList.remove('hidden');
            document.getElementById('tpModalTitle').textContent = `${extra.icon} ${extra.num}. ${extra.name}`;
            runExtraMiniGame(extra, stage);
        };

        function runExtraMiniGame(g, stage) {
            const t = g.type;
            if (t === 'coin') {
                let streak = 0, msg = 'Pick Heads or Tails!';
                const draw = () => stage.innerHTML = `<div class="text-xs font-extrabold">Streak: <b class="text-emerald-400">${streak}</b></div><div class="w-full p-6 rounded-2xl bg-slate-800 text-center text-sm font-bold text-amber-200">${msg}</div><div class="grid grid-cols-2 gap-3 w-full"><button onclick="window._gCoin('Heads')" class="py-4 rounded-2xl bg-amber-400 text-slate-950 font-black">🪙 Heads</button><button onclick="window._gCoin('Tails')" class="py-4 rounded-2xl bg-indigo-500 text-white font-black">🪙 Tails</button></div>`;
                window._gCoin = (pick) => { const flip = Math.random() < 0.5 ? 'Heads' : 'Tails'; if (pick === flip) { streak++; msg = `🎉 ${flip}! You Win!`; } else { streak = 0; msg = `😅 It was ${flip}! Try again.`; } draw(); };
                draw();
            } else if (t === 'oddeven') {
                let score = 0, tl = 20, num = 1 + Math.floor(Math.random() * 99);
                const draw = () => stage.innerHTML = `<div class="w-full flex justify-between text-xs font-extrabold"><span>Score: <b class="text-emerald-400">${score}</b></span><span>Time: <b id="oeT" class="text-amber-300">${tl}s</b></span></div><div class="w-full p-8 rounded-2xl bg-slate-800 text-center text-5xl font-black text-white">${num}</div><div class="grid grid-cols-2 gap-3 w-full"><button onclick="window._gOe(1)" class="py-3.5 rounded-2xl bg-emerald-500 text-slate-950 font-black">ODD</button><button onclick="window._gOe(0)" class="py-3.5 rounded-2xl bg-cyan-400 text-slate-950 font-black">EVEN</button></div>`;
                window._gOe = (rem) => { if (tl <= 0) return; if (num % 2 === rem) score += 10; else score = Math.max(0, score - 5); num = 1 + Math.floor(Math.random() * 99); draw(); };
                draw();
                tpTimerId = setInterval(() => { tl--; const e = document.getElementById('oeT'); if (e) e.textContent = tl + 's'; if (tl <= 0) { clearInterval(tpTimerId); stage.innerHTML = `<div class="py-10 text-center space-y-3"><div class="text-3xl">🏆</div><div class="font-black">Score: ${score}</div><button onclick="launchGame('${g.id}')" class="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs">Again</button></div>`; } }, 1000);
            } else if (t === 'oddemoji') {
                const pairs = [['🍎', '🍅'], ['😀', '😃'], ['🐶', '🐺'], ['🌙', '🍌'], ['⭐', '🌟'], ['🍋', '🍐'], ['🍩', '🍪']];
                let score = 0;
                const next = () => {
                    const [a, b] = pairs[Math.floor(Math.random() * pairs.length)];
                    const oddIdx = Math.floor(Math.random() * 16);
                    stage.innerHTML = `<div class="text-xs font-extrabold">Found: <b class="text-emerald-400">${score}</b></div><div class="grid grid-cols-4 gap-2 w-64">${Array.from({ length: 16 }, (_, i) => `<button onclick="window._gOdd(${i === oddIdx})" class="h-14 rounded-xl bg-slate-800 text-2xl">${i === oddIdx ? b : a}</button>`).join('')}</div>`;
                };
                window._gOdd = (ok) => { if (ok) { score++; next(); } };
                next();
            } else if (t === 'typing') {
                const words = ['tomato', 'vengayam', 'sugar', 'milk', 'profit', 'billing', 'apple', 'biscuit', 'coffee', 'masala'];
                let score = 0, w = words[0];
                const next = () => { w = words[Math.floor(Math.random() * words.length)]; stage.innerHTML = `<div class="text-xs font-extrabold">Typed: <b class="text-emerald-400">${score}</b></div><div class="w-full p-6 rounded-2xl bg-slate-800 text-center text-3xl font-black text-amber-300 tracking-wider">${w}</div><input id="qtInp" oninput="if(this.value.trim().toLowerCase()==='${w}'){window._gQt()}" placeholder="Type the word..." class="w-full px-4 py-3 rounded-xl bg-slate-950 border border-white/15 text-center font-bold text-white" />`; setTimeout(() => document.getElementById('qtInp')?.focus(), 50); };
                window._gQt = () => { score++; next(); };
                next();
            } else if (t === 'simon') {
                const cols = ['bg-rose-500', 'bg-emerald-500', 'bg-sky-500', 'bg-amber-400'];
                let seq = [Math.floor(Math.random() * 4)], idx = 0, msg = 'Watch & tap the highlighted color!';
                const draw = (lit = -1) => stage.innerHTML = `<div class="text-xs font-extrabold">Level: <b class="text-emerald-400">${seq.length}</b> • ${msg}</div><div class="grid grid-cols-2 gap-3 w-60">${cols.map((c, i) => `<button onclick="window._gSim(${i})" class="h-24 rounded-2xl ${c} ${lit === i ? 'ring-4 ring-white scale-105 opacity-100' : 'opacity-75'} transition"></button>`).join('')}</div><button onclick="window._gSimPlay()" class="px-4 py-2 rounded-xl bg-white/10 text-xs font-bold">Replay Pattern</button>`;
                window._gSimPlay = () => { idx = 0; seq.forEach((v, k) => setTimeout(() => { draw(v); setTimeout(() => draw(-1), 320); }, k * 550)); };
                window._gSim = (c) => { if (c === seq[idx]) { idx++; if (idx === seq.length) { seq.push(Math.floor(Math.random() * 4)); msg = 'Great! Next level!'; setTimeout(window._gSimPlay, 450); } } else { msg = 'Oops! Resetting...'; seq = [Math.floor(Math.random() * 4)]; setTimeout(window._gSimPlay, 600); } draw(); };
                draw(); setTimeout(window._gSimPlay, 300);
            } else if (t === 'speedtap') {
                let taps = 0, tl = 10, started = false;
                const draw = () => stage.innerHTML = `<div class="w-full flex justify-between text-xs font-extrabold"><span>Taps: <b class="text-emerald-400">${taps}</b></span><span>Time: <b id="stT" class="text-amber-300">${tl}s</b></span></div><button onclick="window._gTap()" class="w-48 h-48 rounded-full bg-gradient-to-br from-amber-400 to-rose-500 text-slate-950 font-black text-2xl shadow-2xl active:scale-90 transition">TAP!<br/>${taps}</button>`;
                window._gTap = () => {
                    if (!started) { started = true; tpTimerId = setInterval(() => { tl--; const e = document.getElementById('stT'); if (e) e.textContent = tl + 's'; if (tl <= 0) { clearInterval(tpTimerId); stage.innerHTML = `<div class="py-10 text-center space-y-3"><div class="text-3xl">⚡</div><div class="text-lg font-black">${taps} Taps in 10s!</div><button onclick="launchGame('${g.id}')" class="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs">Again</button></div>`; } }, 1000); }
                    if (tl > 0) { taps++; draw(); }
                };
                draw();
            } else if (t === 'math_tf' || t === 'disc' || t === 'emath' || t === 'pattern' || t === 'lcount') {
                let score = 0, curQ = '', curAns = '', opts = [];
                const next = () => {
                    if (t === 'math_tf') { const a = 2 + Math.floor(Math.random() * 15), b = 2 + Math.floor(Math.random() * 15), real = a + b, ok = Math.random() < 0.5, shown = ok ? real : real + 2; curQ = `${a} + ${b} = ${shown}?`; curAns = ok ? 'TRUE' : 'FALSE'; opts = ['TRUE', 'FALSE']; }
                    else if (t === 'disc') { const p = [100, 200, 400, 500][Math.floor(Math.random() * 4)], d = [10, 20, 25][Math.floor(Math.random() * 3)], ans = p - (p * d / 100); curQ = `₹${p} with ${d}% OFF = ?`; curAns = '₹' + ans; opts = ['₹' + ans, '₹' + (ans + 10), '₹' + (ans - 10)].sort(() => Math.random() - 0.5); }
                    else if (t === 'emath') { const a = 5 + Math.floor(Math.random() * 10), b = 2 + Math.floor(Math.random() * 8); curQ = `🍎=${a}, 🍌=${b} → 🍎 + 🍌 × 2 = ?`; curAns = String(a + b * 2); opts = [String(a + b * 2), String((a + b) * 2), String(a + b)].sort(() => Math.random() - 0.5); }
                    else if (t === 'pattern') { const s = 2 + Math.floor(Math.random() * 6), st = 2 + Math.floor(Math.random() * 5); curQ = `${s}, ${s + st}, ${s + st * 2}, ${s + st * 3}, ?`; curAns = String(s + st * 4); opts = [String(s + st * 4), String(s + st * 4 + 2), String(s + st * 3 + 1)].sort(() => Math.random() - 0.5); }
                    else { const ws = ['SUPERMARKET', 'BILLING', 'COIMBATORE', 'TAMILNADU', 'WHOLESALE']; const w = ws[Math.floor(Math.random() * ws.length)]; curQ = `How many letters in "${w}"?`; curAns = String(w.length); opts = [String(w.length), String(w.length - 1), String(w.length + 1)].sort(() => Math.random() - 0.5); }
                    stage.innerHTML = `<div class="text-xs font-extrabold">Score: <b class="text-emerald-400">${score}</b></div><div class="w-full p-6 rounded-2xl bg-slate-800 text-center text-xl font-black text-amber-200">${curQ}</div><div class="grid grid-cols-${opts.length} gap-2.5 w-full">${opts.map(o => `<button onclick="window._gQAns('${o}')" class="py-3.5 rounded-2xl bg-slate-800 hover:bg-emerald-500/30 border border-white/15 font-black text-sm">${o}</button>`).join('')}</div>`;
                };
                window._gQAns = (o) => { if (o === curAns) score += 10; else score = Math.max(0, score - 5); next(); };
                next();
            } else if (t === 'price' || t === 'gk_tn' || t === 'gk_biz') {
                const bank = t === 'price' ? [
                    ['1 Litre Milk typical price?', '₹45–₹60', ['₹10', '₹45–₹60', '₹250']],
                    ['1 Kg Onion normal price?', '₹30–₹60', ['₹5', '₹30–₹60', '₹400']],
                    ['1 Biscuit small pack MRP?', '₹10', ['₹10', '₹95', '₹300']]
                ] : t === 'gk_tn' ? [
                    ['Manchester of South India?', 'Coimbatore', ['Chennai', 'Coimbatore', 'Madurai']],
                    ['Famous Temple City of TN?', 'Madurai', ['Madurai', 'Salem', 'Erode']],
                    ['State Bird of Tamil Nadu?', 'Emerald Dove', ['Peacock', 'Emerald Dove', 'Parrot']]
                ] : [
                    ['Selling ₹120, Buying ₹100 → Profit?', '₹20', ['₹10', '₹20', '₹220']],
                    ['500g is what part of 1 Kg?', 'Half (0.5)', ['Quarter', 'Half (0.5)', 'Double']],
                    ['Fastest digital payment in India?', 'UPI', ['Cheque', 'UPI', 'Post']]
                ];
                let i = 0, score = 0;
                const draw = () => {
                    const [q, ans, opts] = bank[i % bank.length];
                    stage.innerHTML = `<div class="text-xs font-extrabold">Score: <b class="text-emerald-400">${score}</b></div><div class="w-full p-5 rounded-2xl bg-slate-800 text-center font-black text-sm text-amber-200">${q}</div><div class="space-y-2 w-full">${opts.map(o => `<button onclick="window._gGk('${o === ans}')" class="w-full py-3 rounded-xl bg-slate-800 hover:bg-emerald-500/25 border border-white/10 font-bold text-xs">${o}</button>`).join('')}</div>`;
                };
                window._gGk = (ok) => { if (ok === 'true') score += 10; i++; draw(); };
                draw();
            } else if (t === 'wheel') {
                const prizes = ['🎉 +50 Fun Pts', '💎 Lucky Star', '🔥 Super Boss', '☕ Free Smile', '🏆 Jackpot!', '🎁 Mystery Gift'];
                let msg = 'Tap Spin Wheel!';
                const draw = () => stage.innerHTML = `<div class="w-40 h-40 rounded-full border-4 border-amber-300 bg-gradient-to-tr from-indigo-900 via-fuchsia-900 to-amber-700 flex items-center justify-center text-center p-3 font-black text-sm shadow-2xl">${msg}</div><button onclick="window._gWhl()" class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#fbf2d0] to-[#e5be5c] text-slate-950 font-black">🎡 SPIN WHEEL</button>`;
                window._gWhl = () => { msg = prizes[Math.floor(Math.random() * prizes.length)]; draw(); };
                draw();
            } else if (t === 'stars' || t === 'bubbles' || t === 'meteors' || t === 'snacks') {
                const icon = t === 'stars' ? '⭐' : t === 'bubbles' ? '🫧' : t === 'meteors' ? '☄️' : '🍟';
                stage.innerHTML = `<div class="w-full flex justify-between text-xs font-extrabold"><span>Score: <b id="canS" class="text-emerald-400">0</b></span><button onclick="launchGame('${g.id}')" class="px-2.5 py-1 rounded-lg bg-white/10">Restart</button></div><canvas id="genCvs" width="340" height="320" class="w-full max-w-[340px] rounded-2xl bg-slate-950 border border-white/15 touch-none"></canvas>`;
                const cvs = document.getElementById('genCvs'), ctx = cvs.getContext('2d');
                let score = 0, objs = [], f = 0;
                const tap = (e) => { const r = cvs.getBoundingClientRect(), pt = e.touches ? e.touches[0] : e, x = (pt.clientX - r.left) * (340 / r.width), y = (pt.clientY - r.top) * (320 / r.height); objs = objs.filter(o => { if (Math.hypot(o.x - x, o.y - y) < 28) { score++; const el = document.getElementById('canS'); if (el) el.textContent = score; return false; } return true; }); };
                cvs.onclick = tap; cvs.ontouchstart = (e) => { e.preventDefault(); tap(e); };
                const loop = () => { ctx.fillStyle = '#070b15'; ctx.fillRect(0, 0, 340, 320); f++; if (f % 25 === 0) objs.push({ x: 25 + Math.random() * 290, y: 0, vy: 2 + Math.random() * 2 }); ctx.font = '28px sans-serif'; ctx.textAlign = 'center'; objs = objs.filter(o => { o.y += o.vy; ctx.fillText(icon, o.x, o.y); return o.y < 340; }); tpLoopId = requestAnimationFrame(loop); };
                loop();
            } else if (t === 'pong') {
                stage.innerHTML = `<div class="w-full flex justify-between text-xs font-extrabold"><span>Bounces: <b id="pgS" class="text-emerald-400">0</b></span><button onclick="launchGame('${g.id}')" class="px-2.5 py-1 rounded-lg bg-white/10">Restart</button></div><canvas id="pgCvs" width="340" height="300" class="w-full max-w-[340px] rounded-2xl bg-slate-950 border border-emerald-400/30 touch-none"></canvas>`;
                const cvs = document.getElementById('pgCvs'), ctx = cvs.getContext('2d');
                let px = 130, bx = 170, by = 80, vx = 3.2, vy = 3.2, sc = 0, alive = true;
                const mv = (e) => { const r = cvs.getBoundingClientRect(), pt = e.touches ? e.touches[0] : e; px = Math.max(0, Math.min(260, (pt.clientX - r.left) * (340 / r.width) - 40)); };
                cvs.onmousemove = mv; cvs.ontouchmove = (e) => { e.preventDefault(); mv(e); };
                const loop = () => { ctx.fillStyle = '#070b15'; ctx.fillRect(0, 0, 340, 300); if (alive) { bx += vx; by += vy; if (bx < 10 || bx > 330) vx *= -1; if (by < 10) vy *= -1; if (by > 268 && bx >= px && bx <= px + 80) { vy *= -1; sc++; const el = document.getElementById('pgS'); if (el) el.textContent = sc; } if (by > 305) alive = false; ctx.fillStyle = '#34d399'; ctx.fillRect(px, 275, 80, 10); ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2); ctx.fill(); } else { ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Game Over! Score: ' + sc, 170, 150); } tpLoopId = requestAnimationFrame(loop); };
                loop();
            } else if (t === 'arrows') {
                const dirs = ['⬆️', '⬇️', '⬅️', '➡️'];
                let score = 0, cur = 0;
                const next = () => { cur = Math.floor(Math.random() * 4); stage.innerHTML = `<div class="text-xs font-extrabold">Score: <b class="text-emerald-400">${score}</b></div><div class="p-8 rounded-2xl bg-slate-800 text-6xl">${dirs[cur]}</div><div class="grid grid-cols-4 gap-2 w-full">${dirs.map((d, i) => `<button onclick="window._gArr(${i})" class="py-4 rounded-2xl bg-slate-800 text-2xl border border-white/10">${d}</button>`).join('')}</div>`; };
                window._gArr = (i) => { if (i === cur) score++; else score = Math.max(0, score - 1); next(); };
                next();
            } else if (t === 'stopwatch') {
                let running = false, startTs = 0, val = '0.00', msg = 'Try to stop at exactly 5.00s!';
                const draw = () => stage.innerHTML = `<div class="w-full p-6 rounded-2xl bg-slate-800 text-center space-y-2"><div id="swV" class="text-5xl font-black font-mono text-amber-300">${val}s</div><div class="text-xs text-emerald-300 font-bold">${msg}</div></div><button onclick="window._gSw()" class="w-full py-4 rounded-2xl bg-emerald-500 text-slate-950 font-black">${running ? '⏹️ STOP' : '▶️ START'}</button>`;
                window._gSw = () => {
                    if (!running) { running = true; startTs = performance.now(); msg = 'Stop at 5.00s!'; draw(); tpTimerId = setInterval(() => { val = ((performance.now() - startTs) / 1000).toFixed(2); const e = document.getElementById('swV'); if (e) e.textContent = val + 's'; }, 30); }
                    else { running = false; clearInterval(tpTimerId); const diff = Math.abs(5 - Number(val)).toFixed(2); msg = diff <= 0.15 ? `🏆 PERFECT! Off by ${diff}s!` : `Off by ${diff}s! Try again!`; draw(); }
                };
                draw();
            } else if (t === 'cardhl') {
                let cur = 1 + Math.floor(Math.random() * 13), streak = 0, msg = 'Next card Higher or Lower?';
                const draw = () => stage.innerHTML = `<div class="text-xs font-extrabold">Streak: <b class="text-emerald-400">${streak}</b></div><div class="w-32 h-44 rounded-2xl bg-white text-slate-950 flex items-center justify-center text-5xl font-black shadow-xl">${cur}</div><div class="text-xs text-amber-200 font-bold">${msg}</div><div class="grid grid-cols-2 gap-3 w-full"><button onclick="window._gChl(1)" class="py-3.5 rounded-2xl bg-emerald-500 text-slate-950 font-black">⬆️ Higher</button><button onclick="window._gChl(-1)" class="py-3.5 rounded-2xl bg-rose-500 text-white font-black">⬇️ Lower</button></div>`;
                window._gChl = (d) => { const n = 1 + Math.floor(Math.random() * 13); if ((d === 1 && n >= cur) || (d === -1 && n <= cur)) { streak++; msg = `✓ Card ${n}!`; } else { streak = 0; msg = `✕ Card ${n}! Reset.`; } cur = n; draw(); };
                draw();
            } else if (t === 'lights') {
                let grid = Array.from({ length: 9 }, () => Math.random() < 0.5);
                const draw = () => {
                    const won = grid.every(Boolean);
                    stage.innerHTML = `<div class="text-xs font-extrabold text-emerald-300">${won ? '🎉 ALL LIGHTS ON!' : 'Turn all 9 tiles GREEN!'}</div><div class="grid grid-cols-3 gap-2.5 w-60">${grid.map((on, i) => `<button onclick="window._gLit(${i})" class="h-18 py-6 rounded-2xl font-black text-xl ${on ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-500'}">${on ? '💡' : '⬛'}</button>`).join('')}</div>`;
                };
                window._gLit = (i) => { [i, i - 3, i + 3, i % 3 !== 0 ? i - 1 : -1, i % 3 !== 2 ? i + 1 : -1].forEach(k => { if (k >= 0 && k < 9) grid[k] = !grid[k]; }); draw(); };
                draw();
            } else if (t === 'cups') {
                let wins = 0, msg = 'Pick the cup hiding the 🪙!';
                const draw = () => stage.innerHTML = `<div class="text-xs font-extrabold">Wins: <b class="text-emerald-400">${wins}</b></div><div class="text-xs text-amber-200 font-bold">${msg}</div><div class="grid grid-cols-3 gap-3 w-full">${[0, 1, 2].map(i => `<button onclick="window._gCup(${i})" class="py-8 rounded-2xl bg-slate-800 hover:bg-amber-500/20 border border-white/10 text-4xl">🥤</button>`).join('')}</div>`;
                window._gCup = (i) => { const c = Math.floor(Math.random() * 3); if (i === c) { wins++; msg = '🎉 Found the 🪙 Coin!'; } else msg = `😅 Coin was under Cup #${c + 1}!`; draw(); };
                draw();
            } else if (t === 'mines') {
                let bombs = new Set([Math.floor(Math.random() * 16), Math.floor(Math.random() * 16)]), rev = new Set(), dead = false;
                const draw = () => stage.innerHTML = `<div class="w-full flex justify-between text-xs font-extrabold"><span>Gems: <b class="text-emerald-400">${rev.size}</b></span><button onclick="launchGame('${g.id}')" class="px-2.5 py-1 rounded-lg bg-white/10">Reset</button></div><div class="grid grid-cols-4 gap-2 w-64">${Array.from({ length: 16 }, (_, i) => `<button onclick="window._gMn(${i})" class="h-14 rounded-xl text-xl font-black ${rev.has(i) ? 'bg-emerald-500/30 border border-emerald-400' : dead && bombs.has(i) ? 'bg-rose-600' : 'bg-slate-800 border border-white/10'}">${rev.has(i) ? '💎' : dead && bombs.has(i) ? '💣' : '?'}</button>`).join('')}</div>`;
                window._gMn = (i) => { if (dead || rev.has(i)) return; if (bombs.has(i)) dead = true; else rev.add(i); draw(); };
                draw();
            } else if (t === 'cricket') {
                let balls = 6, runs = 0, msg = 'Hit the ball for 6 balls!';
                const draw = () => stage.innerHTML = `<div class="w-full flex justify-between text-xs font-extrabold"><span>Runs: <b class="text-emerald-400">${runs}</b></span><span>Balls Left: <b class="text-amber-300">${balls}</b></span></div><div class="w-full p-6 rounded-2xl bg-slate-800 text-center font-black text-lg text-amber-200">${msg}</div>${balls > 0 ? `<button onclick="window._gBat()" class="w-full py-4 rounded-2xl bg-emerald-500 text-slate-950 font-black">🏏 SWING BAT!</button>` : `<button onclick="launchGame('${g.id}')" class="w-full py-3.5 rounded-2xl bg-amber-400 text-slate-950 font-black">Play New Over</button>`}`;
                window._gBat = () => { const r = [0, 1, 2, 4, 6, 4, 6, 1][Math.floor(Math.random() * 8)]; balls--; runs += r; msg = r === 6 ? '🔥 MASSIVE SIX! +6' : r === 4 ? '⚡ CRACKING FOUR! +4' : r === 0 ? '😅 Dot Ball!' : `✓ ${r} Run(s)!`; draw(); };
                draw();
            } else if (t === 'penalty') {
                let goals = 0, msg = 'Pick Left, Center, or Right!';
                const draw = () => stage.innerHTML = `<div class="text-xs font-extrabold">Goals: <b class="text-emerald-400">${goals}</b></div><div class="w-full p-6 rounded-2xl bg-slate-800 text-center font-black text-base text-amber-200">🥅 ${msg}</div><div class="grid grid-cols-3 gap-2 w-full"><button onclick="window._gPen(0)" class="py-4 rounded-2xl bg-emerald-500 text-slate-950 font-black">⬅️ Left</button><button onclick="window._gPen(1)" class="py-4 rounded-2xl bg-emerald-500 text-slate-950 font-black">⬆️ Mid</button><button onclick="window._gPen(2)" class="py-4 rounded-2xl bg-emerald-500 text-slate-950 font-black">➡️ Right</button></div>`;
                window._gPen = (p) => { const gk = Math.floor(Math.random() * 3); if (p !== gk) { goals++; msg = '⚽ GOOOAL!!'; } else msg = '🧤 Keeper Saved!'; draw(); };
                draw();
            } else if (t === 'reaction') {
                let state = 'wait', start = 0, msg = 'Tap Start, then wait for GREEN!';
                const draw = () => stage.innerHTML = `<button onclick="window._gRea()" class="w-full h-56 rounded-3xl font-black text-xl ${state === 'go' ? 'bg-emerald-500 text-slate-950' : state === 'ready' ? 'bg-rose-600 text-white' : 'bg-slate-800 text-amber-200'}">${msg}</button>`;
                window._gRea = () => {
                    if (state === 'wait') { state = 'ready'; msg = 'Wait for GREEN...'; draw(); tpTimerId = setTimeout(() => { state = 'go'; start = performance.now(); msg = 'TAP NOW!! ⚡'; draw(); }, 1200 + Math.random() * 2200); }
                    else if (state === 'ready') { clearTimeout(tpTimerId); state = 'wait'; msg = 'Too early! Tap to retry'; draw(); }
                    else { const ms = Math.round(performance.now() - start); state = 'wait'; msg = `⚡ ${ms} ms! Tap to retry`; draw(); }
                };
                draw();
            } else {
                const fortunes = [
                    '✨ Indha vaaram unga shop sales super-aa peak aagum!',
                    '💰 Pudhu regular customer oruthar ungaluku big order tharuvaanga!',
                    '😊 Sirichitte irunga — nalla news seekaram varum!',
                    '🚀 Unga hard work-ku double labam kidaikka pogudhu!',
                    '🌟 Nalla nanbargal & nalla vyabaram ungaluku thunai!'
                ];
                let f = 'Tap the cookie to crack your daily fortune!';
                const draw = () => stage.innerHTML = `<div class="w-full p-6 rounded-2xl bg-slate-800 text-center space-y-3"><div class="text-5xl">🥠</div><div class="text-sm font-bold text-amber-200">${f}</div></div><button onclick="window._gFort()" class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#fbf2d0] to-[#e5be5c] text-slate-950 font-black">Crack Lucky Cookie</button>`;
                window._gFort = () => { f = fortunes[Math.floor(Math.random() * fortunes.length)]; draw(); };
                draw();
            }
        }
    