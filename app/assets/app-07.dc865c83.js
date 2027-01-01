
        // =========================================================================
        // VBK v37 ENGINE: ALL 14 REQUESTED FIXES & UPGRADES
        // =========================================================================

        // --- 1. REAL LIVE LANGUAGE SWITCHER (ENGLISH / TAMIL / TANGLISH) ---
        const VBK_I18N = {
            'en-IN': {
                simple: 'Simple', advance: 'Advance', billing: 'Billing', stocks: 'Stocks', profit: 'Profit',
                analysis: 'Analysis', stockUpdate: 'Stock Update', history: 'History', b2b: 'B2B',
                billCart: 'Bill Cart', total: 'Total', searchPlaceholder: 'Search item or scan barcode...'
            },
            'ta-IN': {
                simple: 'எளியது', advance: 'அட்வான்ஸ்', billing: 'பில்லிங்', stocks: 'ஸ்டாக்ஸ்', profit: 'லாபம்',
                analysis: 'அனாலிசிஸ்', stockUpdate: 'ஸ்டாக் அப்டேட்', history: 'ஹிஸ்டரி', b2b: 'பி2பி மார்க்கெட்',
                billCart: 'பில் கார்ட்', total: 'மொத்தம்', searchPlaceholder: 'பொருள் தேடுங்க அல்லது பார்கோடு ஸ்கேன்...'
            }
        };

        function applyAppLanguageUi(lang) {
            const dict = VBK_I18N[lang] || VBK_I18N['en-IN'];
            const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
            const setSpan = (id, t) => { const el = document.querySelector('#' + id + ' span:last-child'); if (el) el.textContent = t; };
            setTxt('btnSimpleMode', dict.simple);
            setTxt('btnAdvanceMode', dict.advance);
            setSpan('simTab_billing', dict.billing);
            setSpan('simTab_stocks_ai', dict.stocks);
            setSpan('simTab_profit', dict.profit);
            setSpan('advModeTab_analysis', dict.analysis);
            setSpan('advModeTab_scan', dict.stockUpdate);
            setSpan('advModeTab_stocks', dict.stocks);
            setSpan('advModeTab_history', dict.history);
            setSpan('advModeTab_b2b', dict.b2b);
            const sInp = document.getElementById('simpleSearch');
            if (sInp) sInp.placeholder = dict.searchPlaceholder;
            if (typeof setCheckAiLang === 'function') checkAiLang = (lang === 'en-IN' ? 'en-IN' : 'ta-IN');
        }

        const _origSaveLangV37 = saveLangChange;
        saveLangChange = function () {
            _origSaveLangV37();
            const lang = document.getElementById('profLangSelect')?.value || 'ta-IN';
            applyAppLanguageUi(lang);
            alert(lang === 'ta-IN' ? '✅ மொழி தமிழ்-க்கு மாற்றப்பட்டது!' : '✅ Language switched to English!');
        };
        window.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => { if (currentUser && currentUser.lang) applyAppLanguageUi(currentUser.lang); }, 2700);
        });

        // --- 2. VOICE BILLING AI — 3 OPTIONS (TAMIL | TANGLISH | ENGLISH) ---
        setBillingMicLang = function (lang) {
            billingMicLang = lang;
            if (currentUser) { currentUser.billingMicLang = lang; saveUser(); }
            const bTa = document.getElementById('billMicLang_ta');
            const bTg = document.getElementById('billMicLang_tg');
            const bEn = document.getElementById('billMicLang_en');
            const onCls = 'px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 transition';
            const offCls = 'px-2 py-0.5 rounded-full text-slate-200 transition';
            if (bTa) bTa.className = lang === 'ta-IN' ? onCls : offCls;
            if (bTg) bTg.className = lang === 'tanglish' ? 'px-2 py-0.5 rounded-full bg-amber-300 text-slate-950 transition' : offCls;
            if (bEn) bEn.className = lang === 'en-IN' ? 'px-2 py-0.5 rounded-full bg-cyan-300 text-slate-950 transition' : offCls;

            if (billingAiActive) {
                if (billingAiRec) { try { billingAiRec.stop(); } catch (e) { } }
                const msg = lang === 'ta-IN' ? '🔴 தமிழ் Mic ON — வெங்காயம் 1, தக்காளி 500g, பில்'
                    : lang === 'tanglish' ? '🔴 Tanglish Mic ON — "Vengayam 1", "Thakkali 500g", "Bill"'
                        : '🔴 English Mic ON — "Onion 1 kg", "Tomato 500g", "Bill"';
                setBillingAiStatus(msg);
            }
        };

        // --- 3. HUMAN-LIKE NATURAL CHECK AI VOICE (FIXES "KADAI / கடை" PRONUNCIATION!) ---
        const _origCleanClearSpeech = cleanTextForClearSpeech;
        cleanTextForClearSpeech = function (txt, lang) {
            let s = _origCleanClearSpeech(txt, lang);
            if (lang === 'ta-IN') {
                // Ensure smooth natural Tamil pronunciation for "கடை / கடையில / kadai"
                s = s
                    .replace(/கடையில/g, 'கடையில்')
                    .replace(/கடைல/g, 'கடையில்')
                    .replace(/\bkadai\b/gi, 'கடை')
                    .replace(/ஸ்டாக்ஸ்/g, 'ஸ்டாக்')
                    .replace(/அனாலிசிஸ்/g, 'விவரம்');
            } else {
                s = s.replace(/\bkadai\b/gi, 'shop');
            }
            return s;
        };

        // --- 4. OFFLINE BILLING QUEUE & AUTO / MANUAL CLOUD SYNC ---
        function refreshOfflineSyncBanner() {
            const q = (currentUser && currentUser.offlineBillsQueue) || [];
            const delCnt = (currentUser && Array.isArray(currentUser.pendingDeletedProductIds)) ? currentUser.pendingDeletedProductIds.length : 0;
            const hasPending = Boolean(currentUser && (currentUser.pendingCloudSync || delCnt > 0 || q.length > 0));
            const bar = document.getElementById('offlineSyncBanner');
            const txt = document.getElementById('offlineQueueText');
            const btn = document.getElementById('offlineSyncActionBtn');
            if (!bar || !txt) return;
            if (!navigator.onLine) {
                bar.classList.remove('hidden');
                txt.textContent = q.length > 0
                    ? `📴 Offline Mode: ${q.length} Bill(s) saved locally (auto-syncs when Net ON)`
                    : `📴 Offline Mode Active — Cached Stocks, Barcode, Receipts & Loose Items Ready`;
                if (btn) btn.classList.toggle('hidden', q.length === 0 && !hasPending);
            } else if (hasPending) {
                bar.classList.remove('hidden');
                txt.textContent = q.length > 0
                    ? `☁️ ${q.length} Offline Bill(s) & Stock Updates Ready to Sync`
                    : `☁️ Offline Stock Updates Ready to Sync`;
                if (btn) btn.classList.remove('hidden');
            } else {
                bar.classList.add('hidden');
            }
        }

        const _origCheckoutV37 = checkoutBill;
        checkoutBill = function (mode) {
            if (!navigator.onLine) {
                if (!currentUser || !currentUser.cart.length) return alert('Cart is empty');
                const extra = currentUser.extraCharge || 0;
                let itemsSub = 0, costSub = 0;
                const recItems = JSON.parse(JSON.stringify(currentUser.cart));
                currentUser.cart.forEach((it, i) => {
                    const sub = it.customSubtotal ? it.customSubtotal : Math.round(it.qty * it.price);
                    itemsSub += sub;
                    costSub += Math.round(it.qty * (it.buy || 0));
                    const p = currentUser.products.find(x => String(x.id) === String(it.productId));
                    if (p) p.stock = Math.max(0, Number((p.stock - it.qty).toFixed(3)));
                    if (i === recItems.length - 1 && extra > 0) recItems[i].customSubtotal = sub + extra;
                });
                const finalTotal = itemsSub + extra;
                currentUser.offlineBillsQueue = currentUser.offlineBillsQueue || [];
                let _offId = '';
                do {
                    _offId = 'OFF-' + Date.now().toString(36).toUpperCase() + '-' +
                        Math.floor(Math.random() * 10000).toString().padStart(4, '0');
                } while (currentUser.offlineBillsQueue.some(b => b && String(b.id) === _offId) ||
                    (currentUser.sales || []).some(b => b && String(b.id) === _offId));
                const offSale = {
                    id: _offId,
                    total: finalTotal, profit: finalTotal - costSub, extra, ts: Date.now(), mode: mode + ' (Offline)',
                    time: new Date().toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
                    items: recItems
                };
                currentUser.offlineBillsQueue.unshift(offSale);
                currentUser.cart = [];
                currentUser.extraCharge = 0;
                currentUser.pendingCloudSync = true;
                saveUser();
                document.getElementById('recShopName').textContent = currentUser.shopName || 'V Store';
                document.getElementById('recDate').textContent = `${offSale.id} • ${offSale.time}`;
                document.getElementById('recItems').innerHTML = offSale.items.map(i => {
                    const qtyLbl = (i.qty < 1 && i.qty > 0) ? `${Math.round(i.qty * 1000)}g` : `${i.qty}`;
                    const amt = i.customSubtotal ? i.customSubtotal : Math.round(i.qty * i.price);
                    return `<div class="grid grid-cols-12 items-center py-0.5"><span class="col-span-6 font-bold text-slate-900">${admEscHtml(i.name)}</span><span class="col-span-3 text-center text-slate-600 font-semibold">${qtyLbl}</span><span class="col-span-3 text-right font-extrabold text-slate-900">₹${amt}</span></div>`;
                }).join('');
                document.getElementById('recTotal').textContent = `₹${offSale.total}`;
                document.getElementById('recPayMode').textContent = `Mode: ${offSale.mode}`;
                document.getElementById('receiptModal').classList.remove('hidden');
                applyMasterQrToReceipt();
                renderAll();
                refreshOfflineSyncBanner();
                if (typeof showVbkToast === 'function') {
                    showVbkToast(`📴 Offline Bill ${offSale.id} (₹${finalTotal}) saved! Will auto-sync when online.`, 'info');
                }
                return;
            }
            _origCheckoutV37(mode);
            // Apply Master Bank QR if configured under About
            applyMasterQrToReceipt();
        };

        async function syncOfflineBillsToHistory(silent = false) {
            if (!navigator.onLine) {
                if (!silent) alert('Turn ON internet to upload offline bills to History.');
                return { ok: false, offline: true, count: 0 };
            }
            const q = (currentUser && Array.isArray(currentUser.offlineBillsQueue)) ? currentUser.offlineBillsQueue : [];
            const hasPending = Boolean(currentUser && (currentUser.pendingCloudSync || (currentUser.pendingDeletedProductIds && currentUser.pendingDeletedProductIds.length)));
            if (!q.length && !hasPending) {
                if (!silent) alert('No offline bills pending.');
                return { ok: true, count: 0 };
            }
            currentUser.sales = currentUser.sales || [];
            const existingIds = new Set(currentUser.sales.map(x => String(x.id)));
            // Next free BILL-<n>: scan past every taken number instead of
            // sales.length+1, which collided (and silently dropped the bill)
            // whenever an existing bill already held that number.
            let nextNum = currentUser.sales.length + 1;
            const allocBillId = () => {
                let id;
                do { id = 'BILL-' + (nextNum++); } while (existingIds.has(id));
                existingIds.add(id);
                return id;
            };
            const touchedIds = new Set();
            let moved = 0;
            q.forEach(b => {
                if (!b || typeof b !== 'object') return;
                if (b._syncedSaleId && existingIds.has(String(b._syncedSaleId))) return; // already in History, awaiting cloud confirm
                const saleCopy = JSON.parse(JSON.stringify(b));
                saleCopy.id = allocBillId();
                delete saleCopy._syncedSaleId;
                saleCopy.mode = String(saleCopy.mode || 'Cash').replace(' (Offline)', ' (Synced)');
                if (Array.isArray(saleCopy.items)) saleCopy.items.forEach(it => { if (it && it.productId != null) touchedIds.add(String(it.productId)); });
                currentUser.sales.unshift(saleCopy);
                b._syncedSaleId = saleCopy.id; // queue entry stays until cloud confirms
                moved++;
            });
            currentUser.pendingCloudSync = true;
            saveUser(); // local History + queue (with _syncedSaleId) persisted first
            if (touchedIds.size > 0 && typeof window.vbkUpsertProductsDirect === 'function') {
                const touchedProds = (currentUser.products || []).filter(x => x && touchedIds.has(String(x.id)));
                if (touchedProds.length) { try { await window.vbkUpsertProductsDirect(touchedProds, true); } catch (_) {} }
            }
            // Confirm with the cloud BEFORE clearing the queue. flushUserSync
            // resolves {ok:true} only when syncUserToCloud actually saved.
            // (flushPendingOfflineData is not used here: it calls back into
            // this function, so it cannot confirm this run.)
            let cloudOk = false, cloudErr = null;
            if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.flushUserSync === 'function') {
                try {
                    const res = await window.vbkSupabaseSync.flushUserSync();
                    cloudOk = !!(res && res.ok);
                    if (!cloudOk) cloudErr = (res && res.error) || null;
                } catch (e) { cloudErr = e; }
            }
            if (cloudOk) {
                currentUser.offlineBillsQueue = q.filter(b => !(b && b._syncedSaleId));
                if (!currentUser.offlineBillsQueue.length) currentUser.pendingCloudSync = false;
                saveUser();
            }
            renderAll();
            refreshOfflineSyncBanner();
            const remaining = (currentUser.offlineBillsQueue || []).length;
            if (!silent) {
                if (cloudOk) alert(`✅ ${moved} offline bill(s) synced to History & cloud successfully!`);
                else alert(`⚠️ ${moved} offline bill(s) saved in History, but cloud sync is not confirmed${cloudErr && cloudErr.message ? ' (' + cloudErr.message + ')' : ''}. ${remaining} bill(s) are safe in the queue — please sync again after internet/session is fixed. Your bills will not be lost.`);
            }
            return { ok: cloudOk, count: moved, remaining, error: cloudErr || undefined };
        }
        window.syncOfflineBillsToHistory = syncOfflineBillsToHistory;

        // --- 5. MASTER BANK QR UNDER ABOUT + EDITABLE QR EVERYWHERE + SELF-BILLING WITH OWNER PASSWORD LOCK ---
        async function uploadMasterBankQr(e) {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            if (window.vbkSupabaseSync) {
                const up = await window.vbkSupabaseSync.uploadFileToStorage(f, 'bank_qr');
                if (up && up.publicUrl) {
                    currentUser.masterBankQrImg = up.publicUrl;
                    currentUser.masterBankQrStoragePath = up.storagePath || '';
                    saveUser();
                    const prev = document.getElementById('aboutBankQrPreview');
                    if (prev) { prev.src = up.publicUrl; prev.classList.remove('hidden'); }
                    return;
                }
            }
            const r = new FileReader();
            r.onload = () => {
                currentUser.masterBankQrImg = r.result;
                currentUser.masterBankQrStoragePath = ''; // local data URL, nothing to refresh
                saveUser();
                const prev = document.getElementById('aboutBankQrPreview');
                if (prev) { prev.src = r.result; prev.classList.remove('hidden'); }
            };
            r.readAsDataURL(f);
        }
        function clearMasterBankQr() {
            currentUser.masterBankQrImg = '';
            currentUser.masterBankQrStoragePath = '';
            saveUser();
            const prev = document.getElementById('aboutBankQrPreview');
            if (prev) prev.classList.add('hidden');
            alert('Bank QR image reset to dynamic UPI QR.');
        }
        function saveMasterBankUpiSettings() {
            const upi = (document.getElementById('aboutMasterUpiInp')?.value || '').trim();
            if (upi && !upi.includes('@')) return alert('⚠️ Please enter a correct UPI ID (e.g. myshop@okicici). Not saved.');
            currentUser.shopUpiId = upi; // single source for every UPI QR; blank clears it
            saveUser();
            alert(upi
                ? '✅ Master Bank QR / UPI saved! All payment screens will now use this QR.'
                : 'ℹ️ UPI ID cleared. To show the UPI QR, set your UPI ID in About → Bank QR & Master UPI Settings.');
        }
        // Private-bucket bank QR: stored signed URL expires eventually.
        // If we know the storage path, mint a fresh one on view and persist
        // it; old records without a path keep showing the stored URL as-is.
        async function vbkRefreshBankQr(imgEl) {
            try {
                const path = currentUser && currentUser.masterBankQrStoragePath;
                if (!path || !window.vbkSupabaseSync || !window.vbkSupabaseSync.refreshSignedUrl) return;
                const fresh = await window.vbkSupabaseSync.refreshSignedUrl(path, currentUser.masterBankQrImg || '');
                if (fresh && fresh !== currentUser.masterBankQrImg) {
                    currentUser.masterBankQrImg = fresh;
                    saveUser();
                    if (imgEl) imgEl.src = fresh;
                }
            } catch (_) { /* keep stored URL */ }
        }
        window.vbkRefreshBankQr = vbkRefreshBankQr;
        function applyMasterQrToReceipt() {
            const qrBox = document.getElementById('recUpiQrBox');
            const qrImg = document.getElementById('recUpiQrImg');
            const qrLbl = document.getElementById('recUpiIdLabel');
            if (currentUser && currentUser.masterBankQrImg && qrImg) {
                qrImg.src = currentUser.masterBankQrImg;
                vbkRefreshBankQr(qrImg);
                qrImg.classList.remove('hidden');
                if (qrBox) qrBox.classList.remove('hidden');
                if (qrLbl) qrLbl.textContent = currentUser.shopUpiId
                    ? `🏦 Verified Bank QR • UPI: ${currentUser.shopUpiId}`
                    : '🏦 Verified Bank QR • Please set your UPI ID (About → Bank QR & Master UPI Settings)';
            } else if (!currentUser || !String(currentUser.shopUpiId || '').includes('@')) {
                // No bank QR image and no saved shopUpiId: no QR, only the prompt.
                if (qrImg) { qrImg.removeAttribute('src'); qrImg.classList.add('hidden'); }
                if (qrLbl) qrLbl.textContent = 'Please set your UPI ID — save your Shop UPI ID in About → Bank QR & Master UPI Settings.';
                if (qrBox) qrBox.classList.remove('hidden');
            }
        }
        function quickEditQrFromPaymentScreen() {
            const newUpi = prompt('Edit UPI ID for QR (or leave blank to keep current):', currentUser.shopUpiId || '');
            if (newUpi && newUpi.trim() && !newUpi.includes('@')) return alert('⚠️ Please enter a correct UPI ID (e.g. myshop@okicici).');
            if (newUpi && newUpi.trim()) {
                currentUser.shopUpiId = newUpi.trim();
                currentUser.masterBankQrImg = '';
                currentUser.masterBankQrStoragePath = '';
                saveUser();
                const sale = lastGeneratedSaleObj || (currentUser.sales && currentUser.sales[0]);
                const tot = sale ? sale.total : 0;
                const upiUrl = `upi://pay?pa=${encodeURIComponent(currentUser.shopUpiId)}&pn=${encodeURIComponent(currentUser.shopName || 'VBK')}&am=${tot}&cu=INR`;
                const qrImg = document.getElementById('recUpiQrImg');
                if (qrImg) { qrImg.src = (window.vbkLocalQrImgSrc && window.vbkLocalQrImgSrc(upiUrl)) || `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUrl)}`; qrImg.classList.remove('hidden'); }
                const qrBox = document.getElementById('recUpiQrBox');
                if (qrBox) qrBox.classList.remove('hidden');
                const qrLbl = document.getElementById('recUpiIdLabel');
                if (qrLbl) qrLbl.textContent = `UPI ID: ${currentUser.shopUpiId} • Exact Pay: ₹${tot}`;
            }
        }

        function openSelfBillingModal() {
            const tot = getCartTotal();
            document.getElementById('sbShopTitle').textContent = currentUser.shopName || 'VBK Store';
            document.getElementById('sbTotalAmt').textContent = '₹' + tot;
            const upi = String(currentUser.shopUpiId || '').trim();
            const qrImg = document.getElementById('sbQrImg');
            if (currentUser.selfBillQrImg || currentUser.masterBankQrImg) {
                qrImg.src = currentUser.selfBillQrImg || currentUser.masterBankQrImg;
                if (!currentUser.selfBillQrImg) vbkRefreshBankQr(qrImg);
                qrImg.classList.remove('hidden');
                document.getElementById('sbUpiLbl').textContent = upi.includes('@')
                    ? `UPI: ${upi}`
                    : '🏦 Bank QR • Please set your UPI ID (About → Bank QR & Master UPI Settings)';
            } else if (upi.includes('@')) {
                qrImg.src = (window.vbkLocalQrImgSrc && window.vbkLocalQrImgSrc(`upi://pay?pa=${upi}&pn=${currentUser.shopName || 'VBK'}&am=${tot || 1}&cu=INR`)) || `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(`upi://pay?pa=${upi}&pn=${currentUser.shopName || 'VBK'}&am=${tot || 1}&cu=INR`)}`;
                qrImg.classList.remove('hidden');
                document.getElementById('sbUpiLbl').textContent = `UPI: ${upi}`;
            } else {
                qrImg.removeAttribute('src');
                qrImg.classList.add('hidden');
                document.getElementById('sbUpiLbl').textContent = '⚠️ Please set your UPI ID — save your Shop UPI ID in About → Bank QR & Master UPI Settings.';
            }
            const lkBtn = document.getElementById('btnSbOwnerLock');
            if (lkBtn) lkBtn.textContent = currentUser.selfBillQrLocked ? '🔒 Locked (Owner)' : '🔓 Lock QR';
            document.getElementById('selfBillingModal').classList.remove('hidden');
        }
        function closeSelfBillingModal() { document.getElementById('selfBillingModal').classList.add('hidden'); }
        function editSelfBillingQr() {
            if (currentUser.selfBillQrLocked) {
                const pwd = prompt('🔒 Self-Billing QR is Owner Locked. Enter Owner Password / PIN to edit:', '');
                if (pwd === null) return;
                if (pwd.trim() !== String(currentUser.selfBillLockPass || currentUser.password || '1234')) {
                    return alert('❌ Wrong Owner Password!');
                }
            }
            const newUpi = prompt('Enter New UPI ID for Self-Billing QR (this will be the Shop UPI ID for all payment screens):', currentUser.shopUpiId || '');
            if (newUpi && newUpi.trim() && !newUpi.includes('@')) return alert('⚠️ Please enter a correct UPI ID (e.g. myshop@okicici).');
            if (newUpi && newUpi.trim()) {
                currentUser.shopUpiId = newUpi.trim(); // single source of truth
                delete currentUser.selfBillUpiId;
                currentUser.selfBillQrImg = '';
                currentUser.masterBankQrImg = '';
                currentUser.masterBankQrStoragePath = '';
                saveUser();
                openSelfBillingModal();
            }
        }
        function toggleSelfBillingOwnerLock() {
            if (!currentUser.selfBillQrLocked) {
                const p = prompt('Set Owner Lock Password for Self-Billing QR:', currentUser.selfBillLockPass || '1234');
                if (!p || p.trim().length < 4) return alert('Enter at least 4 characters.');
                currentUser.selfBillLockPass = p.trim();
                currentUser.selfBillQrLocked = true;
                saveUser();
                openSelfBillingModal();
                alert('🔒 Self-Billing QR Locked with Owner Password!');
            } else {
                const p = prompt('Enter Owner Password to Unlock Self-Billing QR:', '');
                if (p === null) return;
                if (p.trim() !== String(currentUser.selfBillLockPass || '1234')) return alert('❌ Wrong Password!');
                currentUser.selfBillQrLocked = false;
                saveUser();
                openSelfBillingModal();
                alert('🔓 Self-Billing QR Unlocked!');
            }
        }

        // --- 6. PRINTER STATUS IN HUB (READY ONLY WHEN ACTUALLY CONNECTED!) + AI OS (2 OPTIONS ONLY) + UPGRADED VBK ADVISOR + SECRET DOOR (FULL NOTES, DOCS, LAMBAM) ---
        let vbkPrinterConnectedDevice = null;
        async function connectVbkPrinterReal() {
            if (!navigator.bluetooth) {
                return alert('⚠️ No Bluetooth printer API detected on this browser. Connect a Bluetooth Thermal Printer via Chrome (Android/Desktop) to show Ready.');
            }
            try {
                const dev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true });
                if (dev && dev.gatt && typeof dev.gatt.connect === 'function') {
                    await dev.gatt.connect();
                }
                vbkPrinterConnectedDevice = (dev && dev.name) ? dev.name : 'Thermal Printer';
                const st = typeof getHwState === 'function' ? getHwState() : null;
                if (st) {
                    st.thermal_printer = { connected: true, via: 'Bluetooth (' + vbkPrinterConnectedDevice + ')', connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
                    if (typeof saveUser === 'function') saveUser();
                }
                alert(`✅ Printer Connected: ${vbkPrinterConnectedDevice} — Status is now READY!`);
                openLeftHubTool('printer');
            } catch (e) {
                vbkPrinterConnectedDevice = null;
                alert('❌ Bluetooth printer connection failed or was cancelled. Turn printer ON & pair cleanly.');
            }
        }

        // Secret Door Full-Screen Notes
        function openSecretFullNote(id = null) {
            window._editingSecNoteId = id;
            const n = id ? (currentUser.secretNotes || []).find(x => x.id === id) : null;
            document.getElementById('secFullNoteTitle').value = n ? n.title : '';
            document.getElementById('secFullNoteBody').value = n ? n.body : '';
            document.getElementById('secretFullNotesModal').classList.remove('hidden');
        }
        function saveSecretFullNote() {
            const title = (document.getElementById('secFullNoteTitle').value || '').trim() || 'Private Note';
            const body = (document.getElementById('secFullNoteBody').value || '').trim();
            if (!body) return alert('Write something in the note.');
            currentUser.secretNotes = currentUser.secretNotes || [];
            if (window._editingSecNoteId) {
                const ex = currentUser.secretNotes.find(x => x.id === window._editingSecNoteId);
                if (ex) { ex.title = title; ex.body = body; }
            } else {
                currentUser.secretNotes.unshift({ id: Date.now(), title, body, date: new Date().toLocaleDateString('en-IN') });
            }
            saveUser();
            document.getElementById('secretFullNotesModal').classList.add('hidden');
            openLeftHubTool('secret');
        }
        async function uploadSecretVaultDoc(e) {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            if (window.vbkSupabaseSync) {
                const up = await window.vbkSupabaseSync.uploadFileToStorage(f, 'secret_vault');
                if (up && up.publicUrl) {
                    currentUser.secretDocs = currentUser.secretDocs || [];
                    currentUser.secretDocs.unshift({ id: Date.now(), name: f.name, data: up.publicUrl, storagePath: up.storagePath, date: new Date().toLocaleDateString('en-IN') });
                    saveUser();
                    openLeftHubTool('secret');
                    return;
                }
            }
            const r = new FileReader();
            r.onload = () => {
                currentUser.secretDocs = currentUser.secretDocs || [];
                currentUser.secretDocs.unshift({ id: Date.now(), name: f.name, data: r.result, date: new Date().toLocaleDateString('en-IN') });
                saveUser();
                openLeftHubTool('secret');
            };
            r.readAsDataURL(f);
        }

        // Talented VBK Business & B2B Advisor
        async function askTalentedVbkAdvisor() {
            const inp = [document.getElementById('vbkAdvInp'), document.getElementById('vbkAdvInp2')].find(el => el && el.offsetParent !== null) || document.getElementById('vbkAdvInp') || document.getElementById('vbkAdvInp2');
            const out = (inp && inp.id === 'vbkAdvInp2') ? document.getElementById('vbkAdvOut2') : document.getElementById('vbkAdvOut');
            const q = (inp?.value || '').trim();
            if (!q || !out) return;
            out.innerHTML = `<div class="text-emerald-300 animate-pulse">🧠 Analyzing your store stocks, sales &amp; B2B market...</div>`;
            const m = getSalesMetricsForWindow(30 * 86400000);
            const b = getStockBuckets();
            const b2bCount = (b2bStore.vbkWholesalePosts || []).length + (b2bStore.dealerWholesalePosts || []).length;
            const ctx = `Store: ${currentUser.shopName} (${currentUser.aiOsType || 'Supermarket'}), Products: ${b.all.length}, LowStock: ${b.low.length}, Empty: ${b.empty.length}, 30d Sales: Rs.${m.totalSales}, 30d NetProfit: Rs.${m.netProfit}, TopItems: ${(m.sortedItems || []).slice(0, 4).map(x => x[0]).join(', ')}, Active B2B Deals: ${b2bCount}`;

            if (navigator.onLine && typeof getCheckAiGeminiKey === 'function') {
                try {
                    const key = getCheckAiGeminiKey();
                    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`;
                    const res = await fetch(url, {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: `You are VBK Smart Business & B2B Advisor for Indian retail store owners. Store Live Data: ${ctx}. User Question: "${q}". Give a sharp, practical, growth-focused answer in clear, simple English with actionable B2B & stock tips (max 5 bullet points).` }] }] })
                    });
                    if (res.ok) {
                        const d = await res.json();
                        const txt = (d?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
                        if (txt) { const safeTxt = admEscHtml(txt).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'); out.innerHTML = `<div class="whitespace-pre-line text-slate-100 leading-relaxed">${safeTxt}</div>`; return; }
                    }
                } catch (e) { }
            }
            out.innerHTML = `<div class="space-y-1.5 text-slate-100">
        <div><b>📊 Live Store Snapshot:</b> ${b.all.length} items • 30d Sales: ₹${m.totalSales} • Net Profit: ₹${m.netProfit}</div>
        <div><b>📦 Stock Action:</b> ${b.low.length} low-stock &amp; ${b.empty.length} empty items. Compare bulk rates in Advance → B2B and restock.</div>
        <div><b>🚀 Growth Tip:</b> Create a Combo Pack with your top selling items (${(m.sortedItems || []).slice(0, 3).map(x => admEscHtml(x[0])).join(', ') || 'Daily essentials'}) and share your WhatsApp Online Shop link!</div>
      </div>`;
        }

        // Secret Docs live in the private bucket; stored signed URLs expire.
        // On view, refresh any doc that has a storagePath and persist the new
        // URL. Old records without a path keep their stored link (fallback).
        function vbkRefreshSecretDocLinks(panel) {
            try {
                if (!panel || !window.vbkSupabaseSync || !window.vbkSupabaseSync.refreshSignedUrl) return;
                (currentUser.secretDocs || []).forEach(async (d) => {
                    if (!d || !d.storagePath) return;
                    const fresh = await window.vbkSupabaseSync.refreshSignedUrl(d.storagePath, d.data || '');
                    if (fresh && fresh !== d.data) {
                        d.data = fresh;
                        saveUser();
                        panel.querySelectorAll('a[data-vbk-secret-doc]').forEach(a => {
                            if (String(a.getAttribute('data-vbk-secret-doc')) === String(d.id)) a.href = fresh;
                        });
                    }
                });
            } catch (_) { /* keep stored links */ }
        }
        window.vbkRefreshSecretDocLinks = vbkRefreshSecretDocLinks;

        // Hook into Left Hub Drawer for Printer Status, AI OS (2 options only), VBK Advisor & Secret Door
        const _origOpenLeftV37 = openLeftHubTool;
        openLeftHubTool = function (tool) {
            const panel = document.getElementById('leftHubToolPanel');
            if (tool === 'secret' && window._secretDoorUnlocked) {
                const sub = window._secDoorTab || 'notes';
                const notes = currentUser.secretNotes || [];
                const docs = currentUser.secretDocs || [];
                const lambam = currentUser.secretLambam || [];
                const totLam = lambam.reduce((s, x) => s + (Number(x.amt) || 0), 0);
                panel.innerHTML = `
          <div class="flex items-center justify-between"><span class="font-extrabold text-amber-200 text-sm">🔐 Secret Door Vault</span><button type="button" onclick="window._secretDoorUnlocked=false;openLeftHubTool('secret')" class="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">Lock</button></div>
          <div class="grid grid-cols-3 gap-1 bg-black/40 p-1 rounded-xl text-[10px] font-black">
            <button type="button" onclick="window._secDoorTab='notes';openLeftHubTool('secret')" class="py-1.5 rounded-lg ${sub === 'notes' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'}">📝 Notes</button>
            <button type="button" onclick="window._secDoorTab='docs';openLeftHubTool('secret')" class="py-1.5 rounded-lg ${sub === 'docs' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'}">📁 Docs/Bills</button>
            <button type="button" onclick="window._secDoorTab='lambam';openLeftHubTool('secret')" class="py-1.5 rounded-lg ${sub === 'lambam' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'}">💰 லாபம்</button>
          </div>
          ${sub === 'notes' ? `
            <button type="button" onclick="openSecretFullNote(null)" class="w-full py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs">+ New Full-Screen Secret Note</button>
            <div class="space-y-1.5 max-h-44 overflow-y-auto">${notes.map(n => `<div onclick="openSecretFullNote(${vbkIdArg(n.id)})" class="p-2.5 rounded-xl bg-white/5 border border-white/10 cursor-pointer"><div class="font-bold text-amber-200">${admEscHtml(n.title)} <span class="text-[9px] text-slate-400">${admEscHtml(n.date)}</span></div><div class="text-[11px] text-slate-300 truncate">${admEscHtml(n.body)}</div></div>`).join('') || '<div class="text-slate-400 text-center py-3">No private notes yet.</div>'}</div>
          ` : sub === 'docs' ? `
            <label class="block w-full py-2.5 rounded-xl bg-indigo-500/25 border border-indigo-400/40 text-indigo-200 font-black text-xs text-center cursor-pointer">+ Upload Private Bill / Document<input type="file" accept="image/*,.pdf" onchange="uploadSecretVaultDoc(event)" class="hidden" /></label>
            <div class="space-y-1.5 max-h-44 overflow-y-auto">${docs.map(d => `<div class="p-2 rounded-xl bg-white/5 flex justify-between items-center text-[11px]"><span class="truncate">${admEscHtml(d.name)} (${admEscHtml(d.date)})</span><a href="${admEscHtml(d.data)}" data-vbk-secret-doc="${admEscHtml(d.id)}" download="${admEscHtml(d.name)}" class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">Open</a></div>`).join('') || '<div class="text-slate-400 text-center py-3">No documents stored.</div>'}</div>
          ` : `
            <div class="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex justify-between text-xs font-black"><span>Private லாபம் Total:</span><span class="text-emerald-300">₹${totLam.toLocaleString('en-IN')}</span></div>
            <div class="flex gap-1.5"><input id="lamNote" placeholder="Source (e.g. Side Deal)" class="flex-1 px-2.5 py-1.5 rounded-lg border text-xs"/><input id="lamAmt" type="number" placeholder="₹" class="w-20 px-2 py-1.5 rounded-lg border text-xs"/><button type="button" onclick="if(!lamNote.value||!Number(lamAmt.value))return;currentUser.secretLambam=currentUser.secretLambam||[];currentUser.secretLambam.unshift({id:Date.now(),note:lamNote.value,amt:Number(lamAmt.value)});saveUser();openLeftHubTool('secret');" class="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-black text-xs">+</button></div>
            <div class="space-y-1 max-h-36 overflow-y-auto">${lambam.map(l => `<div class="p-2 rounded-lg bg-white/5 flex justify-between text-[11px]"><span>${admEscHtml(l.note)}</span><b class="text-emerald-300">+₹${Number(l.amt) || 0}</b></div>`).join('')}</div>
          `}`;
                vbkRefreshSecretDocLinks(panel);
                return;
            }

            if (tool === 'doubts') {
                panel.innerHTML = `
          <div class="font-extrabold text-cyan-200 text-sm">🧠 VBK Smart Business &amp; B2B Advisor</div>
          <p class="text-[10.5px] text-slate-400">Stock analysis, business growth, &amp; B2B wholesale tips based on your live store data:</p>
          <div class="flex gap-1.5">
            <input id="vbkAdvInp" onkeydown="if(event.key==='Enter') askTalentedVbkAdvisor()" placeholder="Ask: How to grow sales? Best B2B margin?" class="flex-1 px-3 py-2 rounded-xl border text-xs" />
            <button type="button" onclick="askTalentedVbkAdvisor()" class="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs">Ask</button>
          </div>
          <div id="vbkAdvOut" class="p-3 rounded-xl bg-black/40 border border-white/10 text-xs max-h-48 overflow-y-auto text-slate-300">Tap Ask to get personalized stock &amp; B2B growth advice!</div>`;
                return;
            }

            if (tool === 'printer') {
                const isReady = !!vbkPrinterConnectedDevice;
                panel.innerHTML = `
          <div class="font-extrabold text-amber-200 text-sm">🖨️ Printer &amp; AI OS Settings</div>
          <div class="p-3 rounded-xl bg-white/5 border ${isReady ? 'border-emerald-400/50' : 'border-rose-400/40'} flex items-center justify-between text-xs">
            <div><div class="font-bold">Printer Status</div><div class="text-[10px] ${isReady ? 'text-emerald-300' : 'text-rose-300'} font-black">${isReady ? '🟢 Ready (' + admEscHtml(vbkPrinterConnectedDevice) + ')' : '🔴 Not Connected (Connect device/software)'}</div></div>
            <button type="button" onclick="connectVbkPrinterReal()" class="px-3 py-1.5 rounded-xl bg-indigo-500 text-white font-black text-[10px]">Connect</button>
          </div>
          <div class="space-y-1.5 pt-1">
            <div class="text-[10px] font-extrabold uppercase text-cyan-300">AI OS Store Type (2 Options Only)</div>
            <div class="grid grid-cols-2 gap-2 text-xs font-black">
              <button type="button" onclick="currentUser.aiOsType='Departmental Store';saveUser();openLeftHubTool('printer');" class="py-2.5 rounded-xl border ${(currentUser.aiOsType || 'Supermarket') === 'Departmental Store' ? 'border-amber-300 bg-amber-400/20 text-amber-200' : 'border-white/10 bg-white/5 text-slate-300'}">🏬 Departmental Store</button>
              <button type="button" onclick="currentUser.aiOsType='Supermarket';saveUser();openLeftHubTool('printer');" class="py-2.5 rounded-xl border ${(currentUser.aiOsType || 'Supermarket') === 'Supermarket' ? 'border-emerald-300 bg-emerald-400/20 text-emerald-200' : 'border-white/10 bg-white/5 text-slate-300'}">🛒 Supermarket</button>
            </div>
          </div>`;
                return;
            }

            _origOpenLeftV37(tool);
        };

        // --- 7. RATE STICKER PRINTING (WITH BARCODE) INSIDE BARCODE MAKER ---
        function createRateAndBarcodeSticker() {
            const selPid = Number(document.getElementById('bcProdSel')?.value || 0);
            const customName = (document.getElementById('bcCustomName')?.value || '').trim();
            const customMrp = Number(document.getElementById('bcCustomMrp')?.value || 0);
            const p = (currentUser.products || []).find(x => x.id === selPid);
            const name = p ? p.name : customName;
            const rate = p ? p.sell : customMrp;
            if (!name) return alert('Select a product or type item name!');
            const code = (typeof window.vbkBarcodeForProduct === 'function')
                ? window.vbkBarcodeForProduct(p)
                : ((p && p.barcode) ? p.barcode : ('VBK' + Date.now().toString(36).toUpperCase()));
            if (p) { p.barcode = code; saveUser(); }
            const preview = document.getElementById('bcStickerPreview');
            if (preview) {
                preview.classList.remove('hidden');
                preview.innerHTML = `
          <div id="bcPrintCardRate" class="p-3.5 rounded-xl bg-white text-slate-950 text-center space-y-1 border-2 border-slate-900">
            <div class="text-[10px] font-black uppercase tracking-wider text-slate-600">${admEscHtml(currentUser.shopName)}</div>
            <div class="text-sm font-black">${admEscHtml(name)}</div>
            <div class="text-2xl font-black text-emerald-700">₹${rate} <span class="text-xs font-bold text-slate-500">/${p ? getProductUnit(p) : 'pc'}</span></div>
            <div class="flex justify-center">${generateCustomBarcodeSvg(code)}</div>
          </div>
          <button type="button" onclick="printBarcodeSticker()" class="w-full py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-xs mt-2">🖨️ Print Rate + Barcode Sticker</button>`;
            }
        }

        const _origOpenAdvV37 = openAdvTool;
        openAdvTool = function (tool) {
            _origOpenAdvV37(tool);
            if (tool === 'barcode_gen') {
                const panel = document.getElementById('advToolPanel');
                if (panel && !panel.querySelector('#btnRateStickerPrint')) {
                    const btn = document.createElement('button');
                    btn.id = 'btnRateStickerPrint';
                    btn.type = 'button';
                    btn.className = 'w-full py-2.5 rounded-xl bg-gradient-to-r from-[#fbf2d0] to-[#e5be5c] text-[#06070a] font-black text-xs';
                    btn.textContent = '🏷️ Generate Rate Sticker + Barcode';
                    btn.onclick = createRateAndBarcodeSticker;
                    panel.insertBefore(btn, document.getElementById('bcStickerPreview'));
                }
            }
        };

        // --- 8. SELECTABLE CHAT PROMPTS (JOKES 1-1000, POLLS, FUN Qs) & FUTURE WEEK DEMAND NOTES ---
        const VBK_CHAT_POLLS = [
            '📊 Poll: How are your shop sales today? 🔥 Great | 😊 Normal | ☕ Slow',
            '📊 Poll: Which item do you stock more for the weekend? 🍗 Chicken | 🥬 Veg | 🍪 Snacks',
            '📊 Poll: Do more customers pay by UPI or Cash? 📱 UPI | 💵 Cash'
        ];
        const VBK_CHAT_FUN_QS = [
            '🎲 Fun Q: Which is the number 1 fastest-selling item in your shop?',
            '🎲 Fun Q: When you open the shop in the morning, tea first or coffee? ☕',
            '🎲 Fun Q: What is the funniest discount request a customer has asked you? 😂',
            '🎲 Fun Q: What is your best-selling combo in festival season?'
        ];

        function openChatPromptPicker(kind) {
            const box = document.getElementById('chatPromptPickerBox');
            if (!box) return;
            box.classList.remove('hidden');
            if (kind === 'joke') {
                ensure1000TamilJokes();
                const sample = TAMIL_50_JOKES.slice(0, 20);
                box.innerHTML = `<div class="flex justify-between items-center"><b class="text-pink-300">Select Joke (#1–1000):</b><input type="number" min="1" max="1000" placeholder="Jump #" onchange="const idx=Math.max(0,Math.min(999,Number(this.value)-1));postSelectedChatPrompt(TAMIL_50_JOKES[idx])" class="w-20 px-2 py-0.5 rounded bg-black border text-[10px]"/></div>` +
                    sample.map((j, i) => `<button type="button" onclick="postSelectedChatPrompt(TAMIL_50_JOKES[${i}])" class="w-full text-left p-1.5 rounded-lg bg-white/5 hover:bg-pink-500/20 truncate">#${i + 1}: ${j}</button>`).join('');
            } else if (kind === 'poll') {
                box.innerHTML = `<b class="text-cyan-300">Select Today Poll:</b>` +
                    VBK_CHAT_POLLS.map((p, i) => `<button type="button" onclick="postSelectedChatPrompt(VBK_CHAT_POLLS[${i}])" class="w-full text-left p-1.5 rounded-lg bg-white/5 hover:bg-cyan-500/20">${p}</button>`).join('');
            } else if (kind === 'fun') {
                box.innerHTML = `<b class="text-amber-300">Select Fun Question:</b>` +
                    VBK_CHAT_FUN_QS.map((q, i) => `<button type="button" onclick="postSelectedChatPrompt(VBK_CHAT_FUN_QS[${i}])" class="w-full text-left p-1.5 rounded-lg bg-white/5 hover:bg-amber-500/20">${q}</button>`).join('');
            } else if (kind === 'demand') {
                const notes = (b2bStore && b2bStore.adminWeekDemandNotes) || [
                    { text: '📢 Future Update: Weekly AI Market Demand Forecast will be posted here by VBK Admin Team!', date: 'Admin Team' }
                ];
                box.innerHTML = `<div class="font-extrabold text-indigo-300">📢 Future Week Demand Notes (Admin Team)</div>` +
                    notes.map(n => `<div class="p-2 rounded-lg bg-indigo-500/15 border border-indigo-400/30">${admEscHtml(n.text)} <span class="text-[9px] text-slate-400">(${admEscHtml(n.date)})</span></div>`).join('');
            }
        }
        function postSelectedChatPrompt(text) {
            if (!text) return;
            document.getElementById('chatMsgInput').value = text;
            document.getElementById('chatPromptPickerBox').classList.add('hidden');
            sendDirectChatMessage();
        }

        // --- 9. SCHEDULED B2B ORDERS (DIRECTLY FROM B2B PAGE + CART SELECTION) ---
        function addB2BProductToSchedule(postId, src) {
            const arr = src === 'VBK Wholesale' ? b2bStore.vbkWholesalePosts : b2bStore.dealerWholesalePosts;
            const p = arr.find(x => x.id === postId);
            if (!p) return;
            const dt = prompt(`Schedule Order Date & Time for "${p.name}" (e.g. 2026-12-05 09:00):`, new Date(Date.now() + 86400000).toISOString().slice(0, 10) + ' 09:00');
            if (!dt) return;
            const qty = Number(prompt(`Quantity for "${p.name}" (₹${p.price}):`, '5')) || 1;
            currentUser.scheduledB2BOrders = currentUser.scheduledB2BOrders || [];
            currentUser.scheduledB2BOrders.unshift({ id: Date.now(), postId: p.id, src, name: p.name, price: p.price, qty, scheduleAt: dt });
            saveUser();
            alert(`📅 Scheduled "${p.name}" (×${qty}) for ${dt}!`);
        }

        const _origRenderB2BV37 = renderB2BMarketplace;
        renderB2BMarketplace = function () {
            _origRenderB2BV37();
            // Inject "📅 Schedule" button next to every "Order" button on B2B cards
            document.querySelectorAll('#vbkWholesaleGrid button[onclick^="openTransactionModal"], #dealersWholesaleGrid button[onclick^="openTransactionModal"]').forEach(btn => {
                if (btn.parentElement.querySelector('.vbk-sched-btn')) return;
                const oc = btn.getAttribute('onclick') || '';
                const m = oc.match(/openTransactionModal\('([^']+)','([^']+)'\)/) || oc.match(/openTransactionModal\('([^']+)',\s*'([^']+)'\)/);
                if (!m) return;
                const sb = document.createElement('button');
                sb.type = 'button';
                sb.className = 'vbk-sched-btn mt-1 ml-1 px-2.5 py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-[10px]';
                sb.textContent = '📅 Schedule';
                sb.onclick = () => addB2BProductToSchedule(m[1], m[2]);
                btn.parentElement.appendChild(sb);
            });
        };

        // --- 10. MINI ONLINE SHOP LINK (PICK STOCKS -> GENERATE LINK -> CUSTOMER ONLINE ORDER -> DELIVERY LIST) ---
        const _origRenderProWsV37 = renderProSuiteWorkspace;
        renderProSuiteWorkspace = function (id, ws, f) {
            if (id === 'wa_catalog') {
                const prods = currentUser.products || [];
                currentUser.onlineShopOrders = currentUser.onlineShopOrders || [];
                const shopUrl = `${window.location.origin}${window.location.pathname}?shop=${encodeURIComponent(currentUser.uniqueId)}`;
                ws.innerHTML = `
          <div class="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-[11px] text-emerald-200">Mini Online Shop Link: Select stock items, generate link &amp; receive customer online delivery orders with phone number!</div>
          <div class="p-3 rounded-xl bg-white/5 border border-amber-300/30 space-y-2">
            <div class="text-[11px] font-extrabold text-amber-200">🔗 Your Mini Online Shop Link</div>
            <input id="miniShopLinkInp" readonly value="${shopUrl}" class="w-full px-2.5 py-1.5 rounded-lg border text-[10px] font-mono" />
            <div class="grid grid-cols-2 gap-1.5">
              <button type="button" onclick="window.vbkCopyTextSafe?window.vbkCopyTextSafe(miniShopLinkInp.value).then(()=>alert('✅ Link copied! Share with customers.')):(navigator.clipboard?.writeText(miniShopLinkInp.value));" class="py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-xs">📋 Copy Shop Link</button>
              <button type="button" onclick="window.open('https://wa.me/?text='+encodeURIComponent('🛒 Order online from *'+currentUser.shopName+'*: '+miniShopLinkInp.value),'_blank')" class="py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs">📲 Share WhatsApp</button>
            </div>
          </div>
          <div class="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2">
            <div class="text-[11px] font-extrabold text-cyan-300">🛍️ Simulate / Record Customer Online Order</div>
            <div class="grid grid-cols-2 gap-1.5">
              <input id="olCustName" placeholder="Customer Name *" class="px-2.5 py-1.5 rounded-lg border text-xs" />
              <input id="olCustPhone" type="tel" placeholder="Phone Number *" class="px-2.5 py-1.5 rounded-lg border text-xs" />
              <input id="olCustAddr" placeholder="Delivery Address *" class="col-span-2 px-2.5 py-1.5 rounded-lg border text-xs" />
              <input id="olCustItems" placeholder="Ordered Items (e.g. Tomato 1kg, Milk 2)" class="col-span-2 px-2.5 py-1.5 rounded-lg border text-xs" />
            </div>
            <button type="button" onclick="if(!olCustName.value||!olCustPhone.value)return alert('Enter Name & Phone');currentUser.onlineShopOrders.unshift({id:Date.now(),name:olCustName.value,phone:olCustPhone.value,addr:olCustAddr.value,items:olCustItems.value,status:'New Order'});saveUser();openProSuiteTool('wa_catalog');" class="w-full py-2 rounded-xl bg-indigo-500 text-white font-black text-xs">+ Add Online Order</button>
          </div>
          <div class="space-y-1.5">
            <div class="text-[11px] font-extrabold text-amber-200">📦 Incoming Online Orders (${currentUser.onlineShopOrders.length})</div>
            ${currentUser.onlineShopOrders.map(o => `<div class="p-2.5 rounded-xl bg-white/5 border border-white/10 flex justify-between items-center gap-2"><div><b>${o.name}</b> • 📞 ${admEscHtml(o.phone)}<div class="text-[10px] text-slate-300">${admEscHtml(o.items)} • 📍 ${admEscHtml(o.addr || '-')}</div></div><button type="button" onclick="const x=currentUser.onlineShopOrders.find(k=>k.id===${vbkIdArg(o.id)});if(x)x.status=x.status==='New Order'?'Out for Delivery':'Delivered ✓';saveUser();openProSuiteTool('wa_catalog');" class="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black text-[10px] shrink-0">${admEscHtml(o.status)}</button></div>`).join('') || '<div class="text-slate-400 text-center py-3">No online orders received yet.</div>'}
          </div>`;
                return;
            }
            _origRenderProWsV37(id, ws, f);
        };

        // Sync offline banner on load
        window.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => {
                refreshOfflineSyncBanner();
                const abUpi = document.getElementById('aboutMasterUpiInp');
                if (abUpi && currentUser) abUpi.value = currentUser.shopUpiId || '';
                const abQr = document.getElementById('aboutBankQrPreview');
                if (abQr && currentUser && currentUser.masterBankQrImg) { abQr.src = currentUser.masterBankQrImg; abQr.classList.remove('hidden'); if (window.vbkRefreshBankQr) window.vbkRefreshBankQr(abQr); }
            }, 2800);
        });
    