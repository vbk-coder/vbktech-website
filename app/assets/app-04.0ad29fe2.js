
        // =========================================================================
        // VBK v33 SUPER ENGINE
        // =========================================================================

        // --- 1. SECRET 5-TAP LOGIN DEMO BYPASS ---
        let _vbkAuthTapCount = 0;
        let _vbkAuthTapTimer = null;
        function handleSecretAuthFiveTap() {
            /* SECURITY: secret 5-tap login bypass removed. */
            return false;
        }

        // --- 2. ENHANCED LOOSE / NON-BARCODE WEIGHT BILLING ---
        function autoDetectLooseCategory(nameOverride) {
            const nm = tamilToLatin(((nameOverride !== undefined ? nameOverride : (document.getElementById('looseCustomName')?.value || ''))).toLowerCase());
            const sel = document.getElementById('looseCategorySel');
            if (!sel || !nm) return;
            if (/masala|sakthi|aachi|turmeric|manjal|chilli|milagai|pepper|milagu|jeera|seeragam|sombu|elakkai|krambu|pattai|powder|thool|podi/.test(nm)) sel.value = 'Masalas';
            else if (/oil|ennai|ghee|nei|badam|cashew|mundhiri|pista|seed|ellu|kadalai|groundnut|peanut/.test(nm)) sel.value = 'Seeds & Oils';
            else if (/onion|vengayam|tomato|thakkali|potato|urulai|carrot|beans|brinjal|kathirikai|ginger|inji|garlic|poondu|keerai|cabbage/.test(nm)) sel.value = 'Vegetables';
            else if (/apple|banana|vazhai|mango|orange|grape|thiratchai|melon|guava|papaya|pomegranate/.test(nm)) sel.value = 'Fruits';
            else if (/milk|paal|curd|thayir|butter|vennai|paneer|cheese|ice cream/.test(nm)) sel.value = 'Dairy';
            else if (/biscuit|chips|mixture|murukku|chocolate|candy|cake|laddu|halwa|noodles|maggi/.test(nm)) sel.value = 'Snacks';
            else if (/rice|arisi|dal|paruppu|sugar|sarkarai|salt|uppu|wheat|gothumai|atta|maida|rava|flour|maavu/.test(nm)) sel.value = 'Grocery';
            else sel.value = 'General';
        }

        // --- Loose item helpers centralized in standalone Loose Items engine (prevents stale overrides) ---

        // --- 3. DAILY REWARD TASKS + LIVE 2-HOUR APP TIME TRACKER ---
        function getTodayTaskStats() {
            if (!currentUser) return {};
            const todayKey = new Date().toISOString().slice(0, 10);
            currentUser.dailyTasks = currentUser.dailyTasks || {};
            if (currentUser.dailyTasks.date !== todayKey) {
                currentUser.dailyTasks = {
                    date: todayKey,
                    bills: 0,
                    barcodeScans: 0,
                    voiceBills: 0,
                    minutesSpent: 0,
                    claimed: {}
                };
                saveUser();
            }
            // Sync bills count from today's actual sales
            const startDay = new Date(); startDay.setHours(0, 0, 0, 0);
            const todaySalesCount = (currentUser.sales || []).filter(s => s.ts && s.ts >= startDay.getTime()).length;
            currentUser.dailyTasks.bills = Math.max(currentUser.dailyTasks.bills || 0, todaySalesCount);
            return currentUser.dailyTasks;
        }

        // Track 1 minute every 60 seconds while app is open
        setInterval(() => {
            if (currentUser && !document.hidden) {
                const dt = getTodayTaskStats();
                dt.minutesSpent = (dt.minutesSpent || 0) + 1;
                saveUser();
            }
        }, 60000);

        // Track barcode scans & voice bills automatically
        const _origBarcodeVal = handleScannedBarcodeValue;
        handleScannedBarcodeValue = function (rawCode) {
            if (currentUser && rawCode && rawCode.trim()) {
                const dt = getTodayTaskStats();
                dt.barcodeScans = (dt.barcodeScans || 0) + 1;
                saveUser();
            }
            return _origBarcodeVal(rawCode);
        };

        function claimRewardTask(taskId, coins) {
            const dt = getTodayTaskStats();
            dt.claimed = dt.claimed || {};
            if (dt.claimed[taskId]) return alert('Task reward already claimed today!');
            dt.claimed[taskId] = true;
            currentUser.rewardPoints = (currentUser.rewardPoints || 0) + coins;
            saveUser();
            openLeftHubTool('rewards');
            alert(`🎉 +${coins} VBK Coins credited!`);
        }

        function jumpToTaskTab(dest) {
            closeLeftHubDrawer();
            if (dest === 'refer') { openProfileDrawer(); openAdvTool('refer_store'); }
            else if (dest === 'b2b') { setAppMode('advance'); setAdvanceTab('b2b'); }
            else if (dest === 'billing') { setAppMode('simple'); setSimpleTab('billing'); }
            else if (dest === 'barcode') { setAppMode('simple'); setSimpleTab('billing'); setTimeout(openVbkBarcodeScanner, 200); }
            else if (dest === 'watch') { openProfileDrawer(); openAdvTool('watch_earn'); }
        }

        // --- 4. JOLLY MODERATED CHAT (PHOTOS + VIDEOS + BLOCK LINKS / PHONES / 18+ + 5 ACTIVITIES) ---
        let pendingChatMediaType = '';
        let pendingChatMediaFile = null;
        function attachChatVideoFile(e) {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            const fn = (f.name || '').toLowerCase();
            if (/(porn|xxx|nude|sex|18\+|nsfw|adult|hentai)/.test(fn)) {
                return alert('🚫 18+ / Adult content is strictly blocked on VBK Community Chat!');
            }
            if (f.size > 15 * 1024 * 1024) return alert('Keep photo/video under 15 MB.');
            pendingChatMediaFile = f;
            pendingChatVideoUrl = URL.createObjectURL(f);
            pendingChatVideoName = f.name;
            pendingChatMediaType = f.type.startsWith('image/') ? 'image' : 'video';
            const bar = document.getElementById('chatVideoPreviewBar');
            const lbl = document.getElementById('chatVideoFileName');
            if (lbl) lbl.textContent = (pendingChatMediaType === 'image' ? '🖼️ Photo: ' : '🎥 Video: ') + f.name;
            if (bar) bar.classList.remove('hidden');
        }

        function isChatMessageAllowed(txt) {
            const s = (txt || '').toLowerCase();
            if (/(https?:\/\/|www\.|\.[a-z]{2,4}\/|wa\.me|t\.me|bit\.ly|instagram\.com|youtube\.com|youtu\.be)/i.test(s)) {
                return { ok: false, reason: '🚫 Links share panna mudiyathu (No external links allowed).' };
            }
            const digitsOnly = s.replace(/\D/g, '');
            if (digitsOnly.length >= 10 || /(\+91[\s-]?\d{5}|\b[6-9]\d{9}\b)/.test(s)) {
                return { ok: false, reason: '🚫 Contact / Phone numbers share panna mudiyathu!' };
            }
            if (/(porn|xxx|nude|sex|18\+|nsfw|adult video|xvideos|xnxx|fuck|bitch|boobs)/i.test(s)) {
                return { ok: false, reason: '🚫 18+ / Adult content strictly not allowed!' };
            }
            return { ok: true };
        }

        function insertChatQuickEmoji(em) {
            const inp = document.getElementById('chatMsgInput');
            if (inp) { inp.value = (inp.value || '') + ' ' + em; inp.focus(); }
        }

        function dropJollyChatActivity(kind) {
            if (!navigator.onLine) return alert('Net is off.');
            let text = '';
            if (kind === 'joke') {
                ensure1000TamilJokes();
                text = '😂 Joke Drop: ' + TAMIL_50_JOKES[Math.floor(Math.random() * TAMIL_50_JOKES.length)];
            } else if (kind === 'poll') {
                text = '📊 Mini Poll: Innaiku unga kadai business epdi pogudhu? Reply pannunga: 🔥 Mass | 😊 Normal | ☕ Tea Break!';
            } else if (kind === 'icebreaker') {
                const qs = [
                    '🎲 Fun Question: Unga kadai-la fastest-aa sell aagura item edhu?',
                    '🎲 Fun Question: Morning kadai open panna udane first Tea-aa illa Coffee-aa? ☕',
                    '🎲 Fun Question: Customer ketta romba funny-aana discount request enna? 😂'
                ];
                text = qs[Math.floor(Math.random() * qs.length)];
            } else if (kind === 'cheer') {
                text = '🎉👏🙌 Clap Blast! Ellarukum innaiku super profit & happy customers varattum! 🔥✨';
            }
            const jollyMsg = {
                id: Date.now(), fromId: currentUser.uniqueId, fromName: currentUser.shopName,
                toId: 'PUBLIC', tradeType: activeChatChannel, text, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            b2bStore.chats.push(jollyMsg);
            currentUser.lastSeenChatCount = b2bStore.chats.length;
            saveUser(); saveB2B();
            if (window.vbkSupabaseSync) window.vbkSupabaseSync.sendChatMessage(jollyMsg);
            renderChatMessages();
        }

        sendDirectChatMessage = async function () {
            if (!navigator.onLine) return alert('Net is off. Turn on internet to chat.');
            const text = (document.getElementById('chatMsgInput').value || '').trim();
            if (!text && !pendingChatVideoUrl) return;
            const modChk = isChatMessageAllowed(text);
            if (!modChk.ok) return alert(modChk.reason);

            let finalMediaUrl = pendingChatVideoUrl || '';
            const mediaFile = pendingChatMediaFile;
            const mediaType = pendingChatMediaType;
            const mediaName = pendingChatVideoName;

            if (mediaFile && window.vbkSupabaseSync) {
                const up = await window.vbkSupabaseSync.uploadFileToStorage(mediaFile, 'chat');
                if (up && up.publicUrl) finalMediaUrl = up.publicUrl;
            }

            const chatMsg = {
                id: Date.now(),
                fromId: currentUser.uniqueId,
                fromName: currentUser.shopName,
                toId: 'PUBLIC',
                tradeType: activeChatChannel,
                text: text || ((mediaType === 'image' ? '🖼️ Shared photo: ' : '🎥 Shared video: ') + mediaName),
                videoUrl: mediaType === 'video' ? finalMediaUrl : '',
                imageUrl: mediaType === 'image' ? finalMediaUrl : '',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            b2bStore.chats.push(chatMsg);
            currentUser.lastSeenChatCount = b2bStore.chats.length;
            document.getElementById('chatMsgInput').value = '';
            clearPendingChatVideo();
            pendingChatMediaType = '';
            pendingChatMediaFile = null;
            saveUser(); saveB2B();
            if (window.vbkSupabaseSync) window.vbkSupabaseSync.sendChatMessage(chatMsg);
            renderChatMessages();
        };

        renderChatMessages = function () {
            const box = document.getElementById('chatMessagesBox');
            if (!box) return;
            const allMsgs = b2bStore.chats || [];
            ['Chat', 'Buy Stock', 'Sell Stock', 'Whole Chat'].forEach(k => {
                const cntEl = document.getElementById('chatCnt_' + k);
                if (cntEl) cntEl.textContent = allMsgs.filter(m => (m.tradeType || 'Chat') === k).length;
            });
            const msgs = allMsgs.filter(m => (m.tradeType || 'Chat') === activeChatChannel);
            box.innerHTML = msgs.length ? msgs.map(m => {
                const mine = m.fromId === currentUser.uniqueId;
                const vidHtml = m.videoUrl ? `<video src="${vbkSafeUrl(m.videoUrl)}" controls playsinline class="w-full max-h-44 rounded-xl mt-2 border border-white/15 bg-black"></video>` : '';
                const imgHtml = m.imageUrl ? `<img src="${vbkSafeUrl(m.imageUrl)}" alt="Photo" class="w-full max-h-48 object-cover rounded-xl mt-2 border border-white/15" />` : '';
                return `<div class="${mine ? 'ml-auto bg-[#232d48] text-white border border-amber-300/40' : 'mr-auto bg-[#122b30] text-emerald-50 border border-emerald-400/35'} max-w-[90%] p-3 rounded-2xl shadow-md space-y-1">
          <div class="flex items-center justify-between gap-2 text-[10px]">
            <span class="font-extrabold ${mine ? 'text-amber-300' : 'text-emerald-300'}">${admEscHtml(mine ? 'You (' + (m.fromName || m.fromId) + ')' : (m.fromName || m.fromId))}</span>
            <span class="text-slate-300/70 font-mono">${admEscHtml(m.time)}</span>
          </div>
          <div class="text-[12.5px] leading-relaxed text-white">${admEscHtml(m.text)}</div>
          ${imgHtml}${vidHtml}
        </div>`;
            }).join('') : `<div class="py-10 text-center text-slate-300 text-xs">🎉 Jolly VBK Channel ready! Tap a fun activity above, type a message, or share a photo/video!</div>`;
            box.scrollTop = box.scrollHeight;
        };

        // --- 5. MY CUSTOMERS CRM & PER-CUSTOMER CHAT/NOTES LOG + ORDER DEALER RATING (1-5 STARS) ---
        let activeCustomerCrmId = null;
        function addMyCustomerRecord() {
            const name = (document.getElementById('mcNameInp')?.value || '').trim();
            const phone = (document.getElementById('mcPhoneInp')?.value || '').trim();
            const place = (document.getElementById('mcPlaceInp')?.value || '').trim();
            if (!name) return alert('Enter Customer Name');
            currentUser.myCustomers = currentUser.myCustomers || [];
            const rec = { id: Date.now(), name, phone, place, chats: [{ text: 'Customer added to My Customers', time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }] };
            currentUser.myCustomers.unshift(rec);
            activeCustomerCrmId = rec.id;
            saveUser();
            openAdvTool('my_customers');
        }
        function selectMyCustomerCrm(id) { activeCustomerCrmId = id; openAdvTool('my_customers'); }
        function addMyCustomerChatNote() {
            const inp = document.getElementById('mcChatInp');
            const txt = (inp?.value || '').trim();
            if (!txt || !activeCustomerCrmId) return;
            const c = (currentUser.myCustomers || []).find(x => x.id === activeCustomerCrmId);
            if (!c) return;
            c.chats = c.chats || [];
            c.chats.push({ text: txt, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
            saveUser();
            openAdvTool('my_customers');
        }
        function delMyCustomerRecord(id) {
            if (!confirm('Remove this customer?')) return;
            currentUser.myCustomers = (currentUser.myCustomers || []).filter(x => x.id !== id);
            if (activeCustomerCrmId === id) activeCustomerCrmId = null;
            saveUser();
            openAdvTool('my_customers');
        }
        function rateB2BDealerOrder(ticketId, stars) {
            const ord = (b2bStore.b2bOrders || []).find(o => o.ticketId === ticketId);
            if (!ord) return;
            ord.dealerRating = stars;
            ord.received = true;
            // Also record rating on seller user profile if present
            if (usersDb[ord.sellerId]) {
                usersDb[ord.sellerId].dealerRatingsReceived = usersDb[ord.sellerId].dealerRatingsReceived || [];
                usersDb[ord.sellerId].dealerRatingsReceived.push(stars);
                saveUsers();
            }
            saveB2B();
            openAdvTool('orders');
            alert(`⭐ Rated Dealer ${ord.sellerId}: ${stars}/5 Stars! Trust Score updated.`);
        }

        const _origOpenAdvToolV33 = openAdvTool;
        openAdvTool = function (tool) {
            if (tool === 'my_customers') {
                activeAdvTool = 'my_customers';
                const panel = document.getElementById('advToolPanel');
                const list = currentUser.myCustomers || [];
                const sel = list.find(x => x.id === activeCustomerCrmId) || list[0] || null;
                if (sel) activeCustomerCrmId = sel.id;
                panel.innerHTML = `
          <div class="font-extrabold text-cyan-200 text-sm">👥 My Customers (${list.length})</div>
          <div class="grid grid-cols-2 gap-1.5 text-xs">
            <input id="mcNameInp" type="text" placeholder="Customer Name *" class="px-2.5 py-1.5 rounded-lg border" />
            <input id="mcPhoneInp" type="tel" placeholder="Phone" class="px-2.5 py-1.5 rounded-lg border" />
            <input id="mcPlaceInp" type="text" placeholder="Place / Street" class="px-2.5 py-1.5 rounded-lg border" />
            <button type="button" onclick="addMyCustomerRecord()" class="py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-black">+ Add</button>
          </div>
          <div class="flex gap-1.5 overflow-x-auto no-scrollbar py-1">${list.map(c => `<button type="button" onclick="selectMyCustomerCrm(${vbkIdArg(c.id)})" class="px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${sel && sel.id === c.id ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-200'}">${admEscHtml(c.name)}</button>`).join('') || '<span class="text-slate-400 text-[11px]">Add your shop customers above</span>'}</div>
          ${sel ? `
            <div class="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-2">
              <div class="flex justify-between items-center text-[11px]">
                <div><b class="text-amber-200">${admEscHtml(sel.name)}</b> • ${admEscHtml(sel.phone || 'No phone')} • ${admEscHtml(sel.place || '')}</div>
                <button type="button" onclick="delMyCustomerRecord(${vbkIdArg(sel.id)})" class="text-rose-400 font-bold">✕</button>
              </div>
              <div class="max-h-28 overflow-y-auto space-y-1 text-[11px]">${(sel.chats || []).map(ch => `<div class="p-1.5 rounded-lg bg-black/40 flex justify-between gap-2"><span>${admEscHtml(ch.text)}</span><span class="text-[9px] text-slate-400 shrink-0">${admEscHtml(ch.time)}</span></div>`).join('')}</div>
              <div class="flex gap-1.5">
                <input id="mcChatInp" onkeydown="if(event.key==='Enter') addMyCustomerChatNote()" type="text" placeholder="Add customer chat / order note..." class="flex-1 px-2.5 py-1.5 rounded-lg border text-xs" />
                <button type="button" onclick="addMyCustomerChatNote()" class="px-3 py-1.5 rounded-lg bg-cyan-400 text-slate-950 font-black text-xs">Send</button>
              </div>
            </div>` : ''}`;
                return;
            }
            _origOpenAdvToolV33(tool);
            if (tool === 'orders') {
                const panel = document.getElementById('advToolPanel');
                const sent = (b2bStore.b2bOrders || []).filter(o => o.buyerId === currentUser.uniqueId);
                if (panel && sent.length) {
                    const ratingWrap = document.createElement('div');
                    ratingWrap.className = 'pt-2 border-t border-slate-200 space-y-1.5';
                    ratingWrap.innerHTML = `<div class="text-[11px] font-extrabold text-slate-800">⭐ Dealer Rating (1–5)</div>` + sent.map(o => `
            <div class="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-[10px]">
              <span class="truncate font-bold text-slate-700">${admEscHtml(o.ticketId)} • ${admEscHtml(o.productName)}</span>
              <div class="flex gap-1 shrink-0">${[1, 2, 3, 4, 5].map(st => `<button type="button" onclick="rateB2BDealerOrder('${o.ticketId}', ${st})" class="px-1.5 py-0.5 rounded ${o.dealerRating >= st ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 text-slate-700'} font-black text-[10px]">${st}★</button>`).join('')}</div>
            </div>`).join('');
                    panel.appendChild(ratingWrap);
                }
            }
        };

        // --- 6. UPGRADED TRUST SCORE (EXACT CRITERIA: SOLD, BOUGHT, PHONE+GMAIL, 30 BILLS/DAY, DEALER 1-5 RATING) + REWARD TASKS ---
        calculateTrustScore = function () {
            if (!currentUser) return { score: 0, tier: 'Starter', breakdown: [] };
            const soldCount = (currentUser.sales || []).reduce((s, x) => s + (x.items || []).length, 0);
            const boughtCount = (currentUser.stockHistory || []).length + (b2bStore.b2bOrders || []).filter(o => o.buyerId === currentUser.uniqueId).length;
            const phoneOk = !!(currentUser.phone && String(currentUser.phone).length >= 10);
            const gmailOk = !!(currentUser.gmail && currentUser.gmail.includes('@'));
            const todayBills = getTodayTaskStats().bills || 0;
            const ratings = currentUser.dealerRatingsReceived || [];
            const avgRating = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length) : 0;

            const b = [
                { label: `Products Sold (${soldCount} items)`, pts: Math.min(20, soldCount * 2), max: 20, ok: soldCount >= 10, action: 'billing' },
                { label: `Products Bought / Stocked (${boughtCount} orders)`, pts: Math.min(20, boughtCount * 4), max: 20, ok: boughtCount >= 5, action: 'stocks' },
                { label: `Phone & Gmail Connected`, pts: (phoneOk ? 10 : 0) + (gmailOk ? 10 : 0), max: 20, ok: phoneOk && gmailOk, action: 'profile' },
                { label: `Daily 30+ Bills Consistency (${todayBills}/30 today)`, pts: Math.min(20, Math.round((todayBills / 30) * 20)), max: 20, ok: todayBills >= 30, action: 'billing' },
                { label: `Dealer Rating (1–5 ⭐: ${avgRating ? avgRating.toFixed(1) + '/5' : 'No ratings yet'})`, pts: avgRating ? Math.round((avgRating / 5) * 20) : 0, max: 20, ok: avgRating >= 4, action: 'orders' }
            ];
            const score = Math.min(100, b.reduce((s, x) => s + x.pts, 0));
            const tier = score >= 85 ? '💎 Trusted Platinum Dealer' : score >= 65 ? '🥇 Verified Gold Store' : score >= 40 ? '🥈 Rising Silver Store' : '🥉 New Merchant';
            return { score, tier, breakdown: b };
        };

        const _origFixTrust = fixTrustAction;
        fixTrustAction = function (act) {
            if (act === 'orders') { closeLeftHubDrawer(); openProfileDrawer(); openAdvTool('orders'); return; }
            _origFixTrust(act);
        };

        const _origOpenLeftV33 = openLeftHubTool;
        openLeftHubTool = function (tool) {
            _origOpenLeftV33(tool);
            if (tool !== 'rewards') return;
            const panel = document.getElementById('leftHubToolPanel');
            const coins = currentUser.rewardPoints || 0;
            const wal = currentUser.walletBalance || 0;
            const claimedDaily = currentUser.lastRewardClaimDate === new Date().toISOString().slice(0, 10);
            const dt = getTodayTaskStats();
            const tasks = [
                { id: 'bills20', icon: '🧾', title: 'Daily 20 Bills', prog: `${dt.bills || 0}/20`, done: (dt.bills || 0) >= 20, coins: 15, go: 'billing' },
                { id: 'scan10', icon: '📷', title: 'Daily 10 Barcode Scans', prog: `${dt.barcodeScans || 0}/10`, done: (dt.barcodeScans || 0) >= 10, coins: 10, go: 'barcode' },
                { id: 'voice10', icon: '🎙️', title: 'Daily 10 Billing AI Bills', prog: `${dt.voiceBills || 0}/10`, done: (dt.voiceBills || 0) >= 10, coins: 10, go: 'billing' },
                { id: 'time2h', icon: '⏱️', title: 'Spend 2 Hours in App', prog: `${dt.minutesSpent || 0}/120m`, done: (dt.minutesSpent || 0) >= 120, coins: 5, go: '' },
                { id: 'refer', icon: '🎁', title: 'Refer to Friend', prog: 'Tap to Refer', done: false, coins: 50, go: 'refer' },
                { id: 'b2b', icon: '🤝', title: 'Order from B2B / Dealers', prog: 'Tap to Order', done: false, coins: 25, go: 'b2b' },
                { id: 'watch', icon: '📺', title: 'Watch & Earn Ads', prog: 'Tap to Open', done: false, coins: 10, go: 'watch' }
            ];
            const tiers = [{ coins: 100, cash: 10 }, { coins: 500, cash: 50 }, { coins: 1000, cash: 100 }, { coins: 5000, cash: 500 }, { coins: 10000, cash: 1000 }];
            panel.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="font-extrabold text-amber-200 text-sm">🏆 VBK Rewards &amp; Daily Tasks</span>
          <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-black">10 Coins = ₹1</span>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div class="p-2.5 rounded-xl bg-white/5 border border-amber-300/25"><div class="text-[10px] text-slate-400">Your VBK Coins</div><div class="text-xl font-black text-amber-300">🪙 ${coins}</div></div>
          <div class="p-2.5 rounded-xl bg-white/5 border border-emerald-400/25"><div class="text-[10px] text-slate-400">VBK Wallet Cash</div><div class="text-xl font-black text-emerald-300">₹${wal}</div></div>
        </div>
        <button type="button" onclick="claimDailyCheckinReward()" class="w-full py-2 rounded-xl font-black text-xs ${claimedDaily ? 'bg-slate-700 text-slate-400' : 'bg-gradient-to-r from-[#fbf2d0] to-[#e5be5c] text-slate-950 shadow'}">${claimedDaily ? '✓ Daily 5 Coins Claimed' : '🎁 Claim Daily +5 Coins'}</button>
        <div class="space-y-1.5">
          <div class="text-[10px] font-extrabold uppercase text-cyan-300">Daily &amp; Earning Tasks (Tap to Go!)</div>
          ${tasks.map(t => {
                const isClaimed = dt.claimed && dt.claimed[t.id];
                return `<div class="p-2 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2 text-[11px]">
              <button type="button" onclick="${t.go ? `jumpToTaskTab('${t.go}')` : ''}" class="flex items-center gap-2 text-left flex-1 min-w-0">
                <span class="text-base">${t.icon}</span>
                <div class="min-w-0"><div class="font-bold text-white truncate">${admEscHtml(t.title)}</div><div class="text-[9.5px] text-slate-400">${t.prog} • +${t.coins} Coins</div></div>
              </button>
              ${t.done && !isClaimed ? `<button type="button" onclick="claimRewardTask('${t.id}', ${t.coins})" class="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black text-[10px] shrink-0">Claim</button>` : isClaimed ? `<span class="text-[10px] text-emerald-400 font-bold">✓</span>` : t.go ? `<button type="button" onclick="jumpToTaskTab('${t.go}')" class="px-2 py-1 rounded-lg bg-white/10 text-amber-200 font-bold text-[10px] shrink-0">Go →</button>` : `<span class="text-[10px] text-slate-500 font-bold">${t.prog}</span>`}
            </div>`;
            }).join('')}
        </div>
        <div class="space-y-1 pt-1 border-t border-white/10">
          <div class="text-[10px] font-extrabold uppercase text-amber-300">Coins → Real Cash</div>
          ${tiers.map(t => `<div class="flex items-center justify-between p-1.5 rounded-lg bg-white/5 text-[10.5px]"><span>🪙 ${t.coins.toLocaleString('en-IN')} = <b class="text-emerald-300">₹${t.cash}</b></span><button type="button" onclick="redeemCoinsToWallet(${t.coins}, ${t.cash})" class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-black text-[10px]">Redeem</button></div>`).join('')}
        </div>`;
        };

        // --- 7. ENHANCED BILLING AI: REMOVE ALL, REMOVE <ITEM>, +/- EXACT QTY, STOCK OVERFLOW ALERT + QUICK "+ ADD STOCK", BILL CANCEL -> PREVIOUS PAGE ---
        function quickAddStockAndBillFromAlert(pid, neededQty) {
            const p = (currentUser.products || []).find(x => x.id === pid);
            if (!p) return;
            const addVal = Number(prompt(`Add stock for "${p.name}" (Current: ${p.stock}, Needed: ${neededQty}):`, String(Math.max(10, Math.ceil(neededQty)))));
            if (!addVal || addVal <= 0) return;
            p.stock = Number((Number(p.stock || 0) + addVal).toFixed(3));
            saveUser();
            addToCart(p.id, neededQty);
            const box = document.getElementById('billingStockOverflowAlert');
            if (box) box.classList.add('hidden');
            if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
            setBillingAiStatus(`✅ Added +${addVal} stock to ${p.name} & billed ×${neededQty}! Total: ₹${getCartTotal()}`);
        }

        function showBillingStockOverflowAlert(prod, neededQty) {
            const box = document.getElementById('billingStockOverflowAlert');
            if (!box) return;
            box.classList.remove('hidden');
            box.innerHTML = `
        <div class="flex-1 min-w-0">
          <div>⚠️ <b>${admEscHtml(prod.name)}</b> stock pathala! (Irukkuradhu: <b>${prod.stock}</b>, Kettadhu: <b>${neededQty}</b>)</div>
        </div>
        <button type="button" onclick="quickAddStockAndBillFromAlert(${vbkIdArg(prod.id)}, ${neededQty})" class="px-3 py-1.5 rounded-xl bg-emerald-400 text-slate-950 font-black text-[11px] shrink-0 shadow">+ Add Stock &amp; Bill</button>`;
        }

        const _origHandleBillingVoice = handleBillingVoiceSpoken;
        handleBillingVoiceSpoken = function (raw) {
            const q = normalizeSpokenNumbers(raw);
            const overflowBox = document.getElementById('billingStockOverflowAlert');
            if (overflowBox) overflowBox.classList.add('hidden');

            // 1. "Bill Cancel" -> closes Full-Screen Receipt Modal & returns to previous Billing page!
            if (/\b(bill cancel|cancel bill|billa cancel|previous page|go back|back)\b/.test(q)) {
                const recModal = document.getElementById('receiptModal');
                if (recModal && !recModal.classList.contains('hidden')) {
                    closeReceiptModal();
                    setBillingAiStatus('↩️ Bill closed — back to Billing page!');
                    return;
                }
            }

            // 2. "Remove All" / "Clear All" -> deletes entire cart
            if (/\b(remove all|clear all|delete all|ellam remove|full clear|cart clear|clear cart)\b/.test(q)) {
                clearCart();
                if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                setBillingAiStatus('🗑️ Remove All: Full cart cleared!');
                return;
            }

            // 3. "Remove <Product>" (without qty) -> removes that specific product completely from cart
            if (/^\s*(remove|delete|edu)\s+/i.test(q) && !/\d/.test(q)) {
                const prod = matchStoreStockItem(q);
                if (prod) {
                    currentUser.cart = (currentUser.cart || []).filter(c => c.productId !== prod.id);
                    saveUser(); renderAll();
                    if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                    setBillingAiStatus(`🗑️ Removed "${prod.name}" from cart • Total: ₹${getCartTotal()}`);
                    return;
                }
            }

            // 4. Track Voice Bill Task when user says "bill"
            if (/\b(bill|bill podu|checkout|final bill|cash bill|upi bill)\b/.test(q) && !matchStoreStockItem(q)) {
                if ((currentUser.cart || []).length > 0) {
                    const dt = getTodayTaskStats();
                    dt.voiceBills = (dt.voiceBills || 0) + 1;
                    saveUser();
                }
            }

            // 5. Check stock overflow BEFORE delegating so prominent "+ Add Stock" banner shows
            const chunks = q.split(/,| and | apram | appuram | plus |\+/);
            let overflowTriggered = false;
            chunks.forEach(part => {
                const clean = part.trim();
                if (!clean || /\b(vendam|venam|vena|remove|delete|edu|minus|kammi|cancel)\b/i.test(clean)) return;
                const prod = matchStoreStockItem(clean);
                if (!prod) return;
                const parsed = parseSpokenQtyAndWeight(clean, prod);
                const ovCheck = (typeof window.vbkParseSpokenWeightAndOverride === 'function') ? window.vbkParseSpokenWeightAndOverride(clean) : null;
                if (ovCheck && ovCheck.overridePrice > 0) return;
                const inCart = (currentUser.cart || []).filter(c => c.productId === prod.id).reduce((s, c) => s + Number(c.qty || 0), 0);
                if (Number(prod.stock) <= 0 || Number((inCart + parsed.qty).toFixed(3)) > Number(prod.stock)) {
                    showBillingStockOverflowAlert(prod, parsed.qty);
                    overflowTriggered = true;
                }
            });

            _origHandleBillingVoice(raw);
            if (overflowTriggered) {
                const box = document.getElementById('billingStockOverflowAlert');
                if (box) box.classList.remove('hidden');
            }
        };

        // --- 8. SMART MULTI-LANGUAGE BILL UPLOAD / CAMERA SCANNER (GEMINI 2.5 FLASH VISION + BATCH NO + EXPIRY + MG/G/KG/ML/L/PCS) ---
        async function parseBillImageWithGeminiVision(dataUrl) {
            if (!navigator.onLine) return null;
            const rawKey = (typeof getCheckAiGeminiKey === 'function' ? getCheckAiGeminiKey() : '') || (typeof CHECK_AI_DEFAULT_KEY !== 'undefined' ? CHECK_AI_DEFAULT_KEY : '');
            const key = String(rawKey || '').replace(/[^\x21-\x7E]/g, '').trim();
            if (!key) return null;
            const base64Data = (dataUrl || '').split(',')[1];
            const mimeType = (dataUrl.match(/^data:([^;]+);/) || [])[1] || 'image/jpeg';
            if (!base64Data) return null;

            const prompt = `You are an expert Indian supermarket invoice & bill reader (understands English, Tamil, Tanglish, Hindi, Telugu, printed & handwritten bills).
Extract EVERY product line item from this bill image accurately.
For each item return:
- "name": clean product name
- "qty": numeric quantity
- "unit": exact unit from ["kg","g","mg","l","ml","pcs"]
- "buy": buy price per unit in INR (number)
- "sell": suggested retail selling price in INR (number, ~15% above buy if MRP not printed)
- "expiry": expiry date in YYYY-MM-DD format if visible on bill, else ""
- "batchNo": batch number if visible on bill, else ""

Return ONLY valid raw JSON (no markdown): {"isBill":true,"items":[{"name":"Sakthi Chilli Powder","qty":500,"unit":"g","buy":120,"sell":140,"expiry":"2027-06-01","batchNo":"B104"}]}`;

            const payload = {
                contents: [{
                    role: 'user',
                    parts: [
                        { text: prompt },
                        { inlineData: { mimeType, data: base64Data } }
                    ]
                }],
                generationConfig: { temperature: 0.1, responseMimeType: 'application/json' }
            };

            const encKey = encodeURIComponent(key);
            const routes = [
                `https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent?key=${encKey}`,
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encKey}`
            ];
            for (const url of routes) {
                const ctrl = new AbortController();
                const t = setTimeout(() => ctrl.abort(), 14000);
                try {
                    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctrl.signal });
                    clearTimeout(t);
                    if (!res.ok) continue;
                    const data = await res.json();
                    const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
                    const parsed = JSON.parse(txt.replace(/```json|```/gi, '').trim());
                    if (parsed && Array.isArray(parsed.items)) return parsed;
                } catch (err) {
                    clearTimeout(t);
                }
            }
            return null;
        }

        const _origBillRec = handleSmartBillRecognition;
        handleSmartBillRecognition = async function (e) {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const box = document.getElementById('ocrLoadingBox'), st = document.getElementById('ocrStatusText'), rejectAlert = document.getElementById('billRejectAlert'), reviewArea = document.getElementById('scanReviewArea');
            rejectAlert.classList.add('hidden'); reviewArea.classList.add('hidden'); box.classList.remove('hidden');
            if (st) st.textContent = '✨ AI Reading Bill (Tamil / English / Tanglish + Units, Batch & Expiry)...';

            try {
                const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
                const aiResult = await parseBillImageWithGeminiVision(dataUrl);
                if (aiResult && aiResult.isBill !== false && aiResult.items && aiResult.items.length > 0) {
                    box.classList.add('hidden');
                    document.getElementById('rawOcrPreview').value = '✨ VBK AI Vision Extracted ' + aiResult.items.length + ' item(s) cleanly!';
                    renderScannedConfirmList(aiResult.items);
                    return;
                }
            } catch (err) { }

            // Offline fallback to Tesseract OCR
            if (st) st.textContent = 'Reading bill offline via OCR...';
            return _origBillRec(e);
        };

        renderScannedConfirmList = function (items) {
            pendingScanItems = items.map(it => {
                const detected = detectProductUnitFromSheet(it.name || '');
                return {
                    name: it.name || 'Item',
                    qty: Number(it.qty) || 1,
                    unit: it.unit || detected.unit,
                    buy: Number(it.buy) || 0,
                    sell: Number(it.sell) || Math.round((Number(it.buy) || 0) * 1.15),
                    expiry: it.expiry || '',
                    batchNo: it.batchNo || ''
                };
            });
            document.getElementById('scanReviewArea').classList.remove('hidden');
            document.getElementById('scannedItemsList').innerHTML = pendingScanItems.map((it, i) => `
        <div class="bg-slate-50 p-3 rounded-2xl border space-y-2 text-xs">
          <div class="flex items-center gap-2">
            <img src="${generateProductAutoImage(it.name)}" alt="" class="w-10 h-10 rounded-xl object-cover shrink-0 border" />
            <input value="${admEscHtml(it.name)}" onchange="pendingScanItems[${i}].name=this.value;pendingScanItems[${i}].unit=detectProductUnitFromSheet(this.value).unit;renderScannedConfirmList(pendingScanItems)" class="flex-1 px-2.5 py-1.5 rounded-lg border font-bold" />
            <select onchange="pendingScanItems[${i}].unit=this.value" class="px-2 py-1.5 rounded-lg border font-extrabold text-[11px]">
              <option value="kg" ${it.unit === 'kg' ? 'selected' : ''}>⚖️ Kg</option>
              <option value="g" ${it.unit === 'g' ? 'selected' : ''}>⚖️ Gram (g)</option>
              <option value="mg" ${it.unit === 'mg' ? 'selected' : ''}>⚖️ mg</option>
              <option value="pcs" ${it.unit === 'pcs' ? 'selected' : ''}>🔢 Qty (pcs)</option>
              <option value="l" ${it.unit === 'l' ? 'selected' : ''}>💧 Litre (L)</option>
              <option value="ml" ${it.unit === 'ml' ? 'selected' : ''}>💧 ml</option>
            </select>
          </div>
          <div class="grid grid-cols-3 gap-1.5">
            <input type="number" step="any" value="${it.qty}" onchange="pendingScanItems[${i}].qty=Number(this.value)" placeholder="Qty" class="px-2 py-1 rounded-lg border text-center" />
            <input type="number" step="any" value="${it.buy}" onchange="pendingScanItems[${i}].buy=Number(this.value)" placeholder="Buy ₹" class="px-2 py-1 rounded-lg border text-center" />
            <input type="number" step="any" value="${it.sell}" onchange="pendingScanItems[${i}].sell=Number(this.value)" placeholder="Sell ₹" class="px-2 py-1 rounded-lg border text-center font-bold text-emerald-400" />
          </div>
          <div class="grid grid-cols-2 gap-1.5">
            <input type="text" value="${it.batchNo || ''}" onchange="pendingScanItems[${i}].batchNo=this.value" placeholder="Batch No (Opt)" class="px-2 py-1 rounded-lg border text-[11px] font-mono" />
            <input type="date" value="${admEscHtml(it.expiry || '')}" onchange="pendingScanItems[${i}].expiry=this.value" class="px-2 py-1 rounded-lg border text-[11px]" />
          </div>
        </div>`).join('');
        };

        commitScannedStock = function () {
            const valid = pendingScanItems.filter(it => (it.name || '').trim() && Number(it.qty) > 0);
            if (!valid.length) return alert('Enter valid item name and quantity');
            let batchTotal = 0;
            valid.forEach(it => {
                const clean = it.name.trim();
                let rawUnit = it.unit || detectProductUnitFromSheet(clean).unit;
                let qty = Number(it.qty);
                let storedUnit = rawUnit;
                if (rawUnit === 'g') { qty = Number((qty / 1000).toFixed(3)); storedUnit = 'kg'; }
                else if (rawUnit === 'mg') { qty = Number((qty / 1000000).toFixed(4)); storedUnit = 'kg'; }
                else if (rawUnit === 'ml') { qty = Number((qty / 1000).toFixed(3)); storedUnit = 'l'; }
                const buy = Number(it.buy) || 0, sell = Number(it.sell) || buy;
                batchTotal += qty * buy;
                const ex = currentUser.products.find(p => p.name.toLowerCase() === clean.toLowerCase());
                if (ex) {
                    ex.stock = Number((Number(ex.stock || 0) + qty).toFixed(3));
                    ex.unit = storedUnit;
                    if (buy) ex.buy = buy;
                    if (sell) ex.sell = sell;
                    if (it.expiry) ex.expiry = it.expiry;
                    if (it.batchNo) ex.batchNo = it.batchNo;
                } else {
                    currentUser.products.push({
                        id: Date.now() + Math.random(), name: clean, buy, sell, stock: qty, unit: storedUnit,
                        image: generateProductAutoImage(clean), expiry: it.expiry || '', batchNo: it.batchNo || ''
                    });
                }
            });
            currentUser.stockHistory = currentUser.stockHistory || [];
            currentUser.stockHistory.unshift({
                id: Date.now(), supplier: 'AI Bill Scan Update', date: new Date().toISOString().slice(0, 10),
                itemsSummary: valid.map(v => `${v.name} (${v.qty} ${v.unit}${v.batchNo ? ' • Batch:' + v.batchNo : ''})`).join(', '),
                totalCost: Math.round(batchTotal), billImage: ''
            });
            pendingScanItems = [];
            document.getElementById('scanReviewArea').classList.add('hidden');
            saveUser(); renderAll();
            alert('✅ Stocks updated accurately with Units, Images, Batch No & Expiry Date!');
        };
    