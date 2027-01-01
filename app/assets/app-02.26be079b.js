
        // =========================================================================
        // VBK v31 SUPER SUITE ENGINE
        // (Themes, Screen Dimensions, Left Hub, Secret Door, Fun AI, Doubts AI, 10 New Games, Account Lifecycle)
        // =========================================================================
        const VBK_OFFICIAL_EMAIL = "vbktechautomations@gmail.com";

        // --- 1. THEME ENGINE ---
        function applyVbkTheme(themeId) {
            document.body.setAttribute('data-vbk-theme', themeId || 'sovereign_noir');
            localStorage.setItem('vbk_selected_theme_v31', themeId || 'sovereign_noir');
            if (typeof activeAdvTool !== 'undefined' && activeAdvTool === 'theme') {
                openAdvTool('theme');
            }
        }
        window.addEventListener('DOMContentLoaded', () => {
            const savedTheme = localStorage.getItem('vbk_selected_theme_v31') || 'sovereign_noir';
            document.body.setAttribute('data-vbk-theme', savedTheme);
            const savedDim = localStorage.getItem('vbk_screen_dim_v31') || 'auto';
            applyScreenDimension(savedDim, true);
        });

        // --- 2. SCREEN DIMENSION & ORIENTATION ENGINE ---
        function applyScreenDimension(mode, silent) {
            const classes = ['vbk-dim-mobile-p', 'vbk-dim-mobile-l', 'vbk-dim-tablet-p', 'vbk-dim-tablet-l', 'vbk-dim-windows'];
            document.body.classList.remove(...classes);
            if (mode && mode !== 'auto') document.body.classList.add('vbk-dim-' + mode);
            localStorage.setItem('vbk_screen_dim_v31', mode || 'auto');
            if (!silent && activeLeftHubTool === 'screen') openLeftHubTool('screen');
        }

        // --- 3. ACCOUNT DEACTIVATE & DELETE (ADMIN-ONLY ALERT TO ADMIN PORTAL, ZERO USER NOTIF) ---
        let pendingAccountAction = null;
        function openAccountActionModal(actionType) {
            if (!currentUser) return;
            pendingAccountAction = actionType;
            document.getElementById('accActUid').value = '';
            document.getElementById('accActPwd').value = '';
            document.getElementById('accActReason').value = '';
            if (actionType === 'delete') {
                document.getElementById('accActBadge').textContent = 'Permanent Action';
                document.getElementById('accActTitle').textContent = '🗑️ Delete Account';
                document.getElementById('accActDesc').textContent = 'Enter your Unique ID & Password to permanently delete your account. Your shop data will be removed from this device.';
                document.getElementById('accActConfirmBtn').textContent = 'Delete Permanently';
                document.getElementById('accActConfirmBtn').className = 'py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs';
            } else {
                document.getElementById('accActBadge').textContent = 'Temporary Pause';
                document.getElementById('accActTitle').textContent = '⏸️ Temporary Deactivate';
                document.getElementById('accActDesc').textContent = 'Enter your Unique ID & Password to temporarily deactivate your account. You will be logged out until reactivated.';
                document.getElementById('accActConfirmBtn').textContent = 'Deactivate Account';
                document.getElementById('accActConfirmBtn').className = 'py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs';
            }
            document.getElementById('accountActionModal').classList.remove('hidden');
        }
        function closeAccountActionModal() {
            document.getElementById('accountActionModal').classList.add('hidden');
            pendingAccountAction = null;
        }
        function executeAccountAction() {
            if (!currentUser || !pendingAccountAction) return;
            const uid = (document.getElementById('accActUid').value || '').trim();
            const pwd = (document.getElementById('accActPwd').value || '').trim();
            const reason = (document.getElementById('accActReason').value || '').trim();
            if (uid.toLowerCase() !== (currentUser.uniqueId || '').toLowerCase() || pwd !== currentUser.password) {
                return alert('Unique ID or Password does not match!');
            }
            // Send silent backend alert ONLY to Customer Admin Portal (no customer notification!)
            b2bStore.adminAccountAlerts = b2bStore.adminAccountAlerts || [];
            b2bStore.adminAccountAlerts.unshift({
                id: Date.now(),
                action: pendingAccountAction === 'delete' ? 'DELETED' : 'DEACTIVATED',
                uniqueId: currentUser.uniqueId,
                name: currentUser.name,
                shopName: currentUser.shopName,
                phone: currentUser.phone,
                place: currentUser.place,
                reason: reason || 'User requested',
                time: new Date().toLocaleString()
            });
            saveB2B();

            const targetUid = currentUser.uniqueId;
            if (pendingAccountAction === 'delete') {
                delete usersDb[targetUid];
                saveUsers();
                closeAccountActionModal();
                logoutToAuth();
                alert('Account deleted successfully.');
            } else {
                usersDb[targetUid].deactivated = true;
                saveUsers();
                closeAccountActionModal();
                logoutToAuth();
                alert('Account temporarily deactivated.');
            }
        }
        async function adminReactivateUser(uid) {
            if (!usersDb[uid]) return;
            usersDb[uid].status = 'active';
            usersDb[uid].accessType = usersDb[uid].accessType || 'permanent';
            if (usersDb[uid].accessType === 'permanent') usersDb[uid].trialExpiresAt = null;
            usersDb[uid].deactivated = false;
            saveUsers();
            const sess = getActiveAdminSession();
            if (sess && sess.token && window.vbkSupabaseSync) {
                if (typeof window.vbkSupabaseSync.adminSetCustomerAccess === 'function') {
                    await window.vbkSupabaseSync.adminSetCustomerAccess(sess.token, uid, 'active', usersDb[uid].accessType, usersDb[uid].trialExpiresAt);
                } else if (typeof window.vbkSupabaseSync.adminUpdateCustomer === 'function') {
                    await window.vbkSupabaseSync.adminUpdateCustomer(sess.token, {
                        targetUniqueId: uid,
                        newUniqueId: uid,
                        name: usersDb[uid].name || '',
                        shopName: usersDb[uid].shopName || '',
                        place: usersDb[uid].place || '',
                        state: usersDb[uid].state || 'Tamil Nadu',
                        ledgerBalance: Number(usersDb[uid].ledgerBalance || 0),
                        notes: usersDb[uid].notes || '',
                        deactivated: false
                    });
                }
            }
            renderCustomerAdminDirectory();
            alert('Account ' + uid + ' reactivated!');
        }

        // --- 4. LEFT TOP CORNER HUB DRAWER ---
        let activeLeftHubTool = 'rewards';
        let secretDoorUnlocked = false;
        let funAiHistory = [
            { who: 'ai', text: 'Vanakkam boss! Naan thaan VBK AI 😎 Enna venum? Stock matter-aa, life advice-aa, illa summa kalai-kkanuma? Kelunga, punch-oda reply tharen!' }
        ];
        let doubtsAiHistory = [
            { who: 'ai', text: 'Vanakkam! Naan VBK App Guide AI 🤖 Indha app-la edhu enga iruku, epdi use pannurathu-nu enna venumnaalum kelunga! (Example: "Calculator enga iruku?", "Stock epdi add pannurathu?", "Secret Door epdi open pannurathu?")' }
        ];
        let pendingJobResumeName = '';

        function openLeftHubDrawer() {
            if (!currentUser) return;
            document.getElementById('leftHubDrawer').classList.remove('hidden');
            const pnl = document.getElementById('leftHubPanel');
            if (pnl) { pnl.classList.remove('drawer-slide-left'); void pnl.offsetWidth; pnl.classList.add('drawer-slide-left'); }
            openLeftHubTool(activeLeftHubTool);
        }
        function closeLeftHubDrawer() {
            document.getElementById('leftHubDrawer').classList.add('hidden');
        }

        function calculateTrustScore() {
            if (!currentUser) return { score: 0, breakdown: [] };
            let score = 20;
            const b = [{ label: 'Account Registered', pts: 20, ok: true }];
            const hasProf = !!(currentUser.name && currentUser.shopName && currentUser.place);
            if (hasProf) score += 15;
            b.push({ label: 'Complete Shop Profile', pts: 15, ok: hasProf });
            const hasPhone = !!(currentUser.phone && String(currentUser.phone).length >= 10);
            if (hasPhone) score += 15;
            b.push({ label: 'Verified Phone (+91)', pts: 15, ok: hasPhone });
            const hasProds = (currentUser.products || []).length > 0;
            if (hasProds) score += 15;
            b.push({ label: 'Active Stock Inventory', pts: 15, ok: hasProds });
            const billsPts = Math.min(20, (currentUser.sales || []).length * 4);
            score += billsPts;
            b.push({ label: `Billing Activity (${(currentUser.sales || []).length} bills)`, pts: billsPts, ok: billsPts > 0 });
            const hasGmail = !!(currentUser.gmail);
            if (hasGmail) score += 15;
            b.push({ label: 'Backup Email Linked', pts: 15, ok: hasGmail });
            return { score: Math.min(100, score), breakdown: b };
        }

        function claimDailyCheckinReward() {
            const today = new Date().toISOString().slice(0, 10);
            if (currentUser.lastRewardClaimDate === today) return alert('Today reward already claimed! Naalaiku vaanga.');
            currentUser.lastRewardClaimDate = today;
            currentUser.rewardPoints = (currentUser.rewardPoints || 0) + 25;
            saveUser();
            openLeftHubTool('rewards');
            alert('🎉 +25 VBK Reward Points credited!');
        }

        // --- BACKUP EXPORT / RESTORE (JSON) ---
        // Export includes settings (UPI/GST), held bills and the offline
        // queue. Restore validates the file, asks Merge vs Replace, applies
        // locally (the vbkSupabaseSync restore stub is disabled), then pushes
        // to cloud and reports whether that confirm succeeded.
        const VBK_BACKUP_ARRAY_KEYS = ['products', 'sales', 'expenses', 'stockHistory', 'kadan',
            'notes', 'secretLedger', 'reminders', 'requests', 'voiceCombos', 'cancelledBills',
            'returns', 'preBookings', 'deliveries', 'warranties', 'heldBills', 'offlineBillsQueue',
            'myCustomers', 'customers', 'supplierPayables', 'pettyCash', 'fixedBills'];
        const VBK_BACKUP_OBJECT_KEYS = ['calendarEvents', 'voiceAliases', 'loyalty', 'hwState', 'hardwareConnections'];
        // Settings that may travel in a backup. Deliberately NOT password,
        // uniqueId, role, status or trial fields (account identity/access).
        const VBK_BACKUP_SETTING_KEYS = ['shopName', 'shopUpiId', 'gstin', 'gstPercent', 'lang',
            'masterBankQrImg', 'masterBankQrStoragePath', 'selfBillQrLocked', 'tokenModeOn', 'storeCategory', 'district', 'city', 'place'];

        function vbkBuildBackupPayload() {
            const settings = {};
            VBK_BACKUP_SETTING_KEYS.forEach(k => { if (currentUser[k] !== undefined) settings[k] = currentUser[k]; });
            const payload = {
                version: 3,
                exportedAt: new Date().toISOString(),
                app: 'VSmart Store — Your Wish Your Platform',
                shopName: currentUser.shopName,
                uniqueId: currentUser.uniqueId,
                settings,
                shopUpiId: currentUser.shopUpiId || ''
            };
            VBK_BACKUP_ARRAY_KEYS.forEach(k => { payload[k] = Array.isArray(currentUser[k]) ? currentUser[k] : []; });
            VBK_BACKUP_OBJECT_KEYS.forEach(k => { payload[k] = (currentUser[k] && typeof currentUser[k] === 'object') ? currentUser[k] : {}; });
            return payload;
        }
        window.vbkBuildBackupPayload = vbkBuildBackupPayload;

        async function exportUserDataJson() {
            if (!currentUser) return alert('Please log in first.');
            let payload = vbkBuildBackupPayload();
            if (window.vbkSupabaseSync && navigator.onLine &&
                typeof window.vbkSupabaseSync.exportBackupData === 'function') {
                try {
                    const res = await window.vbkSupabaseSync.exportBackupData();
                    if (res && res.payload && typeof res.payload === 'object') {
                        // Cloud payload wins for data, local fills settings/held/offline.
                        payload = Object.assign({}, payload, res.payload, {
                            settings: payload.settings, shopUpiId: payload.shopUpiId,
                            heldBills: payload.heldBills, offlineBillsQueue: payload.offlineBillsQueue
                        });
                    }
                } catch (_) { /* local payload is complete on its own */ }
            }
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `VBK_Backup_${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }

        // Pure validation/normalisation (also used by tests): returns
        // {ok, error?, data:{arrays, objects, settings, meta}}.
        function vbkValidateBackupData(data) {
            if (!data || typeof data !== 'object' || Array.isArray(data)) {
                return { ok: false, error: 'Backup file JSON object illa.' };
            }
            const arrays = {};
            const pick = (key, legacyKey) => {
                const v = Array.isArray(data[key]) ? data[key]
                    : (legacyKey && Array.isArray(data[legacyKey]) ? data[legacyKey] : null);
                if (v) arrays[key] = v.filter(x => x && typeof x === 'object' && !Array.isArray(x));
            };
            VBK_BACKUP_ARRAY_KEYS.forEach(k => pick(k));
            pick('products', 'inventory');
            pick('sales', 'salesHistory');
            const objects = {};
            VBK_BACKUP_OBJECT_KEYS.forEach(k => {
                if (data[k] && typeof data[k] === 'object' && !Array.isArray(data[k])) objects[k] = data[k];
            });
            const settings = {};
            const rawSettings = (data.settings && typeof data.settings === 'object') ? data.settings
                : ((data.userProfile && typeof data.userProfile === 'object') ? data.userProfile : {});
            VBK_BACKUP_SETTING_KEYS.forEach(k => { if (rawSettings[k] !== undefined) settings[k] = rawSettings[k]; });
            if (typeof data.shopUpiId === 'string') settings.shopUpiId = data.shopUpiId;
            if (settings.shopUpiId !== undefined &&
                !(typeof settings.shopUpiId === 'string' && (settings.shopUpiId === '' || settings.shopUpiId.includes('@')))) {
                delete settings.shopUpiId; // never restore a malformed UPI ID
            }
            if (settings.masterBankQrImg !== undefined &&
                !(typeof settings.masterBankQrImg === 'string' &&
                    (settings.masterBankQrImg === '' || settings.masterBankQrImg.startsWith('data:image/') ||
                     settings.masterBankQrImg.startsWith('https://')))) {
                delete settings.masterBankQrImg;
            }
            if (settings.masterBankQrStoragePath !== undefined &&
                !(typeof settings.masterBankQrStoragePath === 'string' &&
                    settings.masterBankQrStoragePath.length < 512 &&
                    !settings.masterBankQrStoragePath.includes('..'))) {
                delete settings.masterBankQrStoragePath;
            }
            const hasContent = Object.keys(arrays).length > 0 || Object.keys(settings).length > 0;
            if (!hasContent) return { ok: false, error: 'Indha file-la restore panna data onnum illa (products/sales/settings edhuvum kedakala).' };
            return {
                ok: true,
                data: {
                    arrays, objects, settings,
                    meta: {
                        exportedAt: data.exportedAt || '', shopName: data.shopName || '',
                        uniqueId: data.uniqueId || '', version: data.version || ''
                    }
                }
            };
        }
        window.vbkValidateBackupData = vbkValidateBackupData;

        // Pure merge/replace against a user object; returns counts. Identity
        // fields (uniqueId/password/role/status) are never touched.
        function vbkApplyBackupData(user, validated, mode) {
            const counts = {};
            const { arrays, objects, settings } = validated;
            Object.keys(arrays).forEach(key => {
                const incoming = arrays[key];
                if (mode === 'replace') {
                    user[key] = JSON.parse(JSON.stringify(incoming));
                } else {
                    const existing = Array.isArray(user[key]) ? user[key] : [];
                    const keyOf = (x) => (x && x.id != null) ? 'id:' + String(x.id) : 'json:' + JSON.stringify(x);
                    const byKey = new Map(existing.map(x => [keyOf(x), x]));
                    incoming.forEach(x => byKey.set(keyOf(x), JSON.parse(JSON.stringify(x))));
                    user[key] = Array.from(byKey.values());
                }
                counts[key] = incoming.length;
            });
            Object.keys(objects).forEach(key => {
                user[key] = mode === 'replace'
                    ? JSON.parse(JSON.stringify(objects[key]))
                    : Object.assign({}, user[key] || {}, JSON.parse(JSON.stringify(objects[key])));
            });
            Object.keys(settings).forEach(k => { user[k] = settings[k]; });
            if (settings.shopUpiId !== undefined) delete user.selfBillUpiId; // single UPI source
            return counts;
        }
        window.vbkApplyBackupData = vbkApplyBackupData;

        function importUserDataJson(e) {
            const inputEl = e && e.target;
            const file = inputEl && inputEl.files && inputEl.files[0];
            if (!file) return;
            if (!currentUser) { if (inputEl) inputEl.value = ''; return alert('Please log in first.'); }
            const reader = new FileReader();
            reader.onload = async () => {
                try {
                    let raw;
                    try { raw = JSON.parse(reader.result); }
                    catch (_) { return alert('⚠️ Indha file sariyaana JSON illa. VBK backup .json file select pannunga.'); }
                    const validated = vbkValidateBackupData(raw);
                    if (!validated.ok) return alert('⚠️ Invalid VBK backup: ' + validated.error);
                    const d = validated.data;
                    const prodCount = (d.arrays.products || []).length;
                    const saleCount = (d.arrays.sales || []).length;
                    const heldCount = (d.arrays.heldBills || []).length;
                    const otherShop = d.meta.uniqueId && currentUser.uniqueId &&
                        String(d.meta.uniqueId).toLowerCase() !== String(currentUser.uniqueId).toLowerCase();
                    const summary =
                        `Backup: ${d.meta.shopName || '-'} (${d.meta.uniqueId || '-'})` +
                        `${d.meta.exportedAt ? '\nExported: ' + new Date(d.meta.exportedAt).toLocaleString() : ''}` +
                        `\n• Products: ${prodCount}\n• Bills/Sales: ${saleCount}\n• Held bills: ${heldCount}` +
                        `${d.settings.shopUpiId ? '\n• Shop UPI ID: ' + d.settings.shopUpiId : ''}` +
                        (otherShop ? '\n\n⚠️ Idhu vera account-oda backup! Unga account identity maaradhu, aana data/settings apply aagum.' : '');
                    const modeInp = prompt(
                        summary + '\n\nMERGE type pannunga = existing data-oda serthu, matching records update aagum (safe).\nREPLACE type pannunga = file-la irukkara data mattum, existing products/sales ellame maaridum.',
                        'MERGE');
                    if (modeInp === null) return;
                    const mode = String(modeInp).trim().toUpperCase();
                    if (mode !== 'MERGE' && mode !== 'REPLACE') return alert('Restore cancel aayiduchu. MERGE illa REPLACE type pannanum.');
                    if (mode === 'REPLACE' && !confirm('⚠️ REPLACE confirm: current products/sales/held bills ellame backup file data-vaala maaridum. Continue?')) return;

                    vbkApplyBackupData(currentUser, d, mode.toLowerCase());
                    currentUser.pendingCloudSync = true;
                    saveUser();

                    let cloudOk = false;
                    if (navigator.onLine && window.vbkSupabaseSync &&
                        typeof window.vbkSupabaseSync.flushUserSync === 'function') {
                        try {
                            const res = await window.vbkSupabaseSync.flushUserSync();
                            cloudOk = !!(res && res.ok);
                            if (cloudOk) { currentUser.pendingCloudSync = false; saveUser(); }
                        } catch (_) { cloudOk = false; }
                    }

                    if (typeof renderAll === 'function') renderAll();
                    if (typeof renderProStocks === 'function') renderProStocks();
                    if (typeof renderSimpleAllStocks === 'function') renderSimpleAllStocks();
                    if (typeof renderBillingHistory === 'function') renderBillingHistory();
                    if (typeof renderStockHistory === 'function') renderStockHistory();
                    if (typeof window.vbkSyncHeaderStoreName === 'function') window.vbkSyncHeaderStoreName();
                    if (!document.getElementById('profileDrawer')?.classList.contains('hidden') && typeof openProfileDrawer === 'function') {
                        openProfileDrawer();
                    }
                    if (!document.getElementById('leftHubDrawer')?.classList.contains('hidden') && activeLeftHubTool === 'data') {
                        openLeftHubTool('data');
                    }
                    alert(`✓ Backup restore aayiduchu (${mode})!\nProducts: ${prodCount} • Bills: ${saleCount} • Held: ${heldCount}` +
                        (cloudOk ? '\n☁️ Cloud-kum sync aayiduchu.' : '\n⚠️ Cloud sync innum confirm aagala — data indha phone-la safe, net vandha sync aagum.'));
                } catch (err) {
                    console.error('[VBK Backup] Import error:', err);
                    alert('⚠️ Restore panna mudiyala: ' + (err && err.message ? err.message : err));
                } finally {
                    if (inputEl) inputEl.value = '';
                }
            };
            reader.readAsText(file);
        }
        window.importUserDataJson = importUserDataJson;

        // --- SECRET DOOR (Passcode / Unique ID & Password Gate + Ledger Notes + Bill-by-Bill Labam Kanakku) ---
        function unlockSecretDoor() {
            const uid = (document.getElementById('sdUidInp').value || '').trim();
            const pwd = (document.getElementById('sdPwdInp').value || '').trim();
            const customPin = currentUser.secretDoorPin || '';
            const validLogin = (uid.toLowerCase() === (currentUser.uniqueId || '').toLowerCase() && pwd === currentUser.password);
            const validPin = (customPin && pwd === customPin && (!uid || uid.toLowerCase() === (currentUser.uniqueId || '').toLowerCase()));
            if (!validLogin && !validPin) {
                return alert('Wrong Unique ID or Password / Passcode!');
            }
            secretDoorUnlocked = true;
            openLeftHubTool('secret');
        }

        function lockSecretDoor() {
            secretDoorUnlocked = false;
            openLeftHubTool('secret');
        }

        function changeSecretDoorPasscode() {
            const curUid = prompt('Verify your Login Unique ID:', '');
            if (!curUid || curUid.trim().toLowerCase() !== (currentUser.uniqueId || '').toLowerCase()) return alert('Unique ID mismatch!');
            const curPwd = prompt('Verify your Login Password:', '');
            if (curPwd !== currentUser.password) return alert('Login Password mismatch!');
            const newPin = prompt('Enter New Secret Door Passcode (min 4 digits/chars, or leave blank to use Login Password):', currentUser.secretDoorPin || '');
            if (newPin === null) return;
            currentUser.secretDoorPin = newPin.trim();
            saveUser();
            alert(newPin.trim() ? '✓ Secret Door passcode updated!' : '✓ Secret Door reset to use your Login Password.');
        }

        function addSecretLedgerNote() {
            const title = (document.getElementById('sdNoteTitle').value || '').trim();
            const amt = Number(document.getElementById('sdNoteAmt').value) || 0;
            const body = (document.getElementById('sdNoteBody').value || '').trim();
            if (!title && !body) return;
            currentUser.secretLedger = currentUser.secretLedger || [];
            currentUser.secretLedger.unshift({ id: Date.now(), title: title || 'Ledger Entry', amt, body, date: new Date().toLocaleString() });
            saveUser();
            openLeftHubTool('secret');
        }

        function delSecretLedgerNote(id) {
            currentUser.secretLedger = (currentUser.secretLedger || []).filter(x => x.id !== id);
            saveUser();
            openLeftHubTool('secret');
        }

        // --- B2B PARTNERS, COMPANY PARTNERSHIP, FEEDBACK & JOB APPLY (MAIL TO vbktechautomations@gmail.com) ---
        function submitB2BPartnerForm() {
            const ageOk = document.getElementById('b2bAgeAgree') && document.getElementById('b2bAgeAgree').checked;
            if (!ageOk) return alert('Please confirm Age 18+ & B2B Partner Agreement first.');
            const stock = (document.getElementById('b2bPartnerStock').value || '').trim();
            const notes = (document.getElementById('b2bPartnerNotes').value || '').trim();
            if (!stock) return alert('Please enter what stock you want to partner with.');
            const sub = encodeURIComponent(`VBK B2B Partner Request — ${currentUser.shopName} (${currentUser.uniqueId})`);
            const body = encodeURIComponent(`Name: ${currentUser.name}\nShop: ${currentUser.shopName}\nUnique ID: ${currentUser.uniqueId}\nPlace: ${currentUser.place}\nPhone: ${currentUser.phone}\nAge 18+ Agreed: YES\n\nStock for B2B Partnership:\n${stock}\n\nAdditional Notes:\n${notes}`);
            window.open(`mailto:${VBK_OFFICIAL_EMAIL}?subject=${sub}&body=${body}`, '_blank');
            alert(`✓ B2B Partner request prepared for ${VBK_OFFICIAL_EMAIL}!`);
        }

        function submitCompanyPartnership() {
            const invName = (document.getElementById('cpName').value || '').trim() || currentUser.name;
            const invAmt = (document.getElementById('cpAmount').value || '').trim();
            const invNote = (document.getElementById('cpNote').value || '').trim();
            if (!invNote) return alert('Enter your share investment / partnership proposal.');
            const sub = encodeURIComponent(`VBK Company Partnership / Share Investment — ${invName}`);
            const body = encodeURIComponent(`Investor/Partner Name: ${invName}\nShop/ID: ${currentUser.shopName} (${currentUser.uniqueId})\nPhone: ${currentUser.phone}\nProposed Investment / Share Interest: ${invAmt || 'To Discuss'}\n\nProposal:\n${invNote}`);
            window.open(`mailto:${VBK_OFFICIAL_EMAIL}?subject=${sub}&body=${body}`, '_blank');
            alert(`✓ Company Partnership request prepared for ${VBK_OFFICIAL_EMAIL}!`);
        }

        function submitAppFeedback() {
            const idea = (document.getElementById('fbIdeaText').value || '').trim();
            if (!idea) return alert('Type your suggestion or idea!');
            currentUser.appFeedbacks = currentUser.appFeedbacks || [];
            currentUser.appFeedbacks.unshift({ id: Date.now(), text: idea, date: new Date().toLocaleDateString() });
            saveUser();
            const sub = encodeURIComponent(`VBK App Improvement Idea — ${currentUser.uniqueId}`);
            const body = encodeURIComponent(`From: ${currentUser.name} (${currentUser.shopName}, ${currentUser.uniqueId})\n\nIdea / Comment:\n${idea}`);
            window.open(`mailto:${VBK_OFFICIAL_EMAIL}?subject=${sub}&body=${body}`, '_blank');
            document.getElementById('fbIdeaText').value = '';
            openLeftHubTool('feedback');
            alert('Nandri! Unga idea-va naanga kandippa review panni try pannuvom!');
        }

        function onJobResumeSelected(e) {
            const f = e.target.files && e.target.files[0];
            pendingJobResumeName = f ? f.name : '';
            const lbl = document.getElementById('jobResumeNameLbl');
            if (lbl) lbl.textContent = pendingJobResumeName ? '✓ Attached: ' + pendingJobResumeName : 'No resume selected';
        }

        function submitJobApplication() {
            const role = document.getElementById('jobRoleSel').value;
            const notes = (document.getElementById('jobNotesInp').value || '').trim();
            if (!notes && !pendingJobResumeName) return alert('Attach your resume or write about yourself in notes.');
            const sub = encodeURIComponent(`VBK Job Application (${role}) — ${currentUser.name}`);
            const body = encodeURIComponent(`Applicant: ${currentUser.name}\nUnique ID: ${currentUser.uniqueId}\nPhone: ${currentUser.phone}\nLocation: ${currentUser.place}\nRole Applied: ${role}\nResume File: ${pendingJobResumeName || 'Not attached (please attach file in email)'}\n\nCover Notes / Experience:\n${notes}`);
            window.open(`mailto:${VBK_OFFICIAL_EMAIL}?subject=${sub}&body=${body}`, '_blank');
            alert(`✓ Job application opened for ${VBK_OFFICIAL_EMAIL}! Remember to attach your resume file in your mail app before hitting send.`);
        }

        // --- FUN WITH AI (VBK AI — TWO-WAY COMEDY CHAT) ---
        async function sendFunAiMessage() {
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
                        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`;
                        const ctrl = new AbortController();
                        const t = setTimeout(() => ctrl.abort(), 4500);
                        const res = await fetch(url, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                contents: [{ role: 'user', parts: [{ text: `You are VBK AI, a hilarious, warm, witty Tamil/Tanglish comedy friend inside the VBK shop app. Reply in fun contemporary Tanglish (2-3 punchy lines max, clean comedy, helpful). User said: "${msg}"` }] }]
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
                if (/hi|hello|vanakkam|hey/.test(lower)) reply = 'Vanakkam thalaiva! Tea saptingala illa bill podura tension-la irukingala? 😂 Enna matter sollunga!';
                else if (/joke|comedy|siripu/.test(lower)) reply = 'Oru kadi joke kelunga: Kadai-la kadan ketta "Naalaiku vaanga" nu board podalam, aana customer daily-um "Innaiku thaan naalaiku" nu vandha enna pannurathu! 🤣';
                else if (/love|kalyanam|ponnu/.test(lower)) reply = 'Love matter-aa? First shop-la profit-a ethunga boss, appuram ponnu veetla red carpet pottu varaverpanga! 😎💰';
                else if (/bore|sleep|thookam/.test(lower)) reply = 'Bore adikkudha? Right drawer-la Time Pass-la 20 games iruku, illa Check AI-la 100 Tamil jokes iruku! Thookam parandhu poidum! 🎮😂';
                else if (/money|kaasu|profit|labam/.test(lower)) reply = 'Kaasu matter-la oru secret: Extra charge +10 podama irundha customer happy, correct-aa stock track panna neenga crorepati! 💸😄';
                else {
                    const witty = [
                        `"${msg}" — Super kelvi boss! Aana idhuku correct answer therinja naan yen phone-kulla ukkandhu irukka poren, oru Tea kadai vachu millionaire aagiruppen! 😂`,
                        `Haha sema point! "${msg}" pathi yosicha enakke sirippu varudhu — aana unga style-eh vera level thalaiva! 🔥😄`,
                        `Boss, "${msg}" kekkumbodhe theriyudhu neenga romba smart-nu! Oru cup strong filter coffee kudichittu mass-aa deal pannunga! ☕😎`,
                        `Adada! "${msg}" — Idha ketta udane en CPU-ve dance aadudhu! Vera edhaavadhu semmaiya kelunga! 🕺😂`
                    ];
                    reply = witty[Math.floor(Math.random() * witty.length)];
                }
            }
            funAiHistory.push({ who: 'ai', text: reply });
            renderFunAiChat();
        }

        function vbkFunAiInputEl() {
            const a = document.getElementById('funAiInput');
            const b = document.getElementById('funAiInput2');
            if (b && String(b.value || '').trim() && !(a && String(a.value || '').trim())) return b;
            if (b && b.getClientRects().length && !(a && a.getClientRects().length)) return b;
            return a || b;
        }
        function renderFunAiChat() {
            const boxes = [document.getElementById('funAiBox'), document.getElementById('funAiBox2')].filter(Boolean);
            if (!boxes.length) return;
            const html = funAiHistory.map(m => `
        <div class="${m.who === 'user' ? 'ml-auto bg-amber-400 text-slate-950 font-bold' : 'mr-auto bg-white/10 text-slate-100 border border-white/10'} max-w-[88%] px-3 py-2 rounded-2xl text-[11.5px] leading-relaxed">
          ${admEscHtml(m.text)}
        </div>`).join('');
            boxes.forEach(box => { box.innerHTML = html; box.scrollTop = box.scrollHeight; });
        }

        // --- DOUBTS WITH AI (COMPLETE IN-APP GUIDE — ZERO ADMIN DETAILS REVEALED!) ---
        function answerAppDoubt(qRaw) {
            const q = (qRaw || '').toLowerCase();
            // Strict security wall: NEVER reveal admin credentials, admin portal IDs, or passwords
            if (/(admin|password|passcode|backend|secret id|hack)/.test(q)) {
                return '🔒 Sorry! Admin details, backend portals, or passwords pathi naan share panna maaten. App features & usage doubts mattum kelunga, full-aa guide panren!';
            }
            if (/(calc|calculator)/.test(q)) return '🧮 **Calculator:** Top-right corner-la irukkara **ID ☰** button press pannunga → **Calculator** tile tap pannunga!';
            if (/(theme|color|dark|light|white)/.test(q)) return '🎨 **Theme Change:** Top-right **ID ☰** press pannunga → **App Theme Studio** tap panni 5 luxury themes-la edhu venumo live-aa mathikalam!';
            if (/(post|dealer|b2b|wholesale)/.test(q)) return '📢 **Post & B2B:** Mode bar-la **Advance** select pannunga → **B2B** tab → **Dealers Wholesale**-la unga product post pannalam. Post edit/delete panna Right Drawer → **My Posts** ponga!';
            if (/(stock|upload|scan|camera|manual|add product|item)/.test(q)) return '📦 **Stock Upload:** **Advance Mode** → **Stock Update** tab ponga. Anga **Bill Photo / Camera Scanner** moolama automatic-aa stock add pannalam, illa keela **Manual Product Entry**-la item name, rate & stock enter pannalam!';
            if (/(voice|mic|billing ai|speak|hold)/.test(q)) return '🎙️ **Billing AI (Voice):** **Simple Mode → Billing** tab-la **Start** press panni Tamil/Tanglish-la item name + qty sollunga — cart-la auto add aagum! "Bill" nu sonna final bill open aagum.';
            if (/(secret|ledger|labam|profit)/.test(q)) return '🔐 **Secret Door & Labam Kanakku:** Top-left **VBK Logo** press pannunga → **Secret Door** → unga Login Unique ID & Password pottu unlock panna, ovvoru bill-oda Labam Kanakku & Private Ledger Notes paakalam!';
            if (/(export|import|backup|data)/.test(q)) return '💾 **Data Import & Export:** Top-left **VBK Logo** press pannunga → **Import / Export** tap panni unga full shop data-va JSON file-aa download (Export) pannalam, thirumba upload (Import) pannalam!';
            if (/(kadan|credit)/.test(q)) return '📒 **Kadan Kanakku:** Top-right **ID ☰** → **Kadan Kanakku** tile-la customer kadan add/settle pannalam.';
            if (/(note|sketch|draw)/.test(q)) return '📝 **Notes & Sketch:** Top-right **ID ☰** → **Notes** tile-la **Typing Notes** & **Full-Screen Sketching Pad** rendu option-um iruku!';
            if (/(game|time pass|joke)/.test(q)) return '🎮 **Games & Jokes:** Top-right **ID ☰** → **Time Pass** (20 playable games!). Jokes-ku bottom-right **Check AI** → **Tamil Jokes (100)** tap pannunga!';
            if (/(chat|video)/.test(q)) return '💬 **Chat & Video:** Bottom-left floating **Chat** button tap pannunga. Normal, Buy, Sell, Whole channels-la text & 🎥 video upload pannalam!';
            if (/(screen|tablet|windows|landscape|size|dimension)/.test(q)) return '📱 **Screen Size / Orientation:** Top-left **VBK Logo** → **Screen Size** tap panni Mobile Portrait, Landscape, Tablet, Windows mode-ku mathikalam!';
            if (/(delete|deactivate|logout)/.test(q)) return '⚙️ **Logout / Deactivate / Delete:** Top-right **ID ☰** scroll down pannunga — keela **Logout**, **Temp Deactivate**, **Delete Account** buttons iruku.';
            if (/(job|partner|invest|feedback|comment|idea|support|mail)/.test(q)) return '📧 **Partners, Jobs & Feedback:** Top-left **VBK Logo** drawer-la **B2B Partners**, **Partnership**, **App Ideas**, **Ask for Job** ellame iruku. Official support mail: **vbktechautomations@gmail.com**.';
            return '🤖 Indha app-la **Top-Left VBK Logo** = Hub (Rewards, Trust Score, Secret Door, Import/Export, Screen Size, Partners, Jobs, AI), **Top-Right ID ☰** = Tools (Calculator, Theme, Kadan, Notes, Calendar, Time Pass Games, Logout), **Simple/Advance Toggle** = Billing & Business Analytics! Specific-aa edhaavadhu kelunga (e.g. "Calculator enga?", "Stock epdi add panna?").';
        }

        function sendDoubtsAiMessage(presetText) {
            const inp = document.getElementById('doubtsAiInput');
            const msg = (presetText || (inp ? inp.value : '') || '').trim();
            if (!msg) return;
            if (inp && !presetText) inp.value = '';
            doubtsAiHistory.push({ who: 'user', text: msg });
            doubtsAiHistory.push({ who: 'ai', text: answerAppDoubt(msg) });
            renderDoubtsAiChat();
        }

        function renderDoubtsAiChat() {
            const box = document.getElementById('doubtsAiBox');
            if (!box) return;
            box.innerHTML = doubtsAiHistory.map(m => `
        <div class="${m.who === 'user' ? 'ml-auto bg-cyan-400 text-slate-950 font-bold' : 'mr-auto bg-white/10 text-slate-100 border border-white/10'} max-w-[90%] px-3 py-2 rounded-2xl text-[11.5px] leading-relaxed">
          ${admEscHtml(m.text).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}
        </div>`).join('');
            box.scrollTop = box.scrollHeight;
        }

        function openLeftHubTool(tool) {
            activeLeftHubTool = tool;
            const panel = document.getElementById('leftHubToolPanel');
            ['rewards', 'trust', 'secret', 'fun_ai', 'doubts_ai', 'news', 'data', 'b2b_partner', 'company', 'feedback', 'screen', 'apps', 'jobs'].forEach(k => {
                const el = document.getElementById('lhTile_' + k);
                if (el) {
                    el.classList.toggle('ring-2', k === tool);
                    el.classList.toggle('ring-amber-300', k === tool);
                }
            });
            panel.classList.remove('tab-slide-in'); void panel.offsetWidth; panel.classList.add('tab-slide-in');

            if (tool === 'rewards') {
                const pts = currentUser.rewardPoints || 0;
                const wal = currentUser.walletBalance || 0;
                const claimed = currentUser.lastRewardClaimDate === new Date().toISOString().slice(0, 10);
                panel.innerHTML = `
          <div class="font-extrabold text-amber-200 text-sm">🏆 VBK Rewards Center</div>
          <div class="grid grid-cols-2 gap-2">
            <div class="p-3 rounded-xl bg-white/5 border border-white/10"><div class="text-[10px] text-slate-400">Reward Points</div><div class="text-xl font-black text-amber-300">${pts} pts</div></div>
            <div class="p-3 rounded-xl bg-white/5 border border-white/10"><div class="text-[10px] text-slate-400">VBK Wallet</div><div class="text-xl font-black text-emerald-300">₹${wal}</div></div>
          </div>
          <button type="button" onclick="claimDailyCheckinReward()" class="w-full py-2.5 rounded-xl font-black text-xs ${claimed ? 'bg-slate-700 text-slate-400' : 'bg-gradient-to-r from-[#fbf2d0] to-[#e5be5c] text-slate-950 shadow'}">${claimed ? '✓ Daily Check-In Claimed Today' : '🎁 Claim +25 Daily Points'}</button>
          <div class="text-[11px] text-slate-400">Refer friends under Right Drawer → Refer to Friend to earn up to ₹1,000!</div>`;
            } else if (tool === 'trust') {
                const ts = calculateTrustScore();
                panel.innerHTML = `
          <div class="flex items-center justify-between"><span class="font-extrabold text-emerald-300 text-sm">🛡️ Store Trust Score</span><span class="text-xl font-black text-amber-200">${ts.score}/100</span></div>
          <div class="w-full h-2.5 rounded-full bg-white/10 overflow-hidden"><div class="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-300" style="width:${ts.score}%"></div></div>
          <div class="space-y-1.5 pt-1">${ts.breakdown.map(x => `<div class="flex justify-between text-[11px] p-2 rounded-lg bg-white/5"><span>${x.ok ? '✅' : '⭕'} ${x.label}</span><span class="font-bold text-amber-200">+${x.pts}</span></div>`).join('')}</div>`;
            } else if (tool === 'secret') {
                if (!secretDoorUnlocked) {
                    panel.innerHTML = `
            <div class="font-extrabold text-amber-200 text-sm">🔐 Secret Door</div>
            <p class="text-[11px] text-slate-400">Unlock with your Login Unique ID &amp; Password (or your custom Secret Passcode) to view Private Ledger Notes &amp; Bill-by-Bill Labam Kanakku.</p>
            <input id="sdUidInp" type="text" value="${admEscHtml(currentUser.uniqueId)}" placeholder="Unique ID" class="w-full px-3 py-2 rounded-xl bg-[#05070d] border border-white/15 font-mono text-xs text-white" />
            <input id="sdPwdInp" onkeydown="if(event.key==='Enter') unlockSecretDoor()" type="password" placeholder="Password / Secret Passcode" class="w-full px-3 py-2 rounded-xl bg-[#05070d] border border-white/15 text-xs text-white" />
            <div class="grid grid-cols-2 gap-2">
              <button type="button" onclick="unlockSecretDoor()" class="py-2.5 rounded-xl bg-gradient-to-r from-[#fbf2d0] to-[#e5be5c] text-slate-950 font-black text-xs">🔓 Unlock</button>
              <button type="button" onclick="changeSecretDoorPasscode()" class="py-2.5 rounded-xl bg-white/10 text-amber-200 font-bold text-xs">🔑 Change Passcode</button>
            </div>`;
                } else {
                    const sales = currentUser.sales || [];
                    const totRev = sales.reduce((s, x) => s + (x.total || 0), 0);
                    const totLabam = sales.reduce((s, x) => s + (x.profit || 0), 0);
                    const totExp = (currentUser.expenses || []).reduce((s, x) => s + (x.amt || 0), 0);
                    const ledger = currentUser.secretLedger || [];
                    panel.innerHTML = `
            <div class="flex items-center justify-between">
              <span class="font-extrabold text-emerald-300 text-sm">🔓 Secret Door Open</span>
              <div class="flex gap-1.5">
                <button type="button" onclick="changeSecretDoorPasscode()" class="px-2 py-1 rounded-lg bg-white/10 text-[10px] font-bold">🔑 Passcode</button>
                <button type="button" onclick="lockSecretDoor()" class="px-2 py-1 rounded-lg bg-rose-600/80 text-white text-[10px] font-bold">Lock</button>
              </div>
            </div>
            <div class="grid grid-cols-3 gap-1.5 text-center">
              <div class="p-2 rounded-xl bg-white/5"><div class="text-[9px] text-slate-400">Total Sales</div><div class="font-black text-white">₹${totRev}</div></div>
              <div class="p-2 rounded-xl bg-emerald-500/15"><div class="text-[9px] text-emerald-300">Bill Labam</div><div class="font-black text-emerald-300">₹${totLabam}</div></div>
              <div class="p-2 rounded-xl bg-amber-500/15"><div class="text-[9px] text-amber-300">Net Labam</div><div class="font-black text-amber-200">₹${totLabam - totExp}</div></div>
            </div>
            <div class="space-y-1.5">
              <div class="text-[10px] font-extrabold uppercase text-amber-300">Bill-by-Bill Labam Kanakku (${sales.length})</div>
              <div class="max-h-36 overflow-y-auto space-y-1.5">${sales.length ? sales.map(s => `<div class="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-0.5"><div class="flex justify-between font-bold"><span>${s.id} (${admEscHtml(s.mode)})</span><span class="text-emerald-300">Labam: +₹${s.profit}</span></div><div class="text-[10px] text-slate-400">${admEscHtml(s.time)} • Bill Total: ₹${s.total} • Cost: ₹${Math.max(0, (s.total || 0) - (s.profit || 0))}</div><div class="text-[10px] text-slate-300 truncate">${(s.items || []).map(i => admEscHtml(i.name) + '×' + i.qty).join(', ')}</div></div>`).join('') : '<div class="text-slate-400 text-[11px]">No bills yet.</div>'}</div>
            </div>
            <div class="space-y-1.5 pt-2 border-t border-white/10">
              <div class="text-[10px] font-extrabold uppercase text-cyan-300">Private Ledger Notes</div>
              <div class="flex gap-1.5">
                <input id="sdNoteTitle" type="text" placeholder="Title" class="flex-1 px-2.5 py-1.5 rounded-lg bg-[#05070d] border border-white/15 text-xs text-white" />
                <input id="sdNoteAmt" type="number" placeholder="₹" class="w-20 px-2.5 py-1.5 rounded-lg bg-[#05070d] border border-white/15 text-xs text-white" />
              </div>
              <div class="flex gap-1.5">
                <input id="sdNoteBody" type="text" placeholder="Secret ledger note..." class="flex-1 px-2.5 py-1.5 rounded-lg bg-[#05070d] border border-white/15 text-xs text-white" />
                <button type="button" onclick="addSecretLedgerNote()" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold">Save</button>
              </div>
              <div class="max-h-28 overflow-y-auto space-y-1">${ledger.map(n => `<div class="p-2 rounded-lg bg-white/5 flex justify-between items-start gap-2"><div><b>${admEscHtml(n.title)}</b> ${n.amt ? '— ₹' + n.amt : ''}<div class="text-[10px] text-slate-400">${admEscHtml(n.body)}</div></div><button type="button" onclick="delSecretLedgerNote(${vbkIdArg(n.id)})" class="text-rose-400 font-bold">✕</button></div>`).join('') || '<div class="text-slate-400 text-[11px]">No private ledger notes.</div>'}</div>
            </div>`;
                }
            } else if (tool === 'fun_ai') {
                panel.innerHTML = `
          <div class="flex items-center justify-between"><span class="font-extrabold text-fuchsia-200 text-sm">🎭 Fun with VBK AI</span><span class="text-[9px] px-2 py-0.5 rounded-full bg-fuchsia-500/20 text-fuchsia-200 font-bold">2-Way Comedy</span></div>
          <div id="funAiBox" class="h-48 overflow-y-auto space-y-2 p-2.5 rounded-xl bg-[#060912] border border-white/10 flex flex-col"></div>
          <div class="flex gap-1.5">
            <input id="funAiInput" onkeydown="if(event.key==='Enter') sendFunAiMessage()" type="text" placeholder="Enna venumnaalum kelunga..." class="flex-1 px-3 py-2 rounded-xl bg-[#05070d] border border-white/15 text-xs text-white" />
            <button type="button" onclick="sendFunAiMessage()" class="px-3.5 py-2 rounded-xl bg-fuchsia-500 text-white font-black text-xs">Send</button>
          </div>`;
                renderFunAiChat();
            } else if (tool === 'doubts_ai') {
                panel.innerHTML = `
          <div class="flex items-center justify-between"><span class="font-extrabold text-cyan-200 text-sm">❓ Doubts with AI (App Guide)</span><span class="text-[9px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 font-bold">Full Guide</span></div>
          <div class="flex gap-1 overflow-x-auto no-scrollbar pb-1 text-[10px]">
            <button type="button" onclick="sendDoubtsAiMessage('Calculator enga iruku?')" class="px-2.5 py-1 rounded-full bg-white/10 shrink-0">Calculator?</button>
            <button type="button" onclick="sendDoubtsAiMessage('Stock epdi upload pannurathu?')" class="px-2.5 py-1 rounded-full bg-white/10 shrink-0">Stock Upload?</button>
            <button type="button" onclick="sendDoubtsAiMessage('Post epdi podurathu?')" class="px-2.5 py-1 rounded-full bg-white/10 shrink-0">B2B Post?</button>
            <button type="button" onclick="sendDoubtsAiMessage('Theme epdi mathurathu?')" class="px-2.5 py-1 rounded-full bg-white/10 shrink-0">Theme?</button>
          </div>
          <div id="doubtsAiBox" class="h-44 overflow-y-auto space-y-2 p-2.5 rounded-xl bg-[#060912] border border-white/10 flex flex-col"></div>
          <div class="flex gap-1.5">
            <input id="doubtsAiInput" onkeydown="if(event.key==='Enter') sendDoubtsAiMessage()" type="text" placeholder="App doubt kelunga..." class="flex-1 px-3 py-2 rounded-xl bg-[#05070d] border border-white/15 text-xs text-white" />
            <button type="button" onclick="sendDoubtsAiMessage()" class="px-3.5 py-2 rounded-xl bg-cyan-500 text-slate-950 font-black text-xs">Ask</button>
          </div>`;
                renderDoubtsAiChat();
            } else if (tool === 'news') {
                panel.innerHTML = `
          <div class="font-extrabold text-sky-200 text-sm">📰 Upcoming VBK News</div>
          <div class="space-y-2 text-[11px]">
            <div class="p-2.5 rounded-xl bg-white/5 border border-white/10"><b class="text-amber-200">🚀 Cloud Auto-Sync</b><div class="text-slate-400 mt-0.5">Multi-device real-time billing sync coming soon!</div></div>
            <div class="p-2.5 rounded-xl bg-white/5 border border-white/10"><b class="text-emerald-300">📺 Watch &amp; Earn Partners</b><div class="text-slate-400 mt-0.5">Verified ad partners joining soon for direct VBK Wallet rewards.</div></div>
            <div class="p-2.5 rounded-xl bg-white/5 border border-white/10"><b class="text-cyan-300">📞 Official Phone Support</b><div class="text-slate-400 mt-0.5">Dedicated Tamil/English toll-free helpline launching in future update!</div></div>
          </div>`;
            } else if (tool === 'data') {
                panel.innerHTML = `
          <div class="font-extrabold text-cyan-200 text-sm">💾 Backup &amp; Restore (JSON)</div>
          <p class="text-[11px] text-slate-300">Products, bills, held bills, kadan, settings &amp; Shop UPI ID ellaame oru JSON file-la backup edukalam. Restore pannum bodhu MERGE (safe) illa REPLACE choose pannalam.</p>
          <button type="button" onclick="exportUserDataJson()" class="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs">⬇️ Download Backup JSON</button>
          <label class="block w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs text-center cursor-pointer">
            ⬆️ Restore from Backup JSON
            <input type="file" accept=".json,application/json" onchange="importUserDataJson(event)" class="hidden" />
          </label>
          <div class="text-[10px] text-slate-400">Restore unga account password/ID-a maathadhu. Vera shop backup-na warning kaattum.</div>`;
            } else if (tool === 'b2b_partner') {
                panel.innerHTML = `
          <div class="font-extrabold text-emerald-200 text-sm">🤝 VBK B2B Partners</div>
          <p class="text-[11px] text-slate-300">Ungaluku VBK B2B Partner aaga viruppam irukka? Age 18+ confirm panni unga stock details anuppunga!</p>
          <label class="flex items-start gap-2 p-2.5 rounded-xl bg-white/5 border border-white/10 text-[11px] cursor-pointer">
            <input id="b2bAgeAgree" type="checkbox" class="mt-0.5 accent-emerald-400" />
            <span>I confirm I am <b>18+ years old</b> and agree to VBK B2B Partner terms &amp; quality standards.</span>
          </label>
          <input id="b2bPartnerStock" type="text" placeholder="Enna stock B2B partner panna poringa? *" class="w-full px-3 py-2 rounded-xl bg-[#05070d] border border-white/15 text-xs text-white" />
          <textarea id="b2bPartnerNotes" rows="2" placeholder="Stock quantity, district, wholesale rate notes..." class="w-full px-3 py-2 rounded-xl bg-[#05070d] border border-white/15 text-xs text-white"></textarea>
          <button type="button" onclick="submitB2BPartnerForm()" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#fbf2d0] to-[#e5be5c] text-slate-950 font-black text-xs">📩 Send to Official VBK Mail</button>
          <div class="text-[10px] text-slate-400 font-mono">To: ${VBK_OFFICIAL_EMAIL}</div>`;
            } else if (tool === 'company') {
                panel.innerHTML = `
          <div class="font-extrabold text-amber-200 text-sm">🏢 Company Partnership &amp; Share Investment</div>
          <p class="text-[11px] text-slate-300">VBK Tech Automations-la share investment / strategic partnership request anuppunga.</p>
          <input id="cpName" type="text" value="${admEscHtml(currentUser.name || '')}" placeholder="Your Name / Company Name" class="w-full px-3 py-2 rounded-xl bg-[#05070d] border border-white/15 text-xs text-white" />
          <input id="cpAmount" type="text" placeholder="Investment Range / Share Interest (e.g. ₹5 Lakhs)" class="w-full px-3 py-2 rounded-xl bg-[#05070d] border border-white/15 text-xs text-white" />
          <textarea id="cpNote" rows="2" placeholder="Write your partnership / investment request..." class="w-full px-3 py-2 rounded-xl bg-[#05070d] border border-white/15 text-xs text-white"></textarea>
          <button type="button" onclick="submitCompanyPartnership()" class="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs">Send Partnership Request</button>
          <div class="text-[10px] text-slate-400 font-mono">Official: ${VBK_OFFICIAL_EMAIL}</div>`;
            } else if (tool === 'feedback') {
                const list = currentUser.appFeedbacks || [];
                panel.innerHTML = `
          <div class="font-extrabold text-purple-200 text-sm">💬 Comments About App</div>
          <p class="text-[11px] text-slate-300">Ungaluku indha app-la edhaavadhu improve panna idea irundha sollunga — seekaram adha naanga try pannuvom! 🙌</p>
          <textarea id="fbIdeaText" rows="3" placeholder="Unga idea / feedback inga type pannunga..." class="w-full px-3 py-2 rounded-xl bg-[#05070d] border border-white/15 text-xs text-white"></textarea>
          <button type="button" onclick="submitAppFeedback()" class="w-full py-2.5 rounded-xl bg-purple-500 text-white font-black text-xs">Submit Idea to VBK Team</button>
          <div class="space-y-1 max-h-24 overflow-y-auto">${list.map(f => `<div class="p-2 rounded-lg bg-white/5 text-[10px] text-slate-300">• ${admEscHtml(f.text)} <span class="text-slate-500">(${admEscHtml(f.date)})</span></div>`).join('')}</div>`;
            } else if (tool === 'screen') {
                const cur = localStorage.getItem('vbk_screen_dim_v31') || 'auto';
                const modes = [
                    { id: 'auto', label: '✨ Auto Responsive (Default)' },
                    { id: 'mobile-p', label: '📱 Mobile Portrait (396px)' },
                    { id: 'mobile-l', label: '📲 Mobile Landscape (740px)' },
                    { id: 'tablet-p', label: '📟 Tablet Portrait (780px)' },
                    { id: 'tablet-l', label: '🖥️ Tablet Landscape (1040px)' },
                    { id: 'windows', label: '💻 Windows / Desktop Wide (1280px)' }
                ];
                panel.innerHTML = `
          <div class="font-extrabold text-cyan-200 text-sm">📱 Screen Size &amp; Orientation</div>
          <p class="text-[11px] text-slate-400">Unga device (Mobile, Tablet, Landscape, Windows) etha maari display dimension mathikalam:</p>
          <div class="space-y-1.5">${modes.map(m => `<button type="button" onclick="applyScreenDimension('${m.id}')" class="w-full p-2.5 rounded-xl border text-left font-bold text-[11px] flex justify-between ${cur === m.id ? 'border-cyan-300 bg-cyan-400/15 text-cyan-100' : 'border-white/10 bg-white/5 text-slate-300'}"><span>${m.label}</span><span>${cur === m.id ? '✓' : ''}</span></button>`).join('')}</div>`;
            } else if (tool === 'apps') {
                panel.innerHTML = `
          <div class="font-extrabold text-indigo-200 text-sm">🔗 Connect Our Apps &amp; Ecosystem</div>
          <div class="space-y-2 text-[11px]">
            <div class="p-2.5 rounded-xl bg-white/5 border border-white/10 flex justify-between items-center"><div><b>VBK Billing &amp; Voice POS</b><div class="text-[10px] text-emerald-400">Connected • Active</div></div><span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-black">LIVE</span></div>
            <div class="p-2.5 rounded-xl bg-white/5 border border-white/10 flex justify-between items-center"><div><b>VBK Wholesale Hub</b><div class="text-[10px] text-slate-400">Direct B2B Network</div></div><button type="button" onclick="closeLeftHubDrawer();setAppMode('advance');setAdvanceTab('b2b');" class="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-[10px]">Open</button></div>
            <div class="p-2.5 rounded-xl bg-white/5 border border-white/10 flex justify-between items-center"><div><b>VBK Studios &amp; Media</b><div class="text-[10px] text-slate-400">Creative &amp; AI Automations</div></div><span class="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[9px] font-bold">Partner</span></div>
          </div>`;
            } else if (tool === 'jobs') {
                panel.innerHTML = `
          <div class="font-extrabold text-rose-200 text-sm">💼 Ask for Job — Join VBK</div>
          <select id="jobRoleSel" class="w-full px-3 py-2 rounded-xl bg-[#05070d] border border-white/15 text-xs text-white font-bold">
            <option value="Sales & Field Partner">Sales &amp; Field Partner</option>
            <option value="Software / AI Developer">Software / AI Developer</option>
            <option value="Customer Support">Customer Support</option>
            <option value="Delivery & Logistics">Delivery &amp; Logistics</option>
            <option value="Marketing & Content">Marketing &amp; Content</option>
          </select>
          <label class="block w-full py-2 px-3 rounded-xl bg-white/10 border border-dashed border-amber-300/40 text-center text-[11px] font-bold cursor-pointer">
            📎 Attach Resume (PDF / DOC / Image)
            <input type="file" accept=".pdf,.doc,.docx,.txt,image/*" onchange="onJobResumeSelected(event)" class="hidden" />
          </label>
          <div id="jobResumeNameLbl" class="text-[10px] text-emerald-300 font-bold">${pendingJobResumeName ? '✓ Attached: ' + pendingJobResumeName : 'No resume selected yet'}</div>
          <textarea id="jobNotesInp" rows="2" placeholder="Write your skills, experience & notes..." class="w-full px-3 py-2 rounded-xl bg-[#05070d] border border-white/15 text-xs text-white"></textarea>
          <button type="button" onclick="submitJobApplication()" class="w-full py-2.5 rounded-xl bg-rose-500 text-white font-black text-xs">Apply Now →</button>
          <div class="text-[10px] text-slate-400 font-mono">HR Mail: ${VBK_OFFICIAL_EMAIL}</div>`;
            }
        }

        // --- 5. 10 NEW PLAYABLE FUN & JOY MINI-GAMES (GAMES 11–20) ---
        // 11. WHACK-A-MOLE
        function startWhackMole(stage) {
            document.getElementById('tpModalTitle').textContent = '🐹 11. Whack-a-Mole';
            let score = 0, timeLeft = 25, mole = Math.floor(Math.random() * 9);
            const render = () => {
                stage.innerHTML = `<div class="w-full flex justify-between text-xs font-extrabold"><span>Score: <b class="text-emerald-400">${score}</b></span><span>Time: <b id="wmT" class="text-amber-300">${timeLeft}s</b></span><button type="button" onclick="launchGame('whack_mole')" class="px-2.5 py-1 rounded-lg bg-white/10">Restart</button></div>
        <div class="grid grid-cols-3 gap-2.5 w-64">${Array.from({ length: 9 }, (_, i) => `<button type="button" onclick="window._wmHit(${i})" class="h-20 rounded-2xl text-3xl flex items-center justify-center transition ${i === mole ? 'bg-amber-400/30 border-2 border-amber-300 scale-105' : 'bg-slate-800 border border-slate-700'}">${i === mole ? '🐹' : '🕳️'}</button>`).join('')}</div>`;
            };
            window._wmHit = (i) => { if (timeLeft <= 0) return; if (i === mole) { score += 10; mole = Math.floor(Math.random() * 9); render(); } };
            render();
            tpTimerId = setInterval(() => {
                timeLeft--;
                mole = Math.floor(Math.random() * 9);
                if (timeLeft <= 0) { clearInterval(tpTimerId); stage.innerHTML = `<div class="py-10 text-center space-y-3"><div class="text-4xl">🐹</div><div class="text-lg font-black">Time Up! Score: ${score}</div><button type="button" onclick="launchGame('whack_mole')" class="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs">Play Again</button></div>`; }
                else render();
            }, 900);
        }

        // 12. COLOR MATCH RUSH
        function startColorRush(stage) {
            document.getElementById('tpModalTitle').textContent = '🎨 12. Color Rush';
            const cols = [{ n: 'RED', c: '#f43f5e' }, { n: 'GREEN', c: '#10b981' }, { n: 'BLUE', c: '#38bdf8' }, { n: 'GOLD', c: '#fbbf24' }];
            let score = 0, timeLeft = 25, wObj, inkObj;
            const next = () => { wObj = cols[Math.floor(Math.random() * 4)]; inkObj = Math.random() < 0.5 ? wObj : cols[Math.floor(Math.random() * 4)]; render(); };
            const render = () => {
                stage.innerHTML = `<div class="w-full flex justify-between text-xs font-extrabold"><span>Score: <b class="text-emerald-400">${score}</b></span><span>Time: <b id="crT" class="text-amber-300">${timeLeft}s</b></span></div>
        <div class="w-full p-8 rounded-2xl bg-slate-800 text-center"><div class="text-xs text-slate-400 mb-2">Does word match ink color?</div><div class="text-4xl font-black" style="color:${inkObj.c}">${wObj.n}</div></div>
        <div class="grid grid-cols-2 gap-3 w-full"><button type="button" onclick="window._crAns(true)" class="py-3.5 rounded-2xl bg-emerald-500 text-slate-950 font-black">✓ YES</button><button type="button" onclick="window._crAns(false)" class="py-3.5 rounded-2xl bg-rose-500 text-white font-black">✕ NO</button></div>`;
            };
            window._crAns = (yes) => { if (timeLeft <= 0) return; if ((wObj.n === inkObj.n) === yes) score += 10; else score = Math.max(0, score - 5); next(); };
            next();
            tpTimerId = setInterval(() => { timeLeft--; const el = document.getElementById('crT'); if (el) el.textContent = timeLeft + 's'; if (timeLeft <= 0) { clearInterval(tpTimerId); stage.innerHTML = `<div class="py-10 text-center space-y-3"><div class="text-4xl">🎨</div><div class="text-lg font-black">Done! Score: ${score}</div><button type="button" onclick="launchGame('color_rush')" class="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs">Play Again</button></div>`; } }, 1000);
        }

        // 13. LUCKY EMOJI SPIN
        function startEmojiSpin(stage) {
            document.getElementById('tpModalTitle').textContent = '🎰 13. Lucky Emoji Spin';
            const syms = ['💎', '🍎', '⭐', '🔥', '🍉', '👑'];
            let coins = 100, r = ['💎', '⭐', '👑'], msg = 'Tap Spin to test your luck!';
            const render = () => {
                stage.innerHTML = `<div class="w-full flex justify-between text-xs font-extrabold"><span>Fun Coins: <b class="text-amber-300">🪙 ${coins}</b></span><button type="button" onclick="launchGame('emoji_spin')" class="px-2.5 py-1 rounded-lg bg-white/10">Reset</button></div>
        <div class="w-full p-6 rounded-3xl bg-slate-950 border border-amber-300/35 flex justify-around text-5xl">${r.map(x => `<span class="p-3 rounded-2xl bg-slate-800">${x}</span>`).join('')}</div>
        <div class="text-xs font-bold text-emerald-300">${msg}</div>
        <button type="button" onclick="window._esSpin()" class="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#fbf2d0] to-[#e5be5c] text-slate-950 font-black text-sm shadow-lg">🎰 SPIN (-10 Coins)</button>`;
            };
            window._esSpin = () => {
                if (coins < 10) { msg = 'Out of coins! Tap Reset.'; render(); return; }
                coins -= 10;
                r = [0, 1, 2].map(() => syms[Math.floor(Math.random() * syms.length)]);
                if (r[0] === r[1] && r[1] === r[2]) { coins += 100; msg = '🎉 JACKPOT! +100 Coins!'; }
                else if (r[0] === r[1] || r[1] === r[2] || r[0] === r[2]) { coins += 25; msg = '✨ Pair Match! +25 Coins!'; }
                else msg = 'Nice try! Spin again!';
                render();
            };
            render();
        }

        // 14. BALLOON POP
        function startBalloonPop(stage) {
            document.getElementById('tpModalTitle').textContent = '🎈 14. Balloon Pop';
            stage.innerHTML = `<div class="w-full flex justify-between text-xs font-extrabold"><span>Popped: <b id="bpS" class="text-emerald-400">0</b></span><button type="button" onclick="launchGame('balloon_pop')" class="px-2.5 py-1 rounded-lg bg-white/10">Restart</button></div>
      <canvas id="bpCvs" width="340" height="340" class="w-full max-w-[340px] rounded-2xl bg-slate-950 border border-cyan-400/30 touch-none"></canvas>`;
            const cvs = document.getElementById('bpCvs'), ctx = cvs.getContext('2d');
            let score = 0, bals = [], f = 0;
            const colors = ['#f43f5e', '#38bdf8', '#34d399', '#fbbf24', '#a78bfa'];
            const pop = (e) => {
                const r = cvs.getBoundingClientRect(), t = e.touches ? e.touches[0] : e;
                const x = (t.clientX - r.left) * (cvs.width / r.width), y = (t.clientY - r.top) * (cvs.height / r.height);
                bals = bals.filter(b => {
                    if (Math.hypot(b.x - x, b.y - y) < b.r + 8) { score++; const el = document.getElementById('bpS'); if (el) el.textContent = score; return false; }
                    return true;
                });
            };
            cvs.onclick = pop; cvs.ontouchstart = (e) => { e.preventDefault(); pop(e); };
            const loop = () => {
                ctx.fillStyle = '#070b15'; ctx.fillRect(0, 0, 340, 340);
                f++; if (f % 28 === 0) bals.push({ x: 30 + Math.random() * 280, y: 360, vy: 1.8 + Math.random() * 1.8, r: 22, c: colors[Math.floor(Math.random() * colors.length)] });
                bals = bals.filter(b => {
                    b.y -= b.vy;
                    ctx.fillStyle = b.c; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.moveTo(b.x, b.y + b.r); ctx.lineTo(b.x, b.y + b.r + 16); ctx.stroke();
                    return b.y > -30;
                });
                tpLoopId = requestAnimationFrame(loop);
            };
            loop();
        }

        // 15. NUMBER GUESS (1–50)
        function startNumGuess(stage) {
            document.getElementById('tpModalTitle').textContent = '🔢 15. Number Guess';
            let secret = 1 + Math.floor(Math.random() * 50), tries = 0, hint = 'Guess a secret number between 1 and 50!';
            const render = () => {
                stage.innerHTML = `<div class="w-full flex justify-between text-xs font-extrabold"><span>Tries: <b class="text-amber-300">${tries}</b></span><button type="button" onclick="launchGame('num_guess')" class="px-2.5 py-1 rounded-lg bg-white/10">New Number</button></div>
        <div class="w-full p-5 rounded-2xl bg-slate-800 text-center font-bold text-sm text-emerald-300">${hint}</div>
        <div class="flex gap-2 w-full"><input id="ngInp" type="number" min="1" max="50" placeholder="1 - 50" class="flex-1 px-3 py-2.5 rounded-xl bg-slate-950 border border-white/15 text-center font-black text-white" /><button type="button" onclick="window._ngTry()" class="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs">Guess</button></div>`;
            };
            window._ngTry = () => {
                const v = Number(document.getElementById('ngInp').value);
                if (!v) return;
                tries++;
                if (v === secret) hint = `🎉 Correct! ${secret} found in ${tries} tries!`;
                else if (v < secret) hint = `⬆️ Higher than ${v}!`;
                else hint = `⬇️ Lower than ${v}!`;
                render();
            };
            render();
        }

        // 16. ROCK PAPER SCISSORS
        function startRpsBattle(stage) {
            document.getElementById('tpModalTitle').textContent = '✊ 16. Rock Paper Scissors';
            let you = 0, bot = 0, msg = 'Pick Rock, Paper, or Scissors!';
            const opts = ['✊ Rock', '✋ Paper', '✌️ Scissors'];
            const render = () => {
                stage.innerHTML = `<div class="w-full flex justify-between text-xs font-extrabold"><span>You: <b class="text-emerald-400">${you}</b></span><span>Bot: <b class="text-rose-400">${bot}</b></span></div>
        <div class="w-full p-5 rounded-2xl bg-slate-800 text-center text-sm font-bold text-amber-200">${msg}</div>
        <div class="grid grid-cols-3 gap-2 w-full">${opts.map((o, i) => `<button type="button" onclick="window._rps(${i})" class="py-4 rounded-2xl bg-slate-800 hover:bg-emerald-500/25 border border-white/10 font-extrabold text-xs">${o}</button>`).join('')}</div>`;
            };
            window._rps = (p) => {
                const b = Math.floor(Math.random() * 3);
                if (p === b) msg = `Draw! Both picked ${opts[p]}`;
                else if ((p === 0 && b === 2) || (p === 1 && b === 0) || (p === 2 && b === 1)) { you++; msg = `🎉 You Win! ${opts[p]} beats ${opts[b]}`; }
                else { bot++; msg = `🤖 Bot Wins! ${opts[b]} beats ${opts[p]}`; }
                render();
            };
            render();
        }

        // 17. JUMP & DODGE
        function startJumpDodge(stage) {
            document.getElementById('tpModalTitle').textContent = '🏃 17. Jump & Dodge';
            stage.innerHTML = `<div class="w-full flex justify-between text-xs font-extrabold"><span>Score: <b id="jdS" class="text-emerald-400">0</b></span><button type="button" onclick="launchGame('jump_dodge')" class="px-2.5 py-1 rounded-lg bg-white/10">Restart</button></div>
      <canvas id="jdCvs" width="340" height="220" class="w-full max-w-[340px] rounded-2xl bg-slate-950 border border-violet-400/30 touch-none"></canvas>
      <div class="text-[11px] text-slate-400">Tap canvas to jump over moving crates!</div>`;
            const cvs = document.getElementById('jdCvs'), ctx = cvs.getContext('2d');
            let py = 165, vy = 0, ox = 350, score = 0, alive = true;
            const jump = () => { if (alive && py >= 164) vy = -10.5; };
            cvs.onclick = jump; cvs.ontouchstart = (e) => { e.preventDefault(); jump(); };
            const loop = () => {
                ctx.fillStyle = '#070b15'; ctx.fillRect(0, 0, 340, 220);
                ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 190, 340, 30);
                if (alive) {
                    py += vy; vy += 0.55; if (py > 165) { py = 165; vy = 0; }
                    ox -= 4.2; if (ox < -25) { ox = 350 + Math.random() * 80; score++; const el = document.getElementById('jdS'); if (el) el.textContent = score; }
                    ctx.fillStyle = '#34d399'; ctx.fillRect(42, py, 24, 25);
                    ctx.fillStyle = '#f43f5e'; ctx.fillRect(ox, 166, 22, 24);
                    if (ox < 64 && ox + 22 > 42 && py + 25 > 166) alive = false;
                } else {
                    ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Game Over! Score: ' + score, 170, 110);
                }
                tpLoopId = requestAnimationFrame(loop);
            };
            loop();
        }

        // 18. SHOP WORD SCRAMBLE
        function startWordScramble(stage) {
            document.getElementById('tpModalTitle').textContent = '🔤 18. Shop Word Puzzle';
            const words = ['TOMATO', 'ONION', 'SUGAR', 'COFFEE', 'BISCUIT', 'MANGO', 'APPLE', 'BUTTER', 'PROFIT', 'BILLING'];
            let score = 0, cur = '', scr = '';
            const next = () => { cur = words[Math.floor(Math.random() * words.length)]; scr = cur.split('').sort(() => Math.random() - 0.5).join(''); render(); };
            const render = () => {
                stage.innerHTML = `<div class="w-full flex justify-between text-xs font-extrabold"><span>Solved: <b class="text-emerald-400">${score}</b></span><button type="button" onclick="window._wsSkip()" class="px-2.5 py-1 rounded-lg bg-white/10">Skip</button></div>
        <div class="w-full p-6 rounded-2xl bg-slate-800 text-center space-y-1"><div class="text-[10px] text-slate-400">Unscramble this shop word:</div><div class="text-3xl font-black tracking-[0.25em] text-amber-300">${scr}</div></div>
        <div class="flex gap-2 w-full"><input id="wsInp" type="text" placeholder="Type answer..." class="flex-1 px-3 py-2.5 rounded-xl bg-slate-950 border border-white/15 uppercase font-bold text-white" /><button type="button" onclick="window._wsChk()" class="px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs">Check</button></div>`;
            };
            window._wsSkip = next;
            window._wsChk = () => { const v = (document.getElementById('wsInp').value || '').trim().toUpperCase(); if (v === cur) { score++; next(); } else alert('Try again!'); };
            next();
        }

        // 19. DICE HIGH-LOW
        function startDiceHighLow(stage) {
            document.getElementById('tpModalTitle').textContent = '🎲 19. Dice High-Low';
            let cur = 1 + Math.floor(Math.random() * 6), streak = 0, msg = 'Will next roll be Higher or Lower?';
            const render = () => {
                stage.innerHTML = `<div class="w-full flex justify-between text-xs font-extrabold"><span>Streak: <b class="text-emerald-400">${streak}</b></span><button type="button" onclick="launchGame('dice_hl')" class="px-2.5 py-1 rounded-lg bg-white/10">Reset</button></div>
        <div class="w-full p-6 rounded-2xl bg-slate-800 text-center space-y-2"><div class="text-5xl font-black text-amber-300">🎲 ${cur}</div><div class="text-xs text-slate-300">${msg}</div></div>
        <div class="grid grid-cols-2 gap-3 w-full"><button type="button" onclick="window._dhl(1)" class="py-3.5 rounded-2xl bg-emerald-500 text-slate-950 font-black">⬆️ Higher</button><button type="button" onclick="window._dhl(-1)" class="py-3.5 rounded-2xl bg-rose-500 text-white font-black">⬇️ Lower</button></div>`;
            };
            window._dhl = (dir) => {
                const nxt = 1 + Math.floor(Math.random() * 6);
                if ((dir === 1 && nxt >= cur) || (dir === -1 && nxt <= cur)) { streak++; msg = `✓ Rolled ${nxt}! Streak +1!`; }
                else { streak = 0; msg = `✕ Rolled ${nxt}! Streak reset.`; }
                cur = nxt; render();
            };
            render();
        }

        // 20. BULLSEYE RUSH
        function startAimRush(stage) {
            document.getElementById('tpModalTitle').textContent = '🎯 20. Bullseye Rush';
            stage.innerHTML = `<div class="w-full flex justify-between text-xs font-extrabold"><span>Hits: <b id="arS" class="text-emerald-400">0</b></span><span>Time: <b id="arT" class="text-amber-300">20s</b></span></div>
      <canvas id="arCvs" width="340" height="300" class="w-full max-w-[340px] rounded-2xl bg-slate-950 border border-lime-400/30 touch-none"></canvas>`;
            const cvs = document.getElementById('arCvs'), ctx = cvs.getContext('2d');
            let score = 0, timeLeft = 20, tx = 170, ty = 150;
            const draw = () => {
                ctx.fillStyle = '#070b15'; ctx.fillRect(0, 0, 340, 300);
                ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(tx, ty, 24, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(tx, ty, 14, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(tx, ty, 6, 0, Math.PI * 2); ctx.fill();
            };
            const hit = (e) => {
                if (timeLeft <= 0) return;
                const r = cvs.getBoundingClientRect(), t = e.touches ? e.touches[0] : e;
                const x = (t.clientX - r.left) * (cvs.width / r.width), y = (t.clientY - r.top) * (cvs.height / r.height);
                if (Math.hypot(x - tx, y - ty) <= 28) {
                    score++; const el = document.getElementById('arS'); if (el) el.textContent = score;
                    tx = 35 + Math.random() * 270; ty = 35 + Math.random() * 230; draw();
                }
            };
            cvs.onclick = hit; cvs.ontouchstart = (e) => { e.preventDefault(); hit(e); };
            draw();
            tpTimerId = setInterval(() => {
                timeLeft--; const el = document.getElementById('arT'); if (el) el.textContent = timeLeft + 's';
                if (timeLeft <= 0) { clearInterval(tpTimerId); stage.innerHTML = `<div class="py-10 text-center space-y-3"><div class="text-4xl">🎯</div><div class="text-lg font-black">Bullseyes Hit: ${score}</div><button type="button" onclick="launchGame('aim_rush')" class="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs">Play Again</button></div>`; }
            }, 1000);
        }
    

        // Backup wiring for the profile drawer (runs after index.html's
        // betterment script has injected its buttons).
        (function vbkWireBackupUi() {
            const wire = () => {
                window.vbkDownloadBackup = function () {
                    if (typeof window.exportUserDataJson === 'function') return window.exportUserDataJson();
                    return exportUserDataJson();
                };
                const panel = document.getElementById('profileDrawerPanel');
                if (panel && !document.getElementById('vbkRestoreBtn')) {
                    const label = document.createElement('label');
                    label.id = 'vbkRestoreBtn';
                    label.textContent = '⬆️ Restore Backup';
                    label.style.cssText = 'flex:1;min-height:44px;border-radius:12px;background:#f59e0b;color:#111827;font-weight:800;padding:10px;text-align:center;cursor:pointer;display:flex;align-items:center;justify-content:center';
                    const inp = document.createElement('input');
                    inp.type = 'file';
                    inp.accept = '.json,application/json';
                    inp.style.display = 'none';
                    inp.onchange = (ev) => importUserDataJson(ev);
                    label.appendChild(inp);
                    const backupBtn = document.getElementById('vbkBackupBtn');
                    if (backupBtn && backupBtn.parentNode) backupBtn.parentNode.appendChild(label);
                    else panel.appendChild(label);
                }
            };
            window.addEventListener('load', wire);
            setTimeout(wire, 2600);
            setTimeout(wire, 5600);
        })();
