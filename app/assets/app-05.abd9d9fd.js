
        // =========================================================================
        // VBK v34 COMMERCIAL PRO SUITE ENGINE
        // (Dynamic UPI QR + WhatsApp Bill + BT Thermal Printer + Cashier Mode +
        //  GST & CA Export + Kadan WhatsApp Reminder + Day-End Z-Report +
        //  Custom Barcode Sticker Generator + Multi-Branch + Low-Stock B2B Match +
        //  Festival Offer Poster Maker)
        // =========================================================================

        let lastGeneratedSaleObj = null;

        // --- 1. DYNAMIC UPI QR + GST SPLIT ON RECEIPT + 1-TAP WHATSAPP BILL + BLUETOOTH THERMAL PRINT ---
        const _origCheckoutBillV34 = checkoutBill;
        checkoutBill = function (mode) {
            const preLen = (currentUser && currentUser.sales) ? currentUser.sales.length : 0;
            _origCheckoutBillV34(mode);
            if (!currentUser || !currentUser.sales || currentUser.sales.length === preLen) return;
            const sale = currentUser.sales[0];
            lastGeneratedSaleObj = sale;

            // Apply GST info if configured
            const gstPct = Number(currentUser.gstPercent || 0);
            const gstBox = document.getElementById('recGstSummaryBox');
            if (gstBox) {
                if (gstPct > 0 || currentUser.gstin) {
                    const taxable = Number((sale.total / (1 + gstPct / 100)).toFixed(2));
                    const gstAmt = Number((sale.total - taxable).toFixed(2));
                    const halfGst = Number((gstAmt / 2).toFixed(2));
                    sale.gstPct = gstPct;
                    sale.taxable = taxable;
                    sale.cgst = halfGst;
                    sale.sgst = halfGst;
                    saveUser();
                    gstBox.classList.remove('hidden');
                    gstBox.innerHTML = `
            ${currentUser.gstin ? `<div class="flex justify-between font-bold"><span>GSTIN:</span><span class="font-mono">${currentUser.gstin}</span></div>` : ''}
            <div class="flex justify-between"><span>Taxable Value:</span><span>₹${taxable.toFixed(2)}</span></div>
            <div class="flex justify-between"><span>CGST (${gstPct / 2}%) + SGST (${gstPct / 2}%):</span><span>₹${halfGst.toFixed(2)} + ₹${halfGst.toFixed(2)}</span></div>`;
                } else {
                    gstBox.classList.add('hidden');
                }
            }

            // Dynamic UPI QR Code for exact Grand Total.
            // Single source of truth: currentUser.shopUpiId (saved in settings).
            // No hardcoded fallback UPI ID: unset = no QR (a wrong-account QR
            // would send the customer's money to somebody else). A user-uploaded
            // masterBankQrImg is applied afterwards by applyMasterQrToReceipt().
            const upiId = String(currentUser.shopUpiId || '').trim();
            const qrBox = document.getElementById('recUpiQrBox');
            const qrImg = document.getElementById('recUpiQrImg');
            const qrLbl = document.getElementById('recUpiIdLabel');
            if (qrBox && qrImg && qrLbl && sale.total > 0) {
                if (upiId.includes('@')) {
                    const upiUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(currentUser.shopName || 'VBK Store')}&am=${encodeURIComponent(sale.total)}&cu=INR&tn=${encodeURIComponent(sale.id)}`;
                    qrImg.src = (window.vbkLocalQrImgSrc && window.vbkLocalQrImgSrc(upiUrl)) || `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUrl)}`;
                    qrImg.classList.remove('hidden');
                    qrLbl.textContent = `UPI ID: ${upiId} • Exact Pay: ₹${sale.total}`;
                    qrBox.classList.remove('hidden');
                } else if (currentUser.masterBankQrImg) {
                    qrBox.classList.remove('hidden'); // bank QR image applied by app-07 hook
                } else {
                    qrImg.removeAttribute('src');
                    qrImg.classList.add('hidden');
                    qrLbl.textContent = 'UPI ID set pannunga — About → Bank QR & Master UPI Settings-la unga Shop UPI ID save pannunga.';
                    qrBox.classList.remove('hidden');
                }
            }
        };

        function sendLastBillToWhatsApp() {
            const activeId = window._vbkActiveReceiptSaleId;
            const sale = (activeId && currentUser && Array.isArray(currentUser.sales) && currentUser.sales.find(s => s && s.id === activeId))
                || lastGeneratedSaleObj
                || (currentUser && currentUser.sales && currentUser.sales[0]);
            if (!sale) return alert('No recent bill found.');
            const rawPhone = prompt('Enter Customer WhatsApp Number (10 digits, or leave blank to pick in WhatsApp):', '');
            if (rawPhone === null) return;
            const digits = rawPhone.replace(/\D/g, '');
            const itemsText = (sale.items || []).map(i => `• ${i.name} ×${i.qty} = ₹${i.customSubtotal || Math.round(i.qty * i.price)}`).join('\n');
            const upiId = (currentUser.shopUpiId || '').trim();
            const msg = `*${currentUser.shopName || 'VBK Store'}*\nBill: ${sale.id} | ${sale.time}\n------------------\n${itemsText}\n------------------\n*Grand Total: ₹${sale.total}* (${sale.mode})${sale.gstPct ? `\n(Incl. GST ${sale.gstPct}%)` : ''}${upiId ? `\nUPI Pay: ${upiId}` : ''}\nThank you for shopping! 🙏`;
            const base = digits.length >= 10 ? `https://wa.me/91${digits.slice(-10)}?text=` : `https://wa.me/?text=`;
            window.open(base + encodeURIComponent(msg), '_blank');
        }

        async function printBluetoothThermalReceipt() {
            const sale = lastGeneratedSaleObj || (currentUser && currentUser.sales && currentUser.sales[0]);
            if (!sale) return alert('No bill to print.');
            if (!navigator.bluetooth) {
                if (confirm('Web Bluetooth is supported on Android Chrome / Desktop Chrome. Open standard 80mm Thermal Print instead?')) {
                    window.print();
                }
                return;
            }
            try {
                const device = await navigator.bluetooth.requestDevice({
                    acceptAllDevices: true,
                    optionalServices: ['000018f0-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2']
                });
                const server = await device.gatt.connect();
                const services = await server.getPrimaryServices();
                let writableChar = null;
                for (const svc of services) {
                    const chars = await svc.getCharacteristics();
                    writableChar = chars.find(c => c.properties.write || c.properties.writeWithoutResponse);
                    if (writableChar) break;
                }
                if (!writableChar) {
                    alert('Printer connected, but no writable thermal characteristic found. Using browser print.');
                    window.print();
                    return;
                }
                const lines = [
                    '\x1B\x40', // ESC/POS Init
                    (currentUser.shopName || 'VBK STORE').toUpperCase() + '\n',
                    `${sale.id}  ${sale.time}\n`,
                    '--------------------------------\n',
                    ...(sale.items || []).map(i => `${(i.name || '').slice(0, 18).padEnd(18)} x${String(i.qty).padEnd(4)} Rs.${i.customSubtotal || Math.round(i.qty * i.price)}\n`),
                    '--------------------------------\n',
                    `TOTAL: Rs.${sale.total} (${sale.mode})\n`,
                    'Thank you! Visit Again!\n\n\n'
                ].join('');
                const enc = new TextEncoder().encode(lines);
                for (let i = 0; i < enc.length; i += 20) {
                    await writableChar.writeValue(enc.slice(i, i + 20));
                }
                alert('✅ Sent to Bluetooth Thermal Printer!');
            } catch (err) {
                if (err && err.name !== 'NotFoundError') {
                    alert('Bluetooth printer could not connect. Opening standard print instead.');
                    window.print();
                }
            }
        }

        // --- 2. STAFF / CASHIER MODE (PIN LOCKED) ---
        function toggleCashierMode() {
            if (!currentUser) return;
            const isCashier = document.body.classList.contains('vbk-cashier-mode');
            if (!isCashier) {
                if (!currentUser.ownerCashierPin) {
                    const newPin = prompt('Set a 4-digit Owner PIN to lock/unlock Cashier Mode:', '1234');
                    if (!newPin || newPin.trim().length < 4) return alert('Enter at least a 4-digit PIN.');
                    currentUser.ownerCashierPin = newPin.trim();
                    saveUser();
                }
                document.body.classList.add('vbk-cashier-mode');
                localStorage.setItem('vbk_cashier_mode_on', '1');
                setAppMode('simple');
                setSimpleTab('billing');
                closeProfileDrawer();
                alert('🧑‍💼 Cashier Mode ON! Staff can only do Billing & Stock view. Profit & Owner tools are locked.');
            } else {
                const pin = prompt('Enter Owner PIN to unlock full Owner Mode:', '');
                if (pin === null) return;
                if (pin.trim() !== String(currentUser.ownerCashierPin || '1234')) {
                    return alert('❌ Wrong Owner PIN!');
                }
                document.body.classList.remove('vbk-cashier-mode');
                localStorage.removeItem('vbk_cashier_mode_on');
                alert('🔓 Owner Mode Restored!');
            }
        }
        window.addEventListener('DOMContentLoaded', () => {
            if (localStorage.getItem('vbk_cashier_mode_on') === '1') {
                document.body.classList.add('vbk-cashier-mode');
            }
        });

        // --- 3. LOW-STOCK -> LIVE B2B MARKET AUTO-MATCH DISPLAY (FEATURE #8 + INLINE ITEM RESTOCK BADGES) ---
        function findSingleB2BMatchForStock(stk) {
            if (!stk || !b2bStore || Number(stk.stock) >= 10) return null;
            const allB2B = [
                ...(b2bStore.vbkWholesalePosts || []).map(p => ({ ...p, _src: 'VBK Wholesale' })),
                ...(b2bStore.dealerWholesalePosts || []).map(p => ({ ...p, _src: 'Dealers Wholesale' }))
            ];
            if (!allB2B.length) return null;
            const sName = tamilToLatin((stk.name || '').toLowerCase()).trim();
            if (!sName) return null;
            const sWords = sName.split(/\s+/).filter(w => w.length >= 3);
            return allB2B.find(bp => {
                const bName = tamilToLatin((bp.name || '').toLowerCase()).trim();
                if (!bName) return false;
                if (bName.includes(sName) || sName.includes(bName)) return true;
                return sWords.some(w => bName.includes(w));
            }) || null;
        }
        window.findSingleB2BMatchForStock = findSingleB2BMatchForStock;

        function jumpToB2BReorder(postId, src) {
            if (typeof setAppMode === 'function') setAppMode('advance');
            if (typeof setAdvanceTab === 'function') setAdvanceTab('b2b');
            if (typeof setB2BSubTab === 'function') setB2BSubTab(src === 'Dealers Wholesale' ? 'dealers_wholesale' : 'vbk_wholesale');
            setTimeout(() => {
                if (typeof openTransactionModal === 'function') openTransactionModal(postId, src || 'VBK Wholesale');
            }, 120);
        }
        window.jumpToB2BReorder = jumpToB2BReorder;

        function findB2BMatchesForLowStocks() {
            if (!currentUser || !b2bStore) return [];
            const b = getStockBuckets();
            const needItems = [...(b.empty || []), ...(b.low || [])];
            if (!needItems.length) return [];
            const matches = [];
            needItems.forEach(stk => {
                const hit = findSingleB2BMatchForStock(stk);
                if (hit) matches.push({ stockItem: stk, b2bItem: hit });
            });
            return matches;
        }

        renderChatAiAlertsAndB2BRecs = function () {
            const matches = findB2BMatchesForLowStocks();
            const htmlCards = matches.length ? `
        <div class="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-emerald-500/15 to-indigo-500/15 border border-amber-300/40 space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-xs font-extrabold text-amber-200">🔥 Low Stock Available in B2B Market (${matches.length})</span>
            <span class="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/25 text-emerald-300 font-black">IN STOCK B2B</span>
          </div>
          ${matches.map(m => `
            <div class="p-2.5 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between gap-2 text-xs">
              <div class="min-w-0">
                <div class="font-extrabold text-white truncate">${admEscHtml(m.stockItem.name)} <span class="text-rose-300 font-bold">(Left: ${m.stockItem.stock})</span></div>
                <div class="text-[10.5px] text-emerald-300 truncate">B2B Match: <b>${admEscHtml(m.b2bItem.name)}</b> • ₹${m.b2bItem.price} (${m.b2bItem._src})</div>
              </div>
              <button type="button" onclick="openTransactionModal('${m.b2bItem.id}', '${m.b2bItem._src}')" class="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#fbf2d0] to-[#e5be5c] text-[#06070a] font-black text-[10px] shrink-0 shadow">Order B2B</button>
            </div>`).join('')}
        </div>` : '';

            ['b2bStockAlertsAndRecs', 'simLowStockB2BAlert', 'advLowStockB2BAlert'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.innerHTML = htmlCards;
            });
        };

        // --- 4. GST SETTINGS & CA FILING CSV/EXCEL EXPORT ---
        function saveGstAndUpiSettings() {
            currentUser.gstin = (document.getElementById('gstInInp')?.value || '').trim().toUpperCase();
            currentUser.gstPercent = Number(document.getElementById('gstPctSel')?.value || 0);
            const _upiInpVal = (document.getElementById('gstUpiInp')?.value || '').trim();
            if (_upiInpVal && !_upiInpVal.includes('@')) return alert('⚠️ UPI ID sariyaa podunga (e.g. myshop@okicici). Save aagala.');
            currentUser.shopUpiId = _upiInpVal;
            saveUser();
            alert('✅ GSTIN, GST Rate & Shop UPI ID saved!');
            openAdvTool('gst');
        }

        function exportCaGstCsvReport() {
            const sales = (currentUser && currentUser.sales) || [];
            if (!sales.length) return alert('No sales bills yet to export.');
            const defaultGst = Number(currentUser.gstPercent || 0);
            const rows = [['Bill ID', 'Date & Time', 'Payment Mode', 'Items', 'Taxable Value (INR)', 'CGST (INR)', 'SGST (INR)', 'Grand Total (INR)', 'Profit (INR)']];
            sales.forEach(s => {
                const gp = s.gstPct !== undefined ? s.gstPct : defaultGst;
                const taxVal = s.taxable !== undefined ? s.taxable : Number((s.total / (1 + gp / 100)).toFixed(2));
                const half = Number(((s.total - taxVal) / 2).toFixed(2));
                const itemStr = (s.items || []).map(i => `${i.name} x${i.qty}`).join('; ').replace(/,/g, ' ');
                rows.push([s.id, `"${s.time}"`, s.mode, `"${itemStr}"`, taxVal, half, half, s.total, s.profit || 0]);
            });
            const csv = rows.map(r => r.join(',')).join('\n');
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `VBK_CA_GST_Sales_${currentUser.shopName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
        }

        // --- 5. KADAN WHATSAPP + UPI AUTO-REMINDER ---
        function sendKadanWhatsAppReminder(id) {
            const k = (currentUser.kadan || []).find(x => x.id === id);
            if (!k) return;
            const ph = (k.phone || prompt(`Enter WhatsApp number for ${k.name}:`, '') || '').replace(/\D/g, '');
            if (ph && !k.phone) { k.phone = ph; saveUser(); }
            const upi = (currentUser.shopUpiId || '').trim();
            const msg = `Vanakkam ${k.name} 🙏,\nGentle reminder from *${currentUser.shopName || 'VBK Store'}*.\nPending Kadan Balance: *₹${k.amount}*${k.dueDate ? ` (Due: ${k.dueDate})` : ''}.${upi ? `\nYou can pay easily via UPI: *${upi}*` : ''}\nThank you!`;
            const base = ph.length >= 10 ? `https://wa.me/91${ph.slice(-10)}?text=` : `https://wa.me/?text=`;
            window.open(base + encodeURIComponent(msg), '_blank');
        }

        // --- 6. DAY-END CASH TALLY (Z-REPORT) ---
        function saveZReportSnapshot() {
            const openCash = Number(document.getElementById('zrOpeningCash')?.value || 0);
            const actualCash = Number(document.getElementById('zrActualCash')?.value || 0);
            const expected = Number(document.getElementById('zrExpectedHidden')?.value || 0);
            const diff = actualCash - expected;
            currentUser.zReports = currentUser.zReports || [];
            currentUser.zReports.unshift({
                id: Date.now(),
                date: new Date().toLocaleDateString('en-IN'),
                opening: openCash,
                expected,
                actual: actualCash,
                diff
            });
            saveUser();
            openAdvTool('zreport');
            alert(diff === 0 ? '✅ Cash Drawer Matched Perfectly!' : diff > 0 ? `ℹ️ Cash Excess by +₹${diff}` : `⚠️ Cash Short by ₹${Math.abs(diff)}`);
        }

        // --- 7. CUSTOM BARCODE STICKER GENERATOR (FOR LOOSE / NON-BARCODE ITEMS) ---
        /*VBK_CODE128_START*/
        // Real Code 128 (sets B + C) encoder: scanners can actually read this.
        // Width table: bar/space run widths per symbol value 0..106 (stop=106).
        const VBK_CODE128_WIDTHS = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 ' +
            '221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 ' +
            '221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 ' +
            '212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 ' +
            '231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 ' +
            '231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 ' +
            '314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 ' +
            '112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 ' +
            '111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 ' +
            '214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 ' +
            '114131 311141 411131 211412 211214 211232 2331112').split(' ');
        function vbkCode128Values(codeText) {
            const str = String(codeText == null ? '' : codeText).split('')
                .filter(ch => { const c = ch.charCodeAt(0); return c >= 32 && c <= 126; }).join('') || 'VBK';
            const values = [];
            let mode = null; // 'B' | 'C'
            let i = 0;
            while (i < str.length) {
                let digitRun = 0;
                while (i + digitRun < str.length && str[i + digitRun] >= '0' && str[i + digitRun] <= '9') digitRun++;
                if (digitRun >= 4) {
                    // Set C packs digit pairs; leave a trailing odd digit for set B.
                    const use = digitRun % 2 === 0 ? digitRun : digitRun - 1;
                    if (mode !== 'C') { values.push(mode === null ? 105 : 99); mode = 'C'; }
                    for (let j = 0; j < use; j += 2) values.push(Number(str.substr(i + j, 2)));
                    i += use;
                } else {
                    if (mode !== 'B') { values.push(mode === null ? 104 : 100); mode = 'B'; }
                    values.push(str.charCodeAt(i) - 32);
                    i++;
                }
            }
            let checksum = values[0];
            for (let k = 1; k < values.length; k++) checksum += values[k] * k;
            values.push(checksum % 103, 106); // checksum + stop
            return values;
        }
        function vbkCode128ModulePattern(codeText) {
            // '1' = bar module, '0' = space module, incl. 10-module quiet zones.
            let pattern = '0000000000';
            vbkCode128Values(codeText).forEach(v => {
                const widths = VBK_CODE128_WIDTHS[v];
                for (let k = 0; k < widths.length; k++) {
                    pattern += (k % 2 === 0 ? '1' : '0').repeat(Number(widths[k]));
                }
            });
            return pattern + '0000000000';
        }
        window.vbkCode128Values = vbkCode128Values;
        window.vbkCode128ModulePattern = vbkCode128ModulePattern;
        /*VBK_CODE128_END*/

        function generateCustomBarcodeSvg(codeText) {
            const str = String(codeText || 'VBK1001').trim() || 'VBK1001';
            const pattern = vbkCode128ModulePattern(str);
            const moduleW = 2, barH = 46, barY = 8;
            const width = pattern.length * moduleW;
            let bars = '';
            let runStart = -1;
            for (let x = 0; x <= pattern.length; x++) {
                if (pattern[x] === '1' && runStart < 0) runStart = x;
                if (pattern[x] !== '1' && runStart >= 0) {
                    bars += `<rect x="${runStart * moduleW}" y="${barY}" width="${(x - runStart) * moduleW}" height="${barH}" fill="#000"/>`;
                    runStart = -1;
                }
            }
            const esc = (typeof admEscHtml === 'function') ? admEscHtml(str)
                : str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="74" viewBox="0 0 ${width} 74" style="background:#fff;border-radius:8px;max-width:100%;height:auto;" role="img" aria-label="Barcode ${esc}">
        <rect width="100%" height="100%" fill="#ffffff"/>
        ${bars}
        <text x="50%" y="68" font-family="monospace" font-size="11" font-weight="800" fill="#000" text-anchor="middle">${esc}</text>
      </svg>`;
        }
        window.generateCustomBarcodeSvg = generateCustomBarcodeSvg;

        // Unique sticker code: never collides with an existing product barcode
        // (main list + branch lists), unlike the old last-6-digits-of-Date.now().
        function vbkGenerateUniqueBarcodeCode(excludeProductId) {
            const taken = new Set();
            const collect = (list) => (Array.isArray(list) ? list : []).forEach(p => {
                if (p && p.barcode && String(p.id) !== String(excludeProductId)) {
                    taken.add(String(p.barcode).trim().toUpperCase());
                }
            });
            if (typeof currentUser !== 'undefined' && currentUser) {
                collect(currentUser.products);
                (currentUser.branches || []).forEach(b => collect(b && b.products));
            }
            for (let attempt = 0; attempt < 200; attempt++) {
                window._vbkBarcodeSeq = ((window._vbkBarcodeSeq || 0) + 1) % 100000;
                const code = 'VBK' + Date.now().toString(36).toUpperCase().slice(-6) +
                    String(window._vbkBarcodeSeq).padStart(5, '0') +
                    String(Math.floor(Math.random() * 100)).padStart(2, '0');
                if (!taken.has(code)) return code;
            }
            return 'VBK' + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 1e6);
        }
        window.vbkGenerateUniqueBarcodeCode = vbkGenerateUniqueBarcodeCode;
        // Keep a product's existing barcode only if no OTHER product uses it.
        function vbkBarcodeForProduct(p) {
            if (p && p.barcode) {
                const code = String(p.barcode).trim();
                const dup = ((typeof currentUser !== 'undefined' && currentUser && currentUser.products) || [])
                    .some(x => x && String(x.id) !== String(p.id) &&
                        String(x.barcode || '').trim().toUpperCase() === code.toUpperCase());
                if (code && !dup) return code;
            }
            return vbkGenerateUniqueBarcodeCode(p ? p.id : null);
        }
        window.vbkBarcodeForProduct = vbkBarcodeForProduct;

        function createAndBindCustomBarcode() {
            const selPid = Number(document.getElementById('bcProdSel')?.value || 0);
            const customName = (document.getElementById('bcCustomName')?.value || '').trim();
            const customMrp = Number(document.getElementById('bcCustomMrp')?.value || 0);
            const p = (currentUser.products || []).find(x => x.id === selPid);
            const name = p ? p.name : customName;
            const mrp = p ? p.sell : customMrp;
            if (!name) return alert('Select a product or type item name!');
            const code = vbkBarcodeForProduct(p);
            if (p) { p.barcode = code; saveUser(); }
            const preview = document.getElementById('bcStickerPreview');
            if (preview) {
                preview.classList.remove('hidden');
                preview.innerHTML = `
          <div id="bcPrintCard" class="p-3 rounded-xl bg-white text-slate-950 text-center space-y-1 border-2 border-dashed border-slate-400">
            <div class="text-[10px] font-black uppercase tracking-wider">${admEscHtml(currentUser.shopName)}</div>
            <div class="text-xs font-extrabold">${admEscHtml(name)} — ₹${admEscHtml(mrp)}</div>
            <div class="flex justify-center">${generateCustomBarcodeSvg(code)}</div>
          </div>
          <button type="button" onclick="printBarcodeSticker()" class="w-full py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs mt-2">🖨️ Print Barcode Sticker</button>`;
            }
        }

        function printBarcodeSticker() {
            const card = document.getElementById('bcPrintCardRate') || document.getElementById('bcPrintCard');
            if (!card) return;
            const w = window.open('', '_blank', 'width=320,height=240');
            if (!w) return window.print();
            w.document.write('<html><body style="font-family:sans-serif;text-align:center;padding:12px;">' + card.innerHTML + '<scr' + 'ipt>window.onload=function(){window.print();}</scr' + 'ipt></bo' + 'dy></html>');
            w.document.close();
        }

        // --- 8. MULTI-SHOP / MULTI-BRANCH MANAGER ---
        function ensureBranchesInit() {
            if (!currentUser) return;
            if (!currentUser.branches || !currentUser.branches.length) {
                currentUser.branches = [{
                    id: 'main',
                    name: currentUser.shopName || 'Main Branch',
                    products: currentUser.products || [],
                    sales: currentUser.sales || [],
                    expenses: currentUser.expenses || [],
                    kadan: currentUser.kadan || []
                }];
                currentUser.activeBranchId = 'main';
                saveUser();
            }
        }

        function syncActiveBranchSnapshot() {
            ensureBranchesInit();
            const br = currentUser.branches.find(b => b.id === currentUser.activeBranchId) || currentUser.branches[0];
            if (!br) return;
            br.products = currentUser.products || [];
            br.sales = currentUser.sales || [];
            br.expenses = currentUser.expenses || [];
            br.kadan = currentUser.kadan || [];
        }

        function switchShopBranch(bid) {
            syncActiveBranchSnapshot();
            const target = currentUser.branches.find(b => b.id === bid);
            if (!target) return;
            currentUser.activeBranchId = target.id;
            currentUser.shopName = target.name;
            currentUser.products = target.products || [];
            currentUser.sales = target.sales || [];
            currentUser.expenses = target.expenses || [];
            currentUser.kadan = target.kadan || [];
            currentUser.cart = [];
            saveUser();
            document.getElementById('hdrShopName').textContent = currentUser.shopName;
            document.getElementById('drawerShopTitle').textContent = currentUser.shopName;
            renderAll();
            openAdvTool('branches');
        }

        function addNewShopBranch() {
            const bName = (document.getElementById('newBranchNameInp')?.value || '').trim();
            if (!bName) return alert('Enter new branch name (e.g. Anna Nagar Branch)');
            syncActiveBranchSnapshot();
            const nb = { id: 'BR-' + Date.now(), name: bName, products: [], sales: [], expenses: [], kadan: [] };
            currentUser.branches.push(nb);
            saveUser();
            switchShopBranch(nb.id);
        }

        // --- 9. 1-TAP FESTIVAL & OFFER POSTER MAKER ---
        function drawFestivalOfferPoster() {
            const cvs = document.getElementById('vbkPosterCanvas');
            if (!cvs) return;
            const ctx = cvs.getContext('2d');
            const theme = document.getElementById('posterThemeSel')?.value || 'pongal';
            const title = (document.getElementById('posterTitleInp')?.value || 'MEGA FESTIVAL OFFER!').trim();
            const offer = (document.getElementById('posterOfferInp')?.value || 'FLAT 20% OFF ON ALL GROCERIES').trim();
            const sub = (document.getElementById('posterSubInp')?.value || 'Fresh Stock • Best Wholesale Rates').trim();

            const palettes = {
                pongal: ['#7c2d12', '#ea580c', '#fde047', '🌾 HAPPY PONGAL SALE 🌾'],
                diwali: ['#1e1b4b', '#7e22ce', '#f5d78c', '🪔 HAPPY DIWALI DHAMAKA 🪔'],
                weekend: ['#064e3b', '#059669', '#fde047', '🔥 MEGA WEEKEND OFFER 🔥'],
                fresh: ['#0f172a', '#1d4ed8', '#6ee7b7', '✨ FRESH STOCK ARRIVED ✨']
            };
            const [c1, c2, accent, badge] = palettes[theme] || palettes.pongal;
            const g = ctx.createLinearGradient(0, 0, 540, 540);
            g.addColorStop(0, c1); g.addColorStop(1, c2);
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 540, 540);

            // Decorative border
            ctx.strokeStyle = accent; ctx.lineWidth = 6;
            ctx.strokeRect(18, 18, 504, 504);

            // Top Badge
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.beginPath(); ctx.roundRect(70, 46, 400, 44, 22); ctx.fill();
            ctx.fillStyle = accent; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(badge, 270, 74);

            // Shop Name
            ctx.fillStyle = '#ffffff'; ctx.font = '900 30px sans-serif';
            ctx.fillText((currentUser.shopName || 'VBK STORE').toUpperCase().slice(0, 22), 270, 146);

            // Main Headline
            ctx.fillStyle = accent; ctx.font = '900 34px sans-serif';
            ctx.fillText(title.slice(0, 24), 270, 232);

            // Offer Pill
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.roundRect(45, 270, 450, 92, 22); ctx.fill();
            ctx.fillStyle = '#0f172a'; ctx.font = '900 24px sans-serif';
            ctx.fillText(offer.slice(0, 30), 270, 324);

            // Subtitle
            ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 18px sans-serif';
            ctx.fillText(sub.slice(0, 38), 270, 412);

            // Footer Location
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.fillRect(21, 458, 498, 61);
            ctx.fillStyle = accent; ctx.font = 'bold 16px sans-serif';
            ctx.fillText(`📍 ${currentUser.place || 'Visit Our Store Today!'}`, 270, 495);
        }

        function downloadFestivalPoster() {
            const cvs = document.getElementById('vbkPosterCanvas');
            if (!cvs) return;
            const a = document.createElement('a');
            a.download = `VBK_Offer_Poster_${Date.now()}.png`;
            a.href = cvs.toDataURL('image/png');
            a.click();
        }

        // --- 10. HOOK ALL NEW COMMERCIAL TOOLS INTO openAdvTool ---
        const _origOpenAdvToolV34 = openAdvTool;
        openAdvTool = function (tool) {
            const panel = document.getElementById('advToolPanel');
            // Panel renders below the fold in the drawer: scroll it into view.
            setTimeout(() => { try { panel && panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (_) {} }, 80);
            if (tool === 'kadan') {
                activeAdvTool = 'kadan';
                const list = currentUser.kadan || [], total = list.reduce((s, x) => s + x.amount, 0);
                panel.innerHTML = `
          <div class="font-extrabold text-amber-200">📒 Kadan Kanakku (Total: ₹${total})</div>
          <div class="grid grid-cols-2 gap-1.5 text-xs">
            <input id="advKadanName2" type="text" placeholder="Customer Name *" class="px-2.5 py-1.5 rounded-lg border" />
            <input id="advKadanAmt2" type="number" placeholder="Amount ₹ *" class="px-2.5 py-1.5 rounded-lg border" />
            <input id="advKadanPhone" type="tel" placeholder="WhatsApp Phone (Opt)" class="px-2.5 py-1.5 rounded-lg border" />
            <input id="advKadanDue" type="date" class="px-2.5 py-1.5 rounded-lg border" />
          </div>
          <button type="button" onclick="addAdvKadanV34()" class="w-full py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-xs">+ Add Kadan Entry</button>
          <div class="max-h-40 overflow-y-auto divide-y divide-white/10">${list.map(k => `
            <div class="py-2 flex items-center justify-between gap-1.5 text-[11px]">
              <div class="min-w-0"><b>${admEscHtml(k.name)}</b> — <span class="text-amber-300 font-black">₹${k.amount}</span>${k.dueDate ? `<div class="text-[9px] text-slate-400">Due: ${k.dueDate}</div>` : ''}</div>
              <div class="flex gap-1 shrink-0">
                <button type="button" onclick="sendKadanWhatsAppReminder(${vbkIdArg(k.id)})" class="px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">📲 Remind</button>
                <button type="button" onclick="settleAdvKadan(${vbkIdArg(k.id)})" class="px-2 py-1 rounded-lg bg-white/10 text-white font-bold text-[10px]">Paid</button>
              </div>
            </div>`).join('') || '<div class="text-slate-400 py-2">No kadan entries.</div>'}</div>`;
                return;
            }

            if (tool === 'gst') {
                activeAdvTool = 'gst';
                panel.innerHTML = `
          <div class="font-extrabold text-emerald-300 text-sm">🧾 GST Invoice, UPI QR &amp; CA Export</div>
          <div class="space-y-2 text-xs">
            <input id="gstInInp" type="text" value="${currentUser.gstin || ''}" placeholder="Shop GSTIN (Optional, e.g. 33AABCU9603R1ZM)" class="w-full px-3 py-2 rounded-xl border font-mono uppercase" />
            <input id="gstUpiInp" type="text" value="${currentUser.shopUpiId || ''}" placeholder="Shop UPI ID for Dynamic QR (e.g. myshop@okicici)" class="w-full px-3 py-2 rounded-xl border font-mono" />
            <select id="gstPctSel" class="w-full px-3 py-2 rounded-xl border font-bold">
              <option value="0" ${Number(currentUser.gstPercent || 0) === 0 ? 'selected' : ''}>0% GST (Non-GST Bill)</option>
              <option value="5" ${Number(currentUser.gstPercent) === 5 ? 'selected' : ''}>5% GST (2.5% CGST + 2.5% SGST)</option>
              <option value="12" ${Number(currentUser.gstPercent) === 12 ? 'selected' : ''}>12% GST (6% CGST + 6% SGST)</option>
              <option value="18" ${Number(currentUser.gstPercent) === 18 ? 'selected' : ''}>18% GST (9% CGST + 9% SGST)</option>
            </select>
            <button type="button" onclick="saveGstAndUpiSettings()" class="w-full py-2 rounded-xl bg-emerald-500 text-slate-950 font-black">Save GST &amp; UPI Settings</button>
            <button type="button" onclick="exportCaGstCsvReport()" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#fbf2d0] to-[#e5be5c] text-[#06070a] font-black">⬇️ Export CA Filing Report (.CSV / Excel)</button>
          </div>`;
                return;
            }

            if (tool === 'zreport') {
                activeAdvTool = 'zreport';
                const m = getSalesMetricsForWindow(86400000);
                const cashSales = m.modes.Cash || 0;
                const upiSales = m.modes.UPI || 0;
                const cardSales = m.modes.Card || 0;
                const exp = m.totalExpenses || 0;
                const hist = currentUser.zReports || [];
                panel.innerHTML = `
          <div class="font-extrabold text-amber-200 text-sm">💵 Day-End Cash Tally (Z-Report)</div>
          <div class="grid grid-cols-2 gap-1.5 text-[11px]">
            <div class="p-2 rounded-xl bg-white/5">Cash Sales: <b class="text-emerald-300">₹${cashSales}</b></div>
            <div class="p-2 rounded-xl bg-white/5">UPI Sales: <b class="text-cyan-300">₹${upiSales}</b></div>
            <div class="p-2 rounded-xl bg-white/5">Card Sales: <b class="text-indigo-300">₹${cardSales}</b></div>
            <div class="p-2 rounded-xl bg-white/5">Expenses: <b class="text-rose-300">₹${exp}</b></div>
          </div>
          <div class="grid grid-cols-2 gap-1.5 text-xs">
            <input id="zrOpeningCash" oninput="const ex=(Number(this.value)||0)+${cashSales}-${exp};document.getElementById('zrExpectedLbl').textContent='₹'+ex;document.getElementById('zrExpectedHidden').value=ex;" type="number" placeholder="Opening Cash ₹" class="px-2.5 py-2 rounded-xl border" />
            <input id="zrActualCash" type="number" placeholder="Actual Cash in Box ₹" class="px-2.5 py-2 rounded-xl border font-bold" />
          </div>
          <input id="zrExpectedHidden" type="hidden" value="${cashSales - exp}" />
          <div class="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex justify-between text-xs font-extrabold">
            <span>Expected Cash in Box:</span><span id="zrExpectedLbl" class="text-emerald-300">₹${cashSales - exp}</span>
          </div>
          <button type="button" onclick="saveZReportSnapshot()" class="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs">✓ Close Day &amp; Save Z-Report</button>
          <div class="max-h-24 overflow-y-auto space-y-1 text-[10px]">${hist.map(z => `<div class="p-1.5 rounded-lg bg-white/5 flex justify-between"><span>${admEscHtml(z.date)} • Box: ₹${z.actual}</span><span class="${z.diff === 0 ? 'text-emerald-300' : z.diff > 0 ? 'text-cyan-300' : 'text-rose-300'} font-bold">${z.diff === 0 ? 'Matched ✓' : z.diff > 0 ? '+₹' + z.diff : '-₹' + Math.abs(z.diff)}</span></div>`).join('')}</div>`;
                return;
            }

            if (tool === 'barcode_gen') {
                activeAdvTool = 'barcode_gen';
                panel.innerHTML = `
          <div class="font-black text-[#fff1be] text-base">🏷️ Barcode Sticker Maker</div>
          <div class="text-xs text-slate-300 font-semibold">Product select pannunga, illa name + MRP type panni sticker generate pannunga.</div>
          <select id="bcProdSel" class="w-full px-3 py-3 rounded-xl border text-[13px] font-bold min-h-[48px]">
            <option value="">-- Pick Stock Item (or type below) --</option>
            ${(currentUser.products || []).map(p => `<option value="${p.id}">${admEscHtml(p.name)} (₹${p.sell})</option>`).join('')}
          </select>
          <div class="grid gap-2 text-[13px]" style="grid-template-columns:2fr 1fr">
            <input id="bcCustomName" type="text" placeholder="Product Name (e.g. Tomato 1kg)" class="px-3 py-3 rounded-xl border min-h-[48px] w-full" />
            <input id="bcCustomMrp" type="number" placeholder="MRP ₹" class="px-3 py-3 rounded-xl border min-h-[48px] w-full" />
          </div>
          <button type="button" onclick="createAndBindCustomBarcode()" class="w-full py-3 rounded-xl bg-gradient-to-r from-[#fff1be] to-[#e5c168] text-[#06090e] font-black text-[13px] min-h-[48px]">🏷️ Generate Barcode Sticker</button>
          <div id="bcStickerPreview" class="hidden pt-1"></div>`;
                return;
            }

            if (tool === 'branches') {
                activeAdvTool = 'branches';
                syncActiveBranchSnapshot();
                const totalAllRev = currentUser.branches.reduce((s, b) => s + (b.sales || []).reduce((a, x) => a + (x.total || 0), 0), 0);
                panel.innerHTML = `
          <div class="flex items-center justify-between"><span class="font-extrabold text-cyan-200 text-sm">🏪 Multi-Branch Manager</span><span class="text-[10px] font-black text-emerald-300">All: ₹${totalAllRev}</span></div>
          <div class="space-y-1.5">${currentUser.branches.map(b => {
                    const active = b.id === currentUser.activeBranchId;
                    const bSales = (b.sales || []).reduce((a, x) => a + (x.total || 0), 0);
                    return `<button type="button" onclick="switchShopBranch('${b.id}')" class="w-full p-2.5 rounded-xl border flex justify-between items-center text-left text-xs ${active ? 'border-amber-300 bg-amber-400/15' : 'border-white/10 bg-white/5'}">
              <div><div class="font-extrabold">${admEscHtml(b.name)}</div><div class="text-[10px] text-slate-400">${(b.products || []).length} items • Sales: ₹${bSales}</div></div>
              <span class="text-[10px] font-black ${active ? 'text-amber-300' : 'text-slate-400'}">${active ? '✓ Active' : 'Switch'}</span>
            </button>`;
                }).join('')}</div>
          <div class="flex gap-1.5 pt-1">
            <input id="newBranchNameInp" type="text" placeholder="New Branch Name..." class="flex-1 px-2.5 py-2 rounded-xl border text-xs" />
            <button type="button" onclick="addNewShopBranch()" class="px-3.5 py-2 rounded-xl bg-cyan-400 text-slate-950 font-black text-xs">+ Add</button>
          </div>`;
                return;
            }

            if (tool === 'poster') {
                activeAdvTool = 'poster';
                panel.innerHTML = `
          <div class="font-extrabold text-pink-200 text-sm">🎨 1-Tap Festival &amp; Offer Poster</div>
          <div class="space-y-1.5 text-xs">
            <select id="posterThemeSel" onchange="drawFestivalOfferPoster()" class="w-full px-3 py-2 rounded-xl border font-bold">
              <option value="pongal">🌾 Pongal Special</option>
              <option value="diwali">🪔 Diwali Dhamaka</option>
              <option value="weekend">🔥 Weekend Mega Sale</option>
              <option value="fresh">✨ Fresh Stock Arrival</option>
            </select>
            <input id="posterTitleInp" oninput="drawFestivalOfferPoster()" value="MEGA FESTIVAL OFFER!" placeholder="Headline" class="w-full px-3 py-1.5 rounded-xl border" />
            <input id="posterOfferInp" oninput="drawFestivalOfferPoster()" value="UP TO 20% OFF TODAY" placeholder="Main Offer" class="w-full px-3 py-1.5 rounded-xl border" />
            <input id="posterSubInp" oninput="drawFestivalOfferPoster()" value="Fresh Quality • Lowest Price" placeholder="Subtitle" class="w-full px-3 py-1.5 rounded-xl border" />
          </div>
          <canvas id="vbkPosterCanvas" width="540" height="540" class="w-full rounded-2xl border border-amber-300/35 shadow-lg"></canvas>
          <button type="button" onclick="downloadFestivalPoster()" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#fbf2d0] to-[#e5be5c] text-[#06070a] font-black text-xs">⬇️ Download Poster (.PNG) for WhatsApp Status</button>`;
                setTimeout(drawFestivalOfferPoster, 40);
                return;
            }

            _origOpenAdvToolV34(tool);
        };

        function addAdvKadanV34() {
            const n = (document.getElementById('advKadanName2')?.value || '').trim();
            const a = Number(document.getElementById('advKadanAmt2')?.value || 0);
            const ph = (document.getElementById('advKadanPhone')?.value || '').trim();
            const due = document.getElementById('advKadanDue')?.value || '';
            if (!n || !a) return alert('Enter Customer Name and Amount');
            currentUser.kadan = currentUser.kadan || [];
            currentUser.kadan.unshift({ id: Date.now(), name: n, amount: a, phone: ph, dueDate: due });
            saveUser();
            openAdvTool('kadan');
        }
    