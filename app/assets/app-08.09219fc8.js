
        // =========================================================================
        // VBK v46 ENTERPRISE OPS ENGINE:
        // 1. Real-World Hardware Hub Detection (No Fake Connect Button)
        //    - Only Bluetooth Pair (navigator.bluetooth) & Wire / Input Check
        //      (USB OTG / WebUSB / WebHID / Physical Keyboard / Mouse / Barcode Scanner signal)
        //    - Shows exact notification if no external hardware detected; stays "No Service"
        // 2. தினசரி Cash கணக்கு & End-of-Day Owner Alert (Analysis & Day-End Tally)
        // 3. Special Access — Temporary Limited-Time Employee Link (1h / 3h / 5h)
        // =========================================================================

        // ---------- FEATURE 1: REAL-WORLD HARDWARE HUB DETECTION (NO FAKE CONNECT) ----------
        let vbkRealWireSignalDetected = false;
        let vbkRealWireSignalSource = '';

        // Detect real external keyboard / barcode scanner bursts or fine pointer mouse signal
        (function initRealHardwareSignalSniffer() {
            let keyTimestamps = [];
            window.addEventListener('keydown', (e) => {
                if (!e.isTrusted) return;
                const now = Date.now();
                keyTimestamps.push(now);
                keyTimestamps = keyTimestamps.filter(t => now - t < 600);
                // Physical external keyboard or rapid barcode gun HID input
                if (e.key && e.key.length === 1 && !e.ctrlKey && !e.altKey) {
                    vbkRealWireSignalDetected = true;
                    vbkRealWireSignalSource = keyTimestamps.length >= 5
                        ? 'Barcode Scanner / Fast HID Signal'
                        : 'Physical External Keyboard Signal';
                }
            }, true);

            window.addEventListener('pointermove', (e) => {
                if (e.isTrusted && e.pointerType === 'mouse') {
                    vbkRealWireSignalDetected = true;
                    if (!vbkRealWireSignalSource) vbkRealWireSignalSource = 'External Mouse Pointer Signal';
                }
            }, { passive: true, capture: true });
        })();

        function showNoExternalHardwareNotice() {
            const t = getVbkHwDict();
            const msg = '🔔 ' + t.noDevMsg;
            const banner = document.getElementById('hwRealDetectBanner');
            if (banner) {
                banner.textContent = msg;
                banner.classList.remove('hidden', 'shake-err');
                void banner.offsetWidth;
                banner.classList.add('shake-err');
            }
            alert(msg);
        }

        // Deep-link to real OS Bluetooth Settings (Windows ms-settings:bluetooth, Android Intent, else clear guide)
        window.openDeviceBluetoothSettings = function () {
            const ua = navigator.userAgent || '';
            const isWin = /Windows/i.test(ua);
            const isAndroid = /Android/i.test(ua);
            const banner = document.getElementById('hwRealDetectBanner');
            const showTip = (txt) => {
                if (banner) { banner.textContent = txt; banner.classList.remove('hidden'); }
            };
            if (isWin) {
                try {
                    const a = document.createElement('a');
                    a.href = 'ms-settings:bluetooth';
                    document.body.appendChild(a); a.click(); a.remove();
                } catch (_) { }
                showTip('⚙️ Opening Windows Bluetooth Settings — turn Bluetooth ON, pair your device, then return here (auto-checks!).');
                return;
            }
            if (isAndroid) {
                try {
                    window.location.href = 'intent:#Intent;action=android.settings.BLUETOOTH_SETTINGS;end;';
                } catch (_) { }
                showTip('⚙️ Opening Android Bluetooth Settings — pair your device, then come back here (auto-checks!).');
                return;
            }
            showTip('⚙️ Open your device Settings → Bluetooth → Turn ON & pair device, then return here & tap Refresh Live!');
        };

        // Auto-recheck real hardware status whenever user returns from OS Bluetooth / USB Settings!
        (function initHwReturnAutoRecheck() {
            const recheck = () => {
                if (activeLeftHubTool === 'printer' && typeof window.vbkRefreshRealHardwareAudit === 'function') {
                    if (Date.now() - (window._vbkHwLastAuditTs || 0) > 2500) {
                        window.vbkRefreshRealHardwareAudit().then(() => {
                            if (activeLeftHubTool === 'printer' && typeof window.renderHardwareHubPanelNow === 'function') {
                                window.renderHardwareHubPanelNow();
                            }
                        }).catch(() => { });
                    }
                }
            };
            window.addEventListener('focus', recheck, { passive: true });
            document.addEventListener('visibilitychange', () => { if (!document.hidden) recheck(); });
        })();

        // 12 Royal Classic Logo Colour Themes (Settings → About & Updates / Brand Studio)
        const VBK_LOGO_THEMES = [
            { id: 'royal_gold', name: 'Royal Gold', c1: '#fff8d6', c2: '#f5b942', c3: '#b4690e' },
            { id: 'rose_gold', name: 'Rose Gold', c1: '#ffe4e6', c2: '#fb7185', c3: '#be123c' },
            { id: 'emerald', name: 'Emerald', c1: '#d1fae5', c2: '#10b981', c3: '#047857' },
            { id: 'sapphire', name: 'Sapphire', c1: '#dbeafe', c2: '#3b82f6', c3: '#1e3a8a' },
            { id: 'platinum', name: 'Platinum', c1: '#ffffff', c2: '#cbd5e1', c3: '#475569' },
            { id: 'crimson', name: 'Crimson', c1: '#fee2e2', c2: '#ef4444', c3: '#7f1d1d' },
            { id: 'cyan_ice', name: 'Cyan Ice', c1: '#cffafe', c2: '#06b6d4', c3: '#0e7490' },
            { id: 'amethyst', name: 'Amethyst', c1: '#f3e8ff', c2: '#a855f7', c3: '#581c87' },
            { id: 'copper', name: 'Copper', c1: '#ffedd5', c2: '#f97316', c3: '#9a3412' },
            { id: 'jade_teal', name: 'Jade Teal', c1: '#ccfbf1', c2: '#14b8a6', c3: '#0f766e' },
            { id: 'champagne', name: 'Champagne', c1: '#ffffff', c2: '#fde68a', c3: '#a16207' },
            { id: 'aurora', name: 'Aurora', c1: '#fff4cc', c2: '#f5b942', c3: '#14b8a6' }
        ];
        window.VBK_LOGO_THEMES = VBK_LOGO_THEMES;
        window.applyVsmartLogoTheme = function (themeId, skipSave) {
            const t = VBK_LOGO_THEMES.find(x => x.id === themeId) || VBK_LOGO_THEMES[0];
            const set = (id, col) => { const el = document.getElementById(id); if (el) el.setAttribute('stop-color', col); };
            set('vsLgStop1', t.c1); set('vsLgStop2', t.c2); set('vsLgStop3', t.c3);
            set('vsLwStop1', '#ffffff'); set('vsLwStop2', t.c1); set('vsLwStop3', t.c2);
            set('vsRwStop1', t.c2); set('vsRwStop2', t.c3);
            try { localStorage.setItem('vbk_logo_theme', t.id); } catch (_) { }
            if (!skipSave && window.currentUser) {
                currentUser.logoColorTheme = t.id;
                try { saveUser(); } catch (_) { }
            }
            window.renderVbkLogoThemeGrid();
        };
        window.renderVbkLogoThemeGrid = function () {
            const g = document.getElementById('vbkLogoThemeGrid');
            if (!g) return;
            const active = (window.currentUser && currentUser.logoColorTheme) || localStorage.getItem('vbk_logo_theme') || 'royal_gold';
            g.innerHTML = VBK_LOGO_THEMES.map(t => {
                const isOn = t.id === active;
                return `<button type="button" onclick="applyVsmartLogoTheme('${t.id}')" class="p-1.5 rounded-xl border ${isOn ? 'border-amber-500 ring-2 ring-amber-400 bg-slate-900 text-white' : 'border-slate-200 bg-slate-50 text-slate-800'} flex flex-col items-center gap-1 transition active:scale-95">
                    <span class="w-7 h-7 rounded-lg shadow-inner border border-black/15" style="background:linear-gradient(135deg,${t.c1},${t.c2},${t.c3});"></span>
                    <span class="text-[8.5px] font-black leading-tight truncate w-full text-center">${admEscHtml(t.name)}</span>
                </button>`;
            }).join('');
        };
        setTimeout(() => {
            try {
                const saved = (window.currentUser && currentUser.logoColorTheme) || localStorage.getItem('vbk_logo_theme') || 'royal_gold';
                window.applyVsmartLogoTheme(saved, true);
            } catch (_) { }
        }, 300);

        async function triggerRealBluetoothPair(devId) {
            const dev = VBK_HW_PERIPHERALS.find(d => d.id === devId);
            if (!dev) return;
            if (!navigator.bluetooth || typeof navigator.bluetooth.requestDevice !== 'function') {
                showNoExternalHardwareNotice();
                return;
            }
            try {
                const btDev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true });
                if (!btDev) {
                    showNoExternalHardwareNotice();
                    return;
                }
                if (btDev.gatt && typeof btDev.gatt.connect === 'function') {
                    await btDev.gatt.connect();
                }
                const st = getHwState();
                st[dev.id] = {
                    connected: true,
                    via: 'Bluetooth (' + (btDev.name || 'Paired Device') + ')',
                    connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                };
                if (dev.id === 'thermal_printer' || dev.id === 'std_printer') {
                    vbkPrinterConnectedDevice = btDev.name || dev.name;
                }
                saveUser();
                if (activeLeftHubTool === 'printer') openLeftHubTool('printer');
            } catch (err) {
                showNoExternalHardwareNotice();
            }
        }

        async function connectRealMediaPeripheral(devId, kind, specificId) {
            if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
                showNoExternalHardwareNotice();
                return;
            }
            const isCam = kind === 'videoinput';
            try {
                const req = specificId
                    ? (isCam ? { video: { deviceId: { exact: specificId } }, audio: false } : { audio: { deviceId: { exact: specificId } }, video: false })
                    : (isCam ? { video: true, audio: false } : { audio: true, video: false });
                const probeStream = await navigator.mediaDevices.getUserMedia(req);
                const tr = isCam ? probeStream.getVideoTracks()[0] : probeStream.getAudioTracks()[0];
                const trackSettings = tr && typeof tr.getSettings === 'function' ? tr.getSettings() : {};
                const devIdPicked = specificId || trackSettings.deviceId || '';
                const label = (tr && tr.label) ? tr.label : (isCam ? 'USB / External Camera' : 'External Microphone');
                try { probeStream.getTracks().forEach(t => t.stop()); } catch (_) { }
                if (isCam) window._vbkSelectedCameraDeviceId = devIdPicked;
                else window._vbkSelectedMicDeviceId = devIdPicked;

                let detectedList = [];
                try {
                    const allDevs = await navigator.mediaDevices.enumerateDevices();
                    detectedList = allDevs.filter(d => d.kind === kind && d.deviceId).map(d => ({
                        deviceId: d.deviceId,
                        label: d.label || (isCam ? 'Camera ' : 'Microphone ') + d.deviceId.slice(0, 5)
                    }));
                } catch (_) { }

                const st = getHwState();
                st[devId] = {
                    connected: true,
                    via: label,
                    deviceId: devIdPicked,
                    availableDevices: detectedList,
                    connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                };
                saveUser();
                if (activeLeftHubTool === 'printer') openLeftHubTool('printer');
            } catch (err) {
                showNoExternalHardwareNotice();
            }
        }
        window.connectRealMediaPeripheral = connectRealMediaPeripheral;

        async function triggerRealWireInputCheck(devId) {
            const dev = VBK_HW_PERIPHERALS.find(d => d.id === devId);
            if (!dev) return;

            if (dev.id === 'ext_camera') {
                await connectRealMediaPeripheral('ext_camera', 'videoinput');
                return;
            }
            if (dev.id === 'ext_mic') {
                await connectRealMediaPeripheral('ext_mic', 'audioinput');
                return;
            }

            let detectedVia = '';

            // 1. Check already-attached WebHID devices (USB OTG barcode scanners, keyboards, mice)
            try {
                if (navigator.hid && typeof navigator.hid.getDevices === 'function') {
                    const hids = await navigator.hid.getDevices();
                    if (hids && hids.length > 0) {
                        detectedVia = 'USB/HID (' + (hids[0].productName || 'Attached HID') + ')';
                    } else if (typeof navigator.hid.requestDevice === 'function' && (dev.id === 'barcode_machine' || dev.id === 'ext_keyboard' || dev.id === 'ext_mouse')) {
                        const picked = await navigator.hid.requestDevice({ filters: [] }).catch(() => []);
                        if (picked && picked.length > 0) {
                            detectedVia = 'USB OTG HID (' + (picked[0].productName || 'External HID') + ')';
                        }
                    }
                }
            } catch (e) { }

            // 2. Check attached WebUSB devices (USB OTG Printers / Scanners)
            if (!detectedVia) {
                try {
                    if (navigator.usb && typeof navigator.usb.getDevices === 'function') {
                        const usbs = await navigator.usb.getDevices();
                        if (usbs && usbs.length > 0) {
                            detectedVia = 'USB OTG (' + (usbs[0].productName || 'USB Peripheral') + ')';
                        } else if (typeof navigator.usb.requestDevice === 'function' && (dev.id === 'std_printer' || dev.id === 'thermal_printer' || dev.id === 'barcode_machine')) {
                            const uDev = await navigator.usb.requestDevice({ filters: [] }).catch(() => null);
                            if (uDev) {
                                detectedVia = 'USB OTG (' + (uDev.productName || 'USB Device') + ')';
                            }
                        }
                    }
                } catch (e) { }
            }

            // Do NOT treat built-in laptop typing/touchpad as external hardware! Only real WebHID/WebUSB/WebSerial/BT counts.
            if (!detectedVia && (dev.id === 'barcode_machine') && navigator.serial && typeof navigator.serial.requestPort === 'function') {
                try {
                    const port = await navigator.serial.requestPort().catch(() => null);
                    if (port) detectedVia = 'USB Serial COM Port';
                } catch (_) { }
            }

            if (!detectedVia) {
                // Strictly DO NOT connect if no real hardware/input is detected
                showNoExternalHardwareNotice();
                return;
            }

            const st = getHwState();
            st[dev.id] = {
                connected: true,
                via: detectedVia,
                connectedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            if (dev.id === 'thermal_printer' || dev.id === 'std_printer') {
                vbkPrinterConnectedDevice = detectedVia;
            }
            saveUser();
            if (activeLeftHubTool === 'printer') openLeftHubTool('printer');
        }

        // Real-world Step-by-Step Connection Guides (Mobile + Laptop + Permissions)
        const VBK_HW_GUIDES = {
            thermal_printer: '1) Phone/PC Settings → Turn Bluetooth ON & pair printer (PIN: 0000 or 1234). 2) Use Chrome (Android/PC) → tap "Bluetooth Pair" & select printer. 3) USB/Wi-Fi printer → tap Bill Print → system print opens automatically.',
            std_printer: '1) Plug USB printer or connect on same Wi-Fi network. 2) Install printer driver on Windows/Android Print Service. 3) Open any Bill → Print → select your printer.',
            ext_camera: '1) Easiest: Tap "Remote Phone QR" → scan QR with 2nd phone camera → both show Connected! 2) USB Webcam/OTG: plug in → tap "Detect Camera" → click Allow Camera permission.',
            ext_mic: '1) Plug USB mic or pair Bluetooth headset in phone/PC Settings. 2) Tap "Detect Mic" → click Allow Microphone permission. 3) Or tap "Remote Phone QR" to use a 2nd phone as wireless Voice Mic!',
            barcode_machine: '1) USB gun: plug via USB/OTG (or pair Bluetooth gun in HID Keyboard mode). 2) No driver needed — gun scans directly into Barcode Mode & Bill Cart! 3) For Serial COM guns, tap "USB / Wire Check".',
            weighing_scale: '1) Bluetooth scale: turn ON BT → pair in Settings → tap "Bluetooth Pair". 2) USB-RS232 scale: plug USB cable → tap "USB / Wire Check" → pick COM port (Chrome PC). 3) Connects live to Loose Weight & Billing Cart.',
            upi_terminal: '1) Pair BT Soundbox/Card Terminal in Settings OR enter Merchant UPI ID in Pay Hub. 2) Dynamic UPI QR works immediately (verify on Soundbox/PhonePe & tap Paid). 3) Auto bank callback needs Razorpay/Cashfree merchant webhook.',
            ext_keyboard: '1) Plug USB keyboard (OTG on phone) OR pair in Bluetooth Settings. 2) Works automatically in Billing, Search & Stock Entry across the app!',
            ext_mouse: '1) Plug USB mouse (OTG on phone) OR pair in Bluetooth Settings. 2) Pointer works automatically across all app buttons & carts!'
        };

        // Cross-App Live Connected Hardware Signals across Barcode, Photo AI, Voice AI, Loose & Billing Cart
        window.vbkRefreshModeHardwareBadges = function () {
            const st = getHwState();
            const pr = window._vbkLiveHwProbe || {};
            const isLive = (id) => Boolean((st[id] && st[id].connected) || (pr[id] && pr[id].connected));
            const extCam = isLive('ext_camera') || Boolean(window._vbkExtCamRemoteConnected);
            const extBc = isLive('barcode_machine');
            const extMic = isLive('ext_mic');
            const printer = isLive('thermal_printer') || isLive('std_printer');
            const upi = isLive('upi_terminal') || Boolean(window.currentUser && currentUser.shopUpiId);
            const scale = isLive('weighing_scale');

            // Inject/update clean floating live strip inside Main Billing / Voice / Barcode / Photo modals!
            const ensurePill = (hostSel, id, items) => {
                const host = document.querySelector(hostSel);
                if (!host) return;
                let el = document.getElementById(id);
                if (!items.length) { if (el) el.remove(); return; }
                if (!el) {
                    el = document.createElement('div');
                    el.id = id;
                    el.className = 'flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-[10px] font-black text-emerald-200 my-1';
                    host.prepend(el);
                }
                el.innerHTML = items.map(t => `<span class="inline-flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>${t}</span>`).join(' <span class="opacity-40">•</span> ');
            };

            const bcItems = [];
            if (extBc) bcItems.push('🔫 Barcode Machine Connected — Scan directly!');
            if (extCam) bcItems.push('📡 External Camera Connected — Use for Scan!');
            ensurePill('#vbkBarcodeModal .p-3, #vbkBarcodeModal > div', 'vbkBcHwLivePill', bcItems);

            const phItems = [];
            if (extCam) phItems.push('📡 External Camera Connected — Use for Photo AI & Scan!');
            ensurePill('#vbkPhotoBillingModal .space-y-3, #vbkPhotoBillingModal > div', 'vbkPhotoHwLivePill', phItems);

            const voItems = [];
            if (extMic) voItems.push('🎙️ External Mic Connected — Voice Active!');
            if (window._vbkExtCamRemoteConnected && window._vbkExtCamCaller === 'voice') voItems.push('📱 Remote Voice Phone Live!');
            ensurePill('#vbkFullBillingAiModal .vbk-fs-ai-studio-top', 'vbkVoiceHwLivePill', voItems);

            const billItems = [];
            if (printer) billItems.push('🧾 Printer Ready');
            if (upi) billItems.push('💳 UPI Connected');
            if (scale) billItems.push('⚖️ Scale Linked');
            if (extBc) billItems.push('🔫 Barcode Gun');
            if (extCam) billItems.push('📡 Ext Cam');
            ensurePill('#simpleBillingPane, #mainBillCartCard, #fsAiRightCartPane', 'vbkBillHwLiveStrip', billItems);

            const looseSub = document.getElementById('looseScaleSub');
            if (looseSub && scale) looseSub.textContent = '🟢 Weight Scale Connected — Live sync ready!';
        };

        // Animated Payment Success Celebration Overlay
        window.vbkShowPaySuccessAnimation = function (amount, mode, billId) {
            let ov = document.getElementById('vbkPaySuccessOverlay');
            if (!ov) {
                ov = document.createElement('div');
                ov.id = 'vbkPaySuccessOverlay';
                ov.className = 'fixed inset-0 z-[100020] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4';
                ov.onclick = () => ov.classList.add('hidden');
                ov.innerHTML = `<style>@keyframes vbkPayPop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.06);opacity:1}100%{transform:scale(1);opacity:1}}@keyframes vbkPayRing{0%{transform:scale(.75);opacity:.8}100%{transform:scale(1.55);opacity:0}}</style>
                <div style="animation:vbkPayPop .4s cubic-bezier(.22,1,.36,1) both" class="w-full max-w-xs rounded-3xl bg-gradient-to-b from-[#0b1f1a] to-[#050d0b] border-2 border-emerald-400/70 p-6 text-center shadow-2xl space-y-3">
                  <div class="relative w-20 h-20 mx-auto flex items-center justify-center">
                    <span style="animation:vbkPayRing 1.3s ease-out infinite" class="absolute inset-0 rounded-full border-4 border-emerald-400"></span>
                    <div class="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-teal-400 flex items-center justify-center text-4xl text-slate-950 font-black shadow-lg">✓</div>
                  </div>
                  <div class="text-lg font-black text-emerald-200">Payment Successful!</div>
                  <div id="vbkPayOkAmt" class="text-3xl font-black text-white">₹0</div>
                  <div id="vbkPayOkMeta" class="text-[11px] font-bold text-teal-300"></div>
                  <div class="text-[10px] text-slate-400 pt-1">Tap anywhere to close</div>
                </div>`;
                document.body.appendChild(ov);
            }
            const amtEl = document.getElementById('vbkPayOkAmt');
            const metaEl = document.getElementById('vbkPayOkMeta');
            if (amtEl) amtEl.textContent = `₹${amount || 0}`;
            if (metaEl) metaEl.textContent = `${mode || 'PAID'}${billId ? ' • ' + billId : ''}`;
            ov.classList.remove('hidden');
            clearTimeout(window._vbkPayOkHideT);
            window._vbkPayOkHideT = setTimeout(() => ov.classList.add('hidden'), 2600);
        };

        // Non-recursive Hardware Hub renderer (FIXES infinite re-render stuck/freeze loop!)
        function renderHardwareHubPanelNow() {
            const panel = document.getElementById('leftHubToolPanel');
            if (!panel) return;
            const st = getHwState();
            const T = getVbkHwDict();
            const probeMap = window._vbkLiveHwProbe || {};

            panel.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <div class="font-extrabold text-amber-200 text-sm">🔌 ${T.title}</div>
            <div class="flex items-center gap-1.5">
              <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9.5px] font-black">${T.badge}</span>
              <button type="button" onclick="window._vbkHwLastAuditTs=0;window.vbkRefreshRealHardwareAudit().then(()=>renderHardwareHubPanelNow())" class="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-[9.5px] font-black text-cyan-200">🔄 ${T.refresh}</button>
            </div>
          </div>

          <div id="hwRealDetectBanner" class="hidden p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-[11px] font-bold leading-relaxed"></div>

          <div class="space-y-2">
            <div class="text-[10px] font-black uppercase tracking-wider text-cyan-300">${T.section}</div>
            ${VBK_HW_PERIPHERALS.map(d => {
                    const info = st[d.id];
                    const pr = probeMap[d.id] || {};
                    const isConn = Boolean((info && info.connected) || pr.connected);
                    const statusBadge = isConn
                        ? `🟢 ${T.connected}${info?.via || pr.detail ? ' (' + admEscHtml(info?.via || pr.detail) + ')' : ''}`
                        : (pr.supported === false
                            ? `⚪ ${T.unsupported}`
                            : (pr.perm === 'denied' || pr.perm === 'prompt' ? `🟡 ${T.permNeed}` : `🔴 ${T.notConn}`));
                    const statusColor = isConn ? 'text-emerald-300' : (pr.supported === false ? 'text-slate-400' : (pr.perm === 'denied' || pr.perm === 'prompt' ? 'text-amber-300' : 'text-rose-400'));
                    const reqTxt = T[pr.needKey] || T.reqUsb;
                    const guideTxt = VBK_HW_GUIDES[d.id] || '';
                    return `
                <div class="p-2.5 rounded-xl bg-white/[0.04] border ${isConn ? 'border-emerald-400/45' : 'border-white/10'} space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2.5 min-w-0">
                      <span class="text-lg shrink-0">${d.icon}</span>
                      <div class="min-w-0">
                        <div class="font-extrabold text-[11.5px] text-white truncate">${admEscHtml(d.name)}</div>
                        <div class="text-[10px] font-black ${statusColor}">${statusBadge}</div>
                        ${!isConn ? `<div class="text-[9.5px] text-slate-400">${reqTxt}</div>` : ''}
                      </div>
                    </div>
                    ${isConn ? `<button type="button" onclick="disconnectHardwareDevice('${d.id}')" class="px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-400/35 text-rose-200 font-black text-[10px] shrink-0">${T.disconnect}</button>` : ''}
                  </div>
                    ${!isConn ? `
                    <div class="grid grid-cols-2 gap-1.5 text-[10px] font-black">
                      ${d.id === 'ext_camera'
                        ? `<button type="button" onclick="openExternalCameraConnectModal('hardware')" class="py-1.5 px-2 rounded-lg bg-indigo-500/25 hover:bg-indigo-500/35 border border-indigo-400/40 text-indigo-200">📱 ${T.remPhone}</button>
                           <button type="button" onclick="triggerRealWireInputCheck('ext_camera')" class="py-1.5 px-2 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-amber-200">📷 ${T.detectCam}</button>`
                        : (d.id === 'ext_mic'
                            ? `<button type="button" onclick="openExternalCameraConnectModal('voice')" class="py-1.5 px-2 rounded-lg bg-teal-500/25 hover:bg-teal-500/35 border border-teal-400/40 text-teal-200">📱 ${T.remPhone}</button>
                               <button type="button" onclick="triggerRealWireInputCheck('ext_mic')" class="py-1.5 px-2 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-amber-200">🎙️ ${T.detectMic}</button>`
                            : `<div class="col-span-2 grid grid-cols-3 gap-1">
                                 <button type="button" onclick="openDeviceBluetoothSettings()" class="py-1.5 px-1.5 rounded-lg bg-slate-700/70 hover:bg-slate-600/80 border border-white/20 text-white">⚙️ BT Settings</button>
                                 <button type="button" onclick="triggerRealBluetoothPair('${d.id}')" class="py-1.5 px-1.5 rounded-lg bg-indigo-500/25 hover:bg-indigo-500/35 border border-indigo-400/40 text-indigo-200">📡 ${T.btPair}</button>
                                 <button type="button" onclick="triggerRealWireInputCheck('${d.id}')" class="py-1.5 px-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 text-amber-200">🔌 ${T.usbCheck}</button>
                               </div>`)}
                    </div>
                  ` : (Array.isArray(info?.availableDevices) && info.availableDevices.length > 1 ? `
                    <div class="flex flex-wrap gap-1 pt-1">
                      ${info.availableDevices.map(av => `<button type="button" onclick="connectRealMediaPeripheral('${d.id}', '${d.id === 'ext_camera' ? 'videoinput' : 'audioinput'}', '${admEscHtml(av.deviceId)}')" class="px-2 py-0.5 rounded-lg text-[9.5px] font-bold border ${av.deviceId === info.deviceId ? 'bg-emerald-500/30 border-emerald-400 text-emerald-200' : 'bg-white/5 border-white/15 text-slate-300'}">${admEscHtml(av.label)}</button>`).join('')}
                    </div>
                  ` : '')}
                  ${guideTxt ? `<details class="pt-1 border-t border-white/5"><summary class="cursor-pointer text-[9.5px] font-bold text-cyan-300">📖 How to connect (Mobile &amp; Laptop)</summary><div class="text-[10px] text-slate-300 leading-relaxed pt-1">${guideTxt}</div></details>` : ''}
                </div>`;
                }).join('')}
          </div>

          <div class="space-y-2 pt-2 border-t border-white/10">
            <div class="text-[10px] font-black uppercase tracking-wider text-amber-300">${T.syncTitle}</div>
            <div class="space-y-1.5">
              ${VBK_SYNC_DEVICES.map(sd => `
                <div class="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="text-base">${sd.icon}</span>
                    <span class="font-bold text-[11.5px] text-slate-200">${admEscHtml(sd.name)}</span>
                  </div>
                  <span class="px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-300 font-black text-[9.5px]">🔴 ${T.notConn}</span>
                </div>`).join('')}
            </div>
            <div class="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-400/35 text-[10.5px] text-indigo-200 leading-relaxed">
              ℹ️ ${T.syncInfo}
            </div>
          </div>

          <div class="space-y-1.5 pt-2 border-t border-white/10">
            <div class="text-[10px] font-extrabold uppercase text-emerald-300">AI OS Store Type</div>
            <div class="grid grid-cols-2 gap-2 text-xs font-black">
              <button type="button" onclick="currentUser.aiOsType='Departmental Store';saveUser();renderHardwareHubPanelNow();" class="py-2 rounded-xl border ${(currentUser.aiOsType || 'Supermarket') === 'Departmental Store' ? 'border-amber-300 bg-amber-400/20 text-amber-200' : 'border-white/10 bg-white/5 text-slate-300'}">🏬 Departmental Store</button>
              <button type="button" onclick="currentUser.aiOsType='Supermarket';saveUser();renderHardwareHubPanelNow();" class="py-2 rounded-xl border ${(currentUser.aiOsType || 'Supermarket') === 'Supermarket' ? 'border-emerald-300 bg-emerald-400/20 text-emerald-200' : 'border-white/10 bg-white/5 text-slate-300'}">🛒 Supermarket</button>
            </div>
          </div>`;
        }
        window.renderHardwareHubPanelNow = renderHardwareHubPanelNow;

        // Override Hardware Hub renderer (throttled 15s live audit, ZERO infinite recursion!)
        const _prevOpenLeftV46 = openLeftHubTool;
        openLeftHubTool = function (tool) {
            if (tool === 'printer') {
                activeLeftHubTool = 'printer';
                ['rewards', 'trust', 'live', 'secret', 'fun_ai', 'doubts_ai', 'doubts', 'news', 'data', 'b2b_partner', 'company', 'feedback', 'printer', 'screen', 'apps', 'jobs'].forEach(k => {
                    const el = document.getElementById('lhTile_' + k);
                    if (el) {
                        el.classList.toggle('ring-2', k === 'printer');
                        el.classList.toggle('ring-amber-300', k === 'printer');
                    }
                });
                renderHardwareHubPanelNow();
                if (!window._vbkHwLastAuditTs || Date.now() - window._vbkHwLastAuditTs > 15000) {
                    window._vbkHwLastAuditTs = Date.now();
                    window.vbkRefreshRealHardwareAudit().then(() => {
                        if (activeLeftHubTool === 'printer') renderHardwareHubPanelNow();
                    }).catch(() => { });
                }
                return;
            }
            _prevOpenLeftV46(tool);
        };

        // ---------- FEATURE 2: தினசரி CASH கணக்கு & END-OF-DAY OWNER ALERT ----------
        function getTodayCashLedgerMetrics() {
            if (!currentUser) return { cashSales: 0, cashExpenses: 0 };
            const now = Date.now();
            const dayMs = 86400000;
            const cashSales = (currentUser.sales || [])
                .filter(s => (!s.ts || (now - s.ts) <= dayMs) && (s.mode === 'Cash' || (s.mode && s.mode.includes('Cash'))))
                .reduce((sum, s) => sum + (Number(s.total) || 0), 0);
            const cashExpenses = (currentUser.expenses || [])
                .filter(e => !e.id || (now - e.id) <= dayMs)
                .reduce((sum, e) => sum + (Number(e.amt) || 0), 0);
            return { cashSales, cashExpenses };
        }

        function getDailyCashLang() {
            return (window.currentUser && currentUser.lang) || document.getElementById('profLangSelect')?.value || localStorage.getItem('vbk_language') || 'en-IN';
        }

        function getDailyCashI18n(lang) {
            const l = ['en-IN', 'ta-IN', 'hi-IN', 'kn-IN'].includes(lang) ? lang : 'en-IN';
            const dict = {
                'en-IN': {
                    exact: 'Exact Match (₹0)',
                    shortLbl: 'Cash Short',
                    excessLbl: 'Cash Excess',
                    shortDetail: (exp, act, amt) => `Expected: ₹${exp} | Actual Box: ₹${act} → Cash Short (-₹${amt}). Send an instant alert to Owner.`,
                    excessDetail: (exp, act, amt) => `Expected: ₹${exp} | Actual Box: ₹${act} → Cash Excess (+₹${amt}). Send a report to Owner.`,
                    waHeader: '🚨 *VBK OWNER CASH MISMATCH ALERT*',
                    waShop: '🏪 Shop',
                    waDate: '📅 Date',
                    waOpen: '1️⃣ Opening Cash',
                    waSales: '2️⃣ + Cash Sales',
                    waExp: '3️⃣ − Cash Expenses',
                    waWith: '3️⃣b − Cash Withdrawals',
                    waRef: '4️⃣ − Cash Refunds',
                    waExpected: '📊 Expected Box Cash',
                    waActual: '5️⃣ Actual Box Cash',
                    waDiff: '6️⃣ Difference',
                    enterActual: '5️⃣ Please enter Actual Box Cash at End of Day (₹).',
                    savedExact: '✅ Exact Match (₹0)! Daily Cash Tally saved.',
                    savedMismatch: (msg) => `🚨 Owner Cash Mismatch Alert Created!\n${msg}\nTap the "📲 WhatsApp Owner Alert" button in the red banner to notify the owner.`
                },
                'ta-IN': {
                    exact: 'Exact Match (₹0)',
                    shortLbl: 'Cash குறைவு',
                    excessLbl: 'Cash அதிகம்',
                    shortDetail: (exp, act, amt) => `Expected: ₹${exp} | Actual Box: ₹${act} → Cash குறைவு (-₹${amt}). Owner-ku udane alert anuppalam.`,
                    excessDetail: (exp, act, amt) => `Expected: ₹${exp} | Actual Box: ₹${act} → Cash அதிகம் (+₹${amt}). Owner-ku report anuppalam.`,
                    waHeader: '🚨 *VBK OWNER CASH MISMATCH ALERT*',
                    waShop: '🏪 கடை',
                    waDate: '📅 தேதி',
                    waOpen: '1️⃣ தொடக்க ரொக்கம்',
                    waSales: '2️⃣ + ரொக்க விற்பனை',
                    waExp: '3️⃣ − ரொக்க செலவுகள்',
                    waWith: '3️⃣b − எடுத்த பணம்',
                    waRef: '4️⃣ − திருப்பிய பணம்',
                    waExpected: '📊 எதிர்பார்க்கப்படும் பாக்ஸ் பணம்',
                    waActual: '5️⃣ நாள் முடிவில் பாக்ஸ் பணம்',
                    waDiff: '6️⃣ வித்தியாசம்',
                    enterActual: '5️⃣ நாள் முடிவில் உண்மையில் இருக்கும் Cash (Actual Box Cash ₹) enter pannunga.',
                    savedExact: '✅ Exact Match (₹0)! தினசரி Cash கணக்கு save aagiduchu.',
                    savedMismatch: (msg) => `🚨 Owner Cash Mismatch Alert Created!\n${msg}\nRed alert banner-la irukura "📲 WhatsApp Owner Alert" button tap panni owner-ku report anuppalam.`
                },
                'hi-IN': {
                    exact: 'सही मिलान (₹0)',
                    shortLbl: 'कैश कम',
                    excessLbl: 'कैश अधिक',
                    shortDetail: (exp, act, amt) => `अपेक्षित: ₹${exp} | वास्तविक बॉक्स: ₹${act} → कैश कम (-₹${amt})। मालिक को तुरंत अलर्ट भेजें।`,
                    excessDetail: (exp, act, amt) => `अपेक्षित: ₹${exp} | वास्तविक बॉक्स: ₹${act} → कैश अधिक (+₹${amt})। मालिक को रिपोर्ट भेजें।`,
                    waHeader: '🚨 *VBK मालिक कैश अंतर अलर्ट*',
                    waShop: '🏪 दुकान',
                    waDate: '📅 दिनांक',
                    waOpen: '1️⃣ शुरुआती कैश',
                    waSales: '2️⃣ + कैश बिक्री',
                    waExp: '3️⃣ − कैश खर्च',
                    waWith: '3️⃣b − कैश निकासी',
                    waRef: '4️⃣ − कैश रिफंड',
                    waExpected: '📊 अपेक्षित बॉक्स कैश',
                    waActual: '5️⃣ वास्तविक बॉक्स कैश',
                    waDiff: '6️⃣ अंतर',
                    enterActual: '5️⃣ कृपया दिन के अंत में वास्तविक बॉक्स कैश (₹) दर्ज करें।',
                    savedExact: '✅ सही मिलान (₹0)! दैनिक कैश मिलान सहेजा गया।',
                    savedMismatch: (msg) => `🚨 मालिक कैश अंतर अलर्ट बनाया गया!\n${msg}\nमालिक को सूचित करने के लिए लाल बैनर में "📲 WhatsApp Owner Alert" बटन दबाएं।`
                },
                'kn-IN': {
                    exact: 'ಸರಿಯಾದ ಹೊಂದಾಣಿಕೆ (₹0)',
                    shortLbl: 'ನಗದು ಕೊರತೆ',
                    excessLbl: 'ನಗದು ಹೆಚ್ಚು',
                    shortDetail: (exp, act, amt) => `ನಿರೀಕ್ಷಿತ: ₹${exp} | ನಿಜವಾದ ಬಾಕ್ಸ್: ₹${act} → ನಗದು ಕೊರತೆ (-₹${amt}). ಮಾಲೀಕರಿಗೆ ತಕ್ಷಣ ಎಚ್ಚರಿಕೆ ಕಳುಹಿಸಿ.`,
                    excessDetail: (exp, act, amt) => `ನಿರೀಕ್ಷಿತ: ₹${exp} | ನಿಜವಾದ ಬಾಕ್ಸ್: ₹${act} → ನಗದು ಹೆಚ್ಚು (+₹${amt}). ಮಾಲೀಕರಿಗೆ ವರದಿ ಕಳುಹಿಸಿ.`,
                    waHeader: '🚨 *VBK ಮಾಲೀಕರ ನಗದು ವ್ಯತ್ಯಾಸ ಎಚ್ಚರಿಕೆ*',
                    waShop: '🏪 ಅಂಗಡಿ',
                    waDate: '📅 ದಿನಾಂಕ',
                    waOpen: '1️⃣ ಆರಂಭಿಕ ನಗದು',
                    waSales: '2️⃣ + ನಗದು ಮಾರಾಟ',
                    waExp: '3️⃣ − ನಗದು ವೆಚ್ಚಗಳು',
                    waWith: '3️⃣b − ನಗದು ಹಿಂಪಡೆಯುವಿಕೆ',
                    waRef: '4️⃣ − ನಗದು ಮರುಪಾವತಿ',
                    waExpected: '📊 ನಿರೀಕ್ಷಿತ ಬಾಕ್ಸ್ ನಗದು',
                    waActual: '5️⃣ ನಿಜವಾದ ಬಾಕ್ಸ್ ನಗದು',
                    waDiff: '6️⃣ ವ್ಯತ್ಯಾಸ',
                    enterActual: '5️⃣ ದಯವಿಟ್ಟು ದಿನದ ಅಂತ್ಯದ ನಿಜವಾದ ಬಾಕ್ಸ್ ನಗದು (₹) ನಮೂದಿಸಿ.',
                    savedExact: '✅ ಸರಿಯಾದ ಹೊಂದಾಣಿಕೆ (₹0)! ದೈನಂದಿನ ನಗದು ಲೆಕ್ಕ ಉಳಿಸಲಾಗಿದೆ.',
                    savedMismatch: (msg) => `🚨 ಮಾಲೀಕರ ನಗದು ವ್ಯತ್ಯಾಸ ಎಚ್ಚರಿಕೆ ರಚಿಸಲಾಗಿದೆ!\n${msg}\nಮಾಲೀಕರಿಗೆ ತಿಳಿಸಲು ಕೆಂಪು ಬ್ಯಾನರ್‌ನಲ್ಲಿರುವ "📲 WhatsApp Owner Alert" ಬಟನ್ ಒತ್ತಿರಿ.`
                }
            };
            return dict[l];
        }

        function recalcDailyCashLedger() {
            if (!currentUser) return;
            const t = getDailyCashI18n(getDailyCashLang());
            const { cashSales, cashExpenses } = getTodayCashLedgerMetrics();
            const salesEl = document.getElementById('dcCashSalesAuto');
            const expEl = document.getElementById('dcCashExpensesAuto');
            if (salesEl) salesEl.textContent = `₹${cashSales.toLocaleString('en-IN')}`;
            if (expEl) expEl.textContent = `₹${cashExpenses.toLocaleString('en-IN')}`;

            const openInp = document.getElementById('dcOpeningCash');
            const withInp = document.getElementById('dcCashWithdrawals');
            const refInp = document.getElementById('dcCashRefunds');
            const actInp = document.getElementById('dcActualBoxCash');
            if (!openInp) return;

            const opening = Number(openInp.value) || 0;
            const withdrawals = Number(withInp?.value) || 0;
            const refunds = Number(refInp?.value) || 0;
            const expected = opening + cashSales - cashExpenses - withdrawals - refunds;

            const expDisp = document.getElementById('dcExpectedCashDisplay');
            if (expDisp) expDisp.textContent = `₹${expected.toLocaleString('en-IN')}`;

            const badge = document.getElementById('dcDiffStatusBadge');
            const banner = document.getElementById('dcOwnerMismatchBanner');
            const pill = document.getElementById('dcMismatchPill');
            const detailTxt = document.getElementById('dcMismatchDetailTxt');

            const hasActual = actInp && actInp.value !== '';
            const actual = hasActual ? Number(actInp.value) : expected;
            const diff = actual - expected;

            if (!hasActual || diff === 0) {
                if (badge) {
                    badge.textContent = t.exact;
                    badge.className = 'text-sm font-black text-emerald-300 mt-0.5';
                }
                if (banner) banner.classList.add('hidden');
            } else if (diff < 0) {
                const shortAmt = Math.abs(diff);
                if (badge) {
                    badge.textContent = `${t.shortLbl} (-₹${shortAmt.toLocaleString('en-IN')})`;
                    badge.className = 'text-sm font-black text-rose-400 mt-0.5';
                }
                if (pill) pill.textContent = `-₹${shortAmt}`;
                if (detailTxt) {
                    detailTxt.textContent = t.shortDetail(expected, actual, shortAmt);
                }
                if (banner) banner.classList.remove('hidden');
            } else {
                if (badge) {
                    badge.textContent = `${t.excessLbl} (+₹${diff.toLocaleString('en-IN')})`;
                    badge.className = 'text-sm font-black text-amber-300 mt-0.5';
                }
                if (pill) pill.textContent = `+₹${diff}`;
                if (detailTxt) {
                    detailTxt.textContent = t.excessDetail(expected, actual, diff);
                }
                if (banner) banner.classList.remove('hidden');
            }
        }

        function sendWhatsAppOwnerCashAlert(customRecord) {
            if (!currentUser) return;
            const t = getDailyCashI18n(getDailyCashLang());
            const { cashSales, cashExpenses } = getTodayCashLedgerMetrics();
            const opening = customRecord ? customRecord.opening : (Number(document.getElementById('dcOpeningCash')?.value) || 0);
            const withdrawals = customRecord ? (customRecord.withdrawals || 0) : (Number(document.getElementById('dcCashWithdrawals')?.value) || 0);
            const refunds = customRecord ? (customRecord.refunds || 0) : (Number(document.getElementById('dcCashRefunds')?.value) || 0);
            const expected = customRecord ? customRecord.expected : (opening + cashSales - cashExpenses - withdrawals - refunds);
            const actual = customRecord ? customRecord.actual : (Number(document.getElementById('dcActualBoxCash')?.value) || 0);
            const diff = actual - expected;
            const statusStr = diff === 0
                ? t.exact
                : diff < 0
                    ? `${t.shortLbl} (-₹${Math.abs(diff)})`
                    : `${t.excessLbl} (+₹${diff})`;

            const ownerPhone = normalizePhone10(currentUser.phone || '');
            const waTarget = ownerPhone.length === 10 ? `91${ownerPhone}` : '';
            const msg =
                `${t.waHeader}
` +
                `${t.waShop}: ${currentUser.shopName} (${currentUser.uniqueId})
` +
                `${t.waDate}: ${new Date().toLocaleDateString('en-IN')} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
` +
                `━━━━━━━━━━━━━━━━━━
` +
                `${t.waOpen}: ₹${opening}
` +
                `${t.waSales}: ₹${cashSales}
` +
                `${t.waExp}: ₹${cashExpenses}
` +
                `${t.waWith}: ₹${withdrawals}
` +
                `${t.waRef}: ₹${refunds}
` +
                `━━━━━━━━━━━━━━━━━━
` +
                `${t.waExpected}: ₹${expected}
` +
                `${t.waActual}: ₹${actual}
` +
                `${t.waDiff}: *${statusStr}*`;

            const url = waTarget
                ? `https://wa.me/${waTarget}?text=${encodeURIComponent(msg)}`
                : `https://wa.me/?text=${encodeURIComponent(msg)}`;
            window.open(url, '_blank');
        }

        function saveDailyCashTallyRecord() {
            if (!currentUser) return;
            const t = getDailyCashI18n(getDailyCashLang());
            const { cashSales, cashExpenses } = getTodayCashLedgerMetrics();
            const opening = Number(document.getElementById('dcOpeningCash')?.value) || 0;
            const withdrawals = Number(document.getElementById('dcCashWithdrawals')?.value) || 0;
            const refunds = Number(document.getElementById('dcCashRefunds')?.value) || 0;
            const actualInp = document.getElementById('dcActualBoxCash');
            if (!actualInp || actualInp.value === '') {
                return alert(t.enterActual);
            }
            const actual = Number(actualInp.value) || 0;
            const expected = opening + cashSales - cashExpenses - withdrawals - refunds;
            const diff = actual - expected;

            const rec = {
                id: Date.now(),
                date: new Date().toLocaleDateString('en-IN'),
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                opening,
                cashSales,
                cashExpenses,
                withdrawals,
                refunds,
                expected,
                actual,
                diff
            };

            currentUser.dailyCashDraft = { opening, withdrawals, refunds, actual };
            currentUser.zReports = currentUser.zReports || [];
            currentUser.zReports.unshift(rec);

            if (diff !== 0) {
                currentUser.ownerCashAlerts = currentUser.ownerCashAlerts || [];
                currentUser.ownerCashAlerts.unshift({
                    id: rec.id,
                    date: rec.date,
                    time: rec.time,
                    expected,
                    actual,
                    diff,
                    label: diff < 0 ? `${t.shortLbl} (-₹${Math.abs(diff)})` : `${t.excessLbl} (+₹${diff})`
                });
            }

            saveUser();
            recalcDailyCashLedger();

            if (diff === 0) {
                alert(t.savedExact);
            } else {
                const statusMsg = diff < 0 ? `${t.shortLbl} (-₹${Math.abs(diff)})` : `${t.excessLbl} (+₹${diff})`;
                alert(t.savedMismatch(statusMsg));
            }
        }

        const _origRenderProAnalyticsV46 = renderProAnalytics;
        renderProAnalytics = function () {
            _origRenderProAnalyticsV46();
            if (currentUser && currentUser.dailyCashDraft) {
                const d = currentUser.dailyCashDraft;
                const oEl = document.getElementById('dcOpeningCash');
                const wEl = document.getElementById('dcCashWithdrawals');
                const rEl = document.getElementById('dcCashRefunds');
                const aEl = document.getElementById('dcActualBoxCash');
                if (oEl && !oEl.value && d.opening) oEl.value = d.opening;
                if (wEl && !wEl.value && d.withdrawals) wEl.value = d.withdrawals;
                if (rEl && !rEl.value && d.refunds) rEl.value = d.refunds;
                if (aEl && !aEl.value && d.actual !== undefined) aEl.value = d.actual;
            }
            recalcDailyCashLedger();
        };

        // ---------- FEATURE 3: SPECIAL ACCESS — TEMPORARY LIMITED-TIME EMPLOYEE LINK (1h / 3h / 5h) ----------
        const EMP_TEMP_SESSION_KEY = 'vbk_emp_temp_session_v46';
        let empSelectedHours = 3;
        let empCountdownInterval = null;

        function selectEmpAccessHours(hrs) {
            empSelectedHours = hrs;
            if (activeAdvTool === 'special_access') openAdvTool('special_access');
        }

        async function generateEmployeeTempLink() {
            if (!currentUser) return;
            const allowStock = !!document.getElementById('empAllowStockChk')?.checked;
            const customH = Number(document.getElementById('empCustomHoursInp')?.value || 0);
            const hrs = (Number.isFinite(customH) && customH > 0) ? customH : (empSelectedHours || 3);
            let expiresAt = Date.now() + hrs * 3600 * 1000;
            const token = 'EMP-' + Math.random().toString(36).slice(2, 8).toUpperCase() + '-' + Date.now().toString(36).slice(-4).toUpperCase();

            if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.createSpecialAccessLink === 'function') {
                const srvRes = await window.vbkSupabaseSync.createSpecialAccessLink(token, hrs, allowStock);
                if (srvRes && srvRes.ok && srvRes.data && srvRes.data.expires_at) {
                    const parsed = Date.parse(srvRes.data.expires_at);
                    if (Number.isFinite(parsed)) expiresAt = parsed;
                }
            }

            currentUser.empTempLinks = currentUser.empTempLinks || [];
            currentUser.empTempLinks.unshift({
                token,
                hours: hrs,
                allowStock,
                createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                expiresAt,
                revoked: false
            });
            saveUser();
            openAdvTool('special_access');
        }

        function buildEmployeeAccessUrl(linkObj) {
            const base = window.location.href.split('#')[0].split('?')[0];
            const payload = btoa(JSON.stringify({
                uid: currentUser.uniqueId,
                token: linkObj.token,
                exp: linkObj.expiresAt,
                stk: linkObj.allowStock ? 1 : 0
            }));
            return `${base}?emp_access=${encodeURIComponent(payload)}`;
        }

        function copyEmployeeAccessLink(token) {
            const linkObj = (currentUser.empTempLinks || []).find(x => x.token === token);
            if (!linkObj) return;
            const url = buildEmployeeAccessUrl(linkObj);
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(url).then(() => alert('✓ Temporary Employee Link copied!')).catch(() => {
                    if (window.vbkCopyTextSafe) window.vbkCopyTextSafe(url).then(ok => { if (ok) alert('✓ Temporary Employee Link copied!'); else prompt('Copy Temporary Employee Link:', url); });
                });
            } else {
                prompt('Copy Temporary Employee Link:', url);
            }
        }

        function shareEmployeeAccessWhatsApp(token) {
            const linkObj = (currentUser.empTempLinks || []).find(x => x.token === token);
            if (!linkObj) return;
            const url = buildEmployeeAccessUrl(linkObj);
            const perms = linkObj.allowStock ? 'Billing + Stock Update' : 'Billing Only';
            const msg =
                `🔗 *VBK Temporary Employee Access Link*
` +
                `🏪 Shop: ${currentUser.shopName}
` +
                `⏳ Valid For: ${linkObj.hours} Hour(s)
` +
                `🔒 Access: ${perms} (No ID/Password needed)
` +
                `👉 Open Link: ${url}`;
            window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
        }

        async function revokeEmployeeAccessLink(token) {
            const linkObj = (currentUser.empTempLinks || []).find(x => x.token === token);
            if (linkObj) {
                linkObj.revoked = true;
                saveUser();
            }
            if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.revokeSpecialAccessLink === 'function') {
                await window.vbkSupabaseSync.revokeSpecialAccessLink(token);
            }
            openAdvTool('special_access');
        }

        function openEmployeeLinkDirectlyInBrowser(token) {
            const linkObj = (currentUser.empTempLinks || []).find(x => x.token === token);
            if (!linkObj) return;
            if (linkObj.revoked || Date.now() >= linkObj.expiresAt) {
                return alert('⛔ This temporary employee link is Expired / Invalid.');
            }
            activateEmployeeTempSession({
                uid: currentUser.uniqueId,
                token: linkObj.token,
                exp: linkObj.expiresAt,
                stk: linkObj.allowStock ? 1 : 0
            });
            closeProfileDrawer();
        }

        function handleExpiredSpecialAccessToken() {
            clearInterval(empCountdownInterval);
            sessionStorage.removeItem(EMP_TEMP_SESSION_KEY);
            document.body.classList.remove('vbk-emp-temp-mode', 'vbk-emp-allow-stock');
            document.getElementById('empTempAccessBanner')?.classList.add('hidden');
            try {
                const cleanUrl = window.location.href.split('?')[0];
                window.history.replaceState({}, document.title, cleanUrl);
            } catch (e) { }
            logoutToAuth();
            if (typeof showAuthStatusBanner === 'function') {
                showAuthStatusBanner('expired', '⏳ Special Access Link Expired', 'Special access link expired. Ask the store owner for a new link.');
            }
            alert('Special access link expired');
        }
        window.handleExpiredSpecialAccessToken = handleExpiredSpecialAccessToken;

        async function activateEmployeeTempSession(sess) {
            loadStores();
            let targetUser = usersDb[sess.uid] || null;
            let expiresAtMs = Number(sess.exp || 0);
            let allowStk = Boolean(sess.stk);

            // Validate server-side special_access_links first so fresh devices & expired tokens enforce Supabase rules
            if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.redeemSpecialAccessLink === 'function' && navigator.onLine) {
                const srv = await window.vbkSupabaseSync.redeemSpecialAccessLink(sess.token);
                if (srv && srv.valid === true) {
                    expiresAtMs = srv.expires_at ? Date.parse(srv.expires_at) : expiresAtMs;
                    allowStk = Boolean(srv.allow_stock);
                    targetUser = Object.assign({
                        uniqueId: srv.owner_unique_id || sess.uid,
                        name: srv.display_name || srv.shop_name || sess.uid,
                        shopName: srv.shop_name || 'V Store',
                        displayName: srv.display_name || '',
                        storeCategory: srv.store_category || 'Retail Shop',
                        lang: srv.lang || 'en-IN',
                        products: [],
                        sales: [],
                        cart: [],
                        heldBills: [],
                        extraCharge: 0,
                        status: 'active',
                        accessType: 'permanent'
                    }, targetUser || {}, {
                        uniqueId: srv.owner_unique_id || sess.uid,
                        shopName: srv.shop_name || targetUser?.shopName || 'V Store',
                        products: Array.isArray(srv.products) ? srv.products : (targetUser?.products || []),
                        sales: Array.isArray(srv.sales) ? srv.sales : (targetUser?.sales || [])
                    });
                    usersDb[targetUser.uniqueId] = targetUser;
                    saveUsers();
                } else if (srv && (srv.reason === 'expired' || srv.reason === 'revoked' || srv.reason === 'not_found' || srv.reason === 'owner_inactive')) {
                    sessionStorage.removeItem(EMP_TEMP_SESSION_KEY);
                    if (typeof showAuthStatusBanner === 'function') {
                        showAuthStatusBanner('expired', '⏳ Special Access Link Expired', 'Special access link expired');
                    }
                    alert('Special access link expired');
                    return false;
                }
            }

            if (!targetUser) {
                alert('⛔ Invalid Employee Link — Shop account not found.');
                return false;
            }
            const savedLink = (targetUser.empTempLinks || []).find(x => x.token === sess.token);
            if ((savedLink && savedLink.revoked) || Date.now() >= expiresAtMs) {
                sessionStorage.removeItem(EMP_TEMP_SESSION_KEY);
                if (typeof showAuthStatusBanner === 'function') {
                    showAuthStatusBanner('expired', '⏳ Special Access Link Expired', 'Special access link expired');
                }
                alert('Special access link expired');
                return false;
            }

            const finalSess = { uid: targetUser.uniqueId, token: sess.token, exp: expiresAtMs, stk: allowStk ? 1 : 0 };
            sessionStorage.setItem(EMP_TEMP_SESSION_KEY, JSON.stringify(finalSess));
            currentUser = targetUser;
            document.body.classList.add('vbk-emp-temp-mode');
            document.body.classList.toggle('vbk-emp-allow-stock', allowStk);

            const banner = document.getElementById('empTempAccessBanner');
            const scopeTxt = document.getElementById('empTempAccessScopeTxt');
            if (banner) banner.classList.remove('hidden');
            if (scopeTxt) {
                scopeTxt.textContent = allowStk
                    ? 'Simple → Billing + Stock Update (Owner Tools Locked)'
                    : 'Simple → Billing Only (Profit & Owner Tools Locked)';
            }

            document.getElementById('authScreen').classList.add('hidden');
            openMainApp();
            setAppMode('simple');
            setSimpleTab('billing');
            startEmployeeLiveCountdown(expiresAtMs, targetUser.uniqueId, sess.token);
            return true;
        }

        function startEmployeeLiveCountdown(expiresAt, uid, token) {
            clearInterval(empCountdownInterval);
            let _lastSrvPoll = 0;
            const tick = async () => {
                loadStores();
                const u = usersDb[uid];
                const linkRec = u && (u.empTempLinks || []).find(x => x.token === token);
                const remMs = expiresAt - Date.now();
                if ((linkRec && linkRec.revoked) || remMs <= 0) {
                    handleExpiredSpecialAccessToken();
                    return;
                }
                if (navigator.onLine && Date.now() - _lastSrvPoll > 25000 && window.vbkSupabaseSync && typeof window.vbkSupabaseSync.redeemSpecialAccessLink === 'function') {
                    _lastSrvPoll = Date.now();
                    const srv = await window.vbkSupabaseSync.redeemSpecialAccessLink(token);
                    if (srv && srv.valid === false && ['expired', 'revoked', 'not_found', 'owner_inactive'].includes(srv.reason)) {
                        handleExpiredSpecialAccessToken();
                        return;
                    }
                }
                const totalSec = Math.floor(remMs / 1000);
                const hh = String(Math.floor(totalSec / 3600)).padStart(2, '0');
                const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
                const ss = String(totalSec % 60).padStart(2, '0');
                const pill = document.getElementById('empTempCountdownPill');
                if (pill) pill.textContent = `⏳ ${hh}h ${mm}m ${ss}s`;
            };
            tick();
            empCountdownInterval = setInterval(tick, 1000);
        }

        function exitEmployeeTempSession() {
            clearInterval(empCountdownInterval);
            sessionStorage.removeItem(EMP_TEMP_SESSION_KEY);
            document.body.classList.remove('vbk-emp-temp-mode', 'vbk-emp-allow-stock');
            const banner = document.getElementById('empTempAccessBanner');
            if (banner) banner.classList.add('hidden');
            try {
                const cleanUrl = window.location.href.split('?')[0];
                window.history.replaceState({}, document.title, cleanUrl);
            } catch (e) { }
            logoutToAuth();
        }

        // Hook openAdvTool for 'special_access' and enhanced 'zreport'
        const _origOpenAdvToolV46 = openAdvTool;
        openAdvTool = function (tool) {
            if (tool === 'special_access') {
                activeAdvTool = 'special_access';
                const panel = document.getElementById('advToolPanel');
                const links = (currentUser.empTempLinks || []).filter(l => !l.revoked && l.expiresAt > Date.now());
                panel.classList.remove('tab-slide-in'); void panel.offsetWidth; panel.classList.add('tab-slide-in');
                panel.innerHTML = `
          <div class="flex items-center justify-between">
            <div class="font-extrabold text-purple-200 text-sm">🔗 Special Access (Employee Link)</div>
            <span class="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 text-[9.5px] font-black">No ID/Pass Needed</span>
          </div>
          <p class="text-[11px] text-slate-300 leading-relaxed">
            Temporary employee link generate pannunga — straight-aa unga shop ID-kulla pogum, live countdown timer odum. Profit, Analysis, Bank QR &amp; Secret Door locked.
          </p>

          <div class="space-y-1.5">
            <div class="text-[10px] font-black uppercase text-amber-300">Select Time Limit</div>
            <div class="grid grid-cols-3 gap-2 text-xs font-black">
              ${[1, 3, 5].map(h => `
                <button type="button" onclick="selectEmpAccessHours(${h})" class="py-2 rounded-xl border ${empSelectedHours === h ? 'bg-amber-400 text-slate-950 border-amber-300 shadow' : 'bg-white/5 text-slate-200 border-white/15'}">
                  ⏳ ${h} Hour${h > 1 ? 's' : ''}
                </button>`).join('')}
            </div>
            <div class="flex items-center gap-2 pt-1">
              <span class="text-[10px] text-slate-300 font-bold shrink-0">Custom Hours:</span>
              <input id="empCustomHoursInp" type="number" min="0.5" max="168" step="0.5" placeholder="e.g. 3" class="flex-1 px-2.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs text-white font-mono" />
            </div>
          </div>

          <label class="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/10 cursor-pointer">
            <span class="text-[11px] font-bold text-slate-200">📦 Also allow Simple → Stock Update</span>
            <input id="empAllowStockChk" type="checkbox" class="w-4 h-4 accent-emerald-400" />
          </label>

          <button type="button" onclick="generateEmployeeTempLink()" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#fbf2d0] via-[#e5be5c] to-[#34d399] text-[#06070a] font-black text-xs shadow-lg">
            🔗 Limit Access This Account (${empSelectedHours}h)
          </button>

          <div class="space-y-2 pt-2 border-t border-white/10">
            <div class="text-[10px] font-black uppercase text-emerald-300">Active Temporary Links (${links.length})</div>
            ${links.length ? links.map(l => {
                    const minsLeft = Math.max(1, Math.round((l.expiresAt - Date.now()) / 60000));
                    return `
                <div class="p-2.5 rounded-xl bg-white/[0.04] border border-purple-400/35 space-y-2">
                  <div class="flex items-center justify-between text-[11px]">
                    <span class="font-mono font-black text-amber-200">${l.token} (${l.hours}h)</span>
                    <span class="text-emerald-300 font-bold">⏳ ~${minsLeft}m left</span>
                  </div>
                  <div class="text-[10px] text-slate-400">Scope: ${l.allowStock ? 'Billing + Stock Update' : 'Billing Only'}</div>
                  <div class="grid grid-cols-4 gap-1 text-[10px] font-black">
                    <button type="button" onclick="copyEmployeeAccessLink('${l.token}')" class="py-1.5 rounded-lg bg-white/10 text-white">📋 Copy</button>
                    <button type="button" onclick="shareEmployeeAccessWhatsApp('${l.token}')" class="py-1.5 rounded-lg bg-emerald-500/25 text-emerald-200">📲 WA</button>
                    <button type="button" onclick="openEmployeeLinkDirectlyInBrowser('${l.token}')" class="py-1.5 rounded-lg bg-indigo-500/25 text-indigo-200">▶ Open</button>
                    <button type="button" onclick="revokeEmployeeAccessLink('${l.token}')" class="py-1.5 rounded-lg bg-rose-500/25 text-rose-200">✕ Revoke</button>
                  </div>
                </div>`;
                }).join('') : `<div class="text-[11px] text-slate-400 text-center py-2">No active temporary employee links.</div>`}
          </div>`;
                return;
            }
            _origOpenAdvToolV46(tool);
        };

        // Guard against employee trying to switch modes or login to other accounts while in temporary link session
        const _origSetAppModeV46 = setAppMode;
        setAppMode = function (m) {
            if (document.body.classList.contains('vbk-emp-temp-mode') && m !== 'simple') {
                alert('🔒 Temporary Employee Link: Advance Mode is locked by Owner.');
                return;
            }
            _origSetAppModeV46(m);
        };

        // Check URL query ?emp_access=... or active sessionStorage on page load
        window.addEventListener('DOMContentLoaded', () => {
            setTimeout(async () => {
                try {
                    const params = new URLSearchParams(window.location.search);
                    const rawParam = params.get('emp_access');
                    if (rawParam) {
                        const decoded = JSON.parse(atob(decodeURIComponent(rawParam)));
                        if (decoded && decoded.uid && decoded.token && decoded.exp) {
                            await activateEmployeeTempSession(decoded);
                            return;
                        }
                    }
                    const savedSessRaw = sessionStorage.getItem(EMP_TEMP_SESSION_KEY);
                    if (savedSessRaw) {
                        const savedSess = JSON.parse(savedSessRaw);
                        if (savedSess && savedSess.uid && savedSess.token && savedSess.exp) {
                            await activateEmployeeTempSession(savedSess);
                        }
                    }
                } catch (e) {
                    alert('Special access link expired');
                }
            }, 2050);
        });
    