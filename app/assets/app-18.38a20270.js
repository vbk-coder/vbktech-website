
        (function () {
            'use strict';

            function esc(s) {
                return String(s == null ? '' : s)
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#39;');
            }

            // 1. Sleek Miniature Animated B2B Live Product Train (L -> R, Engine in Front!)

            if (!document.getElementById('vbkTrain38Style')) {
                const st = document.createElement('style'); st.id = 'vbkTrain37Style';
                st.textContent = `
                .vbk-engine-flag{transform-box:fill-box;transform-origin:left center;animation:vbkFlagWave .55s ease-in-out infinite alternate}
                @keyframes vbkFlagWave{from{transform:rotate(-14deg)}to{transform:rotate(18deg)}}
                /* step36: train NAME clear-a engine kodi flag-la */
                .vsmart-train-loco{position:relative!important;overflow:visible!important}
                /* step37: medium neat flag on engine pole, gold name clear */
                .vbk-flag-name{position:absolute;left:33px;top:-13px;z-index:6;white-space:nowrap;
                  padding:2px 9px 2px 7px;border:1px solid #f59e0b;border-radius:2px 10px 10px 2px;
                  background:linear-gradient(100deg,#1c1005,#3a2503);color:#fcd34d;
                  font-size:10.5px;font-weight:900;letter-spacing:.3px;line-height:1.3;
                  text-shadow:0 1px 2px rgba(0,0,0,.9);box-shadow:0 2px 5px rgba(0,0,0,.45);
                  transform-origin:left center;pointer-events:none;
                  animation:vbkFlagNameWave .8s ease-in-out infinite alternate}
                @keyframes vbkFlagNameWave{from{transform:rotate(-2deg) skewY(-1.5deg)}to{transform:rotate(2.5deg) skewY(1.5deg)}}
                @media(max-width:640px){.vbk-flag-name{left:33px;top:-12px;font-size:9.5px;padding:1.5px 7px 1.5px 6px}}
                /* step38: lighting board background - glowing train-name
                   letters behind the train, full section width */
                .vbk-light-board{position:absolute;inset:0;z-index:1;display:flex;align-items:center;justify-content:center;
                  pointer-events:none;overflow:hidden;
                  background-image:radial-gradient(rgba(252,211,77,.16) 1.2px,transparent 1.6px);background-size:14px 14px}
                .vbk-light-board .vbk-board-name{white-space:nowrap;font-weight:900;letter-spacing:2px;
                  font-size:clamp(24px,6.2vw,46px);line-height:1;color:var(--board-color,#fcd34d);opacity:.5}
                .vbk-light-board .vbk-board-name span{display:inline-block;animation:vbkBoardGlow 1.6s ease-in-out infinite alternate}
                @keyframes vbkBoardGlow{from{opacity:.45;text-shadow:0 0 4px currentColor,0 0 10px currentColor}
                  to{opacity:1;text-shadow:0 0 8px currentColor,0 0 22px currentColor,0 0 38px currentColor}}
                @media(max-width:640px){.vbk-light-board .vbk-board-name{letter-spacing:1px}}
                .vsmart-train-car{font-size:13px!important}
                .vsmart-train-car span{color:#fff!important;text-shadow:0 1px 2px rgba(0,0,0,.8)}
                @media(max-width:640px){.vsmart-train-car{font-size:12px!important}}
                /* step31: train must RUN on laptop too — index CSS pauses
                   on :hover/:active (mouse resting on strip = frozen on
                   desktop) and kills animation under reduced-motion
                   (common Windows setting). Override both, keep duration
                   from JS (no shorthand here). */
                #b2bTrainWrapSimple .b2b-train-track,#b2bTrainWrapAdvance .b2b-train-track,
                #b2bTrainWrapSimple:hover .b2b-train-track,#b2bTrainWrapAdvance:hover .b2b-train-track,
                #b2bTrainWrapSimple:active .b2b-train-track,#b2bTrainWrapAdvance:active .b2b-train-track{
                  animation-name:vbkB2bTrainL2R!important;animation-timing-function:linear!important;
                  animation-iteration-count:infinite!important;animation-play-state:running!important}
                @media (prefers-reduced-motion: reduce){
                  #b2bTrainWrapSimple .b2b-train-track,#b2bTrainWrapAdvance .b2b-train-track{
                    animation-name:vbkB2bTrainL2R!important;animation-play-state:running!important}}`;
                document.head.appendChild(st);
            }
            window.renderB2bLiveTrainTicker = function () {
                const vbkPosts = (window.b2bStore && Array.isArray(b2bStore.vbkWholesalePosts)) ? b2bStore.vbkWholesalePosts : [];
                const dlrPosts = (window.b2bStore && Array.isArray(b2bStore.dealerWholesalePosts)) ? b2bStore.dealerWholesalePosts : [];
                const combined = [
                    ...vbkPosts.map(p => ({ ...p, _src: 'VBK Wholesale' })),
                    ...dlrPosts.map(p => ({ ...p, _src: 'Dealers Wholesale' }))
                ].sort((a, b) => Number(b.createdAt || b.ts || 0) - Number(a.createdAt || a.ts || 0)).slice(0, 24);

                const wrappers = [
                    document.getElementById('b2bTrainWrapSimple'),
                    document.getElementById('b2bTrainWrapAdvance')
                ].filter(Boolean);
                if (!wrappers.length) return;

                if (!combined.length) {
                    combined.push(
                        { id: 'b2b-hl-1', name: 'VBK Wholesale Deals', price: 0, unit: '', moq: 'Live Rates', _src: 'VBK Wholesale', _isPromo: true },
                        { id: 'b2b-hl-2', name: 'Dealers Bulk Market', price: 0, unit: '', moq: 'Best Margin', _src: 'Dealers Wholesale', _isPromo: true },
                        { id: 'b2b-hl-3', name: 'Fast Restock Offers', price: 0, unit: '', moq: 'Tap B2B', _src: 'VBK Wholesale', _isPromo: true },
                        { id: 'b2b-hl-4', name: 'Direct Supplier Prices', price: 0, unit: '', moq: 'Order Now', _src: 'Dealers Wholesale', _isPromo: true }
                    );
                }

                // Reverse order so cargo cars trail neatly behind the right-facing locomotive!
                const carsArr = combined.slice().reverse().map(p => {
                    const price = Number(p.price || 0);
                    const unit = p.unit ? '/' + esc(p.unit) : '';
                    const moq = p.moq || p.minQty ? ` • Min ${esc(p.moq || p.minQty)}` : '';
                    const safeId = String(p.id || '').replace(/'/g, "\\'");
                    const safeSrc = String(p._src || 'VBK Wholesale').replace(/'/g, "\\'");
                    const tag = p._src === 'VBK Wholesale' ? '👑' : '🤝';
                    return `<button type="button" class="vsmart-train-car" title="Tap to open B2B order" onclick="${p._isPromo ? "if(typeof setAppMode==='function')setAppMode('advance');if(typeof setAdvanceTab==='function')setAdvanceTab('b2b');" : "jumpToB2BReorder('" + safeId + "', '" + safeSrc + "')"}"><span class="px-1 py-0.2 rounded bg-amber-300 text-slate-950 text-[11px] font-black">B2B</span><span>${tag}</span><span class="text-white font-black">${esc(p.name)}</span>${p._isPromo ? '' : `<span class="text-emerald-300 font-black">₹${price.toLocaleString('en-IN')}${unit}</span>`}<span class="text-white text-[12px] font-bold">${moq}</span><span class="vbk-train-tap">Open →</span></button><span class="vsmart-train-coupler"></span>`;
                });

                /* 5 different train designs: each train own colour/look,
                   one train fully passes, then next train comes. */
                const trainDesigns = [
                    { body1:'#dc2626', body2:'#450a0a', trim:'#fde68a', wheel:'#f59e0b', carBg:'linear-gradient(110deg,#991b1b,#450a0a)', carBorder:'rgba(248,113,113,.95)', emblem:'⚡', name:'V SUPERFAST EXPRESS' },
                    { body1:'#059669', body2:'#022c22', trim:'#a7f3d0', wheel:'#34d399', carBg:'linear-gradient(110deg,#065f46,#022c22)', carBorder:'rgba(52,211,153,.95)', emblem:'🔥', name:'VBK EXPRESS' },
                    { body1:'#1d4ed8', body2:'#0b1e4b', trim:'#7dd3fc', wheel:'#38bdf8', carBg:'linear-gradient(110deg,#1e3a8a,#0b1e4b)', carBorder:'rgba(96,165,250,.95)', emblem:'👑', name:'VBK WHOLESALE EXPRESS' },
                    { body1:'#7c3aed', body2:'#2e1065', trim:'#f0abfc', wheel:'#e879f9', carBg:'linear-gradient(110deg,#581c87,#2e1065)', carBorder:'rgba(192,132,252,.95)', emblem:'🤝', name:'VBK DEALER EXPRESS' },
                    { body1:'#292524', body2:'#000000', trim:'#fbbf24', wheel:'#f59e0b', carBg:'linear-gradient(110deg,#44403c,#000000)', carBorder:'rgba(251,191,36,.95)', emblem:'✨', name:'VBK NEW ARRIVAL EXPRESS' }
                ];
                const locoFor = (d, di) => `<span class="vsmart-train-loco" aria-hidden="true"><svg width="52" height="40" viewBox="0 -16 52 40" fill="none">
                    <rect x="30" y="-14" width="2.4" height="20" rx="1" fill="#f8fafc"/><circle cx="31.2" cy="-14.5" r="2" fill="${d.trim}"/><circle class="vsmart-train-smoke" cx="34" cy="4" r="2.2" fill="${d.trim}" fill-opacity="0.7"/>
                    <circle class="vsmart-train-smoke" style="animation-delay:0.8s" cx="31" cy="5" r="1.8" fill="${d.wheel}" fill-opacity="0.6"/>
                    <rect x="2" y="8" width="34" height="12" rx="3" fill="url(#locoG${di})" stroke="${d.trim}" stroke-width="1"/>
                    <rect x="4" y="4" width="12" height="7" rx="2" fill="#0f172a" stroke="${d.trim}" stroke-width="1"/>
                    <rect x="6" y="6" width="8" height="3.5" rx="1" fill="#38bdf8" fill-opacity="0.85"/>
                    <rect x="29" y="3" width="5" height="6" rx="1" fill="${d.wheel}"/>
                    <polygon points="36,12 43,20 36,20" fill="${d.wheel}"/>
                    <circle cx="40" cy="12" r="2" fill="#fef08a"/><text x="17" y="17" font-size="8" text-anchor="middle">${d.emblem}</text><rect x="${6+di*4}" y="8" width="3" height="12" fill="${d.trim}" fill-opacity="0.85"/>
                    <circle cx="10" cy="20.5" r="3" fill="${d.wheel}" stroke="#0b0f1b" stroke-width="1"/>
                    <circle cx="21" cy="20.5" r="3" fill="${d.wheel}" stroke="#0b0f1b" stroke-width="1"/>
                    <circle cx="31" cy="20.5" r="3" fill="${d.wheel}" stroke="#0b0f1b" stroke-width="1"/>
                    <defs><linearGradient id="locoG${di}" x1="2" y1="8" x2="36" y2="20" gradientUnits="userSpaceOnUse"><stop stop-color="${d.body1}"/><stop offset="1" stop-color="${d.body2}"/></linearGradient></defs>
                </svg><span class="vbk-flag-name" style="border-color:${d.trim}">${d.emblem}</span></span>`;
                const carFor = (carHtml, d) => carHtml.replace('class="vsmart-train-car"',
                    'class="vsmart-train-car" style="display:inline-flex!important;background:' + d.carBg + '!important;border-color:' + d.carBorder + '!important"')
;

                /* trainfix5: segment sized from the STRIP container width
                   (not viewport — desktop strip is ~500px centred, phone
                   strip ~full width). Segment must exceed strip width so
                   two engines can never show together, but only slightly,
                   so one engine is visible most of the cycle. Actual
                   rendered segment width is measured and cars adjusted
                   until it lands in (strip, strip*1.5]. */
                const _start = 0; /* stable: no per-minute rebuild/restart */
                const _baseSig = combined.map(p => p.id + ':' + p.price).join('|') + '|train22-lightboard|' + _start;
                wrappers.forEach(w => {
                    w.classList.remove('hidden');
                    const track = w.querySelector('.b2b-train-track');
                    if (!track) return;
                    const stripW = Math.round(w.getBoundingClientRect().width || w.clientWidth || 0);
                    const _sig = _baseSig + '|' + Math.round(stripW / 50) * 50; /* rounded: tiny desktop width jitter must not rebuild/restart train */
                    if (track.dataset.v152Sig === _sig && track.children.length) return;
                    if (!stripW) return; /* hidden wrapper: size it when shown */
                    /* Gap between trains = FULL strip width of empty
                       track: one train crosses and leaves, the whole
                       track goes empty, only then the next train
                       (next of the 5 designs) enters. */
                    /* Short train only: engine + exactly 4 boxes, then
                       gap = strip width + 200px empty track, then the
                       next design. No wagon repeat to fill the strip,
                       so the track really goes empty between trains. */
                    const gapW = Math.round(stripW + 140); /* train full pass, then exactly 1s empty track (140px/s), then next train */
                    const cars = 4;
                    const build = () => {
                        const gap = '<span class="vsmart-train-gap" aria-hidden="true" style="flex:0 0 ' + gapW + 'px!important;width:' + gapW + 'px!important"></span>';
                        let seg = '';
                        /* Each train is ONE atomic unit: wagons attached
                           behind its engine (engine front/right, L->R),
                           then a full-strip-width empty-track gap, then
                           the next train. So a train fully crosses, the
                           track is completely empty, and only then does
                           the next design enter. Units are never
                           split/reordered. */
                        trainDesigns.forEach((d, di) => {
                            let h = '';
                            for (let i = 0; i < cars; i++) h += carFor(carsArr[(_start + di * cars + i) % carsArr.length], d);
                            seg += '<span class="vsmart-train-unit" style="display:inline-flex!important;align-items:center!important;flex:0 0 auto!important">'
                                + h + locoFor(d, di) + gap + '</span>';
                        });
                        track.innerHTML = seg + seg;
                        return track.getBoundingClientRect().width / 2;
                    };
                    const segW = build();
                    track.dataset.v152Sig = _sig;
                    /* step38: lighting board behind train (created once
                       per wrapper, name/glow synced to passing train) */
                    let board = w.querySelector('.vbk-light-board');
                    if (!board) {
                        board = document.createElement('div');
                        board.className = 'vbk-light-board'; board.setAttribute('aria-hidden', 'true');
                        board.innerHTML = '<div class="vbk-board-name"></div>';
                        w.insertBefore(board, track);
                    }
                    const boardName = board.querySelector('.vbk-board-name');
                    const unitStarts = []; let _acc = 0;
                    for (let i = 0; i < trainDesigns.length; i++) {
                        const uw = track.children[i] ? track.children[i].getBoundingClientRect().width : segW / trainDesigns.length;
                        unitStarts.push({ start: _acc, width: uw, trainLen: Math.max(0, uw - gapW) }); _acc += uw;
                    }
                    let _boardIdx = -1;
                    const syncBoard = (x) => {
                        const winL = -x, winR = winL + stripW;
                        let best = -1, bestOverlap = 0;
                        for (let copy = 0; copy < 2; copy++) for (let i = 0; i < unitStarts.length; i++) {
                            const a = copy * segW + unitStarts[i].start, b = a + unitStarts[i].trainLen;
                            const ov = Math.min(b, winR) - Math.max(a, winL);
                            if (ov > bestOverlap) { bestOverlap = ov; best = i; }
                        }
                        if (best < 0) { /* empty track: board announces next train */
                            let nextStart = Infinity;
                            for (let copy = 0; copy < 2; copy++) for (let i = 0; i < unitStarts.length; i++) {
                                const a = copy * segW + unitStarts[i].start;
                                if (a >= winL && a < nextStart) { nextStart = a; best = i; }
                            }
                            if (best < 0) best = 0;
                        }
                        if (best === _boardIdx) return;
                        _boardIdx = best;
                        const d = trainDesigns[best];
                        board.style.setProperty('--board-color', d.trim);
                        boardName.innerHTML = Array.from(d.emblem + ' ' + d.name).map((ch, i) =>
                            ch === ' ' ? '<span>&nbsp;</span>' : '<span style="animation-delay:' + (i * 0.09).toFixed(2) + 's">' + ch + '</span>').join('');
                    };
                    /* step32: JS-driven movement (requestAnimationFrame).
                       CSS animation froze on laptop+mobile (hover pause,
                       reduced-motion, stale cached CSS) — do not rely on
                       it at all. Kill CSS animation, move transform in JS
                       at 140px/s, wrap at segW (track content duplicated,
                       so wrap is seamless). First train in view on load. */
                    track.style.setProperty('animation', 'none', 'important');
                    track.style.setProperty('transition', 'none', 'important');
                    if (track._vbkTrainRaf) cancelAnimationFrame(track._vbkTrainRaf);
                    let _x = -segW + 40; /* boxes in view immediately on load */
                    let _last = 0;
                    const _step = (ts) => {
                        track._vbkTrainRaf = requestAnimationFrame(_step);
                        if (document.hidden || !track.isConnected || !w.getBoundingClientRect().width) { _last = 0; return; }
                        if (!_last) { _last = ts; return; }
                        const dt = Math.min(100, ts - _last); _last = ts;
                        _x += 140 * dt / 1000;
                        if (_x >= 0) _x -= segW;
                        track.style.transform = 'translate3d(' + _x.toFixed(1) + 'px,0,0)';
                        syncBoard(_x);
                    };
                    track.style.transform = 'translate3d(' + _x.toFixed(1) + 'px,0,0)';
                    syncBoard(_x);
                    track._vbkTrainRaf = requestAnimationFrame(_step);
                });
            };

            // 2. Top Sales Today Strip + User Pin Picker
            window.renderTopSalesTodayStrip = function () {
                const host = document.getElementById('topSalesTodayChipsHost');
                const badge = document.getElementById('topSalesTodayCountBadge');
                if (!host || !window.currentUser) return;
                const prods = Array.isArray(currentUser.products) ? currentUser.products : [];
                const pinnedIds = Array.isArray(currentUser.pinnedTopSalesIds) ? currentUser.pinnedTopSalesIds.map(String) : [];

                const now = new Date(); now.setHours(0, 0, 0, 0);
                const todayMs = now.getTime();
                const soldMap = new Map();
                (currentUser.sales || []).forEach(s => {
                    const ts = typeof vbkGetSaleTs === 'function' ? vbkGetSaleTs(s) : (Number(s && s.ts) || 0);
                    if (ts < todayMs) return;
                    (s.items || []).forEach(it => {
                        const qty = Number(it.qty || 0);
                        if (!qty) return;
                        const pid = it.productId ? String(it.productId) : '';
                        const prod = prods.find(p => String(p.id) === pid || String(p.name || '').toLowerCase() === String(it.name || '').toLowerCase());
                        if (!prod) return;
                        const k = String(prod.id);
                        soldMap.set(k, (soldMap.get(k) || 0) + qty);
                    });
                });

                const selected = [];
                const seen = new Set();
                pinnedIds.forEach(id => {
                    const p = prods.find(x => String(x.id) === id);
                    if (p && !seen.has(id)) { seen.add(id); selected.push({ p, sold: soldMap.get(id) || 0, pinned: true }); }
                });
                [...soldMap.entries()].sort((a, b) => b[1] - a[1]).forEach(([id, sold]) => {
                    if (selected.length >= 12 || seen.has(id)) return;
                    const p = prods.find(x => String(x.id) === id);
                    if (p) { seen.add(id); selected.push({ p, sold, pinned: false }); }
                });

                if (!selected.length) {
                    prods.slice(0, 8).forEach(p => {
                        if (p && p.id != null) selected.push({ p, sold: 0, pinned: false });
                    });
                }
                if (badge) badge.textContent = selected.length ? `${selected.length} Live` : '0';
                if (!selected.length) {
                    host.innerHTML = `<div class="text-[11px] text-amber-100/80 font-semibold py-1">Add products in Stock Update or tap <b class="text-amber-300">＋ Pin Item</b> to light up your Top Sales Board!</div>`;
                    return;
                }
                host.innerHTML = selected.map(({ p, sold, pinned }) => {
                    const safeId = String(p.id).replace(/'/g, "\\'");
                    return `<button type="button" onclick="window.v2QuickBoardAdd('${safeId}', this)" class="v2-board-tile shrink-0 text-left"><span class="v2-bt-top"><span>${pinned ? '📌' : '🔥'}</span><span class="v2-bt-name">${esc(p.name)}</span></span><span class="v2-bt-bot"><span class="v2-bt-price">₹${Number(p.sell || 0)}</span>${sold ? `<span class="v2-bt-sold">${sold} sold</span>` : ''}<span class="v2-bt-add">+ ADD</span></span></button>`;
                }).join('');
            };

            window.openPinTopSalesPicker = function () {
                if (!window.currentUser) return;
                let modal = document.getElementById('vsmartPinTopSalesModal');
                if (!modal) {
                    modal = document.createElement('div');
                    modal.id = 'vsmartPinTopSalesModal';
                    modal.className = 'fixed inset-0 z-[230] bg-slate-950/80 backdrop-blur-sm p-4 flex items-center justify-center';
                    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
                    document.body.appendChild(modal);
                }
                const renderList = (q = '') => {
                    const prods = window.vbkRankSearchResults((currentUser.products || []).filter(p => !q || String(p.name || '').toLowerCase().includes(q.trim().toLowerCase())), q);
                    const pinned = new Set((currentUser.pinnedTopSalesIds || []).map(String));
                    const host = document.getElementById('vsmartPinPickerList');
                    if (!host) return;
                    host.innerHTML = prods.length ? prods.map(p => {
                        const isPin = pinned.has(String(p.id));
                        const safeId = String(p.id).replace(/'/g, "\\'");
                        return `<button type="button" onclick="togglePinTopSalesItem('${safeId}')" class="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${isPin ? 'bg-amber-50 border-amber-400 text-slate-950' : 'bg-white border-slate-200 text-slate-800'} text-left text-xs font-bold"><span>${isPin ? '📌' : '▫️'} ${esc(p.name)} <span class="text-emerald-700 font-black">₹${Number(p.sell || 0)}</span></span><span class="px-2 py-0.5 rounded-lg text-[10px] font-black ${isPin ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-white'}">${isPin ? 'Pinned' : 'Pin'}</span></button>`;
                    }).join('') : `<div class="text-center text-xs text-slate-400 py-4">No matching stock items.</div>`;
                };
                modal.innerHTML = `<div class="w-full max-w-md max-h-[82vh] bg-white rounded-3xl shadow-2xl p-4 flex flex-col gap-3">
                    <div class="flex items-center justify-between gap-2">
                        <div>
                            <h3 class="font-black text-sm text-slate-900">📌 Pin Top Sales Today Items</h3>
                            <p class="text-[10.5px] text-slate-500">Pinned items stay above billing methods for 1-tap add.</p>
                        </div>
                        <button type="button" onclick="document.getElementById('vsmartPinTopSalesModal').remove()" class="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-900 font-black text-xs">Done</button>
                    </div>
                    <input id="vsmartPinSearchInp" type="search" placeholder="Search stock item..." class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-amber-400" />
                    <div id="vsmartPinPickerList" class="overflow-y-auto space-y-1.5 pr-1 flex-1 max-h-[50vh]"></div>
                </div>`;
                const sInp = document.getElementById('vsmartPinSearchInp');
                if (sInp) sInp.addEventListener('input', () => renderList(sInp.value));
                renderList('');
            };

            window.togglePinTopSalesItem = function (pid) {
                if (!window.currentUser) return;
                const id = String(pid);
                const arr = Array.isArray(currentUser.pinnedTopSalesIds) ? currentUser.pinnedTopSalesIds.map(String) : [];
                const idx = arr.indexOf(id);
                if (idx >= 0) arr.splice(idx, 1); else arr.unshift(id);
                currentUser.pinnedTopSalesIds = arr;
                if (typeof saveUser === 'function') saveUser();
                window.renderTopSalesTodayStrip();
                const sInp = document.getElementById('vsmartPinSearchInp');
                if (sInp) sInp.dispatchEvent(new Event('input'));
            };

            // 3. B2B Market vs Your Stock — Rate Comparison & Discount Prompts
            window.renderSimB2bComparePanel = function () {
                const host = document.getElementById('simB2bCompareList');
                if (!host || !window.currentUser) return;
                const prods = Array.isArray(currentUser.products) ? currentUser.products : [];
                const allB2B = [
                    ...((window.b2bStore && b2bStore.vbkWholesalePosts) || []).map(p => ({ ...p, _src: 'VBK Wholesale' })),
                    ...((window.b2bStore && b2bStore.dealerWholesalePosts) || []).map(p => ({ ...p, _src: 'Dealers Wholesale' }))
                ];
                if (!allB2B.length || !prods.length) {
                    host.innerHTML = `<div class="col-span-full text-[11px] text-slate-400 py-3 text-center">When B2B wholesale deals match your stock items, live rate comparisons &amp; discounts appear here automatically.</div>`;
                    return;
                }
                const norm = (t) => (typeof tamilToLatin === 'function' ? tamilToLatin(String(t || '').toLowerCase()) : String(t || '').toLowerCase()).trim();
                const matches = [];
                prods.forEach(stk => {
                    const sName = norm(stk.name);
                    if (!sName) return;
                    const sWords = sName.split(/\s+/).filter(w => w.length >= 3);
                    const hit = allB2B.find(bp => {
                        const bName = norm(bp.name);
                        if (!bName) return false;
                        return bName.includes(sName) || sName.includes(bName) || sWords.some(w => bName.includes(w));
                    });
                    if (!hit) return;
                    const yourRate = Number(stk.buy || stk.sell || 0);
                    const sellRate = Number(stk.sell || 0);
                    const b2bRate = Number(hit.price || 0);
                    const diff = yourRate > 0 ? yourRate - b2bRate : sellRate - b2bRate;
                    const pct = yourRate > 0 && b2bRate > 0 ? Math.round((diff / yourRate) * 100) : 0;
                    matches.push({ stk, hit, yourRate, sellRate, b2bRate, diff, pct });
                });
                matches.sort((a, b) => b.diff - a.diff);
                if (!matches.length) {
                    host.innerHTML = `<div class="col-span-full text-[11px] text-slate-400 py-3 text-center">No exact stock-to-B2B matches yet. Browse B2B Market to discover wholesale items.</div>`;
                    return;
                }
                host.innerHTML = matches.slice(0, 8).map(m => {
                    const cheaper = m.diff > 0;
                    const safeId = String(m.hit.id || '').replace(/'/g, "\\'");
                    const safeSrc = String(m.hit._src || 'VBK Wholesale').replace(/'/g, "\\'");
                    return `<div class="rounded-2xl bg-white/[0.06] border ${cheaper ? 'border-emerald-400/45' : 'border-white/15'} p-3 flex flex-col justify-between gap-2">
                        <div class="flex items-start justify-between gap-2">
                            <div class="min-w-0">
                                <div class="font-black text-white text-xs truncate">${esc(m.stk.name)}</div>
                                <div class="text-[10px] text-slate-300 truncate">B2B: ${esc(m.hit.name)} (${esc(m.hit._src)})</div>
                            </div>
                            <span class="px-2 py-0.5 rounded-full text-[12px] font-black shrink-0 ${cheaper ? 'bg-emerald-400 text-slate-950' : 'bg-amber-300/20 text-amber-200'}">${cheaper ? `Save ${m.pct > 0 ? m.pct + '%' : '₹' + Math.round(m.diff)}` : 'Match'}</span>
                        </div>
                        <div class="flex items-center justify-between text-[10.5px]">
                            <span class="text-slate-300">Your ${m.stk.buy ? 'Buy' : 'Sell'}: <b class="text-white">₹${m.yourRate}</b></span>
                            <span class="text-emerald-300 font-black">B2B: ₹${m.b2bRate}</span>
                            <button type="button" onclick="jumpToB2BReorder('${safeId}', '${safeSrc}')" class="px-2.5 py-1 rounded-lg bg-amber-300 hover:bg-amber-200 text-slate-950 font-black text-[10px]">Order Deal →</button>
                        </div>
                    </div>`;
                }).join('');
            };

            // 4. Advance Mode -> OWNER MONEY SAVER & GODOWN CONTROL ROOM (Distinct from Smart Photo Shelf!)
            window.advOwnerToolMode = 'all';
            const auditDraft = {};
            window.setAdvOwnerTool = function (tool) {
                window.advOwnerToolMode = tool || 'all';
                document.querySelectorAll('#advOwnerToolTabs button[data-advtool]').forEach(btn => {
                    const active = btn.dataset.advtool === window.advOwnerToolMode;
                    btn.className = active
                        ? 'px-2 py-2 rounded-xl bg-slate-900 text-amber-200 border border-amber-300/60 shadow-sm ring-2 ring-amber-300/40'
                        : 'px-2 py-2 rounded-xl bg-white/90 text-slate-800 border border-slate-200 hover:bg-slate-100';
                });
                window.renderProStocks();
            };
            window.advAdjustStock = function (pid, delta) {
                if (!window.currentUser) return;
                const p = (currentUser.products || []).find(x => String(x.id) === String(pid));
                if (!p) return;
                p.stock = Math.max(0, Number((Number(p.stock || 0) + Number(delta || 0)).toFixed(3)));
                if (typeof saveUser === 'function') saveUser();
                if (typeof renderAll === 'function') renderAll();
            };
            window.advQuickEditRate = function (pid, field) {
                if (!window.currentUser) return;
                const p = (currentUser.products || []).find(x => String(x.id) === String(pid));
                if (!p) return;
                const lbl = field === 'buy' ? 'Buy Cost' : 'Selling Rate';
                const val = prompt(`Update ${lbl} for ${p.name} (₹)`, String(p[field] || 0));
                if (val === null) return;
                const n = Number(val);
                if (!Number.isFinite(n) || n < 0) return alert('Enter a valid amount.');
                p[field] = n;
                if (typeof saveUser === 'function') saveUser();
                if (typeof renderAll === 'function') renderAll();
            };
            window.advApplyExpiryOffer = function (pid, pct) {
                if (!window.currentUser) return;
                const p = (currentUser.products || []).find(x => String(x.id) === String(pid));
                if (!p) return;
                const cur = Number(p.sell || 0);
                p.sell = Math.max(1, Math.round(cur * (1 - pct / 100)));
                if (typeof saveUser === 'function') saveUser();
                if (typeof renderAll === 'function') renderAll();
                alert(`✅ Applied -${pct}% offer on ${p.name}! New rate: ₹${p.sell}`);
            };
            window.advSetAuditVal = function (pid, val) {
                auditDraft[String(pid)] = val;
            };
            window.advApplyAuditAll = function () {
                if (!window.currentUser) return;
                let changed = 0;
                Object.entries(auditDraft).forEach(([pid, val]) => {
                    if (val === '' || val === null || val === undefined) return;
                    const n = Number(val);
                    if (!Number.isFinite(n) || n < 0) return;
                    const p = (currentUser.products || []).find(x => String(x.id) === pid);
                    if (p && Number(p.stock) !== n) { p.stock = n; changed++; }
                });
                Object.keys(auditDraft).forEach(k => delete auditDraft[k]);
                if (changed) {
                    if (typeof saveUser === 'function') saveUser();
                    if (typeof renderAll === 'function') renderAll();
                    alert(`✅ Stock audit updated ${changed} product(s)!`);
                } else {
                    alert('Enter real counted quantities first.');
                }
            };
            function buildAutoOrderRows() {
                const prods = (window.currentUser && currentUser.products) || [];
                const sales = (window.currentUser && currentUser.sales) || [];
                const cutoff30 = Date.now() - 30 * 86400000;
                const sold30 = new Map();
                sales.forEach(s => {
                    const ts = typeof vbkGetSaleTs === 'function' ? vbkGetSaleTs(s) : 0;
                    if (ts < cutoff30) return;
                    (s.items || []).forEach(it => {
                        const k = it.productId ? String(it.productId) : String(it.name || '').toLowerCase();
                        sold30.set(k, (sold30.get(k) || 0) + Number(it.qty || 0));
                    });
                });
                return prods.filter(p => Number(p.stock || 0) < 10).map(p => {
                    const s = sold30.get(String(p.id)) || sold30.get(String(p.name || '').toLowerCase()) || 0;
                    const daily = s / 30;
                    const recQty = Math.max(10, Math.ceil(daily * 7) - Math.max(0, Number(p.stock || 0)), 10 - Math.max(0, Number(p.stock || 0)));
                    return { p, daily, recQty, estCost: Math.round(recQty * Number(p.buy || p.sell || 0)) };
                });
            }
            window.advShareDealerOrderWa = function () {
                const rows = buildAutoOrderRows();
                if (!rows.length) return alert('No low/empty stock items to order!');
                const shop = (window.currentUser && currentUser.shopName) || 'VSmart Store';
                const txt = `📦 *Purchase Order — ${shop}*\n` + rows.map(r => `• ${r.p.name}: Need ${r.recQty} ${r.p.unit || 'pc'} (Now: ${r.p.stock})`).join('\n') + `\n\nEst. Cost: ₹${rows.reduce((a, r) => a + r.estCost, 0).toLocaleString('en-IN')}`;
                window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
            };
            window.advExportDealerOrderCsv = function () {
                const rows = buildAutoOrderRows();
                if (!rows.length) return alert('No low/empty stock items to export!');
                const csv = 'Item,Current Stock,Recommended Order Qty,Est Buy Cost\n' + rows.map(r => `"${String(r.p.name || '').replace(/"/g, '""')}",${r.p.stock},${r.recQty},${r.estCost}`).join('\n');
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = 'vsmart-dealer-order-list.csv';
                a.click();
            };

            window.renderProStocks = function () {
                if (!window.currentUser) return;
                const listEl = document.getElementById('proStockList');
                if (!listEl) return;
                const b = getStockBuckets();
                const all = b.all || [];
                const sales = Array.isArray(currentUser.sales) ? currentUser.sales : [];
                const cutoff30 = Date.now() - 30 * 86400000;
                const soldIds30 = new Set();
                sales.forEach(s => {
                    const ts = typeof vbkGetSaleTs === 'function' ? vbkGetSaleTs(s) : 0;
                    if (ts < cutoff30) return;
                    (s.items || []).forEach(it => {
                        if (it.productId) soldIds30.add(String(it.productId));
                        if (it.name) soldIds30.add(String(it.name).trim().toLowerCase());
                    });
                });
                const deadArr = all.filter(p => Number(p.stock || 0) > 0 && !soldIds30.has(String(p.id)) && !soldIds30.has(String(p.name || '').trim().toLowerCase()));
                const lowMarginArr = all.filter(p => {
                    const buy = Number(p.buy || 0), sell = Number(p.sell || 0);
                    return sell > 0 && (buy >= sell || ((sell - buy) / sell) < 0.10);
                });
                const expArr = [...b.expired, ...b.expiring];

                let valBuy = 0, valSell = 0, valRisk = 0;
                const riskIds = new Set([...expArr, ...deadArr].map(x => String(x.id)));
                all.forEach(p => {
                    const qty = Math.max(0, Number(p.stock || 0));
                    const buy = Number(p.buy || p.sell || 0);
                    const sell = Number(p.sell || 0);
                    valBuy += qty * buy;
                    valSell += qty * sell;
                    if (riskIds.has(String(p.id))) valRisk += qty * buy;
                });
                const valPft = valSell - valBuy;
                const mgn = valSell > 0 ? Math.round((valPft / valSell) * 100) : 0;

                const setT = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
                setT('advStkValBuy', `₹${Math.round(valBuy).toLocaleString('en-IN')}`);
                setT('advStkValSell', `₹${Math.round(valSell).toLocaleString('en-IN')}`);
                setT('advStkValProfit', `${valPft < 0 ? '-' : ''}₹${Math.abs(Math.round(valPft)).toLocaleString('en-IN')}`);
                setT('advStkMarginPct', `${mgn}% Margin`);
                setT('advStkValRisk', `₹${Math.round(valRisk).toLocaleString('en-IN')}`);
                setT('cntStkAll', `${all.length} items`);
                setT('cntStkLow', `${b.low.length} Low`);
                setT('cntStkEmpty', String(b.empty.length));
                setT('cntStkExp', String(expArr.length));

                const q = String(document.getElementById('advOwnerSearch')?.value || '').toLowerCase().trim();
                const filterQ = (arr) => q ? window.vbkRankSearchResults(arr.filter(p => String(p.name || '').toLowerCase().includes(q) || String(p.serialNo || '').toLowerCase().includes(q) || String(p.barcode || '').toLowerCase().includes(q)), q) : arr;

                const mode = window.advOwnerToolMode || 'all';
                const ctxBar = document.getElementById('advOwnerContextualActions');
                if (ctxBar) {
                    if (mode === 'reorder') {
                        ctxBar.innerHTML = `<button type="button" onclick="advShareDealerOrderWa()" class="px-3 py-2 rounded-xl bg-emerald-600 text-white text-[11px] font-black">📲 WhatsApp Order</button><button type="button" onclick="advExportDealerOrderCsv()" class="px-3 py-2 rounded-xl bg-slate-900 text-amber-200 text-[11px] font-black">⬇ CSV</button>`;
                    } else if (mode === 'audit') {
                        ctxBar.innerHTML = `<button type="button" onclick="advApplyAuditAll()" class="px-3 py-2 rounded-xl bg-emerald-600 text-white text-[11px] font-black">✅ Fix All Differences</button>`;
                    } else {
                        ctxBar.innerHTML = '';
                    }
                }

                listEl.classList.remove('grid', 'grid-cols-2', 'sm:grid-cols-3', 'gap-2');
                const renderB2bBtn = (p) => {
                    const hit = (typeof window.findSingleB2BMatchForStock === 'function') ? window.findSingleB2BMatchForStock(p) : null;
                    if (!hit) return '';
                    return `<button type="button" onclick="jumpToB2BReorder('${String(hit.id).replace(/'/g, '')}', '${hit._src}')" class="mt-1 px-2 py-0.5 rounded-lg bg-amber-100 border border-amber-300 text-amber-950 text-[12px] font-black">🔥 Available in B2B Market — Reorder Now (₹${Number(hit.price || 0)}) →</button>`;
                };

                if (mode === 'reorder') {
                    const rows = window.vbkRankSearchResults(buildAutoOrderRows().filter(r => !q || String(r.p.name || '').toLowerCase().includes(q)), q, r => r.p);
                    listEl.innerHTML = rows.length ? `<div class="bg-white rounded-2xl border border-slate-200 overflow-x-auto"><table class="w-full text-xs text-left"><thead class="bg-slate-900 text-amber-200 text-[10px] uppercase"><tr><th class="p-2.5">Item</th><th class="p-2.5">Left</th><th class="p-2.5">Order Qty</th><th class="p-2.5">Est. Cost</th></tr></thead><tbody class="divide-y divide-slate-100">${rows.map(r => `<tr class="bg-white text-slate-900"><td class="p-2.5 font-black">${esc(r.p.name)}${renderB2bBtn(r.p) ? '<div>' + renderB2bBtn(r.p) + '</div>' : ''}</td><td class="p-2.5 text-rose-700 font-black">${r.p.stock}</td><td class="p-2.5 font-black text-emerald-700">+${r.recQty}</td><td class="p-2.5 font-bold">₹${r.estCost.toLocaleString('en-IN')}</td></tr>`).join('')}</tbody></table></div>` : `<div class="bg-white p-6 rounded-2xl border text-center text-xs text-slate-500">🎉 All stocks are well-stocked! Nothing to reorder.</div>`;
                    return;
                }

                if (mode === 'audit') {
                    const rows = filterQ(all);
                    listEl.innerHTML = rows.length ? `<div class="bg-white rounded-2xl border border-slate-200 overflow-x-auto"><table class="w-full text-xs text-left"><thead class="bg-slate-900 text-emerald-300 text-[10px] uppercase"><tr><th class="p-2.5">Item</th><th class="p-2.5">App Count</th><th class="p-2.5">Real Count</th><th class="p-2.5">Diff</th></tr></thead><tbody class="divide-y divide-slate-100">${rows.map(p => {
                        const dVal = auditDraft[String(p.id)];
                        const diff = (dVal !== undefined && dVal !== '') ? Number(dVal) - Number(p.stock || 0) : null;
                        return `<tr class="bg-white text-slate-900"><td class="p-2.5 font-black">${esc(p.name)}</td><td class="p-2.5 font-bold">${p.stock}</td><td class="p-2.5"><input type="number" step="any" min="0" value="${dVal ?? ''}" placeholder="${p.stock}" oninput="advSetAuditVal('${String(p.id).replace(/'/g, '')}', this.value)" class="w-20 px-2 py-1 rounded-lg border border-slate-300 font-bold text-xs"/></td><td class="p-2.5 font-black ${diff === null ? 'text-slate-400' : (diff < 0 ? 'text-rose-600' : (diff > 0 ? 'text-emerald-600' : 'text-slate-500'))}">${diff === null ? '—' : (diff > 0 ? '+' + diff : diff)}</td></tr>`;
                    }).join('')}</tbody></table></div>` : `<div class="bg-white p-6 rounded-2xl border text-center text-xs text-slate-500">No items found.</div>`;
                    return;
                }

                if (mode === 'dead' && typeof window.vbkRenderDeadStock === 'function') {
                    window.vbkRenderDeadStock(listEl, all);
                    return;
                }
                const srcArr = mode === 'expiry' ? expArr : (mode === 'dead' ? deadArr : (mode === 'lowmargin' ? lowMarginArr : all));
                const rows = filterQ(srcArr);
                if (!rows.length) {
                    const emptyMsg = mode === 'expiry' ? '✅ No expiring/expired items right now.' : (mode === 'dead' ? '🎉 Zero dead stock! All items sold recently.' : (mode === 'lowmargin' ? '✅ Every product has healthy margin (10%+).' : 'No stock items match.'));
                    listEl.innerHTML = `<div class="bg-white p-6 rounded-2xl border text-center text-xs text-slate-500 font-semibold">${emptyMsg}</div>`;
                    return;
                }
                listEl.innerHTML = `<div class="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm"><table class="w-full text-xs text-left min-w-[540px]"><thead class="bg-slate-900 text-amber-200 text-[10px] uppercase"><tr><th class="p-2.5">Item</th><th class="p-2.5">Buy ₹</th><th class="p-2.5">Sell ₹</th><th class="p-2.5">Profit</th><th class="p-2.5 text-center">Live Stock</th><th class="p-2.5 text-right">Action</th></tr></thead><tbody class="divide-y divide-slate-100">${rows.map(p => {
                    const sid = String(p.id).replace(/'/g, '');
                    const buy = Number(p.buy || 0), sell = Number(p.sell || 0);
                    const pft = sell - buy;
                    const pftPct = sell > 0 ? Math.round((pft / sell) * 100) : 0;
                    const badMgn = pft <= 0 || pftPct < 10;
                    return `<tr class="bg-white text-slate-900 hover:bg-slate-50 ${badMgn && mode === 'lowmargin' ? 'bg-rose-50/70' : ''}">
                        <td class="p-2.5">
                            <div class="flex items-center gap-2 min-w-[140px]">
                                <img src="${vbkSafeUrl(getProductImageSrc(p))}" class="w-8 h-8 rounded-lg object-cover border shrink-0"/>
                                <div class="min-w-0">
                                    <div class="font-black truncate max-w-[150px]">${esc(p.name)}</div>
                                    <div class="text-[12px] text-slate-500 truncate">${p.expiry ? 'Exp ' + esc(p.expiry) : esc(p.category || 'General')}</div>
                                    ${renderB2bBtn(p)}
                                </div>
                            </div>
                        </td>
                        <td class="p-2.5"><button type="button" onclick="advQuickEditRate('${sid}','buy')" class="px-2 py-0.5 rounded bg-slate-100 hover:bg-amber-100 font-bold">₹${buy}</button></td>
                        <td class="p-2.5"><button type="button" onclick="advQuickEditRate('${sid}','sell')" class="px-2 py-0.5 rounded bg-emerald-50 hover:bg-amber-100 text-emerald-800 font-black">₹${sell}</button></td>
                        <td class="p-2.5 font-black ${badMgn ? 'text-rose-600' : 'text-emerald-700'}">${pft < 0 ? '-' : '+'}₹${Math.abs(Math.round(pft))} <span class="text-[9px] font-bold">(${pftPct}%)</span></td>
                        <td class="p-2.5"><div class="flex items-center justify-center gap-1"><button type="button" onclick="advAdjustStock('${sid}',-1)" class="w-6 h-6 rounded-lg bg-slate-200 font-black">−</button><span class="min-w-[30px] text-center font-black ${Number(p.stock) <= 0 ? 'text-rose-600' : (Number(p.stock) < 10 ? 'text-amber-600' : 'text-slate-900')}">${p.stock}</span><button type="button" onclick="advAdjustStock('${sid}',1)" class="w-6 h-6 rounded-lg bg-emerald-200 text-emerald-950 font-black">+</button></div></td>
                        <td class="p-2.5 text-right whitespace-nowrap">
                            ${mode === 'expiry'
                                ? `<button type="button" onclick="advApplyExpiryOffer('${sid}',10)" class="px-1.5 py-1 rounded bg-amber-200 text-amber-950 text-[12px] font-black mr-1">-10%</button><button type="button" onclick="advApplyExpiryOffer('${sid}',20)" class="px-1.5 py-1 rounded bg-rose-200 text-rose-950 text-[12px] font-black">-20%</button>`
                                : `<button type="button" onclick="if(typeof openEditStockModal==='function') openEditStockModal('${sid}')" class="px-2 py-1 rounded bg-indigo-50 text-indigo-800 text-[12px] font-black mr-1">Edit</button><button type="button" onclick="deleteStockProduct('${sid}')" class="px-2 py-1 rounded bg-rose-100 text-rose-700 text-[12px] font-black">✕</button>`}
                        </td>
                    </tr>`;
                }).join('')}</tbody></table></div>`;
            };

            // 5. Offline-Ready Local Voice/Text Billing Command Bar
            window.submitFsAiOfflineCmd = function () {
                const inp = document.getElementById('fsAiOfflineCmdInp');
                if (!inp) return;
                const raw = String(inp.value || '').trim();
                if (!raw) return;
                inp.value = '';
                const beforeLen = (window.currentUser && currentUser.cart ? currentUser.cart.reduce((s, c) => s + Number(c.qty || 0), 0) : 0);
                if (typeof window.handleBillingVoiceSpoken === 'function') {
                    window.handleBillingVoiceSpoken(raw);
                }
                const afterLen = (window.currentUser && currentUser.cart ? currentUser.cart.reduce((s, c) => s + Number(c.qty || 0), 0) : 0);
                if (afterLen === beforeLen && window.currentUser && Array.isArray(currentUser.products)) {
                    const snMatch = raw.match(/(?:serial|sn|#)?\s*([a-z0-9-]{2,})/i);
                    const code = snMatch ? snMatch[1].toLowerCase() : raw.toLowerCase();
                    const p = currentUser.products.find(x =>
                        String(x.serialNo || '').toLowerCase() === code ||
                        String(x.barcode || '').toLowerCase() === code ||
                        String(x.name || '').toLowerCase().includes(raw.toLowerCase())
                    );
                    if (p && typeof window.addToCart === 'function') {
                        window.addToCart(p.id, 1);
                        if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                        if (typeof setBillingAiStatus === 'function') setBillingAiStatus(`⚡ Offline Added: ${p.name}`);
                    }
                }
                if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
                if (typeof renderAll === 'function') renderAll();
            };

            const refreshExtras = () => {
                try { window.renderB2bLiveTrainTicker(); } catch (_) { }
                try { window.renderTopSalesTodayStrip(); } catch (_) { }
                try { window.renderSimB2bComparePanel(); } catch (_) { }
            };

            const prevRenderAllExtra = window.renderAll;
            if (typeof prevRenderAllExtra === 'function') {
                window.renderAll = function () {
                    const r = prevRenderAllExtra.apply(this, arguments);
                    refreshExtras();
                    return r;
                };
            }
            const prevOpenMainExtra = window.openMainApp;
            if (typeof prevOpenMainExtra === 'function') {
                window.openMainApp = function () {
                    const r = prevOpenMainExtra.apply(this, arguments);
                    setTimeout(refreshExtras, 120);
                    return r;
                };
            }
            window.addEventListener('vbk:products-updated', () => setTimeout(refreshExtras, 80));
            /* Simple+Advance both: build train when its wrapper becomes visible (mode switch) */
            setInterval(() => { try { window.renderB2bLiveTrainTicker(); } catch (_) {} }, 900);
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(refreshExtras, 400), { once: true });
            else setTimeout(refreshExtras, 400);
        })();
    