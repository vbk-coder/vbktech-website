
        (function () {
            'use strict';
            const esc = (s) => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
            const todayKey = () => new Date().toISOString().slice(0, 10);
            const ensureArr = (obj, k) => { if (!Array.isArray(obj[k])) obj[k] = []; return obj[k]; };
            const persist = () => {
                try { if (typeof saveUser === 'function') saveUser(); } catch (_) { }
                try { if (typeof renderAll === 'function') renderAll(); } catch (_) { }
            };

            // -----------------------------------------------------------------
            // A7: BARCODE LOW-LIGHT AUTO-BOOST + SCAN SOUND PICKER
            // -----------------------------------------------------------------
            window._vbkBcSoundMode = (() => { try { return localStorage.getItem('vbk_bc_sound_mode') || 'beep'; } catch (_) { return 'beep'; } })();
            window._vbkBcLowLight = false;
            window.toggleVbkBarcodeLowLight = function (force) {
                window._vbkBcLowLight = typeof force === 'boolean' ? force : !window._vbkBcLowLight;
                const vid = document.getElementById('vbkBarcodeVideo');
                const btn = document.getElementById('btnBcLowLightBoost');
                if (vid) vid.style.filter = window._vbkBcLowLight ? 'contrast(1.65) brightness(1.38) saturate(0.2)' : '';
                if (btn) {
                    btn.className = window._vbkBcLowLight
                        ? 'px-2 py-1.5 rounded-xl bg-amber-300 text-slate-950 font-black text-[10.5px] whitespace-nowrap shrink-0 shadow'
                        : 'px-2 py-1.5 rounded-xl bg-white/10 hover:bg-amber-400/25 border border-amber-300/35 text-amber-200 text-[10.5px] font-bold whitespace-nowrap shrink-0';
                    btn.textContent = window._vbkBcLowLight ? '☀️ Boost ON' : '🌙 Boost';
                }
                return window._vbkBcLowLight;
            };
            window.setVbkBarcodeSoundMode = function (mode) {
                const clean = ['beep', 'supermarket', 'vibrate', 'mute'].includes(mode) ? mode : 'beep';
                window._vbkBcSoundMode = clean;
                try { localStorage.setItem('vbk_bc_sound_mode', clean); } catch (_) { }
                const sel = document.getElementById('vbkBcSoundSelect');
                if (sel && sel.value !== clean) sel.value = clean;
                window.playVbkBarcodeScanCue();
            };
            window.playVbkBarcodeScanCue = function () {
                const mode = window._vbkBcSoundMode || 'beep';
                if (mode === 'mute') return;
                if (mode === 'vibrate') { try { navigator.vibrate?.([70, 30, 50]); } catch (_) { } return; }
                try {
                    const AC = window.AudioContext || window.webkitAudioContext;
                    if (!AC) return;
                    const ctx = window._vbkBeepCtx || (window._vbkBeepCtx = new AC());
                    if (ctx.state === 'suspended') ctx.resume().catch(() => { });
                    const osc = ctx.createOscillator(), gain = ctx.createGain();
                    osc.connect(gain); gain.connect(ctx.destination);
                    if (mode === 'supermarket') {
                        osc.type = 'square'; osc.frequency.setValueAtTime(2400, ctx.currentTime);
                        gain.gain.setValueAtTime(0.09, ctx.currentTime);
                        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
                        osc.start(); osc.stop(ctx.currentTime + 0.095);
                    } else {
                        osc.type = 'sine'; osc.frequency.setValueAtTime(1040, ctx.currentTime);
                        gain.gain.setValueAtTime(0.11, ctx.currentTime);
                        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
                        osc.start(); osc.stop(ctx.currentTime + 0.13);
                    }
                } catch (_) { }
            };
            setTimeout(() => {
                const sel = document.getElementById('vbkBcSoundSelect');
                if (sel) sel.value = window._vbkBcSoundMode || 'beep';
            }, 300);

            // -----------------------------------------------------------------
            // A3: UNKNOWN BARCODE -> INSTANT PRODUCT LOOKUP + 1-TAP SAVE
            // -----------------------------------------------------------------
            window.vbkLookupUnknownBarcode = async function (rawCode) {
                const code = String(rawCode || '').replace(/[^\dA-Za-z-]/g, '').trim();
                const card = document.getElementById('vbkBcLookupCard');
                if (!code || !card) return null;
                card.classList.remove('hidden');
                card.innerHTML = `<div class="text-cyan-200 font-bold">🔍 Looking up barcode <b class="font-mono">${esc(code)}</b>...</div>`;
                let foundName = '', foundBrand = '', foundQty = '';
                if (navigator.onLine) {
                    try {
                        const ctrl = new AbortController();
                        const t = setTimeout(() => ctrl.abort(), 4500);
                        const res = await fetch(`https://world.openfoodfacts.org/api/v0/product/${encodeURIComponent(code)}.json`, { signal: ctrl.signal });
                        clearTimeout(t);
                        if (res.ok) {
                            const j = await res.json();
                            if (j && j.status === 1 && j.product) {
                                foundName = String(j.product.product_name || j.product.generic_name || '').trim();
                                foundBrand = String(j.product.brands || '').split(',')[0].trim();
                                foundQty = String(j.product.quantity || '').trim();
                            }
                        }
                    } catch (_) { }
                }
                const suggestedName = [foundBrand, foundName, foundQty].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
                const srcTag = suggestedName ? '🌐 Found Online!' : '📦 Offline / New Item — Enter Name & Rate';
                card.innerHTML = `<div class="flex items-center justify-between gap-2"><span class="text-[10.5px] font-black text-emerald-300">${srcTag}</span><button type="button" onclick="document.getElementById('vbkBcLookupCard').classList.add('hidden')" class="px-1.5 py-0.5 rounded bg-white/10 text-[10px]">✕</button></div>
                    <div class="grid grid-cols-12 gap-1.5">
                        <input id="bcLkpName" value="${esc(suggestedName)}" placeholder="Product Name *" class="col-span-6 px-2 py-1.5 rounded-lg bg-black/60 border border-white/20 text-white font-bold text-[11px]" />
                        <input id="bcLkpSell" type="number" min="1" step="any" placeholder="Sell ₹ *" class="col-span-3 px-2 py-1.5 rounded-lg bg-black/60 border border-amber-300/45 text-amber-200 font-black text-[11px]" />
                        <input id="bcLkpStock" type="number" min="1" step="1" value="10" placeholder="Qty" class="col-span-3 px-2 py-1.5 rounded-lg bg-black/60 border border-white/20 text-white font-bold text-[11px]" />
                    </div>
                    <button type="button" onclick="vbkSaveLookupBarcodeItem('${esc(code)}')" class="w-full py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 font-black text-xs">✓ 1-Tap Save to Stock + Add to Cart</button>`;
                return { code, name: suggestedName };
            };
            window.vbkSaveLookupBarcodeItem = function (code) {
                if (!window.currentUser) return false;
                const nm = String(document.getElementById('bcLkpName')?.value || '').trim();
                const sell = Number(document.getElementById('bcLkpSell')?.value || 0);
                const stk = Math.max(1, Number(document.getElementById('bcLkpStock')?.value || 10));
                if (!nm || !Number.isFinite(sell) || sell <= 0) { alert('Enter product name and sell price ₹.'); return false; }
                const prods = ensureArr(currentUser, 'products');
                const prod = { id: 'BC-' + Date.now(), name: nm, sell, buy: Math.round(sell * 0.8), stock: stk, unit: 'pcs', barcode: String(code) };
                prods.push(prod);
                if (typeof addToCart === 'function') addToCart(prod.id, 1);
                persist();
                window.playVbkBarcodeScanCue();
                document.getElementById('vbkBcLookupCard')?.classList.add('hidden');
                const banner = document.getElementById('barcodeDetectedBanner');
                if (banner) { banner.classList.remove('hidden'); banner.innerHTML = `✅ Saved &amp; Added <b>${esc(nm)}</b> (${esc(code)}) ₹${sell}`; }
                if (typeof window.updateBarcodeTopBarV61 === 'function') window.updateBarcodeTopBarV61(`✅ +1 ${nm} (₹${sell})`);
                return prod;
            };

            // -----------------------------------------------------------------
            // C2: PHOTO AI BLURRY / DAMAGED PACKET MANUAL PICK STRIP
            // -----------------------------------------------------------------
            window.togglePhotoSimilarStrip = function (force) {
                const w = document.getElementById('fsPbSimilarStripWrapV73');
                if (!w) return;
                const open = typeof force === 'boolean' ? force : w.classList.contains('hidden');
                w.classList.toggle('hidden', !open);
                if (open) window.vbkRenderPhotoSimilarStrip(document.getElementById('fsPbSimilarSearchInp')?.value || '');
            };
            window.vbkRenderPhotoSimilarStrip = function (queryHint) {
                const host = document.getElementById('fsPbSimilarStripCards');
                if (!host || !window.currentUser) return [];
                const q = String(queryHint || '').trim().toLowerCase();
                const prods = (currentUser.products || []).slice();
                const scored = prods.map(p => {
                    const nm = String(p.name || '').toLowerCase();
                    let s = 0;
                    if (!q) s = Number(p.stock || 0) > 0 ? 1 : 0.2;
                    else if (nm.trim().startsWith(q)) s = 5;
                    else if (nm.split(/[^\p{L}\p{N}]+/u).some(w => w.startsWith(q))) s = 4;
                    else if (nm.includes(q)) s = 2;
                    else q.split(/\s+/).forEach(tok => { if (tok.length >= 2 && nm.includes(tok)) s += 0.8; });
                    return { p, s };
                }).filter(x => !q || x.s > 0).sort((a, b) => b.s - a.s).slice(0, 6);
                host.innerHTML = scored.length
                    ? scored.map(({ p }) => `<button type="button" onclick="addToCart('${esc(p.id)}',1); if(typeof playQuickAddBeep==='function') playQuickAddBeep();" class="shrink-0 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-emerald-500/30 border border-cyan-300/35 text-left flex items-center gap-1.5">
                        ${p.img ? `<img src="${esc(p.img)}" class="w-7 h-7 rounded-lg object-cover shrink-0" />` : `<span class="w-7 h-7 rounded-lg bg-cyan-500/20 flex items-center justify-center text-xs">📦</span>`}
                        <span class="min-w-0"><span class="block text-[10.5px] font-black text-white truncate max-w-[100px]">${esc(p.name)}</span><span class="block text-[9.5px] text-emerald-300 font-bold">₹${Number(p.sell || p.ratePerKg || 0)}</span></span>
                    </button>`).join('')
                    : `<span class="text-[10px] text-slate-400">No matching stock items.</span>`;
                return scored.map(x => x.p);
            };

            // -----------------------------------------------------------------
            // UNIFIED 11-TAB GROWTH & OPS SUITE MODAL
            // -----------------------------------------------------------------
            const OPS_TABS = [
                { id: 'loyalty', label: '🎁 Loyalty Points' },
                { id: 'returns', label: '↩️ Returns' },
                { id: 'bill2stock', label: '📸 Bill-to-Stock' },
                { id: 'preorders', label: '🎂 Pre-Bookings' },
                { id: 'catalogue', label: '📲 WA Catalogue' },
                { id: 'delivery', label: '🛵 Delivery' },
                { id: 'warranty', label: '🛡️ Warranty' },
                { id: 'repack', label: '📦 Re-pack' },
                { id: 'zerosale', label: '🐢 Zero-Sale' },
                { id: 'peak', label: '🔥 Peak Hours' },
                { id: 'godown', label: '🏢 Godown Shift' },
                { id: 'checklist', label: '🌙 Night Check' }
            ];
            let activeOpsTab = 'loyalty';
            window.openVsmartOpsSuite = function (tabId) {
                activeOpsTab = OPS_TABS.some(t => t.id === tabId) ? tabId : 'loyalty';
                document.getElementById('vsmartOpsSuiteModal')?.classList.remove('hidden');
                window.renderVsmartOpsSuite();
            };
            window.closeVsmartOpsSuite = function () {
                document.getElementById('vsmartOpsSuiteModal')?.classList.add('hidden');
            };
            window.renderVsmartOpsSuite = function () {
                const strip = document.getElementById('vsmartOpsTabStrip');
                const body = document.getElementById('vsmartOpsBody');
                if (!strip || !body || !window.currentUser) return;
                strip.innerHTML = OPS_TABS.map(t => `<button type="button" data-ops-tab="${t.id}" onclick="openVsmartOpsSuite('${t.id}')" class="w-full px-2 py-2 rounded-xl text-center leading-tight transition ${t.id === activeOpsTab ? 'bg-amber-300 text-slate-950 shadow font-black' : 'bg-white/10 text-slate-200 hover:bg-white/20'}">${t.label}</button>`).join('');
                const fn = TAB_RENDERERS[activeOpsTab];
                body.innerHTML = fn ? fn() : '';
            };

            const TAB_RENDERERS = {
                // B2: Customer Loyalty Points (Return Product removed per user request — use Cancel / Not Paid on bills!)
                loyalty: () => {
                    const custs = ensureArr(currentUser, 'loyaltyCustomers');
                    return `<div class="p-3 rounded-2xl bg-white/[0.04] border border-emerald-400/30 space-y-2">
                        <div class="font-black text-emerald-300 text-xs">⭐ Customer Loyalty Points (₹100 = 1 Pt)</div>
                        <div class="grid grid-cols-3 gap-1.5">
                            <input id="opsLoyPhone" placeholder="Phone *" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold" />
                            <input id="opsLoyName" placeholder="Name" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold" />
                            <input id="opsLoyAmt" type="number" placeholder="Bill ₹" class="px-2 py-1.5 rounded-lg bg-black/60 border border-amber-300/35 text-amber-200 font-black" />
                        </div>
                        <button type="button" onclick="opsAddLoyaltyPoints()" class="w-full py-2 rounded-xl bg-emerald-400 text-slate-950 font-black text-xs">+ Earn Points from Bill</button>
                        <div class="space-y-1 max-h-60 overflow-y-auto">${custs.length ? custs.map((c, i) => `<div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-black/40 border border-white/10"><span><b>${esc(c.name || c.phone)}</b> <span class="text-slate-400">${esc(c.phone)}</span></span><span class="flex items-center gap-1.5"><b class="text-amber-300">${c.pts} pts</b><button type="button" onclick="opsRedeemLoyalty(${i})" class="px-2 py-0.5 rounded-lg bg-amber-300 text-slate-950 font-black text-[10px]">Redeem</button></span></div>`).join('') : '<div class="text-slate-400 text-center py-3">No loyalty members yet.</div>'}</div>
                    </div>`;
                },
                // B2b: Dedicated Return Products Section (kept separate from #receiptModal bills so receipts stay clean!)
                returns: () => {
                    const rets = ensureArr(currentUser, 'returnsLog');
                    const prods = currentUser.products || [];
                    return `<div class="p-3 rounded-2xl bg-white/[0.04] border border-rose-400/35 space-y-2.5">
                        <div class="font-black text-rose-300 text-xs">↩️ Return Products / Credit Note (Auto Stock Restore)</div>
                        <p class="text-[11px] text-slate-300">Note: Bill receipts have <b>Cancel / Not Paid</b> + <b>Done / Paid</b> only. Use this dedicated section to record customer product returns &amp; restore stock.</p>
                        <div class="grid grid-cols-1 sm:grid-cols-12 gap-1.5">
                            <select id="opsRetProd" class="sm:col-span-6 px-2.5 py-2 rounded-lg bg-black/60 border border-white/15 font-bold">${prods.map(p => `<option value="${esc(p.id)}">${esc(p.name)} (₹${Number(p.sell || p.ratePerKg || 0)})</option>`).join('')}</select>
                            <input id="opsRetQty" type="number" min="0.1" step="any" value="1" placeholder="Qty" class="sm:col-span-2 px-2 py-2 rounded-lg bg-black/60 border border-white/15 text-center font-bold" />
                            <input id="opsRetReason" placeholder="Reason (damaged / exchange)" class="sm:col-span-4 px-2.5 py-2 rounded-lg bg-black/60 border border-white/15 font-bold" />
                        </div>
                        <button type="button" onclick="opsProcessReturn()" class="w-full py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black text-xs">↩️ Save Return &amp; Restore Stock</button>
                        <div class="space-y-1.5 max-h-60 overflow-y-auto">${rets.length ? rets.slice(0, 30).map(r => `<div class="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-black/45 border border-white/10"><span><b>${esc(r.name)}</b> ×${r.qty} <span class="text-slate-400">(${esc(r.reason || 'Return')}) • ${esc(r.date || '')}</span></span><b class="text-rose-300">-₹${r.refund}</b></div>`).join('') : '<div class="text-slate-400 text-center py-3">No product returns logged yet.</div>'}</div>
                    </div>`;
                },
                // C1: Photo Bill-to-Stock
                bill2stock: () => {
                    const draft = window._opsBill2StockRows || '';
                    return `<div class="p-3 rounded-2xl bg-white/[0.04] border border-amber-300/35 space-y-2.5">
                        <div class="font-black text-amber-200 text-xs">📸 Photo Bill-to-Stock (Wholesaler Paper Bill Scanner)</div>
                        <p class="text-[11px] text-slate-300">Upload or snap a distributor paper bill. OCR reads lines automatically — review/edit as <code>Item, Qty, BuyRate</code> and import all to Stock in 1 tap!</p>
                        <div class="flex flex-wrap items-center gap-2">
                            <label class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#fff4cc] to-amber-300 text-slate-950 font-black cursor-pointer">📷 Upload / Snap Bill Photo<input type="file" accept="image/*" capture="environment" onchange="opsOcrPurchaseBill(event)" class="hidden" /></label>
                            <span id="opsOcrStatus" class="text-[11px] text-teal-200 font-bold">Ready for bill photo or manual paste.</span>
                        </div>
                        <textarea id="opsB2sText" rows="5" placeholder="Sugar, 20, 38&#10;Milk, 30, 26&#10;Soap, 15, 22" class="w-full p-2.5 rounded-xl bg-black/60 border border-white/15 font-mono text-[11px] text-emerald-200">${esc(draft)}</textarea>
                        <button type="button" onclick="opsImportBill2Stock()" class="w-full py-2.5 rounded-xl bg-emerald-400 text-slate-950 font-black text-xs">✓ Import All Rows into Stock</button>
                    </div>`;
                },
                // C7: Advance / Pre-Booking Orders
                preorders: () => {
                    const list = ensureArr(currentUser, 'preOrders');
                    return `<div class="p-3 rounded-2xl bg-white/[0.04] border border-pink-400/35 space-y-2.5">
                        <div class="font-black text-pink-200 text-xs">🎂 Advance / Pre-Booking Orders (Cake / Festival / Bulk)</div>
                        <div class="grid grid-cols-2 sm:grid-cols-6 gap-1.5">
                            <input id="poPreCust" placeholder="Customer *" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold" />
                            <input id="poPhone" placeholder="Phone" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold" />
                            <input id="poItem" placeholder="Order Item *" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold" />
                            <input id="poPreTotal" type="number" placeholder="Total ₹" class="px-2 py-1.5 rounded-lg bg-black/60 border border-amber-300/35 font-black text-amber-200" />
                            <input id="poPreAdv" type="number" placeholder="Advance ₹" class="px-2 py-1.5 rounded-lg bg-black/60 border border-emerald-400/35 font-black text-emerald-200" />
                            <input id="poPreDate" type="date" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold" />
                        </div>
                        <button type="button" onclick="opsAddPreOrder()" class="w-full py-2 rounded-xl bg-pink-400 text-slate-950 font-black text-xs">+ Save Pre-Booking</button>
                        <div class="space-y-1.5 max-h-60 overflow-y-auto">${list.length ? list.map((o, i) => `<div class="p-2.5 rounded-xl bg-black/45 border border-white/10 flex flex-wrap items-center justify-between gap-2"><div><b>${esc(o.cust)}</b> (${esc(o.phone || '—')}) — ${esc(o.item)} <div class="text-[10px] text-slate-400">Due: ${esc(o.date || 'TBD')} • Total ₹${o.total} • Adv ₹${o.advance} • <b class="text-amber-300">Balance ₹${Math.max(0, o.total - o.advance)}</b></div></div><div class="flex gap-1">${o.delivered ? '<span class="px-2 py-0.5 rounded-full bg-emerald-500/25 text-emerald-300 font-black text-[10px]">✓ Delivered</span>' : `<button type="button" onclick="opsMarkPreOrderDone(${i})" class="px-2.5 py-1 rounded-lg bg-emerald-400 text-slate-950 font-black text-[10px]">Mark Delivered</button>`}</div></div>`).join('') : '<div class="text-slate-400 text-center py-3">No pre-bookings yet.</div>'}</div>
                    </div>`;
                },
                // C9: WhatsApp Mini-Storefront / Digital Catalogue
                catalogue: () => {
                    const txt = window.opsBuildWaCatalogueText();
                    return `<div class="p-3 rounded-2xl bg-white/[0.04] border border-emerald-400/35 space-y-2.5">
                        <div class="font-black text-emerald-300 text-xs">📲 WhatsApp Mini-Storefront / Digital Catalogue</div>
                        <textarea id="opsWaCatTxt" rows="9" class="w-full p-2.5 rounded-xl bg-black/60 border border-white/15 font-mono text-[11px] text-emerald-100">${esc(txt)}</textarea>
                        <div class="grid grid-cols-2 gap-2">
                            <button type="button" onclick="opsCopyWaCatalogue()" class="py-2 rounded-xl bg-white/15 border border-white/25 font-black text-xs">📋 Copy Catalogue</button>
                            <button type="button" onclick="opsShareWaCatalogue()" class="py-2 rounded-xl bg-emerald-400 text-slate-950 font-black text-xs">📲 Share on WhatsApp</button>
                        </div>
                    </div>`;
                },
                // D1: Home Delivery & Rider Tracker
                delivery: () => {
                    const list = ensureArr(currentUser, 'deliveries');
                    return `<div class="p-3 rounded-2xl bg-white/[0.04] border border-cyan-400/35 space-y-2.5">
                        <div class="font-black text-cyan-200 text-xs">🛵 Home Delivery &amp; Rider Tracker</div>
                        <div class="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                            <input id="dlCust" placeholder="Customer *" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold" />
                            <input id="dlPhone" placeholder="Phone *" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold" />
                            <input id="dlAddr" placeholder="Address *" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold" />
                            <input id="dlAmt" type="number" placeholder="Amt ₹" class="px-2 py-1.5 rounded-lg bg-black/60 border border-amber-300/35 text-amber-200 font-black" />
                            <select id="dlPay" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold"><option>COD</option><option>UPI Paid</option></select>
                        </div>
                        <button type="button" onclick="opsAddDelivery()" class="w-full py-2 rounded-xl bg-cyan-400 text-slate-950 font-black text-xs">+ Add Delivery Order</button>
                        <div class="space-y-1.5 max-h-60 overflow-y-auto">${list.length ? list.map((d, i) => `<div class="p-2.5 rounded-xl bg-black/45 border border-white/10 flex flex-wrap items-center justify-between gap-2"><div><b>${esc(d.cust)}</b> • ${esc(d.phone)} <div class="text-[10px] text-slate-400">${esc(d.addr)} • ₹${d.amt} (${esc(d.pay)})</div></div><button type="button" onclick="opsCycleDeliveryStatus(${i})" class="px-2.5 py-1 rounded-lg font-black text-[10px] ${d.status === 'Delivered' ? 'bg-emerald-500 text-slate-950' : (d.status === 'Out' ? 'bg-amber-300 text-slate-950' : 'bg-indigo-400 text-slate-950')}">${esc(d.status)}</button></div>`).join('') : '<div class="text-slate-400 text-center py-3">No home deliveries queued.</div>'}</div>
                    </div>`;
                },
                // D2: Digital Guarantee / Warranty Slip
                warranty: () => {
                    const list = ensureArr(currentUser, 'warranties');
                    return `<div class="p-3 rounded-2xl bg-white/[0.04] border border-indigo-400/35 space-y-2.5">
                        <div class="font-black text-indigo-200 text-xs">🛡️ Digital Guarantee / Warranty Slips</div>
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                            <input id="wrProd" placeholder="Product *" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold" />
                            <input id="wrSerial" placeholder="Serial No *" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-mono font-bold" />
                            <input id="wrCust" placeholder="Customer / Phone *" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold" />
                            <select id="wrMonths" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold"><option value="6">6 Months</option><option value="12" selected>1 Year</option><option value="24">2 Years</option></select>
                        </div>
                        <button type="button" onclick="opsAddWarranty()" class="w-full py-2 rounded-xl bg-indigo-400 text-slate-950 font-black text-xs">+ Issue Warranty Slip</button>
                        <div class="space-y-1.5 max-h-60 overflow-y-auto">${list.length ? list.map(w => `<div class="p-2.5 rounded-xl bg-black/45 border border-white/10 flex items-center justify-between gap-2"><div><b>${esc(w.prod)}</b> <span class="font-mono text-cyan-200">[${esc(w.serial)}]</span><div class="text-[10px] text-slate-400">${esc(w.cust)} • Sold: ${esc(w.start)}</div></div><span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-black text-[10px]">Valid till ${esc(w.end)}</span></div>`).join('') : '<div class="text-slate-400 text-center py-3">No warranty slips issued yet.</div>'}</div>
                    </div>`;
                },
                // D5: Re-pack / Bulk-to-Retail Splitter
                repack: () => {
                    const prods = currentUser.products || [];
                    return `<div class="p-3 rounded-2xl bg-white/[0.04] border border-amber-300/35 space-y-2.5">
                        <div class="font-black text-amber-200 text-xs">📦 Re-pack / Bulk-to-Retail Splitter (e.g. 50 kg → 100 × 500g)</div>
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                            <select id="rpSrcProd" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold">${prods.map(p => `<option value="${esc(p.id)}">${esc(p.name)} (Stk: ${Number(p.stock || 0)})</option>`).join('')}</select>
                            <input id="rpBulkQty" type="number" min="0.1" step="any" value="10" placeholder="Bulk qty used" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold" />
                            <input id="rpPackCount" type="number" min="1" step="1" value="20" placeholder="Packs created" class="px-2 py-1.5 rounded-lg bg-black/60 border border-emerald-400/35 font-bold text-emerald-200" />
                            <input id="rpNewName" placeholder="Retail Name (e.g. Rice 500g)" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold" />
                        </div>
                        <button type="button" onclick="opsRunRepackSplit()" class="w-full py-2.5 rounded-xl bg-amber-300 text-slate-950 font-black text-xs">⚡ Split Bulk → Create Retail Stock</button>
                    </div>`;
                },
                // D7: Zero-Sale Alert (30+ days no sale)
                zerosale: () => {
                    const dead = window.opsGetZeroSaleItems();
                    return `<div class="p-3 rounded-2xl bg-white/[0.04] border border-orange-400/35 space-y-2">
                        <div class="font-black text-orange-200 text-xs">🐢 Zero-Sale Alert (${dead.length} items with 0 sales in 30 days)</div>
                        <div class="space-y-1.5 max-h-72 overflow-y-auto">${dead.length ? dead.map(p => `<div class="p-2 rounded-xl bg-black/45 border border-white/10 flex items-center justify-between gap-2"><div><b>${esc(p.name)}</b> <span class="text-slate-400">Stock: ${Number(p.stock || 0)} • ₹${Number(p.sell || 0)}</span></div><button type="button" onclick="opsDiscountDeadItem('${esc(p.id)}')" class="px-2.5 py-1 rounded-lg bg-orange-400 text-slate-950 font-black text-[10px]">-10% Clear Offer</button></div>`).join('') : '<div class="text-emerald-300 font-bold text-center py-4">🎉 Great! Every product sold within 30 days.</div>'}</div>
                    </div>`;
                },
                // D10: Peak-Hour Heatmap
                peak: () => {
                    const data = window.opsComputePeakHours();
                    const maxVal = Math.max(1, ...data.buckets);
                    return `<div class="p-3 rounded-2xl bg-white/[0.04] border border-rose-400/35 space-y-2.5">
                        <div class="flex items-center justify-between"><span class="font-black text-rose-200 text-xs">🔥 Peak-Hour Heatmap (From ${data.totalBills} Bills)</span><span class="text-[11px] font-black text-amber-300">Peak: ${data.peakLabel}</span></div>
                        <div class="grid grid-cols-12 gap-1 items-end h-36 pt-2">${data.buckets.slice(8, 20).map((cnt, idx) => {
                            const hr = idx + 8;
                            const pct = Math.max(8, Math.round((cnt / maxVal) * 100));
                            const cls = cnt === maxVal && cnt > 0 ? 'bg-amber-300' : (cnt > 0 ? 'bg-emerald-400' : 'bg-white/10');
                            return `<div class="flex flex-col items-center gap-1 h-full justify-end"><span class="text-[9px] text-slate-300 font-bold">${cnt || ''}</span><div class="w-full rounded-t-lg ${cls}" style="height:${pct}%"></div><span class="text-[9px] text-slate-400 font-mono">${hr}h</span></div>`;
                        }).join('')}</div>
                    </div>`;
                },
                // E6: Godown / Branch Stock Transfer Log
                godown: () => {
                    const logs = ensureArr(currentUser, 'godownTransfers');
                    const prods = currentUser.products || [];
                    return `<div class="p-3 rounded-2xl bg-white/[0.04] border border-teal-400/35 space-y-2.5">
                        <div class="font-black text-teal-200 text-xs">🏢 Multi-Branch / Godown Stock Transfer Log</div>
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                            <select id="gdProd" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold">${prods.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select>
                            <input id="gdQty" type="number" min="1" value="10" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold" />
                            <input id="gdFrom" value="Godown" placeholder="From" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold" />
                            <input id="gdTo" value="Shop Floor" placeholder="To" class="px-2 py-1.5 rounded-lg bg-black/60 border border-white/15 font-bold" />
                        </div>
                        <button type="button" onclick="opsLogGodownTransfer()" class="w-full py-2 rounded-xl bg-teal-400 text-slate-950 font-black text-xs">⇄ Log Stock Transfer</button>
                        <div class="space-y-1 max-h-56 overflow-y-auto">${logs.length ? logs.map(l => `<div class="px-2.5 py-1.5 rounded-xl bg-black/45 border border-white/10 flex items-center justify-between"><span><b>${esc(l.prod)}</b> ×${l.qty} — ${esc(l.from)} → ${esc(l.to)}</span><span class="text-[10px] text-slate-400">${esc(l.time)}</span></div>`).join('') : '<div class="text-slate-400 text-center py-3">No transfers logged yet.</div>'}</div>
                    </div>`;
                },
                // E8: Auto Night Reminder Checklist
                checklist: () => {
                    const key = todayKey();
                    currentUser.nightChecklist = (currentUser.nightChecklist && typeof currentUser.nightChecklist === 'object') ? currentUser.nightChecklist : {};
                    const st = currentUser.nightChecklist[key] || { cash: false, kadan: false, order: false, backup: false };
                    const items = [
                        { k: 'cash', lbl: '💵 Cash Box Counted & Matched with App' },
                        { k: 'kadan', lbl: '📒 Pending Kadan / Credit List Checked' },
                        { k: 'order', lbl: '📦 Tomorrow Low-Stock Order Noted' },
                        { k: 'backup', lbl: '💾 Daily Closing Report Sent / Backup Taken' }
                    ];
                    const done = items.filter(i => st[i.k]).length;
                    return `<div class="p-3 rounded-2xl bg-white/[0.04] border border-amber-300/35 space-y-2.5">
                        <div class="flex items-center justify-between"><span class="font-black text-amber-200 text-xs">🌙 Night Closing Checklist (${key})</span><span class="font-black text-emerald-300">${done}/4 Done</span></div>
                        <div class="space-y-2">${items.map(it => `<label class="flex items-center gap-2.5 p-2.5 rounded-xl bg-black/45 border border-white/10 cursor-pointer"><input type="checkbox" ${st[it.k] ? 'checked' : ''} onchange="opsToggleNightCheck('${it.k}', this.checked)" class="w-4 h-4 accent-emerald-400" /><span class="font-bold ${st[it.k] ? 'line-through text-emerald-300' : 'text-white'}">${it.lbl}</span></label>`).join('')}</div>
                        <button type="button" onclick="if(typeof vbkSendDailyClosingWhatsapp==='function') vbkSendDailyClosingWhatsapp();" class="w-full py-2.5 rounded-xl bg-emerald-400 text-slate-950 font-black text-xs">📲 Send Closing Report on WhatsApp</button>
                    </div>`;
                }
            };

            // Action handlers
            window.opsAddLoyaltyPoints = function () {
                const phone = String(document.getElementById('opsLoyPhone')?.value || '').trim();
                const name = String(document.getElementById('opsLoyName')?.value || '').trim();
                const amt = Number(document.getElementById('opsLoyAmt')?.value || 0);
                if (!phone || amt <= 0) return;
                const pts = Math.max(1, Math.floor(amt / 100));
                const list = ensureArr(currentUser, 'loyaltyCustomers');
                const ex = list.find(c => c.phone === phone);
                if (ex) { ex.pts += pts; if (name) ex.name = name; }
                else list.push({ phone, name: name || phone, pts });
                persist(); window.renderVsmartOpsSuite();
            };
            window.opsRedeemLoyalty = function (idx) {
                const list = ensureArr(currentUser, 'loyaltyCustomers');
                const c = list[idx]; if (!c || c.pts <= 0) return;
                const off = c.pts;
                currentUser.extraCharge = Number(currentUser.extraCharge || 0) - off;
                c.pts = 0;
                persist(); window.renderVsmartOpsSuite();
                if (typeof window.showFsAiUndoToast === 'function') window.showFsAiUndoToast(`⭐ Redeemed ₹${off} loyalty discount!`, true);
            };
            window.opsProcessReturn = function () {
                const pid = document.getElementById('opsRetProd')?.value;
                const qty = Math.max(0.1, Number(document.getElementById('opsRetQty')?.value || 1));
                const reason = String(document.getElementById('opsRetReason')?.value || 'Return').trim();
                const p = (currentUser.products || []).find(x => String(x.id) === String(pid));
                if (!p) return;
                p.stock = Number((Number(p.stock || 0) + qty).toFixed(3));
                const refund = Math.round(qty * Number(p.ratePerKg || p.sell || 0));
                ensureArr(currentUser, 'returnsLog').unshift({ id: Date.now(), name: p.name, qty, refund, reason, date: todayKey() });
                persist(); window.renderVsmartOpsSuite();
            };
            window.opsOcrPurchaseBill = async function (ev) {
                const file = ev?.target?.files?.[0];
                const st = document.getElementById('opsOcrStatus');
                if (!file) return;
                if (st) st.textContent = '⏳ Reading bill image...';
                try {
                    if (window.Tesseract && typeof Tesseract.recognize === 'function') {
                        const res = await Tesseract.recognize(file, 'eng');
                        const txt = String(res?.data?.text || '').split(/\n+/).map(l => l.trim()).filter(l => l.length >= 3).join('\n');
                        window._opsBill2StockRows = txt;
                        const ta = document.getElementById('opsB2sText'); if (ta) ta.value = txt;
                        if (st) st.textContent = '✅ OCR done — review rows & tap Import.';
                    } else if (st) {
                        st.textContent = 'ℹ️ OCR unavailable offline — enter rows manually below.';
                    }
                } catch (_) {
                    if (st) st.textContent = '⚠️ Could not OCR photo — type rows manually below.';
                }
            };
            window.opsImportBill2Stock = function () {
                const raw = String(document.getElementById('opsB2sText')?.value || '');
                const lines = raw.split(/\n+/).map(l => l.trim()).filter(Boolean);
                const prods = ensureArr(currentUser, 'products');
                let count = 0;
                lines.forEach(line => {
                    const parts = line.split(/[,|\t]+/).map(x => x.trim());
                    const nm = parts[0] || '';
                    const qty = Number(parts[1] || 0);
                    const buy = Number(parts[2] || 0);
                    if (!nm || !Number.isFinite(qty) || qty <= 0) return;
                    const ex = prods.find(p => String(p.name || '').toLowerCase() === nm.toLowerCase());
                    if (ex) { ex.stock = Number((Number(ex.stock || 0) + qty).toFixed(3)); if (buy > 0) ex.buy = buy; }
                    else prods.push({ id: 'B2S-' + Date.now() + '-' + count, name: nm, stock: qty, buy, sell: buy > 0 ? Math.round(buy * 1.18) : 0, unit: 'pcs' });
                    count++;
                });
                window._opsBill2StockRows = '';
                persist();
                const st = document.getElementById('opsOcrStatus');
                if (st) st.textContent = `✅ Imported ${count} products into Stock!`;
                return count;
            };
            window.opsAddPreOrder = function () {
                const cust = String(document.getElementById('poPreCust')?.value || '').trim();
                const phone = String(document.getElementById('poPhone')?.value || '').trim();
                const item = String(document.getElementById('poItem')?.value || '').trim();
                const total = Number(document.getElementById('poPreTotal')?.value || 0);
                const advance = Number(document.getElementById('poPreAdv')?.value || 0);
                const date = String(document.getElementById('poPreDate')?.value || '');
                if (!cust || !item) return;
                ensureArr(currentUser, 'preOrders').unshift({ id: Date.now(), cust, phone, item, total, advance, date, delivered: false });
                persist(); window.renderVsmartOpsSuite();
            };
            window.opsMarkPreOrderDone = function (i) {
                const list = ensureArr(currentUser, 'preOrders');
                if (list[i]) list[i].delivered = true;
                persist(); window.renderVsmartOpsSuite();
            };
            window.opsBuildWaCatalogueText = function () {
                const inStk = (currentUser.products || []).filter(p => Number(p.stock || 0) > 0).slice(0, 40);
                return [`🛍️ *${currentUser.shopName || 'VSmart Store'} — Today's Catalogue*`, ...inStk.map(p => `• ${p.name} — ₹${Number(p.ratePerKg || p.sell || 0)}${Number(p.ratePerKg || 0) > 0 ? '/kg' : ''}`), '', '📲 Reply with item names & qty to order!'].join('\n');
            };
            window.opsCopyWaCatalogue = function () {
                const txt = document.getElementById('opsWaCatTxt')?.value || window.opsBuildWaCatalogueText();
                try { navigator.clipboard?.writeText(txt); } catch (_) { }
            };
            window.opsShareWaCatalogue = function () {
                const txt = document.getElementById('opsWaCatTxt')?.value || window.opsBuildWaCatalogueText();
                try { window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener'); } catch (_) { }
            };
            window.opsAddDelivery = function () {
                const cust = String(document.getElementById('dlCust')?.value || '').trim();
                const phone = String(document.getElementById('dlPhone')?.value || '').trim();
                const addr = String(document.getElementById('dlAddr')?.value || '').trim();
                const amt = Number(document.getElementById('dlAmt')?.value || 0);
                const pay = String(document.getElementById('dlPay')?.value || 'COD');
                if (!cust || !addr) return;
                ensureArr(currentUser, 'deliveries').unshift({ id: Date.now(), cust, phone, addr, amt, pay, status: 'Packed' });
                persist(); window.renderVsmartOpsSuite();
            };
            window.opsCycleDeliveryStatus = function (i) {
                const list = ensureArr(currentUser, 'deliveries');
                if (!list[i]) return;
                const order = ['Packed', 'Out', 'Delivered'];
                list[i].status = order[(order.indexOf(list[i].status) + 1) % order.length];
                persist(); window.renderVsmartOpsSuite();
            };
            window.opsAddWarranty = function () {
                const prod = String(document.getElementById('wrProd')?.value || '').trim();
                const serial = String(document.getElementById('wrSerial')?.value || '').trim();
                const cust = String(document.getElementById('wrCust')?.value || '').trim();
                const months = Number(document.getElementById('wrMonths')?.value || 12);
                if (!prod || !serial) return;
                const d = new Date();
                const end = new Date(d.getFullYear(), d.getMonth() + months, d.getDate()).toISOString().slice(0, 10);
                ensureArr(currentUser, 'warranties').unshift({ id: Date.now(), prod, serial, cust, start: todayKey(), end, months });
                persist(); window.renderVsmartOpsSuite();
            };
            window.opsRunRepackSplit = function () {
                const pid = document.getElementById('rpSrcProd')?.value;
                const bulkQty = Math.max(0.1, Number(document.getElementById('rpBulkQty')?.value || 0));
                const packCount = Math.max(1, Number(document.getElementById('rpPackCount')?.value || 1));
                const newName = String(document.getElementById('rpNewName')?.value || '').trim();
                const src = (currentUser.products || []).find(p => String(p.id) === String(pid));
                if (!src || !newName) return false;
                src.stock = Math.max(0, Number((Number(src.stock || 0) - bulkQty).toFixed(3)));
                const unitBuy = Number(((Number(src.buy || 0) * bulkQty) / packCount).toFixed(2));
                const unitSell = Number((((Number(src.sell || src.ratePerKg || 0)) * bulkQty) / packCount).toFixed(2));
                const ex = currentUser.products.find(p => String(p.name || '').toLowerCase() === newName.toLowerCase());
                if (ex) ex.stock = Number((Number(ex.stock || 0) + packCount).toFixed(3));
                else currentUser.products.push({ id: 'RP-' + Date.now(), name: newName, stock: packCount, buy: unitBuy, sell: unitSell, unit: 'pcs' });
                persist(); window.renderVsmartOpsSuite();
                return true;
            };
            window.opsGetZeroSaleItems = function () {
                const cutoff = Date.now() - (30 * 86400000);
                const sold = new Set();
                (currentUser.sales || []).forEach(s => {
                    if (s.ts && s.ts < cutoff) return;
                    (s.items || []).forEach(it => { sold.add(String(it.productId)); });
                });
                return (currentUser.products || []).filter(p => Number(p.stock || 0) > 0 && !sold.has(String(p.id)));
            };
            window.opsDiscountDeadItem = function (pid) {
                const p = (currentUser.products || []).find(x => String(x.id) === String(pid));
                if (!p) return;
                p.sell = Math.max(1, Math.round(Number(p.sell || 0) * 0.9));
                persist(); window.renderVsmartOpsSuite();
            };
            window.opsComputePeakHours = function () {
                const buckets = new Array(24).fill(0);
                const sales = currentUser.sales || [];
                sales.forEach(s => {
                    const hr = s.ts ? new Date(s.ts).getHours() : 12;
                    buckets[hr] = (buckets[hr] || 0) + 1;
                });
                let peakHr = 0;
                buckets.forEach((c, h) => { if (c > buckets[peakHr]) peakHr = h; });
                return { buckets, totalBills: sales.length, peakHr, peakLabel: `${peakHr}:00 – ${peakHr + 1}:00` };
            };
            window.opsLogGodownTransfer = function () {
                const pid = document.getElementById('gdProd')?.value;
                const qty = Math.max(1, Number(document.getElementById('gdQty')?.value || 1));
                const from = String(document.getElementById('gdFrom')?.value || 'Godown').trim();
                const to = String(document.getElementById('gdTo')?.value || 'Shop Floor').trim();
                const p = (currentUser.products || []).find(x => String(x.id) === String(pid));
                if (!p) return;
                ensureArr(currentUser, 'godownTransfers').unshift({ id: Date.now(), prod: p.name, qty, from, to, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
                persist(); window.renderVsmartOpsSuite();
            };
            window.opsToggleNightCheck = function (k, val) {
                const key = todayKey();
                currentUser.nightChecklist = (currentUser.nightChecklist && typeof currentUser.nightChecklist === 'object') ? currentUser.nightChecklist : {};
                currentUser.nightChecklist[key] = currentUser.nightChecklist[key] || { cash: false, kadan: false, order: false, backup: false };
                currentUser.nightChecklist[key][k] = Boolean(val);
                persist(); window.renderVsmartOpsSuite();
            };
        })();
    