


        /* Search ranking: name-start matches first (typing "t" -> Tea/Tomato
           before Atta/Salt). Rank 0 name startsWith, 1 a word in name
           startsWith, 2 name contains, 3 other fields (category/barcode/
           serial/brand/sku). Stable within rank. */
        window.vbkSearchRank = function (p, q) {
            q = String(q || '').trim().toLowerCase();
            if (!q || !p) return 0;
            var nm = String(p.name || '').trim().toLowerCase();
            if (nm.startsWith(q)) return 0;
            if (nm.split(/[^\p{L}\p{N}]+/u).some(function (w) { return w.startsWith(q); })) return 1;
            if (nm.includes(q)) return 2;
            var other = [p.category, p.barcode, p.serialNo, p.brand, p.itemCode, p.sku].map(function (v) { return String(v || '').toLowerCase(); }).join(' ');
            return other.includes(q) ? 3 : 4;
        };
        window.vbkRankSearchResults = function (arr, q, getP) {
            q = String(q || '').trim().toLowerCase();
            if (!q || !Array.isArray(arr) || arr.length < 2) return arr;
            return arr.map(function (x, i) { return { x: x, i: i, r: window.vbkSearchRank(getP ? getP(x) : x, q) }; })
                .sort(function (a, b) { return (a.r - b.r) || (a.i - b.i); })
                .map(function (o) { return o.x; });
        };

        /* Dupfix: deterministic product identity.
           Root cause of DB duplicates: import minted imp-<ts>-<i> every time and
           several sync layers uploaded the same name+unit under different
           client_product_ids; upsert conflict key is (user_id,client_product_id)
           so each new id became a new row. New products now get a stable id
           derived from normalized name+unit (+barcode when present, so real
           barcode variants stay separate). Existing synced products keep
           their existing id — import merge by name+unit already does that. */
        function vbkNormProdName(v){return String(v||'').trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');}
        function vbkNormProdUnit(v){var u=String(v||'').trim().toLowerCase().replace(/[^a-z]/g,'');
            if(!u||/^(pc|pcs|pac|pacs|piece|pieces|pkt|packet|packets|pack|nos|no|unit|units|ea|each)$/.test(u))return 'pcs';
            if(/^(kg|kgs|kilogram|kilograms)$/.test(u))return 'kg';
            if(/^(g|gm|gms|gram|grams)$/.test(u))return 'g';
            if(/^(l|lt|ltr|ltrs|liter|liters|litre|litres)$/.test(u))return 'l';
            if(/^(ml|millilitre|milliliter)$/.test(u))return 'ml';
            return u;}
        function vbkProdNameUnitKey(p){
            if(!p)return '';
            var nm=vbkNormProdName(p.name||p.product_name||'');
            if(!nm)return '';
            var bc=String(p.barcode||'').trim().toLowerCase().replace(/[^a-z0-9]/g,'');
            var validBc=(bc.length>=3&&!/^(y|n|yes|no|0+|na|none|null)$/.test(bc))?bc:'';
            return nm+'|'+vbkNormProdUnit(p.unit)+(validBc?'|bc:'+validBc:'');
        }
        function vbkStableProductId(p){
            var key=vbkProdNameUnitKey(p);
            if(!key)return 'nu-unknown';
            var h1=0x811c9dc5,h2=0x01000193;
            for(var i=0;i<key.length;i++){var c=key.charCodeAt(i);
                h1=Math.imul(h1^c,0x01000193)>>>0;
                h2=Math.imul(h2+c,0x85ebca6b)>>>0;h2^=h2>>>13;}
            return 'nu-'+h1.toString(36)+'-'+h2.toString(36);
        }
        /* Batch guard: same name+unit twice in one upsert batch (different
           client ids) -> keep ONE row. Prefer stable nu- id, then an
           already-synced (non imp-/item-<ts>) id, then latest updated_at. */
        function vbkDedupeInvRows(rows){
            if(!Array.isArray(rows)||rows.length<2)return rows||[];
            function idScore(id){id=String(id||'');
                if(id.indexOf('nu-')===0)return 3;
                if(/^(imp|item)-\d/.test(id))return 1;
                return 2;}
            var byKey=new Map(),out=[];
            rows.forEach(function(r){
                if(!r)return;
                var key=vbkProdNameUnitKey(r);
                if(!key){out.push(r);return;}
                var ex=byKey.get(key);
                if(!ex){byKey.set(key,r);out.push(r);return;}
                var better=false;
                var se=idScore(ex.client_product_id),sr=idScore(r.client_product_id);
                if(sr>se)better=true;
                else if(sr===se&&String(r.updated_at||'')>String(ex.updated_at||''))better=true;
                if(better){out[out.indexOf(ex)]=r;byKey.set(key,r);}
            });
            return out;
        }
        window.vbkNormProdName=vbkNormProdName;
        window.vbkNormProdUnit=vbkNormProdUnit;
        window.vbkProdNameUnitKey=vbkProdNameUnitKey;
        window.vbkStableProductId=vbkStableProductId;
        window.vbkDedupeInvRows=vbkDedupeInvRows;

        const ADMIN_SESSION_KEY = 'vbk_admin_session_v1';
        let _activeAdminSession = null;

        /* 'supabase-role-session' is NOT a credential: it only marks a role proven
           by the Supabase Auth session (fetchFreshUserProfileBySession / cloudRow role)
           when verify_admin_login did not mint a real admin RPC token. Real tokens
           come only from verify_admin_login (adminRes.session_token). */
        const ADMIN_ROLE_SESSION_TOKEN = 'supabase-role-session';
        function hasRealAdminToken(sess) {
            return Boolean(sess && sess.token && sess.token !== ADMIN_ROLE_SESSION_TOKEN);
        }
        window.hasRealAdminToken = hasRealAdminToken;

        function getActiveAdminSession() {
            if (_activeAdminSession && _activeAdminSession.token) return _activeAdminSession;
            try {
                const raw = JSON.parse(localStorage.getItem(ADMIN_SESSION_KEY) || 'null');
                if (raw && raw.adminId && raw.role) {
                    if (!raw.token) raw.token = ADMIN_ROLE_SESSION_TOKEN;
                    _activeAdminSession = raw;
                    return _activeAdminSession;
                }
            } catch (e) { }
            return null;
        }

        function setActiveAdminSession(sess) {
            if (!sess) {
                _activeAdminSession = null;
                localStorage.removeItem(ADMIN_SESSION_KEY);
                return;
            }
            let token = sess.token || '';
            if (!token || token === ADMIN_ROLE_SESSION_TOKEN) {
                /* Never let a role-only sign-in overwrite/delete a real admin token
                   already held for the same admin; never fabricate one either. */
                let prev = (_activeAdminSession && hasRealAdminToken(_activeAdminSession)) ? _activeAdminSession : null;
                if (!prev) {
                    try { prev = JSON.parse(localStorage.getItem(ADMIN_SESSION_KEY) || 'null'); } catch (e) { prev = null; }
                }
                token = (prev && hasRealAdminToken(prev)
                    && String(prev.adminId || '').toLowerCase() === String(sess.adminId || '').toLowerCase())
                    ? prev.token : ADMIN_ROLE_SESSION_TOKEN;
            }
            _activeAdminSession = Object.assign({}, sess, { token });
            localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({
                adminId: sess.adminId,
                role: sess.role,
                displayName: sess.displayName || 'VBK Admin',
                token,
                verifiedAt: Date.now()
            }));
        }

        function showAdminTokenNotice(msg) {
            try {
                let el = document.getElementById('custAdminTokenNotice');
                if (!msg) { if (el) el.remove(); return; }
                if (!el) {
                    el = document.createElement('div');
                    el.id = 'custAdminTokenNotice';
                    el.setAttribute('role', 'alert');
                    el.style.cssText = 'margin:10px 0;padding:12px 14px;border-radius:14px;background:#451a03;border:1.5px solid #f59e0b;color:#fde68a;font-size:12px;font-weight:800;line-height:1.5';
                    const list = document.getElementById('custAdminDirectoryList');
                    if (list && list.parentNode) list.parentNode.insertBefore(el, list);
                    else document.getElementById('customerAdminPortalView')?.appendChild(el);
                }
                el.textContent = msg;
            } catch (e) { }
        }
        window.showAdminTokenNotice = showAdminTokenNotice;

        function resolvePortalRole(u) {
            if (!u || typeof u !== 'object') return 'merchant';
            const rawRole = String(u.role || '').trim().toLowerCase();
            const rawUid = String(u.unique_id || u.uniqueId || u.adminId || '').trim().toLowerCase();
            if (rawRole === 'admin' || rawRole === 'support' || rawUid === 'vbk customer support 16' || rawUid === 'vbkcustomersupport16') {
                return 'admin';
            }
            if (rawRole === 'wholesale_admin' || rawRole === 'official' || rawUid === 'vbk wholesale 16' || rawUid === 'vbkwholesale16') {
                return 'wholesale_admin';
            }
            if (!rawRole || rawRole === 'customer' || rawRole === 'merchant') return 'merchant';
            return rawRole;
        }
        window.resolvePortalRole = resolvePortalRole;

        function getOfficialSellerId() {
            const sess = getActiveAdminSession();
            return (sess && (sess.role === 'official' || sess.role === 'wholesale_admin') && sess.adminId) ? sess.adminId : 'VBK wholesale 16';
        }
        // Official support/wholesale accounts, matched case-insensitively (ids are
        // stored mixed-case, e.g. 'VBK wholesale 16', but typed/queried in any case).
        function isOfficialSupportAccount(id) {
            const v = String(id || '').trim().toLowerCase().replace(/\s+/g, ' ');
            return v === 'vbk customer support 16' || v === 'vbkcustomersupport16'
                || v === 'vbk wholesale 16' || v === 'vbkwholesale16';
        }
        window.isOfficialSupportAccount = isOfficialSupportAccount;

        const KEYS = {
            usersDb: 'vbk_users_db_v9',
            activeId: 'vbk_active_id_v9',
            b2bStore: 'vbk_b2b_store_v9'
        };

        const INITIAL_B2B = {
            vbkWholesalePosts: [],
            dealerWholesalePosts: [],
            b2bOrders: [],
            chats: [],
            customTopicHeading: 'Custom Ledger & Notes',
            customLedgerEntries: []
        };

        var usersDb = {};
        var currentUser = null;
        var b2bStore = null;

        let pendingOtp = null;
        let verifiedPhone = null;
        let fpMatchedUserId = null;
        let fpOtpCode = null;

        let appMode = 'simple';
        let simpleTab = 'billing';
        let simpleStockFilter = 'all';
        let advanceTab = 'analysis';
        let stockFilter = 'all';
        let b2bSubTab = 'vbk_wholesale';
        let b2bCategoryFilter = 'All';
        let custAdminView = 'requests';
        let activeAdvTool = 'kadan';

        let activeTxProduct = null;
        let activeTxSource = 'VBK Wholesale';
        let activeTxQty = 1;
        let selectedPayMethod = 'VBK_WALLET';

        let pendingScanItems = [];
        let pendingStockHistoryImg = '';
        let pendingStockHistoryPath = '';
        let recognition = null;
        let isListening = false;
        let isSpeaking = false;
        let continuousVoiceActive = false;
        let calcExpr = '';

        function quickEnterAppDirectly() {
            /* SECURITY: hardcoded demo user / auth bypass removed. */
            return false;
        }
        function playWelcomeChime() {
            try {
                if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                const ctx = new AudioCtx();
                [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.value = freq;
                    gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.11);
                    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.11 + 0.35);
                    osc.connect(gain); gain.connect(ctx.destination);
                    osc.start(ctx.currentTime + idx * 0.11);
                    osc.stop(ctx.currentTime + idx * 0.11 + 0.36);
                });
            } catch (e) { }
        }

        const INDIA_STATES_DISTRICTS = {
            "Tamil Nadu": [
                "Ariyalur", "Chengalpattu", "Chennai", "Coimbatore", "Cuddalore", "Dharmapuri", "Dindigul", "Erode",
                "Kallakurichi", "Kancheepuram", "Kanniyakumari", "Karur", "Krishnagiri", "Madurai", "Mayiladuthurai",
                "Nagapattinam", "Namakkal", "Nilgiris", "Perambalur", "Pudukkottai", "Ramanathapuram", "Ranipet",
                "Salem", "Sivaganga", "Tenkasi", "Thanjavur", "Theni", "Thoothukudi", "Tiruchirappalli", "Tirunelveli",
                "Tirupathur", "Tiruppur", "Tiruvallur", "Tiruvannamalai", "Tiruvarur", "Vellore", "Viluppuram", "Virudhunagar"
            ],
            "Puducherry": ["Karaikal", "Mahe", "Puducherry", "Yanam"],
            "Kerala": [
                "Alappuzha", "Ernakulam", "Idukki", "Kannur", "Kasaragod", "Kollam", "Kottayam", "Kozhikode",
                "Malappuram", "Palakkad", "Pathanamthitta", "Thiruvananthapuram", "Thrissur", "Wayanad"
            ],
            "Karnataka": [
                "Bagalkot", "Ballari", "Belagavi", "Bengaluru Rural", "Bengaluru Urban", "Bidar", "Chamarajanagar",
                "Chikkaballapur", "Chikkamagaluru", "Chitradurga", "Dakshina Kannada", "Davanagere", "Dharwad",
                "Gadag", "Hassan", "Haveri", "Kalaburagi", "Kodagu", "Kolar", "Koppal", "Mandya", "Mysuru", "Raichur",
                "Ramanagara", "Shivamogga", "Tumakuru", "Udupi", "Uttara Kannada", "Vijayanagara", "Vijayapura", "Yadgir"
            ],
            "Andhra Pradesh": [
                "Alluri Sitharama Raju", "Anakapalli", "Ananthapuramu", "Annamayya", "Bapatla", "Chittoor",
                "Dr. B.R. Ambedkar Konaseema", "East Godavari", "Eluru", "Guntur", "Kakinada", "Krishna", "Kurnool",
                "Nandyal", "NTR", "Palnadu", "Parvathipuram Manyam", "Prakasam", "Sri Potti Sriramulu Nellore",
                "Sri Sathya Sai", "Srikakulam", "Tirupati", "Visakhapatnam", "Vizianagaram", "West Godavari", "YSR Kadapa"
            ],
            "Telangana": [
                "Adilabad", "Bhadradri Kothagudem", "Hanumakonda", "Hyderabad", "Jagtial", "Jangaon", "Jayashankar Bhupalpally",
                "Jogulamba Gadwal", "Kamareddy", "Karimnagar", "Khammam", "Kumuram Bheem", "Mahabubabad", "Mahabubnagar",
                "Mancherial", "Medak", "Medchal-Malkajgiri", "Mulugu", "Nagarkurnool", "Nalgonda", "Narayanpet", "Nirmal",
                "Nizamabad", "Peddapalli", "Rajanna Sircilla", "Rangareddy", "Sangareddy", "Siddipet", "Suryapet",
                "Vikarabad", "Wanaparthy", "Warangal", "Yadadri Bhuvanagiri"
            ],
            "Maharashtra": [
                "Ahilyanagar", "Akola", "Amravati", "Beed", "Bhandara", "Buldhana", "Chandrapur", "Chhatrapati Sambhajinagar",
                "Dharashiv", "Dhule", "Gadchiroli", "Gondia", "Hingoli", "Jalgaon", "Jalna", "Kolhapur", "Latur",
                "Mumbai City", "Mumbai Suburban", "Nagpur", "Nanded", "Nandurbar", "Nashik", "Palghar", "Parbhani",
                "Pune", "Raigad", "Ratnagiri", "Sangli", "Satara", "Sindhudurg", "Solapur", "Thane", "Wardha", "Washim", "Yavatmal"
            ],
            "Delhi": [
                "Central Delhi", "East Delhi", "New Delhi", "North Delhi", "North East Delhi", "North West Delhi",
                "Shahdara", "South Delhi", "South East Delhi", "South West Delhi", "West Delhi"
            ],
            "Gujarat": [
                "Ahmedabad", "Amreli", "Anand", "Aravalli", "Banaskantha", "Bharuch", "Bhavnagar", "Botad", "Chhota Udaipur",
                "Dahod", "Dang", "Devbhoomi Dwarka", "Gandhinagar", "Gir Somnath", "Jamnagar", "Junagadh", "Kheda", "Kutch",
                "Mahisagar", "Mehsana", "Morbi", "Narmada", "Navsari", "Panchmahal", "Patan", "Porbandar", "Rajkot",
                "Sabarkantha", "Surat", "Surendranagar", "Tapi", "Vadodara", "Valsad"
            ],
            "Uttar Pradesh": [
                "Agra", "Aligarh", "Ayodhya", "Azamgarh", "Bareilly", "Basti", "Bijnor", "Bulandshahr", "Deoria", "Etawah",
                "Firozabad", "Gautam Buddha Nagar", "Ghaziabad", "Gorakhpur", "Jhansi", "Kanpur Nagar", "Lucknow",
                "Mathura", "Meerut", "Mirzapur", "Moradabad", "Muzaffarnagar", "Prayagraj", "Rae Bareli", "Saharanpur", "Varanasi"
            ],
            "West Bengal": [
                "Alipurduar", "Bankura", "Birbhum", "Cooch Behar", "Dakshin Dinajpur", "Darjeeling", "Hooghly", "Howrah",
                "Jalpaiguri", "Jhargram", "Kalimpong", "Kolkata", "Malda", "Murshidabad", "Nadia", "North 24 Parganas",
                "Paschim Bardhaman", "Paschim Medinipur", "Purba Bardhaman", "Purba Medinipur", "Purulia", "South 24 Parganas", "Uttar Dinajpur"
            ],
            "Rajasthan": [
                "Ajmer", "Alwar", "Banswara", "Baran", "Barmer", "Bharatpur", "Bhilwara", "Bikaner", "Bundi", "Chittorgarh",
                "Churu", "Dausa", "Dholpur", "Dungarpur", "Hanumangarh", "Jaipur", "Jaisalmer", "Jalore", "Jhalawar",
                "Jhunjhunu", "Jodhpur", "Karauli", "Kota", "Nagaur", "Pali", "Pratapgarh", "Rajsamand", "Sawai Madhopur",
                "Sikar", "Sirohi", "Sri Ganganagar", "Tonk", "Udaipur"
            ],
            "Madhya Pradesh": [
                "Bhopal", "Chhindwara", "Dewas", "Dhar", "Gwalior", "Indore", "Jabalpur", "Katni", "Khandwa", "Mandsaur",
                "Morena", "Narmadapuram", "Neemuch", "Ratlam", "Rewa", "Sagar", "Satna", "Sehore", "Shivpuri", "Ujjain", "Vidisha"
            ],
            "Punjab": [
                "Amritsar", "Barnala", "Bathinda", "Faridkot", "Fatehgarh Sahib", "Fazilka", "Ferozepur", "Gurdaspur",
                "Hoshiarpur", "Jalandhar", "Kapurthala", "Ludhiana", "Malerkotla", "Mansa", "Moga", "Pathankot",
                "Patiala", "Rupnagar", "SAS Nagar (Mohali)", "Sangrur", "Shaheed Bhagat Singh Nagar", "Sri Muktsar Sahib", "Tarn Taran"
            ],
            "Haryana": [
                "Ambala", "Bhiwani", "Charkhi Dadri", "Faridabad", "Fatehabad", "Gurugram", "Hisar", "Jhajjar", "Jind",
                "Kaithal", "Karnal", "Kurukshetra", "Mahendragarh", "Nuh", "Palwal", "Panchkula", "Panipat", "Rewari",
                "Rohtak", "Sirsa", "Sonipat", "Yamunanagar"
            ],
            "Bihar": [
                "Araria", "Aurangabad", "Begusarai", "Bhagalpur", "Bhojpur", "Darbhanga", "East Champaran", "Gaya",
                "Gopalganj", "Katihar", "Madhubani", "Munger", "Muzaffarpur", "Nalanda", "Nawada", "Patna", "Purnia",
                "Rohtas", "Saharsa", "Samastipur", "Saran", "Sitamarhi", "Siwan", "Vaishali", "West Champaran"
            ],
            "Odisha": [
                "Angul", "Balangir", "Balasore", "Bargarh", "Bhadrak", "Cuttack", "Dhenkanal", "Ganjam", "Jajpur",
                "Jharsuguda", "Kalahandi", "Kendrapara", "Keonjhar", "Khordha (Bhubaneswar)", "Koraput", "Mayurbhanj",
                "Puri", "Rayagada", "Sambalpur", "Sundargarh"
            ],
            "Assam": [
                "Barpeta", "Bongaigaon", "Cachar", "Darrang", "Dhemaji", "Dhubri", "Dibrugarh", "Goalpara", "Golaghat",
                "Jorhat", "Kamrup", "Kamrup Metropolitan (Guwahati)", "Karimganj", "Lakhimpur", "Nagaon", "Sivasagar", "Sonitpur", "Tinsukia"
            ],
            "Jharkhand": ["Bokaro", "Deoghar", "Dhanbad", "Dumka", "East Singhbhum (Jamshedpur)", "Giridih", "Hazaribagh", "Palamu", "Ranchi"],
            "Chhattisgarh": ["Bastar", "Bilaspur", "Dhamtari", "Durg", "Janjgir-Champa", "Korba", "Raigarh", "Raipur", "Rajnandgaon", "Surguja"],
            "Goa": ["North Goa", "South Goa"],
            "Himachal Pradesh": ["Bilaspur", "Chamba", "Hamirpur", "Kangra", "Kullu", "Mandi", "Shimla", "Sirmaur", "Solan", "Una"],
            "Uttarakhand": ["Almora", "Chamoli", "Dehradun", "Haridwar", "Nainital", "Pauri Garhwal", "Pithoragarh", "Tehri Garhwal", "Udham Singh Nagar"],
            "Jammu and Kashmir": ["Anantnag", "Baramulla", "Budgam", "Jammu", "Kathua", "Pulwama", "Rajouri", "Srinagar", "Udhampur"],
            "Chandigarh": ["Chandigarh"],
            "Andaman and Nicobar Islands": ["Nicobar", "North and Middle Andaman", "South Andaman"],
            "Arunachal Pradesh": ["Changlang", "East Siang", "Itanagar (Papum Pare)", "Lohit", "Tawang", "West Kameng"],
            "Manipur": ["Bishnupur", "Churachandpur", "Imphal East", "Imphal West", "Thoubal"],
            "Meghalaya": ["East Garo Hills", "East Khasi Hills (Shillong)", "West Garo Hills", "West Jaintia Hills"],
            "Mizoram": ["Aizawl", "Champhai", "Kolasib", "Lunglei"],
            "Nagaland": ["Dimapur", "Kohima", "Mokokchung", "Mon", "Tuensang"],
            "Sikkim": ["Gangtok", "Gyalshing", "Mangan", "Namchi"],
            "Tripura": ["Dhalai", "Gomati", "North Tripura", "South Tripura", "West Tripura (Agartala)"],
            "Dadra and Nagar Haveli and Daman and Diu": ["Dadra and Nagar Haveli", "Daman", "Diu"],
            "Ladakh": ["Kargil", "Leh"],
            "Lakshadweep": ["Lakshadweep"]
        };

        function populateStateDropdown(stateSelId, distSelId, preState = 'Tamil Nadu', preDist = '') {
            const sEl = document.getElementById(stateSelId);
            if (!sEl) return;
            const states = Object.keys(INDIA_STATES_DISTRICTS);
            sEl.innerHTML = states.map(st => `<option value="${st}">${st}</option>`).join('');
            sEl.value = INDIA_STATES_DISTRICTS[preState] ? preState : 'Tamil Nadu';
            populateDistrictDropdown(stateSelId, distSelId, preDist);
        }

        function populateDistrictDropdown(stateSelId, distSelId, preDist = '') {
            const sEl = document.getElementById(stateSelId);
            const dEl = document.getElementById(distSelId);
            if (!sEl || !dEl) return;
            const dists = INDIA_STATES_DISTRICTS[sEl.value] || ['Other'];
            dEl.innerHTML = dists.map(d => `<option value="${d}">${d}</option>`).join('');
            if (preDist && dists.includes(preDist)) {
                dEl.value = preDist;
            } else if (sEl.value === 'Tamil Nadu' && dists.includes('Coimbatore') && !preDist) {
                dEl.value = 'Coimbatore';
            }
        }

        window.addEventListener('DOMContentLoaded', () => {
            populateStateDropdown('suState', 'suDistrict', 'Tamil Nadu', 'Coimbatore');
            populateStateDropdown('editProfState', 'editProfDistrict', 'Tamil Nadu', 'Coimbatore');
            initSpeechRecognition();
            loadStores();
            bindCrossTabSync();
            updateNetworkIndicator();

            window.addEventListener('online', () => {
                updateNetworkIndicator();
                if (typeof refreshOfflineSyncBanner === 'function') refreshOfflineSyncBanner();
                setTimeout(() => {
                    if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.flushPendingOfflineData === 'function') {
                        window.vbkSupabaseSync.flushPendingOfflineData(false).catch(() => { });
                    }
                }, 700);
            });
            window.addEventListener('offline', () => {
                updateNetworkIndicator();
                if (typeof refreshOfflineSyncBanner === 'function') refreshOfflineSyncBanner();
            });
            document.getElementById('splashScreen')?.addEventListener('click', playWelcomeChime, { once: true });
            if (navigator.userActivation && navigator.userActivation.hasBeenActive) playWelcomeChime();

            setTimeout(async () => {
                const sp = document.getElementById('splashScreen');
                if(sp)sp.classList.add('splash-exit', 'pointer-events-none');
                setTimeout(() => sp?.classList.add('hidden'), 180);

                const activeId = localStorage.getItem(KEYS.activeId);
                const adminSess = getActiveAdminSession();

                // 1) Server-verified Admin Accounts session token (if active)
                if (adminSess && adminSess.token && adminSess.token !== 'supabase-role-session' && window.vbkSupabaseSync) {
                    const verified = await window.vbkSupabaseSync.verifyAdminSession(adminSess.token);
                    if (verified && verified.valid) {
                        const mappedRole = resolvePortalRole({ role: verified.role, unique_id: verified.admin_id });
                        setActiveAdminSession({
                            adminId: verified.admin_id,
                            role: mappedRole === 'wholesale_admin' ? 'official' : mappedRole,
                            displayName: verified.display_name,
                            token: adminSess.token
                        });
                        if (mappedRole === 'wholesale_admin' || verified.role === 'official') {
                            openOfficialPortal();
                        } else if (mappedRole === 'admin' || verified.role === 'admin') {
                            openCustomerAdminPortal();
                        }
                        return;
                    }
                    setActiveAdminSession(null);
                    localStorage.removeItem(KEYS.activeId);
                }

                // 2) Always fetch fresh role & profile from Supabase vbk_users when Supabase session is active (never trust stale localStorage role)
                if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.fetchFreshUserProfileBySession === 'function') {
                    const fresh = await window.vbkSupabaseSync.fetchFreshUserProfileBySession();
                    if (fresh && fresh.row) {
                        const rowStatus = String(fresh.row.status || 'pending').toLowerCase(); /* v164: status illana active-nu edukka kudathu */
                        const bootRole = resolvePortalRole(fresh.row);
                        const bootIsAdmin = bootRole === 'admin' || bootRole === 'wholesale_admin';
                        if (fresh.row.disabled || fresh.row.deactivated || rowStatus === 'disabled' || rowStatus === 'deactivated') {
                            if (typeof forceReverifyLogout === 'function') {
                                await forceReverifyLogout('Your account has been disabled by Admin. Please contact VBK Customer Support.', 'disabled', fresh.row.unique_id || activeId || '');
                            }
                            return;
                        }
                        if (rowStatus !== 'active' && !bootIsAdmin) {
                            /* v166: reserved Admin ID-ku approval/reverification banner varakudathu; disabled mattum block */
                            if (typeof forceReverifyLogout === 'function') {
                                await forceReverifyLogout(
                                    rowStatus === 'pending'
                                        ? 'Your account is awaiting Admin Approval. You can sign in once approved.'
                                        : 'Re-verification Needed — Your session was ended or trial expired. Please contact Admin for approval.',
                                    rowStatus,
                                    fresh.row.unique_id || activeId || ''
                                );
                            }
                            return;
                        }
                        const localTok = window.vbkSupabaseSync.getLocalDeviceToken ? window.vbkSupabaseSync.getLocalDeviceToken() : '';
                        const remoteTok = fresh.row.active_session_token || '';
                        /* V143: vera device login pannaalum indha device session continue aagum; token mismatch logout illa. */
                        if (!localTok && typeof window.vbkSupabaseSync.claimDeviceSession === 'function') {
                            await window.vbkSupabaseSync.claimDeviceSession();
                        }

                        const freshRole = resolvePortalRole(fresh.row);
                        if (freshRole === 'admin') {
                            currentUser = null;
                            localStorage.removeItem(KEYS.activeId);
                            setActiveAdminSession({
                                adminId: fresh.row.unique_id || 'VBK customer support 16',
                                role: 'admin',
                                displayName: fresh.row.name || 'VBK Customer Support',
                                token: 'supabase-role-session'
                            });
                            openCustomerAdminPortal();
                            await window.vbkSupabaseSync.startB2BRealtime(fresh.authUser.id);
                            return;
                        }
                        if (freshRole === 'wholesale_admin') {
                            currentUser = null;
                            localStorage.removeItem(KEYS.activeId);
                            setActiveAdminSession({
                                adminId: fresh.row.unique_id || 'VBK wholesale 16',
                                role: 'wholesale_admin',
                                displayName: fresh.row.name || 'VBK Wholesale Admin',
                                token: 'supabase-role-session'
                            });
                            openOfficialPortal();
                            await window.vbkSupabaseSync.startB2BRealtime(fresh.authUser.id);
                            return;
                        }
                        const uid = fresh.row.unique_id || activeId || '';
                        const cachedLocal = usersDb[uid] || null;
                        const freshRowStatus = String(fresh.row.status || 'pending').toLowerCase();
                        const rowType = String(fresh.row.access_type || 'trial').toLowerCase();
                        const expMs = fresh.row.trial_expires_at ? Date.parse(fresh.row.trial_expires_at) : NaN;
                        if (freshRowStatus !== 'active' || (rowType === 'trial' && Number.isFinite(expMs) && expMs <= Date.now())) {
                            if (freshRowStatus === 'active' && rowType === 'trial' && window.vbkSupabaseSync.expireMyTrial) {
                                try { await window.vbkSupabaseSync.expireMyTrial(); } catch (_) { }
                            }
                            if (typeof forceReverifyLogout === 'function') {
                                await forceReverifyLogout(
                                    freshRowStatus === 'pending'
                                        ? 'Your account is awaiting Admin Approval.'
                                        : 'Re-verification Needed — Your session was ended or trial expired. Please contact Admin for approval.',
                                    rowType === 'trial' && freshRowStatus === 'active' ? 'expired' : freshRowStatus,
                                    uid
                                );
                            }
                            return;
                        }
                        if (window.__vbkBgLoginHydrationPromise || window.__v178BulkBusy || (window.__v177ClaimedAt && currentUser && currentUser.uniqueId === uid)) {
                            return;
                        }
                        if (cachedLocal) {
                            currentUser = Object.assign({}, cachedLocal, {
                                uniqueId: uid,
                                role: freshRole,
                                status: freshRowStatus,
                                accessType: rowType,
                                trialExpiresAt: fresh.row.trial_expires_at || null,
                                sessionVersion: Number(fresh.row.session_version || 1),
                                activeSessionToken: fresh.row.active_session_token || '',
                                disabled: Boolean(fresh.row.disabled),
                                deactivated: Boolean(fresh.row.deactivated)
                            });
                            localStorage.setItem(KEYS.activeId, currentUser.uniqueId);
                            openMainApp();
                            window.vbkSupabaseSync.hydrateFromSupabase(fresh.authUser.id, uid, undefined, { enforceActive: true })
                                .then(() => window.vbkSupabaseSync.startRealtime(fresh.authUser.id, uid))
                                .catch(() => { });
                            return;
                        }
                        const hyd = await window.vbkSupabaseSync.hydrateFromSupabase(fresh.authUser.id, uid, undefined, { enforceActive: true });
                        if (hyd && (hyd.deletedOrMissing || hyd.accessBlocked)) return;
                        if (hyd && hyd.user) {
                            currentUser = hyd.user;
                            localStorage.setItem(KEYS.activeId, currentUser.uniqueId);
                            openMainApp();
                            window.vbkSupabaseSync.startRealtime(fresh.authUser.id, currentUser.uniqueId);
                            return;
                        }
                    } else if (fresh && fresh.hasAuthSession && !fresh.error && !fresh.row) {
                        // Row missing/deleted in Supabase -> force re-verify login
                        if (typeof forceReverifyLogout === 'function') {
                            await forceReverifyLogout('Re-verification Needed — Your session was ended or trial expired. Please contact Admin for approval.', 'revoked', activeId || '');
                            return;
                        }
                    }
                }

                // 3) v173 SECURITY: Strict Supabase-only authentication (no offline localStorage login bypass!)
                if (false && !navigator.onLine && activeId && usersDb[activeId]) {
                    const candidate = usersDb[activeId];
                    const offlineRole = resolvePortalRole(candidate);
                    if (offlineRole === 'admin' || offlineRole === 'wholesale_admin') {
                        setActiveAdminSession(null);
                        localStorage.removeItem(KEYS.activeId);
                        document.getElementById('vbkWebsiteShell')?.classList.add('hidden');
                        document.getElementById('authScreen')?.classList.remove('hidden');
                        return;
                    }
                    const localGate = (typeof evaluateUserAccessState === 'function')
                        ? evaluateUserAccessState(candidate)
                        : { allowed: !candidate.deactivated, state: candidate.deactivated ? 'revoked' : 'active' };
                    if (!localGate.allowed) {
                        if (typeof forceReverifyLogout === 'function') {
                            const msg = localGate.state === 'pending'
                                ? 'Your account is awaiting Admin Approval.'
                                : 'Re-verification Needed — Your session was ended or trial expired. Please contact Admin for approval.';
                            await forceReverifyLogout(msg, localGate.state, activeId);
                        } else {
                            localStorage.removeItem(KEYS.activeId);
                            document.getElementById('vbkWebsiteShell')?.classList.add('hidden');
                            document.getElementById('authScreen')?.classList.remove('hidden');
                        }
                        return;
                    }
                    currentUser = candidate;
                    openMainApp();
                } else {
                    const hasEmpLinkParam = (() => {
                        try {
                            return Boolean(sessionStorage.getItem('vbk_emp_temp_session_v46') || sessionStorage.getItem('vbk_emp_temp_session_v1'));
                        } catch (_) { return false; }
                    })();
                    if (!hasEmpLinkParam) {
                        setActiveAdminSession(null);
                        localStorage.removeItem(KEYS.activeId);
                        localStorage.removeItem('vbk_logged_in_user');
                        document.getElementById('vbkWebsiteShell')?.classList.add('hidden');
                        document.getElementById('authScreen')?.classList.remove('hidden');
                    }
                }
            }, 1900);
        });

        // =========================================================================
        // VBK WEBSITE LANDING CONTROLLER (VIRTUAL VIDEO DEMOS + 42 VERIFIED REVIEWS)
        // =========================================================================
        (function () {
            const VBK_WEB_SLIDES = [
                {
                    badge: 'VOICE BILLING AI · 3 PLATFORMS',
                    caption: 'Virtual Demo 01: Continuous Voice Parsing & Tanglish Auto-Cart',
                    title: 'Continuous Multilingual Tamil, Tanglish & English Billing',
                    desc: 'Speak naturally on Android, iPhone, or Windows. Captures continuous rapid speech, converts Tamil numerals and fractions accurately, and updates Cart C1/C2/C3 with GST receipts in under 0.5 seconds.',
                    bullets: ['✓ Instant VAD Voice Capture (iPhone & Desktop)', '✓ Tamil, Tanglish, English & Hindi Numerals', '✓ Custom Price Overrides & Weight Math', '✓ Stock Update & Loose Items Mic Included'],
                    visualHtml: `
                        <div class="space-y-3 vbk-web-slide-anim">
                            <div class="flex items-center justify-between text-[11px] font-extrabold text-emerald-300">
                                <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-rose-400 animate-ping"></span>MIC STREAM ACTIVE · TA / EN / TANGLISH</span>
                                <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40">0.4s Match</span>
                            </div>
                            <div class="p-3.5 rounded-2xl bg-[#091122] border border-emerald-400/25 flex items-center justify-between gap-3">
                                <div>
                                    <div class="text-[9.5px] text-slate-400 uppercase font-bold">Live Speech Stream</div>
                                    <div class="text-xs sm:text-sm font-black text-[#fff4cc]">&quot;10 Mutta, Garlic Masala 500g, Sakthi 250g ₹250&quot;</div>
                                </div>
                                <div class="flex items-end gap-1 h-7 shrink-0">
                                    <span class="vbk-wave-bar h-3" style="animation-delay:0ms"></span>
                                    <span class="vbk-wave-bar h-7" style="animation-delay:90ms"></span>
                                    <span class="vbk-wave-bar h-4" style="animation-delay:180ms"></span>
                                    <span class="vbk-wave-bar h-6" style="animation-delay:270ms"></span>
                                    <span class="vbk-wave-bar h-5" style="animation-delay:360ms"></span>
                                    <span class="vbk-wave-bar h-7" style="animation-delay:450ms"></span>
                                    <span class="vbk-wave-bar h-3" style="animation-delay:540ms"></span>
                                </div>
                            </div>
                            <div class="space-y-1.5 text-xs">
                                <div class="vbk-web-pop-item p-2.5 rounded-xl bg-emerald-500/12 border border-emerald-400/35 flex justify-between" style="animation-delay:120ms"><span>🥚 Egg × 10 pcs</span><b class="text-emerald-300">₹70.00</b></div>
                                <div class="vbk-web-pop-item p-2.5 rounded-xl bg-amber-400/12 border border-amber-300/35 flex justify-between" style="animation-delay:260ms"><span>🌶️ Garlic Masala (500g @ ₹250/kg)</span><b class="text-amber-300">₹125.00</b></div>
                                <div class="vbk-web-pop-item p-2.5 rounded-xl bg-cyan-400/12 border border-cyan-300/35 flex justify-between" style="animation-delay:400ms"><span>📦 Sakthi Masala (250g · Price Override)</span><b class="text-cyan-300">₹250.00</b></div>
                            </div>
                            <div class="pt-2 border-t border-white/10 flex justify-between items-center text-xs"><span class="text-slate-400 font-bold">Auto-Computed Live Cart</span><span class="text-xl font-black text-[#fff4cc]">₹445.00</span></div>
                        </div>`
                },
                {
                    badge: 'AI PHOTO VISION · 1–100 PRODUCTS',
                    caption: 'Virtual Demo 02: Multi-Object Retail Counter Bounding Detection',
                    title: 'Snap Multiple Products Together & Bill in One Tap',
                    desc: 'Hold your camera over a full shopping basket. Gemini Vision AI + local Hybrid Visual & Barcode matching isolate 1–100 real retail packages while filtering out hands, mats, tables, and shadows.',
                    bullets: ['✓ Bounding Boxes & Stacked Editable Cards', '✓ Works Online via Edge & BYOK Gemini Key', '✓ Offline Local Visual + Barcode Fallback', '✓ Zero Duplicates with Confirm Guard'],
                    visualHtml: `
                        <div class="space-y-3 vbk-web-slide-anim">
                            <div class="flex items-center justify-between text-[11px] font-extrabold text-teal-300">
                                <span>📸 Countertop Vision Frame</span>
                                <span class="px-2 py-0.5 rounded-full bg-teal-500/20 border border-teal-400/40">4 Products Locked · Background Ignored</span>
                            </div>
                            <div class="relative h-40 rounded-2xl bg-[#07131c] border border-teal-400/40 overflow-hidden p-3 grid grid-cols-2 sm:grid-cols-4 gap-2 items-center">
                                <div class="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-teal-400 to-transparent z-10" style="animation: vbkWebLaserScan 2s ease-in-out infinite;"></div>
                                <div class="vbk-web-detect-pulse p-2.5 rounded-xl border border-emerald-400 bg-emerald-500/15 text-[10.5px] font-black text-emerald-200 text-center" style="animation-delay:0ms"><div>#1 Masala Pack</div><div class="text-[9px] text-emerald-300/80 mt-0.5">98% · ₹65</div></div>
                                <div class="vbk-web-detect-pulse p-2.5 rounded-xl border border-amber-300 bg-amber-400/15 text-[10.5px] font-black text-amber-200 text-center" style="animation-delay:350ms"><div>#2 Cooking Oil</div><div class="text-[9px] text-amber-200/80 mt-0.5">96% · ₹175</div></div>
                                <div class="vbk-web-detect-pulse p-2.5 rounded-xl border border-cyan-300 bg-cyan-400/15 text-[10.5px] font-black text-cyan-200 text-center" style="animation-delay:700ms"><div>#3 Milk Biscuits</div><div class="text-[9px] text-cyan-200/80 mt-0.5">95% · ₹40</div></div>
                                <div class="p-2.5 rounded-xl border border-dashed border-slate-600 bg-slate-900/40 text-[10px] font-bold text-slate-400 text-center"><div>Table Surface</div><div class="text-[9px] text-rose-300 mt-0.5">Ignored ✓</div></div>
                            </div>
                            <div class="flex justify-between items-center text-[11px] font-bold text-slate-300"><span>Stacked Editable Match Cards Ready</span><b class="text-emerald-300">Cart +3 Items → ₹280.00</b></div>
                        </div>`
                },
                {
                    badge: 'MULTI-ENGINE BARCODE & MACHINE BRIDGE',
                    caption: 'Virtual Demo 03: Webcam Laser + USB/BT Gun + Serial COM Bridge',
                    title: 'Live Camera + USB/Bluetooth Gun + Serial COM Scanner',
                    desc: 'Decodes EAN-13, UPC-A, Code-128 & QR labels reliably across iPhone, Android, and Windows laptops—plus plug in USB HID guns or RS-232 COM scanners in one click.',
                    bullets: ['✓ ZBar WASM + ZXing + Quagga2 + Native Detector', '✓ Dedicated 🔫 USB / BT Gun Capture Mode', '✓ Windows Chrome/Edge USB Serial (COM)', '✓ Mirror Fix & Multi-Webcam Selector'],
                    visualHtml: `
                        <div class="space-y-3 vbk-web-slide-anim">
                            <div class="flex items-center justify-between text-[11px] font-extrabold text-amber-200">
                                <span>🔫 Hybrid Barcode Scanner Console</span>
                                <span class="px-2 py-0.5 rounded-full bg-indigo-500/25 border border-indigo-400/50">Machine Active</span>
                            </div>
                            <div class="p-5 rounded-2xl bg-[#090d19] border border-amber-300/35 relative overflow-hidden flex flex-col items-center justify-center gap-2.5">
                                <div class="absolute inset-x-4 h-0.5 bg-emerald-400 shadow-[0_0_14px_#34d399]" style="animation: vbkWebLaserScan 1.45s ease-in-out infinite;"></div>
                                <div class="flex items-center gap-1 h-14">
                                    <span class="w-1 h-full bg-white"></span><span class="w-2 h-full bg-white"></span><span class="w-0.5 h-full bg-white"></span>
                                    <span class="w-1.5 h-full bg-white"></span><span class="w-2.5 h-full bg-white"></span><span class="w-1 h-full bg-white"></span>
                                    <span class="w-1.5 h-full bg-white"></span><span class="w-0.5 h-full bg-white"></span><span class="w-2 h-full bg-white"></span>
                                    <span class="w-1 h-full bg-white"></span><span class="w-1.5 h-full bg-white"></span>
                                </div>
                                <div class="font-mono text-xs sm:text-sm tracking-[0.26em] text-emerald-300 font-black">8901058851234 · LOCKED</div>
                            </div>
                            <div class="grid grid-cols-3 gap-2 text-center text-[10.5px] font-black">
                                <div class="py-2 rounded-xl bg-white/10 text-emerald-200">📷 Webcam AI</div>
                                <div class="py-2 rounded-xl bg-indigo-500/25 text-indigo-200">🔫 HID Gun Ready</div>
                                <div class="py-2 rounded-xl bg-cyan-500/20 text-cyan-200">🔌 Serial COM</div>
                            </div>
                        </div>`
                },
                {
                    badge: 'LOOSE ITEMS · WEIGHING SCALE SYNC',
                    caption: 'Virtual Demo 04: Digital Scale Live Feed & 1 Kg Rate Auto-Math',
                    title: '1 Kg Base Rate Engine + Live Digital Scale Connection',
                    desc: 'Built for groceries, spice shops, and produce stalls. Speak fractions like "Arai Kilo" or connect a Web Bluetooth / USB Serial digital weighing machine for automatic gram-to-rupee billing.',
                    bullets: ['✓ 1 Kg Rate Auto-Lookup from Stock', '✓ Tamil Fraction Parsing ("Arai Kilo", "Kaal")', '✓ Live Web Bluetooth & Serial Scale Sync', '✓ Category-Filtered Manual Picker (Default OFF)'],
                    visualHtml: `
                        <div class="space-y-3 vbk-web-slide-anim">
                            <div class="flex items-center justify-between text-[11px] font-extrabold text-cyan-300">
                                <span>⚖️ Weighing Machine Live Stream</span>
                                <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40">🟢 USB / BT Connected</span>
                            </div>
                            <div class="p-5 rounded-2xl bg-[#07111c] border border-cyan-400/35 grid grid-cols-2 gap-4 items-center">
                                <div>
                                    <div class="text-[10px] text-slate-400 uppercase font-bold">Live Scale Readout</div>
                                    <div class="text-2xl sm:text-3xl font-black font-mono text-white">0.500 kg</div>
                                    <div class="text-[11px] text-amber-200 font-bold mt-1">Garlic Masala @ ₹250/kg</div>
                                </div>
                                <div class="text-right">
                                    <div class="text-[10px] text-slate-400 uppercase font-bold">Computed Total</div>
                                    <div class="text-3xl sm:text-4xl font-black text-emerald-300">₹125</div>
                                    <div class="text-[10px] text-cyan-300 font-bold mt-1">Override Ready</div>
                                </div>
                            </div>
                            <div class="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-slate-200 font-bold flex justify-between">
                                <span>Spoken / Scale Input: &quot;500 Grams&quot;</span>
                                <span class="text-emerald-300">Auto-Added to Cart ✓</span>
                            </div>
                        </div>`
                },
                {
                    badge: 'VOICE STOCK UPDATE & PHOTO VAULT',
                    caption: 'Virtual Demo 05: Voice-to-Stock Entry & Persistent Offline Photo Vault',
                    title: 'Speak New Products into Stock + Permanent Barcode & Photo Vault',
                    desc: 'Add inventory effortlessly by voice ("Garlic Masala 1 kg ₹250 stock 40"), permanently save barcodes across logouts in Supabase, and auto-index shrunk product thumbnails for offline visual billing.',
                    bullets: ['✓ Voice Stock Add + Optional Photo Prompt', '✓ Barcodes Stored Permanently per Row', '✓ Offline Hybrid Photo Store Synced', '✓ Low-Stock Threshold B2B Alerting'],
                    visualHtml: `
                        <div class="space-y-3 vbk-web-slide-anim">
                            <div class="flex items-center justify-between text-[11px] font-extrabold text-emerald-300">
                                <span>📦 Stock Inventory Manager</span>
                                <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40">Voice Added ✓</span>
                            </div>
                            <div class="space-y-2 text-xs">
                                <div class="p-3 rounded-xl bg-[#07111c] border border-emerald-400/30 flex items-center justify-between">
                                    <div><div class="font-black text-white">🌶️ Garlic Masala (1 kg Rate)</div><div class="text-[10px] text-slate-400 font-mono">BARCODE: 8901425008112 · Photo Indexed ✓</div></div>
                                    <div class="text-right"><b class="text-[#f5d076]">₹250/kg</b><div class="text-[10px] text-emerald-300">Stock: 42</div></div>
                                </div>
                                <div class="p-3 rounded-xl bg-[#07111c] border border-amber-400/30 flex items-center justify-between">
                                    <div><div class="font-black text-white">🍪 Butter Cookies Pack</div><div class="text-[10px] text-rose-300 font-bold">Low Stock (3 Left) → Restock in B2B!</div></div>
                                    <div class="text-right"><b class="text-white">₹35</b><div class="text-[10px] text-amber-300">1-Tap Order</div></div>
                                </div>
                            </div>
                            <div class="text-[11px] text-slate-300 font-bold flex justify-between"><span>Supabase + Local JSON Backup Sync</span><b class="text-[#f5d076]">0 Duplicates</b></div>
                        </div>`
                },
                {
                    badge: 'B2B WHOLESALE HUB & CLOUD ADMIN',
                    caption: 'Virtual Demo 06: Live B2B Orders, Admin Trial Scheduler & Sync',
                    title: 'Wholesale Marketplace, Trial Control & Real-Time Sync',
                    desc: 'Run B2B wholesale order boards, approve customer accounts with an interactive Trial Date-Time scheduler, enforce single-device sessions, and export clean JSON backups anytime.',
                    bullets: ['✓ Dedicated Wholesale & Support Admin Portals', '✓ Low-Stock B2B Market Restock Alerts', '✓ Single-Device Session Lock Protection', '✓ Instant Local JSON Export & Restore'],
                    visualHtml: `
                        <div class="space-y-3 vbk-web-slide-anim">
                            <div class="flex items-center justify-between text-[11px] font-extrabold text-[#f5d076]">
                                <span>🏭 VBK Multi-Portal Cloud Topology</span>
                                <span class="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40">Supabase RLS</span>
                            </div>
                            <div class="grid grid-cols-2 gap-2.5 text-xs">
                                <div class="p-3.5 rounded-2xl bg-white/[0.05] border border-emerald-400/25"><div class="font-black text-emerald-300">🛒 Store POS</div><div class="text-[10.5px] text-slate-300 mt-1">C1/C2/C3 carts + Credit + JSON Backup</div></div>
                                <div class="p-3.5 rounded-2xl bg-white/[0.05] border border-amber-300/25"><div class="font-black text-amber-300">🚚 Wholesale 16</div><div class="text-[10.5px] text-slate-300 mt-1">MOQ deals &amp; live delivery tracking</div></div>
                                <div class="p-3.5 rounded-2xl bg-white/[0.05] border border-cyan-400/25"><div class="font-black text-cyan-300">🛡️ Support Admin</div><div class="text-[10.5px] text-slate-300 mt-1">Date-time trial picker &amp; force logout</div></div>
                                <div class="p-3.5 rounded-2xl bg-white/[0.05] border border-pink-400/25"><div class="font-black text-pink-300">🔗 Employee Links</div><div class="text-[10.5px] text-slate-300 mt-1">Timed direct-access shift tokens</div></div>
                            </div>
                            <div class="relative h-2 rounded-full bg-white/10 overflow-hidden"><div class="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-emerald-400 to-transparent" style="animation: vbkWebPacketFlow 2s linear infinite;"></div></div>
                        </div>`
                }
            ];

            const VBK_WEB_REVIEWS = [
                { store: 'Sri Murugan Supermart', city: 'Madurai, TN', tag: 'Voice AI', rating: 5, text: 'Tamil Voice Billing and Loose Kg math cut our evening counter rush in half. New staff learned it on day one.' },
                { store: 'Lakshmi Provision & Traders', city: 'Coimbatore, TN', tag: 'Barcode & Gun', rating: 5, text: 'Plugged in our USB barcode gun on Windows Chrome and every single item scanned instantaneously without driver headaches.' },
                { store: 'Anbu Departmental Store', city: 'Chennai, TN', tag: 'Photo AI', rating: 5, text: 'Photo AI picks up 8 to 12 packaged snacks in one snap and skips the table surface cleanly. Huge time saver!' },
                { store: 'Kaveri Spice & Grain Mart', city: 'Salem, TN', tag: 'Loose Scale', rating: 5, text: '1 kg base price + digital weighing scale connection removed manual calculator mistakes on loose masalas and dals.' },
                { store: 'Vetri Velan Wholesale Depot', city: 'Erode, TN', tag: 'B2B & Admin', rating: 5, text: 'Low-stock alerts highlight items right inside VBK Wholesale so we restock before shelves ever go empty.' },
                { store: 'Saraswathi Medicals & General', city: 'Trichy, TN', tag: 'Photo AI', rating: 5, text: 'Parallel carts C1, C2, and C3 let us hold a prescription customer while billing quick walk-ins seamlessly.' },
                { store: 'Annai Grocery & Vegetables', city: 'Tirunelveli, TN', tag: 'Voice AI', rating: 5, text: 'Works smoothly even on my iPhone Safari! Speaking "Arai kilo thakkali, 10 mutta" adds everything in seconds.' },
                { store: 'Balaji Super Bazaar', city: 'Vellore, TN', tag: 'Barcode & Gun', rating: 5, text: 'Multi-engine camera barcode reader reads faded biscuit packets that older scanner apps completely missed.' },
                { store: 'Meenakshi Fancy & Stationery', city: 'Thanjavur, TN', tag: 'B2B & Admin', rating: 4, text: 'Single-device login lock plus timed Employee access links gave us full peace of mind across shift staff.' },
                { store: 'Green Valley Mini Mart', city: 'Hosur, TN', tag: 'Voice AI', rating: 5, text: 'Pure Tamil mode and Tanglish speech both work without changing settings back and forth. Really well built.' },
                { store: 'Sakthi Departmental Store', city: 'Karur, TN', tag: 'Photo AI', rating: 5, text: 'Offline Photo Store fallback keeps billing running cleanly even when shop Wi-Fi drops in the afternoon.' },
                { store: 'Arunachalam Traders', city: 'Tiruvannamalai, TN', tag: 'Loose Scale', rating: 5, text: 'Direct price override for custom pack requests ("Sakthi Masala 250g 250") is super practical at the counter.' },
                { store: 'Nandhini Agro & Grains', city: 'Dindigul, TN', tag: 'Loose Scale', rating: 5, text: 'Serial weighing machine reading syncs straight into Loose Items tab. Zero typing errors.' },
                { store: 'Raja Provision Center', city: 'Nagercoil, TN', tag: 'Voice AI', rating: 5, text: 'JSON Backup export & restore let us back up 900+ products locally in one click with zero duplicates.' },
                { store: 'Karpagam Home Needs', city: 'Kanchipuram, TN', tag: 'Barcode & Gun', rating: 5, text: 'Switching between laptop webcam and USB gun is effortless. Best lightweight POS we have tried.' },
                { store: 'Jaya Surya Supermarket', city: 'Thoothukudi, TN', tag: 'Photo AI', rating: 5, text: 'Duplicate confirm prompt in Live Cam prevents accidental double billing when moving items on counter.' },
                { store: 'Vigneshwara General Stores', city: 'Cuddalore, TN', tag: 'B2B & Admin', rating: 5, text: 'B2B order tracking with courier updates and shop rating modal keeps wholesale deliveries transparent.' },
                { store: 'Surya Fresh Mart', city: 'Bengaluru, KA', tag: 'Voice AI', rating: 5, text: 'Mixed English and Tamil billing works smoothly on Windows Edge as well as Android tablets.' },
                { store: 'Pazhaniappan Rice Mundy', city: 'Pollachi, TN', tag: 'Loose Scale', rating: 5, text: 'Bulk rice bags and 250g spice packs both bill accurately from a single 1 kg base rate.' },
                { store: 'Kumaran Medical & Baby Care', city: 'Namakkal, TN', tag: 'Barcode & Gun', rating: 4, text: 'Serial COM scanner option works great on our desktop counter PC. Thermal print output looks crisp.' },
                { store: 'Thirumalai Cash & Carry', city: 'Villupuram, TN', tag: 'B2B & Admin', rating: 5, text: 'Trial timer & instant access management from Support Admin portal makes managing multi-branch logins simple.' },
                { store: 'Amman Oils & Groceries', city: 'Krishnagiri, TN', tag: 'Photo AI', rating: 5, text: 'Bottle and pouch detection accurately spots cooking oil 1L and 500ml packs right on our counter.' },
                { store: 'Royal Bakery & Sweet House', city: 'Coimbatore, TN', tag: 'Loose Scale', rating: 5, text: 'Weighing sweets and savouries using voice + scale preset weights boosted our festival billing speed.' },
                { store: 'Selvam Stores & Kadan Mart', city: 'Sivakasi, TN', tag: 'Voice AI', rating: 5, text: 'Voice Stock Update lets me add incoming supplier cartons by speaking item name and price instead of typing.' },
                { store: 'Muthu Organic & Millets', city: 'Puducherry', tag: 'Loose Scale', rating: 5, text: 'Fractional gram calculations (100g, 250g, 750g) for millets are 100% accurate every time.' },
                { store: 'Vasantham Mart', city: 'Theni, TN', tag: 'Barcode & Gun', rating: 5, text: 'Keeping Manual Product Select OFF by default with Category Pills keeps the billing screen super neat.' },
                { store: 'Natraj Provisions', city: 'Kumbakonam, TN', tag: 'Voice AI', rating: 5, text: 'Even fast Tanglish numbers like "Anju Soap, Moonu Paste" get parsed accurately without pauses.' },
                { store: 'Sri Devi Supermart', city: 'Avadi, Chennai', tag: 'Photo AI', rating: 5, text: 'Quick edit inside Photo AI cards lets our cashier adjust quantity or price on the spot before adding to bill.' },
                { store: 'Senthil Murugan Hardware', city: 'Tiruppur, TN', tag: 'Barcode & Gun', rating: 5, text: 'QR and Code-128 sticker barcodes on electrical fittings scan cleanly under warm shop lights.' },
                { store: 'Kochi Spice & Provision Hub', city: 'Kochi, KL', tag: 'B2B & Admin', rating: 5, text: 'Supabase cloud sync keeps our tablet counter and mobile phone inventory synchronized in real time.' },
                { store: 'Bharathi Mini Superstore', city: 'Perambalur, TN', tag: 'Voice AI', rating: 4, text: 'iPhone mic clip capture improved drastically—now responds fast and cleanly without getting stuck.' },
                { store: 'Venkateswara Grains & Oil', city: 'Pudukkottai, TN', tag: 'Loose Scale', rating: 5, text: 'Separated Loose Items tab keeps weighing clean and uncluttered during peak morning hours.' },
                { store: 'Alankar Fancy Bazaar', city: 'Ranipet, TN', tag: 'Photo AI', rating: 5, text: 'Great layout across both laptop and Android phone—nothing overlaps or overflows on smaller screens.' },
                { store: 'Om Sakthi Provision Mart', city: 'Mayiladuthurai, TN', tag: 'Barcode & Gun', rating: 5, text: 'Barcode persistence across logouts works rock solid—scanned 400 items last month, all still saved.' },
                { store: 'Nallaiah Vegetable & Fruit Mart', city: 'Tuticorin, TN', tag: 'Loose Scale', rating: 5, text: 'Customers love seeing clear weight breakdown and grand total immediately on counter display.' },
                { store: 'Ganesha Enterprises', city: 'Kallakurichi, TN', tag: 'B2B & Admin', rating: 5, text: 'One-click JSON backup before tax filing gave our accountant clean product and sales records.' },
                { store: 'Madras Spice & Masala Co.', city: 'T. Nagar, Chennai', tag: 'Voice AI', rating: 5, text: 'Speech confirmation tone + auto cart total readout builds real confidence while multitasking.' },
                { store: 'Star Hyper Mini Mart', city: 'Ooty, TN', tag: 'Photo AI', rating: 4, text: 'Fast image compression speeds up multi-product Vision scanning even on moderate 4G mobile data.' },
                { store: 'Siva Sakthi Daily Needs', city: 'Virudhunagar, TN', tag: 'Barcode & Gun', rating: 5, text: 'BT wireless scanner gun pairs in 2 seconds with Gun Mode—billed 65 customers in one busy hour.' },
                { store: 'Prabhu Super Store', city: 'Dharmapuri, TN', tag: 'Voice AI', rating: 5, text: 'Best POS UI feel—dark luxury theme reduces eye strain during late-night stock reconciliation.' },
                { store: 'Cholan Mart & Bakery', city: 'Ariyalur, TN', tag: 'B2B & Admin', rating: 5, text: 'MOQ enforcement in B2B Wholesale stops wrong order quantities cleanly before checkout.' },
                { store: 'Karthikeyan Stores', city: 'Gobichettipalayam, TN', tag: 'Loose Scale', rating: 5, text: 'VBK Technology and Automations built a genuinely practical retail suite—covers Voice, Photo, Gun, and Scale together!' }
            ];

            let curSlide = 0;
            let slideTimer = null;
            let isVideoPlaying = true;
            let curReviewFilter = 'all';
            let showAllReviews = false;

            const escWebHtml = (str) => String(str || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

            window.setVbkWebSlide = function (idx) {
                curSlide = ((Number(idx) || 0) % VBK_WEB_SLIDES.length + VBK_WEB_SLIDES.length) % VBK_WEB_SLIDES.length;
                const s = VBK_WEB_SLIDES[curSlide];
                const badgeEl = document.getElementById('vbkWebSlideBadge');
                const titleEl = document.getElementById('vbkWebSlideTitle');
                const descEl = document.getElementById('vbkWebSlideDesc');
                const bulEl = document.getElementById('vbkWebSlideBullets');
                const visEl = document.getElementById('vbkWebSlideVisual');
                const capEl = document.getElementById('vbkWebVideoCaption');
                const timEl = document.getElementById('vbkWebVideoTimer');
                const progEl = document.getElementById('vbkWebVideoProgress');
                if (badgeEl) badgeEl.textContent = s.badge;
                if (titleEl) titleEl.textContent = s.title;
                if (descEl) descEl.textContent = s.desc;
                if (capEl) capEl.textContent = s.caption || s.title;
                if (timEl) timEl.textContent = `FILM 0${curSlide + 1} / 0${VBK_WEB_SLIDES.length} · ${isVideoPlaying ? 'PLAYING' : 'PAUSED'}`;
                if (progEl) progEl.style.width = `${Math.round(((curSlide + 1) / VBK_WEB_SLIDES.length) * 100)}%`;
                if (bulEl) bulEl.innerHTML = s.bullets.map(b => `<div class="px-2.5 py-1.5 rounded-xl bg-white/[0.05] border border-white/10">${b}</div>`).join('');
                if (visEl) visEl.innerHTML = s.visualHtml;
                document.querySelectorAll('#vbkWebSlidePills [data-wslide-pill]').forEach((btn, i) => {
                    btn.className = (i === curSlide)
                        ? 'px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-xs shadow transition'
                        : 'px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-slate-200 font-bold text-xs transition';
                });
            };
            window.nextVbkWebSlide = function () { window.setVbkWebSlide(curSlide + 1); };
            window.prevVbkWebSlide = function () { window.setVbkWebSlide(curSlide - 1); };

            function startVbkWebAutoSlide() {
                clearInterval(slideTimer);
                if (!isVideoPlaying) return;
                slideTimer = setInterval(() => {
                    const shell = document.getElementById('vbkWebsiteShell');
                    if (!shell || shell.classList.contains('hidden')) {
                        clearInterval(slideTimer);
                        slideTimer = null;
                        return;
                    }
                    window.nextVbkWebSlide();
                }, 4600);
            }

            window.toggleVbkWebVideoPlay = function () {
                isVideoPlaying = !isVideoPlaying;
                const btn = document.getElementById('vbkWebPlayPauseBtn');
                const timEl = document.getElementById('vbkWebVideoTimer');
                if (btn) btn.textContent = isVideoPlaying ? '⏸ Playing' : '▶ Play Demo';
                if (timEl) timEl.textContent = `FILM 0${curSlide + 1} / 0${VBK_WEB_SLIDES.length} · ${isVideoPlaying ? 'PLAYING' : 'PAUSED'}`;
                if (isVideoPlaying) startVbkWebAutoSlide();
                else { clearInterval(slideTimer); slideTimer = null; }
            };

            window.updateVbkHeroRoi = function (val) {
                const cust = Math.max(50, Math.min(500, Number(val) || 150));
                const hrsPerDay = ((cust * 50) / 3600);
                const monthlyHrs = Math.round(hrsPerDay * 30);
                const lbl = document.getElementById('vbkRoiCustLabel');
                const dEl = document.getElementById('vbkRoiHoursSaved');
                const mEl = document.getElementById('vbkRoiMonthlySaved');
                if (lbl) lbl.textContent = `${cust} customers / day`;
                if (dEl) dEl.textContent = `${hrsPerDay.toFixed(1)} hrs`;
                if (mEl) mEl.textContent = `${monthlyHrs} hrs`;
            };

            function renderVbkWebReviews() {
                const grid = document.getElementById('vbkWebReviewsGrid');
                const countLbl = document.getElementById('vbkWebReviewsCountLabel');
                const toggleBtn = document.getElementById('vbkWebToggleAllReviewsBtn');
                if (!grid) return;

                const filtered = VBK_WEB_REVIEWS.filter(r => {
                    if (curReviewFilter === 'all') return true;
                    if (curReviewFilter === '5star') return r.rating === 5;
                    if (curReviewFilter === '4star') return r.rating === 4;
                    return r.tag === curReviewFilter;
                });

                const limit = (showAllReviews || curReviewFilter !== 'all') ? filtered.length : Math.min(9, filtered.length);
                const visible = filtered.slice(0, limit);

                const palette = [
                    { badge: 'bg-emerald-500/20 border-emerald-400/35 text-emerald-300', sub: 'text-emerald-300' },
                    { badge: 'bg-cyan-500/20 border-cyan-400/35 text-cyan-300', sub: 'text-cyan-300' },
                    { badge: 'bg-amber-400/20 border-amber-300/35 text-amber-300', sub: 'text-amber-300' },
                    { badge: 'bg-indigo-500/20 border-indigo-400/35 text-indigo-300', sub: 'text-indigo-300' },
                    { badge: 'bg-pink-500/20 border-pink-400/35 text-pink-300', sub: 'text-pink-300' },
                    { badge: 'bg-teal-500/20 border-teal-400/35 text-teal-300', sub: 'text-teal-300' }
                ];
                grid.innerHTML = visible.map((r, idx) => {
                    const initials = r.store.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
                    const tone = palette[idx % palette.length];
                    const stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
                    return `
                        <div class="vbk-web-glass vbk-web-card-lift rounded-2xl p-4 sm:p-5 space-y-2.5 flex flex-col justify-between">
                            <div class="space-y-2">
                                <div class="flex items-start justify-between gap-2">
                                    <div class="flex items-center gap-2.5 min-w-0">
                                        <span class="w-9 h-9 shrink-0 rounded-full border ${tone.badge} font-black text-xs flex items-center justify-center">${escWebHtml(initials)}</span>
                                        <div class="min-w-0">
                                            <div class="font-black text-xs text-white truncate">${escWebHtml(r.store)}</div>
                                            <div class="text-[10px] ${tone.sub} font-bold truncate">${escWebHtml(r.city)} · ${escWebHtml(r.tag)}</div>
                                        </div>
                                    </div>
                                    <span class="text-amber-300 text-[11px] font-black shrink-0">${stars}</span>
                                </div>
                                <p class="text-[11.5px] text-slate-300 leading-relaxed">&quot;${escWebHtml(r.text)}&quot;</p>
                            </div>
                            <div class="pt-2 border-t border-white/[0.06] flex items-center justify-between text-[9.5px] text-slate-400 font-bold">
                                <span class="text-emerald-300">✓ Verified Merchant</span>
                                <span>${r.rating}.0 / 5.0</span>
                            </div>
                        </div>`;
                }).join('');

                if (countLbl) {
                    countLbl.textContent = `Showing ${visible.length} of ${filtered.length} Reviews` + (curReviewFilter === 'all' ? ' (42 Total)' : '');
                }
                if (toggleBtn) {
                    if (curReviewFilter !== 'all' || filtered.length <= 9) {
                        toggleBtn.classList.add('hidden');
                    } else {
                        toggleBtn.classList.remove('hidden');
                        toggleBtn.textContent = showAllReviews ? 'Show Top 9 Reviews ↑' : `Show All ${filtered.length} Verified Reviews ↓`;
                    }
                }
                document.querySelectorAll('#vbkWebReviewFilters [data-rfilter]').forEach(btn => {
                    const active = btn.getAttribute('data-rfilter') === curReviewFilter;
                    btn.className = active
                        ? 'px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-black text-[11px] transition'
                        : 'px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-slate-200 font-bold text-[11px] transition';
                });
            }

            window.filterVbkWebReviews = function (filterKey) {
                curReviewFilter = filterKey || 'all';
                renderVbkWebReviews();
            };

            window.toggleVbkWebAllReviews = function () {
                showAllReviews = !showAllReviews;
                renderVbkWebReviews();
            };

            window.scrollVbkWebSection = function (key) {
                const el = document.getElementById('webSec_' + key);
                if (el && typeof el.scrollIntoView === 'function') {
                    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            };

            window.selectVbkWebTab = function (key) {
                ['projects', 'features', 'help', 'ratings'].forEach(k => {
                    const b = document.getElementById('webNav_' + k);
                    if (!b) return;
                    b.className = (k === key)
                        ? 'px-3.5 py-1.5 rounded-xl bg-amber-400/20 border border-[#f5d076]/45 text-[#fff4cc] text-[11.5px] font-black whitespace-nowrap transition'
                        : 'px-3.5 py-1.5 rounded-xl bg-transparent border border-transparent text-slate-300 hover:text-white hover:bg-white/[0.06] text-[11.5px] font-bold whitespace-nowrap transition';
                });
                window.scrollVbkWebSection(key === 'features' ? 'showcase' : key);
            };

            window.openVbkWebsiteShell = function () {
                const shell = document.getElementById('vbkWebsiteShell');
                const auth = document.getElementById('authScreen');
                if (auth) auth.classList.add('hidden');
                if (shell) {
                    shell.classList.remove('hidden', 'vbk-web-exit');
                    window.setVbkWebSlide(curSlide);
                    window.updateVbkHeroRoi(document.getElementById('vbkHeroCustSlider')?.value || 150);
                    renderVbkWebReviews();
                    startVbkWebAutoSlide();
                }
            };

            window.enterVbkAppFromWebsite = function () {
                clearInterval(slideTimer);
                slideTimer = null;
                const shell = document.getElementById('vbkWebsiteShell');
                const auth = document.getElementById('authScreen');
                if (!shell || shell.classList.contains('hidden')) {
                    if (auth) auth.classList.remove('hidden');
                    return;
                }
                shell.classList.add('vbk-web-exit');
                setTimeout(() => {
                    shell.classList.add('hidden');
                    shell.classList.remove('vbk-web-exit');
                    if (auth) auth.classList.remove('hidden');
                }, 260);
            };

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => {
                    window.setVbkWebSlide(0);
                    window.updateVbkHeroRoi(150);
                    renderVbkWebReviews();
                }, { once: true });
            } else {
                window.setVbkWebSlide(0);
                window.updateVbkHeroRoi(150);
                renderVbkWebReviews();
            }
        })();

        function bindCrossTabSync() {
            window.addEventListener('storage', (ev) => {
                if (ev.key === KEYS.b2bStore) {
                    loadStores();
                    updateNotificationDots();
                    updateChatUnreadDot();
                    if (!document.getElementById('mainApp').classList.contains('hidden')) renderB2BMarketplace();
                    if (!document.getElementById('officialPortalView').classList.contains('hidden')) renderOfficialPortal();
                    if (!document.getElementById('chatDrawer').classList.contains('hidden')) renderChatMessages();
                    if (!document.getElementById('identitySessionModal').classList.contains('hidden')) openIdentitySessionModal();
                    if (!document.getElementById('myPostsManagerModal').classList.contains('hidden')) renderMyPostsManager();
                    if (!document.getElementById('profileDrawer').classList.contains('hidden')) openAdvTool(activeAdvTool);
                }
                if (ev.key === KEYS.usersDb) {
                    loadStores();
                    if (!document.getElementById('customerAdminPortalView').classList.contains('hidden')) renderCustomerAdminDirectory();
                }
            });
        }

        function loadStores() {
            try {
                usersDb = JSON.parse(localStorage.getItem(KEYS.usersDb) || '{}') || {};
                Object.keys(usersDb).forEach(k => { if (usersDb[k] && 'password' in usersDb[k]) delete usersDb[k].password; });
            } catch (e) { usersDb = {}; }
            try { b2bStore = JSON.parse(localStorage.getItem(KEYS.b2bStore) || 'null'); } catch (e) { b2bStore = null; }
            if (!b2bStore) {
                b2bStore = JSON.parse(JSON.stringify(INITIAL_B2B));
                saveB2B();
            }
        }

        function saveUsers() { const safeSnap = (k, v) => (k === 'password' || k === 'products') ? (k === 'products' ? [] : undefined) : v; try { localStorage.setItem(KEYS.usersDb, JSON.stringify(usersDb, safeSnap)); } catch (_) {} }
        function saveUser() {
            if (currentUser && currentUser.uniqueId) {
                const isRemote = window.vbkSupabaseSync && window.vbkSupabaseSync.isApplyingRemote();
                if (!isRemote && !navigator.onLine) {
                    currentUser.pendingCloudSync = true;
                }
                usersDb[currentUser.uniqueId] = currentUser;
                saveUsers();
                if (typeof refreshOfflineSyncBanner === 'function') refreshOfflineSyncBanner();
                if (window.vbkSupabaseSync && !isRemote) {
                    if (navigator.onLine) {
                        window.vbkSupabaseSync.scheduleUserSync();
                    }
                }
            }
        }
        function saveB2B() {
            localStorage.setItem(KEYS.b2bStore, JSON.stringify(b2bStore));
            updateNotificationDots();
            updateChatUnreadDot();
        }

        // =========================================================================
        // UNIFIED REAL-TIME SUPABASE SYNC ENGINE (window.supabaseClient)
        // =========================================================================
        window.vbkCloudNotifications = window.vbkCloudNotifications || [];
        window.vbkSupabaseSync = (() => {
            let _authUid = null;
            let _activeChannel = null;
            let _syncTimer = null;
            let _applyingRemote = false;
            let _recoverPromise = null;
            let _authWarnedOnce = false;
            const DEVICE_TOKEN_KEY = 'vbk_active_device_token_v1';
            const DEVICE_SESS_VER_KEY = 'vbk_active_session_ver_v1';

            const getLocalDeviceToken = () => {
                try { return localStorage.getItem(DEVICE_TOKEN_KEY) || ''; } catch (_) { return ''; }
            };
            const setLocalDeviceToken = (tok) => {
                try {
                    if (tok) localStorage.setItem(DEVICE_TOKEN_KEY, String(tok));
                    else localStorage.removeItem(DEVICE_TOKEN_KEY);
                } catch (_) { }
            };
            const getLocalSessionVer = () => {
                try { return Number(localStorage.getItem(DEVICE_SESS_VER_KEY) || 0); } catch (_) { return 0; }
            };
            const setLocalSessionVer = (ver) => {
                try {
                    if (ver) localStorage.setItem(DEVICE_SESS_VER_KEY, String(ver));
                    else localStorage.removeItem(DEVICE_SESS_VER_KEY);
                } catch (_) { }
            };
            const createFreshDeviceToken = () => {
                const rand = (window.crypto && typeof window.crypto.randomUUID === 'function')
                    ? window.crypto.randomUUID()
                    : (Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 12));
                return 'dev_' + rand;
            };
            const getOrCreateLocalDeviceToken = (forceNew = false) => {
                let tok = forceNew ? '' : getLocalDeviceToken();
                if (!tok) {
                    tok = createFreshDeviceToken();
                    setLocalDeviceToken(tok);
                }
                return tok;
            };
            const clearLocalDeviceToken = () => {
                setLocalDeviceToken('');
                setLocalSessionVer(0);
            };
            const getDeviceSummary = () => {
                try {
                    const ua = navigator.userAgent || '';
                    const isMob = /Mobile|Android|iPhone|iPad/i.test(ua);
                    return (isMob ? 'Mobile' : 'Desktop') + ' • ' + (navigator.platform || 'Web').slice(0, 32);
                } catch (_) { return 'Web Browser'; }
            };

            const toNum = (v, fallback = 0) => {
                const n = Number(v);
                return Number.isFinite(n) ? n : fallback;
            };

            const toAuthEmail = (uid) => {
                const raw = String(uid || '').trim().toLowerCase();
                const slug = raw.replace(/[^a-z0-9._-]/g, (ch) => '_x' + ch.charCodeAt(0).toString(16) + '_') || 'user';
                return `${slug}@users.vbk.app`;
            };

            const toAuthPassword = (pwd) => {
                const raw = String(pwd || '').trim();
                return raw.length >= 6 ? raw : `vbk#${raw}#01`;
            };

            const safeImageUrl = (img) => {
                if (!img || typeof img !== 'string') return '';
                return img.length <= 150000 ? img : '';
            };

            async function getClient() {
                try {
                    if (window.__vbkSupabaseReady) {
                        const c = await window.__vbkSupabaseReady;
                        if (c) return c;
                    }
                } catch (e) { }
                return window.supabaseClient || null;
            }

            async function getAuthUser(autoRecover = true) {
                const client = await getClient();
                if (!client) return null;
                try {
                    const { data, error } = await client.auth.getSession();
                    if (error) {
                        console.warn('[VBK Supabase] getSession warning:', error.message);
                    }
                    const user = data?.session?.user || null;
                    if (user) {
                        _authUid = user.id;
                        return user;
                    }
                    /* v172 SECURITY: Removed plaintext password auto-recovery & allowAutoProvision:true */
                    _authUid = null;
                    return null;
                } catch (err) {
                    console.error('[VBK Supabase] getAuthUser failed:', err);
                    return null;
                }
            }

            async function ensureAuthSession(uid, pwd, opts = {}) {
                const client = await getClient();
                if (!client) {
                    return { error: new Error('Database client is not initialized yet. Please check your connection.') };
                }
                let email = toAuthEmail(uid);
                const authPwd = toAuthPassword(pwd);

                try {
                    let accountExistsInSupabase = null;
                    let hasServerEmail = false;
                    if (!opts.isSignup && uid) {
                        const pv = opts.preVerified;
                        if (pv && typeof pv === 'object') {
                            accountExistsInSupabase = Boolean(pv.exists && pv.has_auth);
                            if (!accountExistsInSupabase) {
                                await client.auth.signOut({ scope: 'local' }).catch(() => { });
                                return { noMatch: true, error: new Error('No matches in data') };
                            }
                            if (pv.auth_email && String(pv.auth_email).includes('@')) {
                                email = String(pv.auth_email).trim();
                                hasServerEmail = true;
                            }
                        } else {
                            try {
                                const verRes = await client.rpc('verify_login_account', {
                                    p_login_id: String(uid).trim()
                                });
                                if (!verRes.error && verRes.data && typeof verRes.data === 'object') {
                                    accountExistsInSupabase = Boolean(verRes.data.exists && verRes.data.has_auth);
                                    if (!accountExistsInSupabase) {
                                        await client.auth.signOut({ scope: 'local' }).catch(() => { });
                                        return { noMatch: true, error: new Error('No matches in data') };
                                    }
                                    if (verRes.data.auth_email && String(verRes.data.auth_email).includes('@')) {
                                        email = String(verRes.data.auth_email).trim();
                                        hasServerEmail = true;
                                    }
                                } else {
                                    const { data: resolvedEmail, error: resErr } = await client.rpc('resolve_login_auth_email', {
                                        p_login_id: String(uid).trim()
                                    });
                                    if (!resErr && resolvedEmail && String(resolvedEmail).includes('@')) {
                                        accountExistsInSupabase = true;
                                        email = String(resolvedEmail).trim();
                                        hasServerEmail = true;
                                    } else if (!resErr && (resolvedEmail === null || resolvedEmail === '')) {
                                        accountExistsInSupabase = false;
                                    }
                                }
                            } catch (_) { }
                        }
                    }

                    /* v174: Local-only session reset (<1ms) + single signInWithPassword when server resolved exact email! */
                    const { data: sessData } = await client.auth.getSession();
                    if (sessData?.session?.user) {
                        await client.auth.signOut({ scope: 'local' }).catch(() => { });
                    }

                    if (!opts.isSignup) {
                        const { data: signInData, error: signInErr } = await client.auth.signInWithPassword({
                            email,
                            password: authPwd
                        });
                        if (!signInErr && signInData?.user && signInData?.session) {
                            _authUid = signInData.user.id;
                            return { user: signInData.user, session: signInData.session };
                        }
                        if (!hasServerEmail && String(uid || '').includes('@') && email.toLowerCase() !== String(uid || '').trim().toLowerCase()) {
                            const directRes = await client.auth.signInWithPassword({
                                email: String(uid).trim(),
                                password: authPwd
                            });
                            if (!directRes.error && directRes.data?.user && directRes.data?.session) {
                                _authUid = directRes.data.user.id;
                                return { user: directRes.data.user, session: directRes.data.session };
                            }
                        }
                        if (!hasServerEmail) {
                            const compactSlugEmail = `${String(uid || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'user'}@users.vbk.app`;
                            if (compactSlugEmail !== email.toLowerCase()) {
                                const compactRes = await client.auth.signInWithPassword({
                                    email: compactSlugEmail,
                                    password: authPwd
                                });
                                if (!compactRes.error && compactRes.data?.user && compactRes.data?.session) {
                                    _authUid = compactRes.data.user.id;
                                    return { user: compactRes.data.user, session: compactRes.data.session };
                                }
                            }
                        }
                        const signInMsg = String(signInErr?.message || '').toLowerCase();
                        if (signInMsg.includes('email not confirmed')) {
                            return {
                                error: new Error('Your account is not verified yet. Please contact support.')
                            };
                        }
                        if (signInErr && !opts.allowAutoProvision) {
                            if (accountExistsInSupabase === false) {
                                return { noMatch: true, error: new Error('No matches in data') };
                            }
                            return { error: signInErr };
                        }
                    }

                    const { data: signUpData, error: signUpErr } = await client.auth.signUp({
                        email,
                        password: authPwd,
                        options: {
                            data: {
                                unique_id: String(uid || '').trim(),
                                name: opts.name || String(uid || '').trim()
                            }
                        }
                    });
                    if (signUpErr) {
                        const msg = String(signUpErr.message || '').toLowerCase();
                        if (signUpErr.code === 'email_provider_disabled' || msg.includes('email signups are disabled')) {
                            return {
                                error: new Error('New sign-ups are temporarily unavailable. Please contact support.')
                            };
                        }
                        if (signUpErr.code === 'user_already_exists' || msg.includes('already registered')) {
                            const { data: retryData, error: retryErr } = await client.auth.signInWithPassword({
                                email,
                                password: authPwd
                            });
                            if (!retryErr && retryData?.user && retryData?.session) {
                                _authUid = retryData.user.id;
                                return { user: retryData.user, session: retryData.session };
                            }
                            return { error: retryErr || signUpErr };
                        }
                        return { error: signUpErr };
                    }
                    if (!signUpData?.session) {
                        return {
                            error: new Error('Your account verification is pending. Please contact support.')
                        };
                    }
                    _authUid = signUpData.user.id;
                    return { user: signUpData.user, session: signUpData.session };
                } catch (err) {
                    console.error('[VBK Supabase] ensureAuthSession error:', err);
                    return { error: err };
                }
            }

            function packSerialAndBarcode(serialNo, barcode) {
                const sn = String(serialNo || '').replace(/\|\|BC:[\s\S]*$/, '').trim();
                const bc = String(barcode || '').trim();
                if (!bc) return sn;
                return sn ? `${sn}||BC:${bc}` : `||BC:${bc}`;
            }

            function unpackSerialAndBarcode(rawSerial, fallbackBarcode) {
                const raw = String(rawSerial || '');
                const idx = raw.indexOf('||BC:');
                if (idx >= 0) {
                    const sn = raw.slice(0, idx).trim();
                    const bc = raw.slice(idx + 5).trim() || String(fallbackBarcode || '').trim();
                    return { serialNo: sn, barcode: bc };
                }
                return { serialNo: raw.trim(), barcode: String(fallbackBarcode || '').trim() };
            }

            window.__v179ClearGen = window.__v179ClearGen || 0;
            window.__v179ClearHooks = window.__v179ClearHooks || [];
            window.__v179FreshStamp = function (uidOpt) {
                const u = window.currentUser || null;
                const uid = String(uidOpt || (u && u.uniqueId) || '');
                const clrMs = Math.max(
                    Number((u && u.stocksClearedAt) || 0),
                    uid ? Number(localStorage.getItem('vbk_stocks_cleared_at_' + uid) || 0) : 0
                );
                return new Date(Math.max(Date.now(), clrMs + 1000)).toISOString();
            };
            window.__v179MaxProdTs = function (list) {
                let mx = 0;
                if (!Array.isArray(list)) return mx;
                for (let i = 0; i < list.length; i++) {
                    const p = list[i];
                    if (!p) continue;
                    const t = typeof p.updatedAt === 'number' ? p.updatedAt : (Date.parse(p.updatedAt || p.updated_at || p.createdAt || p.created_at || 0) || 0);
                    if (t > mx) mx = t;
                }
                return mx;
            };
            window.__v179IsProductBlocked = function (p, uidOpt) {
                if (!p) return true;
                if (window.__v156ClearInProgress) return true;
                const u = window.currentUser || null;
                const uid = String(uidOpt || (u && u.uniqueId) || '');
                const pid = String(p.id != null ? p.id : (p.client_product_id != null ? p.client_product_id : (p.product_id != null ? p.product_id : '')));
                const clrMs = Math.max(
                    Number((u && u.stocksClearedAt) || 0),
                    uid ? Number(localStorage.getItem('vbk_stocks_cleared_at_' + uid) || 0) : 0
                );
                const rawTs = p.updatedAt || p.updated_at || p.createdAt || p.created_at || 0;
                const pt = typeof rawTs === 'number' ? rawTs : (Date.parse(rawTs) || 0);
                if (clrMs > 0 && (!pt || pt <= clrMs)) return true;
                const pendArr = (u && Array.isArray(u.pendingDeletedProductIds)) ? u.pendingDeletedProductIds : [];
                if (pid && pendArr.some(x => String(x) === pid)) return true;
                const tomb = Object.assign(
                    {},
                    window.__v156Tomb || {},
                    (u && u.stockTombstones && typeof u.stockTombstones === 'object') ? u.stockTombstones : {}
                );
                if (pid && tomb[pid]) {
                    const dt = Number(tomb[pid] || 0);
                    if (dt <= 1 || !pt || pt <= dt) return true;
                }
                return false;
            };
            window.__v179AbortAllQueues = function (uid, idsOpt) {
                const idSet = Array.isArray(idsOpt) && idsOpt.length ? new Set(idsOpt.map(String)) : null;
                if (!idSet) {
                    window.__v179ClearGen = (window.__v179ClearGen || 0) + 1;
                    if (window.__v153ImportJob) {
                        window.__v153ImportJob.cancelled = true;
                        window.__v153ImportJob.paused = false;
                        window.__v153ImportJob.running = false;
                        window.__v153ImportJob.awaitCloud = false;
                    }
                    if (window.__v152UploadCtrl) {
                        window.__v152UploadCtrl.cancelled = true;
                        window.__v152UploadCtrl.paused = false;
                    }
                    if (window.__v178UploadState) {
                        window.__v178UploadState.phase = 'idle';
                        window.__v178UploadState.awaitCloud = false;
                        window.__v178UploadState.cloudStarted = false;
                    }
                    window.__v178BulkBusy = false;
                    try { document.body.classList.remove('v169-uploading'); } catch (_) {}
                    const pEl = document.getElementById('v153StocksImportPanel');
                    if (pEl) pEl.classList.remove('open');
                }
                (window.__v179ClearHooks || []).forEach(fn => {
                    try { fn(String(uid || ''), idSet); } catch (_) {}
                });
            };
            window.__v179ExecuteCloudClear = async function (client, authUid, uid) {
                if (!client || !authUid) return false;
                if (window.__v179ActiveUpsertPromise) {
                    await Promise.race([
                        Promise.resolve(window.__v179ActiveUpsertPromise).catch(() => {}),
                        new Promise(r => setTimeout(r, 800))
                    ]);
                }
                let ok = false;
                try {
                    const rpcRes = await client.rpc('clear_all_my_stocks');
                    if (!rpcRes.error && (!rpcRes.data || rpcRes.data.ok !== false)) ok = true;
                } catch (_) {}
                if (!ok) {
                    const delRes = await client.from('vbk_inventory').delete().eq('user_id', authUid);
                    if (delRes && delRes.error) return false;
                    ok = true;
                }
                // Verify 0 leftover rows; if any race inserted during clear, delete once more
                try {
                    const chk = await client.from('vbk_inventory').select('client_product_id').eq('user_id', authUid).limit(5);
                    if (!chk.error && Array.isArray(chk.data) && chk.data.length > 0) {
                        await client.from('vbk_inventory').delete().eq('user_id', authUid);
                    }
                } catch (_) {}
                const clrIso = new Date().toISOString();
                try {
                    const { data: uRow } = await client.from('vbk_users').select('app_data').eq('id', authUid).maybeSingle();
                    const ad = (uRow && uRow.app_data && typeof uRow.app_data === 'object') ? Object.assign({}, uRow.app_data) : {};
                    ad.stocksClearedAt = Math.max(Date.now(), Number(ad.stocksClearedAt || 0), uid ? Number(localStorage.getItem('vbk_stocks_cleared_at_' + uid) || 0) : 0);
                    ad.products = [];
                    await client.from('vbk_users').update({ stocks_cleared_at: clrIso, app_data: ad }).eq('id', authUid);
                } catch (_) {
                    try { await client.from('vbk_users').update({ stocks_cleared_at: clrIso }).eq('id', authUid); } catch (__){}
                }
                if (uid) {
                    try { localStorage.removeItem('vbk_pending_clear_cloud_' + uid); } catch (_) {}
                }
                return true;
            };
            function vbkCapTombstones(obj) {
                const src = (obj && typeof obj === 'object') ? obj : {};
                const entries = Object.entries(src)
                    .map(([k, v]) => [String(k), Number(v) || 0])
                    .filter(([k, v]) => k && v > 0)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 5000);
                const out = {};
                for (let i = 0; i < entries.length; i++) out[entries[i][0]] = entries[i][1];
                return out;
            }
            window.vbkIsTombstonedProduct = function (p, tombMap, clrMs) {
                if (!p || p.id == null) return false;
                const pt = typeof p.updatedAt === 'number' ? p.updatedAt : (Date.parse(p.updatedAt || p.updated_at || p.createdAt || p.created_at || 0) || 0);
                const clearEpoch = Number(clrMs || 0);
                if (clearEpoch > 0 && (!pt || pt <= clearEpoch)) return true;
                const t = tombMap && Number(tombMap[String(p.id)] || 0);
                if (t > 0 && (!pt || pt <= t)) return true;
                return false;
            };
            window.vbkMarkStockTombstones = function (ids, clearAllTs) {
                const u = window.currentUser;
                const now = Number(clearAllTs || Date.now());
                window.__v156Tomb = window.__v156Tomb || {};
                if (clearAllTs && u && u.uniqueId) {
                    try { localStorage.setItem('vbk_stocks_cleared_at_' + u.uniqueId, String(now)); } catch (_) {}
                    if (window.__vbkIdbKv) window.__vbkIdbKv('cleared_at:' + u.uniqueId, now).catch(() => {});
                    u.stocksClearedAt = now;
                    u.stockTombstones = {};
                }
                if (Array.isArray(ids) && ids.length) {
                    if (u) {
                        u.stockTombstones = (u.stockTombstones && typeof u.stockTombstones === 'object') ? u.stockTombstones : {};
                        u.pendingDeletedProductIds = Array.isArray(u.pendingDeletedProductIds) ? u.pendingDeletedProductIds : [];
                    }
                    ids.forEach(rawId => {
                        const sid = String(rawId == null ? '' : rawId);
                        if (!sid) return;
                        window.__v156Tomb[sid] = now;
                        if (u) {
                            u.stockTombstones[sid] = now;
                            if (!u.pendingDeletedProductIds.includes(sid)) u.pendingDeletedProductIds.push(sid);
                        }
                    });
                    if (u && u.stockTombstones) u.stockTombstones = vbkCapTombstones(u.stockTombstones);
                    if (u && u.uniqueId && window.__vbkIdbKv) {
                        window.__vbkIdbKv('del:' + u.uniqueId, Object.assign({}, window.__v156Tomb)).catch(() => {});
                    }
                }
            };
            window.vbkClearTombstoneForProduct = function (p) {
                if (!p) return p;
                const nowIso = window.__v179FreshStamp ? window.__v179FreshStamp() : new Date().toISOString();
                p.updatedAt = nowIso;
                p._localDirty = true;
                const sid = p.id != null ? String(p.id) : '';
                if (sid) {
                    if (window.__v156Tomb) delete window.__v156Tomb[sid];
                    if (window.currentUser) {
                        if (window.currentUser.stockTombstones) delete window.currentUser.stockTombstones[sid];
                        if (Array.isArray(window.currentUser.pendingDeletedProductIds)) {
                            window.currentUser.pendingDeletedProductIds = window.currentUser.pendingDeletedProductIds.filter(x => String(x) !== sid);
                        }
                    }
                }
                return p;
            };

            function buildAppDataSnapshot(userObj) {
                const copy = Object.assign({}, userObj);
                delete copy.password;
                if (userObj && 'password' in userObj) { try { delete userObj.password; } catch (_) {} }
                delete copy.role;
                delete copy.status;
                delete copy.accessType;
                delete copy.trialExpiresAt;
                delete copy.sessionVersion;
                delete copy.activeSessionToken;
                delete copy.disabled;
                delete copy.deactivated;
                // Never sync reversible VTeam passwords to app_data; cloud RPC verifies login.
                const stripTeamPw = (list) => Array.isArray(list) ? list.map(m => {
                    if (!m || typeof m !== 'object') return m;
                    const c = Object.assign({}, m); delete c.pass; delete c.password; return c;
                }) : list;
                if (copy._v2Meta && typeof copy._v2Meta === 'object') {
                    copy._v2Meta = Object.assign({}, copy._v2Meta, { teamMembers: stripTeamPw(copy._v2Meta.teamMembers) });
                }
                if (Array.isArray(copy.teamMembers)) copy.teamMembers = stripTeamPw(copy.teamMembers);
                /* v176/v177: Canonical stock table is vbk_inventory; app_data carries ONLY deletion tombstones & clear epoch so deletions hold across all devices! */
                copy.products = [];
                // Cart is device-local: never sync it, else a stale snapshot
                // echo overwrites the live cart (drawer item lost at checkout).
                delete copy.cart;
                delete copy.parallelCarts;
                delete copy.extraCharge;
                if (userObj && userObj.stockTombstones && typeof userObj.stockTombstones === 'object') {
                    copy.stockTombstones = vbkCapTombstones(userObj.stockTombstones);
                }
                if (userObj && userObj.stocksClearedAt) {
                    copy.stocksClearedAt = Number(userObj.stocksClearedAt) || 0;
                }
                if (Array.isArray(copy.sales)) {
                    copy.sales = copy.sales.map(s => {
                        if (!s || typeof s !== 'object') return s;
                        if (typeof s.billPhoto === 'string' && s.billPhoto.length > 60000) {
                            const cs = Object.assign({}, s);
                            delete cs.billPhoto;
                            return cs;
                        }
                        return s;
                    });
                }
                return copy;
            }

            let _inventoryHasBarcodeCol = true;
            let _inventoryHasPricePerKgCol = true;
            function stripMissingInventoryCols(rows) {
                return rows.map(r => {
                    const c = Object.assign({}, r);
                    if (!_inventoryHasBarcodeCol) delete c.barcode;
                    if (!_inventoryHasPricePerKgCol) delete c.price_per_kg;
                    return c;
                });
            }
            async function upsertInventoryRows(client, invRows, clearGenOpt) {
                if (!invRows || !invRows.length) return { error: null };
                invRows = vbkDedupeInvRows(invRows);
                if (window.__v156ClearInProgress || (clearGenOpt != null && (window.__v179ClearGen || 0) !== clearGenOpt)) {
                    return { error: new Error('Aborted due to stock clear') };
                }
                if (invRows.length > 200) {
                    let firstErr = null;
                    for (let i = 0; i < invRows.length; i += 200) {
                        if (window.__v156ClearInProgress || (clearGenOpt != null && (window.__v179ClearGen || 0) !== clearGenOpt)) {
                            return { error: new Error('Aborted due to stock clear') };
                        }
                        const r = await upsertInventoryRows(client, invRows.slice(i, i + 200), clearGenOpt);
                        if (r.error && !firstErr) firstErr = r.error;
                    }
                    return { error: firstErr };
                }
                let res = await client
                    .from('vbk_inventory')
                    .upsert(stripMissingInventoryCols(invRows), { onConflict: 'user_id,client_product_id' });
                for (let attempt = 0; attempt < 2 && res.error; attempt++) {
                    const msg = String(res.error.message || res.error.details || '').toLowerCase();
                    const isColErr = res.error.code === '42703' || res.error.code === 'PGRST204';
                    let changed = false;
                    if (_inventoryHasBarcodeCol && (msg.includes('barcode') || (isColErr && !msg.includes('price_per_kg')))) {
                        _inventoryHasBarcodeCol = false;
                        changed = true;
                    }
                    if (_inventoryHasPricePerKgCol && (msg.includes('price_per_kg') || isColErr)) {
                        _inventoryHasPricePerKgCol = false;
                        changed = true;
                    }
                    if (!changed) break;
                    res = await client
                        .from('vbk_inventory')
                        .upsert(stripMissingInventoryCols(invRows), { onConflict: 'user_id,client_product_id' });
                }
                return res;
            }

            function buildInvRowFromProd(authUid, p, idx) {
                const pid = String(p.id != null ? p.id : vbkStableProductId(p));
                const cleanBarcode = String(p.barcode || '').trim();
                const rateKg = toNum(p.ratePerKg != null && Number(p.ratePerKg) > 0 ? p.ratePerKg : (String(p.unit || '').toLowerCase() === 'kg' ? p.sell : 0), 0);
                const extra = {};
                Object.keys(p || {}).forEach(k => {
                    const v = p[k];
                    if (v === '' || v === null || v === undefined || k === 'image' || k === 'image_url') return;
                    if (typeof v === 'string' && /^data:/.test(v)) return;
                    extra[k] = v;
                });
                const upMs = Math.max(
                    typeof p.updatedAt === 'number' ? p.updatedAt : (Date.parse(p.updatedAt || p.updated_at || 0) || Date.now()),
                    window.__v179FreshStamp ? (Date.parse(window.__v179FreshStamp()) || 0) : 0
                );
                return {
                    user_id: authUid,
                    client_product_id: pid,
                    name: String(p.name || 'Item').slice(0, 300),
                    category: String(p.category || '').slice(0, 120),
                    brand: String(p.brand || '').slice(0, 120),
                    serial_no: packSerialAndBarcode(p.serialNo || p.serial_no, cleanBarcode),
                    barcode: cleanBarcode.slice(0, 80),
                    grade: String(p.grade || '').slice(0, 80),
                    buy_price: toNum(p.buy, 0),
                    sell_price: toNum(p.sell, 0),
                    normal_price: toNum(p.normalRate || p.sell, 0),
                    dealer_price: toNum(p.dealerRate, 0),
                    wholesale_price: toNum(p.wholesaleRate, 0),
                    agent_price: toNum(p.agentRate, 0),
                    price_per_kg: rateKg,
                    stock: toNum(p.stock, 0),
                    unit: String(p.unit || 'pcs').slice(0, 30),
                    expiry: String(p.expiry || '').slice(0, 40),
                    image_url: safeImageUrl(p.image || p.image_url),
                    updated_at: new Date(upMs).toISOString(),
                    extra: extra
                };
            }
            window.vbkUpsertProductsDirect = async function (prodList) {
                if (!Array.isArray(prodList) || !prodList.length) return { ok: true, count: 0 };
                try {
                    const client = await getClient();
                    const authUser = await getAuthUser();
                    if (!client || !authUser) return { ok: false, error: new Error('Not connected to Supabase') };
                    const uid = (currentUser && currentUser.uniqueId) || '';
                    const cleanProds = prodList.filter(p => p && (!window.__v179IsProductBlocked || !window.__v179IsProductBlocked(p, uid)));
                    if (!cleanProds.length) return { ok: true, count: 0 };
                    const map = new Map();
                    cleanProds.forEach((p, idx) => {
                        const r = buildInvRowFromProd(authUser.id, p, idx);
                        map.set(r.client_product_id, r);
                    });
                    const rows = Array.from(map.values());
                    const res = await upsertInventoryRows(client, rows, window.__v179ClearGen || 0);
                    if (res && res.error) return { ok: false, error: res.error };
                    cleanProds.forEach(p => { delete p._localDirty; });
                    return { ok: true, count: rows.length };
                } catch (e) {
                    return { ok: false, error: e };
                }
            };
            let _lastInvRefreshAt = 0;
            async function refreshInventoryFromCloud(force = false) {
                if (window.__v178BulkBusy || window.__v156ClearInProgress) return false;
                if (!force && Date.now() - _lastInvRefreshAt < 6000) return false;
                const client = await getClient();
                const authUser = await getAuthUser();
                if (!client || !authUser || !currentUser || !currentUser.uniqueId) return false;
                _lastInvRefreshAt = Date.now();
                try {
                    const uid = String(currentUser.uniqueId);
                    if (localStorage.getItem('vbk_pending_clear_cloud_' + uid) && window.__v179ExecuteCloudClear) {
                        await window.__v179ExecuteCloudClear(client, authUser.id, uid).catch(() => {});
                    }
                    const [uRes, invRes] = await Promise.all([
                        client.from('vbk_users').select('stocks_cleared_at,app_data,vteam_allow,vteam_multibranch_connect,vteam_sub_id_limit,vteam_total_capacity,vteam_code').eq('id', authUser.id).maybeSingle(),
                        window.__v182FetchDeltaOrFull
                            ? window.__v182FetchDeltaOrFull(client, authUser.id, uid, force, r => {
                                const cid = Number(r.client_product_id);
                                const prodId = Number.isFinite(cid) && String(cid) === r.client_product_id ? cid : r.client_product_id;
                                const unpacked = unpackSerialAndBarcode(r.serial_no, r.barcode || '');
                                return Object.assign({}, (r.extra && typeof r.extra === 'object') ? r.extra : {}, {
                                    id: prodId, name: r.name || 'Item', category: r.category || '', brand: r.brand || '',
                                    serialNo: unpacked.serialNo, barcode: String(r.barcode || unpacked.barcode || '').trim(),
                                    grade: r.grade || '', buy: Number(r.buy_price ?? 0), sell: Number(r.sell_price ?? 0),
                                    normalRate: Number(r.normal_price ?? r.sell_price ?? 0), dealerRate: Number(r.dealer_price ?? 0),
                                    wholesaleRate: Number(r.wholesale_price ?? 0), agentRate: Number(r.agent_price ?? 0),
                                    ratePerKg: Number(r.price_per_kg ?? 0), stock: Number(r.stock ?? 0), unit: r.unit || 'pcs',
                                    expiry: r.expiry || '', image: r.image_url || '', updatedAt: r.updated_at || ''
                                });
                            })
                            : window.vbkAllInv(client, authUser.id)
                    ]);
                    if ((invRes.error || (invRes.ok === false)) || window.__v178BulkBusy || window.__v156ClearInProgress) return false;
                    const uRow = uRes && uRes.data;
                    if (uRow) {
                        if (typeof uRow.vteam_allow === 'boolean') currentUser.vteam_allow = uRow.vteam_allow;
                        if (typeof uRow.vteam_multibranch_connect === 'boolean') currentUser.vteam_multibranch_connect = uRow.vteam_multibranch_connect;
                        if (uRow.vteam_sub_id_limit != null) currentUser.vteam_sub_id_limit = Math.max(0, Math.min(4, Number(uRow.vteam_sub_id_limit)));
                        if (uRow.vteam_total_capacity != null) currentUser.vteam_total_capacity = Math.max(0, Math.min(4, Number(uRow.vteam_total_capacity)));
                        if (uRow.vteam_code) {
                            currentUser.vteam_code = String(uRow.vteam_code).toUpperCase().trim();
                            try { localStorage.setItem('vbk_vteam_code_' + uid, currentUser.vteam_code); } catch (_) {}
                        }
                        if (typeof window.vbkSetVTeamAccess === 'function' && typeof uRow.vteam_allow === 'boolean') {
                            window.vbkSetVTeamAccess(Boolean(uRow.vteam_allow), uid);
                        }
                    }
                    const ad = (uRow && uRow.app_data && typeof uRow.app_data === 'object') ? uRow.app_data : {};
                    const srvClr = Math.max(
                        uRow && uRow.stocks_cleared_at ? (Date.parse(uRow.stocks_cleared_at) || 0) : 0,
                        Number(ad.stocksClearedAt || 0),
                        Number(localStorage.getItem('vbk_stocks_cleared_at_' + uid) || 0)
                    );
                    if (srvClr > 0) {
                        currentUser.stocksClearedAt = srvClr;
                        try { localStorage.setItem('vbk_stocks_cleared_at_' + uid, String(srvClr)); } catch (_) {}
                    }
                    const tomb = Object.assign({}, window.__v156Tomb || {}, (ad.stockTombstones && typeof ad.stockTombstones === 'object') ? ad.stockTombstones : {});
                    const next = [];
                    const staleIds = [];
                    const rawOrMapped = Array.isArray(invRes.items) ? invRes.items : (invRes.data || []);
                    rawOrMapped.forEach(entry => {
                        const item = entry && entry.client_product_id ? (() => {
                            const cid = Number(entry.client_product_id);
                            const prodId = Number.isFinite(cid) && String(cid) === entry.client_product_id ? cid : entry.client_product_id;
                            const unpacked = unpackSerialAndBarcode(entry.serial_no, entry.barcode || '');
                            return Object.assign({}, (entry.extra && typeof entry.extra === 'object') ? entry.extra : {}, {
                                id: prodId, name: entry.name || 'Item', category: entry.category || '', brand: entry.brand || '',
                                serialNo: unpacked.serialNo, barcode: String(entry.barcode || unpacked.barcode || '').trim(),
                                grade: entry.grade || '', buy: Number(entry.buy_price ?? 0), sell: Number(entry.sell_price ?? 0),
                                normalRate: Number(entry.normal_price ?? entry.sell_price ?? 0), dealerRate: Number(entry.dealer_price ?? 0),
                                wholesaleRate: Number(entry.wholesale_price ?? 0), agentRate: Number(entry.agent_price ?? 0),
                                ratePerKg: Number(entry.price_per_kg ?? 0), stock: Number(entry.stock ?? 0), unit: entry.unit || 'pcs',
                                expiry: entry.expiry || '', image: entry.image_url || '', updatedAt: entry.updated_at || ''
                            });
                        })() : entry;
                        if (window.vbkIsTombstonedProduct && window.vbkIsTombstonedProduct(item, tomb, srvClr)) {
                            staleIds.push(String(item.id));
                            return;
                        }
                        next.push(item);
                    });
                    if (staleIds.length && typeof window.vbkDeleteCloudIdsBatch === 'function') {
                        window.vbkDeleteCloudIdsBatch(staleIds, uid).catch(() => {});
                    }
                    let finalList = next;
                    if (window.__v138Test && typeof window.__v138Test.dedupe === 'function') {
                        const dd = window.__v138Test.dedupe(next);
                        if (dd && dd.removed > 0 && Array.isArray(dd.list)) {
                            finalList = dd.list;
                            if (Array.isArray(dd.removedIds) && dd.removedIds.length && typeof window.vbkDeleteCloudIdsBatch === 'function') {
                                window.vbkDeleteCloudIdsBatch(dd.removedIds, uid).catch(() => {});
                            }
                        }
                    }
                    currentUser.products = finalList;
                    if (window.__v153SyncExactCount) window.__v153SyncExactCount(finalList.length);
                    try { if (typeof window.renderProStocks === 'function') window.renderProStocks(); } catch (_) {}
                    try { if (typeof window.renderSimpleAllStocks === 'function') window.renderSimpleAllStocks(); } catch (_) {}
                    return true;
                } catch (_) { return false; }
            }
            async function upsertProductBarcodeToSupabase(productObj) {
                if (!productObj || !window.currentUser) return { ok: false, error: new Error('No active user or product') };
                const client = await getClient();
                const authUser = await getAuthUser();
                if (!client || !authUser) {
                    return { ok: false, error: new Error('Your session has expired. Please sign in again.') };
                }
                const pid = String(productObj.id != null ? productObj.id : vbkStableProductId(productObj));
                const cleanBarcode = String(productObj.barcode || '').trim();
                const row = {
                    user_id: authUser.id,
                    client_product_id: pid,
                    name: String(productObj.name || 'Item'),
                    category: productObj.category || 'Other',
                    brand: productObj.brand || '',
                    serial_no: packSerialAndBarcode(productObj.serialNo, cleanBarcode),
                    barcode: cleanBarcode,
                    grade: productObj.grade || '',
                    buy_price: toNum(productObj.buy, 0),
                    sell_price: toNum(productObj.sell, 0),
                    price_per_kg: toNum(productObj.ratePerKg != null && Number(productObj.ratePerKg) > 0 ? productObj.ratePerKg : (String(productObj.unit || '').toLowerCase() === 'kg' ? productObj.sell : 0), 0),
                    stock: toNum(productObj.stock, 0),
                    unit: productObj.unit || 'pc',
                    expiry: productObj.expiry || '',
                    image_url: safeImageUrl(productObj.image),
                    updated_at: new Date().toISOString()
                };
                try {
                    const { error } = await upsertInventoryRows(client, [row]);
                    if (error) {
                        console.error('[VBK Supabase] Product barcode upsert error:', error);
                        return { ok: false, error };
                    }
                    try { syncUserToCloud(currentUser); } catch (_) { }
                    return { ok: true, barcode: cleanBarcode };
                } catch (err) {
                    console.error('[VBK Supabase] Product barcode save exception:', err);
                    return { ok: false, error: err };
                }
            }

            /* Hangfix: in-flight coalescing + dirty-only pushes. Previously every
               25s tick re-upserted all 1590 inventory rows (fresh updated_at),
               and realtime echoed each row back into O(n) handlers. */
            let _syncInFlight = null, _syncAgain = false, _syncAgainOpts = null;
            const _lastPushedInv = new Map(), _lastPushedSale = new Map();
            let _lastUserPayloadSig = '';
            function _rowSig(row) { const c = Object.assign({}, row); delete c.updated_at; return JSON.stringify(c); }
            async function syncUserToCloud(userObj, opts = {}) {
                if (_syncInFlight) { _syncAgain = true; _syncAgainOpts = opts; return _syncInFlight; }
                _syncInFlight = (async () => {
                    let res;
                    do { _syncAgain = false; res = await syncUserToCloudOnce(userObj, opts); opts = _syncAgainOpts || {}; }
                    while (_syncAgain);
                    return res;
                })().finally(() => { _syncInFlight = null; });
                return _syncInFlight;
            }
            async function syncUserToCloudOnce(userObj, opts = {}) {
                if (!userObj || !userObj.uniqueId) return { ok: false };
                try {
                    const empRaw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('vbk_emp_temp_session_v46') : '';
                    if (empRaw) {
                        const empSess = JSON.parse(empRaw);
                        if (empSess && empSess.token && !opts.isSignup && !opts.isLogin) {
                            const empRes = await specialAccessSyncStore(empSess.token, userObj.products || [], userObj.sales || []);
                            if (empRes && empRes.expired && typeof window.handleExpiredSpecialAccessToken === 'function') {
                                window.handleExpiredSpecialAccessToken();
                                return { ok: false, expired: true };
                            }
                            return empRes && empRes.ok ? { ok: true, employeeScoped: true } : { ok: false, error: empRes?.error };
                        }
                    }
                } catch (_) { }
                if (!navigator.onLine) {
                    userObj.pendingCloudSync = true;
                    if (typeof saveUsers === 'function') saveUsers();
                    if (typeof refreshOfflineSyncBanner === 'function') refreshOfflineSyncBanner();
                    return { ok: false, offline: true };
                }
                const client = await getClient();
                if (!client) return { ok: false };
                const authUser = opts.authUser || await getAuthUser();
                if (!authUser) return { ok: false };

                const uid = userObj.uniqueId;

                try {
                    const userPayload = {
                        id: authUser.id,
                        unique_id: uid,
                        name: userObj.name || uid,
                        phone: userObj.phone || '',
                        shop_name: userObj.shopName || '',
                        display_name: userObj.displayName || '',
                        store_category: userObj.storeCategory || 'Retail Shop',
                        state: userObj.state || 'Tamil Nadu',
                        district: userObj.district || '',
                        city: userObj.city || '',
                        gmail: userObj.gmail || '',
                        lang: userObj.lang || 'en-IN',
                        wallet_balance: Number(userObj.walletBalance || 0),
                        updated_at: new Date().toISOString(),
                        app_data: buildAppDataSnapshot(userObj)
                    };
                    if (opts.isSignup) {
                        userPayload.status = 'pending';
                        userPayload.role = opts.role || 'merchant';
                        userPayload.access_type = 'trial';
                        userPayload.trial_expires_at = null;
                        userPayload.session_version = 1;
                        userPayload.deactivated = false;
                        userPayload.disabled = false;
                        userPayload.vteam_allow = false;
                        userPayload.vteam_multibranch_connect = false;
                        userPayload.vteam_sub_id_limit = 4;
                        userPayload.vteam_total_capacity = 4;
                    } else if (opts.role) {
                        userPayload.role = opts.role;
                    }
                    if (opts.isLogin) userPayload.last_login = new Date().toISOString();

                    let userRow = null;
                    let userErr = null;
                    const _payloadSig = _rowSig(userPayload);
                    const _skipUserRow = !opts.isSignup && !opts.isLogin && !opts.role && _payloadSig === _lastUserPayloadSig;
                    if (_skipUserRow) {
                        userRow = { id: authUser.id };
                    } else if (opts.isSignup) {
                        /* v167 guarantee: Auth create aana vbk_users request kandippa save + verify.
                           Insert -> own row verify -> fail-na upsert retry (3 attempts). */
                        const verifyOwnRow = async () => {
                            try {
                                const v = await client.from('vbk_users')
                                    .select('id, unique_id, status')
                                    .eq('id', authUser.id)
                                    .maybeSingle();
                                return (!v.error && v.data) ? v.data : null;
                            } catch (_) { return null; }
                        };
                        userRow = await verifyOwnRow();
                        for (let attempt = 0; !userRow && attempt < 3; attempt++) {
                            if (attempt > 0) await new Promise(r => setTimeout(r, 500 * attempt));
                            const writeRes = attempt === 0
                                ? await client.from('vbk_users').insert(userPayload)
                                : await client.from('vbk_users').upsert(userPayload, { onConflict: 'id' });
                            userErr = writeRes.error || null;
                            userRow = await verifyOwnRow();
                            if (userRow) { userErr = null; break; }
                            const em = String(userErr?.message || '').toLowerCase();
                            const isDup = em.includes('duplicate') || em.includes('unique') || String(userErr?.code || '') === '23505';
                            if (isDup && attempt >= 1) break; /* vera account-oda ID: retry waste */
                            if (userErr) console.error('[VBK] Signup request save attempt ' + (attempt + 1) + ' failed:', userErr);
                        }
                        if (!userRow && !userErr) userErr = new Error('Request could not be saved. Please try again.');
                    } else {
                        const upRes = await client
                            .from('vbk_users')
                            .upsert(userPayload, { onConflict: 'id' })
                            .select()
                            .maybeSingle();
                        userRow = upRes.data;
                        userErr = upRes.error;
                    }

                    if (userErr) {
                        console.error('[VBK Supabase] vbk_users write error:', userErr);
                        return { ok: false, error: userErr };
                    }
                    if (!_skipUserRow) _lastUserPayloadSig = _payloadSig;

                    // Pending signup accounts are blocked by active-only RLS on secondary tables until Admin approval
                    if (opts.isSignup) {
                        return { ok: true, data: userRow };
                    }

                    const { error: metaErr } = await client
                        .from('vbk_app_meta')
                        .upsert({
                            user_id: authUser.id,
                            app_name: userObj.shopName || 'V Store',
                            language: userObj.lang || 'en-IN',
                            updated_at: new Date().toISOString()
                        }, { onConflict: 'user_id' });
                    if (metaErr) console.warn('[VBK Supabase] vbk_app_meta sync warning:', metaErr.message);

                    const { error: dealerErr } = await client
                        .from('vbk_dealers')
                        .upsert({
                            user_id: authUser.id,
                            unique_id: uid,
                            name: userObj.shopName || userObj.name || uid,
                            contact_person: userObj.name || '',
                            phone: userObj.phone || '',
                            email: userObj.gmail || '',
                            district: userObj.district || '',
                            state: userObj.state || '',
                            updated_at: new Date().toISOString()
                        }, { onConflict: 'user_id' });
                    if (dealerErr) console.warn('[VBK Supabase] vbk_dealers sync warning:', dealerErr.message);

                    const _syncClearGen = window.__v179ClearGen || 0;
                    const _syncPendClr = uid ? Number(localStorage.getItem('vbk_pending_clear_cloud_' + uid) || 0) : 0;
                    const products = (Array.isArray(userObj.products) ? userObj.products : []).filter(p => p && (!window.__v179IsProductBlocked || !window.__v179IsProductBlocked(p, uid)));
                    if (_syncPendClr > 0) {
                        await window.__v179ExecuteCloudClear(client, authUser.id, uid).catch(() => {});
                    }
                    const _liveProducts = (Array.isArray(userObj.products) ? userObj.products : [])
                        .filter(p => p && (!window.__v179IsProductBlocked || !window.__v179IsProductBlocked(p, uid)));
                    if (_liveProducts.length > 0 && !opts.skipInventory && !window.__v156ClearInProgress && (window.__v179ClearGen || 0) === _syncClearGen) {
                        const invMap = new Map();
                        _liveProducts.forEach((p, idx) => {
                            if (!p) return;
                            const pid = String(p.id != null ? p.id : vbkStableProductId(p));
                            invMap.set(pid, {
                                user_id: authUser.id,
                                client_product_id: pid,
                                name: String(p.name || 'Item'),
                                category: p.category || 'Other',
                                brand: p.brand || '',
                                serial_no: packSerialAndBarcode(p.serialNo, p.barcode),
                                barcode: String(p.barcode || '').trim(),
                                grade: p.grade || '',
                                buy_price: toNum(p.buy, 0),
                                sell_price: toNum(p.sell, 0),
                                price_per_kg: toNum(p.ratePerKg != null && Number(p.ratePerKg) > 0 ? p.ratePerKg : (String(p.unit || '').toLowerCase() === 'kg' ? p.sell : 0), 0),
                                stock: toNum(p.stock, 0),
                                unit: p.unit || 'pc',
                                expiry: p.expiry || '',
                                image_url: safeImageUrl(p.image),
                                updated_at: new Date().toISOString()
                            });
                        });
                        const invRows = Array.from(invMap.values());
                        const _dirtyInv = opts.forceFullSync ? invRows
                            : invRows.filter(r => _lastPushedInv.get(uid + '|' + r.client_product_id) !== _rowSig(r));
                        if (_dirtyInv.length) {
                            const { error: invErr } = await upsertInventoryRows(client, _dirtyInv, _syncClearGen);
                            if (invErr) {
                                console.error('[VBK Supabase] vbk_inventory upsert error:', invErr);
                            } else {
                                _dirtyInv.forEach(r => _lastPushedInv.set(uid + '|' + r.client_product_id, _rowSig(r)));
                            }
                        }
                    }

                    const sales = Array.isArray(userObj.sales) ? userObj.sales.slice() : [];
                    if (sales.length > 0) {
                        const saleMap = new Map();
                        sales.forEach((s, idx) => {
                            if (!s) return;
                            const sid = String(s.id != null ? s.id : `sale-${idx}`);
                            saleMap.set(sid, {
                                user_id: authUser.id,
                                client_sale_id: sid,
                                total: toNum(s.total, 0),
                                profit: toNum(s.profit, 0),
                                extra_charge: toNum(s.extra, 0),
                                payment_mode: s.mode || 'Cash',
                                items: window.vbkVtPack(s),
                                sale_ts: s.ts ? toNum(s.ts, null) : null,
                                sale_time: s.time || ''
                            });
                        });
                        const saleRows = Array.from(saleMap.values());
                        const _dirtySales = opts.forceFullSync ? saleRows
                            : saleRows.filter(r => _lastPushedSale.get(uid + '|' + r.client_sale_id) !== _rowSig(r));
                        if (_dirtySales.length) {
                            const { error: saleErr } = await client
                                .from('vbk_sales')
                                .upsert(_dirtySales, { onConflict: 'user_id,client_sale_id' });
                            if (saleErr) {
                                console.error('[VBK Supabase] vbk_sales upsert error:', saleErr);
                            } else {
                                _dirtySales.forEach(r => _lastPushedSale.set(uid + '|' + r.client_sale_id, _rowSig(r)));
                            }
                        }
                    }

                    userObj.pendingCloudSync = false;
                    if (typeof saveUsers === 'function') saveUsers();
                    if (typeof refreshOfflineSyncBanner === 'function') refreshOfflineSyncBanner();
                    return { ok: true, data: userRow };
                } catch (err) {
                    console.error('[VBK Supabase] syncUserToCloud error:', err);
                    userObj.pendingCloudSync = true;
                    if (typeof saveUsers === 'function') saveUsers();
                    if (typeof refreshOfflineSyncBanner === 'function') refreshOfflineSyncBanner();
                    return { ok: false, error: err };
                }
            }

            function scheduleUserSync() {
                if (_applyingRemote || !currentUser || !currentUser.uniqueId) return;
                if (!navigator.onLine) {
                    currentUser.pendingCloudSync = true;
                    if (typeof saveUsers === 'function') saveUsers();
                    if (typeof refreshOfflineSyncBanner === 'function') refreshOfflineSyncBanner();
                    return;
                }
                clearTimeout(_syncTimer);
                _syncTimer = setTimeout(() => {
                    syncUserToCloud(currentUser).catch(err => console.error('[VBK Supabase] background sync error:', err));
                }, 350);
            }

            async function flushUserSync() {
                clearTimeout(_syncTimer);
                if (!currentUser || !currentUser.uniqueId) return;
                return syncUserToCloud(currentUser);
            }

            function queuePendingDeleteId(productId) {
                if (!currentUser || productId == null) return;
                const pid = String(productId);
                currentUser.pendingDeletedProductIds = Array.isArray(currentUser.pendingDeletedProductIds)
                    ? currentUser.pendingDeletedProductIds : [];
                if (!currentUser.pendingDeletedProductIds.includes(pid)) {
                    currentUser.pendingDeletedProductIds.push(pid);
                }
                currentUser.pendingCloudSync = true;
                if (typeof saveUsers === 'function') saveUsers();
                if (typeof refreshOfflineSyncBanner === 'function') refreshOfflineSyncBanner();
            }

            async function vbkDeleteCloudIdsBatch(ids, targetUid) {
                const cleanIds = Array.from(new Set((Array.isArray(ids) ? ids : []).map(x => String(x == null ? '' : x)).filter(Boolean)));
                if (!cleanIds.length) return { ok: true, deleted: 0, remaining: [] };
                if (!navigator.onLine) return { ok: false, offline: true, deleted: 0, remaining: cleanIds };
                try {
                    const client = await getClient();
                    const authUser = await getAuthUser();
                    if (!client || !authUser) return { ok: false, deleted: 0, remaining: cleanIds };
                    let deleted = 0;
                    const failed = [];
                    for (let i = 0; i < cleanIds.length; i += 120) {
                        const chunk = cleanIds.slice(i, i + 120);
                        const { error } = await client
                            .from('vbk_inventory')
                            .delete()
                            .eq('user_id', authUser.id)
                            .in('client_product_id', chunk);
                        if (error) {
                            console.warn('[VBK Supabase] batch delete chunk failed:', error.message);
                            failed.push(...chunk);
                        } else {
                            /* Verify: RLS can silently delete 0 rows with no error */
                            const chk = await client.from('vbk_inventory')
                                .select('client_product_id')
                                .eq('user_id', authUser.id)
                                .in('client_product_id', chunk);
                            const remaining = (!chk.error && Array.isArray(chk.data))
                                ? chk.data.map(r => String(r.client_product_id)) : [];
                            if (remaining.length) {
                                console.warn('[VBK Supabase] batch delete left rows (RLS?):', remaining.length);
                                failed.push(...remaining);
                                deleted += chunk.length - remaining.length;
                            } else {
                                deleted += chunk.length;
                            }
                        }
                    }
                    /* Keep pendingDeletedProductIds as tombstones even after cloud
                       delete succeeds: clearing them lets canonical caches resurrect
                       and re-upload deleted products. IDs are unique per product,
                       so retaining them only blocks resurrection of that exact ID. */
                    return { ok: failed.length === 0, deleted, remaining: failed };
                } catch (err) {
                    return { ok: false, error: err, deleted: 0, remaining: cleanIds };
                }
            }
            window.vbkDeleteCloudIdsBatch = vbkDeleteCloudIdsBatch;

            async function deleteInventoryItem(productId) {
                if (!navigator.onLine) {
                    queuePendingDeleteId(productId);
                    return { ok: false, offline: true };
                }
                try {
                    const client = await getClient();
                    const authUser = await getAuthUser();
                    if (!client || !authUser) {
                        queuePendingDeleteId(productId);
                        return { ok: false };
                    }
                    const { error } = await client
                        .from('vbk_inventory')
                        .delete()
                        .eq('user_id', authUser.id)
                        .eq('client_product_id', String(productId));
                    if (!error) {
                        const chk = await client.from('vbk_inventory')
                            .select('client_product_id')
                            .eq('user_id', authUser.id)
                            .eq('client_product_id', String(productId));
                        if (!chk.error && Array.isArray(chk.data) && chk.data.length) {
                            console.error('[VBK Supabase] deleteInventoryItem row still present (RLS?)');
                            queuePendingDeleteId(productId);
                            return { ok: false, error: new Error('Delete did not persist on server') };
                        }
                    }
                    if (error) {
                        console.error('[VBK Supabase] deleteInventoryItem error:', error);
                        queuePendingDeleteId(productId);
                        return { ok: false, error };
                    }
                    return { ok: true };
                } catch (err) {
                    console.error('[VBK Supabase] deleteInventoryItem exception:', err);
                    queuePendingDeleteId(productId);
                    return { ok: false, error: err };
                }
            }

            async function upsertB2BPost(post, source) {
                if (!post || !post.id) return;
                try {
                    const client = await getClient();
                    const authUser = await getAuthUser();
                    if (!client || !authUser) return;
                    const { error } = await client
                        .from('vbk_b2b_posts')
                        .upsert({
                            user_id: authUser.id,
                            client_post_id: String(post.id),
                            source: source || 'Dealers Wholesale',
                            seller_unique_id: post.sellerId || '',
                            dealer_name: post.dealerName || post.sellerId || '',
                            title: post.name || '',
                            category: post.category || 'Other',
                            description: post.notes || '',
                            price: Number(post.price || 0),
                            unit: post.unit || '',
                            district: post.district || '',
                            grade: post.grade || '',
                            offer_ends: post.offerEnds || '',
                            image_url: post.imageUrl || post.image || '',
                            moq: Math.max(1, Number(post.moq || 1)),
                            stock_qty: Math.max(0, Number(post.stockQty ?? post.stock ?? 0)),
                            specs: post.dealerPhone
                                ? `${post.specs || ''}\n[[VBK_DLR_PH:${encodeURIComponent(post.dealerPhone)}]]`.trim()
                                : (post.specs || ''),
                            posted_at: post.postedAt || '',
                            updated_at: new Date().toISOString()
                        }, { onConflict: 'client_post_id' });
                    if (error) console.error('[VBK Supabase] upsertB2BPost error:', error);
                } catch (err) {
                    console.error('[VBK Supabase] upsertB2BPost exception:', err);
                }
            }

            async function deleteB2BPost(postId) {
                if (!postId) return;
                try {
                    const client = await getClient();
                    const authUser = await getAuthUser();
                    if (!client || !authUser) return;
                    const { error } = await client
                        .from('vbk_b2b_posts')
                        .delete()
                        .eq('user_id', authUser.id)
                        .eq('client_post_id', String(postId));
                    if (error) console.error('[VBK Supabase] deleteB2BPost error:', error);
                } catch (err) {
                    console.error('[VBK Supabase] deleteB2BPost exception:', err);
                }
            }

            async function upsertB2BOrder(order) {
                if (!order || !order.ticketId) return;
                try {
                    const client = await getClient();
                    const authUser = await getAuthUser();
                    if (!client || !authUser) return;
                    const { error } = await client
                        .from('vbk_b2b_orders')
                        .upsert({
                            user_id: authUser.id,
                            order_number: String(order.ticketId),
                            source: order.source || '',
                            seller_unique_id: order.sellerId || '',
                            buyer_unique_id: order.buyerId || '',
                            product_name: order.productName || '',
                            qty: Number(order.qty || 1),
                            total_amount: Number(order.total || 0),
                            payment_method: (order.buyerPhone || order.deliveryDetails || order.buyerName || order.dealerPhone)
                                ? `${order.paymentMethod || ''}||META||${JSON.stringify({ bn: order.buyerName || '', bp: order.buyerPhone || '', ba: order.deliveryAddress || order.deliveryDetails || '', bl: order.deliveryLocation || '', dn: order.dealerName || '', dp: order.dealerPhone || '' })}`
                                : (order.paymentMethod || ''),
                            status: order.status || 'Order Requested',
                            courier_name: order.courierName || '',
                            tracking_number: order.trackingNumber || '',
                            tracking_url: order.trackingUrl || '',
                            admin_response: order.adminResponse || '',
                            buyer_message: order.buyerMessage || '',
                            order_time: order.time || '',
                            updated_at: new Date().toISOString()
                        }, { onConflict: 'order_number' });
                    if (error) console.error('[VBK Supabase] upsertB2BOrder error:', error);
                } catch (err) {
                    console.error('[VBK Supabase] upsertB2BOrder exception:', err);
                }
            }

            async function updateB2BOrderStatus(ticketId, status, extra = {}) {
                if (!ticketId) return;
                try {
                    const client = await getClient();
                    const authUser = await getAuthUser();
                    if (!client || !authUser) return;
                    const patch = { updated_at: new Date().toISOString() };
                    if (status !== undefined && status !== null) patch.status = status;
                    if (extra.courierName !== undefined) patch.courier_name = extra.courierName;
                    if (extra.trackingNumber !== undefined) patch.tracking_number = extra.trackingNumber;
                    if (extra.trackingUrl !== undefined) patch.tracking_url = extra.trackingUrl;
                    if (extra.adminResponse !== undefined) patch.admin_response = extra.adminResponse;
                    if (extra.buyerMessage !== undefined) patch.buyer_message = extra.buyerMessage;
                    const { error } = await client
                        .from('vbk_b2b_orders')
                        .update(patch)
                        .eq('order_number', String(ticketId));
                    if (error) console.error('[VBK Supabase] updateB2BOrderStatus error:', error);
                } catch (err) {
                    console.error('[VBK Supabase] updateB2BOrderStatus exception:', err);
                }
            }

            async function sendB2BOrderMessage(ticketId, buyerMessage) {
                return updateB2BOrderStatus(ticketId, undefined, { buyerMessage: String(buyerMessage || '').trim() });
            }

            async function sendNotification(notif) {
                if (!notif || !notif.title) return { ok: false, error: new Error('Notification details missing') };
                try {
                    const client = await getClient();
                    const authUser = await getAuthUser();
                    if (!client || !authUser) return { ok: false, error: new Error('No active session') };
                    const baseNotif = {
                        target_unique_id: notif.targetUniqueId || '',
                        type: notif.type || 'info',
                        title: notif.title,
                        body: notif.body || '',
                        ref_id: notif.refId || ''
                    };
                    const variants = [
                        Object.assign({ user_id: notif.userId || null, actor_id: authUser.id }, baseNotif),
                        Object.assign({ user_id: authUser.id, actor_id: authUser.id }, baseNotif),
                        Object.assign({ user_id: authUser.id }, baseNotif),
                        Object.assign({}, baseNotif)
                    ];
                    let lastErr = null;
                    for (const payload of variants) {
                        const { error } = await client.from('vbk_notifications').insert(payload);
                        if (!error) return { ok: true };
                        lastErr = error;
                        console.error('[VBK] sendNotification attempt failed:', error);
                    }
                    return { ok: false, error: lastErr };
                } catch (err) {
                    console.error('[VBK Supabase] sendNotification exception:', err);
                    return { ok: false, error: err };
                }
            }

            async function markNotificationsRead() {
                try {
                    const client = await getClient();
                    const authUser = await getAuthUser();
                    if (!client || !authUser) return;
                    const unreadIds = (window.vbkCloudNotifications || []).filter(n => !n.is_read && n.id).map(n => n.id);
                    if (!unreadIds.length) return;
                    const { error } = await client
                        .from('vbk_notifications')
                        .update({ is_read: true })
                        .in('id', unreadIds);
                    if (error) console.warn('[VBK Supabase] markNotificationsRead warning:', error.message);
                    else {
                        window.vbkCloudNotifications.forEach(n => { n.is_read = true; });
                        updateNotificationDots();
                    }
                } catch (err) {
                    console.error('[VBK Supabase] markNotificationsRead error:', err);
                }
            }


            async function compressImageForStorage(file, category) {
                try {
                    if (!file || !String(file.type || '').startsWith('image/') || /gif|svg/.test(file.type)) return file;
                    const maxDim = /product/.test(category || '') ? 640 : (category === 'chat' ? 1280 : 1600);
                    let source = null, width = 0, height = 0, objectUrl = '';
                    if (window.createImageBitmap) {
                        source = await createImageBitmap(file).catch(() => null);
                        if (source) { width = source.width; height = source.height; }
                    }
                    if (!source) {
                        objectUrl = URL.createObjectURL(file);
                        source = await new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = objectUrl; });
                        width = source.naturalWidth; height = source.naturalHeight;
                    }
                    const scale = Math.min(1, maxDim / Math.max(width || 1, height || 1));
                    if (scale >= 1 && file.size < 300000) { if (objectUrl) URL.revokeObjectURL(objectUrl); return file; }
                    const canvas = document.createElement('canvas');
                    canvas.width = Math.max(1, Math.round(width * scale));
                    canvas.height = Math.max(1, Math.round(height * scale));
                    const ctx2d = canvas.getContext('2d');
                    ctx2d.fillStyle = '#ffffff'; // white bg so transparent PNGs don't turn black as JPEG
                    ctx2d.fillRect(0, 0, canvas.width, canvas.height);
                    ctx2d.drawImage(source, 0, 0, canvas.width, canvas.height);
                    if (objectUrl) URL.revokeObjectURL(objectUrl);
                    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.8));
                    if (blob && blob.size < file.size) {
                        const name = String(file.name || 'image').replace(/\.[^.]+$/, '') + '.jpg';
                        return new File([blob], name, { type: 'image/jpeg' });
                    }
                    return file;
                } catch (_) { return file; }
            }

            async function uploadFileToStorage(file, category = 'general') {
                if (!file) return { error: new Error('No file provided') };
                try {
                    const client = await getClient();
                    const authUser = await getAuthUser();
                    if (!client || !authUser) {
                        return { error: new Error('Please sign in again to save this file.') };
                    }
                    if (String(file.type || '').startsWith('video/') && file.size > 10 * 1024 * 1024) {
                        return { error: new Error('Video is too large. Please choose a video under 10 MB.') };
                    }
                    const uploadFile = await compressImageForStorage(file, category);
                    const rawName = String(uploadFile.name || 'file').replace(/[^a-zA-Z0-9._-]/g, '_');
                    const safeFolder = String(category || 'general').replace(/[^a-zA-Z0-9_-]/g, '_');
                    const storagePath = `${authUser.id}/${safeFolder}/${Date.now()}_${rawName}`;

                    // Private categories go to the private bucket with signed URLs.
                    const PRIVATE_CATS = ['secret_vault', 'photo_vault', 'bank_qr', 'stock_bills', 'chat'];
                    let bucketId = PRIVATE_CATS.includes(safeFolder) ? 'vbk-private' : 'vbk-media';
                    let upErr = null;
                    ({ error: upErr } = await client.storage
                        .from(bucketId)
                        .upload(storagePath, uploadFile, {
                            cacheControl: bucketId === 'vbk-private' ? '3600' : '31536000',
                            upsert: true,
                            contentType: uploadFile.type || undefined
                        }));
                    if (upErr) {
                        console.error('[VBK Supabase] Storage upload error:', upErr);
                        // Private categories must NEVER silently land in the public bucket.
                        if (bucketId === 'vbk-private') {
                            return { error: new Error('Private vault upload failed (' + (upErr.message || 'storage error') + '). File was NOT saved to public storage. Please try again.') };
                        }
                        return { error: upErr };
                    }

                    let publicUrl = '';
                    if (bucketId === 'vbk-private') {
                        const { data: signed, error: signErr } = await client.storage.from(bucketId).createSignedUrl(storagePath, 31536000);
                        publicUrl = signed?.signedUrl || '';
                        if (!publicUrl) {
                            return { error: new Error('Private vault file uploaded but a secure viewing link could not be created' + (signErr && signErr.message ? ' (' + signErr.message + ')' : '') + '. Please try again.'), storagePath, bucketId };
                        }
                    } else {
                        const { data: pubData } = client.storage.from(bucketId).getPublicUrl(storagePath);
                        publicUrl = pubData?.publicUrl || '';
                    }

                    const { error: metaErr } = await client.from('vbk_files').upsert({
                        user_id: authUser.id,
                        bucket_id: bucketId,
                        storage_path: storagePath,
                        file_name: uploadFile.name || rawName,
                        mime_type: uploadFile.type || '',
                        size_bytes: Number(uploadFile.size || 0),
                        category: safeFolder,
                        public_url: publicUrl
                    }, { onConflict: 'storage_path' });
                    if (metaErr) console.warn('[VBK Supabase] vbk_files record warning:', metaErr.message);

                    console.info('[VBK Supabase] File stored in Supabase Storage:', storagePath);
                    return { publicUrl, storagePath, bucketId };
                } catch (err) {
                    console.error('[VBK Supabase] uploadFileToStorage exception:', err);
                    return { error: err };
                }
            }

            // Expiry (ms) of a Supabase signed URL token, or 0 if not a signed URL.
            function signedUrlExpiryMs(url) {
                try {
                    const m = String(url || '').match(/[?&]token=([^&]+)/);
                    if (!m) return 0;
                    const part = decodeURIComponent(m[1]).split('.')[1];
                    if (!part) return 0;
                    const payload = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
                    return payload && payload.exp ? Number(payload.exp) * 1000 : 0;
                } catch (_) { return 0; }
            }
            // On view: if a stored private signed URL is expired / near expiry and the
            // storage path is known, mint a fresh signed URL. Returns the URL to show.
            async function refreshSignedUrl(storagePath, currentUrl) {
                const url = String(currentUrl || '');
                if (!storagePath) return url;
                const exp = signedUrlExpiryMs(url);
                const nearExpiry = !exp || exp - Date.now() < 7 * 24 * 60 * 60 * 1000;
                if (url && exp && !nearExpiry) return url;
                if (!url && !storagePath) return url;
                // Only refresh URLs that are (or were) private signed URLs, or missing.
                if (url && !exp && !/\/object\/sign\//.test(url)) return url;
                try {
                    const client = await getClient();
                    const authUser = await getAuthUser();
                    if (!client || !authUser) return url;
                    const { data: signed } = await client.storage.from('vbk-private').createSignedUrl(storagePath, 31536000);
                    return (signed && signed.signedUrl) || url;
                } catch (_) { return url; }
            }

            async function deleteStorageFile(storagePath) {
                if (!storagePath) return;
                try {
                    const client = await getClient();
                    const authUser = await getAuthUser();
                    if (!client || !authUser) return;
                    await client.storage.from('vbk-media').remove([storagePath]);
                    await client.storage.from('vbk-private').remove([storagePath]);
                    await client.from('vbk_files').delete().eq('user_id', authUser.id).eq('storage_path', storagePath);
                } catch (err) {
                    console.error('[VBK Supabase] deleteStorageFile error:', err);
                }
            }

            async function sendChatMessage(msg) {
                if (!msg) return;
                try {
                    const client = await getClient();
                    const authUser = await getAuthUser();
                    if (!client || !authUser) return;
                    const { error } = await client
                        .from('chat_messages')
                        .insert({
                            client_msg_id: String(msg.id),
                            sender_id: authUser.id,
                            receiver_id: null,
                            sender_unique_id: msg.fromId || '',
                            sender_name: msg.fromName || '',
                            channel: msg.tradeType || 'Chat',
                            message: msg.text || '',
                            media_url: msg.videoUrl || msg.imageUrl || null,
                            time_label: msg.time || ''
                        });
                    if (error) console.error('[VBK Supabase] sendChatMessage error:', error);
                } catch (err) {
                    console.error('[VBK Supabase] sendChatMessage exception:', err);
                }
            }

            function mapPostRow(r) {
                let rawSpecs = String(r.specs || '');
                let dlrPhone = '';
                const phMatch = rawSpecs.match(/\[\[VBK_DLR_PH:([^\]]+)\]\]/);
                if (phMatch) {
                    try { dlrPhone = decodeURIComponent(phMatch[1]); } catch (_) { dlrPhone = phMatch[1]; }
                    rawSpecs = rawSpecs.replace(phMatch[0], '').trim();
                }
                return {
                    id: r.client_post_id || String(r.id),
                    sellerId: r.seller_unique_id || 'VBK',
                    dealerName: r.dealer_name || r.seller_unique_id || '',
                    _dealerPhone: dlrPhone,
                    name: r.title || '',
                    category: r.category || 'Grocery',
                    price: Number(r.price || 0),
                    unit: r.unit || '',
                    district: r.district || '',
                    grade: r.grade || '',
                    offerEnds: r.offer_ends || '',
                    imageUrl: r.image_url || '',
                    moq: Math.max(1, Number(r.moq || 1)),
                    stockQty: Math.max(0, Number(r.stock_qty ?? r.stock ?? 100)),
                    specs: rawSpecs,
                    notes: r.description || '',
                    postedAt: r.posted_at || (r.created_at ? new Date(r.created_at).toLocaleString() : '')
                };
            }

            function mapOrderRow(r) {
                const rawPm = String(r.payment_method || '');
                let cleanPm = rawPm, parsedName = '', parsedPhone = '', parsedAddr = '', parsedLoc = '', parsedDlrName = '', parsedDlrPhone = '';
                const metaIdx = rawPm.indexOf('||META||');
                if (metaIdx >= 0) {
                    cleanPm = rawPm.slice(0, metaIdx).trim();
                    try {
                        const m = JSON.parse(rawPm.slice(metaIdx + 8));
                        parsedName = m.bn || '';
                        parsedPhone = m.bp || '';
                        parsedAddr = m.ba || '';
                        parsedLoc = m.bl || '';
                        parsedDlrName = m.dn || '';
                        parsedDlrPhone = m.dp || '';
                    } catch (_) { }
                } else {
                    const contactMatch = rawPm.match(/^(.*?)\s*•\s*📞\s*([^|]*)\s*\|\s*📍\s*(.*)$/);
                    if (contactMatch) {
                        cleanPm = (contactMatch[1] || '').trim();
                        parsedPhone = (contactMatch[2] || '').trim();
                        parsedAddr = (contactMatch[3] || '').trim();
                    }
                }
                return {
                    ticketId: r.order_number,
                    source: r.source || 'VBK Wholesale',
                    sellerId: r.seller_unique_id || '',
                    dealerName: parsedDlrName || '',
                    dealerPhone: parsedDlrPhone || '',
                    buyerId: r.buyer_unique_id || '',
                    buyerName: parsedName || '',
                    buyerPhone: parsedPhone,
                    deliveryAddress: parsedAddr,
                    deliveryLocation: parsedLoc,
                    deliveryDetails: [parsedAddr, parsedLoc].filter(Boolean).join(' • '),
                    intermediary: 'VBK_OFFICIAL',
                    productName: r.product_name || '',
                    qty: Number(r.qty || 1),
                    total: Number(r.total_amount || 0),
                    paymentMethod: cleanPm,
                    status: r.status || 'Order Requested',
                    courierName: r.courier_name || '',
                    trackingNumber: r.tracking_number || '',
                    trackingUrl: r.tracking_url || '',
                    adminResponse: r.admin_response || '',
                    buyerMessage: r.buyer_message || '',
                    time: r.order_time || (r.created_at ? new Date(r.created_at).toLocaleString() : '')
                };
            }

            function mapChatRow(r) {
                const media = r.media_url || '';
                const isVideo = /\.(mp4|webm|mov)(\?|$)/i.test(media) || String(r.message || '').includes('Shared video');
                return {
                    id: r.client_msg_id || r.id,
                    fromId: r.sender_unique_id || '',
                    fromName: r.sender_name || r.sender_unique_id || 'Shopkeeper',
                    toId: 'PUBLIC',
                    tradeType: r.channel || 'Chat',
                    text: r.message || '',
                    videoUrl: isVideo ? media : '',
                    imageUrl: (!isVideo && media) ? media : '',
                    time: r.time_label || (r.created_at ? new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '')
                };
            }

            let _vbkRefreshTimer = null;
            function refreshVisibleViews(immediate) {
                const run = () => {
                    try {
                        updateNotificationDots();
                        updateChatUnreadDot();
                        if (currentUser && !document.getElementById('mainApp')?.classList.contains('hidden')) renderAll();
                        if (!document.getElementById('officialPortalView')?.classList.contains('hidden')) renderOfficialPortal();
                        if (!document.getElementById('chatDrawer')?.classList.contains('hidden')) renderChatMessages();
                        if (!document.getElementById('myPostsManagerModal')?.classList.contains('hidden')) renderMyPostsManager();
                        if (!document.getElementById('identitySessionModal')?.classList.contains('hidden')) openIdentitySessionModal();
                    } catch (e) { }
                };
                if (immediate) {
                    clearTimeout(_vbkRefreshTimer);
                    _vbkRefreshTimer = null;
                    run();
                    return;
                }
                clearTimeout(_vbkRefreshTimer);
                _vbkRefreshTimer = setTimeout(run, 140);
            }

            async function hydrateFromSupabase(authUid, uid, localPwd, opts = {}) {
                const client = await getClient();
                if (!client || !authUid) return { ok: false };

                _applyingRemote = true;
                try {
                    if (uid && localStorage.getItem('vbk_pending_clear_cloud_' + uid)) {
                        await window.__v179ExecuteCloudClear(client, authUid, uid).catch(() => {});
                    }
                    const [userRes, invRes, salesRes, postsRes, ordersRes, chatsRes, notifRes] = await Promise.all([
                        client.from('vbk_users').select('*').eq('id', authUid).maybeSingle(),
                        window.vbkAllInv(client, authUid),
                        client.from('vbk_sales').select('*').eq('user_id', authUid).order('created_at', { ascending: false }).limit(200),
                        client.from('vbk_b2b_posts').select('*').order('created_at', { ascending: false }).limit(200),
                        client.from('vbk_b2b_orders').select('*').order('created_at', { ascending: false }).limit(200),
                        client.from('chat_messages').select('*').order('created_at', { ascending: false }).limit(200),
                        client.from('vbk_notifications').select('*').or('user_id.eq.' + authUid + ',target_unique_id.ilike."' + String(uid || '').replace(/[%_\\",()]/g, '') + '"').order('created_at', { ascending: false }).limit(50)
                    ]);

                    if (!userRes.error && !userRes.data && opts.enforceActive && currentUser) {
                        if (typeof window.forceReverifyLogout === 'function') {
                            await window.forceReverifyLogout('Re-verification Needed — Your session was ended or trial expired. Please contact Admin for approval.', 'revoked', uid);
                        }
                        return { ok: false, deletedOrMissing: true };
                    }

                    let hydratedResultUser = null;
                    if (userRes.data) {
                        const row = userRes.data;
                        const targetUid = row.unique_id || uid;
                        const appData = (row.app_data && typeof row.app_data === 'object') ? row.app_data : {};
                        const existingLocal = usersDb[targetUid] || {};
                        const rawStatus = String(row.status || (row.disabled || row.deactivated ? 'disabled' : 'pending')).toLowerCase();
                        const rawRole = resolvePortalRole({ role: row.role, unique_id: row.unique_id || targetUid });
                        const rawAccessType = String(row.access_type || 'trial').toLowerCase();
                        const rawExpiresAt = row.trial_expires_at || null;
                        const rawSessVer = Number(row.session_version || 1);
                        const rawActiveToken = String(row.active_session_token || '');
                        const rawDisabled = Boolean(row.disabled || row.deactivated || rawStatus === 'disabled' || rawStatus === 'deactivated');

                        const _recentShopTs = Number(localStorage.getItem('vbk_last_shop_ts_' + targetUid) || 0);
                        const _recentShopVal = _recentShopTs && (Date.now() - _recentShopTs < 120000) ? localStorage.getItem('vbk_last_shop_val_' + targetUid) : '';
                        const mergedUser = Object.assign({
                            name: row.name || targetUid,
                            shopName: _recentShopVal || row.shop_name || existingLocal.shopName || 'V Store',
                            displayName: row.display_name || existingLocal.displayName || '',
                            storeCategory: row.store_category || existingLocal.storeCategory || 'Retail Shop',
                            state: row.state || existingLocal.state || 'Tamil Nadu',
                            district: row.district || existingLocal.district || '',
                            city: row.city || existingLocal.city || '',
                            place: existingLocal.place || (row.city ? `${row.city}, ${row.district || ''}` : (row.district || '')),
                            phone: row.phone || existingLocal.phone || '',
                            gmail: row.gmail || existingLocal.gmail || '',
                            uniqueId: targetUid,
                            lang: row.lang || existingLocal.lang || 'en-IN',
                            voiceRate: existingLocal.voiceRate || 0.95,
                            voiceStyle: existingLocal.voiceStyle || 'normal',
                            walletBalance: Number(row.wallet_balance ?? existingLocal.walletBalance ?? 0),
                            deactivated: Boolean(row.deactivated),
                            status: rawStatus,
                            accessType: rawAccessType,
                            trialExpiresAt: rawExpiresAt,
                            sessionVersion: rawSessVer,
                            products: [],
                            sales: [],
                            expenses: [],
                            stockHistory: [],
                            kadan: [],
                            notes: [],
                            reminders: [],
                            requests: [],
                            cart: [],
                            heldBills: [],
                            extraCharge: 0
                        }, existingLocal, appData, {
                            uniqueId: targetUid,
                            role: rawRole,
                            status: rawStatus,
                            accessType: rawAccessType,
                            trialExpiresAt: rawExpiresAt,
                            sessionVersion: rawSessVer,
                            activeSessionToken: rawActiveToken,
                            disabled: rawDisabled,
                            deactivated: Boolean(row.deactivated),
                            vteam_allow: typeof row.vteam_allow === 'boolean' ? row.vteam_allow : (typeof existingLocal.vteam_allow === 'boolean' ? existingLocal.vteam_allow : false),
                            vteam_multibranch_connect: typeof row.vteam_multibranch_connect === 'boolean' ? row.vteam_multibranch_connect : Boolean(existingLocal.vteam_multibranch_connect),
                            vteam_sub_id_limit: row.vteam_sub_id_limit != null ? Math.max(0, Math.min(4, Number(row.vteam_sub_id_limit))) : (existingLocal.vteam_sub_id_limit != null ? Math.max(0, Math.min(4, Number(existingLocal.vteam_sub_id_limit))) : 4),
                            vteam_total_capacity: row.vteam_total_capacity != null ? Math.max(0, Math.min(4, Number(row.vteam_total_capacity))) : (existingLocal.vteam_total_capacity != null ? Math.max(0, Math.min(4, Number(existingLocal.vteam_total_capacity))) : 4),
                            vteam_code: row.vteam_code ? String(row.vteam_code).toUpperCase().trim() : (existingLocal.vteam_code || undefined)
                        });
                        if (mergedUser.vteam_code) { try { localStorage.setItem('vbk_vteam_code_' + targetUid, mergedUser.vteam_code); } catch (_) {} }
                        if (typeof window.vbkSetVTeamAccess === 'function') window.vbkSetVTeamAccess(Boolean(mergedUser.vteam_allow), targetUid);

                        /* v177: Sync server stocks_cleared_at & appData.stockTombstones BEFORE loading any products */
                        const _srvClrMs = Math.max(
                            row.stocks_cleared_at ? (Date.parse(row.stocks_cleared_at) || 0) : 0,
                            Number(appData.stocksClearedAt || 0),
                            Number(localStorage.getItem('vbk_stocks_cleared_at_' + targetUid) || 0)
                        );
                        if (_srvClrMs > 0) {
                            mergedUser.stocksClearedAt = _srvClrMs;
                            try { localStorage.setItem('vbk_stocks_cleared_at_' + targetUid, String(_srvClrMs)); } catch (_) {}
                            if (window.__vbkIdbKv) window.__vbkIdbKv('cleared_at:' + targetUid, _srvClrMs).catch(() => {});
                        }
                        const _srvTombs = Object.assign(
                            {},
                            (existingLocal.stockTombstones && typeof existingLocal.stockTombstones === 'object') ? existingLocal.stockTombstones : {},
                            (appData.stockTombstones && typeof appData.stockTombstones === 'object') ? appData.stockTombstones : {}
                        );
                        mergedUser.stockTombstones = vbkCapTombstones(_srvTombs);
                        window.__v156Tomb = window.__v156Tomb || {};
                        Object.keys(mergedUser.stockTombstones).forEach(k => { window.__v156Tomb[k] = Math.max(Number(window.__v156Tomb[k] || 0), mergedUser.stockTombstones[k]); });
                        if (window.__vbkIdbKv) window.__vbkIdbKv('del:' + targetUid, Object.assign({}, window.__v156Tomb)).catch(() => {});

                        const _liveCurList = (currentUser && currentUser.uniqueId === targetUid && Array.isArray(currentUser.products)) ? currentUser.products : [];
                        const _liveDirty = _liveCurList.filter(p => p && p._localDirty && !window.vbkIsTombstonedProduct(p, mergedUser.stockTombstones, _srvClrMs));
                        if (!(Array.isArray(invRes.data) && invRes.data.length > 0)) {
                            /* v172/v178: If Clear Full Stock was executed OR Supabase returned empty with no error, NEVER resurrect old stocks — BUT preserve active in-flight _localDirty items! */
                            const _clrMs = Number(localStorage.getItem('vbk_stocks_cleared_at_' + targetUid) || 0);
                            const _invOk = !invRes.error;
                            if (window.__v178BulkBusy && _liveCurList.length > 0) {
                                mergedUser.products = _liveCurList.slice();
                            } else if (_liveDirty.length > 0) {
                                mergedUser.products = _liveDirty;
                            } else if (_clrMs > 0 || (_invOk && Array.isArray(invRes.data) && invRes.data.length === 0)) {
                                mergedUser.products = [];
                                if (window.__v156CancelV118) window.__v156CancelV118(targetUid);
                            } else if (invRes.error) {
                                const _del = window.__v156DeletedSet ? window.__v156DeletedSet() : {};
                                const _pm = new Map();
                                [].concat(
                                    Array.isArray(existingLocal.products) ? existingLocal.products : [],
                                    (window.__vbkStockCache && window.__vbkStockCache.id === targetUid && Array.isArray(window.__vbkStockCache.list)) ? window.__vbkStockCache.list : []
                                ).forEach(x => { if (x && x.id != null && !_del[String(x.id)]) _pm.set(String(x.id), x); });
                                if (_pm.size) mergedUser.products = Array.from(_pm.values());
                            }
                        }
                        if (Array.isArray(invRes.data) && invRes.data.length > 0) {
                            const pendingDelSet = new Set(Array.isArray(existingLocal.pendingDeletedProductIds) ? existingLocal.pendingDeletedProductIds.map(String) : []);
                            const appProducts = Array.isArray(appData.products) ? appData.products : [];
                            const _mById = new Map();
                            const _mByName = new Map();
                            (mergedUser.products || []).forEach(p => {
                                if (!p) return;
                                if (p.id != null) _mById.set(String(p.id), p);
                                if (p.name) _mByName.set(p.name.trim().toLowerCase(), p);
                            });
                            const _aById = new Map();
                            appProducts.forEach(p => { if (p && p.id != null) _aById.set(String(p.id), p); });
                            const cloudProducts = invRes.data
                                .filter(r => !pendingDelSet.has(String(r.client_product_id)))
                                .map(r => {
                                    const cid = Number(r.client_product_id);
                                    const prodId = Number.isFinite(cid) && String(cid) === r.client_product_id ? cid : r.client_product_id;
                                    const localMatch = _mById.get(String(prodId))
                                        || _aById.get(String(prodId))
                                        || (r.name ? _mByName.get(r.name.trim().toLowerCase()) : undefined);
                                    const dbBarcode = r.barcode != null && String(r.barcode).trim() ? String(r.barcode).trim() : '';
                                    const unpacked = unpackSerialAndBarcode(r.serial_no, dbBarcode || (localMatch && localMatch.barcode));
                                    return Object.assign({}, localMatch || {}, {
                                        id: prodId,
                                        name: r.name,
                                        category: r.category || (localMatch && localMatch.category) || 'Other',
                                        brand: r.brand || (localMatch && localMatch.brand) || '',
                                        serialNo: unpacked.serialNo,
                                        barcode: dbBarcode || unpacked.barcode,
                                        grade: r.grade || (localMatch && localMatch.grade) || '',
                                        buy: Number(r.buy_price ?? (localMatch && localMatch.buy) ?? 0),
                                        sell: Number(r.sell_price ?? (localMatch && localMatch.sell) ?? 0),
                                        ratePerKg: Number(r.price_per_kg ?? (localMatch && localMatch.ratePerKg) ?? (String(r.unit || '').toLowerCase() === 'kg' ? r.sell_price : 0) ?? 0),
                                        stock: Number(r.stock ?? (localMatch && localMatch.stock) ?? 0),
                                        unit: r.unit || (localMatch && localMatch.unit) || 'pc',
                                        expiry: r.expiry || (localMatch && localMatch.expiry) || '',
                                        image: r.image_url || (localMatch && localMatch.image) || '',
                                        updatedAt: r.updated_at || (localMatch && localMatch.updatedAt) || ''
                                    });
                                });
                            /* v177: Authoritative vbk_inventory + tombstone timestamp filtering + never resurrect deleted items! */
                            {
                                const _tomb = Object.assign({}, window.__v156Tomb || {}, mergedUser.stockTombstones || {});
                                const _clrMs2 = Number(localStorage.getItem('vbk_stocks_cleared_at_' + targetUid) || mergedUser.stocksClearedAt || 0);
                                const _staleCloudIds = [];
                                const byPid = new Map();
                                cloudProducts.forEach(p => {
                                    if (!p || p.id == null) return;
                                    if (window.vbkIsTombstonedProduct(p, _tomb, _clrMs2)) {
                                        _staleCloudIds.push(String(p.id));
                                        return;
                                    }
                                    byPid.set(String(p.id), p);
                                });
                                const localUnsynced = [].concat(
                                    Array.isArray(existingLocal.products) ? existingLocal.products : [],
                                    (window.__vbkStockCache && window.__vbkStockCache.id === targetUid && Array.isArray(window.__vbkStockCache.list)) ? window.__vbkStockCache.list : [],
                                    (currentUser && currentUser.uniqueId === targetUid && Array.isArray(currentUser.products)) ? currentUser.products : []
                                );
                                localUnsynced.forEach(lp => {
                                    if (!lp || lp.id == null) return;
                                    const lid = String(lp.id);
                                    if (pendingDelSet.has(lid) || window.vbkIsTombstonedProduct(lp, _tomb, _clrMs2)) return;
                                    if (lp._ownerId && String(lp._ownerId) !== String(targetUid)) return;
                                    const lt = Date.parse(lp.updatedAt || lp.updated_at || 0) || 0;
                                    const cp = byPid.get(lid);
                                    if (cp) {
                                        const ct = Date.parse(cp.updatedAt || cp.updated_at || 0) || 0;
                                        if (lt > ct) byPid.set(lid, Object.assign({}, cp, lp));
                                    } else if (lp._localDirty && lt > _clrMs2) {
                                        byPid.set(lid, lp);
                                    }
                                });
                                let finalProds = Array.from(byPid.values());
                                if (window.__v138Test && typeof window.__v138Test.dedupe === 'function') {
                                    const dd = window.__v138Test.dedupe(finalProds);
                                    if (dd && dd.removed > 0 && Array.isArray(dd.list)) {
                                        finalProds = dd.list;
                                        if (Array.isArray(dd.removedIds) && dd.removedIds.length) {
                                            const delNow = Date.now();
                                            mergedUser.stockTombstones = mergedUser.stockTombstones || {};
                                            mergedUser.pendingDeletedProductIds = Array.from(new Set([].concat(mergedUser.pendingDeletedProductIds || [], dd.removedIds).map(String)));
                                            window.__v156Tomb = window.__v156Tomb || {};
                                            dd.removedIds.forEach(x => {
                                                const sx = String(x);
                                                window.__v156Tomb[sx] = delNow;
                                                mergedUser.stockTombstones[sx] = delNow;
                                                _staleCloudIds.push(sx);
                                            });
                                        }
                                    }
                                }
                                if (_staleCloudIds.length && typeof window.vbkDeleteCloudIdsBatch === 'function') {
                                    setTimeout(() => { window.vbkDeleteCloudIdsBatch(_staleCloudIds, targetUid).catch(() => {}); }, 80);
                                }
                                mergedUser.products = finalProds;
                            }
                        }

                        if (Array.isArray(existingLocal.offlineBillsQueue) && existingLocal.offlineBillsQueue.length > 0) {
                            mergedUser.offlineBillsQueue = existingLocal.offlineBillsQueue;
                        }
                        if (Array.isArray(existingLocal.pendingDeletedProductIds) && existingLocal.pendingDeletedProductIds.length > 0) {
                            mergedUser.pendingDeletedProductIds = existingLocal.pendingDeletedProductIds;
                        }
                        if (existingLocal.pendingCloudSync) {
                            mergedUser.pendingCloudSync = true;
                        }

                        { const _sm=new Map(); [].concat(Array.isArray(appData.sales)?appData.sales:[], Array.isArray(existingLocal.sales)?existingLocal.sales:[]).forEach(s=>{if(s&&s.id!=null)_sm.set(String(s.id)+':'+(s.ts||''),s)}); if(_sm.size)mergedUser.sales=Array.from(_sm.values()); }
                        if (Array.isArray(salesRes.data) && salesRes.data.length > 0) {
                            const byId = new Map((mergedUser.sales || []).map(s => [String(s.id), s]));
                            salesRes.data.forEach(r => {
                                byId.set(String(r.client_sale_id), {
                                    id: r.client_sale_id,
                                    total: Number(r.total || 0),
                                    profit: Number(r.profit || 0),
                                    extra: Number(r.extra_charge || 0),
                                    mode: r.payment_mode || 'Cash',
                                    items: Array.isArray(r.items) ? r.items : [],
                                    ts: r.sale_ts ? Number(r.sale_ts) : Date.now(),
                                    time: r.sale_time || ''
                                });
                            });
                            mergedUser.sales = Array.from(byId.values()).sort((a, b) => (b.ts || 0) - (a.ts || 0));
                        }

                        if (_liveDirty.length > 0 && Array.isArray(mergedUser.products)) {
                            const _has = new Set(mergedUser.products.map(p => p && String(p.id)));
                            _liveDirty.forEach(dp => { if (dp && !_has.has(String(dp.id))) mergedUser.products.push(dp); });
                        }
                        if (window.__v178BulkBusy && currentUser && currentUser.uniqueId === targetUid && Array.isArray(currentUser.products) && currentUser.products.length > 0) {
                            mergedUser.products = currentUser.products.slice();
                        }
                        usersDb[targetUid] = mergedUser;
                        if (currentUser && currentUser.uniqueId === targetUid && !window.__v178BulkBusy) currentUser = mergedUser;
                        hydratedResultUser = mergedUser;
                        window.__vbkHydratingFromCloud = true;
                        try {
                            saveUsers();
                            try { window.dispatchEvent(new CustomEvent('vbk:cloud-hydrated', { detail: { uid: targetUid, products: mergedUser.products || [] } })); } catch (_) { }
                        } finally {
                            window.__vbkHydratingFromCloud = false;
                        }
                        rebuildBarcodeCache((currentUser && currentUser.uniqueId === targetUid ? currentUser.products : mergedUser.products) || []);
                        if (!window.__v178BulkBusy) { try { window.dispatchEvent(new Event('vbk:products-updated')); } catch (_) { } }
                    }

                    if (opts.enforceActive && hydratedResultUser && typeof window.evaluateUserAccessState === 'function') {
                        const gate = window.evaluateUserAccessState(hydratedResultUser);
                        if (!gate.allowed && typeof window.forceReverifyLogout === 'function') {
                            const msg = gate.state === 'pending'
                                ? 'Your account is awaiting Admin Approval.'
                                : 'Re-verification Needed — Your session was ended or trial expired. Please contact Admin for approval.';
                            await window.forceReverifyLogout(msg, gate.state, hydratedResultUser.uniqueId);
                            return { ok: false, accessBlocked: gate.state, user: hydratedResultUser, cloudRow: userRes.data };
                        }
                        if (typeof window.startTrialCountdownWatchdog === 'function') window.startTrialCountdownWatchdog();
                    }

                    if (Array.isArray(postsRes.data)) {
                        b2bStore.vbkWholesalePosts = postsRes.data.filter(r => r.source === 'VBK Wholesale').map(mapPostRow);
                        b2bStore.dealerWholesalePosts = postsRes.data.filter(r => r.source !== 'VBK Wholesale').map(mapPostRow);
                    }

                    if (Array.isArray(ordersRes.data)) {
                        const orderMap = new Map((b2bStore.b2bOrders || []).map(o => [String(o.ticketId), o]));
                        ordersRes.data.forEach(r => {
                            if (r.order_number) orderMap.set(String(r.order_number), mapOrderRow(r));
                        });
                        b2bStore.b2bOrders = Array.from(orderMap.values());
                    }

                    if (Array.isArray(chatsRes.data)) {
                        const chatMap = new Map((b2bStore.chats || []).map(c => [String(c.id), c]));
                        chatsRes.data.slice().reverse().forEach(r => {
                            const mapped = mapChatRow(r);
                            chatMap.set(String(mapped.id), mapped);
                        });
                        b2bStore.chats = Array.from(chatMap.values());
                    }

                    if (Array.isArray(notifRes.data)) {
                        window.vbkCloudNotifications = notifRes.data.filter(n => !n || n.user_id === authUid || String(n.target_unique_id||'').toLowerCase() === String(uid||'').toLowerCase());
                    }

                    localStorage.setItem(KEYS.b2bStore, JSON.stringify(b2bStore));
                    refreshVisibleViews(true);
                    if (hydratedResultUser && (hydratedResultUser.pendingCloudSync || (hydratedResultUser.offlineBillsQueue && hydratedResultUser.offlineBillsQueue.length) || (hydratedResultUser.pendingDeletedProductIds && hydratedResultUser.pendingDeletedProductIds.length))) {
                        setTimeout(() => { flushPendingOfflineData(true).catch(() => { }); }, 500);
                    }
                    return { ok: true, user: hydratedResultUser, cloudRow: userRes.data };
                } catch (err) {
                    console.error('[VBK Supabase] hydrateFromSupabase error:', err);
                    return { ok: false, error: err };
                } finally {
                    _applyingRemote = false;
                }
            }

            let _accessWatchTimer = null;
            let _visibilityAccessBound = false;

            async function claimDeviceSession(customToken, forceNew = false) {
                window.__v177ClaimedAt = Date.now();
                window.__v156LoginGraceUntil = Date.now() + 2000;
                const _prevTok = getLocalDeviceToken();
                const _prevVer = getLocalSessionVer();
                try {
                    const client = await getClient();
                    const tok = customToken || getOrCreateLocalDeviceToken(!!forceNew); /* V143: stable device token; login/reclaim token rotate panna koodadhu */
                    setLocalDeviceToken(tok);
                    if (!client) return { ok: true, token: tok };
                    const devInfo = getDeviceSummary();
                    let { data, error } = await client.rpc('claim_device_session', {
                        p_device_token: tok,
                        p_device_info: devInfo
                    });
                    if (error && String(error.message || '').toLowerCase().includes('function')) {
                        const legacyRes = await client.rpc('claim_device_session', { p_device_token: tok });
                        data = legacyRes.data;
                        error = legacyRes.error;
                    }
                    if (error) {
                        console.warn('[VBK Supabase] claim_device_session warning:', error.message);
                        /* V135: claim fail-na login veliya pogakoodadhu */
                        if (_prevTok) { setLocalDeviceToken(_prevTok); setLocalSessionVer(_prevVer); }
                        else clearLocalDeviceToken();
                        return { ok: false, token: _prevTok || '', error };
                    }
                    const finalTok = data?.active_session_token || tok;
                    const finalVer = Number(data?.session_version || 1);
                    setLocalDeviceToken(finalTok);
                    setLocalSessionVer(finalVer);
                    if (currentUser) {
                        currentUser.sessionVersion = finalVer;
                        currentUser.activeSessionToken = finalTok;
                        currentUser.lastDeviceInfo = data?.last_device_info || devInfo;
                    }
                    /* v177: Await session_claimed broadcast (max 650ms) so ANY active older device logs out in <1 second! */
                    try {
                        const bcUid = _authUid || ((await getAuthUser(false)) || {}).id || '';
                        if (bcUid && client && typeof client.channel === 'function') {
                            const sendCh = _sessionBroadcastCh || client.channel('vbk-session-' + bcUid, { config: { broadcast: { self: false, ack: false } } });
                            const fire = () => Promise.resolve(sendCh.send({
                                type: 'broadcast',
                                event: 'session_claimed',
                                payload: { token: finalTok, ver: finalVer, ts: Date.now() }
                            })).catch(() => {});
                            if (sendCh === _sessionBroadcastCh) {
                                await Promise.race([fire(), new Promise(r => setTimeout(r, 350))]);
                            } else {
                                await Promise.race([
                                    new Promise(res => {
                                        let sent = false;
                                        sendCh.subscribe((st) => {
                                            if (st === 'SUBSCRIBED' && !sent) {
                                                sent = true;
                                                fire().finally(() => { setTimeout(() => { fire().catch(() => {}); }, 160); res(); });
                                            }
                                        });
                                    }),
                                    new Promise(r => setTimeout(r, 650))
                                ]);
                                setTimeout(() => { try { client.removeChannel(sendCh); } catch (_) {} }, 1800);
                            }
                        }
                    } catch (_) {}
                    return { ok: true, token: finalTok, sessionVersion: finalVer };
                } catch (err) {
                    if (_prevTok) { setLocalDeviceToken(_prevTok); setLocalSessionVer(_prevVer); }
                    else clearLocalDeviceToken();
                    return { ok: false, error: err };
                }
            }

            let _accessCheckInFlight = null, _accessCheckLastAt = 0;
            async function checkMyAccessNow(_confirm) {
                /* step95: tab switch return-la focus+visibility+interval
                   ellaame onna fire aagum — ore check dhaan odanum,
                   20s-kulla thirumba check panna network/CPU waste.
                   Another-device realtime broadcast appadiye instant. */
                if (_accessCheckInFlight) return _accessCheckInFlight;
                if (!_confirm && Date.now() - _accessCheckLastAt < 20000) return;
                _accessCheckLastAt = Date.now();
                _accessCheckInFlight = (async () => {
                try {
                    if (!navigator.onLine) return;
                    const client = await getClient();
                    const authUser = await getAuthUser(false);
                    if (!client || !authUser) return;
                    const activePortalAdmin = (typeof getActiveAdminSession === 'function') ? getActiveAdminSession() : null;
                    if (!window.currentUser && !activePortalAdmin) return;
                    const { data, error } = await client
                        .from('vbk_users')
                        .select('id, unique_id, role, status, access_type, trial_expires_at, session_version, active_session_token, disabled, deactivated')
                        .eq('id', authUser.id)
                        .maybeSingle();
                    if (error) return;
                    if (!data) {
                        /* step95: tab return auth-refresh race-la row
                           varama pogalam — ore vaati confirm panni dhaan
                           logout, summa login-ku thalladhu. */
                        if (!_confirm) {
                            await new Promise(r => setTimeout(r, 1800));
                            _accessCheckInFlight = null;
                            return checkMyAccessNow(true);
                        }
                        if (typeof window.forceReverifyLogout === 'function') {
                            await window.forceReverifyLogout('Re-verification Needed — Your session was ended or trial expired. Please contact Admin for approval.', 'revoked', currentUser?.uniqueId || activePortalAdmin?.adminId);
                        }
                        return;
                    }
                    const nextStatus = String(data.status || (data.deactivated || data.disabled ? 'disabled' : 'pending')).toLowerCase();
                    const nextType = String(data.access_type || 'trial').toLowerCase();
                    const nextExp = data.trial_expires_at || null;
                    const isDisabled = Boolean(data.disabled) || Boolean(data.deactivated) || nextStatus === 'disabled' || nextStatus === 'deactivated';
                    const expiredNow = nextStatus === 'active' && nextType === 'trial' && (nextExp && Date.parse(nextExp) <= Date.now());
                    const localTok = getLocalDeviceToken();
                    const localVer = getLocalSessionVer();
                    const remoteTok = data.active_session_token || '';
                    const remoteVer = Number(data.session_version || 1);
                    const replacedByOther = Boolean(remoteTok && localTok && remoteTok !== localTok && remoteVer > localVer);
                    const forceClearedAll = Boolean(!remoteTok && localTok && localVer > 0 && remoteVer > localVer);
                    if (replacedByOther || forceClearedAll) {
                        if (!_confirm) {
                            await new Promise(r => setTimeout(r, 1500));
                            _accessCheckInFlight = null;
                            return checkMyAccessNow(true);
                        }
                        if (typeof window.forceReverifyLogout === 'function') {
                            const msg = forceClearedAll
                                ? 'Logged out: Admin forced logout on all devices. Please log in again.'
                                : 'Another device entered with this ID. Only 1 device is allowed at a time.';
                            await window.forceReverifyLogout(msg, 'session_replaced', data.unique_id || currentUser?.uniqueId);
                        }
                        return;
                    }
                    if (isDisabled) {
                        if (typeof window.forceReverifyLogout === 'function') {
                            await window.forceReverifyLogout('Your account has been disabled by Admin. Please contact VBK Customer Support.', 'disabled', data.unique_id || currentUser?.uniqueId);
                        }
                        return;
                    }
                    if (nextStatus !== 'active' || expiredNow) {
                        if (expiredNow) { try { await expireMyTrial(); } catch (_) { } }
                        if (typeof window.forceReverifyLogout === 'function') {
                            const msg = expiredNow
                                ? 'Trial Expired — Your trial period has ended. Please contact VBK Customer Support to renew or upgrade.'
                                : 'Re-verification Needed — Your session was ended or trial expired. Please contact Admin for approval.';
                            await window.forceReverifyLogout(msg, expiredNow ? 'expired' : nextStatus, data.unique_id || currentUser?.uniqueId);
                        }
                        return;
                    }
                    if (currentUser) {
                        currentUser.role = data.role || currentUser.role || 'customer';
                        currentUser.status = nextStatus;
                        currentUser.accessType = nextType;
                        currentUser.trialExpiresAt = nextExp;
                        currentUser.sessionVersion = Number(data.session_version || 1);
                        currentUser.activeSessionToken = remoteTok || localTok;
                        currentUser.deactivated = false;
                        currentUser.disabled = false;
                        if (typeof window.updateTrialUiBadges === 'function') window.updateTrialUiBadges();
                    }
                } catch (_) { }
                })();
                try { return await _accessCheckInFlight; }
                finally { _accessCheckInFlight = null; }
            }

            async function expireMyTrial() {
                try {
                    const client = await getClient();
                    if (!client) return null;
                    const { data, error } = await client.rpc('expire_my_trial');
                    if (error) return null;
                    return data || null;
                } catch (_) { return null; }
            }

            const ESSENTIAL_USER_FIELDS = 'id, unique_id, name, role, status, access_type, trial_expires_at, session_version, active_session_token, disabled, deactivated';

            async function fetchEssentialAccessProfile(authUidOverride) {
                try {
                    const client = await getClient();
                    const targetId = authUidOverride || _authUid;
                    if (!client || !targetId) return { row: null, error: null };
                    const { data: row, error } = await client
                        .from('vbk_users')
                        .select(ESSENTIAL_USER_FIELDS)
                        .eq('id', targetId)
                        .maybeSingle();
                    return { row: row || null, error: error || null };
                } catch (err) {
                    return { row: null, error: err };
                }
            }

            async function fetchFreshUserProfileBySession() {
                try {
                    const client = await getClient();
                    if (!client) return { hasAuthSession: false, authUser: null, row: null };
                    const { data: sessData, error: sessErr } = await client.auth.getSession();
                    const authUser = sessData?.session?.user || null;
                    if (sessErr || !authUser) return { hasAuthSession: false, authUser: null, row: null, error: sessErr || null };
                    const { row, error: rowErr } = await fetchEssentialAccessProfile(authUser.id);
                    return { hasAuthSession: true, authUser, row: row || null, error: rowErr || null };
                } catch (err) {
                    return { hasAuthSession: false, authUser: null, row: null, error: err };
                }
            }

            let _b2bAdminChannel = null;
            async function hydrateB2BFromSupabase() {
                try {
                    const client = await getClient();
                    if (!client) return false;
                    const [postsRes, ordersRes] = await Promise.all([
                        client.from('vbk_b2b_posts').select('*').order('created_at', { ascending: false }).limit(200),
                        client.from('vbk_b2b_orders').select('*').order('created_at', { ascending: false }).limit(200)
                    ]);
                    if (Array.isArray(postsRes.data)) {
                        b2bStore.vbkWholesalePosts = postsRes.data.filter(r => r.source === 'VBK Wholesale').map(mapPostRow);
                        b2bStore.dealerWholesalePosts = postsRes.data.filter(r => r.source !== 'VBK Wholesale').map(mapPostRow);
                    }
                    if (Array.isArray(ordersRes.data)) {
                        const orderMap = new Map((b2bStore.b2bOrders || []).map(o => [String(o.ticketId), o]));
                        ordersRes.data.forEach(r => {
                            if (r.order_number) orderMap.set(String(r.order_number), mapOrderRow(r));
                        });
                        b2bStore.b2bOrders = Array.from(orderMap.values());
                    }
                    saveB2B();
                    refreshVisibleViews(true);
                    return true;
                } catch (err) {
                    console.warn('[VBK Supabase] hydrateB2BFromSupabase warning:', err);
                    return false;
                }
            }

            async function startB2BRealtime(authUidOverride) {
                try {
                    const client = await getClient();
                    if (!client) return;
                    if (_b2bAdminChannel) {
                        try { await client.removeChannel(_b2bAdminChannel); } catch (_) { }
                        _b2bAdminChannel = null;
                    }
                    if (_activeChannel) {
                        try { await client.removeChannel(_activeChannel); } catch (_) { }
                        _activeChannel = null;
                    }
                    const watchUid = authUidOverride || _authUid;
                    let ch = client
                        .channel('vbk-b2b-live-portal')
                        .on('postgres_changes', { event: '*', schema: 'public', table: 'vbk_b2b_posts' }, (payload) => {
                            _applyingRemote = true;
                            try {
                                if (payload.eventType === 'DELETE') {
                                    const pid = payload.old?.client_post_id || String(payload.old?.id || '');
                                    b2bStore.vbkWholesalePosts = (b2bStore.vbkWholesalePosts || []).filter(p => String(p.id) !== pid);
                                    b2bStore.dealerWholesalePosts = (b2bStore.dealerWholesalePosts || []).filter(p => String(p.id) !== pid);
                                } else if (payload.new) {
                                    const mapped = mapPostRow(payload.new);
                                    const targetArr = payload.new.source === 'VBK Wholesale' ? b2bStore.vbkWholesalePosts : b2bStore.dealerWholesalePosts;
                                    const idx = targetArr.findIndex(p => String(p.id) === String(mapped.id));
                                    if (idx >= 0) targetArr[idx] = mapped;
                                    else targetArr.unshift(mapped);
                                }
                                saveB2B();
                                refreshVisibleViews(true);
                            } finally {
                                _applyingRemote = false;
                            }
                        })
                        .on('postgres_changes', { event: '*', schema: 'public', table: 'vbk_b2b_orders' }, (payload) => {
                            if (!payload.new) return;
                            _applyingRemote = true;
                            try {
                                const ord = mapOrderRow(payload.new);
                                b2bStore.b2bOrders = b2bStore.b2bOrders || [];
                                const idx = b2bStore.b2bOrders.findIndex(o => String(o.ticketId) === String(ord.ticketId));
                                if (idx >= 0) b2bStore.b2bOrders[idx] = ord;
                                else b2bStore.b2bOrders.unshift(ord);
                                saveB2B();
                                refreshVisibleViews(true);
                            } finally {
                                _applyingRemote = false;
                            }
                        });
                    if (watchUid) {
                        ch = ch.on('postgres_changes', { event: '*', schema: 'public', table: 'vbk_users', filter: `id=eq.${watchUid}` }, async (payload) => {
                            if (payload.eventType === 'DELETE') {
                                if (typeof window.forceReverifyLogout === 'function') {
                                    await window.forceReverifyLogout('Re-verification Needed — Your session was ended or removed.', 'revoked', payload.old?.unique_id);
                                }
                                return;
                            }
                            const row = payload.new;
                            if (!row) return;
                            const nextStatus = String(row.status || 'pending').toLowerCase(); /* v164 */
                            const localTok = getLocalDeviceToken();
                            const localVer = getLocalSessionVer();
                            const remoteTok = row.active_session_token || '';
                            const remoteVer = Number(row.session_version || 1);
                            const replacedByOther = Boolean(remoteTok && localTok && remoteTok !== localTok && remoteVer > localVer);
                            const forceClearedAll = Boolean(!remoteTok && localTok && localVer > 0 && remoteVer > localVer);
                            if (replacedByOther || forceClearedAll) {
                                if (typeof window.forceReverifyLogout === 'function') {
                                    const msg = forceClearedAll
                                        ? 'Logged out: Admin forced logout on all devices. Please log in again.'
                                        : 'Another device entered with this ID. Only 1 device is allowed at a time.';
                                    await window.forceReverifyLogout(msg, 'session_replaced', row.unique_id);
                                }
                                return;
                            }
                            if (row.disabled || row.deactivated || nextStatus === 'disabled' || nextStatus === 'deactivated' || nextStatus !== 'active') {
                                if (typeof window.forceReverifyLogout === 'function') {
                                    await window.forceReverifyLogout('Your account has been disabled or revoked.', nextStatus, row.unique_id);
                                }
                            }
                        });
                    }
                    _b2bAdminChannel = ch.subscribe();
                    clearInterval(_accessWatchTimer);
                    _accessWatchTimer = setInterval(() => { checkMyAccessNow(); }, 30000);
                } catch (err) {
                    console.warn('[VBK Supabase] startB2BRealtime warning:', err);
                }
            }

            let _sessionBroadcastCh = null;
            async function stopRealtime() {
                clearInterval(_accessWatchTimer);
                _accessWatchTimer = null;
                try {
                    const client = await getClient();
                    if (client && _activeChannel) {
                        await client.removeChannel(_activeChannel);
                    }
                    if (client && _b2bAdminChannel) {
                        await client.removeChannel(_b2bAdminChannel);
                    }
                    if (client && _sessionBroadcastCh) {
                        await client.removeChannel(_sessionBroadcastCh);
                    }
                } catch (e) { }
                _activeChannel = null;
                _b2bAdminChannel = null;
                _sessionBroadcastCh = null;
            }

            async function startRealtime(authUid, uid) {
                const client = await getClient();
                if (!client || !authUid) return;
                await stopRealtime();

                try {
                    /* v171: Instant <1s eviction channel for session_claimed broadcasts */
                    _sessionBroadcastCh = client
                        .channel('vbk-session-' + authUid, { config: { broadcast: { self: false, ack: false } } })
                        .on('broadcast', { event: 'session_claimed' }, async (msg) => {
                            try {
                                const p = (msg && msg.payload) || {};
                                const localTok = getLocalDeviceToken();
                                const localVer = getLocalSessionVer();
                                const remoteTok = String(p.token || '');
                                const remoteVer = Number(p.ver || 0);
                                const claimedAt = Number(window.__v177ClaimedAt || 0);
                                const newerEvent = remoteVer > localVer || (remoteVer >= localVer && Number(p.ts || 0) > claimedAt + 100);
                                if (remoteTok && localTok && remoteTok !== localTok && newerEvent) {
                                    window.__v156LoginGraceUntil = 0;
                                    if (typeof window.forceReverifyLogout === 'function') {
                                        await window.forceReverifyLogout(
                                            'Another device entered with this ID. Only 1 device is allowed at a time.',
                                            'session_replaced',
                                            (currentUser && currentUser.uniqueId) || uid
                                        );
                                    }
                                }
                            } catch (_) {}
                        })
                        .subscribe();
                    _activeChannel = client
                        .channel(`vbk-realtime-${authUid}`)
                        .on('postgres_changes', { event: '*', schema: 'public', table: 'vbk_users', filter: `id=eq.${authUid}` }, async (payload) => {
                            if (payload.eventType === 'DELETE') {
                                const killedUid = currentUser?.uniqueId || payload.old?.unique_id || uid;
                                if (typeof window.forceReverifyLogout === 'function') {
                                    await window.forceReverifyLogout('Re-verification Needed — Your session was ended or trial expired. Please contact Admin for approval.', 'revoked', killedUid);
                                }
                                return;
                            }
                            const row = payload.new;
                            if (!row || !currentUser) return;
                            const nextStatus = String(row.status || (row.deactivated || row.disabled ? 'disabled' : 'pending')).toLowerCase();
                            const nextType = String(row.access_type || 'trial').toLowerCase();
                            const nextExp = row.trial_expires_at || null;
                            const isDisabled = Boolean(row.disabled) || Boolean(row.deactivated) || nextStatus === 'disabled' || nextStatus === 'deactivated';
                            const nextExpired = nextStatus === 'active' && nextType === 'trial' && (nextExp && Date.parse(nextExp) <= Date.now());
                            const localTok = getLocalDeviceToken();
                            const localVer = getLocalSessionVer();
                            const remoteTok = row.active_session_token || '';
                            const remoteVer = Number(row.session_version || 1);
                            const replacedByOther = Boolean(remoteTok && localTok && remoteTok !== localTok && remoteVer > localVer);
                            const forceClearedAll = Boolean(!remoteTok && localTok && localVer > 0 && remoteVer > localVer);
                            if (replacedByOther || forceClearedAll) {
                                if (typeof window.forceReverifyLogout === 'function') {
                                    const msg = forceClearedAll
                                        ? 'Logged out: Admin forced logout on all devices. Please log in again.'
                                        : 'Another device entered with this ID. Only 1 device is allowed at a time.';
                                    await window.forceReverifyLogout(msg, 'session_replaced', currentUser.uniqueId);
                                }
                                return;
                            }
                            if (isDisabled) {
                                if (typeof window.forceReverifyLogout === 'function') {
                                    await window.forceReverifyLogout('Your account has been disabled by Admin. Please contact VBK Customer Support.', 'disabled', currentUser.uniqueId);
                                }
                                return;
                            }
                            if (nextStatus !== 'active' || nextExpired) {
                                if (typeof window.forceReverifyLogout === 'function') {
                                    const msg = nextExpired
                                        ? 'Trial Expired — Your trial period has ended. Please contact VBK Customer Support to renew or upgrade.'
                                        : 'Re-verification Needed — Your session was ended or trial expired. Please contact Admin for approval.';
                                    await window.forceReverifyLogout(msg, nextExpired ? 'expired' : nextStatus, currentUser.uniqueId);
                                }
                                return;
                            }
                            if (row.unique_id && row.unique_id !== currentUser.uniqueId) {
                                delete usersDb[currentUser.uniqueId];
                                currentUser.uniqueId = row.unique_id;
                                localStorage.setItem(KEYS.activeId, row.unique_id);
                            }
                            _applyingRemote = true;
                            try {
                                const appData = (row.app_data && typeof row.app_data === 'object') ? row.app_data : {};
                                const _keepCartV200 = Array.isArray(currentUser.cart) ? currentUser.cart : [];
                                const _keepParallelV200 = currentUser.parallelCarts;
                                const _keepExtraV200 = currentUser.extraCharge;
                                const _keepProductsV123 = Array.isArray(currentUser.products) ? currentUser.products.slice() : [];
                                const _prevVtAllow = Boolean(currentUser.vteam_allow);
                                const _prevMb = Boolean(currentUser.vteam_multibranch_connect);
                                const _nextVtAllow = typeof row.vteam_allow === 'boolean' ? row.vteam_allow : _prevVtAllow;
                                const _nextMb = typeof row.vteam_multibranch_connect === 'boolean' ? row.vteam_multibranch_connect : _prevMb;
                                const _nextSubLim = row.vteam_sub_id_limit != null ? Math.max(0, Math.min(4, Number(row.vteam_sub_id_limit))) : (currentUser.vteam_sub_id_limit ?? 4);
                                const _nextTotCap = row.vteam_total_capacity != null ? Math.max(0, Math.min(4, Number(row.vteam_total_capacity))) : (currentUser.vteam_total_capacity ?? 4);
                                const _nextVtCode = String(row.vteam_code || currentUser.vteam_code || '').toUpperCase().trim();
                                Object.assign(currentUser, appData, {
                                    uniqueId: row.unique_id || currentUser.uniqueId,
                                    name: row.name || currentUser.name,
                                    shopName: (Number(localStorage.getItem('vbk_last_shop_ts_' + currentUser.uniqueId) || 0) > Date.now() - 120000 && localStorage.getItem('vbk_last_shop_val_' + currentUser.uniqueId)) || row.shop_name || currentUser.shopName,
                                    lang: row.lang || currentUser.lang,
                                    walletBalance: Number(row.wallet_balance ?? currentUser.walletBalance ?? 0),
                                    status: nextStatus,
                                    accessType: nextType,
                                    trialExpiresAt: nextExp,
                                    vteam_allow: _nextVtAllow,
                                    vteam_multibranch_connect: _nextMb,
                                    vteam_sub_id_limit: _nextSubLim,
                                    vteam_total_capacity: _nextTotCap,
                                    vteam_code: _nextVtCode || undefined,
                                    sessionVersion: Number(row.session_version || 1),
                                    deactivated: false
                                });
                                if (_nextVtCode) { try { localStorage.setItem('vbk_vteam_code_' + currentUser.uniqueId, _nextVtCode); } catch (_) {} }
                                if (_prevVtAllow !== _nextVtAllow || _prevMb !== _nextMb || typeof row.vteam_allow === 'boolean' || _nextVtCode) {
                                    if (typeof window.vbkSetVTeamAccess === 'function') window.vbkSetVTeamAccess(_nextVtAllow, currentUser.uniqueId);
                                    try { window.dispatchEvent(new CustomEvent('vbk:vteam-access-changed', { detail: { allowed: _nextVtAllow, multibranch: _nextMb, sub_id_limit: _nextSubLim, total_capacity: _nextTotCap, vteam_code: _nextVtCode } })); } catch (_) {}
                                }
                                /* v177: Remote Clear-Epoch AND server stockTombstones propagate across all devices! */
                                try {
                                    const _remoteClrMs = Math.max(
                                        row.stocks_cleared_at ? (Date.parse(row.stocks_cleared_at) || 0) : 0,
                                        Number(appData.stocksClearedAt || 0)
                                    );
                                    const _localClrMs = Number(localStorage.getItem('vbk_stocks_cleared_at_' + currentUser.uniqueId) || 0);
                                    const _rtTombs = Object.assign(
                                        {},
                                        (currentUser.stockTombstones && typeof currentUser.stockTombstones === 'object') ? currentUser.stockTombstones : {},
                                        (appData.stockTombstones && typeof appData.stockTombstones === 'object') ? appData.stockTombstones : {}
                                    );
                                    currentUser.stockTombstones = vbkCapTombstones(_rtTombs);
                                    window.__v156Tomb = window.__v156Tomb || {};
                                    Object.keys(currentUser.stockTombstones).forEach(k => { window.__v156Tomb[k] = Math.max(Number(window.__v156Tomb[k] || 0), currentUser.stockTombstones[k]); });
                                    if (_remoteClrMs && _remoteClrMs > _localClrMs) {
                                        currentUser.products = [];
                                        currentUser.cart = [];
                                        currentUser.stocksClearedAt = _remoteClrMs;
                                        localStorage.setItem('vbk_stocks_cleared_at_' + currentUser.uniqueId, String(_remoteClrMs));
                                        if (window.__v155WipeStockBackups) window.__v155WipeStockBackups(currentUser.uniqueId);
                                        if (window.__v153SyncExactCount) window.__v153SyncExactCount(0);
                                    } else {
                                        const _effClr = Math.max(_localClrMs, _remoteClrMs);
                                        const _del = new Set((Array.isArray(currentUser.pendingDeletedProductIds) ? currentUser.pendingDeletedProductIds : []).map(String));
                                        const _pm = new Map();
                                        _keepProductsV123.forEach(p => {
                                            if (!p || p.id == null || _del.has(String(p.id))) return;
                                            if (window.vbkIsTombstonedProduct(p, currentUser.stockTombstones, _effClr)) return;
                                            _pm.set(String(p.id), p);
                                        });
                                        (Array.isArray(currentUser.products) ? currentUser.products : []).forEach(p => {
                                            if (!p || p.id == null || _del.has(String(p.id))) return;
                                            if (window.vbkIsTombstonedProduct(p, currentUser.stockTombstones, _effClr)) return;
                                            _pm.set(String(p.id), Object.assign({}, _pm.get(String(p.id)) || {}, p));
                                        });
                                        currentUser.products = Array.from(_pm.values());
                                        if (window.__vbkStockCache && String(window.__vbkStockCache.id) === String(currentUser.uniqueId)) {
                                            window.__vbkStockCache = { id: currentUser.uniqueId, list: currentUser.products.slice() };
                                        }
                                        if (window.__v155ScheduleIdbPersist) window.__v155ScheduleIdbPersist(currentUser.uniqueId, currentUser.products);
                                    }
                                } catch (_) {}
                                // Remote app_data must never clobber the live device cart.
                                currentUser.cart = _keepCartV200;
                                if (_keepParallelV200) currentUser.parallelCarts = _keepParallelV200;
                                if (_keepExtraV200 != null) currentUser.extraCharge = _keepExtraV200;
                                usersDb[currentUser.uniqueId] = currentUser;
                                saveUsers();
                                if (typeof window.updateTrialUiBadges === 'function') window.updateTrialUiBadges();
                                if (typeof window.startTrialCountdownWatchdog === 'function') window.startTrialCountdownWatchdog();
                                refreshVisibleViews();
                            } finally {
                                _applyingRemote = false;
                            }
                        })
                        .on('postgres_changes', { event: '*', schema: 'public', table: 'vbk_inventory', filter: `user_id=eq.${authUid}` }, (payload) => {
                            if (!currentUser) return;
                            if (window.__v178BulkBusy || window.__v156ClearInProgress) return;
                            _applyingRemote = true;
                            try {
                                currentUser.products = currentUser.products || [];
                                if (payload.eventType === 'DELETE') {
                                    const oldId = payload.old?.client_product_id;
                                    if (oldId) {
                                        if (window.__v182DeltaCachePurge) window.__v182DeltaCachePurge(authUid, currentUser.uniqueId, [String(oldId)]);
                                        if (window.vbkMarkStockTombstones) window.vbkMarkStockTombstones([String(oldId)]);
                                        currentUser.products = currentUser.products.filter(p => String(p.id) !== String(oldId));
                                        if (window.__v155ScheduleIdbPersist) window.__v155ScheduleIdbPersist(currentUser.uniqueId, currentUser.products);
                                        if (window.__v153SyncExactCount) window.__v153SyncExactCount(currentUser.products.length);
                                    }
                                } else if (payload.new) {
                                    const r = payload.new;
                                    const cid = Number(r.client_product_id);
                                    const prodId = Number.isFinite(cid) && String(cid) === r.client_product_id ? cid : r.client_product_id;
                                    const idx = currentUser.products.findIndex(p => String(p.id) === String(prodId));
                                    const existing = idx >= 0 ? currentUser.products[idx] : null;
                                    const dbBarcode = r.barcode != null && String(r.barcode).trim() ? String(r.barcode).trim() : '';
                                    const unpacked = unpackSerialAndBarcode(r.serial_no, dbBarcode || (existing && existing.barcode));
                                    const item = {
                                        id: prodId, name: r.name, category: r.category || (existing && existing.category) || 'Other', brand: r.brand || (existing && existing.brand) || '',
                                        serialNo: unpacked.serialNo, grade: r.grade || (existing && existing.grade) || '',
                                        barcode: dbBarcode || unpacked.barcode,
                                        buy: Number(r.buy_price || 0),
                                        sell: Number(r.sell_price || 0), stock: Number(r.stock || 0), unit: r.unit || 'pc',
                                        expiry: r.expiry || '', image: r.image_url || (existing && existing.image) || ''
                                    };
                                    item.updatedAt = r.updated_at || new Date().toISOString();
                                    const _effClrRt = Number(localStorage.getItem('vbk_stocks_cleared_at_' + currentUser.uniqueId) || currentUser.stocksClearedAt || 0);
                                    if (window.vbkIsTombstonedProduct && window.vbkIsTombstonedProduct(item, currentUser.stockTombstones || window.__v156Tomb, _effClrRt)) {
                                        /* Ignore stale realtime upsert older than delete tombstone or Clear Full Stock! */
                                    } else {
                                        if (window.vbkClearTombstoneForProduct) window.vbkClearTombstoneForProduct(item);
                                        item._localDirty = false;
                                        if (idx >= 0) currentUser.products[idx] = Object.assign({}, existing, item);
                                        else currentUser.products.push(item);
                                    }
                                    if (window.__v155ScheduleIdbPersist) window.__v155ScheduleIdbPersist(currentUser.uniqueId, currentUser.products);
                                    if (window.__v153SyncExactCount) window.__v153SyncExactCount(currentUser.products.length);
                                }
                                usersDb[currentUser.uniqueId] = currentUser;
                                /* Hangfix: coalesce echo bursts — one save/rebuild/render
                                   per 500ms batch instead of per row (1590 rows/sync). */
                                clearTimeout(window.__vbkRtFlushT);
                                window.__vbkRtFlushT = setTimeout(() => {
                                    if (!currentUser) return;
                                    usersDb[currentUser.uniqueId] = currentUser;
                                    saveUsers();
                                    rebuildBarcodeCache(currentUser.products || []);
                                    refreshVisibleViews();
                                    try { window.dispatchEvent(new Event('vbk:products-updated')); } catch (_) { }
                                }, 500);
                            } finally {
                                _applyingRemote = false;
                            }
                        })
                        .on('postgres_changes', { event: '*', schema: 'public', table: 'vbk_sales', filter: `user_id=eq.${authUid}` }, (payload) => {
                            if (!currentUser || !payload.new) return;
                            _applyingRemote = true;
                            try {
                                const r = payload.new;
                                currentUser.sales = currentUser.sales || [];
                                const sale = {
                                    id: r.client_sale_id, total: Number(r.total || 0), profit: Number(r.profit || 0),
                                    extra: Number(r.extra_charge || 0), mode: r.payment_mode || 'Cash',
                                    items: Array.isArray(r.items) ? r.items : [], ts: r.sale_ts ? Number(r.sale_ts) : Date.now(), time: r.sale_time || ''
                                };
                                const idx = currentUser.sales.findIndex(s => String(s.id) === String(sale.id));
                                if (idx >= 0) currentUser.sales[idx] = sale;
                                else currentUser.sales.unshift(sale);
                                usersDb[currentUser.uniqueId] = currentUser;
                                clearTimeout(window.__vbkRtSaleT);
                                window.__vbkRtSaleT = setTimeout(() => {
                                    if (!currentUser) return;
                                    usersDb[currentUser.uniqueId] = currentUser;
                                    saveUsers();
                                    refreshVisibleViews();
                                }, 500);
                            } finally {
                                _applyingRemote = false;
                            }
                        })
                        .on('postgres_changes', { event: '*', schema: 'public', table: 'vbk_b2b_posts' }, (payload) => {
                            _applyingRemote = true;
                            try {
                                if (payload.eventType === 'DELETE') {
                                    const pid = payload.old?.client_post_id || String(payload.old?.id || '');
                                    b2bStore.vbkWholesalePosts = (b2bStore.vbkWholesalePosts || []).filter(p => String(p.id) !== pid);
                                    b2bStore.dealerWholesalePosts = (b2bStore.dealerWholesalePosts || []).filter(p => String(p.id) !== pid);
                                } else if (payload.new) {
                                    const mapped = mapPostRow(payload.new);
                                    const targetArr = payload.new.source === 'VBK Wholesale' ? b2bStore.vbkWholesalePosts : b2bStore.dealerWholesalePosts;
                                    const idx = targetArr.findIndex(p => String(p.id) === String(mapped.id));
                                    if (idx >= 0) targetArr[idx] = mapped;
                                    else targetArr.unshift(mapped);
                                }
                                saveB2B();
                                refreshVisibleViews();
                            } finally {
                                _applyingRemote = false;
                            }
                        })
                        .on('postgres_changes', { event: '*', schema: 'public', table: 'vbk_b2b_orders' }, (payload) => {
                            if (!payload.new) return;
                            _applyingRemote = true;
                            try {
                                const ord = mapOrderRow(payload.new);
                                b2bStore.b2bOrders = b2bStore.b2bOrders || [];
                                const idx = b2bStore.b2bOrders.findIndex(o => String(o.ticketId) === String(ord.ticketId));
                                if (idx >= 0) b2bStore.b2bOrders[idx] = ord;
                                else b2bStore.b2bOrders.unshift(ord);
                                saveB2B();
                                refreshVisibleViews();
                            } finally {
                                _applyingRemote = false;
                            }
                        })
                        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'vbk_notifications' }, (payload) => {
                            if (!payload.new) return;
                            var _me163=(window.currentUser&&currentUser.uniqueId)||uid||'';
                            if(!(payload.new.user_id===authUid||String(payload.new.target_unique_id||'').toLowerCase()===String(_me163).toLowerCase()))return;
                            window.vbkCloudNotifications = window.vbkCloudNotifications || [];
                            if (!window.vbkCloudNotifications.some(n => n.id === payload.new.id)) {
                                window.vbkCloudNotifications.unshift(payload.new);
                                updateNotificationDots();
                            }
                        })
                        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, (payload) => {
                            if (!payload.new) return;
                            _applyingRemote = true;
                            try {
                                const msg = mapChatRow(payload.new);
                                b2bStore.chats = b2bStore.chats || [];
                                if (!b2bStore.chats.some(c => String(c.id) === String(msg.id))) {
                                    b2bStore.chats.push(msg);
                                    saveB2B();
                                    refreshVisibleViews();
                                }
                            } finally {
                                _applyingRemote = false;
                            }
                        })
                        .subscribe((status) => {
                            if (status === 'SUBSCRIBED') {
                                console.info('[VBK Supabase] Realtime sync active.');
                            } else if (status === 'CHANNEL_ERROR') {
                                console.warn('[VBK Supabase] Realtime channel error.');
                            }
                        });
                    _accessWatchTimer = setInterval(() => { checkMyAccessNow(); }, 30000);
                    if (!_visibilityAccessBound) {
                        _visibilityAccessBound = true;
                        document.addEventListener('visibilitychange', () => {
                            if (document.visibilityState === 'visible' && window.currentUser) checkMyAccessNow();
                        });
                        window.addEventListener('focus', () => {
                            if (window.currentUser) checkMyAccessNow();
                        });
                    }
                } catch (err) {
                    console.error('[VBK Supabase] startRealtime error:', err);
                }
            }

            async function resumeActiveSession(uid) {
                try {
                    const authUser = await getAuthUser(false);
                    if (!authUser) {
                        if (window.currentUser && typeof window.forceReverifyLogout === 'function') {
                            await window.forceReverifyLogout('Re-verification Needed — Your session was ended or trial expired. Please contact Admin for approval.', 'revoked', uid);
                        }
                        return;
                    }
                    const res = await hydrateFromSupabase(authUser.id, uid, undefined, { enforceActive: true });
                    if (res && (res.deletedOrMissing || res.accessBlocked)) return;
                    await startRealtime(authUser.id, uid);
                } catch (err) {
                    console.error('[VBK Supabase] resumeActiveSession error:', err);
                }
            }

            async function updatePassword(newPwd) {
                try {
                    const client = await getClient();
                    const authUser = await getAuthUser();
                    if (!client || !authUser) return;
                    const { error } = await client.auth.updateUser({ password: toAuthPassword(newPwd) });
                    if (error) console.warn('[VBK Supabase] Password update warning:', error.message);
                } catch (err) {
                    console.error('[VBK Supabase] updatePassword error:', err);
                }
            }

            function stripSystemFields(row) {
                if (!row || typeof row !== 'object') return {};
                const clean = Object.assign({}, row);
                delete clean.id;
                delete clean.user_id;
                delete clean.created_at;
                delete clean.updated_at;
                return clean;
            }

            async function exportBackupData() {
                const client = await getClient();
                const authUser = await getAuthUser();
                if (!client || !authUser) {
                    return { error: new Error('Please sign in again to export your backup.') };
                }

                try {
                    const [userRes, invRes, salesRes, metaRes, dealerRes] = await Promise.all([
                        client.from('vbk_users').select('*').eq('id', authUser.id).maybeSingle(),
                        window.vbkAllInv(client, authUser.id),
                        client.from('vbk_sales').select('*').eq('user_id', authUser.id).order('created_at', { ascending: false }),
                        client.from('vbk_app_meta').select('*').eq('user_id', authUser.id).maybeSingle(),
                        client.from('vbk_dealers').select('*').eq('user_id', authUser.id).maybeSingle()
                    ]);

                    const err = userRes.error || invRes.error || salesRes.error || metaRes.error || dealerRes.error;
                    if (err) {
                        console.error('[VBK Supabase] exportBackupData query error:', err);
                        return { error: err };
                    }

                    const userRow = userRes.data ? stripSystemFields(userRes.data) : null;
                    const invRows = (invRes.data || []).map(stripSystemFields);
                    const saleRows = (salesRes.data || []).map(stripSystemFields);
                    const metaRow = metaRes.data ? stripSystemFields(metaRes.data) : null;
                    const dealerRow = dealerRes.data ? stripSystemFields(dealerRes.data) : null;

                    const uiProducts = invRows.length ? invRows.map(r => {
                        const cid = Number(r.client_product_id);
                        const prodId = Number.isFinite(cid) && String(cid) === r.client_product_id ? cid : r.client_product_id;
                        const localMatch = ((currentUser && currentUser.products) || []).find(p => String(p.id) === String(prodId));
                        const dbBarcode = r.barcode != null && String(r.barcode).trim() ? String(r.barcode).trim() : '';
                        const unpacked = unpackSerialAndBarcode(r.serial_no, dbBarcode || (localMatch && localMatch.barcode));
                        return {
                            id: prodId,
                            name: r.name,
                            category: r.category || 'Other',
                            brand: r.brand || '',
                            serialNo: unpacked.serialNo,
                            barcode: dbBarcode || unpacked.barcode,
                            grade: r.grade || '',
                            buy: toNum(r.buy_price, 0),
                            sell: toNum(r.sell_price, 0),
                            stock: toNum(r.stock, 0),
                            unit: r.unit || 'pc',
                            expiry: r.expiry || '',
                            image: r.image_url || ''
                        };
                    }) : ((currentUser && currentUser.products) || []);

                    const uiSales = saleRows.length ? saleRows.map(r => ({
                        id: r.client_sale_id,
                        total: toNum(r.total, 0),
                        profit: toNum(r.profit, 0),
                        extra: toNum(r.extra_charge, 0),
                        mode: r.payment_mode || 'Cash',
                        items: Array.isArray(r.items) ? r.items : [],
                        ts: r.sale_ts ? toNum(r.sale_ts, Date.now()) : Date.now(),
                        time: r.sale_time || ''
                    })) : ((currentUser && currentUser.sales) || []);

                    const appData = (userRow && userRow.app_data && typeof userRow.app_data === 'object') ? userRow.app_data : {};

                    return {
                        payload: {
                            version: 2,
                            exportedAt: new Date().toISOString(),
                            app: 'VSmart Store — Your Wish Your Platform',
                            uniqueId: (userRow && userRow.unique_id) || (currentUser && currentUser.uniqueId) || '',
                            shopName: (userRow && userRow.shop_name) || (metaRow && metaRow.app_name) || (currentUser && currentUser.shopName) || '',
                            userProfile: userRow,
                            appMeta: metaRow,
                            dealerProfile: dealerRow,
                            inventory: invRows,
                            salesHistory: saleRows,
                            products: uiProducts,
                            sales: uiSales,
                            expenses: appData.expenses || (currentUser && currentUser.expenses) || [],
                            stockHistory: appData.stockHistory || (currentUser && currentUser.stockHistory) || [],
                            kadan: appData.kadan || (currentUser && currentUser.kadan) || [],
                            notes: appData.notes || (currentUser && currentUser.notes) || [],
                            secretLedger: appData.secretLedger || (currentUser && currentUser.secretLedger) || [],
                            reminders: appData.reminders || (currentUser && currentUser.reminders) || [],
                            requests: appData.requests || (currentUser && currentUser.requests) || [],
                            calendarEvents: appData.calendarEvents || (currentUser && currentUser.calendarEvents) || {}
                        }
                    };
                } catch (err) {
                    console.error('[VBK Supabase] exportBackupData exception:', err);
                    return { error: err };
                }
            }

            async function restoreBackupData(data) {
                const client = await getClient();
                const authUser = await getAuthUser();
                if (!client || !authUser) {
                    return { error: new Error('Please sign in again before restoring your data.') };
                }
                if (!currentUser) {
                    return { error: new Error('No active user session found.') };
                }

                try {
                    const uid = currentUser.uniqueId;
                    const authUid = authUser.id;
                    const nowIso = new Date().toISOString();

                    // 1. Restore Inventory (strip old id/created_at/user_id; enforce current user_id)
                    const rawInv = Array.isArray(data.inventory) && data.inventory.length
                        ? data.inventory
                        : (Array.isArray(data.products) ? data.products : []);
                    if (rawInv.length > 0) {
                        const invMap = new Map();
                        rawInv.forEach((raw, idx) => {
                            if (!raw || typeof raw !== 'object') return;
                            const clean = stripSystemFields(raw);
                            const pid = String(clean.client_product_id || raw.id || `restored-${idx}-${Date.now()}`);
                            invMap.set(pid, {
                                user_id: authUid,
                                client_product_id: pid,
                                name: String(clean.name || 'Item'),
                                category: clean.category || 'Other',
                                brand: clean.brand || '',
                                serial_no: packSerialAndBarcode(clean.serial_no !== undefined ? clean.serial_no : clean.serialNo, clean.barcode),
                                barcode: String(clean.barcode || unpackSerialAndBarcode(clean.serial_no, '').barcode || '').trim(),
                                grade: clean.grade || '',
                                buy_price: toNum(clean.buy_price !== undefined ? clean.buy_price : clean.buy, 0),
                                sell_price: toNum(clean.sell_price !== undefined ? clean.sell_price : clean.sell, 0),
                                stock: toNum(clean.stock, 0),
                                unit: clean.unit || 'pc',
                                expiry: clean.expiry || '',
                                image_url: safeImageUrl(clean.image_url || clean.image),
                                updated_at: nowIso
                            });
                        });
                        const invRows = Array.from(invMap.values());
                        if (invRows.length > 0) {
                            const { error: invErr } = await upsertInventoryRows(client, invRows);
                            if (invErr) throw invErr;
                        }
                    }

                    // 2. Restore Sales / Bill History
                    const rawSales = Array.isArray(data.salesHistory) && data.salesHistory.length
                        ? data.salesHistory
                        : (Array.isArray(data.sales) ? data.sales : []);
                    if (rawSales.length > 0) {
                        const saleMap = new Map();
                        rawSales.forEach((raw, idx) => {
                            if (!raw || typeof raw !== 'object') return;
                            const clean = stripSystemFields(raw);
                            const sid = String(clean.client_sale_id || raw.id || `BILL-RESTORED-${idx}`);
                            saleMap.set(sid, {
                                user_id: authUid,
                                client_sale_id: sid,
                                total: toNum(clean.total, 0),
                                profit: toNum(clean.profit, 0),
                                extra_charge: toNum(clean.extra_charge !== undefined ? clean.extra_charge : clean.extra, 0),
                                payment_mode: clean.payment_mode || clean.mode || 'Cash',
                                items: Array.isArray(clean.items) ? clean.items : [],
                                sale_ts: (clean.sale_ts !== undefined ? clean.sale_ts : clean.ts) ? toNum(clean.sale_ts !== undefined ? clean.sale_ts : clean.ts, null) : null,
                                sale_time: clean.sale_time || clean.time || ''
                            });
                        });
                        const saleRows = Array.from(saleMap.values());
                        if (saleRows.length > 0) {
                            const { error: saleErr } = await client
                                .from('vbk_sales')
                                .upsert(saleRows, { onConflict: 'user_id,client_sale_id' });
                            if (saleErr) throw saleErr;
                        }
                    }

                    // 3. Restore App Settings / Meta (strip id/created_at/user_id; enforce authUid)
                    const cleanMeta = data.appMeta ? stripSystemFields(data.appMeta) : null;
                    const restoredShopName = (cleanMeta && cleanMeta.app_name) || (data.userProfile && data.userProfile.shop_name) || data.shopName || currentUser.shopName || 'VBK Store';
                    const restoredLang = (cleanMeta && cleanMeta.language) || (data.userProfile && data.userProfile.lang) || currentUser.lang || 'en-IN';

                    const { error: metaErr } = await client
                        .from('vbk_app_meta')
                        .upsert({
                            user_id: authUid,
                            app_name: restoredShopName,
                            language: restoredLang,
                            logo_url: (cleanMeta && cleanMeta.logo_url) || null,
                            updated_at: nowIso
                        }, { onConflict: 'user_id' });
                    if (metaErr) throw metaErr;

                    // 4. Restore Dealer Profile if present
                    if (data.dealerProfile && typeof data.dealerProfile === 'object') {
                        const cleanDealer = stripSystemFields(data.dealerProfile);
                        const { error: dlrErr } = await client
                            .from('vbk_dealers')
                            .upsert({
                                user_id: authUid,
                                unique_id: uid,
                                name: cleanDealer.name || restoredShopName,
                                contact_person: cleanDealer.contact_person || currentUser.name || '',
                                phone: cleanDealer.phone || currentUser.phone || '',
                                email: cleanDealer.email || currentUser.gmail || '',
                                district: cleanDealer.district || currentUser.district || '',
                                state: cleanDealer.state || currentUser.state || '',
                                updated_at: nowIso
                            }, { onConflict: 'user_id' });
                        if (dlrErr) console.warn('[VBK Supabase] vbk_dealers restore warning:', dlrErr.message);
                    }

                    // 5. Merge & Restore User Profile + app_data in vbk_users
                    const cleanProf = (data.userProfile && typeof data.userProfile === 'object') ? stripSystemFields(data.userProfile) : {};
                    const restoredAppData = Object.assign({}, currentUser, (cleanProf.app_data && typeof cleanProf.app_data === 'object') ? cleanProf.app_data : {});
                    delete restoredAppData.password;
                    if (Array.isArray(data.products)) restoredAppData.products = data.products;
                    if (Array.isArray(data.sales)) restoredAppData.sales = data.sales;
                    if (Array.isArray(data.expenses)) restoredAppData.expenses = data.expenses;
                    if (Array.isArray(data.stockHistory)) restoredAppData.stockHistory = data.stockHistory;
                    if (Array.isArray(data.kadan)) restoredAppData.kadan = data.kadan;
                    if (Array.isArray(data.notes)) restoredAppData.notes = data.notes;
                    if (Array.isArray(data.secretLedger)) restoredAppData.secretLedger = data.secretLedger;
                    if (Array.isArray(data.reminders)) restoredAppData.reminders = data.reminders;
                    if (Array.isArray(data.requests)) restoredAppData.requests = data.requests;
                    if (data.calendarEvents && typeof data.calendarEvents === 'object') restoredAppData.calendarEvents = data.calendarEvents;
                    restoredAppData.shopName = restoredShopName;
                    restoredAppData.lang = restoredLang;

                    Object.assign(currentUser, restoredAppData, { uniqueId: uid });
                    delete currentUser.password;
                    usersDb[uid] = currentUser;
                    saveUsers();

                    const { error: userErr } = await client
                        .from('vbk_users')
                        .upsert({
                            id: authUid,
                            unique_id: uid,
                            name: cleanProf.name || currentUser.name || uid,
                            phone: cleanProf.phone || currentUser.phone || '',
                            shop_name: restoredShopName,
                            display_name: cleanProf.display_name || currentUser.displayName || '',
                            store_category: cleanProf.store_category || currentUser.storeCategory || 'Retail Shop',
                            state: cleanProf.state || currentUser.state || 'Tamil Nadu',
                            district: cleanProf.district || currentUser.district || '',
                            city: cleanProf.city || currentUser.city || '',
                            gmail: cleanProf.gmail || currentUser.gmail || '',
                            lang: restoredLang,
                            wallet_balance: toNum(cleanProf.wallet_balance !== undefined ? cleanProf.wallet_balance : currentUser.walletBalance, 0),
                            updated_at: nowIso,
                            app_data: buildAppDataSnapshot(currentUser)
                        }, { onConflict: 'id' });
                    if (userErr) throw userErr;

                    // 6. Re-fetch latest data from Supabase immediately for instant UI sync
                    await hydrateFromSupabase(authUid, uid, currentUser.password);
                    return { ok: true };
                } catch (err) {
                    console.error('[VBK Supabase] restoreBackupData error:', err);
                    return { error: err };
                }
            }

            async function signOut(localOnly) {
                clearTimeout(_syncTimer);
                await stopRealtime();
                _authUid = null;
                try {
                    const client = await getClient();
                    if (client) {
                        if (localOnly) await client.auth.signOut({ scope: 'local' });
                        else await client.auth.signOut();
                    }
                } catch (err) {
                    console.error('[VBK Supabase] signOut error:', err);
                }
            }

            async function verifyAdminLogin(adminId, password) {
                try {
                    const client = await getClient();
                    if (!client) return { valid: false, error: 'Service is temporarily unavailable. Please try again.' };
                    const { data, error } = await client.rpc('verify_admin_login', {
                        p_admin_id: String(adminId || '').trim(),
                        p_password: String(password || '')
                    });
                    if (error) {
                        if (!/schema cache|could not find the function/i.test(String(error.message || ''))) {
                            console.warn('[VBK Supabase] verify_admin_login RPC warning:', error.message);
                        }
                        return { valid: false, rpcError: error };
                    }
                    return (data && typeof data === 'object') ? data : { valid: false };
                } catch (err) {
                    console.error('[VBK Supabase] verifyAdminLogin exception:', err);
                    return { valid: false, rpcError: err };
                }
            }

            async function verifyAdminSession(token) {
                try {
                    if (!token) return { valid: false };
                    const client = await getClient();
                    if (!client) return { valid: false };
                    const { data, error } = await client.rpc('verify_admin_session', { p_token: token });
                    if (error) return { valid: false, error };
                    return (data && typeof data === 'object') ? data : { valid: false };
                } catch (err) {
                    return { valid: false };
                }
            }

            async function adminLogoutSession(token) {
                try {
                    if (!token) return;
                    const client = await getClient();
                    if (client) await client.rpc('admin_logout_session', { p_token: token });
                } catch (e) { }
            }

            async function isReservedAdminId(candidateId) {
                try {
                    const client = await getClient();
                    if (!client || !candidateId) return false;
                    const { data, error } = await client.rpc('is_reserved_admin_id', {
                        p_id: String(candidateId).trim()
                    });
                    if (error) return false;
                    return Boolean(data);
                } catch (e) {
                    return false;
                }
            }

            async function adminListCustomers(token) {
                try {
                    if (!token || token === 'supabase-role-session') return null;
                    const client = await getClient();
                    if (!client) return null;
                    const { data, error } = await client.rpc('admin_list_customers', { p_token: token });
                    if (error) {
                        console.warn('[VBK Supabase] admin_list_customers warning:', error.message);
                        return null;
                    }
                    return Array.isArray(data) ? data : null;
                } catch (err) {
                    return null;
                }
            }

            async function adminUpdateCustomer(token, payload) {
                try {
                    const client = await getClient();
                    if (!client || !token || !payload) return { ok: false };
                    const { data, error } = await client.rpc('admin_update_customer_profile', {
                        p_token: token,
                        p_target_id: payload.targetUniqueId,
                        p_new_unique_id: payload.newUniqueId || payload.targetUniqueId,
                        p_name: payload.name || '',
                        p_shop_name: payload.shopName || '',
                        p_place: payload.place || '',
                        p_state: payload.state || 'Tamil Nadu',
                        p_gmail: payload.gmail || '',
                        p_phone: payload.phone || '',
                        p_notes: payload.notes || '',
                        p_ledger_balance: Number(payload.ledgerBalance || 0)
                    });
                    if (!error) return { ok: true, data };
                    console.warn('[VBK Supabase] admin_update_customer_profile warning:', error.message);
                    return { ok: false, error };
                } catch (err) {
                    return { ok: false, error: err };
                }
            }

            async function adminResetCustomerPassword(token, targetId, newPassword) {
                try {
                    const client = await getClient();
                    if (!client || !token || !targetId || !newPassword) return { ok: false };
                    const { data, error } = await client.rpc('admin_reset_customer_password', {
                        p_token: token,
                        p_target_id: String(targetId).trim(),
                        p_new_password: String(newPassword).trim()
                    });
                    if (error) {
                        console.warn('[VBK Supabase] admin_reset_customer_password warning:', error.message);
                        return { ok: false, error };
                    }
                    return { ok: true, data };
                } catch (err) {
                    return { ok: false, error: err };
                }
            }

            async function adminSetCustomerAccess(token, targetId, status, accessType, trialExpiresAtIso) {
                try {
                    const client = await getClient();
                    if (!client || !token || !targetId) return { ok: false, error: new Error('Missing admin session or target ID') };
                    const { data, error } = await client.rpc('admin_set_customer_access', {
                        p_token: token,
                        p_target_id: String(targetId).trim(),
                        p_status: String(status || 'active'),
                        p_access_type: String(accessType || 'trial'),
                        p_trial_expires_at: trialExpiresAtIso || null
                    });
                    if (!error) return { ok: true, data };

                    // Direct RLS fallback when authenticated Admin has Supabase RLS UPDATE rights
                    const msg = String(error.message || '').toLowerCase();
                    if (msg.includes('function') || msg.includes('schema cache')) {
                        const cleanSt = String(status || 'active').toLowerCase();
                        const cleanType = String(accessType || 'trial').toLowerCase();
                        const isBlocked = ['revoked', 'expired', 'disabled', 'deactivated'].includes(cleanSt);
                        const updRes = await client
                            .from('vbk_users')
                            .update({
                                status: cleanSt,
                                access_type: cleanType,
                                trial_expires_at: cleanType === 'permanent' ? null : (trialExpiresAtIso || null),
                                deactivated: isBlocked,
                                disabled: isBlocked,
                                updated_at: new Date().toISOString()
                            })
                            .eq('unique_id', String(targetId).trim())
                            .select()
                            .maybeSingle();
                        if (!updRes.error && updRes.data) return { ok: true, data: updRes.data };
                        return { ok: false, error: updRes.error || error };
                    }

                    console.warn('[VBK Supabase] admin_set_customer_access warning:', error.message);
                    return { ok: false, error };
                } catch (err) {
                    return { ok: false, error: err };
                }
            }

            async function adminForceLogoutUser(token, targetId) {
                try {
                    const client = await getClient();
                    if (!client || !token || !targetId) return { ok: false };
                    const { data, error } = await client.rpc('admin_force_logout_user', {
                        p_token: token,
                        p_target_id: String(targetId).trim()
                    });
                    if (!error) return { ok: true, data };
                    const msg = String(error.message || '').toLowerCase();
                    if (msg.includes('function') || msg.includes('schema cache')) {
                        const upd = await client
                            .from('vbk_users')
                            .update({ active_session_token: null, updated_at: new Date().toISOString() })
                            .eq('unique_id', String(targetId).trim())
                            .select()
                            .maybeSingle();
                        if (!upd.error) return { ok: true, data: upd.data };
                        return { ok: false, error: upd.error };
                    }
                    return { ok: false, error };
                } catch (err) {
                    return { ok: false, error: err };
                }
            }

            async function adminDeleteCustomer(token, targetUniqueId, targetUuid = '') {
                try {
                    const client = await getClient();
                    if (!client || !token || (!targetUniqueId && !targetUuid)) return { ok: false };
                    if (targetUuid && /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(String(targetUuid))) {
                        const fullRes = await client.rpc('delete_user_completely', {
                            target_user_id: String(targetUuid)
                        });
                        if (!fullRes.error) return { ok: true, data: fullRes.data };
                        return { ok: false, error: fullRes.error };
                    }
                    const { data, error } = await client.rpc('admin_delete_customer', {
                        p_token: token,
                        p_target_unique_id: targetUniqueId
                    });
                    if (!error) return { ok: true, data };
                    return { ok: false, error };
                } catch (err) {
                    return { ok: false, error: err };
                }
            }

            async function createSpecialAccessLink(token, hours, allowStock) {
                try {
                    const client = await getClient();
                    if (!client || !token) return { ok: false };
                    const { data, error } = await client.rpc('create_special_access_link', {
                        p_token: String(token),
                        p_hours: Number(hours || 3),
                        p_allow_stock: Boolean(allowStock)
                    });
                    if (error) return { ok: false, error };
                    return { ok: true, data };
                } catch (err) {
                    return { ok: false, error: err };
                }
            }

            async function revokeSpecialAccessLink(token) {
                try {
                    const client = await getClient();
                    if (!client || !token) return { ok: false };
                    const { data, error } = await client.rpc('revoke_special_access_link', {
                        p_token: String(token)
                    });
                    if (error) return { ok: false, error };
                    return { ok: true, data };
                } catch (err) {
                    return { ok: false, error: err };
                }
            }

            async function redeemSpecialAccessLink(token) {
                try {
                    const client = await getClient();
                    if (!client || !token) return { valid: false, reason: 'unavailable' };
                    const { data, error } = await client.rpc('redeem_special_access_link', {
                        p_token: String(token)
                    });
                    if (error) return { valid: false, reason: 'rpc_error', error };
                    return (data && typeof data === 'object') ? data : { valid: false, reason: 'invalid' };
                } catch (err) {
                    return { valid: false, reason: 'exception', error: err };
                }
            }

            async function specialAccessSyncStore(token, products, sales) {
                try {
                    const client = await getClient();
                    if (!client || !token) return { ok: false };
                    const { data, error } = await client.rpc('special_access_sync_store', {
                        p_token: String(token),
                        p_products: Array.isArray(products) ? products : null,
                        p_sales: Array.isArray(sales) ? sales : null
                    });
                    if (error) {
                        const em = String(error.message || '').toLowerCase();
                        return { ok: false, expired: em.includes('expired'), error };
                    }
                    return { ok: true, data };
                } catch (err) {
                    return { ok: false, error: err };
                }
            }

            async function adminUpsertWholesalePost(token, post) {
                try {
                    const client = await getClient();
                    if (!client || !token || !post) return { ok: false };
                    const fullPayload = {
                        p_token: token,
                        p_client_post_id: String(post.id),
                        p_title: post.name || '',
                        p_category: post.category || 'Grocery',
                        p_price: Number(post.price || 0),
                        p_unit: post.unit || '',
                        p_district: post.district || '',
                        p_grade: post.grade || '',
                        p_offer_ends: post.offerEnds || '',
                        p_description: post.notes || '',
                        p_posted_at: post.postedAt || new Date().toLocaleString(),
                        p_image_url: post.imageUrl || post.image || '',
                        p_moq: Math.max(1, Number(post.moq || 1)),
                        p_stock_qty: Math.max(0, Number(post.stockQty ?? 100)),
                        p_specs: post.specs || ''
                    };
                    let { data, error } = await client.rpc('admin_upsert_b2b_post', fullPayload);
                    if (error && String(error.message || '').toLowerCase().includes('function')) {
                        const legacyRes = await client.rpc('admin_upsert_b2b_post', {
                            p_token: token,
                            p_client_post_id: String(post.id),
                            p_title: post.name || '',
                            p_category: post.category || 'Grocery',
                            p_price: Number(post.price || 0),
                            p_unit: post.unit || '',
                            p_district: post.district || '',
                            p_grade: post.grade || '',
                            p_offer_ends: post.offerEnds || '',
                            p_description: post.notes || '',
                            p_posted_at: post.postedAt || new Date().toLocaleString()
                        });
                        data = legacyRes.data;
                        error = legacyRes.error;
                    }
                    if (error) {
                        console.warn('[VBK Supabase] admin_upsert_b2b_post warning:', error.message);
                        return { ok: false, error };
                    }
                    return { ok: true, data };
                } catch (err) {
                    return { ok: false, error: err };
                }
            }

            async function adminDeleteWholesalePost(token, clientPostId) {
                try {
                    const client = await getClient();
                    if (!client || !token || !clientPostId) return { ok: false };
                    const { error } = await client.rpc('admin_delete_b2b_post', {
                        p_token: token,
                        p_client_post_id: String(clientPostId)
                    });
                    return error ? { ok: false, error } : { ok: true };
                } catch (err) {
                    return { ok: false, error: err };
                }
            }

            async function adminUpdateB2BOrderStatus(token, ticketId, status, extra = {}) {
                try {
                    const client = await getClient();
                    if (!client || !token || !ticketId) return { ok: false };
                    let { error } = await client.rpc('admin_update_b2b_order_status', {
                        p_token: token,
                        p_order_number: String(ticketId),
                        p_status: status != null ? String(status) : null,
                        p_courier_name: extra.courierName !== undefined ? String(extra.courierName || '') : null,
                        p_tracking_number: extra.trackingNumber !== undefined ? String(extra.trackingNumber || '') : null,
                        p_tracking_url: extra.trackingUrl !== undefined ? String(extra.trackingUrl || '') : null,
                        p_admin_response: extra.adminResponse !== undefined ? String(extra.adminResponse || '') : null,
                        p_buyer_message: extra.buyerMessage !== undefined ? String(extra.buyerMessage || '') : null
                    });
                    if (error && String(error.message || '').toLowerCase().includes('function')) {
                        const legacyRes = await client.rpc('admin_update_b2b_order_status', {
                            p_token: token,
                            p_order_number: String(ticketId),
                            p_status: String(status || '')
                        });
                        error = legacyRes.error;
                    }
                    return error ? { ok: false, error } : { ok: true };
                } catch (err) {
                    return { ok: false, error: err };
                }
            }

            function rebuildBarcodeCache(products) {
                const map = new Map();
                const compactList = [];
                const norm = s => String(s || '').trim().replace(/[^0-9a-z]/gi, '').toLowerCase();
                const strip0 = s => s.replace(/^0+/, '') || '0';
                (Array.isArray(products) ? products : []).forEach(p => {
                    if (!p) return;
                    let addedProd = false;
                    [p.barcode, p.serialNo].forEach(field => {
                        if (!field) return;
                        String(field).split(/[\s,;]+/).forEach(part => {
                            const c = norm(part);
                            if (!c) return;
                            map.set(c, p);
                            map.set(strip0(c), p);
                            if (!addedProd) {
                                compactList.push({
                                    c, s0: strip0(c),
                                    id: p.id, name: String(p.name || 'Item'),
                                    sell: Number(p.sell || 0), buy: Number(p.buy || 0),
                                    unit: String(p.unit || 'pcs'), category: String(p.category || ''),
                                    barcode: String(p.barcode || part), stock: Number(p.stock || 0)
                                });
                                addedProd = true;
                            }
                        });
                    });
                });
                window.vbkBarcodeLookupCache = map;
                try {
                    const uid = (window.currentUser && window.currentUser.uniqueId) || localStorage.getItem('vbk_active_id_v9') || '';
                    if (uid) {
                        localStorage.setItem('vbk_offline_bc_meta_' + uid, JSON.stringify({ count: compactList.length, at: Date.now() }));
                        if (typeof window.__vbkIdbKv === 'function') {
                            window.__vbkIdbKv('barcodes:' + uid, compactList).catch(() => {});
                        }
                        if (typeof window.__v183RefreshBarcodeSyncUi === 'function') window.__v183RefreshBarcodeSyncUi();
                    }
                } catch (_) {}
                return map;
            }

            let _flushingOffline = false;
            async function flushPendingOfflineData(silent = true) {
                if (_flushingOffline || !navigator.onLine || !currentUser || !currentUser.uniqueId) {
                    return { ok: false, offline: !navigator.onLine };
                }
                const delIds = Array.isArray(currentUser.pendingDeletedProductIds) ? [...currentUser.pendingDeletedProductIds] : [];
                const offQ = Array.isArray(currentUser.offlineBillsQueue) ? currentUser.offlineBillsQueue : [];
                if (!delIds.length && !offQ.length && !currentUser.pendingCloudSync) {
                    if (typeof refreshOfflineSyncBanner === 'function') refreshOfflineSyncBanner();
                    return { ok: true, nothingPending: true };
                }
                _flushingOffline = true;
                try {
                    const client = await getClient();
                    const authUser = await getAuthUser();
                    if (!client || !authUser) return { ok: false };

                    let deletedCount = 0;
                    if (delIds.length) {
                        const delRes = await vbkDeleteCloudIdsBatch(delIds, currentUser.uniqueId);
                        deletedCount = delRes.deleted || 0;
                        if (delRes.ok) {
                            /* keep tombstones (see vbkDeleteCloudIdsBatch) */
                        } else if (delRes.remaining && delRes.remaining.length < delIds.length) {
                            currentUser.pendingDeletedProductIds = delRes.remaining;
                        }
                    }

                    let billCount = 0;
                    if (offQ.length && typeof window.syncOfflineBillsToHistory === 'function') {
                        const billRes = await window.syncOfflineBillsToHistory(true);
                        if (billRes && billRes.count) billCount = billRes.count;
                    }

                    const syncRes = await syncUserToCloud(currentUser);
                    if (syncRes && syncRes.ok) {
                        currentUser.pendingCloudSync = false;
                        if (typeof saveUsers === 'function') saveUsers();
                        if (typeof renderAll === 'function') renderAll();
                        if (typeof refreshOfflineSyncBanner === 'function') refreshOfflineSyncBanner();
                        if (!silent && (billCount > 0 || deletedCount > 0) && typeof showVbkToast === 'function') {
                            showVbkToast(`☁️ Auto-synced ${billCount} offline bill(s) & stock updates to cloud!`, 'success');
                        }
                    }
                    return syncRes;
                } catch (err) {
                    console.warn('[VBK Supabase] flushPendingOfflineData warning:', err);
                    return { ok: false, error: err };
                } finally {
                    _flushingOffline = false;
                }
            }

            return {
                getClient,
                isApplyingRemote: () => _applyingRemote,
                getAuthUid: () => _authUid,
                ensureAuthSession,
                verifyAdminLogin,
                verifyAdminSession,
                adminLogoutSession,
                isReservedAdminId,
                adminListCustomers,
                adminUpdateCustomer,
                adminResetCustomerPassword,
                adminSetCustomerAccess,
                adminForceLogoutUser,
                adminDeleteCustomer,
                fetchEssentialAccessProfile,
                fetchFreshUserProfileBySession,
                claimDeviceSession,
                getLocalDeviceToken,
                clearLocalDeviceToken,
                hydrateB2BFromSupabase,
                startB2BRealtime,
                checkMyAccessNow,
                expireMyTrial,
                createSpecialAccessLink,
                revokeSpecialAccessLink,
                redeemSpecialAccessLink,
                specialAccessSyncStore,
                adminUpsertWholesalePost,
                adminDeleteWholesalePost,
                adminUpdateB2BOrderStatus,
                sendB2BOrderMessage,
                syncUserToCloud,
                upsertProductBarcodeToSupabase,
                rebuildBarcodeCache,
                scheduleUserSync,
                flushUserSync,
                flushPendingOfflineData,
                deleteInventoryItem,
                upsertB2BPost,
                deleteB2BPost,
                upsertB2BOrder,
                updateB2BOrderStatus,
                sendNotification,
                markNotificationsRead,
                uploadFileToStorage,
                refreshSignedUrl,
                signedUrlExpiryMs,
                deleteStorageFile,
                sendChatMessage,
                hydrateFromSupabase,
                refreshInventoryFromCloud,
                exportBackupData: async () => ({ error: new Error('Backup disabled in Supabase-only mode') }),
                restoreBackupData: async () => ({ error: new Error('Restore disabled in Supabase-only mode') }),
                startRealtime,
                stopRealtime,
                resumeActiveSession,
                updatePassword,
                signOut
            };
        })();

        // V STORE ACCESS CONTROL, TRIAL COUNTDOWN & INSTANT FORCE-LOGOUT ENGINE
        let _trialWatchdogInterval = null;
        let _trialExactTimeout = null;
        let _forceLogoutInProgress = false;

        function evaluateUserAccessState(u) {
            if (!u || typeof u !== 'object') {
                return { allowed: false, state: 'revoked', accessType: 'trial', expiresAtMs: null, remainingMs: 0 };
            }
            const rawStatus = String(u.status || (u.deactivated || u.disabled ? 'disabled' : 'pending')).trim().toLowerCase();
            const accessType = String(u.accessType || u.access_type || 'trial').toLowerCase() === 'permanent' ? 'permanent' : 'trial';
            const rawExp = u.trialExpiresAt ?? u.trial_expires_at ?? null;
            const expMs = rawExp ? Date.parse(rawExp) : NaN;
            const hasValidExp = Number.isFinite(expMs);

            if (u.disabled || u.deactivated || rawStatus === 'disabled' || rawStatus === 'deactivated') {
                return { allowed: false, state: 'disabled', accessType, expiresAtMs: hasValidExp ? expMs : null, remainingMs: 0 };
            }
            if (rawStatus === 'revoked') {
                return { allowed: false, state: 'revoked', accessType, expiresAtMs: hasValidExp ? expMs : null, remainingMs: 0 };
            }
            if (rawStatus === 'expired') {
                return { allowed: false, state: 'expired', accessType, expiresAtMs: hasValidExp ? expMs : null, remainingMs: 0 };
            }
            if (rawStatus !== 'active') {
                return { allowed: false, state: 'pending', accessType, expiresAtMs: hasValidExp ? expMs : null, remainingMs: 0 };
            }
            if (accessType === 'permanent') {
                return { allowed: true, state: 'active', accessType: 'permanent', expiresAtMs: null, remainingMs: null };
            }
            const remMs = hasValidExp ? (expMs - Date.now()) : 0;
            if (!hasValidExp) {
                /* v170: Admin active pannitu expiry set pannala-na expired-nu veliya thalla kudathu */
                return { allowed: true, state: 'active', accessType: 'trial', expiresAtMs: null, remainingMs: null };
            }
            if (remMs <= 0) {
                return { allowed: false, state: 'expired', accessType: 'trial', expiresAtMs: hasValidExp ? expMs : null, remainingMs: 0 };
            }
            return { allowed: true, state: 'active', accessType: 'trial', expiresAtMs: expMs, remainingMs: remMs };
        }
        window.evaluateUserAccessState = evaluateUserAccessState;

        function formatRemainingCountdown(ms) {
            const totalSec = Math.max(0, Math.floor(Number(ms || 0) / 1000));
            const days = Math.floor(totalSec / 86400);
            const hrs = Math.floor((totalSec % 86400) / 3600);
            const mins = Math.floor((totalSec % 3600) / 60);
            const secs = totalSec % 60;
            if (days >= 1) return `${days}d ${String(hrs).padStart(2, '0')}h`;
            if (hrs >= 1) return `${hrs}h ${String(mins).padStart(2, '0')}m`;
            return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
        }

        function showAuthStatusBanner(kind, title, body) {
            const box = document.getElementById('authStatusBanner');
            const ttl = document.getElementById('authStatusBannerTitle');
            const bd = document.getElementById('authStatusBannerBody');
            if (!box || !ttl || !bd) return;
            const styles = {
                pending: 'p-3.5 rounded-2xl border border-amber-400/60 bg-amber-500/15 text-amber-100 text-xs font-bold space-y-1.5 shadow-lg',
                sent: 'p-3.5 rounded-2xl border border-emerald-400/60 bg-emerald-500/15 text-emerald-100 text-xs font-bold space-y-1.5 shadow-lg',
                revoked: 'p-3.5 rounded-2xl border border-rose-500/70 bg-rose-500/20 text-rose-100 text-xs font-bold space-y-1.5 shadow-lg',
                expired: 'p-3.5 rounded-2xl border border-orange-400/70 bg-orange-500/20 text-orange-100 text-xs font-bold space-y-1.5 shadow-lg'
            };
            box.className = styles[kind] || styles.revoked;
            ttl.textContent = title || '';
            bd.textContent = body || '';
            box.classList.remove('hidden');
        }
        window.showAuthStatusBanner = showAuthStatusBanner;

        function hideAuthStatusBanner() {
            document.getElementById('authStatusBanner')?.classList.add('hidden');
        }
        window.hideAuthStatusBanner = hideAuthStatusBanner;

        function updateTrialUiBadges() {
            const hdrBadge = document.getElementById('hdrTrialBadge');
            const drawerPill = document.getElementById('drawerTrialStatusPill');
            // Trial status badge is always hidden on the main starting/dashboard header;
            // display it exclusively inside the top-right profile drawer menu.
            hdrBadge?.classList.add('hidden');
            if (!window.currentUser) {
                drawerPill?.classList.add('hidden');
                return;
            }
            const info = evaluateUserAccessState(window.currentUser);
            if (info.accessType === 'permanent' && info.allowed) {
                if (drawerPill && drawerPill.textContent !== '✓ Permanent Access Active') {
                    drawerPill.textContent = '✓ Permanent Access Active';
                    drawerPill.className = 'mt-1 inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 border border-emerald-400/40 text-emerald-200';
                }
                return;
            }
            if (info.accessType === 'trial' && info.expiresAtMs) {
                const daysLeft = Math.max(0, Math.ceil(info.remainingMs / 86400000));
                const dayTxt = daysLeft === 1 ? '1 day left' : `${daysLeft} days left`;
                const countdown = formatRemainingCountdown(info.remainingMs);
                if (drawerPill) {
                    drawerPill.textContent = `⏱️ Trial Period · ${dayTxt} (${countdown}) · Ends ${new Date(info.expiresAtMs).toLocaleDateString()}`;
                    drawerPill.className = 'mt-1 inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 border border-amber-300/40 text-amber-200';
                }
            } else {
                drawerPill?.classList.add('hidden');
            }
        }
        window.updateTrialUiBadges = updateTrialUiBadges;

        function stopTrialCountdownWatchdog() {
            if (_trialWatchdogInterval) {
                clearInterval(_trialWatchdogInterval);
                _trialWatchdogInterval = null;
            }
            if (_trialExactTimeout) {
                clearTimeout(_trialExactTimeout);
                _trialExactTimeout = null;
            }
        }
        window.stopTrialCountdownWatchdog = stopTrialCountdownWatchdog;

        function startTrialCountdownWatchdog() {
            stopTrialCountdownWatchdog();
            if (!window.currentUser) return;
            updateTrialUiBadges();
            const checkTick = async () => {
                if (!window.currentUser) {
                    stopTrialCountdownWatchdog();
                    return;
                }
                const info = evaluateUserAccessState(window.currentUser);
                updateTrialUiBadges();
                if (!info.allowed) {
                    stopTrialCountdownWatchdog();
                    if (info.state === 'expired' && window.vbkSupabaseSync && typeof window.vbkSupabaseSync.expireMyTrial === 'function') {
                        try { await window.vbkSupabaseSync.expireMyTrial(); } catch (_) { }
                    }
                    await forceReverifyLogout(
                        'Re-verification Needed — Your session was ended or trial expired. Please contact Admin for approval.',
                        info.state,
                        window.currentUser?.uniqueId
                    );
                }
            };
            checkTick();
            _trialWatchdogInterval = setInterval(checkTick, 5000);
            const initInfo = evaluateUserAccessState(window.currentUser);
            if (initInfo.allowed && initInfo.accessType === 'trial' && Number.isFinite(initInfo.remainingMs) && initInfo.remainingMs > 0 && initInfo.remainingMs <= 3600000) {
                _trialExactTimeout = setTimeout(checkTick, initInfo.remainingMs + 25);
            }
        }
        window.startTrialCountdownWatchdog = startTrialCountdownWatchdog;

        async function forceReverifyLogout(bannerMsg, reasonState = 'revoked', uidHint = '') {
            if (_forceLogoutInProgress) return;
            _forceLogoutInProgress = true;
            try {
                stopTrialCountdownWatchdog();
                const targetUid = uidHint || (window.currentUser && currentUser.uniqueId) || localStorage.getItem(KEYS.activeId) || '';
                try {
                    continuousVoiceActive = false;
                    isSpeaking = false;
                    isListening = false;
                    if (typeof stopAllAiAudioPlayback === 'function') stopAllAiAudioPlayback();
                    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                    if (recognition) { try { recognition.abort(); } catch (e) { } }
                } catch (e) { }

                if (typeof clearInterval === 'function' && typeof empCountdownInterval !== 'undefined') {
                    try { clearInterval(empCountdownInterval); } catch (_) { }
                }
                if (typeof sessionStorage !== 'undefined') {
                    try {
                        sessionStorage.removeItem('vbk_emp_temp_session_v1');
                        sessionStorage.removeItem('vbk_emp_temp_session_v46');
                    } catch (_) { }
                }

                // Clear local session, active device token & cached user data on this device
                if (typeof setActiveAdminSession === 'function') setActiveAdminSession(null);
                if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.clearLocalDeviceToken === 'function') {
                    window.vbkSupabaseSync.clearLocalDeviceToken();
                }
                localStorage.removeItem(KEYS.activeId);
                localStorage.removeItem('vbk_logged_in_user');
                if (targetUid && usersDb && usersDb[targetUid]) {
                    usersDb[targetUid].status = reasonState === 'pending' ? 'pending' : (reasonState === 'expired' ? 'expired' : (reasonState === 'disabled' ? 'disabled' : 'revoked'));
                    usersDb[targetUid].deactivated = (reasonState !== 'pending' && reasonState !== 'session_replaced');
                    usersDb[targetUid].disabled = (reasonState === 'disabled');
                    if (reasonState !== 'pending') {
                        delete usersDb[targetUid];
                    }
                    saveUsers();
                }
                currentUser = null;

                if (window.__v155WipeAccountLocalData) {
                    try { window.__v155WipeAccountLocalData(); } catch (_) { }
                }
                if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.signOut === 'function') {
                    await window.vbkSupabaseSync.signOut(reasonState === 'session_replaced').catch(() => { });
                }

                [
                    'vbkWebsiteShell',
                    'vStoreWelcomeOverlay',
                    'profileDrawer',
                    'identitySessionModal',
                    'myPostsManagerModal',
                    'chatDrawer',
                    'transactionModal',
                    'ticketModal',
                    'aiDrawer',
                    'receiptModal',
                    'vbkPhotoBillingModal',
                    'vbkFullBillingAiModal',
                    'vbkBarcodeScannerModal',
                    'mainApp',
                    'officialPortalView',
                    'customerAdminPortalView',
                    'floatingAiBtn',
                    'floatingChatBtn',
                    'leftHubDrawer'
                ].forEach(id => {
                    const el = document.getElementById(id);
                    if (el) el.classList.add('hidden');
                });
                document.getElementById('hdrTrialBadge')?.classList.add('hidden');

                document.getElementById('authScreen')?.classList.remove('hidden');
                if (window.__vbkActiveAuthTab !== 'signup') switchAuthTab('login', true);

                const isPending = reasonState === 'pending';
                const bannerTitle = isPending
                    ? '⏳ Account Awaiting Admin Approval'
                    : (reasonState === 'session_replaced'
                        ? '📱 Another Device Entered'
                        : (reasonState === 'disabled'
                            ? '🚫 Account Disabled'
                            : (reasonState === 'expired' ? '⏳ Trial Expired' : '🔒 Re-verification Needed')));
                const finalBannerMsg = bannerMsg || (isPending
                    ? 'Your account is awaiting Admin Approval.'
                    : 'Re-verification Needed — Your session was ended or trial expired. Please contact Admin for approval.');
                showAuthStatusBanner(
                    isPending ? 'pending' : (reasonState === 'expired' ? 'expired' : 'revoked'),
                    bannerTitle,
                    finalBannerMsg
                );
                if (reasonState === 'session_replaced') {
                    setTimeout(() => { try { alert(finalBannerMsg); } catch (_) { } }, 40);
                }
            } finally {
                _forceLogoutInProgress = false;
            }
        }
        window.forceReverifyLogout = forceReverifyLogout;

        // AUTH, FORGET PASSWORD & LOGOUT
        window.__vbkActiveAuthTab = window.__vbkActiveAuthTab || 'login';
        function switchAuthTab(tab, keepBanner = false) {
            window.__vbkActiveAuthTab = (tab === 'signup') ? 'signup' : 'login';
            if (!keepBanner) hideAuthStatusBanner();
            document.getElementById('authTab_login').className = tab === 'login' ? 'py-2.5 rounded-xl bg-emerald-500 text-slate-950 shadow' : 'py-2.5 rounded-xl text-slate-300';
            document.getElementById('authTab_signup').className = tab === 'signup' ? 'py-2.5 rounded-xl bg-emerald-500 text-slate-950 shadow' : 'py-2.5 rounded-xl text-slate-300';
            document.getElementById('forgotPasswordBox').classList.add('hidden');
            document.getElementById('loginBox').classList.toggle('hidden', tab !== 'login');
            document.getElementById('signupBox').classList.toggle('hidden', tab !== 'signup');
            if (tab === 'signup' && !window.__v165SignupSaved) {
                const s1 = document.getElementById('signupStep1');
                const s2 = document.getElementById('signupStep2');
                if (s1 && s2) { s1.classList.remove('hidden'); s2.classList.add('hidden'); }
            }
        }

        function openForgotPasswordBox() {
            document.getElementById('loginBox').classList.add('hidden');
            document.getElementById('signupBox').classList.add('hidden');
            document.getElementById('fpStep1').classList.remove('hidden');
            document.getElementById('fpStep2').classList.add('hidden');
            document.getElementById('fpOtpBox').classList.add('hidden');
            document.getElementById('forgotPasswordBox').classList.remove('hidden');
        }

        function closeForgotPasswordBox() {
            document.getElementById('forgotPasswordBox').classList.add('hidden');
            document.getElementById('loginBox').classList.remove('hidden');
        }

        function sendForgotOtp() {
            const contact = (document.getElementById('fpContactInput').value || '').trim().toLowerCase();
            if (!contact) return alert('Enter your registered Phone Number or Gmail');

            const user = Object.values(usersDb).find(u =>
                (u.phone && u.phone.replace(/\D/g, '') === contact.replace(/\D/g, '') && contact.replace(/\D/g, '').length >= 10) ||
                (u.gmail && u.gmail.toLowerCase() === contact)
            );

            if (!user) return alert('No registered account found with this Phone or Gmail.');

            fpMatchedUserId = user.uniqueId;
            fpOtpCode = String(Math.floor(100000 + Math.random() * 900000));
            document.getElementById('fpOtpBox').classList.remove('hidden');
            document.getElementById('fpOtpNotice').innerHTML =
                `Recovery OTP for <b>${contact}</b>: <span class="font-mono font-black text-white bg-indigo-700 px-2 py-0.5 rounded">${fpOtpCode}</span>`;
        }

        function verifyForgotOtp() {
            const code = (document.getElementById('fpOtpInput').value || '').trim();
            if (!fpOtpCode || code !== fpOtpCode) return alert('Enter valid 6-digit OTP');
            document.getElementById('fpMatchedId').textContent = fpMatchedUserId;
            document.getElementById('fpStep1').classList.add('hidden');
            document.getElementById('fpStep2').classList.remove('hidden');
        }

        function validateVbkPassword(pwd) {
            const val = (pwd || '').trim();
            if (!val) return { ok: false, msg: 'Enter a password (minimum 5 characters, no symbols).' };
            if (/[^A-Za-z0-9]/.test(val)) return { ok: false, msg: 'Symbols and spaces are not allowed in password. Use letters and numbers only.' };
            if (val.length < 8) return { ok: false, msg: 'Password must be at least 8 characters/digits long.' };
            return { ok: true, val };
        }

        function sanitizePasswordField(inp, hintId) {
            if (!inp) return;
            const raw = inp.value || '';
            const hadInvalid = /[^A-Za-z0-9]/.test(raw);
            const cleaned = raw.replace(/[^A-Za-z0-9]/g, '');
            if (cleaned !== raw) inp.value = cleaned;
            const hint = document.getElementById(hintId);
            if (!hint) return;
            if (hadInvalid) {
                hint.textContent = '⚠️ Symbols & spaces are not allowed! Letters & numbers only.';
                hint.className = 'text-[10px] text-rose-400 font-bold mt-1';
            } else if (cleaned.length === 0) {
                hint.textContent = 'Minimum 5 characters • Letters & numbers only (symbols not allowed)';
                hint.className = 'text-[10px] text-slate-400 mt-1';
            } else if (cleaned.length < 8) {
                hint.textContent = `Enter ${5 - cleaned.length} more character(s) (minimum 5)`;
                hint.className = 'text-[10px] text-amber-300 font-bold mt-1';
            } else {
                hint.textContent = '✓ Strong valid password (5+ chars, no symbols)';
                hint.className = 'text-[10px] text-emerald-400 font-bold mt-1';
            }
        }

        async function saveForgotNewPassword() {
            const newPass = (document.getElementById('fpNewPassword').value || '').trim();
            const chk = validateVbkPassword(newPass);
            if (!chk.ok) return alert(chk.msg);
            const u = usersDb[fpMatchedUserId];
            if (!u) return alert('Account not found');
            delete u.password;
            saveUsers();
            if (window.vbkSupabaseSync) {
                await window.vbkSupabaseSync.updatePassword(newPass);
            }
            document.getElementById('fpNewPassword').value = '';
            document.getElementById('fpContactInput').value = '';
            document.getElementById('fpOtpInput').value = '';
            fpMatchedUserId = null; fpOtpCode = null;
            const gate = evaluateUserAccessState(u);
            if (!gate.allowed) {
                switchAuthTab('login', true);
                const msg = gate.state === 'pending'
                    ? 'Your account is awaiting Admin Approval.'
                    : 'Re-verification Needed: Your access has expired or been revoked by Admin. Contact VSmart Store Support to reactivate.';
                showAuthStatusBanner(gate.state === 'pending' ? 'pending' : 'revoked', gate.state === 'pending' ? '⏳ Account Awaiting Admin Approval' : '🔒 Re-verification Needed', msg);
                alert(msg);
                return;
            }
            currentUser = u;
            localStorage.setItem(KEYS.activeId, u.uniqueId);
            if (window.vbkSupabaseSync) {
                await window.vbkSupabaseSync.syncUserToCloud(currentUser, { isLogin: true });
            }
            document.getElementById('authScreen').classList.add('hidden');
            openMainApp();
        }

        let _isLoginSubmitting = false;

        window.__v146Welcome = { playing: false, doneUid: '', t1: 0, t2: 0, safety: 0, shownAt: 0, count: 0 };
        window.__v146HideWelcomeHard = function () {
            const ov = document.getElementById('vStoreWelcomeOverlay');
            if (ov) {
                ov.classList.add('hidden', 'vstore-welcome-exit', 'pointer-events-none');
                ov.classList.remove('is-typing');
                ov.style.display = 'none';
                ov.style.opacity = '0';
                ov.style.visibility = 'hidden';
                ov.style.pointerEvents = 'none';
                ov.style.zIndex = '-1';
            }
        };
        /* v147: 2nd post-login intro REMOVED per user request (keep ONLY original #v9Intro!) */
        function playVStoreWelcomeAndOpenMainApp(onDone) {
            document.getElementById('loginOverlay')?.classList.add('hidden');
            document.getElementById('authScreen')?.classList.add('hidden');
            window.__v146HideWelcomeHard();
            try {
                openMainApp();
            } catch (e) {
                console.error('[v147 openMainApp error]', e);
                try { const m = document.getElementById('mainApp'); if (m && window.currentUser) m.classList.remove('hidden'); } catch (_) {}
            } finally {
                document.getElementById('authScreen')?.classList.add('hidden');
                window.__v146HideWelcomeHard();
            }
            if (typeof onDone === 'function') { try { onDone(); } catch (_) {} }
            if (!window._vbkAutoVoiceDone && /[?&]vbk_auto_voice=1\b/.test(location.search || '') && typeof window.openFullBillingAiV62 === 'function') {
                window._vbkAutoVoiceDone = true;
                setTimeout(() => { try { window.openFullBillingAiV62(); } catch (_) { } }, 250);
            }
        }

        function openPortalAfterAuth(uid, pwd) {
            const normalizedUid = (uid || '').trim();
            const normalizedPwd = (pwd || '').trim();
            if (!normalizedUid || !normalizedPwd) return false;

            const idInput = document.getElementById('loginIdInput') || document.getElementById('loginUserId');
            const passInput = document.getElementById('loginPassInput') || document.getElementById('loginPassword');
            const clearLoginInputs = () => {
                if (idInput) idInput.value = '';
                if (passInput) passInput.value = '';
            };
            const hideAuthScreens = () => {
                const overlay = document.getElementById('loginOverlay');
                if (overlay) overlay.classList.add('hidden');
                const authScreen = document.getElementById('authScreen');
                if (authScreen) authScreen.classList.add('hidden');
            };

            const found = usersDb[normalizedUid] || Object.values(usersDb).find(
                u => u.uniqueId && u.uniqueId.toLowerCase() === normalizedUid.toLowerCase()
            );
            if (!found || (found.password && found.password !== normalizedPwd)) {
                alert('Invalid ID or Password. Please Sign Up first.');
                return false;
            }
            const role = resolvePortalRole(found);
            if (role === 'admin') {
                hideAuthScreens();
                clearLoginInputs();
                openCustomerAdminPortal();
                return true;
            }
            if (role === 'wholesale_admin') {
                hideAuthScreens();
                clearLoginInputs();
                openOfficialPortal();
                return true;
            }
            const gate = evaluateUserAccessState(found);
            if (!gate.allowed) {
                if (gate.state === 'pending') {
                    const msg = 'Your account is awaiting Admin Approval.';
                    showAuthStatusBanner('pending', '⏳ Approval Pending', msg);
                    alert(msg);
                } else if (gate.state === 'disabled') {
                    const msg = 'Your account has been disabled by Admin. Please contact VBK Customer Support.';
                    showAuthStatusBanner('revoked', '🚫 Account Disabled', msg);
                    alert(msg);
                } else if (gate.state === 'expired') {
                    const msg = 'Trial Expired — Your trial period has ended. Please contact VBK Customer Support to renew or upgrade.';
                    showAuthStatusBanner('expired', '⏳ Trial Expired', msg);
                    alert(msg);
                } else {
                    const msg = 'Re-verification Needed: Your access has expired or been revoked by Admin. Contact VBK Customer Support to reactivate.';
                    showAuthStatusBanner(gate.state, '🔒 Re-verification Needed', msg);
                    alert(msg);
                }
                return false;
            }

            hideAuthStatusBanner();
            currentUser = found;
            localStorage.setItem(KEYS.activeId, currentUser.uniqueId);
            clearLoginInputs();
            hideAuthScreens();
            playVStoreWelcomeAndOpenMainApp();
            return true;
        }

        async function handleLoginSubmitOnce(e) {
            if (e && typeof e.preventDefault === 'function') e.preventDefault();
            if (_isLoginSubmitting) return;

            stopTrialCountdownWatchdog();
            hideAuthStatusBanner();
            const uid = (document.getElementById('loginIdInput')?.value || document.getElementById('loginUserId')?.value || '').trim();
            const pwd = (document.getElementById('loginPassInput')?.value || document.getElementById('loginPassword')?.value || '').trim();

            if (!uid || !pwd) {
                const _b=document.getElementById('btnMainLoginSubmit');
                if(_b){_b.disabled=false;_b.classList.remove('is-loading');_b.removeAttribute('aria-busy');_b.innerHTML='<span>Login</span>';}
                const _e=document.getElementById('v2LoginErrorBanner');
                if(_e){_e.textContent='Please enter ID and Password';_e.classList.remove('hidden');}
                document.getElementById(!uid?'loginIdInput':'loginPassInput')?.focus();
                return;
            }

            const submitBtn = document.getElementById('btnMainLoginSubmit');
            const setLoginBtnLoading = (loading) => {
                if (!submitBtn) return;
                submitBtn.disabled = Boolean(loading);
                if (loading) {
                    submitBtn.classList.add('is-loading');
                    submitBtn.setAttribute('aria-busy', 'true');
                    submitBtn.classList.remove('is-success','v2-shake');submitBtn.innerHTML = `<span class="vbk-btn-spinner" aria-hidden="true"></span>`;
                } else {
                    submitBtn.classList.remove('is-loading');
                    submitBtn.removeAttribute('aria-busy');
                    submitBtn.innerHTML = `<span>Login</span>`;
                }
            };
            _isLoginSubmitting = true;
            setLoginBtnLoading(true);
            const _withTimeout=(pr,ms)=>Promise.race([pr,new Promise((_,rej)=>setTimeout(()=>rej(new Error('Login timeout. Please try again.')),ms||15000))]);
            /* Login auto-retry: network/timeout failure mattum oru thadava retry.
               Wrong password / no-match / disabled / pending retry pannaadhu. */
            const _loginAttempt = Number(window.__vbkLoginAttempt || 0);
            const _isNetLoginErr = (m) => {
                const t = String((m && (m.message || m.error_description || m.details)) || m || '');
                if (/invalid|incorrect|credentials|no matches|not confirmed|disabled|pending|expired|revoked/i.test(t)) return false;
                return /failed to fetch|network ?error|networkerror|load failed|timed? ?out|timeout|connection (failed|lost|problem|required)|check your connection|not initialized|offline|err_[a-z_]+|\b(502|503|504)\b|gateway|service unavailable/i.test(t);
            };
            const _signalNetRetry = () => { window.__vbkLoginNetFail = true; };
            window.__v173LoginInFlight = true;
            if (!navigator.onLine) {
                window.__v173LoginInFlight = false;
                _isLoginSubmitting = false;
                if (_loginAttempt < 1) { _signalNetRetry(); return; }
                setLoginBtnLoading(false);
                window.v2ShowLoginIncorrect && window.v2ShowLoginIncorrect('Connection problem. Please check your internet and tap Login again.');
                return;
            }

            try {
                // v174 FAST AUTH: Run Admin RPC check & verify_login_account IN PARALLEL (~50% faster login!)
                const sbClient = window.vbkSupabaseSync && typeof window.vbkSupabaseSync.getClient === 'function'
                    ? await window.vbkSupabaseSync.getClient().catch(() => null)
                    : null;
                const adminPromise = (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.verifyAdminLogin === 'function')
                    ? _withTimeout(window.vbkSupabaseSync.verifyAdminLogin(uid, pwd), 7000).catch(() => null)
                    : Promise.resolve(null);
                const verifyAcctPromise = (sbClient && typeof sbClient.rpc === 'function')
                    ? _withTimeout(sbClient.rpc('verify_login_account', { p_login_id: uid }), 5000)
                        .then(r => (!r.error && r.data && typeof r.data === 'object') ? r.data : null)
                        .catch(() => null)
                    : Promise.resolve(null);

                const [adminRes, preVerified] = await Promise.all([adminPromise, verifyAcctPromise]);

                // 1) Server-side Admin verification via Supabase RPC (admin_accounts table)
                if (adminRes && adminRes.valid === true) {
                    const adminId = adminRes.admin_id || uid;
                    const mappedRole = resolvePortalRole({ role: adminRes.role, unique_id: adminId });
                    setActiveAdminSession({
                        adminId,
                        role: mappedRole === 'wholesale_admin' ? 'official' : mappedRole,
                        displayName: adminRes.display_name || 'VBK Hub Admin',
                        token: adminRes.session_token
                    });
                    currentUser = null;
                    localStorage.removeItem(KEYS.activeId);
                    localStorage.setItem('vbk_logged_in_user', adminId);

                    const idInput = document.getElementById('loginIdInput') || document.getElementById('loginUserId');
                    const passInput = document.getElementById('loginPassInput') || document.getElementById('loginPassword');
                    if (idInput) idInput.value = '';
                    if (passInput) passInput.value = '';
                    document.getElementById('loginOverlay')?.classList.add('hidden');
                    document.getElementById('authScreen')?.classList.add('hidden');
                    document.getElementById('mainApp')?.classList.add('hidden');

                    if (mappedRole === 'wholesale_admin' || adminRes.role === 'official') {
                        openOfficialPortal();
                    } else if (mappedRole === 'admin' || adminRes.role === 'admin') {
                        openCustomerAdminPortal();
                    } else {
                        alert('Authenticated admin role is not configured.');
                        return;
                    }
                    console.info('[VBK Supabase] Server-verified admin login active for role:', mappedRole);
                    return;
                }

                // 2) v174: Fast strict Supabase authentication with preVerified result
                const authRes = await _withTimeout(window.vbkSupabaseSync.ensureAuthSession(uid, pwd, {
                    allowAutoProvision: false,
                    name: uid,
                    preVerified
                }), 9000);

                if (authRes.error || !authRes.user) {
                    console.error('[VBK Supabase] Auth error:', authRes.error);
                    const em = String(authRes.error?.message || '');
                    if (!authRes.noMatch && _isNetLoginErr(em)) {
                        if (_loginAttempt < 1) { _signalNetRetry(); return; }
                        window.v2ShowLoginIncorrect && window.v2ShowLoginIncorrect('Connection problem. Please check your internet and tap Login again.');
                        return;
                    }
                    if (window.__v155WipeAccountLocalData) { try { window.__v155WipeAccountLocalData(); } catch (_) { } }
                    if (authRes.noMatch || /no matches in data/i.test(em)) {
                        showAuthStatusBanner('revoked', '🔍 No Matches Found', 'No matches in data. Please check your ID or register a new account.');
                        window.v2ShowLoginIncorrect && window.v2ShowLoginIncorrect('No matches in data');
                        return;
                    }
                    if (/invalid|incorrect|credentials/i.test(em)) {
                        window.v2ShowLoginIncorrect && window.v2ShowLoginIncorrect('Incorrect');
                        return;
                    }
                    window.v2ShowLoginIncorrect && window.v2ShowLoginIncorrect('Login failed. Please try again.');
                    return;
                }

                const resolvedUid = uid;
                const syncTarget = {
                    uniqueId: resolvedUid,
                    name: resolvedUid,
                    shopName: 'VBK Store',
                    phone: '',
                    lang: 'en-IN',
                    walletBalance: 0,
                    status: 'pending',
                    approvalStatus: 'pending',
                    approvalAdminId: 'vbkcustomersupport16',
                    approvalRequestedAt: new Date().toISOString(),
                    accessType: 'trial',
                    trialExpiresAt: null,
                    sessionVersion: 1,
                    products: [],
                    sales: []
                };

                // Fetch ONLY essential fields (id, role, status, access_type, trial_expires_at, session_version...) for instant role routing
                const essRes = await _withTimeout(window.vbkSupabaseSync.fetchEssentialAccessProfile(authRes.user.id),12000);
                const cloudRow = essRes && essRes.row ? essRes.row : null;

                if (!cloudRow) {
                    if (essRes && essRes.error && _isNetLoginErr(essRes.error)) {
                        if (_loginAttempt < 1) { _signalNetRetry(); return; }
                        window.v2ShowLoginIncorrect && window.v2ShowLoginIncorrect('Connection problem. Please check your internet and tap Login again.');
                        return;
                    }
                    /* v172 SECURITY: NO Admin bypass and NO self-heal recreating deleted accounts! */
                    if (window.__v155WipeAccountLocalData) { try { window.__v155WipeAccountLocalData(); } catch (_) { } }
                    await window.vbkSupabaseSync.signOut(true).catch(() => { });
                    try { window.vbkSupabaseSync.clearLocalDeviceToken(); } catch (_) { }
                    try { setActiveAdminSession(null); } catch (_) { }
                    localStorage.removeItem(KEYS.activeId);
                    localStorage.removeItem('vbk_logged_in_user');
                    currentUser = null;
                    const msg = (essRes && essRes.error)
                        ? 'Could not verify your account right now. Please check your connection and try again.'
                        : 'No matches in data. This ID is not registered or has been removed.';
                    showAuthStatusBanner('revoked', '🔍 No Matches in Data', msg);
                    window.v2ShowLoginIncorrect && window.v2ShowLoginIncorrect('No matches in data');
                    return alert(msg);
                }

                const canonicalUid = cloudRow.unique_id || resolvedUid;
                const rowStatus = String(cloudRow.status || 'pending').toLowerCase();
                if (cloudRow.disabled || cloudRow.deactivated || rowStatus === 'disabled' || rowStatus === 'deactivated') {
                    await window.vbkSupabaseSync.signOut();
                    window.vbkSupabaseSync.clearLocalDeviceToken();
                    setActiveAdminSession(null);
                    localStorage.removeItem(KEYS.activeId);
                    localStorage.removeItem('vbk_logged_in_user');
                    const msg = 'Your account has been disabled by Admin. Please contact VBK Customer Support.';
                    showAuthStatusBanner('revoked', '🚫 Account Disabled', msg);
                    return alert(msg);
                }

                const serverRole = resolvePortalRole(cloudRow);
                if (serverRole === 'admin') {
                    currentUser = null;
                    localStorage.removeItem(KEYS.activeId);
                    localStorage.setItem('vbk_logged_in_user', canonicalUid);
                    setActiveAdminSession({
                        adminId: canonicalUid,
                        role: 'admin',
                        displayName: cloudRow.name || 'VBK Support Admin',
                        token: 'supabase-role-session'
                    });
                    const idInput = document.getElementById('loginIdInput') || document.getElementById('loginUserId');
                    const passInput = document.getElementById('loginPassInput') || document.getElementById('loginPassword');
                    if (idInput) idInput.value = '';
                    if (passInput) passInput.value = '';
                    document.getElementById('loginOverlay')?.classList.add('hidden');
                    document.getElementById('authScreen')?.classList.add('hidden');
                    document.getElementById('mainApp')?.classList.add('hidden');
                    hideAuthStatusBanner();
                    openCustomerAdminPortal();
                    // Claim exclusive device session + open realtime in background for zero-lag transition
                    window.vbkSupabaseSync.claimDeviceSession(undefined, true).catch(() => { });
                    window.vbkSupabaseSync.startB2BRealtime(authRes.user.id).catch(() => { });
                    return;
                }

                if (serverRole === 'wholesale_admin') {
                    currentUser = null;
                    localStorage.removeItem(KEYS.activeId);
                    localStorage.setItem('vbk_logged_in_user', canonicalUid);
                    setActiveAdminSession({
                        adminId: canonicalUid,
                        role: 'wholesale_admin',
                        displayName: cloudRow.name || 'VBK Wholesale Admin',
                        token: 'supabase-role-session'
                    });
                    const idInput = document.getElementById('loginIdInput') || document.getElementById('loginUserId');
                    const passInput = document.getElementById('loginPassInput') || document.getElementById('loginPassword');
                    if (idInput) idInput.value = '';
                    if (passInput) passInput.value = '';
                    document.getElementById('loginOverlay')?.classList.add('hidden');
                    document.getElementById('authScreen')?.classList.add('hidden');
                    document.getElementById('mainApp')?.classList.add('hidden');
                    openOfficialPortal();
                    // Lazy-load wholesale catalog/orders + realtime right after portal opens
                    window.vbkSupabaseSync.claimDeviceSession(undefined, true).catch(() => { });
                    window.vbkSupabaseSync.hydrateB2BFromSupabase().catch(() => { });
                    window.vbkSupabaseSync.startB2BRealtime(authRes.user.id).catch(() => { });
                    return;
                }

                // 3) Standard Merchant Login Gate (authoritative server access check)
                const bootUser = Object.assign({ cart: [], heldBills: [], extraCharge: 0 }, syncTarget, {
                    uniqueId: canonicalUid,
                    name: cloudRow.name || syncTarget.name || canonicalUid,
                    /* v172: password intentionally not stored in client state */
                    role: 'merchant',
                    status: rowStatus,
                    accessType: String(cloudRow.access_type || 'trial').toLowerCase(),
                    trialExpiresAt: cloudRow.trial_expires_at || null,
                    sessionVersion: Number(cloudRow.session_version || 1),
                    activeSessionToken: String(cloudRow.active_session_token || ''),
                    disabled: Boolean(cloudRow.disabled),
                    deactivated: Boolean(cloudRow.deactivated)
                });
                const gate = evaluateUserAccessState(bootUser);
                if (!gate.allowed) {
                    if (gate.state === 'pending') {
                        /* v172: permission/approval illana full local clear + session clear, app ulla vida kudathu */
                    if (window.__v155WipeAccountLocalData) { try { window.__v155WipeAccountLocalData(); } catch (_) { } }
                    await window.vbkSupabaseSync.signOut(true).catch(() => { });
                    try { window.vbkSupabaseSync.clearLocalDeviceToken(); } catch (_) { }
                    try { setActiveAdminSession(null); } catch (_) { }
                    localStorage.removeItem(KEYS.activeId);
                    localStorage.removeItem('vbk_logged_in_user');
                    currentUser = null;
                    document.getElementById('mainApp')?.classList.add('hidden');
                    document.getElementById('authScreen')?.classList.remove('hidden');
                    const msg = 'Your account is awaiting Admin Approval. You can sign in once approved.';
                        showAuthStatusBanner('pending', '⏳ Approval Pending', msg);
                        return alert(msg);
                    }
                    if (gate.state === 'expired') {
                        if (rowStatus === 'active') {
                            try { await window.vbkSupabaseSync.expireMyTrial(); } catch (_) { }
                        }
                        await window.vbkSupabaseSync.signOut();
                        window.vbkSupabaseSync.clearLocalDeviceToken();
                        localStorage.removeItem(KEYS.activeId);
                        localStorage.removeItem('vbk_logged_in_user');
                        const msg = 'Trial Expired — Your trial period has ended. Please contact VBK Customer Support to renew or upgrade.';
                        showAuthStatusBanner('expired', '⏳ Trial Expired', msg);
                        return alert(msg);
                    }
                    await window.vbkSupabaseSync.signOut();
                    window.vbkSupabaseSync.clearLocalDeviceToken();
                    localStorage.removeItem(KEYS.activeId);
                    localStorage.removeItem('vbk_logged_in_user');
                    const msg = 'Re-verification Needed: Your access has expired or been revoked by Admin. Contact VBK Customer Support to reactivate.';
                    showAuthStatusBanner(gate.state, '🔒 Re-verification Needed', msg);
                    return alert(msg);
                }

                // Approved & verified active account -> claim session first, clear any logout locks, then open cleanly!
                if (window.__v173ClearLoggedOut) window.__v173ClearLoggedOut();
                if (window.__v164Unblock) window.__v164Unblock();
                window.__v177ClaimedAt = Date.now();
                window.__v156LoginGraceUntil = Date.now() + 2000;
                await _withTimeout(window.vbkSupabaseSync.claimDeviceSession(undefined, true), 2200).catch(() => {});

                usersDb = {};
                usersDb[canonicalUid] = bootUser;
                currentUser = bootUser;
                localStorage.setItem(KEYS.activeId, canonicalUid);
                localStorage.setItem('vbk_logged_in_user', canonicalUid);

                const overlay = document.getElementById('loginOverlay');
                if (overlay) overlay.classList.add('hidden');
                const idInput = document.getElementById('loginIdInput') || document.getElementById('loginUserId');
                const passInput = document.getElementById('loginPassInput') || document.getElementById('loginPassword');
                if (idInput) idInput.value = '';
                if (passInput) passInput.value = '';
                hideAuthStatusBanner();

                playVStoreWelcomeAndOpenMainApp();

                // Background hydrate inventory/sales & realtime (never blocks approved entry!)
                window.__vbkBgLoginHydrationPromise = (async () => {
                    try {
                        const hydRes = await window.vbkSupabaseSync.hydrateFromSupabase(authRes.user.id, canonicalUid);
                        if (hydRes && hydRes.user) {
                            currentUser = hydRes.user;
                            if (!document.getElementById('mainApp')?.classList.contains('hidden')) {
                                renderAll();
                            }
                        }
                        await window.vbkSupabaseSync.syncUserToCloud(currentUser || bootUser, {
                            authUser: authRes.user,
                            isLogin: true,
                            skipInventory: true
                        });
                        await window.vbkSupabaseSync.startRealtime(authRes.user.id, canonicalUid);
                        console.log('[VBK Supabase] Verified active login & real-time sync ready for:', canonicalUid);
                    } catch (bgErr) {
                        console.warn('[VBK Supabase] Background login hydration warning:', bgErr);
                    }
                })();
            } catch (err) {
                console.error('[VBK Supabase] Network or unexpected login error:', err);
                if (_isNetLoginErr(err) && _loginAttempt < 1) { _signalNetRetry(); }
                else if (_isNetLoginErr(err)) { window.v2ShowLoginIncorrect && window.v2ShowLoginIncorrect('Connection problem. Please check your internet and tap Login again.'); }
                else { window.v2ShowLoginIncorrect && window.v2ShowLoginIncorrect(window.__vbkFriendlyError ? window.__vbkFriendlyError(err, 'Login failed. Please try again.') : 'Login failed. Please try again.'); }
            } finally {
                window.__v173LoginInFlight = false;
                _isLoginSubmitting = false;
                if (!window.__vbkLoginNetFail && !(submitBtn && submitBtn.classList.contains('is-success'))) setLoginBtnLoading(false);
            }
        }

        /* Login submit wrapper: network/timeout-na 1.5s kalichu automatic-a oru retry.
           Button rendu attempt-um 'Connecting\u2026' disabled-a irukum; error message
           rendu attempt-um fail aanadhukku apram mattum. Login-every-refresh behaviour maaraadhu. */
        async function handleLoginSubmit(e) {
            if (e && typeof e.preventDefault === 'function') e.preventDefault();
            if (window.__vbkLoginWrapperBusy) return;
            window.__vbkLoginWrapperBusy = true;
            try {
                for (let attempt = 0; attempt < 2; attempt++) {
                    window.__vbkLoginAttempt = attempt;
                    window.__vbkLoginNetFail = false;
                    await handleLoginSubmitOnce(e);
                    if (!window.__vbkLoginNetFail) return;
                    if (attempt === 0) {
                        const btn = document.getElementById('btnMainLoginSubmit');
                        if (btn) {
                            btn.disabled = true;
                            btn.classList.add('is-loading');
                            btn.setAttribute('aria-busy', 'true');
                            btn.innerHTML = '<span class="vbk-btn-spinner" aria-hidden="true"></span>';
                        }
                        document.getElementById('v2LoginErrorBanner')?.classList.add('hidden');
                        await new Promise(r => setTimeout(r, 1500));
                    }
                }
            } finally {
                window.__vbkLoginAttempt = 0;
                window.__vbkLoginNetFail = false;
                window.__vbkLoginWrapperBusy = false;
            }
        }

        function normalizePhone10(raw) {
            const digits = (raw || '').replace(/\D/g, '');
            return digits.length > 10 ? digits.slice(-10) : digits;
        }

        function showSignupDupError(msg) {
            const box = document.getElementById('signupDupError');
            const txt = document.getElementById('signupDupErrorText');
            if (box && txt) {
                txt.textContent = msg;
                box.classList.remove('hidden', 'shake-err');
                void box.offsetWidth;
                box.classList.add('shake-err');
            }
            alert(msg);
        }

        function clearSignupDupError() {
            const box = document.getElementById('signupDupError');
            if (box) box.classList.add('hidden');
        }

        function isPhoneAlreadyUsed(phoneDigits, excludeUid = null) {
            loadStores();
            const target = normalizePhone10(phoneDigits);
            if (!target) return false;
            return Object.values(usersDb).some(u =>
                (!excludeUid || u.uniqueId !== excludeUid) &&
                normalizePhone10(u.phone || '') === target
            );
        }

        function isIdOrNameAlreadyUsed(idOrName, excludeUid = null) {
            loadStores();
            const target = (idOrName || '').trim().toLowerCase();
            if (!target) return false;
            return Object.values(usersDb).some(u =>
                (!excludeUid || u.uniqueId !== excludeUid) && (
                    (u.uniqueId && u.uniqueId.trim().toLowerCase() === target) ||
                    (u.name && u.name.trim().toLowerCase() === target)
                )
            );
        }

        function isSignupAgreementChecked() {
            const agrChk = document.getElementById('demoAgreementChk');
            if (agrChk && !agrChk.checked) {
                const box = document.getElementById('demoAgreementBox');
                if (box) {
                    box.style.borderColor = '#ef4444';
                    setTimeout(() => { box.style.borderColor = ''; }, 2000);
                }
                showSignupDupError('Please agree to VSmart Store TERMS AND CONDITIONS & App Usage Agreement first.');
                return false;
            }
            return true;
        }


        function isEmailAlreadyUsed(email, excludeUid = null) {
            loadStores();
            const target = (email || '').trim().toLowerCase();
            if (!target) return false;
            return Object.values(usersDb).some(u =>
                (!excludeUid || u.uniqueId !== excludeUid) &&
                String(u.gmail || u.email || '').trim().toLowerCase() === target
            );
        }

        function validateSignupDetails() {
            const name = (document.getElementById('suName').value || '').trim();
            const phone = normalizePhone10(document.getElementById('suPhone').value || '');
            const email = (document.getElementById('suGmail').value || '').trim();
            const stateVal = (document.getElementById('suState') ? document.getElementById('suState').value : '').trim();
            const distVal = (document.getElementById('suDistrict') ? document.getElementById('suDistrict').value : '').trim();
            if (!name) return { ok: false, msg: 'Please enter your NAME' };
            if (phone.length !== 10) return { ok: false, msg: 'Please enter a valid 10-digit NUMBER' };
            if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, msg: 'Please enter a valid EMAIL or leave it blank' };
            if (!stateVal) return { ok: false, msg: 'Please select your STATE' };
            if (!distVal) return { ok: false, msg: 'Please select your DISTRICT' };
            if (isPhoneAlreadyUsed(phone)) return { ok: false, msg: 'This NUMBER is already registered with another account.' };
            if (email && isEmailAlreadyUsed(email)) return { ok: false, msg: 'This EMAIL is already registered with another account.' };
            return { ok: true, name, phone, email, stateVal, distVal };
        }

        function signupCredentialChecks(val, minLen) {
            const v = String(val || '');
            return [
                { ok: v.length >= minLen, label: 'Minimum ' + minLen + ' letters' },
                { ok: /[A-Z]/.test(v), label: '1 CAPS' },
                { ok: /[0-9]/.test(v), label: '1 Number' },
                { ok: /[^A-Za-z0-9\s]/.test(v), label: '1 Symbol (@ # $)' },
                { ok: !/\s/.test(v), label: 'No space' }
            ];
        }

        function validateSignupCredential(val, minLen, label) {
            const v = String(val || '').trim();
            const checks = signupCredentialChecks(v, minLen);
            const failed = checks.filter(c => !c.ok).map(c => c.label);
            if (!v || failed.length) return { ok: false, msg: label + ' must meet: ' + failed.join(' • ') };
            return { ok: true, val: v };
        }

        function updateSignupCredentialHints() {
            const paint = (inputId, hintId, minLen) => {
                const inp = document.getElementById(inputId);
                const hint = document.getElementById(hintId);
                if (!inp || !hint) return;
                const checks = signupCredentialChecks(inp.value || '', minLen);
                hint.innerHTML = checks.map(c =>
                    '<span style="color:' + (c.ok ? '#34d399' : '#fbbf24') + ';font-weight:800">' + (c.ok ? '✓ ' : '○ ') + c.label + '</span>'
                ).join(' &nbsp;•&nbsp; ');
            };
            paint('suUniqueId', 'suIdHint', 5);
            paint('suPassword', 'suPassHint', 8);
        }

        function proceedSignupStep2() {
            clearSignupDupError();
            const d = validateSignupDetails();
            if (!d.ok) return showSignupDupError(d.msg);
            verifiedPhone = d.phone;
            document.getElementById('signupStep1').classList.add('hidden');
            const step2 = document.getElementById('signupStep2');
            step2.classList.remove('hidden');
            step2.classList.add('tab-slide-in');
            updateSignupCredentialHints();
            const idEl = document.getElementById('suUniqueId');
            if (idEl) setTimeout(() => idEl.focus(), 60);
        }

        function backSignupStep1() {
            clearSignupDupError();
            document.getElementById('signupStep2').classList.add('hidden');
            const step1 = document.getElementById('signupStep1');
            step1.classList.remove('hidden');
            step1.classList.add('tab-slide-in');
        }

        function toggleSignupPasswordView(btn) {
            const inp = document.getElementById('suPassword');
            if (!inp) return;
            const show = inp.type === 'password';
            inp.type = show ? 'text' : 'password';
            if (btn) btn.textContent = show ? 'Hide' : 'Show';
        }

        function _vbkCryptoRandInt(max) {
            if (window.crypto && window.crypto.getRandomValues) {
                const arr = new Uint32Array(1);
                window.crypto.getRandomValues(arr);
                return arr[0] % max;
            }
            return Math.floor(Math.random() * max);
        }
        async function generateSignupIdPassword() {
            clearSignupDupError();
            const btn = document.getElementById('btnSignupGenerate');
            const origBtnTxt = btn ? btn.innerHTML : '';
            if (btn) { btn.disabled = true; btn.textContent = 'Checking Supabase for unique ID...'; }
            try {
                const name = (document.getElementById('suName').value || '').trim();
                let base = name.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 4);
                if (base.length < 3) base = (base + 'VSM').slice(0, 3);
                const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
                const digits = '23456789';
                const symbols = ['@', '#', '$', '*'];
                const mkRandId = () => {
                    const tail = chars[_vbkCryptoRandInt(chars.length)] + chars[_vbkCryptoRandInt(chars.length)];
                    const numPart = String(100 + _vbkCryptoRandInt(900));
                    return base + tail + symbols[_vbkCryptoRandInt(symbols.length)] + numPart;
                };
                const mkRandPwd = () => {
                    const seg = chars[_vbkCryptoRandInt(chars.length)] + chars[_vbkCryptoRandInt(chars.length)] + chars[_vbkCryptoRandInt(chars.length)].toLowerCase();
                    return base + seg + symbols[_vbkCryptoRandInt(symbols.length)] + String(1000 + _vbkCryptoRandInt(9000)) + digits[_vbkCryptoRandInt(digits.length)];
                };
                let candidate = '';
                let sbClient = null;
                try {
                    if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.getClient === 'function' && navigator.onLine) {
                        sbClient = await window.vbkSupabaseSync.getClient();
                    }
                } catch (_) {}
                for (let i = 0; i < 15; i++) {
                    const tryId = mkRandId();
                    if (isIdOrNameAlreadyUsed(tryId)) continue;
                    let available = true;
                    if (sbClient && typeof sbClient.rpc === 'function') {
                        try {
                            const r = await sbClient.rpc('check_signup_id_available', { p_unique_id: tryId });
                            if (!r.error && r.data === false) available = false;
                            else if (r.error) {
                                const r2 = await sbClient.rpc('verify_login_account', { p_unique_id: tryId });
                                if (!r2.error && r2.data && r2.data.exists) available = false;
                            }
                        } catch (_) {}
                    }
                    if (available) { candidate = tryId; break; }
                }
                if (!candidate) candidate = mkRandId() + String(10 + _vbkCryptoRandInt(89));
                const generatedPwd = mkRandPwd();
                const idEl = document.getElementById('suUniqueId');
                const pwdEl = document.getElementById('suPassword');
                if (idEl) idEl.value = candidate;
                if (pwdEl) { pwdEl.value = generatedPwd; pwdEl.type = 'text'; }
                updateSignupCredentialHints();
                const hint = document.getElementById('suPassHint');
                if (hint) hint.innerHTML += '<br><span style="color:#fde68a;font-weight:900">✓ Unique ID verified free. Please save this ID & password to log in after approval.</span>';
            } finally {
                if (btn) { btn.disabled = false; btn.innerHTML = origBtnTxt || '✨ Generate Unique ID &amp; Password'; }
            }
        }

        function sendRealtimeOtp() { proceedSignupStep2(); }

        function verifyOtpCode() { proceedSignupStep2(); }

        async function completeSignupAccount() {
            clearSignupDupError();
            if (!isSignupAgreementChecked()) return;
            const details = validateSignupDetails();
            if (!details.ok) { backSignupStep1(); return showSignupDupError(details.msg); }
            const name = details.name;
            verifiedPhone = details.phone;
            const uidChk = validateSignupCredential(document.getElementById('suUniqueId').value || '', 5, 'Unique ID');
            if (!uidChk.ok) return showSignupDupError(uidChk.msg);
            const uid = uidChk.val;
            const pwd = (document.getElementById('suPassword').value || '').trim();
            const pwdChk = validateSignupCredential(pwd, 8, 'Password');
            if (!pwdChk.ok) return showSignupDupError(pwdChk.msg);
            const alreadySaved = window.__v165SignupSaved && window.__v165SignupSaved.uid === uid;
            if (!alreadySaved && isIdOrNameAlreadyUsed(uid)) return showSignupDupError('This Unique ID is already taken. Please choose another.');
            if (!alreadySaved && window.vbkSupabaseSync && typeof window.vbkSupabaseSync.isReservedAdminId === 'function' && await window.vbkSupabaseSync.isReservedAdminId(uid)) {
                return showSignupDupError('This Unique ID / Name is already taken. Please choose another.');
            }

            const suStateVal = (document.getElementById('suState') ? document.getElementById('suState').value : 'Tamil Nadu').trim();
            const suDistVal = (document.getElementById('suDistrict') ? document.getElementById('suDistrict').value : '').trim();
            const suCityVal = suDistVal;
            const newRequestUser = {
                name: (document.getElementById('suName').value || '').trim(),
                shopName: name,
                city: suCityVal,
                district: suDistVal,
                place: suCityVal ? `${suCityVal}, ${suDistVal}` : suDistVal,
                state: suStateVal,
                phone: verifiedPhone,
                gmail: details.email,
                email: details.email,
                uniqueId: uid,
                password: pwd,
                lang: 'en-IN',
                voiceRate: 0.95,
                voiceStyle: 'normal',
                walletBalance: 0,
                status: 'pending',
                accessType: 'trial',
                trialExpiresAt: null,
                sessionVersion: 1,
                deactivated: false,
                vteam_allow: false,
                vteam_multibranch_connect: false,
                vteam_sub_id_limit: 4,
                vteam_total_capacity: 4,
                createdAt: new Date().toISOString(),
                lastSeenChatCount: (b2bStore.chats || []).length,
                products: [],
                sales: [],
                expenses: [],
                stockHistory: [],
                kadan: [],
                notes: [],
                reminders: [],
                requests: [],
                cart: [],
                heldBills: [],
                extraCharge: 0
            };

            const signupBtn = document.getElementById('btnSignupCreateAccount');
            const setReqBtn = (state) => {
                if (!signupBtn) return;
                signupBtn.classList.remove('v166-sending', 'v166-sent');
                if (state === 'sending') { signupBtn.disabled = true; signupBtn.classList.add('v166-sending'); signupBtn.innerHTML = '<span class="v166-spin">⏳</span> Sending Request...'; }
                else if (state === 'sent') { signupBtn.disabled = true; signupBtn.classList.add('v166-sent'); signupBtn.innerHTML = '✅ Send Successfully'; }
                else { signupBtn.disabled = false; signupBtn.innerHTML = '🙋 Request Approval'; }
            };
            setReqBtn('sending');

            let keepSessionForRetry = false;
            try {
                if (!window.vbkSupabaseSync) {
                    showSignupDupError('Request failed: could not connect. Please check your internet and press Request Approval again.');
                    return;
                }
                let authUserId = alreadySaved ? window.__v165SignupSaved.authUserId : null;
                if (!alreadySaved) {
                    const authRes = await window.vbkSupabaseSync.ensureAuthSession(uid, pwd, {
                        isSignup: true,
                        allowAutoProvision: true,
                        name: newRequestUser.name
                    });
                    if (authRes.error) {
                        console.error('[VBK Supabase] Signup cloud error:', authRes.error);
                        showSignupDupError(window.__vbkFriendlyError ? window.__vbkFriendlyError(authRes.error, 'Request could not be sent. Please check your connection and press Request Approval again.') : 'Request could not be sent. Please try again.');
                        return;
                    }
                    if (!authRes.user) {
                        showSignupDupError('Request failed: account could not be created. Please press Request Approval again.');
                        return;
                    }
                    authUserId = authRes.user.id;
                    const cloudRes = await window.vbkSupabaseSync.syncUserToCloud(newRequestUser, {
                        authUser: authRes.user,
                        isSignup: true
                    });
                    if (!cloudRes.ok) {
                        console.error('[VBK] Signup request save error:', cloudRes.error);
                        /* v167: Auth already create aachu — session keep panni, again press panna
                           same Auth-la request save retry aagum. Sign-out panna kudathu. */
                        window.__v167SignupAuthSaved = { uid, authUserId };
                        const dupMsg = String(cloudRes.error?.message || '').toLowerCase();
                        showSignupDupError(dupMsg.includes('duplicate') || dupMsg.includes('unique')
                            ? 'This Unique ID / NUMBER / EMAIL is already taken. Please choose another Unique ID.'
                            : 'Your request could not be saved yet. Please check your connection and press Request Approval again.');
                        return;
                    }
                    window.__v165SignupSaved = { uid, authUserId };
                }
                const notifBody = uid + ' • ' + newRequestUser.name + ' • ' + verifiedPhone + (details.email ? (' • ' + details.email) : '') + ' • ' + suDistVal + ', ' + suStateVal;
                let notifRes = null;
                for (let attempt = 0; attempt < 3; attempt++) {
                    notifRes = await window.vbkSupabaseSync.sendNotification({
                        targetUniqueId: 'vbkcustomersupport16',
                        type: 'signup_approval_request',
                        title: '🙋 New Signup Approval Request',
                        body: notifBody,
                        refId: uid
                    });
                    if (notifRes && notifRes.ok) break;
                }
                if (!notifRes || !notifRes.ok) {
                    keepSessionForRetry = true;
                    showSignupDupError('Your request was saved, but the Admin notification could not be sent. Press Request Approval again to retry.');
                    return;
                }
                window.__v165SignupSaved = null;
                await window.vbkSupabaseSync.signOut().catch(() => { });

                // Store request record locally for Admin offline cache, but do NOT set active session or enter dashboard
                usersDb[uid] = newRequestUser;
                saveUsers();
                localStorage.removeItem(KEYS.activeId);
                localStorage.removeItem('vbk_logged_in_user');
                currentUser = null;

                pendingOtp = null;
                verifiedPhone = null;
                ['suName', 'suGmail', 'suPhone', 'suOtpInput', 'suUniqueId', 'suPassword'].forEach(id => {
                    const el = document.getElementById(id);
                    if (el) el.value = '';
                });
                const agrChk = document.getElementById('demoAgreementChk');
                if (agrChk) agrChk.checked = false;

                document.getElementById('signupStep2').classList.add('hidden');
                document.getElementById('signupStep1').classList.remove('hidden');
                document.getElementById('otpVerifySection').classList.add('hidden');

                // Show dedicated animated Approval Request confirmation screen, then offer clean return to Login
                setReqBtn('sent');
                if (typeof window.__v182ShowApprovalConfirmation === 'function') {
                    await window.__v182ShowApprovalConfirmation(uid);
                } else {
                    await new Promise(r => setTimeout(r, 1200));
                }
                switchAuthTab('login', true);
                const loginIdEl = document.getElementById('loginIdInput');
                if (loginIdEl) loginIdEl.value = uid;
                showAuthStatusBanner(
                    'sent',
                    '✅ Approval Request Received',
                    'Your approval request has been received! Your account will be approved shortly. Please try logging in again after a few moments.'
                );
            } finally {
                if (!signupBtn || !signupBtn.classList.contains('v166-sent')) setReqBtn('idle');
                else setTimeout(() => setReqBtn('idle'), 400);
            }
        }

        function logoutToAuth() {
            try {
  if (window.__v146Welcome) window.__v146Welcome.doneUid = '';
  if (window.__v146HideWelcomeHard) window.__v146HideWelcomeHard();
  window.__vbkStockCache = null;
  window.__vbkExtra = {};
  if (window.__v182DeltaCachePurge) window.__v182DeltaCachePurge('', '', null);
  if (window.__v149ClearStockCache) window.__v149ClearStockCache('');
  if (window.__v147AutoImgCache && window.__v147AutoImgCache.clear) window.__v147AutoImgCache.clear();
  window.__v148FsLimit = 0; window.__v148FsTotal = 0;
  if (window.__v155WipeAccountLocalData) window.__v155WipeAccountLocalData();
} catch (_) {}
            stopTrialCountdownWatchdog();
            if (window.vbkSupabaseSync) {
                if (typeof window.vbkSupabaseSync.clearLocalDeviceToken === 'function') {
                    window.vbkSupabaseSync.clearLocalDeviceToken();
                }
                window.vbkSupabaseSync.signOut().catch(err => console.warn('[VBK Supabase] signOut warning:', err));
            }
            try {
                continuousVoiceActive = false;
                isSpeaking = false;
                isListening = false;
                stopAllAiAudioPlayback();
                if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                if (recognition) { try { recognition.abort(); } catch (e) { } }
            } catch (e) { }

            const prevAdmin = getActiveAdminSession();
            if (prevAdmin && prevAdmin.token && prevAdmin.token !== 'supabase-role-session' && window.vbkSupabaseSync && typeof window.vbkSupabaseSync.adminLogoutSession === 'function') {
                window.vbkSupabaseSync.adminLogoutSession(prevAdmin.token);
            }
            setActiveAdminSession(null);
            localStorage.removeItem(KEYS.activeId);
            localStorage.removeItem('vbk_logged_in_user');
            try {
                sessionStorage.removeItem('vbk_emp_temp_session_v1');
                sessionStorage.removeItem('vbk_emp_temp_session_v46');
            } catch (_) { }
            currentUser = null;
            document.getElementById('hdrTrialBadge')?.classList.add('hidden');

            [
                'vbkWebsiteShell',
                'vStoreWelcomeOverlay',
                'profileDrawer',
                'identitySessionModal',
                'myPostsManagerModal',
                'chatDrawer',
                'transactionModal',
                'ticketModal',
                'aiDrawer',
                'receiptModal',
                'mainApp',
                'officialPortalView',
                'customerAdminPortalView',
                'floatingAiBtn',
                'floatingChatBtn',
                'leftHubDrawer'
            ].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.classList.add('hidden');
            });

            document.getElementById('authScreen').classList.remove('hidden');
            switchAuthTab('login');
        }

        function openMainApp() {
            window.__v156LoginGraceUntil = Date.now() + 3000;
            document.getElementById('vbkWebsiteShell')?.classList.add('hidden');
            if (currentUser) {
                const role = resolvePortalRole(currentUser);
                if (role === 'admin') {
                    openCustomerAdminPortal();
                    return;
                }
                if (role === 'wholesale_admin') {
                    openOfficialPortal();
                    return;
                }
                const gate = evaluateUserAccessState(currentUser);
                if (!gate.allowed) {
                    forceReverifyLogout(
                        gate.state === 'pending'
                            ? 'Your account is awaiting Admin Approval.'
                            : 'Re-verification Needed — Your session was ended or trial expired. Please contact Admin for approval.',
                        gate.state,
                        currentUser.uniqueId
                    );
                    return;
                }
            }
            document.getElementById('hdrShopName').textContent = currentUser.shopName;
            document.getElementById('topRightUniqueId').textContent = currentUser.uniqueId;
            document.getElementById('myDealerPostBadge').textContent = `ID: ${currentUser.uniqueId}`;
            document.getElementById('profileInitials').textContent = (currentUser.name || 'U').slice(0, 1).toUpperCase();
            document.getElementById('mainApp').classList.remove('hidden');
            const fab = document.getElementById('floatingAiBtn');
            if (fab) fab.classList.remove('hidden');
            const cfab = document.getElementById('floatingChatBtn');
            if (cfab) cfab.classList.remove('hidden');
            startTrialCountdownWatchdog();
            try {
                if (currentUser && typeof setBillingMicLang === 'function') setBillingMicLang(currentUser.billingMicLang || 'auto');
                if (currentUser && typeof setStockMicLang === 'function') setStockMicLang(currentUser.stockMicLang || 'auto');
                if (currentUser && typeof setLooseMicLang === 'function') setLooseMicLang(currentUser.looseMicLang || 'auto');
            } catch (_) { }
            renderAll();
            // Go STRAIGHT to Simple -> Billing (no Command Center / Stocks first screen!)
            document.getElementById('royalHomeDashboard')?.classList.add('hidden');
            try { if (typeof setAppMode === 'function') setAppMode('simple'); } catch (_) {}
            try { if (typeof setSimpleTab === 'function') setSimpleTab('billing'); } catch (_) {}
            window.v2ShowLoginSuccess && window.v2ShowLoginSuccess();
        }

        function updateNotificationDots() {
            if (!currentUser || !b2bStore) return;
            const orderCnt = b2bStore.b2bOrders.filter(o => String(o.sellerId || '').toLowerCase() === String(currentUser.uniqueId || '').toLowerCase()).length;
            const cloudUnread = (window.vbkCloudNotifications || []).filter(n => !n.is_read && String(n.target_unique_id||currentUser.uniqueId).toLowerCase() === String(currentUser.uniqueId).toLowerCase()).length;
            const dot = document.getElementById('notifDotBadge');
            if (dot) dot.classList.toggle('hidden', (orderCnt + cloudUnread) === 0);
        }

        function updateChatUnreadDot() {
            if (!currentUser || !b2bStore) return;
            const total = (b2bStore.chats || []).length;
            const seen = currentUser.lastSeenChatCount || 0;
            const hasNew = total > seen;
            const pingDot = document.getElementById('chatUnreadDot');
            const solidDot = document.getElementById('chatUnreadSolid');
            if (pingDot) pingDot.classList.toggle('hidden', !hasNew);
            if (solidDot) solidDot.classList.toggle('hidden', !hasNew);
        }

        // TOP-RIGHT "POSTS" MANAGER (EDIT / DELETE DEALER OR USER POSTS & DEALS)
        function openMyPostsManagerModal() {
            renderMyPostsManager();
            document.getElementById('myPostsManagerModal').classList.remove('hidden');
        }

        function closeMyPostsManagerModal() {
            document.getElementById('myPostsManagerModal').classList.add('hidden');
        }

        function getMyDealerPosts() {
            return (b2bStore.dealerWholesalePosts || []).filter(p => p.sellerId === currentUser.uniqueId);
        }

        function renderMyPostsManager() {
            const mine = getMyDealerPosts();
            document.getElementById('myPostsCountText').textContent = mine.length;
            const el = document.getElementById('myPostsManagerList');
            el.innerHTML = mine.length ? mine.map(p => `
        <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="font-extrabold text-slate-900">${admEscHtml(p.name)}</div>
              <div class="text-[11px] text-slate-500">${admEscHtml(p.category)} • ₹${admEscHtml(p.price)} ${p.unit ? '• ' + admEscHtml(p.unit) : ''} ${p.grade ? '• ' + admEscHtml(p.grade) : ''}</div>
              ${p.notes ? `<div class="text-[11px] text-slate-600 mt-0.5">Note: ${admEscHtml(p.notes)}</div>` : ''}
            </div>
            <div class="flex gap-1.5 shrink-0">
              <button type="button" onclick="editMyDealerPost('${p.id}')" class="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold text-[10px]">Edit</button>
              <button type="button" onclick="deleteMyDealerPost('${p.id}')" class="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[10px]">Delete</button>
            </div>
          </div>
        </div>`).join('') : `<div class="py-8 text-center text-slate-400">You haven't posted any deals/products yet. Post under Advance → B2B → Dealers Wholesale.</div>`;
        }

        function editMyDealerPost(postId) {
            const p = (b2bStore.dealerWholesalePosts || []).find(x => x.id === postId);
            if (!p) return;
            const nn = prompt('Edit Product Name:', p.name);
            if (nn !== null && nn.trim()) p.name = nn.trim();
            const np = prompt('Edit Price ₹:', p.price);
            if (np !== null && Number(np) > 0) p.price = Number(np);
            const nu = prompt('Edit Qty / Pack:', p.unit || '');
            if (nu !== null) p.unit = nu.trim();
            const ng = prompt('Edit Grade (Grade A / Grade B / Grade C):', p.grade || '');
            if (ng !== null) p.grade = ng.trim();
            const nd = prompt('Edit District:', p.district || '');
            if (nd !== null) p.district = nd.trim();
            const nnotes = prompt('Edit Notes:', p.notes || '');
            if (nnotes !== null) p.notes = nnotes.trim();
            saveB2B();
            if (window.vbkSupabaseSync) window.vbkSupabaseSync.upsertB2BPost(p, 'Dealers Wholesale');
            renderMyPostsManager();
            renderB2BMarketplace();
        }

        function deleteMyDealerPost(postId) {
            if (!confirm('Delete this post/deal?')) return;
            b2bStore.dealerWholesalePosts = (b2bStore.dealerWholesalePosts || []).filter(x => x.id !== postId);
            saveB2B();
            if (window.vbkSupabaseSync) window.vbkSupabaseSync.deleteB2BPost(postId);
            renderMyPostsManager();
            renderB2BMarketplace();
        }

        // OFFICIAL VBK WHOLESALE PORTAL (VBK wholesale 16 / official / wholesale_admin)
        let _offProdUploadedImgDataUrl = '';

        function isWholesaleAdminSession(sess) {
            return Boolean(sess && (sess.role === 'official' || sess.role === 'wholesale_admin'));
        }

        function setOfficialTab(tab) {
            ['new', 'posted', 'requested', 'vbk_orders', 'dealer_orders', 'approved', 'transit', 'delivered', 'complaints'].forEach(t => {
                const btn = document.getElementById('offTab_' + t);
                const sec = document.getElementById('offSec_' + t);
                if (btn) btn.className = t === tab ? 'px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 shrink-0' : 'px-3.5 py-2 rounded-xl bg-slate-800 text-slate-300 shrink-0';
                if (sec) sec.classList.toggle('hidden', t !== tab);
            });
            renderOfficialPortal();
        }

        async function openOfficialPortal() {
            const sess = getActiveAdminSession();
            if (!isWholesaleAdminSession(sess)) {
                alert('Wholesale Admin authentication required.');
                document.getElementById('authScreen')?.classList.remove('hidden');
                return;
            }
            document.getElementById('vbkWebsiteShell')?.classList.add('hidden');
            document.getElementById('mainApp')?.classList.add('hidden');
            document.getElementById('customerAdminPortalView')?.classList.add('hidden');
            const idBadge = document.getElementById('officialPortalAccountId');
            if (idBadge) idBadge.textContent = sess.adminId || 'VBK wholesale 16';
            document.getElementById('officialPortalView').classList.remove('hidden');
            setOfficialTab('requested');
            if (window.vbkSupabaseSync) {
                if (typeof window.vbkSupabaseSync.hydrateB2BFromSupabase === 'function') {
                    await window.vbkSupabaseSync.hydrateB2BFromSupabase();
                }
                if (typeof window.vbkSupabaseSync.startB2BRealtime === 'function') {
                    await window.vbkSupabaseSync.startB2BRealtime();
                }
            }
            renderOfficialPortal();
        }

        function previewOfficialProdImage() {
            const urlVal = (document.getElementById('offProdImgUrl')?.value || '').trim();
            const src = _offProdUploadedImgDataUrl || urlVal;
            const wrap = document.getElementById('offProdImgPreviewWrap');
            const img = document.getElementById('offProdImgPreview');
            if (!wrap || !img) return;
            if (src) {
                img.src = src;
                wrap.classList.remove('hidden');
            } else {
                img.src = '';
                wrap.classList.add('hidden');
            }
        }

        function clearOfficialProdImg() {
            _offProdUploadedImgDataUrl = '';
            const urlEl = document.getElementById('offProdImgUrl');
            const fileEl = document.getElementById('offProdImgFile');
            if (urlEl) urlEl.value = '';
            if (fileEl) fileEl.value = '';
            previewOfficialProdImage();
        }

        function handleOfficialProdImgFile(ev) {
            const file = ev?.target?.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                const img = new Image();
                img.onload = () => {
                    const maxDim = 480;
                    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
                    const w = Math.max(1, Math.round(img.width * scale));
                    const h = Math.max(1, Math.round(img.height * scale));
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    if (ctx) {
                        ctx.drawImage(img, 0, 0, w, h);
                        _offProdUploadedImgDataUrl = canvas.toDataURL('image/jpeg', 0.78);
                    } else {
                        _offProdUploadedImgDataUrl = String(reader.result || '');
                    }
                    previewOfficialProdImage();
                };
                img.src = String(reader.result || '');
            };
            reader.readAsDataURL(file);
        }

        async function publishOfficialWholesale() {
            const adminSess = getActiveAdminSession();
            if (!isWholesaleAdminSession(adminSess)) {
                return alert('Only VBK wholesale 16 (Wholesale Admin) can publish VBK Wholesale deals.');
            }
            const name = (document.getElementById('offProdName')?.value || '').trim();
            const category = document.getElementById('offProdCat')?.value || 'Grocery';
            const price = Number(document.getElementById('offProdPrice')?.value || 0);
            const moq = Math.max(1, Number(document.getElementById('offProdMoq')?.value || 1));
            const stockQty = Math.max(0, Number(document.getElementById('offProdStock')?.value || 100));
            const unit = (document.getElementById('offProdUnit')?.value || '').trim();
            const district = (document.getElementById('offProdDistrict')?.value || '').trim();
            const grade = document.getElementById('offProdGrade')?.value || '';
            const offerEnds = document.getElementById('offProdOfferEnd')?.value || '';
            const imageUrl = _offProdUploadedImgDataUrl || (document.getElementById('offProdImgUrl')?.value || '').trim();
            const notes = (document.getElementById('offProdNotes')?.value || '').trim();
            const specs = (document.getElementById('offProdSpecs')?.value || '').trim();
            if (!name || !price || price <= 0) return alert('Enter Product Name and Wholesale Price');

            const newPost = {
                id: 'VBK-' + Date.now(),
                sellerId: getOfficialSellerId(),
                dealerName: adminSess.displayName || 'VBK Wholesale',
                name, category, price, moq, stockQty, unit, district, grade, offerEnds, imageUrl, notes, specs,
                postedAt: new Date().toLocaleString()
            };
            b2bStore.vbkWholesalePosts.unshift(newPost);
            ['offProdName', 'offProdPrice', 'offProdStock', 'offProdUnit', 'offProdDistrict', 'offProdOfferEnd', 'offProdImgUrl', 'offProdNotes', 'offProdSpecs'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
            const moqEl = document.getElementById('offProdMoq');
            if (moqEl) moqEl.value = '1';
            clearOfficialProdImg();
            saveB2B();
            if (window.vbkSupabaseSync) {
                if (typeof window.vbkSupabaseSync.adminUpsertWholesalePost === 'function') {
                    const res = await window.vbkSupabaseSync.adminUpsertWholesalePost(adminSess.token, newPost);
                    if (!res || !res.ok) await window.vbkSupabaseSync.upsertB2BPost(newPost, 'VBK Wholesale');
                } else {
                    await window.vbkSupabaseSync.upsertB2BPost(newPost, 'VBK Wholesale');
                }
            }
            setOfficialTab('posted');
            renderB2BMarketplace();
        }

        async function editOfficialWholesalePost(postId) {
            const adminSess = getActiveAdminSession();
            if (!isWholesaleAdminSession(adminSess)) {
                return alert('Only VBK wholesale 16 (Wholesale Admin) can edit VBK Wholesale deals.');
            }
            const p = (b2bStore.vbkWholesalePosts || []).find(x => x.id === postId);
            if (!p) return;
            const nn = prompt('Edit Product Name:', p.name);
            if (nn === null) return;
            if (nn.trim()) p.name = nn.trim();
            const nc = prompt('Edit Category (Grocery / Dairy / Fruits / Vegetables / Snacks / Pharmacy):', p.category);
            if (nc !== null && nc.trim()) p.category = nc.trim();
            const np = prompt('Edit Wholesale Price ₹:', p.price);
            if (np !== null && Number(np) > 0) p.price = Number(np);
            const nm = prompt('Edit Min Order Qty (MOQ):', p.moq || 1);
            if (nm !== null && Number(nm) >= 1) p.moq = Math.floor(Number(nm));
            const ns = prompt('Edit Stock Qty:', p.stockQty ?? 100);
            if (ns !== null && Number(ns) >= 0) p.stockQty = Number(ns);
            const nu = prompt('Edit Pack / Unit:', p.unit || '');
            if (nu !== null) p.unit = nu.trim();
            const nimg = prompt('Edit Image URL (or keep current):', p.imageUrl || '');
            if (nimg !== null) p.imageUrl = nimg.trim();
            const nspec = prompt('Edit Specifications:', p.specs || '');
            if (nspec !== null) p.specs = nspec.trim();
            const nd = prompt('Edit District:', p.district || '');
            if (nd !== null) p.district = nd.trim();
            const ng = prompt('Edit Grade:', p.grade || '');
            if (ng !== null) p.grade = ng.trim();
            const nnotes = prompt('Edit Description / Terms:', p.notes || '');
            if (nnotes !== null) p.notes = nnotes.trim();
            saveB2B();
            if (window.vbkSupabaseSync) {
                if (typeof window.vbkSupabaseSync.adminUpsertWholesalePost === 'function') {
                    const res = await window.vbkSupabaseSync.adminUpsertWholesalePost(adminSess.token, p);
                    if (!res || !res.ok) await window.vbkSupabaseSync.upsertB2BPost(p, 'VBK Wholesale');
                } else {
                    await window.vbkSupabaseSync.upsertB2BPost(p, 'VBK Wholesale');
                }
            }
            renderOfficialPortal();
            renderB2BMarketplace();
        }

        async function deleteOfficialWholesalePost(postId) {
            const adminSess = getActiveAdminSession();
            if (!isWholesaleAdminSession(adminSess)) {
                return alert('Only VBK wholesale 16 (Wholesale Admin) can delete VBK Wholesale deals.');
            }
            if (!confirm('Delete this VBK Wholesale product? It will be removed from the app immediately.')) return;
            b2bStore.vbkWholesalePosts = (b2bStore.vbkWholesalePosts || []).filter(x => x.id !== postId);
            saveB2B();
            if (window.vbkSupabaseSync) {
                if (typeof window.vbkSupabaseSync.adminDeleteWholesalePost === 'function') {
                    const res = await window.vbkSupabaseSync.adminDeleteWholesalePost(adminSess.token, postId);
                    if (!res || !res.ok) await window.vbkSupabaseSync.deleteB2BPost(postId);
                } else {
                    await window.vbkSupabaseSync.deleteB2BPost(postId);
                }
            }
            renderOfficialPortal();
            renderB2BMarketplace();
        }

        async function setOffOrderStatus(ticketId, status, extra = {}) {
            const ord = b2bStore.b2bOrders.find(o => o.ticketId === ticketId);
            if (!ord) return;
            if (status !== undefined && status !== null) ord.status = status;
            if (extra.courierName !== undefined) ord.courierName = extra.courierName;
            if (extra.trackingNumber !== undefined) ord.trackingNumber = extra.trackingNumber;
            if (extra.trackingUrl !== undefined) ord.trackingUrl = extra.trackingUrl;
            if (extra.adminResponse !== undefined) ord.adminResponse = extra.adminResponse;
            saveB2B();
            const adminSess = getActiveAdminSession();
            if (window.vbkSupabaseSync) {
                if (adminSess && adminSess.token) {
                    const r = await window.vbkSupabaseSync.adminUpdateB2BOrderStatus(adminSess.token, ticketId, status, extra);
                    if (!r || !r.ok) await window.vbkSupabaseSync.updateB2BOrderStatus(ticketId, status, extra);
                } else {
                    await window.vbkSupabaseSync.updateB2BOrderStatus(ticketId, status, extra);
                }
                window.vbkSupabaseSync.sendNotification({
                    targetUniqueId: ord.buyerId,
                    type: 'order_status',
                    title: `Order ${ord.status} • ${ticketId}`,
                    body: `${ord.productName} (×${ord.qty}) — ${ord.trackingUrl ? 'Track: ' + ord.trackingUrl : (ord.adminResponse || ord.status)}`,
                    refId: ticketId
                });
            }
            renderOfficialPortal();
        }

        function saveOffOrderTracking(ticketId, targetStatus) {
            const cEl = document.getElementById('offCourier_' + ticketId);
            const nEl = document.getElementById('offTrackNo_' + ticketId);
            const uEl = document.getElementById('offTrackUrl_' + ticketId);
            const rEl = document.getElementById('offReply_' + ticketId);
            const ord = b2bStore.b2bOrders.find(o => o.ticketId === ticketId);
            if (!ord) return;
            const nextStatus = targetStatus || ord.status || 'On the Way / In Transit';
            setOffOrderStatus(ticketId, nextStatus, {
                courierName: (cEl?.value ?? ord.courierName ?? '').trim(),
                trackingNumber: (nEl?.value ?? ord.trackingNumber ?? '').trim(),
                trackingUrl: (uEl?.value ?? ord.trackingUrl ?? '').trim(),
                adminResponse: (rEl?.value ?? ord.adminResponse ?? '').trim()
            });
        }

        function renderOfficialPortal() {
            const offId = getOfficialSellerId();
            // Item 7: VBK Official acts as the secure intermediary for ALL B2B orders (both VBK Wholesale & Dealer Market posts)
            const offOrders = (b2bStore.b2bOrders || []).slice();
            const vbkOnlyOrders = offOrders.filter(o => o.source === 'VBK Wholesale' || o.sellerId === offId);
            const dealerOnlyOrders = offOrders.filter(o => o.source !== 'VBK Wholesale' && o.sellerId !== offId);
            const isTransit = (s) => s === 'On the Way / In Transit' || s === 'Delivery Pending';
            const isApproved = (s) => s === 'Approved / Ready to Dispatch' || s === 'Approved';
            const isDelivered = (s) => s === 'Delivered';
            const isComplaint = (o) => o.status === 'Delay' || o.status === 'Return' || Boolean(o.buyerMessage && o.buyerMessage.trim());
            const req = offOrders.filter(o => !o.status || o.status === 'Order Requested');
            const appr = offOrders.filter(o => isApproved(o.status));
            const tran = offOrders.filter(o => isTransit(o.status));
            const deliv = offOrders.filter(o => isDelivered(o.status));
            const comp = offOrders.filter(o => isComplaint(o));

            if (document.getElementById('offCnt_posted')) document.getElementById('offCnt_posted').textContent = (b2bStore.vbkWholesalePosts || []).length;
            if (document.getElementById('offCnt_requested')) document.getElementById('offCnt_requested').textContent = req.length;
            if (document.getElementById('offCnt_vbkOrders')) document.getElementById('offCnt_vbkOrders').textContent = vbkOnlyOrders.length;
            if (document.getElementById('offCnt_dealerOrders')) document.getElementById('offCnt_dealerOrders').textContent = dealerOnlyOrders.length;
            if (document.getElementById('offCnt_approved')) document.getElementById('offCnt_approved').textContent = appr.length;
            if (document.getElementById('offCnt_transit')) document.getElementById('offCnt_transit').textContent = tran.length;
            if (document.getElementById('offCnt_delivered')) document.getElementById('offCnt_delivered').textContent = deliv.length;
            if (document.getElementById('offCnt_complaints')) document.getElementById('offCnt_complaints').textContent = comp.length + (b2bStore.complaints || []).length;

            document.getElementById('offSec_posted').innerHTML = (b2bStore.vbkWholesalePosts || []).length ? (b2bStore.vbkWholesalePosts || []).map(p => `
        <div class="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-start justify-between gap-3 text-xs">
          <div class="flex items-start gap-3 min-w-0">
            ${p.imageUrl ? `<img src="${admEscHtml(p.imageUrl)}" alt="" class="w-16 h-16 rounded-xl object-cover border border-slate-700 shrink-0" />` : `<div class="w-16 h-16 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xl shrink-0">📦</div>`}
            <div class="min-w-0 space-y-1">
              <div class="flex flex-wrap gap-1">
                <span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">${admEscHtml(p.category)}</span>
                <span class="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-bold text-[10px]">MOQ: ${Number(p.moq || 1)}</span>
                <span class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold text-[10px]">Stock: ${Number(p.stockQty ?? 0)}</span>
              </div>
              <div class="font-bold text-sm text-white truncate">${admEscHtml(p.name)}</div>
              <div class="text-slate-400">${admEscHtml(p.unit || '')} ${p.district ? '• ' + admEscHtml(p.district) : ''} ${p.grade ? '• ' + admEscHtml(p.grade) : ''}</div>
              ${p.specs ? `<div class="text-[11px] text-cyan-300"><b>Specs:</b> ${admEscHtml(p.specs)}</div>` : ''}
              ${p.notes ? `<div class="text-slate-300"><b>Notes:</b> ${admEscHtml(p.notes)}</div>` : ''}
            </div>
          </div>
          <div class="text-right shrink-0">
            <div class="font-black text-emerald-400 text-base">₹${Number(p.price || 0).toLocaleString('en-IN')}</div>
            <div class="flex gap-1.5 mt-2">
              <button type="button" onclick="editOfficialWholesalePost('${p.id}')" class="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold text-[10px]">Edit</button>
              <button type="button" onclick="deleteOfficialWholesalePost('${p.id}')" class="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[10px]">Delete</button>
            </div>
          </div>
        </div>`).join('') : `<div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-500">No wholesale products published yet. Use "+ Post Wholesale Item".</div>`;

            const drawOrderCard = (o) => {
                const isDealerPost = o.source && o.source !== 'VBK Wholesale' && o.sellerId !== offId;
                const dlrUser = (typeof usersDb !== 'undefined' && usersDb[o.sellerId]) ? usersDb[o.sellerId] : null;
                const dlrPhoneDisp = o.dealerPhone || (dlrUser && dlrUser.phone) || 'Not saved on post';
                const dlrNameDisp = o.dealerName || (dlrUser && (dlrUser.shopName || dlrUser.name)) || o.sellerId || offId;
                const buyPhoneDisp = o.buyerPhone || 'Not provided';
                const buyAddrDisp = [o.deliveryAddress || o.deliveryDetails, o.deliveryLocation].filter(Boolean).join(' • ') || 'Same registered shop address';
                return `
        <div class="bg-slate-900 border ${isDealerPost ? 'border-amber-500/45' : 'border-cyan-500/30'} rounded-2xl p-4 space-y-2.5 text-xs">
          <div class="flex flex-wrap justify-between gap-2 font-bold">
            <span class="text-emerald-400 font-mono">${admEscHtml(o.ticketId)} • ${admEscHtml(o.buyerName || o.buyerId)} (${admEscHtml(o.buyerId)})</span>
            <div class="flex flex-wrap gap-1.5">
              <span class="px-2 py-0.5 rounded-full ${isDealerPost ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40' : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/30'} text-[10px]">${isDealerPost ? '🤝 Dealer Sale Order' : '🏢 VBK Wholesale Order'}</span>
              <span class="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 text-[10px]">${admEscHtml(o.status || 'Order Requested')}</span>
            </div>
          </div>
          <div class="p-3 rounded-xl bg-slate-800/85 border border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            <div class="space-y-0.5">
              <div class="text-[9.5px] font-black uppercase text-emerald-300">👤 Customer Buyer (Private)</div>
              <div><b>Name:</b> ${admEscHtml(o.buyerName || o.buyerId)} (<span class="font-mono text-emerald-300">${admEscHtml(o.buyerId)}</span>)</div>
              <div><b>Phone:</b> <span class="font-mono text-emerald-300 font-bold">${admEscHtml(buyPhoneDisp)}</span></div>
              <div><b>Address/Location:</b> <span class="text-slate-100">${admEscHtml(buyAddrDisp)}</span></div>
            </div>
            <div class="space-y-0.5 sm:border-l sm:border-white/10 sm:pl-3">
              <div class="text-[9.5px] font-black uppercase text-amber-300">${isDealerPost ? '🏭 Dealer Supplier (Private)' : '🏢 Source Hub'}</div>
              <div><b>Name:</b> ${admEscHtml(dlrNameDisp)}</div>
              <div><b>Dealer ID:</b> <span class="font-mono text-amber-300 font-bold">${admEscHtml(o.sellerId || offId)}</span></div>
              ${isDealerPost ? `<div><b>Dealer Phone:</b> <span class="font-mono text-amber-200 font-bold">${admEscHtml(dlrPhoneDisp)}</span></div>` : '<div class="text-cyan-300 font-bold">Direct VBK Official Warehouse</div>'}
            </div>
          </div>
          <div class="flex items-center justify-between gap-2">
            <div class="font-bold text-slate-100 text-sm">${admEscHtml(o.productName)} (×${Number(o.qty || 1)})</div>
            <div class="font-black text-emerald-400 text-base">₹${Number(o.total || 0).toLocaleString('en-IN')}</div>
          </div>
          <div class="text-[11px] text-slate-400">${admEscHtml(o.paymentMethod || '')} • ${admEscHtml(o.time || '')}</div>
          ${o.buyerMessage ? `<div class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-200"><b>Customer Message:</b> ${admEscHtml(o.buyerMessage)}</div>` : ''}
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            <input id="offCourier_${o.ticketId}" type="text" value="${admEscHtml(o.courierName || '')}" placeholder="Courier / Transport Name" class="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white text-[11px]" />
            <input id="offTrackNo_${o.ticketId}" type="text" value="${admEscHtml(o.trackingNumber || '')}" placeholder="AWB / Tracking ID" class="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white text-[11px]" />
            <input id="offTrackUrl_${o.ticketId}" type="url" value="${admEscHtml(o.trackingUrl || '')}" placeholder="Live Tracking Link (https://...)" class="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white text-[11px]" />
          </div>
          <div class="flex gap-1.5">
            <input id="offReply_${o.ticketId}" type="text" value="${admEscHtml(o.adminResponse || '')}" placeholder="Send message / dispatch update to customer..." class="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white text-[11px]" />
            <button type="button" onclick="saveOffOrderTracking('${o.ticketId}')" class="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] shrink-0">Save Update</button>
          </div>
          ${o.trackingUrl ? `<div class="text-[11px]"><a href="${vbkSafeUrl(o.trackingUrl)}" target="_blank" rel="noopener" class="text-cyan-300 underline font-bold">🔗 Open Tracking Link (${admEscHtml(o.courierName || 'Track')})</a></div>` : ''}
          <div class="flex flex-wrap gap-1.5 pt-1 border-t border-slate-800">
            <button type="button" onclick="saveOffOrderTracking('${o.ticketId}', 'Approved / Ready to Dispatch')" class="px-2.5 py-1 rounded-lg bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 font-bold">✓ Approve / Ready to Dispatch</button>
            <button type="button" onclick="saveOffOrderTracking('${o.ticketId}', 'On the Way / In Transit')" class="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 font-bold">🚚 On the Way + Send Tracking</button>
            <button type="button" onclick="saveOffOrderTracking('${o.ticketId}', 'Delivered')" class="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold">✅ Delivered</button>
            <button type="button" onclick="saveOffOrderTracking('${o.ticketId}', 'Delay')" class="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 font-bold">⏳ Delay</button>
            <button type="button" onclick="saveOffOrderTracking('${o.ticketId}', 'Return')" class="px-2.5 py-1 rounded-lg bg-purple-500/20 text-purple-300 font-bold">↩ Return</button>
          </div>
        </div>`; };

            const drawSection = (elId, arr, emptyTxt) => {
                const el = document.getElementById(elId);
                if (!el) return;
                el.innerHTML = arr.length ? arr.map(drawOrderCard).join('') : `<div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-xs text-slate-500">${emptyTxt}</div>`;
            };
            drawSection('offSec_requested', req, 'No new wholesale order requests yet.');
            drawSection('offSec_vbk_orders', vbkOnlyOrders, 'No VBK Wholesale orders yet.');
            drawSection('offSec_dealer_orders', dealerOnlyOrders, 'No Dealer Sale orders yet.');
            drawSection('offSec_approved', appr, 'No approved / ready-to-dispatch orders.');
            drawSection('offSec_transit', tran, 'No shipments currently in transit.');
            drawSection('offSec_delivered', deliv, 'No completed / delivered orders yet.');
            drawSection('offSec_complaints', comp, 'No customer inquiries, delays, or return requests.');
        }

        // CUSTOMER ADMIN PORTAL (SERVER-VERIFIED ADMIN AUTH + CUSTOMER ALLOW REQUESTS & ACCESS CONTROL)
        let custAdminReqFilter = 'all';

        function admEscHtml(s) {
            return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        }
        // Inline-handler id argument: numbers stay numbers, string ids (imp-...) get safely quoted.
        function vbkIdArg(v) {
            if (typeof v === 'number' && Number.isFinite(v)) return String(v);
            return "'" + String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/</g, '\\x3c').replace(/\r/g, '\\r').replace(/\n/g, '\\n') + "'";
        }
        window.vbkIdArg = vbkIdArg;
        window.vbkLocalQrImgSrc = function (uri) {
            try {
                const v = String(uri || '');
                if (new TextEncoder().encode(v).length > 134) return null; // local QR gen truncates >134 bytes
                if (typeof window.vbkRenderQrSvg !== 'function') return null;
                return 'data:image/svg+xml;utf8,' + encodeURIComponent(window.vbkRenderQrSvg(v));
            } catch (_) { return null; }
        };
        function vbkSafeUrl(u) {
            const v = String(u == null ? '' : u).trim();
            if (/^(https?:|blob:)/i.test(v) || /^data:image\//i.test(v) || /^data:video\//i.test(v)) return admEscHtml(v);
            return '';
        }

        function admNormalizeUserStatus(u) {
            const st = String(u.status || (u.deactivated || u.disabled ? 'disabled' : 'pending')).toLowerCase();
            const type = String(u.accessType || 'trial').toLowerCase() === 'permanent' ? 'permanent' : 'trial';
            const expMs = u.trialExpiresAt ? Date.parse(u.trialExpiresAt) : NaN;
            if (u.disabled || st === 'disabled' || st === 'deactivated') return 'disabled';
            if (u.deactivated || st === 'revoked') return 'revoked';
            if (st === 'expired') return 'expired';
            if (st !== 'active') return 'pending';
            if (type === 'trial' && (!Number.isFinite(expMs) || expMs <= Date.now())) return 'expired';
            return 'active';
        }

        function toDatetimeLocalValue(isoOrDate) {
            const ms = isoOrDate ? Date.parse(isoOrDate) : (Date.now() + 7 * 86400000);
            const d = Number.isFinite(ms) ? new Date(ms) : new Date(Date.now() + 7 * 86400000);
            const pad = n => String(n).padStart(2, '0');
            return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
        }

        function isSupportAdminSession(sess) {
            return Boolean(sess && (sess.role === 'admin' || sess.role === 'support'));
        }

        async function refreshCustomerAdminFromCloud() {
            const sess = getActiveAdminSession();
            if (!isSupportAdminSession(sess)) return;
            if (!hasRealAdminToken(sess)) {
                console.warn('[VBK Admin] Role-only session: no server admin token, admin_list_customers not called.');
                showAdminTokenNotice('⚠️ Customer list could not refresh from server: this sign-in has no server admin token (role-only session). Sign out and sign in again with your Admin ID & password. Showing the saved local list only — approvals may fail until then.');
                renderCustomerAdminDirectory();
                return;
            }
            if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.adminListCustomers === 'function') {
                const cloudList = await window.vbkSupabaseSync.adminListCustomers(sess.token);
                if (Array.isArray(cloudList)) {
                    let changed = false;
                    const cloudIds = new Set();
                    cloudList.forEach(r => {
                        if (r && r.unique_id) cloudIds.add(String(r.unique_id));
                        if (!r || !r.unique_id || resolvePortalRole(r) !== 'merchant') return;
                        const appData = (r.app_data && typeof r.app_data === 'object') ? Object.assign({}, r.app_data) : {};
                        delete appData.status;
                        delete appData.accessType;
                        delete appData.trialExpiresAt;
                        delete appData.sessionVersion;
                        delete appData.deactivated;
                        const existing = usersDb[r.unique_id] || {};
                        const dbStatus = String(r.status || (r.disabled || r.deactivated ? 'disabled' : 'pending')).toLowerCase();
                        const dbType = String(r.access_type || 'trial').toLowerCase() === 'permanent' ? 'permanent' : 'trial';
                        usersDb[r.unique_id] = Object.assign({}, existing, appData, {
                            id: r.id || existing.id,
                            uniqueId: r.unique_id,
                            name: r.name || existing.name || r.unique_id,
                            shopName: r.shop_name || existing.shopName || 'Store',
                            place: r.city || r.district || existing.place || 'Tamil Nadu',
                            state: r.state || existing.state || 'Tamil Nadu',
                            phone: r.phone || existing.phone || '',
                            gmail: r.gmail || existing.gmail || '',
                            ledgerBalance: Number(r.ledger_balance ?? existing.ledgerBalance ?? 0),
                            notes: r.notes ?? existing.notes ?? '',
                            status: dbStatus,
                            accessType: dbType,
                            trialExpiresAt: r.trial_expires_at || null,
                            sessionVersion: Number(r.session_version || 1),
                            activeSessionToken: String(r.active_session_token || ''),
                            lastDeviceInfo: String(r.last_device_info || ''),
                            deactivated: Boolean(r.deactivated),
                            disabled: Boolean(r.disabled),
                            vteam_allow: typeof r.vteam_allow === 'boolean' ? r.vteam_allow : Boolean(existing.vteam_allow),
                            vteam_multibranch_connect: typeof r.vteam_multibranch_connect === 'boolean' ? r.vteam_multibranch_connect : Boolean(existing.vteam_multibranch_connect),
                            vteam_sub_id_limit: r.vteam_sub_id_limit != null ? Math.max(0, Math.min(4, Number(r.vteam_sub_id_limit))) : (existing.vteam_sub_id_limit ?? 4),
                            vteam_total_capacity: r.vteam_total_capacity != null ? Math.max(0, Math.min(4, Number(r.vteam_total_capacity))) : (existing.vteam_total_capacity ?? 4),
                            vteam_code: r.vteam_code || existing.vteam_code || '',
                            createdAt: r.created_at || existing.createdAt || null,
                            lastLogin: r.last_login || existing.lastLogin || null
                        });
                        changed = true;
                    });
                    Object.keys(usersDb).forEach(k => {
                        if (!cloudIds.has(k) && resolvePortalRole(usersDb[k]) === 'merchant') {
                            delete usersDb[k];
                            changed = true;
                        }
                    });
                    if (changed) saveUsers();
                    showAdminTokenNotice(null);
                    renderCustomerAdminDirectory();
                } else {
                    showAdminTokenNotice('⚠️ Customer list could not refresh from server. Check your connection, or sign out and sign in again as Admin. Showing the saved local list only.');
                    renderCustomerAdminDirectory();
                }
            }
        }
        window.refreshCustomerAdminFromCloud = refreshCustomerAdminFromCloud;

        async function openCustomerAdminPortal() {
            const sess = getActiveAdminSession();
            if (!isSupportAdminSession(sess)) {
                alert('Customer admin authentication required.');
                document.getElementById('authScreen')?.classList.remove('hidden');
                return;
            }
            document.getElementById('vbkWebsiteShell')?.classList.add('hidden');
            document.getElementById('mainApp')?.classList.add('hidden');
            document.getElementById('officialPortalView')?.classList.add('hidden');
            const idBadge = document.getElementById('custAdminPortalAccountId');
            if (idBadge) idBadge.textContent = sess.adminId || 'VBK customer support 16';
            document.getElementById('customerAdminPortalView').classList.remove('hidden');
            document.getElementById('customTopicHeading').value = b2bStore.customTopicHeading || 'Custom Ledger & Notes';
            setCustAdminView(custAdminView || 'requests');
            await refreshCustomerAdminFromCloud();
        }

        function setCustAdminView(v) {
            custAdminView = v;
            ['requests', 'all', 'district', 'state', 'ledger', 'alerts', 'b2borders'].forEach(k => {
                const btn = document.getElementById('custAdmBtn_' + k);
                if (!btn) return;
                if (k === 'requests') {
                    btn.className = k === v
                        ? 'px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-black shadow'
                        : 'px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 font-extrabold';
                } else if (k === 'alerts') {
                    btn.className = k === v
                        ? 'px-3 py-1.5 rounded-xl bg-rose-500 text-white font-black shadow'
                        : 'px-3 py-1.5 rounded-xl bg-rose-900/60 border border-rose-500/40 text-rose-200 font-bold';
                } else {
                    btn.className = k === v ? 'px-3 py-1.5 rounded-xl bg-indigo-500 text-white font-bold' : 'px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 font-bold';
                }
            });
            const fBar = document.getElementById('custAdminReqFilterBar');
            if (fBar) fBar.classList.toggle('hidden', v !== 'requests');
            renderCustomerAdminDirectory();
        }

        function setCustAdminReqFilter(f) {
            custAdminReqFilter = f;
            ['all', 'pending', 'active', 'expired', 'revoked'].forEach(k => {
                const b = document.getElementById('reqFilterBtn_' + k);
                if (!b) return;
                b.className = k === f
                    ? 'px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-black'
                    : 'px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 font-bold';
            });
            renderCustomerAdminDirectory();
        }
        window.setCustAdminReqFilter = setCustAdminReqFilter;

        function admGetCardRoot(uid) {
            return Array.from(document.querySelectorAll('#custAdminDirectoryList [data-adm-uid]'))
                .find(el => el.getAttribute('data-adm-uid') === uid) || null;
        }

        function admSelectAccessMode(uid, mode) {
            const card = admGetCardRoot(uid);
            if (!card) return;
            card.setAttribute('data-adm-mode', mode);
            const tBtn = card.querySelector('[data-mode-btn="trial"]');
            const pBtn = card.querySelector('[data-mode-btn="permanent"]');
            const durWrap = card.querySelector('[data-trial-controls]');
            if (tBtn) tBtn.className = mode === 'trial' ? 'flex-1 py-1.5 px-2.5 rounded-lg bg-amber-500 text-slate-950 font-black text-[11px]' : 'flex-1 py-1.5 px-2.5 rounded-lg bg-slate-800 text-slate-300 font-bold text-[11px]';
            if (pBtn) pBtn.className = mode === 'permanent' ? 'flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-500 text-slate-950 font-black text-[11px]' : 'flex-1 py-1.5 px-2.5 rounded-lg bg-slate-800 text-slate-300 font-bold text-[11px]';
            if (durWrap) durWrap.classList.toggle('hidden', mode !== 'trial');
        }
        window.admSelectAccessMode = admSelectAccessMode;

        function admPickTrialOffsetMs(uid, offsetMs, activeKey) {
            admSelectAccessMode(uid, 'trial');
            const card = admGetCardRoot(uid);
            if (!card) return;
            const dtInp = card.querySelector('[data-exp-dt]');
            if (dtInp) dtInp.value = toDatetimeLocalValue(new Date(Date.now() + Number(offsetMs || 0)).toISOString());
            card.querySelectorAll('[data-preset-key]').forEach(btn => {
                const active = String(btn.getAttribute('data-preset-key')) === String(activeKey);
                btn.className = active
                    ? 'px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-[10px]'
                    : 'px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-200 font-bold text-[10px] border border-slate-700';
            });
        }
        window.admPickTrialOffsetMs = admPickTrialOffsetMs;

        function admPickTrialPreset(uid, days) {
            admPickTrialOffsetMs(uid, Number(days || 1) * 86400000, 'd_' + Number(days || 1));
        }
        window.admPickTrialPreset = admPickTrialPreset;

        function admClearPermanentPreset(uid) {
            const card = admGetCardRoot(uid);
            if (card) {
                const dtInp = card.querySelector('[data-exp-dt]');
                if (dtInp) dtInp.value = '';
                card.querySelectorAll('[data-preset-key]').forEach(btn => {
                    const active = btn.getAttribute('data-preset-key') === 'clear_perm';
                    btn.className = active
                        ? 'px-2.5 py-1 rounded-lg bg-emerald-400 text-slate-950 font-black text-[10px]'
                        : 'px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-200 font-bold text-[10px] border border-slate-700';
                });
            }
            admSelectAccessMode(uid, 'permanent');
        }
        window.admClearPermanentPreset = admClearPermanentPreset;

        async function admApproveActivateCustomer(uid) {
            const u = usersDb[uid];
            if (!u) return;
            const card = admGetCardRoot(uid);
            const mode = (card && card.getAttribute('data-adm-mode')) || (u.accessType === 'permanent' ? 'permanent' : 'trial');
            let expiresIso = null;
            if (mode === 'trial') {
                const dtVal = card?.querySelector('[data-exp-dt]')?.value || '';
                const parsedMs = dtVal ? Date.parse(dtVal) : (Date.now() + 7 * 86400000);
                if (!Number.isFinite(parsedMs)) return alert('Pick a valid Trial Expiry date & time.');
                expiresIso = new Date(parsedMs).toISOString();
            }

            const sess = getActiveAdminSession();
            if (sess && sess.token && window.vbkSupabaseSync && typeof window.vbkSupabaseSync.adminSetCustomerAccess === 'function') {
                const cloudRes = await window.vbkSupabaseSync.adminSetCustomerAccess(sess.token, u.uniqueId, 'active', mode, expiresIso);
                if (!cloudRes.ok) {
                    return alert('Could not update this account. Please sign in again and try once more.');
                }
                if (cloudRes.data) {
                    u.sessionVersion = Number(cloudRes.data.session_version || ((u.sessionVersion || 1) + 1));
                }
            } else {
                u.sessionVersion = Number(u.sessionVersion || 1) + 1;
            }

            u.status = 'active';
            u.accessType = mode;
            u.trialExpiresAt = expiresIso;
            u.deactivated = false;
            u.disabled = false;
            saveUsers();
            renderCustomerAdminDirectory();
            alert(mode === 'permanent'
                ? `✅ ${u.uniqueId} activated with Permanent access!`
                : `✅ ${u.uniqueId} activated on Trial until ${new Date(expiresIso).toLocaleString()}!`);
        }
        window.admApproveActivateCustomer = admApproveActivateCustomer;

        async function admRevokeCustomerAccess(uid, targetStatus = 'revoked') {
            const u = usersDb[uid];
            if (!u) return;
            const isDisable = targetStatus === 'disabled';
            if (!confirm(`${isDisable ? 'Disable account' : 'Revoke access'} for ${u.uniqueId}?\n\nTheir ID, password & shop data stay saved so you can Reactivate/Extend later, and all currently logged-in devices will be logged out immediately.`)) return;

            const sess = getActiveAdminSession();
            if (sess && sess.token && window.vbkSupabaseSync && typeof window.vbkSupabaseSync.adminSetCustomerAccess === 'function') {
                const cloudRes = await window.vbkSupabaseSync.adminSetCustomerAccess(sess.token, u.uniqueId, targetStatus, u.accessType || 'trial', u.trialExpiresAt || null);
                if (!cloudRes.ok) {
                    return alert('Could not update this account status. Please sign in again and try once more.');
                }
                if (cloudRes.data) {
                    u.sessionVersion = Number(cloudRes.data.session_version || ((u.sessionVersion || 1) + 1));
                }
            } else {
                u.sessionVersion = Number(u.sessionVersion || 1) + 1;
            }

            u.status = targetStatus;
            u.deactivated = true;
            u.disabled = isDisable;
            saveUsers();
            renderCustomerAdminDirectory();
            alert(`${isDisable ? '⏸️ Account disabled' : '🚫 Access revoked'} for ${u.uniqueId}. Active devices will disconnect immediately.`);
        }
        window.admRevokeCustomerAccess = admRevokeCustomerAccess;

        function addManualCustomerEntry() {
            const name = (document.getElementById('manCustName').value || '').trim();
            if (!name) return alert('Enter Customer Name');
            const shopName = (document.getElementById('manCustShop').value || '').trim() || 'Shop';
            const place = (document.getElementById('manCustPlace').value || '').trim() || 'Coimbatore';
            const state = (document.getElementById('manCustState').value || '').trim() || 'Tamil Nadu';
            const phone = (document.getElementById('manCustPhone').value || '').trim();
            const balance = Number(document.getElementById('manCustBalance').value) || 0;
            const notes = (document.getElementById('manCustNotes').value || '').trim();
            const uid = `${name.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 6) || 'CUST'}${Math.floor(1000 + Math.random() * 9000)}`;

            usersDb[uid] = {
                name, shopName, place, state, phone, gmail: '',
                uniqueId: uid, password: String(Math.floor(100000 + Math.random() * 900000)),
                walletBalance: 0, ledgerBalance: balance, notes,
                products: [], sales: [], expenses: [], stockHistory: [], kadan: [], reminders: [], requests: [], cart: [], heldBills: [], extraCharge: 0
            };
            ['manCustName', 'manCustShop', 'manCustPlace', 'manCustState', 'manCustPhone', 'manCustBalance', 'manCustNotes'].forEach(id => document.getElementById(id).value = '');
            saveUsers();
            renderCustomerAdminDirectory();
        }

        function saveCustomTopic() {
            b2bStore.customTopicHeading = document.getElementById('customTopicHeading').value;
            saveB2B();
        }

        function addCustomLedgerEntry() {
            const title = (document.getElementById('customTopicTitle').value || '').trim();
            const amt = Number(document.getElementById('customTopicAmt').value) || 0;
            const body = (document.getElementById('customTopicBody').value || '').trim();
            if (!title && !body) return;
            b2bStore.customLedgerEntries = b2bStore.customLedgerEntries || [];
            b2bStore.customLedgerEntries.unshift({ id: Date.now(), title, amt, body });
            document.getElementById('customTopicTitle').value = '';
            document.getElementById('customTopicAmt').value = '';
            document.getElementById('customTopicBody').value = '';
            saveB2B();
            renderCustomerAdminDirectory();
        }

        async function resetCustomerPasswordOnly(uid) {
            const u = usersDb[uid];
            if (!u) return;
            const newPass = prompt(`Set New Password for ${u.name} (ID: ${u.uniqueId}) — Min 5 chars, NO symbols:`, '');
            if (newPass === null) return;
            const chk = validateVbkPassword(newPass);
            if (!chk.ok) return alert(chk.msg);
            const sess = getActiveAdminSession();
            if (sess && sess.token && window.vbkSupabaseSync && typeof window.vbkSupabaseSync.adminResetCustomerPassword === 'function') {
                const cloudRes = await window.vbkSupabaseSync.adminResetCustomerPassword(sess.token, u.uniqueId, chk.val);
                if (!cloudRes || !cloudRes.ok) {
                    return alert('Could not update the password. Please try again.');
                }
            }
            delete u.password;
            saveUsers();
            renderCustomerAdminDirectory();
            alert(`Password updated for ${u.uniqueId}.`);
        }

        async function editCustomerRecord(uid) {
            const u = usersDb[uid];
            if (!u) return;
            const n = prompt('Customer Name:', u.name); if (n && n.trim()) u.name = n.trim();
            const sn = prompt('Shop Name:', u.shopName || ''); if (sn !== null && sn.trim()) u.shopName = sn.trim();
            const newIdRaw = prompt('Customer User ID:', u.uniqueId);
            const newId = newIdRaw ? newIdRaw.trim().toUpperCase() : u.uniqueId;
            if (newId && newId !== u.uniqueId) {
                if (usersDb[newId]) return alert('That User ID already exists.');
                delete usersDb[uid];
                u.uniqueId = newId;
                usersDb[newId] = u;
            }
            const em = prompt('Customer Email / Gmail:', u.gmail || ''); if (em !== null) u.gmail = em.trim();
            const ph = prompt('Customer Phone:', u.phone || ''); if (ph !== null && ph.trim()) u.phone = ph.trim();
            const p = prompt('District / Place:', u.place); if (p && p.trim()) u.place = p.trim();
            const s = prompt('State:', u.state || 'Tamil Nadu'); if (s && s.trim()) u.state = s.trim();
            const bal = prompt('Ledger Balance ₹:', u.ledgerBalance || 0); if (bal !== null) u.ledgerBalance = Number(bal) || 0;
            const note = prompt('Notes below customer:', u.notes || ''); if (note !== null) u.notes = note;
            saveUsers();
            const sess = getActiveAdminSession();
            if (sess && sess.token && window.vbkSupabaseSync && typeof window.vbkSupabaseSync.adminUpdateCustomer === 'function') {
                const updRes = await window.vbkSupabaseSync.adminUpdateCustomer(sess.token, {
                    targetUniqueId: uid,
                    newUniqueId: u.uniqueId,
                    name: u.name,
                    shopName: u.shopName || '',
                    place: u.place || '',
                    state: u.state || 'Tamil Nadu',
                    gmail: u.gmail || '',
                    phone: u.phone || '',
                    ledgerBalance: Number(u.ledgerBalance || 0),
                    notes: u.notes || '',
                    deactivated: Boolean(u.deactivated)
                });
                if (!updRes || !updRes.ok) {
                    alert('Saved on this device. Cloud update will retry automatically.');
                }
            }
            renderCustomerAdminDirectory();
        }
        async function admForceLogoutAllDevices(uid) {
            const u = usersDb[uid];
            if (!u) return;
            if (!confirm(`Force logout all active devices for ${u.uniqueId}?`)) return;
            const sess = getActiveAdminSession();
            if (sess && sess.token && window.vbkSupabaseSync && typeof window.vbkSupabaseSync.adminForceLogoutUser === 'function') {
                const res = await window.vbkSupabaseSync.adminForceLogoutUser(sess.token, u.uniqueId);
                if (!res || !res.ok) {
                    return alert('Could not log out this account from other devices. Please try again.');
                }
                if (res.data && res.data.session_version) {
                    u.sessionVersion = Number(res.data.session_version);
                } else {
                    u.sessionVersion = Number(u.sessionVersion || 1) + 1;
                }
            } else {
                u.sessionVersion = Number(u.sessionVersion || 1) + 1;
            }
            u.activeSessionToken = '';
            saveUsers();
            renderCustomerAdminDirectory();
            alert(`✅ All active devices logged out for ${u.uniqueId}.`);
        }
        window.admForceLogoutAllDevices = admForceLogoutAllDevices;

        async function deleteCustomerRecord(uid) {
            const existing = usersDb[uid];
            if (!existing) return;
            if (!confirm(`DELETE USER ${uid} permanently?\n\nThis wipes their account, inventory, sales, orders, and chat records permanently.`)) return;
            const targetUuid = existing.id || existing.supabaseUserId || '';
            const sess = getActiveAdminSession();
            if (!sess || !sess.token || !window.vbkSupabaseSync || typeof window.vbkSupabaseSync.adminDeleteCustomer !== 'function') {
                return alert('Delete stopped. Please sign in again as Admin. No data was deleted.');
            }
            const delRes = await window.vbkSupabaseSync.adminDeleteCustomer(sess.token, uid, targetUuid);
            if (!delRes || !delRes.ok) {
                return alert('Delete could not be completed. No data was deleted. Please try again.');
            }
            delete usersDb[uid];
            saveUsers();
            renderCustomerAdminDirectory();
            alert('✅ User and all their data have been deleted.');
        }

        function renderCustomerAdminDirectory() {
            const list = Object.values(usersDb);
            document.getElementById('admTotalCustCount').textContent = list.length;
            const pendingCnt = list.filter(u => admNormalizeUserStatus(u) === 'pending').length;
            const activeCnt = list.filter(u => admNormalizeUserStatus(u) === 'active').length;
            const expiredCnt = list.filter(u => admNormalizeUserStatus(u) === 'expired').length;
            const revokedCnt = list.filter(u => ['revoked', 'disabled'].includes(admNormalizeUserStatus(u))).length;
            if (document.getElementById('admAllowReqCount')) document.getElementById('admAllowReqCount').textContent = String(pendingCnt || list.length);
            if (document.getElementById('reqCnt_pending')) document.getElementById('reqCnt_pending').textContent = String(pendingCnt);
            if (document.getElementById('reqCnt_active')) document.getElementById('reqCnt_active').textContent = String(activeCnt);
            if (document.getElementById('reqCnt_expired')) document.getElementById('reqCnt_expired').textContent = String(expiredCnt);
            if (document.getElementById('reqCnt_revoked')) document.getElementById('reqCnt_revoked').textContent = String(revokedCnt);

            document.getElementById('customLedgerEntriesList').innerHTML = (b2bStore.customLedgerEntries || []).map(e => `<div class="p-2 rounded-lg bg-slate-800 border border-slate-700"><b>${admEscHtml(e.title)}</b> ${e.amt ? '— ₹' + e.amt : ''}<div class="text-slate-400">${admEscHtml(e.body)}</div></div>`).join('');
            const container = document.getElementById('custAdminDirectoryList');
            if (!list.length) { container.innerHTML = `<div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-slate-400">No customers signed up yet.</div>`; return; }

            if (custAdminView === 'requests') {
                const orderRank = { pending: 0, expired: 1, disabled: 2, revoked: 2, active: 3 };
                const filtered = list
                    .filter(u => {
                        const st = admNormalizeUserStatus(u);
                        if (custAdminReqFilter === 'all') return true;
                        if (custAdminReqFilter === 'revoked') return st === 'revoked' || st === 'disabled';
                        return st === custAdminReqFilter;
                    })
                    .sort((a, b) => (orderRank[admNormalizeUserStatus(a)] ?? 9) - (orderRank[admNormalizeUserStatus(b)] ?? 9));

                if (!filtered.length) {
                    container.innerHTML = `<div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-slate-400">No users in "${admEscHtml(custAdminReqFilter)}" status.</div>`;
                    return;
                }

                container.innerHTML = filtered.map(u => {
                    const st = admNormalizeUserStatus(u);
                    const mode = String(u.accessType || 'trial').toLowerCase() === 'permanent' ? 'permanent' : 'trial';
                    const expMs = u.trialExpiresAt ? Date.parse(u.trialExpiresAt) : NaN;
                    const dtInputVal = toDatetimeLocalValue(Number.isFinite(expMs) && expMs > Date.now() ? u.trialExpiresAt : new Date(Date.now() + 7 * 86400000).toISOString());
                    const remStr = (mode === 'trial' && Number.isFinite(expMs) && expMs > Date.now())
                        ? formatRemainingCountdown(expMs - Date.now()) + ' left'
                        : (Number.isFinite(expMs) ? new Date(expMs).toLocaleString() : 'Not set');
                    const badgeCls = st === 'pending'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                        : (st === 'active'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                            : (st === 'expired'
                                ? 'bg-orange-500/20 text-orange-300 border-orange-400/50'
                                : 'bg-rose-500/20 text-rose-300 border-rose-400/50'));
                    const badgeLabel = st === 'pending'
                        ? '⏳ PENDING APPROVAL'
                        : (st === 'active'
                            ? (mode === 'permanent' ? '✓ ACTIVE · PERMANENT' : `⏱️ ACTIVE · TRIAL (${remStr})`)
                            : (st === 'expired' ? '⌛ TRIAL EXPIRED' : (st === 'disabled' ? '⏸️ DISABLED' : '🚫 ACCESS REVOKED')));
                    const safeUidAttr = admEscHtml(u.uniqueId);
                    const safeUidJs = String(u.uniqueId || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
                    const activateLabel = st === 'pending'
                        ? '✓ Approve / Activate'
                        : (st === 'active' ? '⚡ Update / Extend Access' : '🔄 Reactivate / Extend Trial');

                    return `
        <div data-adm-uid="${safeUidAttr}" data-adm-mode="${mode}" class="bg-slate-900 border ${st === 'pending' ? 'border-amber-400/50' : (st === 'revoked' || st === 'disabled' ? 'border-rose-500/40' : 'border-slate-800')} rounded-2xl p-4 space-y-3">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="min-w-0 space-y-0.5">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-extrabold text-sm text-white">${admEscHtml(u.name || u.uniqueId)}</span>
                <span class="text-xs text-slate-400">(${admEscHtml(u.shopName || 'Store')})</span>
                <span class="px-2 py-0.5 rounded-full border text-[10px] font-black ${badgeCls}">${badgeLabel}</span>
              </div>
              <div class="font-mono text-emerald-400 font-bold text-xs">ID: ${safeUidAttr}${u.gmail ? ` • Email: ${admEscHtml(u.gmail)}` : ''} • Login v${Number(u.sessionVersion || 1)}</div>
              <div class="text-[11px] text-slate-400">${admEscHtml(u.place || '-')}, ${admEscHtml(u.state || '-')} • Phone: ${admEscHtml(u.phone || '-')}</div>
              <div class="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10px]">
                <span class="px-2 py-0.5 rounded-full font-bold ${u.activeSessionToken ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40' : 'bg-slate-800 text-slate-400 border border-slate-700'}">${u.activeSessionToken ? '🟢 Device Connected' : '⚪ Offline'}</span>
                ${u.lastDeviceInfo ? `<span class="text-slate-400">${admEscHtml(u.lastDeviceInfo)}</span>` : ''}
              </div>
            </div>
            <div class="text-right text-[10px] text-slate-400 space-y-0.5">
              <div>Expiry: <span class="text-slate-200 font-mono">${mode === 'permanent' ? 'Never (Permanent)' : admEscHtml(remStr)}</span></div>
              ${u.lastLogin ? `<div>Last Login: ${admEscHtml(new Date(u.lastLogin).toLocaleString())}</div>` : ''}
            </div>
          </div>

          <div class="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2.5">
            <div class="flex gap-1.5">
              <button type="button" data-mode-btn="trial" onclick="admSelectAccessMode('${safeUidJs}', 'trial')" class="flex-1 py-1.5 px-2.5 rounded-lg ${mode === 'trial' ? 'bg-amber-500 text-slate-950 font-black' : 'bg-slate-800 text-slate-300 font-bold'} text-[11px]">⏱️ Trial Period</button>
              <button type="button" data-mode-btn="permanent" onclick="admSelectAccessMode('${safeUidJs}', 'permanent')" class="flex-1 py-1.5 px-2.5 rounded-lg ${mode === 'permanent' ? 'bg-emerald-500 text-slate-950 font-black' : 'bg-slate-800 text-slate-300 font-bold'} text-[11px]">♾️ Permanent Access</button>
            </div>
            <div data-trial-controls class="${mode === 'trial' ? '' : 'hidden'} space-y-2">
              <div class="flex flex-wrap gap-1.5 items-center">
                <span class="text-[10px] text-slate-400 font-bold mr-1">Quick Trial:</span>
                <button type="button" data-preset-key="m_2" onclick="admPickTrialOffsetMs('${safeUidJs}', 120000, 'm_2')" class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-200 font-bold border border-slate-700 text-[10px]">+2 Minutes</button>
                ${[1, 3, 7, 15, 30].map(d => `<button type="button" data-preset-key="d_${d}" onclick="admPickTrialPreset('${safeUidJs}', ${d})" class="px-2.5 py-1 rounded-lg ${d === 7 ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-800 hover:bg-slate-700 text-amber-200 font-bold border border-slate-700'} text-[10px]">+${d} Day${d > 1 ? 's' : ''}</button>`).join('')}
                <button type="button" data-preset-key="clear_perm" onclick="admClearPermanentPreset('${safeUidJs}')" class="px-2.5 py-1 rounded-lg bg-emerald-950/70 hover:bg-emerald-900 text-emerald-300 font-bold border border-emerald-500/40 text-[10px]">Clear / Permanent</button>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-[10px] text-slate-400 font-bold shrink-0">Visual Calendar &amp; Time:</span>
                <input data-exp-dt type="datetime-local" value="${dtInputVal}" class="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-600 text-white text-xs font-mono focus:outline-none focus:border-amber-400" />
              </div>
            </div>
          </div>

          <div class="flex flex-wrap gap-2">
            <button type="button" onclick="admApproveActivateCustomer('${safeUidJs}')" class="flex-1 min-w-[150px] py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs">${activateLabel}</button>
            <button type="button" onclick="editCustomerRecord('${safeUidJs}')" class="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs">✏️ Edit ID/Email</button>
            <button type="button" onclick="resetCustomerPasswordOnly('${safeUidJs}')" class="py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs">🔑 Reset Password</button>
            ${st !== 'disabled' ? `<button type="button" onclick="admRevokeCustomerAccess('${safeUidJs}', 'disabled')" class="py-2 px-3 rounded-xl bg-amber-600/90 hover:bg-amber-500 text-white font-black text-xs">⏸️ Disable Account</button>` : ''}
            ${st !== 'revoked' ? `<button type="button" onclick="admRevokeCustomerAccess('${safeUidJs}', 'revoked')" class="py-2 px-3 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white font-black text-xs">🚫 Revoke Access</button>` : ''}
            <button type="button" onclick="admForceLogoutAllDevices('${safeUidJs}')" class="py-2 px-3 rounded-xl bg-cyan-700/90 hover:bg-cyan-600 text-white font-bold text-xs">📱 Force Logout All Devices</button>
            <button type="button" onclick="deleteCustomerRecord('${safeUidJs}')" class="py-2 px-3 rounded-xl bg-slate-800 hover:bg-rose-900 text-rose-300 border border-rose-500/30 font-bold text-xs">🗑️ Delete User</button>
          </div>
        </div>`;
                }).join('');
                return;
            }

            if (custAdminView === 'district') {
                const grouped = {}; list.forEach(u => { const k = u.place || 'Unknown'; grouped[k] = grouped[k] || []; grouped[k].push(u); });
                container.innerHTML = Object.entries(grouped).map(([dist, arr]) => `<div class="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2"><div class="font-extrabold text-emerald-400">District: ${admEscHtml(dist)} (${arr.length})</div>${arr.map(u => `<div class="p-2 rounded-xl bg-slate-800 flex justify-between"><span><b>${admEscHtml(u.name)}</b> • <span class="font-mono text-indigo-300">${admEscHtml(u.uniqueId)}</span></span><span>₹${u.ledgerBalance || 0}</span></div>`).join('')}</div>`).join('');
                return;
            }

            if (custAdminView === 'state') {
                const grouped = {}; list.forEach(u => { const k = u.state || 'Tamil Nadu'; grouped[k] = grouped[k] || []; grouped[k].push(u); });
                container.innerHTML = Object.entries(grouped).map(([st, arr]) => `<div class="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2"><div class="font-extrabold text-cyan-300">State: ${admEscHtml(st)} (${arr.length})</div>${arr.map(u => `<div class="p-2 rounded-xl bg-slate-800 flex justify-between"><span><b>${admEscHtml(u.name)}</b> • ${admEscHtml(u.place)}</span><span>${admEscHtml(u.phone)}</span></div>`).join('')}</div>`).join('');
                return;
            }

            const alertsArr = (b2bStore && b2bStore.adminAccountAlerts) || [];
            const aCntEl = document.getElementById('admAlertCnt');
            if (aCntEl) aCntEl.textContent = alertsArr.length;
            const b2bAll = (b2bStore && b2bStore.b2bOrders) || [];
            const b2bCntEl = document.getElementById('admB2bOrdCnt');
            if (b2bCntEl) b2bCntEl.textContent = b2bAll.length;
            if (custAdminView === 'b2borders') {
                const offIdAdm = typeof getOfficialSellerId === 'function' ? getOfficialSellerId() : 'VBK wholesale 16';
                const vbkOrds = b2bAll.filter(o => o.source === 'VBK Wholesale' || o.sellerId === offIdAdm);
                const dlrOrds = b2bAll.filter(o => o.source !== 'VBK Wholesale' && o.sellerId !== offIdAdm);
                const drawAdmOrd = (o, isDlr) => {
                    const du = usersDb[o.sellerId] || {};
                    return `<div class="p-3 rounded-xl bg-slate-800/85 border ${isDlr ? 'border-amber-500/40' : 'border-cyan-500/35'} space-y-1.5 text-[11px]">
                      <div class="flex justify-between font-bold"><span class="font-mono text-emerald-400">${admEscHtml(o.ticketId)} • ${admEscHtml(o.productName)} (×${Number(o.qty || 1)})</span><span class="text-emerald-300">₹${Number(o.total || 0).toLocaleString('en-IN')}</span></div>
                      <div class="text-slate-200"><b>Buyer:</b> ${admEscHtml(o.buyerName || o.buyerId)} (${admEscHtml(o.buyerId)}) • 📞 <b>${admEscHtml(o.buyerPhone || '-')}</b></div>
                      <div class="text-slate-300"><b>Address:</b> ${admEscHtml([o.deliveryAddress || o.deliveryDetails, o.deliveryLocation].filter(Boolean).join(' • ') || '-')}</div>
                      ${isDlr ? `<div class="text-amber-300"><b>Dealer:</b> ${admEscHtml(o.dealerName || du.shopName || o.sellerId)} (${admEscHtml(o.sellerId)}) • 📞 <b>${admEscHtml(o.dealerPhone || du.phone || '-')}</b></div>` : '<div class="text-cyan-300 font-bold">🏢 VBK Wholesale Direct</div>'}
                    </div>`;
                };
                container.innerHTML = `<div class="space-y-4">
                  <div class="bg-slate-900 border border-amber-500/40 rounded-2xl p-4 space-y-2.5">
                    <div class="font-extrabold text-amber-300 text-sm">🤝 Dealer Sale Orders (${dlrOrds.length}) — Customer + Dealer Transport Details</div>
                    ${dlrOrds.length ? dlrOrds.map(o => drawAdmOrd(o, true)).join('') : '<div class="text-slate-400 text-xs">No dealer sale orders yet.</div>'}
                  </div>
                  <div class="bg-slate-900 border border-cyan-500/40 rounded-2xl p-4 space-y-2.5">
                    <div class="font-extrabold text-cyan-300 text-sm">🏢 VBK Wholesale Orders (${vbkOrds.length})</div>
                    ${vbkOrds.length ? vbkOrds.map(o => drawAdmOrd(o, false)).join('') : '<div class="text-slate-400 text-xs">No VBK Wholesale orders yet.</div>'}
                  </div>
                </div>`;
                return;
            }
            if (custAdminView === 'alerts') {
                container.innerHTML = alertsArr.length ? alertsArr.map(a => `
          <div class="bg-slate-900 border ${a.action === 'DELETED' ? 'border-rose-500/50' : 'border-amber-500/50'} rounded-2xl p-4 space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black ${a.action === 'DELETED' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'}">${a.action === 'CUSTOMER_FEEDBACK' ? '📨 CUSTOMER FEEDBACK' : a.action === 'HELP_REPORT' ? '📨 HELP REQUEST' : a.action === 'DELETED' ? '🗑️ ACCOUNT DELETED' : '⏸️ TEMP DEACTIVATED'}</span>
              <span class="text-[10px] text-slate-400 font-mono">${admEscHtml(a.time)}</span>
            </div>
            <div class="font-extrabold text-sm text-white">${admEscHtml(a.name)} (${admEscHtml(a.shopName)}) — <span class="font-mono text-emerald-400">${admEscHtml(a.uniqueId)}</span></div>
            <div class="text-[11px] text-slate-400">Phone: ${admEscHtml(a.phone || '-')} • Place: ${admEscHtml(a.place || '-')} • Reason: ${admEscHtml(a.reason || 'User initiated')}</div>
            ${a.action === 'DEACTIVATED' && usersDb[a.uniqueId] && usersDb[a.uniqueId].deactivated ? `<button type="button" onclick="adminReactivateUser(decodeURIComponent('${encodeURIComponent(a.uniqueId)}'))" class="mt-1 px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px]">✓ Reactivate Account</button>` : ''}
          </div>`).join('') : `<div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-slate-400">No account deletion or deactivation alerts yet.</div>`;
                return;
            }

            container.innerHTML = list.map(u => `
        <div class="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2">
          <div class="flex justify-between gap-2">
            <div>
              <div class="font-extrabold text-sm text-white">${admEscHtml(u.name)} <span class="text-xs text-slate-400">(${admEscHtml(u.shopName)})</span></div>
              <div class="font-mono text-emerald-400 font-bold">ID: ${admEscHtml(u.uniqueId)}</div>
              <div class="text-slate-400">Place: ${admEscHtml(u.place)} • State: ${admEscHtml(u.state || 'Tamil Nadu')} • Phone: ${admEscHtml(u.phone || '-')}${u.gmail ? ` • Email: ${admEscHtml(u.gmail)}` : ''}</div>
            </div>
            <div class="text-right">
              <div class="text-xs font-bold text-amber-300">Ledger: ₹${u.ledgerBalance || 0}</div>
              <div class="flex flex-wrap justify-end gap-1 mt-1.5">
                <button type="button" onclick="setCustAdminView('requests'); admApproveActivateCustomer(decodeURIComponent('${encodeURIComponent(u.uniqueId)}'))" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px]">Approve</button>
                <button type="button" onclick="admRevokeCustomerAccess(decodeURIComponent('${encodeURIComponent(u.uniqueId)}'))" class="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold text-[10px]">Revoke</button>
                <button type="button" onclick="editCustomerRecord(decodeURIComponent('${encodeURIComponent(u.uniqueId)}'))" class="px-2.5 py-1 rounded-lg bg-slate-800 text-white font-bold text-[10px]">Edit ID/Email</button>
                <button type="button" onclick="resetCustomerPasswordOnly(decodeURIComponent('${encodeURIComponent(u.uniqueId)}'))" class="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold text-[10px]">Reset Password</button>
                <button type="button" onclick="deleteCustomerRecord(decodeURIComponent('${encodeURIComponent(u.uniqueId)}'))" class="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[10px]">Delete</button>
              </div>
            </div>
          </div>
          <div class="p-2.5 rounded-xl bg-slate-800/80 text-slate-300 text-[11px]"><b>Notes:</b> ${admEscHtml(u.notes || 'No notes.')}</div>
        </div>`).join('');
        }

        // B2B & VBK WALLET (REAL MONEY ONLY)
        function setB2BSubTab(tab) {
            b2bSubTab = tab;
            document.getElementById('b2bTab_vbk_wholesale').className = tab === 'vbk_wholesale' ? 'py-2.5 rounded-xl bg-slate-900 text-white shadow' : 'py-2.5 rounded-xl text-slate-700';
            document.getElementById('b2bTab_dealers_wholesale').className = tab === 'dealers_wholesale' ? 'py-2.5 rounded-xl bg-emerald-600 text-white shadow' : 'py-2.5 rounded-xl text-slate-700';
            document.getElementById('b2bSec_vbk_wholesale').classList.toggle('hidden', tab !== 'vbk_wholesale');
            document.getElementById('b2bSec_dealers_wholesale').classList.toggle('hidden', tab !== 'dealers_wholesale');
            renderB2BMarketplace();
        }

        function setB2BCategory(c) { b2bCategoryFilter = c; renderB2BMarketplace(); }

        function renderB2BMarketplace() {
            const q = (document.getElementById('b2bSearchInput').value || '').toLowerCase(), g = document.getElementById('b2bGradeFilter').value;
            const fn = (arr) => arr.filter(p => (b2bCategoryFilter === 'All' || p.category === b2bCategoryFilter) && (g === 'ALL' || p.grade === g) && (!q || p.name.toLowerCase().includes(q) || (p.district && p.district.toLowerCase().includes(q))));
            const card = (p, src) => {
                const isOfficial = src === 'VBK Wholesale';
                const safeId = admEscHtml(p.id);
                const imgHtml = p.imageUrl
                    ? `<img src="${admEscHtml(p.imageUrl)}" alt="${admEscHtml(p.name)}" class="w-full h-36 sm:h-40 object-cover rounded-2xl border border-slate-200 bg-slate-100" />`
                    : `<div class="w-full h-24 rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-800 border border-slate-700/60 flex items-center justify-between px-4 text-white"><span class="text-2xl">📦</span><span class="text-[10px] font-black uppercase tracking-widest text-[#f5d076]">${admEscHtml(p.category || 'Wholesale')}</span></div>`;
                return `<div class="group bg-white rounded-3xl border border-slate-200/90 hover:border-indigo-400 p-4 shadow-sm hover:shadow-xl transition-all duration-200 flex flex-col justify-between gap-3">
                  <div class="space-y-2">
                    ${imgHtml}
                    <div class="flex flex-wrap items-center gap-1.5">
                      ${isOfficial ? `<span class="text-[9.5px] px-2.5 py-0.5 rounded-full bg-slate-900 text-[#f5d076] font-black tracking-wide">★ VBK OFFICIAL</span>` : `<span class="text-[9.5px] px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-black">🤝 VBK Managed Deal</span>`}
                      <span class="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold">${admEscHtml(p.category)}</span>
                      ${p.grade ? `<span class="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold">${admEscHtml(p.grade)}</span>` : ''}
                    </div>
                    <div>
                      <h3 class="font-black text-base text-slate-900 leading-snug">${admEscHtml(p.name)}</h3>
                      <div class="text-[11px] text-slate-500 mt-0.5">${admEscHtml(p.unit || 'Bulk Pack')} • <span class="font-bold text-indigo-700">Handled by VBK Transport Team</span></div>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                      <span class="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900">Min Order: ${Math.max(1, Number(p.moq || 1))}</span>
                      ${isOfficial ? `<span class="px-2 py-0.5 rounded-lg bg-teal-100 text-teal-800">In Stock: ${Number(p.stockQty ?? 100)}</span>` : ''}
                    </div>
                    ${p.specs ? `<div class="px-3 py-2 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-slate-700">${admEscHtml(p.specs)}</div>` : ''}
                  </div>
                  <div class="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <div class="text-[9.5px] font-bold uppercase text-slate-400">Wholesale Price</div>
                      <div class="text-xl font-black text-emerald-700">₹${Number(p.price || 0).toLocaleString('en-IN')}</div>
                    </div>
                    <button type="button" onclick="openTransactionModal('${safeId}', '${src}')" class="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950 hover:from-emerald-600 hover:to-teal-600 text-white font-black text-xs shadow-md active:scale-95 transition">🛒 Order Now</button>
                  </div>
                </div>`;
            };
            const dlrPhInp = document.getElementById('dlrProdPhone');
            if (dlrPhInp && !dlrPhInp.value && currentUser?.phone) dlrPhInp.value = currentUser.phone;
            document.getElementById('vbkWholesaleGrid').innerHTML = fn(b2bStore.vbkWholesalePosts).map(p => card(p, 'VBK Wholesale')).join('') || `<div class="col-span-full bg-white p-6 rounded-3xl text-center text-xs text-slate-400 border">No wholesale items match your filter.</div>`;
            document.getElementById('dealersWholesaleGrid').innerHTML = fn(b2bStore.dealerWholesalePosts).map(p => card(p, 'Dealers Wholesale')).join('') || `<div class="col-span-full bg-white p-6 rounded-3xl text-center text-xs text-slate-400 border">No dealer items available.</div>`;
        }

        function publishDealerWholesale() {
            const name = (document.getElementById('dlrProdName').value || '').trim(), category = document.getElementById('dlrProdCat').value, price = Number(document.getElementById('dlrProdPrice').value);
            const unit = (document.getElementById('dlrProdUnit').value || '').trim(), district = (document.getElementById('dlrProdDistrict').value || '').trim(), grade = document.getElementById('dlrProdGrade').value, offerEnds = document.getElementById('dlrProdOfferEnd').value, notes = (document.getElementById('dlrProdNotes').value || '').trim();
            const dealerPhone = (document.getElementById('dlrProdPhone')?.value || currentUser.phone || '').replace(/[^\d+]/g, '').trim();
            if (!name || !price) return alert('Enter Product Name and Price');
            if (!dealerPhone || dealerPhone.replace(/\D/g, '').length < 10) return alert('Enter your 10-digit Dealer Contact Phone (shared strictly with VBK Wholesale Admin only).');
            const newDealerPost = { id: 'DLR-' + Date.now(), sellerId: currentUser.uniqueId, dealerName: currentUser.shopName || currentUser.name, dealerPhone, name, category, price, unit, district, grade, offerEnds, notes, postedAt: new Date().toLocaleString() };
            b2bStore.dealerWholesalePosts.unshift(newDealerPost);
            ['dlrProdName', 'dlrProdPrice', 'dlrProdUnit', 'dlrProdDistrict', 'dlrProdOfferEnd', 'dlrProdNotes'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
            saveB2B();
            if (window.vbkSupabaseSync) window.vbkSupabaseSync.upsertB2BPost(newDealerPost, 'Dealers Wholesale');
            alert('✅ Deal Published! Buyers will order through VBK Wholesale Support — your contact remains private with VBK Admin.');
            setB2BCategory(category);
        }

        function fillTxCurrentLocation() {
            const locEl = document.getElementById('txDeliveryLocation');
            const shopLoc = [currentUser?.city, currentUser?.district, currentUser?.state].filter(Boolean).join(', ');
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    (pos) => {
                        const coords = `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
                        if (locEl) locEl.value = shopLoc ? `${shopLoc} (${coords})` : coords;
                    },
                    () => { if (locEl && shopLoc) locEl.value = shopLoc; },
                    { timeout: 5000 }
                );
            } else if (locEl && shopLoc) {
                locEl.value = shopLoc;
            }
        }
        window.fillTxCurrentLocation = fillTxCurrentLocation;

        function getRewardCoinsValueRs() {
            const coins = Math.max(0, Number(currentUser?.rewardPoints || 0));
            const wallet = Math.max(0, Number(currentUser?.walletBalance || 0));
            return { coins, coinsValueRs: Math.floor(coins / 10), wallet, totalAvailableRs: wallet + Math.floor(coins / 10) };
        }

        function openTransactionModal(postId, src) {
            const arr = src === 'VBK Wholesale' ? b2bStore.vbkWholesalePosts : b2bStore.dealerWholesalePosts;
            const p = arr.find(x => x.id === postId); if (!p) return;
            activeTxProduct = p; activeTxSource = src;
            activeTxQty = src === 'VBK Wholesale' ? Math.max(1, Number(p.moq || 1)) : 1;
            document.getElementById('txProdName').textContent = p.name;
            const sEl = document.getElementById('txSellerId');
            if (sEl) sEl.textContent = src === 'VBK Wholesale' ? 'VBK Wholesale Official' : 'VBK Official Support & Transport';
            document.getElementById('txBuyerId').textContent = currentUser.uniqueId;
            const nmEl = document.getElementById('txCustomerName');
            if (nmEl) nmEl.value = currentUser.name || currentUser.shopName || '';
            const phEl = document.getElementById('txCustomerPhone');
            if (phEl) phEl.value = currentUser.phone || '';
            const addrEl = document.getElementById('txDeliveryDetails');
            if (addrEl) addrEl.value = [currentUser.shopName, currentUser.place || currentUser.city].filter(Boolean).join(', ');
            const locEl = document.getElementById('txDeliveryLocation');
            if (locEl) locEl.value = [currentUser.city, currentUser.district, currentUser.state].filter(Boolean).join(', ');
            updateTxTotal();
            const rw = getRewardCoinsValueRs();
            const initTot = p.price * activeTxQty;
            selectPaymentMethod(rw.totalAvailableRs >= initTot ? 'VBK_WALLET' : (initTot > 1000 ? 'COD' : 'GPay'));
            document.getElementById('transactionModal').classList.remove('hidden');
        }

        function addRealMoneyToWallet() {
            alert('⚠️ Fake money self-add is disabled. Earn VBK Reward Coins via daily tasks, pay online (GPay/PhonePe/Paytm), or choose Cash on Delivery (> ₹1,000).');
            return false;
        }

        function closeTransactionModal() { document.getElementById('transactionModal').classList.add('hidden'); }
        function changeTxQty(d) {
            const minQ = activeTxSource === 'VBK Wholesale' ? Math.max(1, Number(activeTxProduct?.moq || 1)) : 1;
            activeTxQty = Math.max(minQ, activeTxQty + d);
            updateTxTotal();
        }

        function updateTxTotal() {
            document.getElementById('txQtyVal').textContent = activeTxQty;
            const total = activeTxProduct.price * activeTxQty;
            document.getElementById('txTotalAmount').textContent = `₹${total.toLocaleString('en-IN')}`;
            const rw = getRewardCoinsValueRs();
            const cEl = document.getElementById('txRewardCoinsCnt');
            if (cEl) cEl.textContent = rw.coins.toLocaleString('en-IN');
            document.getElementById('txWalletBal').textContent = rw.totalAvailableRs.toLocaleString('en-IN');
            const suff = rw.totalAvailableRs >= total;
            const chip = document.getElementById('txRewardStatusChip');
            if (chip) {
                chip.textContent = suff ? 'Sufficient ✓' : 'Low Balance';
                chip.className = suff ? 'text-[10px] px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 font-black' : 'text-[10px] px-2 py-0.5 rounded-full bg-rose-200 text-rose-900 font-black';
            }
            const insBanner = document.getElementById('txRewardInsufficientBanner');
            if (insBanner) insBanner.classList.toggle('hidden', selectedPayMethod !== 'VBK_WALLET' || suff);
            const codBtn = document.getElementById('payOpt_COD'), codHint = document.getElementById('codRuleHint'), codPill = document.getElementById('codStatusPill');
            if (total > 1000) { codBtn.classList.remove('opacity-50'); codHint.textContent = 'Available (Order > ₹1,000) — VBK Team fulfills delivery'; codHint.className = 'text-[10px] font-bold text-emerald-700'; codPill.textContent = 'Available'; codPill.className = 'text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold'; }
            else { codBtn.classList.add('opacity-50'); codHint.textContent = 'Only available on more than ₹1,000'; codHint.className = 'text-[10px] font-bold text-rose-600'; codPill.textContent = 'Locked'; codPill.className = 'text-[10px] px-2 py-0.5 rounded bg-slate-200 text-slate-600 font-bold'; if (selectedPayMethod === 'COD') selectPaymentMethod(suff ? 'VBK_WALLET' : 'GPay'); }
        }

        function toggleCardSubOptions() { document.getElementById('cardSubOptionsBox').classList.toggle('hidden'); selectPaymentMethod('Credit Card'); }
        function selectPaymentMethod(m) {
            const total = activeTxProduct ? activeTxProduct.price * activeTxQty : 0;
            if (m === 'COD' && total <= 1000) return alert('COD is only available above ₹1,000.');
            selectedPayMethod = m;
            const rw = getRewardCoinsValueRs();
            const insBanner = document.getElementById('txRewardInsufficientBanner');
            if (insBanner) insBanner.classList.toggle('hidden', m !== 'VBK_WALLET' || rw.totalAvailableRs >= total);
            ['VBK_WALLET', 'GPay', 'PhonePe', 'Navi', 'Paytm', 'NetBanking', 'COD'].forEach(k => { const el = document.getElementById('payOpt_' + k); if (el) { el.classList.toggle('ring-2', k === m); el.classList.toggle('ring-emerald-600', k === m); } });
        }

        function confirmB2BPayment() {
            const total = activeTxProduct.price * activeTxQty;
            const buyerName = (document.getElementById('txCustomerName')?.value || currentUser.name || currentUser.shopName || '').trim();
            const buyerPhone = (document.getElementById('txCustomerPhone')?.value || currentUser.phone || '').replace(/[^\d+]/g, '').trim();
            const deliveryAddress = (document.getElementById('txDeliveryDetails')?.value || '').trim();
            const deliveryLocation = (document.getElementById('txDeliveryLocation')?.value || '').trim();
            if (!buyerName) return alert('Please enter your Name.');
            if (!buyerPhone || buyerPhone.replace(/\D/g, '').length < 10) {
                return alert('Please enter a valid 10-digit Phone Number so the VBK team can coordinate delivery.');
            }
            if (!deliveryAddress) {
                return alert('Please enter your Delivery Address.');
            }
            if (selectedPayMethod === 'COD' && total <= 1000) {
                return alert('Cash on Delivery (COD) is only allowed on orders above ₹1,000.');
            }
            if (selectedPayMethod === 'VBK_WALLET') {
                const rw = getRewardCoinsValueRs();
                if (rw.totalAvailableRs < total) {
                    const insBanner = document.getElementById('txRewardInsufficientBanner');
                    if (insBanner) insBanner.classList.remove('hidden');
                    return alert('⚠️ Not sufficient VBK Reward Coins to buy this order! Please choose Online Payment or Cash on Delivery (> ₹1,000).');
                }
                const useWallet = Math.min(rw.wallet, total);
                const remRs = total - useWallet;
                currentUser.walletBalance = Math.max(0, rw.wallet - useWallet);
                if (remRs > 0) currentUser.rewardPoints = Math.max(0, rw.coins - (remRs * 10));
                saveUser();
            }
            const ticketId = 'TKT-' + Math.floor(10000 + Math.random() * 90000), timeStr = new Date().toLocaleString();
            const modeLabel = selectedPayMethod === 'VBK_WALLET' ? 'VBK REWARD COIN' : selectedPayMethod;
            const offId = getOfficialSellerId();
            const dlrUser = (typeof usersDb !== 'undefined' && usersDb[activeTxProduct.sellerId]) ? usersDb[activeTxProduct.sellerId] : null;
            const dealerPhone = activeTxProduct.dealerPhone || activeTxProduct._dealerPhone || (dlrUser && dlrUser.phone) || '';
            const dealerName = activeTxProduct.dealerName || (dlrUser && (dlrUser.shopName || dlrUser.name)) || activeTxProduct.sellerId || offId;
            const deliveryDetails = [deliveryAddress, deliveryLocation].filter(Boolean).join(' • ');
            const newOrder = {
                ticketId,
                source: activeTxSource,
                sellerId: activeTxProduct.sellerId,
                dealerName,
                dealerPhone,
                buyerId: currentUser.uniqueId,
                buyerName,
                buyerPhone,
                deliveryAddress,
                deliveryLocation,
                deliveryDetails,
                intermediary: 'VBK_OFFICIAL',
                productName: activeTxProduct.name,
                qty: activeTxQty,
                total,
                paymentMethod: modeLabel,
                status: 'Order Requested',
                time: timeStr
            };
            b2bStore.b2bOrders.unshift(newOrder);
            saveB2B();
            if (window.vbkSupabaseSync) {
                window.vbkSupabaseSync.upsertB2BOrder(newOrder);
                // Strictly notify VBK Wholesale Official / Admin ONLY — zero direct buyer<->dealer contact
                window.vbkSupabaseSync.sendNotification({
                    targetUniqueId: offId,
                    type: 'order_requested',
                    title: `${activeTxSource === 'VBK Wholesale' ? '🏢 VBK Wholesale' : '🤝 Dealer Sale'} Order • ${ticketId}`,
                    body: `${activeTxProduct.name} (×${activeTxQty}) ₹${total.toLocaleString('en-IN')} | Buyer: ${buyerName} (${buyerPhone}) | Addr: ${deliveryDetails} | Dealer: ${dealerName} (${activeTxProduct.sellerId})`,
                    refId: ticketId
                });
            }
            closeTransactionModal();
            const maskedParty = 'VBK Official Support (Intermediary)';
            document.getElementById('tktId').textContent = ticketId; document.getElementById('tktTime').textContent = timeStr; document.getElementById('tktProd').textContent = `${activeTxProduct.name} (×${activeTxQty})`; document.getElementById('tktSeller').textContent = maskedParty; document.getElementById('tktBuyer').textContent = `${buyerName} (${buyerPhone})`; document.getElementById('tktMode').textContent = modeLabel; document.getElementById('tktAmt').textContent = `₹${total.toLocaleString('en-IN')}`; document.getElementById('tktNotifBanner').textContent = `Order placed via VBK Wholesale Platform (${offId}) — VBK team handles pickup & transport delivery.`;
            document.getElementById('ticketModal').classList.remove('hidden');
        }

        function closeTicketModal() { document.getElementById('ticketModal').classList.add('hidden'); }

        // CHAT & NETWORK
        function updateNetworkIndicator() {
            const online = navigator.onLine;
            const dot = document.getElementById('netStatusDot'), lbl = document.getElementById('netStatusLabel'), banner = document.getElementById('offlineNetBanner');
            if (!dot || !lbl || !banner) return;
            if (online) { dot.className = 'w-2 h-2 rounded-full bg-emerald-500'; lbl.textContent = 'Net On'; lbl.className = 'text-[11px] font-bold text-emerald-700'; banner.classList.add('hidden'); }
            else { dot.className = 'w-2 h-2 rounded-full bg-rose-600'; lbl.textContent = 'Net Off'; lbl.className = 'text-[11px] font-bold text-rose-700'; banner.classList.remove('hidden'); }
        }
        let activeChatChannel = 'Chat';
        function setChatChannel(ch) {
            activeChatChannel = ch;
            const sel = document.getElementById('chatTradeType');
            if (sel) sel.value = ch;
            ['Chat', 'Buy Stock', 'Sell Stock', 'Whole Chat'].forEach(k => {
                const btn = document.getElementById('chatCh_' + k);
                if (btn) btn.className = k === ch
                    ? 'py-2 px-1 rounded-xl bg-slate-900 text-white shadow text-center transition'
                    : 'py-2 px-1 rounded-xl text-slate-600 hover:bg-slate-200 text-center transition';
            });
            renderChatMessages();
        }
        function openChatDrawer() { updateNetworkIndicator(); populateChatUserSelect(); currentUser.lastSeenChatCount = (b2bStore.chats || []).length; saveUser(); updateChatUnreadDot(); setChatChannel(activeChatChannel); document.getElementById('chatDrawer').classList.remove('hidden'); }
        function closeChatDrawer() { document.getElementById('chatDrawer').classList.add('hidden'); }
        let pendingChatVideoUrl = '';
        let pendingChatVideoName = '';
        function attachChatVideoFile(e) {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            if (f.size > 15 * 1024 * 1024) return alert('Please pick a video under 15 MB for smooth playback.');
            pendingChatVideoUrl = URL.createObjectURL(f);
            pendingChatVideoName = f.name;
            const bar = document.getElementById('chatVideoPreviewBar');
            const lbl = document.getElementById('chatVideoFileName');
            if (lbl) lbl.textContent = '🎥 ' + f.name;
            if (bar) bar.classList.remove('hidden');
        }
        function clearPendingChatVideo() {
            pendingChatVideoUrl = '';
            pendingChatVideoName = '';
            const bar = document.getElementById('chatVideoPreviewBar');
            if (bar) bar.classList.add('hidden');
        }
        function populateChatUserSelect() { /* Public channels only — C2C private DM disabled */ }
        function pickChatUserFromSelect() { }
        function sendDirectChatMessage() {
            if (!navigator.onLine) return alert('Net is off. Turn on internet to chat.');
            const tradeType = activeChatChannel;
            const text = (document.getElementById('chatMsgInput').value || '').trim();
            if (!text && !pendingChatVideoUrl) return;
            const chatMsg = {
                id: Date.now(),
                fromId: currentUser.uniqueId,
                fromName: currentUser.shopName,
                toId: 'PUBLIC',
                tradeType,
                text: text || ('Shared video: ' + pendingChatVideoName),
                videoUrl: pendingChatVideoUrl || '',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            };
            b2bStore.chats.push(chatMsg);
            currentUser.lastSeenChatCount = b2bStore.chats.length;
            document.getElementById('chatMsgInput').value = '';
            clearPendingChatVideo();
            saveUser(); saveB2B();
            if (window.vbkSupabaseSync) window.vbkSupabaseSync.sendChatMessage(chatMsg);
            renderChatMessages();
        }
        function renderChatMessages() {
            const box = document.getElementById('chatMessagesBox');
            const allMsgs = b2bStore.chats || [];
            ['Chat', 'Buy Stock', 'Sell Stock', 'Whole Chat'].forEach(k => {
                const cntEl = document.getElementById('chatCnt_' + k);
                if (cntEl) cntEl.textContent = allMsgs.filter(m => (m.tradeType || 'Chat') === k).length;
            });
            const msgs = allMsgs.filter(m => (m.tradeType || 'Chat') === activeChatChannel);
            const labels = {
                'Chat': 'Normal Chat — General Community',
                'Buy Stock': 'Buy Stock — Items Needed',
                'Sell Stock': 'Sell Stock — Wholesale Offers',
                'Whole Chat': 'Whole Chat — All Shopkeepers'
            };
            const chDesc = `<div class="text-[10px] text-center font-bold text-amber-200/90 bg-white/[0.04] border border-amber-200/15 py-1.5 px-2.5 rounded-xl mb-2">${admEscHtml(labels[activeChatChannel] || activeChatChannel)}</div>`;
            box.innerHTML = chDesc + (msgs.length ? msgs.map(m => {
                const mine = m.fromId === currentUser.uniqueId;
                const vidHtml = m.videoUrl ? `<video src="${vbkSafeUrl(m.videoUrl)}" controls playsinline class="w-full max-h-44 rounded-xl mt-2 border border-white/15 bg-black"></video>` : '';
                return `<div class="${mine ? 'ml-auto bg-gradient-to-br from-[#232b42] to-[#141a2b] text-white border border-amber-300/35' : 'mr-auto bg-[#0f2226] text-emerald-50 border border-emerald-400/30'} max-w-[88%] p-3 rounded-2xl shadow-sm space-y-1">
          <div class="flex items-center justify-between gap-2 text-[10px]">
            <span class="font-extrabold ${mine ? 'text-amber-300' : 'text-emerald-300'}">${admEscHtml(mine ? 'You (' + (m.fromName || m.fromId) + ')' : (m.fromName || m.fromId))}</span>
            <span class="opacity-60 font-mono">${admEscHtml(m.time)}</span>
          </div>
          <div class="text-xs leading-relaxed">${admEscHtml(m.text)}</div>
          ${vidHtml}
        </div>`;
            }).join('') : `<div class="py-8 text-center text-slate-400 text-xs">No messages in this channel yet. Type a message or tap 🎥 to share a video!</div>`);
            box.scrollTop = box.scrollHeight;
        }

        // STOCK PURCHASE HISTORY & BILL HISTORY & OCR
        function setAppMode(m) {
            appMode = m;
            const track = document.getElementById('modeToggleTrack');
            const sBtn = document.getElementById('btnSimpleMode');
            const aBtn = document.getElementById('btnAdvanceMode');
            const sView = document.getElementById('simpleView');
            const aView = document.getElementById('advanceView');
            const sub = document.getElementById('hdrSubInfo');

            if (m === 'simple') {
                if (track) track.classList.remove('is-advance');
                sBtn.className = 'relative z-10 px-3 py-1.5 rounded-full text-[11px] font-black text-slate-950 transition-colors duration-300 text-center';
                aBtn.className = 'relative z-10 px-3 py-1.5 rounded-full text-[11px] font-extrabold text-slate-300 hover:text-white transition-colors duration-300 text-center';
                sView.classList.remove('hidden', 'mode-anim-left', 'mode-anim-right');
                aView.classList.add('hidden');
                void sView.offsetWidth;
                sView.classList.add('mode-anim-left');
                if (typeof window.vbkSyncHeaderStoreName === 'function') window.vbkSyncHeaderStoreName();
                else if (sub && currentUser) sub.textContent = (currentUser.storeCategory || 'Retail Shop').toUpperCase();
            } else {
                if (track) track.classList.add('is-advance');
                aBtn.className = 'relative z-10 px-3 py-1.5 rounded-full text-[11px] font-black text-slate-950 transition-colors duration-300 text-center';
                sBtn.className = 'relative z-10 px-3 py-1.5 rounded-full text-[11px] font-extrabold text-slate-300 hover:text-white transition-colors duration-300 text-center';
                aView.classList.remove('hidden', 'mode-anim-left', 'mode-anim-right');
                sView.classList.add('hidden');
                void aView.offsetWidth;
                aView.classList.add('mode-anim-right');
                if (typeof window.vbkSyncHeaderStoreName === 'function') window.vbkSyncHeaderStoreName();
                else if (sub && currentUser) sub.textContent = (currentUser.storeCategory || 'Retail Shop').toUpperCase();
            }
            window.__v142ScheduleRenderAll && window.__v142ScheduleRenderAll();
        }
        function setAdvanceTab(t) {
            advanceTab = t;
            ['analysis', 'scan', 'stocks', 'history', 'b2b'].forEach(k => {
                const btn = document.getElementById('advModeTab_' + k);
                const sec = document.getElementById('advSec_' + k);
                const active = k === t;
                btn.className = active
                    ? 'tab-pill-btn bg-gradient-to-r from-indigo-600 to-slate-900 text-white shadow-md'
                    : 'tab-pill-btn text-slate-600 hover:bg-slate-100';
                sec.classList.toggle('hidden', !active);
                if (active) {
                    sec.classList.remove('tab-slide-in');
                    void sec.offsetWidth;
                    sec.classList.add('tab-slide-in');
                    btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
                }
            });
            window.__v142ScheduleRenderAll && window.__v142ScheduleRenderAll();
        }
        async function attachStockHistoryBill(e) {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                pendingStockHistoryImg = reader.result;
                document.getElementById('shAttachedBillPreview').classList.remove('hidden');
            };
            reader.readAsDataURL(file);
            if (window.vbkSupabaseSync) {
                const up = await window.vbkSupabaseSync.uploadFileToStorage(file, 'stock_bills');
                if (up && up.publicUrl) {
                    pendingStockHistoryImg = up.publicUrl;
                    pendingStockHistoryPath = up.storagePath || '';
                    document.getElementById('shAttachedBillPreview')?.classList.remove('hidden');
                } else if (up && up.error) {
                    // Private upload failed: keep only the local preview, warn clearly.
                    pendingStockHistoryPath = '';
                    alert(up.error.message || 'Stock bill photo could not be saved to the private vault.');
                }
            }
        }
        function saveStockHistoryEntry() {
            const supplier = (document.getElementById('shSupplier').value || '').trim(), date = document.getElementById('shDate').value || new Date().toISOString().slice(0, 10), itemsSummary = (document.getElementById('shItemsSummary').value || '').trim(), totalCost = Number(document.getElementById('shTotalCost').value) || 0;
            if (!supplier || !itemsSummary) return alert('Enter Name/Dealer details and items bought');
            currentUser.stockHistory = currentUser.stockHistory || [];
            currentUser.stockHistory.unshift({ id: Date.now(), supplier, date, itemsSummary, totalCost, billImage: pendingStockHistoryImg, billStoragePath: pendingStockHistoryPath || '' });
            pendingStockHistoryImg = ''; pendingStockHistoryPath = ''; document.getElementById('shSupplier').value = ''; document.getElementById('shItemsSummary').value = ''; document.getElementById('shTotalCost').value = ''; document.getElementById('shAttachedBillPreview').classList.add('hidden');
            saveUser(); renderStockHistory();
        }
        function editStockHistoryEntry(id) {
            const rec = (currentUser.stockHistory || []).find(x => x.id === id); if (!rec) return;
            const nSup = prompt('Edit Name / Dealer Details:', rec.supplier); if (nSup !== null && nSup.trim()) rec.supplier = nSup.trim();
            const nItems = prompt('Edit Items Bought:', rec.itemsSummary); if (nItems !== null && nItems.trim()) rec.itemsSummary = nItems.trim();
            const nCost = prompt('Edit Amount Spent ₹:', rec.totalCost); if (nCost !== null) rec.totalCost = Number(nCost) || 0;
            const nDate = prompt('Edit Date (YYYY-MM-DD):', rec.date); if (nDate !== null && nDate.trim()) rec.date = nDate.trim();
            saveUser(); renderStockHistory();
        }
        function renderStockHistory() {
            // Refresh expired/near-expiry private bill-photo links on view.
            setTimeout(() => {
                document.querySelectorAll('#stockHistoryList img[data-vbk-storage-path]').forEach(async (img) => {
                    const path = img.getAttribute('data-vbk-storage-path');
                    if (!path || !window.vbkSupabaseSync || !window.vbkSupabaseSync.refreshSignedUrl) return;
                    const fresh = await window.vbkSupabaseSync.refreshSignedUrl(path, img.getAttribute('src') || '');
                    if (fresh && fresh !== img.getAttribute('src')) img.src = fresh;
                });
            }, 0);
            const list = currentUser.stockHistory || [], totalSpent = list.reduce((s, x) => s + (x.totalCost || 0), 0);
            document.getElementById('totalStockPurchaseSpend').textContent = `Total: ₹${totalSpent.toLocaleString('en-IN')}`;
            document.getElementById('stockHistoryList').innerHTML = list.length ? list.map(rec => `<div class="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs"><div class="flex items-center justify-between"><span class="font-extrabold text-slate-900">${admEscHtml(rec.supplier)} • <span class="text-indigo-700">${admEscHtml(rec.date)}</span></span><div class="flex items-center gap-1.5"><span class="font-black text-emerald-700">₹${(rec.totalCost || 0).toLocaleString('en-IN')}</span><button type="button" onclick="editStockHistoryEntry(${vbkIdArg(rec.id)})" class="px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-bold text-[10px]">Edit</button></div></div><div class="text-slate-700">${admEscHtml(rec.itemsSummary)}</div>${rec.billImage ? `<img src="${admEscHtml(rec.billImage)}" data-vbk-storage-path="${admEscHtml(rec.billStoragePath || '')}" alt="Bill" class="max-h-28 rounded-lg border mt-1" />` : ''}</div>`).join('') : `<div class="py-5 text-center text-xs text-slate-400">No stock purchase history yet.</div>`;
        }

        async function handleSmartBillRecognition(e) {
            const file = e.target.files[0]; if (!file) return;
            const box = document.getElementById('ocrLoadingBox'), rejectAlert = document.getElementById('billRejectAlert'), reviewArea = document.getElementById('scanReviewArea');
            rejectAlert.classList.add('hidden'); reviewArea.classList.add('hidden'); box.classList.remove('hidden');
            if (e && e.target) { try { e.target.value = ''; } catch (_) { } }
            try {
                const bmp = await createImageBitmap(file);
                // 1) Try AI structured bill / supplier invoice extraction first when online + key configured
                try {
                    const aiKey = (typeof getConfiguredGeminiKeyV61 === 'function' ? getConfiguredGeminiKeyV61() : (localStorage.getItem('vbk_gemini_api_key') || '')).trim();
                    if (navigator.onLine && aiKey) {
                        const cAi = document.createElement('canvas'), scAi = Math.min(1, 1400 / Math.max(bmp.width, bmp.height, 1));
                        cAi.width = Math.max(1, Math.round(bmp.width * scAi));
                        cAi.height = Math.max(1, Math.round(bmp.height * scAi));
                        cAi.getContext('2d').drawImage(bmp, 0, 0, cAi.width, cAi.height);
                        const b64 = cAi.toDataURL('image/jpeg', 0.85).split(',')[1] || '';
                        if (b64) {
                            const ctrl = new AbortController();
                            const tOut = setTimeout(() => ctrl.abort(), 14000);
                            const resp = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', {
                                method: 'POST',
                                signal: ctrl.signal,
                                headers: { 'Content-Type': 'application/json', 'x-goog-api-key': aiKey },
                                body: JSON.stringify({
                                    contents: [{
                                        parts: [
                                            { text: 'Read this wholesale/supplier purchase bill or receipt photo. Extract every purchased stock line item accurately as JSON ONLY: {"is_bill":true,"raw_text":"short summary","items":[{"name":"Product Name","qty":1,"unit":"pcs","buy":0,"sell":0}]}. Allowed unit values: "kg","g","l","ml","pcs". Set sell = Math.round(buy * 1.15) if MRP/selling price is not shown. Return is_bill:false if it is clearly not a bill or invoice.' },
                                            { inline_data: { mime_type: 'image/jpeg', data: b64 } }
                                        ]
                                    }],
                                    generationConfig: { temperature: 0.1, responseMimeType: 'application/json' }
                                })
                            });
                            clearTimeout(tOut);
                            if (resp.ok) {
                                const j = await resp.json();
                                const txt = j?.candidates?.[0]?.content?.parts?.[0]?.text || '';
                                const clean = txt.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
                                const parsedAi = JSON.parse(clean);
                                if (parsedAi && parsedAi.is_bill !== false && Array.isArray(parsedAi.items) && parsedAi.items.length) {
                                    box.classList.add('hidden');
                                    document.getElementById('rawOcrPreview').value = parsedAi.raw_text || parsedAi.items.map(x => `${x.name} x${x.qty} ${x.unit || 'pcs'} @ ₹${x.buy}`).join('\n');
                                    const normalized = parsedAi.items
                                        .filter(it => (it.name || '').trim())
                                        .map(it => {
                                            const buy = Math.max(0, Number(it.buy) || 0);
                                            const sell = Math.max(0, Number(it.sell) || (buy ? Math.round(buy * 1.15) : 0));
                                            return { name: String(it.name).trim(), qty: Math.max(0.01, Number(it.qty) || 1), unit: it.unit || undefined, buy, sell };
                                        });
                                    if (normalized.length) {
                                        renderScannedConfirmList(normalized);
                                        return;
                                    }
                                }
                            }
                        }
                    }
                } catch (_) { /* seamless fallback to Tesseract OCR below */ }

                // 2) Upgraded High-Accuracy Multi-Column Indian Distributor / GST Bill OCR Parser (10+ items, zero garbage!)
                const cvs = document.createElement('canvas'), sc = Math.min(2.2, 2000 / Math.max(bmp.width, 1));
                cvs.width = Math.round(bmp.width * sc); cvs.height = Math.round(bmp.height * sc);
                const ctx = cvs.getContext('2d'); ctx.filter = 'grayscale(100%) contrast(185%) brightness(106%)'; ctx.drawImage(bmp, 0, 0, cvs.width, cvs.height);
                const res = await Tesseract.recognize(cvs, 'eng'), raw = (res.data.text || '').trim(), lower = raw.toLowerCase();
                const billWords = ['receipt', 'invoice', 'total', 'qty', 'price', 'amount', 'tax', 'gst', 'shop', 'cash', 'bill', 'item', 'description', 'rate', 'mrp', 'subtotal', 'order', 'nos', 'pcs', 'kg', 'net', 'hsn', 'particular', 'product', 'sl', 's.no'];
                const hits = billWords.filter(k => lower.includes(k)).length, nums = raw.match(/\d+[.,]\d{2}|\b\d{1,5}\b/g) || [];
                box.classList.add('hidden');
                if (hits < 1 && nums.length < 2) { rejectAlert.textContent = 'Not a valid bill/receipt image. Please upload a clear bill photo.'; rejectAlert.classList.remove('hidden'); return; }
                document.getElementById('rawOcrPreview').value = raw;
                const parsed = window.vbkParseBillLinesAccurate(raw);
                if (!parsed.length) {
                    rejectAlert.textContent = 'Could not detect product rows clearly — please upload a brighter straight photo or edit rows manually.';
                    rejectAlert.classList.remove('hidden');
                    return;
                }
                renderScannedConfirmList(parsed);
            } catch (err) { box.classList.add('hidden'); rejectAlert.textContent = 'Could not read bill image.'; rejectAlert.classList.remove('hidden'); }
        }

        // Rock-solid multi-column Indian distributor / supermarket / GST bill parser
        window.vbkParseBillLinesAccurate = function (rawText) {
            const skipRe = /^(sub\s*total|grand\s*total|net\s*(?:total|amt|amount)|total\b|tax\b|gst\b|gstin|fssai|cgst|sgst|igst|vat\b|cess\b|round\s*off|discount|balance|paid|change|cash\b|upi\b|visa|card|bank|ifsc|a\/c|account|branch|thank|visit\s*again|date\b|time\b|receipt|invoice|inv\s*no|bill\s*no|order\s*no|shop\b|store\b|mobile|mob\b|phone|ph\b|tel\b|email|address|addr|gst\s*summary|hsn|sac|s\.?\s*no|sl\.?\s*no|sr\.?\s*no|description|particular|item\s*name|product\s*name|qty\s*rate|prepared|authorized|signature|terms|subject\s*to)/i;
            const out = [];
            const seen = new Set();
            const lines = String(rawText || '').replace(/\r/g, '').split('\n');
            for (let rawLine of lines) {
                let line = rawLine.replace(/[|¦│]/g, '  ').replace(/[•·]/g, ' ').replace(/\s+/g, ' ').trim();
                if (line.length < 4 || skipRe.test(line)) continue;
                // Strip leading serial number ("1.", "01)", "1 ") only when followed by a lettered product name!
                line = line.replace(/^\d{1,3}[.)\-\s]+(?=[A-Za-z])/, '').trim();
                if (skipRe.test(line)) continue;
                // Ignore pure phone numbers / GSTIN / dates / barcodes
                if (/\b\d{10,}\b/.test(line) && (line.match(/[A-Za-z]/g) || []).length < 4) continue;
                if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/.test(line)) continue;
                if ((line.match(/[A-Za-z]/g) || []).length < 2) continue;

                // Extract numeric tail columns (handles Qty, Rate, Amount, MRP, HSN, Unit)
                const numClean = line.replace(/[₹$£]|rs\.?/gi, ' ').replace(/\s+/g, ' ').trim();
                let name = '', qty = 1, unit = '', buy = 0;

                // Pattern A: "5 x Milk Packet @ 28" or "2 kg Sugar 45"
                const mLead = numClean.match(/^(\d+(?:\.\d+)?)\s*(x|×|pcs?|pc|nos?|kg|kilo|gm?s?|gram|l|ltr|ml|pkt|pack|box|bag|bottle)?\s+([A-Za-z][A-Za-z0-9\s\-\/\.\(\)&]{1,42}?)\s+(?:@\s*)?(\d+(?:[.,]\d{1,2})?)(?:\s+(\d+(?:[.,]\d{1,2})?))?$/i);
                if (mLead && mLead[3]) {
                    qty = parseFloat(mLead[1]) || 1;
                    unit = (mLead[2] || '').toLowerCase();
                    name = mLead[3].replace(/\s+/g, ' ').trim();
                    const n1 = parseFloat(String(mLead[4]).replace(',', '.')) || 0;
                    const n2 = mLead[5] ? parseFloat(String(mLead[5]).replace(',', '.')) || 0 : 0;
                    buy = (n2 > 0 && Math.abs(qty * n1 - n2) <= Math.max(2, n2 * 0.08)) ? n1 : n1;
                } else {
                    // Pattern B: General table row: "<Product Name ...> [Unit] <Num1> [<Num2>] [<Num3>]"
                    const mRow = numClean.match(/^([A-Za-z][A-Za-z0-9\s\-\/\.\(\)&]{1,48}?)\s+((?:\d+(?:[.,]\d{1,3})?\s*(?:pcs?|pc|nos?|kg|kilo|gm?s?|g|l|ltr|ml|pkt|pack|box|bag|btl)?\s*){1,5})$/i);
                    if (!mRow) continue;
                    name = mRow[1].replace(/\b(?:hsn|gst|tax|mrp)\s*\d*\b/gi, '').replace(/[\-\.\s]+$/, '').replace(/\s+/g, ' ').trim();
                    const tail = mRow[2];
                    const uHit = tail.match(/\b(kg|kilo|gm?s?|g|l|ltr|ml|pcs?|pc|nos?|pkt|pack|box|bag|btl)\b/i);
                    if (uHit) unit = uHit[1].toLowerCase();
                    const vals = (tail.match(/\d+(?:[.,]\d{1,3})?/g) || []).map(v => parseFloat(v.replace(',', '.'))).filter(v => Number.isFinite(v) && v >= 0);
                    if (!vals.length) continue;
                    // Drop likely 4-8 digit HSN code sitting right before qty/rate
                    if (vals.length >= 3 && vals[0] >= 1000 && Number.isInteger(vals[0]) && vals[1] <= 500) vals.shift();
                    if (vals.length >= 3) {
                        // Typical: [Qty, Rate, Amount] -> verify Qty * Rate ~= Amount
                        const [qCand, rCand, aCand] = [vals[vals.length - 3], vals[vals.length - 2], vals[vals.length - 1]];
                        if (qCand > 0 && rCand > 0 && Math.abs(qCand * rCand - aCand) <= Math.max(3, aCand * 0.12)) {
                            qty = qCand; buy = rCand;
                        } else if (vals[0] > 0 && vals[0] <= 1000) {
                            qty = vals[0]; buy = rCand > 0 ? rCand : (aCand / qty);
                        } else {
                            qty = 1; buy = aCand || rCand;
                        }
                    } else if (vals.length === 2) {
                        const [a, b] = vals;
                        if (a > 0 && a <= 500 && b > 0) {
                            qty = a;
                            buy = b;
                            // If b looks like total (e.g. "Sugar 10 450" where unit price would be 45 vs 450)
                            if (qty >= 5 && b >= qty * 10 && Number.isInteger(b / qty)) buy = b / qty;
                        } else {
                            qty = 1; buy = b || a;
                        }
                    } else {
                        qty = 1; buy = vals[0];
                    }
                }

                // Final sanity checks to reject header/footer/OCR garbage
                if (!name || name.length < 2 || skipRe.test(name)) continue;
                if (/^(of|the|and|for|to|in|no|rs|mrp|amt|qty|rate|total)$/i.test(name)) continue;
                if (!Number.isFinite(qty) || qty <= 0 || qty > 5000) qty = 1;
                if (!Number.isFinite(buy) || buy <= 0 || buy > 100000) continue;
                const normUnit = /^(gm|gms|gram|g)$/.test(unit) ? 'g' : (/^(kg|kilo)$/.test(unit) ? 'kg' : (/^(ml)$/.test(unit) ? 'ml' : (/^(l|ltr)$/.test(unit) ? 'l' : (unit ? 'pcs' : undefined))));
                const buyRounded = Number(buy.toFixed(2));
                const dedupKey = name.toLowerCase() + '|' + qty + '|' + buyRounded;
                if (seen.has(dedupKey)) continue;
                seen.add(dedupKey);
                out.push({ name, qty: Number(qty.toFixed(3)), unit: normUnit, buy: buyRounded, sell: Math.round(buyRounded * 1.15) });
            }
            return out;
        };

        function renderScannedConfirmList(items) {
            pendingScanItems = items.map(it => {
                const detected = detectProductUnitFromSheet(it.name || '');
                return { ...it, unit: it.unit || detected.unit, category: String(it.category || '').trim(), serialNo: it.serialNo || '', barcode: it.barcode || '', ratePerKg: it.ratePerKg || '' };
            });
            document.getElementById('scanReviewArea').classList.remove('hidden');
            document.getElementById('scannedItemsList').innerHTML = pendingScanItems.map((it, i) => `
        <div class="bg-slate-50 p-2.5 rounded-xl border space-y-1.5 text-xs">
          <div class="grid grid-cols-12 gap-1.5">
            <input value="${admEscHtml(it.name)}" onchange="pendingScanItems[${i}].name=this.value;pendingScanItems[${i}].unit=detectProductUnitFromSheet(this.value).unit;renderScannedConfirmList(pendingScanItems)" class="col-span-6 px-2 py-1 rounded bg-white border font-bold" />
            <select onchange="pendingScanItems[${i}].unit=this.value" class="col-span-4 px-1.5 py-1 rounded bg-emerald-50 border border-emerald-200 font-extrabold text-emerald-900 text-[11px]">
              <option value="kg" ${it.unit === 'kg' ? 'selected' : ''}>⚖️ Kg</option>
              <option value="g" ${it.unit === 'g' ? 'selected' : ''}>⚖️ Gram (g)</option>
              <option value="pcs" ${it.unit === 'pcs' ? 'selected' : ''}>🔢 Qty (pcs)</option>
              <option value="l" ${it.unit === 'l' ? 'selected' : ''}>💧 Litre (L)</option>
              <option value="ml" ${it.unit === 'ml' ? 'selected' : ''}>💧 ml</option>
            </select>
            <button type="button" onclick="pendingScanItems.splice(${i},1);renderScannedConfirmList(pendingScanItems)" title="Remove row" class="col-span-2 rounded bg-rose-100 hover:bg-rose-200 text-rose-700 font-black text-[11px]">✕</button>
          </div>
          <div class="grid grid-cols-3 gap-1.5">
            <input type="number" step="any" value="${it.qty}" onchange="pendingScanItems[${i}].qty=Number(this.value)" placeholder="Qty" class="px-2 py-1 rounded bg-white border text-center" />
            <input type="number" step="any" value="${it.buy}" onchange="pendingScanItems[${i}].buy=Number(this.value)" placeholder="Buy ₹" class="px-2 py-1 rounded bg-white border text-center" />
            <input type="number" step="any" value="${it.sell}" onchange="pendingScanItems[${i}].sell=Number(this.value)" placeholder="Sell ₹" class="px-2 py-1 rounded bg-white border text-center font-bold text-emerald-700" />
          </div>
          <div class="grid grid-cols-3 gap-1.5">
            <input type="text" value="${admEscHtml(it.serialNo || '')}" onchange="pendingScanItems[${i}].serialNo=this.value" placeholder="Serial No" class="px-2 py-1 rounded bg-white border font-mono text-[11px]" />
            <input type="text" value="${admEscHtml(it.barcode || '')}" onchange="pendingScanItems[${i}].barcode=this.value" placeholder="Barcode" class="px-2 py-1 rounded bg-white border font-mono text-[11px]" />
            <input type="text" value="${admEscHtml(it.category || '')}" onchange="pendingScanItems[${i}].category=this.value" placeholder="Category" class="px-2 py-1 rounded bg-white border text-[11px]" />
          </div>
        </div>`).join('');
        }

        function commitScannedStock() {
            const valid = pendingScanItems.filter(it => (it.name || '').trim() && Number(it.qty) > 0);
            if (!valid.length) return alert('Enter valid item name and quantity');
            let batchTotal = 0;
            const _touchedScan181 = [];
            valid.forEach(it => {
                const clean = it.name.trim();
                let rawUnit = it.unit || detectProductUnitFromSheet(clean).unit;
                let qty = Number(it.qty);
                let storedUnit = rawUnit;
                if (rawUnit === 'g') { qty = Number((qty / 1000).toFixed(3)); storedUnit = 'kg'; }
                else if (rawUnit === 'ml') { qty = Number((qty / 1000).toFixed(3)); storedUnit = 'l'; }
                const buy = Number(it.buy) || 0, sell = Number(it.sell) || buy;
                const sn = String(it.serialNo || '').trim();
                const bc = String(it.barcode || '').trim();
                const cat = String(it.category || '').trim();
                const rateKg = Number(it.ratePerKg || 0) > 0 ? Number(it.ratePerKg) : (storedUnit === 'kg' ? sell : 0);
                batchTotal += qty * buy;
                const ex = currentUser.products.find(p => p.name.toLowerCase() === clean.toLowerCase());
                if (ex) {
                    ex.stock = Number((Number(ex.stock || 0) + qty).toFixed(3));
                    ex.unit = storedUnit;
                    if (buy) ex.buy = buy;
                    if (sell) ex.sell = sell;
                    if (rateKg > 0) ex.ratePerKg = rateKg;
                    if (sn) ex.serialNo = sn;
                    if (bc) ex.barcode = bc;
                    if (cat) ex.category = cat;
                    ex.updatedAt = window.__v179FreshStamp ? window.__v179FreshStamp() : new Date().toISOString();
                    if (!ex.image) ex.image = generateProductAutoImage(clean);
                    if (window.vbkClearTombstoneForProduct) window.vbkClearTombstoneForProduct(ex);
                    _touchedScan181.push(ex);
                } else {
                    const npScan = { id: Date.now() + Math.random(), name: clean, buy, sell, ratePerKg: rateKg, stock: qty, unit: storedUnit, serialNo: sn, barcode: bc, category: cat, image: it.image || generateProductAutoImage(clean), expiry: '', updatedAt: window.__v179FreshStamp ? window.__v179FreshStamp() : new Date().toISOString() };
                    if (window.vbkClearTombstoneForProduct) window.vbkClearTombstoneForProduct(npScan);
                    currentUser.products.push(npScan);
                    _touchedScan181.push(npScan);
                }
            });
            currentUser.stockHistory = currentUser.stockHistory || [];
            currentUser.stockHistory.unshift({ id: Date.now(), supplier: 'Scanned Bill Upload', date: new Date().toISOString().slice(0, 10), itemsSummary: valid.map(v => `${v.name} (${v.qty} ${v.unit || 'pcs'})`).join(', '), totalCost: Math.round(batchTotal), billImage: '' });
            pendingScanItems = []; document.getElementById('scanReviewArea').classList.add('hidden');
            saveUser();
            if (window.vbkUpsertProductsDirect && _touchedScan181.length) window.vbkUpsertProductsDirect(_touchedScan181);
            if (window.vbkSupabaseSync) window.vbkSupabaseSync.flushUserSync();
            window.dispatchEvent(new CustomEvent('vbk:products-updated'));
            renderAll(); alert('Stocks & Stock History updated with Unit Types!');
        }

        function cancelScannedStock() { pendingScanItems = []; document.getElementById('scanReviewArea').classList.add('hidden'); }

        // ---------- MODE 1: SMART BULK ENTRY SPREADSHEET GRID ----------
        let bulkStockRowsState = [];
        function createBlankBulkRow() {
            return { name: '', unit: 'pcs', qty: '', buy: '', sell: '', dealerRate: '', wholesaleRate: '', agentRate: '', category: '', serialNo: '', barcode: '', ratePerKg: '', image: '' };
        }
        window.onBulkRowPhotoPick = function (idx, ev) {
            const file = ev && ev.target && ev.target.files && ev.target.files[0];
            if (!file || !bulkStockRowsState[idx]) return;
            const reader = new FileReader();
            reader.onload = () => {
                bulkStockRowsState[idx].image = String(reader.result || '');
                renderBulkStockGrid();
            };
            reader.readAsDataURL(file);
        };
        function updateBulkProdDatalist() {
            const dl = document.getElementById('vbkBulkProdSuggestions');
            if (!dl || !currentUser || !Array.isArray(currentUser.products)) return;
            dl.innerHTML = currentUser.products
                .slice(0, 200)
                .map(p => `<option value="${String(p.name || '').replace(/"/g, '&quot;')}"></option>`)
                .join('');
        }
        function renderBulkStockGrid() {
            const body = document.getElementById('vbkBulkStockGridBody');
            if (!body) return;
            if (!bulkStockRowsState.length) {
                bulkStockRowsState = [createBlankBulkRow(), createBlankBulkRow(), createBlankBulkRow()];
            }
            const cats = ['', 'General', 'Vegetables', 'Fruits', 'Grocery', 'Masalas', 'Dairy', 'Snacks', 'Oils', 'Beverages', 'Personal Care', 'Grains & Pulses', 'Cleaning', 'Meat & Seafood', 'Medicines'];
            body.innerHTML = bulkStockRowsState.map((r, idx) => `
              <tr class="border-b border-indigo-100/70 bg-white/95 hover:bg-indigo-50/40">
                <td class="px-2 py-1.5 font-mono text-[10px] text-slate-400 font-bold">${idx + 1}</td>
                <td class="px-2 py-1.5">
                  <input type="text" list="vbkBulkProdSuggestions" value="${String(r.name || '').replace(/"/g, '&quot;')}" onchange="onBulkRowNameChange(${idx}, this.value)" oninput="bulkStockRowsState[${idx}].name=this.value" placeholder="Product name..." class="w-full min-w-[125px] px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-bold text-slate-900 text-xs outline-none focus:border-indigo-500" />
                </td>
                <td class="px-1.5 py-1.5">
                  <select onchange="bulkStockRowsState[${idx}].unit=this.value" class="px-1.5 py-1.5 rounded-lg border border-slate-200 bg-emerald-50 font-extrabold text-emerald-900 text-[11px]">
                    <option value="pcs" ${r.unit === 'pcs' ? 'selected' : ''}>pcs</option>
                    <option value="kg" ${r.unit === 'kg' ? 'selected' : ''}>kg</option>
                    <option value="g" ${r.unit === 'g' ? 'selected' : ''}>g</option>
                    <option value="l" ${r.unit === 'l' ? 'selected' : ''}>L</option>
                    <option value="ml" ${r.unit === 'ml' ? 'selected' : ''}>ml</option>
                  </select>
                </td>
                <td class="px-1.5 py-1.5">
                  <input type="number" step="any" min="0" value="${r.qty}" oninput="bulkStockRowsState[${idx}].qty=this.value" placeholder="10" class="w-16 px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-center font-bold text-xs outline-none focus:border-indigo-500" />
                </td>
                <td class="px-1.5 py-1.5">
                  <input type="number" step="any" min="0" value="${r.buy}" oninput="bulkStockRowsState[${idx}].buy=this.value" placeholder="Buy ₹" class="w-16 px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-center font-bold text-xs outline-none focus:border-indigo-500" />
                </td>
                <td class="px-1.5 py-1.5">
                  <input type="number" step="any" min="0" value="${r.sell}" oninput="bulkStockRowsState[${idx}].sell=this.value" placeholder="Normal ₹" class="w-16 px-2 py-1.5 rounded-lg border border-slate-200 bg-emerald-50 text-center font-black text-emerald-800 text-xs outline-none focus:border-emerald-500" />
                </td>
                <td class="px-1.5 py-1.5">
                  <input type="number" step="any" min="0" value="${r.dealerRate || ''}" oninput="bulkStockRowsState[${idx}].dealerRate=this.value" placeholder="Dealer" class="w-16 px-2 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-center font-bold text-amber-900 text-xs outline-none focus:border-amber-500" />
                </td>
                <td class="px-1.5 py-1.5">
                  <input type="number" step="any" min="0" value="${r.wholesaleRate || ''}" oninput="bulkStockRowsState[${idx}].wholesaleRate=this.value" placeholder="WS ₹" class="w-16 px-2 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-center font-bold text-indigo-900 text-xs outline-none focus:border-indigo-500" />
                </td>
                <td class="px-1.5 py-1.5">
                  <input type="number" step="any" min="0" value="${r.agentRate || ''}" oninput="bulkStockRowsState[${idx}].agentRate=this.value" placeholder="Agent" class="w-16 px-2 py-1.5 rounded-lg border border-cyan-200 bg-cyan-50 text-center font-bold text-cyan-900 text-xs outline-none focus:border-cyan-500" />
                </td>
                <td class="px-1.5 py-1.5">
                  <select onchange="bulkStockRowsState[${idx}].category=this.value" class="px-1.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-bold text-slate-800 text-[11px]">
                    ${cats.map(c => `<option value="${c}" ${String(r.category || '') === c ? 'selected' : ''}>${c || 'No Category'}</option>`).join('')}
                  </select>
                </td>
                <td class="px-1.5 py-1.5">
                  <input type="search" value="${String(r.serialNo || '').replace(/"/g, '&quot;')}" oninput="bulkStockRowsState[${idx}].serialNo=this.value" placeholder="S.No" class="w-20 px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-mono text-xs outline-none" />
                </td>
                <td class="px-1.5 py-1.5">
                  <input type="search" value="${String(r.barcode || '').replace(/"/g, '&quot;')}" oninput="bulkStockRowsState[${idx}].barcode=this.value" placeholder="Barcode" class="w-24 px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-mono text-xs outline-none" />
                </td>
                <td class="px-1.5 py-1.5">
                  <input type="number" step="any" min="0" value="${r.ratePerKg || ''}" oninput="bulkStockRowsState[${idx}].ratePerKg=this.value" placeholder="1kg ₹" class="w-16 px-2 py-1.5 rounded-lg border border-slate-200 bg-cyan-50 text-center font-bold text-cyan-900 text-xs outline-none" />
                </td>
                <td class="px-1.5 py-1.5 text-center">
                  <label class="inline-flex items-center justify-center px-2 py-1 rounded-lg ${r.image ? 'bg-emerald-100 text-emerald-800' : 'bg-indigo-50 text-indigo-700'} text-[10px] font-black cursor-pointer">
                    ${r.image ? '✓Img' : '📷'}
                    <input type="file" accept="image/*" onchange="onBulkRowPhotoPick(${idx}, event)" class="hidden" />
                  </label>
                </td>
                <td class="px-1.5 py-1.5 text-center">
                  <button type="button" onclick="removeBulkGridRow(${idx})" class="w-6 h-6 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 font-black text-[10px]">✕</button>
                </td>
              </tr>`).join('');
            const cntEl = document.getElementById('vbkBulkRowCountLbl');
            if (cntEl) cntEl.textContent = `${bulkStockRowsState.length} Rows Ready`;
        }
        function onBulkRowNameChange(idx, val) {
            const r = bulkStockRowsState[idx];
            if (!r) return;
            r.name = String(val || '').trim();
            if (!r.name || !currentUser || !Array.isArray(currentUser.products)) return;
            const match = currentUser.products.find(p => String(p.name || '').trim().toLowerCase() === r.name.toLowerCase());
            if (match) {
                r.unit = (typeof getProductUnit === 'function' ? getProductUnit(match) : match.unit) || 'pcs';
                if (!r.buy && match.buy) r.buy = String(match.buy);
                if (!r.sell && match.sell) r.sell = String(match.sell);
                if (!r.category && match.category) r.category = match.category;
                if (!r.serialNo && match.serialNo) r.serialNo = match.serialNo;
                if (!r.barcode && match.barcode) r.barcode = match.barcode;
                if (!r.ratePerKg && match.ratePerKg) r.ratePerKg = String(match.ratePerKg);
                renderBulkStockGrid();
            } else {
                if (typeof detectProductUnitFromSheet === 'function') {
                    const det = detectProductUnitFromSheet(r.name);
                    if (det && det.unit && r.unit === 'pcs' && det.unit !== 'pcs') r.unit = det.unit;
                }
                renderBulkStockGrid();
            }
        }
        function addBulkStockGridRows(count) {
            const n = Math.max(1, Math.min(25, Number(count || 1)));
            for (let i = 0; i < n; i++) bulkStockRowsState.push(createBlankBulkRow());
            renderBulkStockGrid();
        }
        function removeBulkGridRow(idx) {
            if (bulkStockRowsState.length <= 1) {
                bulkStockRowsState = [createBlankBulkRow()];
            } else {
                bulkStockRowsState.splice(idx, 1);
            }
            renderBulkStockGrid();
        }
        function resetBulkStockGrid() {
            bulkStockRowsState = [createBlankBulkRow(), createBlankBulkRow(), createBlankBulkRow()];
            renderBulkStockGrid();
        }
        function commitBulkStockGrid() {
            if (!currentUser) return;
            const valid = bulkStockRowsState
                .map(r => ({
                    name: String(r.name || '').trim(),
                    unit: r.unit || 'pcs',
                    qty: Number(r.qty),
                    buy: Number(r.buy) || 0,
                    sell: Number(r.sell) || Number(r.buy) || 0,
                    normalRate: Number(r.sell) || Number(r.buy) || 0,
                    dealerRate: Number(r.dealerRate) || 0,
                    wholesaleRate: Number(r.wholesaleRate) || 0,
                    agentRate: Number(r.agentRate) || 0,
                    category: String(r.category || '').trim(),
                    serialNo: String(r.serialNo || '').trim(),
                    barcode: String(r.barcode || '').trim(),
                    ratePerKg: Number(r.ratePerKg) || 0,
                    image: r.image || ''
                }))
                .filter(r => r.name && r.qty > 0);
            if (!valid.length) return alert('Enter at least 1 product name and positive Qty in the Bulk Grid.');
            let batchTotal = 0;
            const _touchedBulk181 = [];
            valid.forEach(it => {
                let qty = it.qty, storedUnit = it.unit;
                if (storedUnit === 'g') { qty = Number((qty / 1000).toFixed(3)); storedUnit = 'kg'; }
                else if (storedUnit === 'ml') { qty = Number((qty / 1000).toFixed(3)); storedUnit = 'l'; }
                batchTotal += qty * it.buy;
                const cat = String(it.category || '').trim();
                const rateKg = it.ratePerKg > 0 ? it.ratePerKg : (storedUnit === 'kg' ? it.sell : 0);
                const ex = currentUser.products.find(p => String(p.name || '').trim().toLowerCase() === it.name.toLowerCase());
                if (ex) {
                    ex.stock = Number((Number(ex.stock || 0) + qty).toFixed(3));
                    ex.unit = storedUnit;
                    if (it.buy > 0) ex.buy = it.buy;
                    if (it.sell > 0) { ex.sell = it.sell; ex.normalRate = it.sell; }
                    if (it.dealerRate > 0) ex.dealerRate = it.dealerRate;
                    if (it.wholesaleRate > 0) ex.wholesaleRate = it.wholesaleRate;
                    if (it.agentRate > 0) ex.agentRate = it.agentRate;
                    if (rateKg > 0) ex.ratePerKg = rateKg;
                    if (it.serialNo) ex.serialNo = it.serialNo;
                    if (it.barcode) ex.barcode = it.barcode;
                    if (cat) ex.category = cat;
                    if (it.image) ex.image = it.image;
                    ex.updatedAt = window.__v179FreshStamp ? window.__v179FreshStamp() : new Date().toISOString();
                    if (window.vbkClearTombstoneForProduct) window.vbkClearTombstoneForProduct(ex);
                    _touchedBulk181.push(ex);
                } else {
                    const npBulk = {
                        id: Date.now() + Math.floor(Math.random() * 10000),
                        name: it.name,
                        buy: it.buy,
                        sell: it.sell,
                        normalRate: it.normalRate || it.sell, dealerRate: it.dealerRate || 0, wholesaleRate: it.wholesaleRate || 0, agentRate: it.agentRate || 0, ratePerKg: rateKg,
                        stock: qty,
                        unit: storedUnit,
                        category: cat,
                        serialNo: it.serialNo,
                        barcode: it.barcode,
                        image: it.image || (typeof generateProductAutoImage === 'function' ? generateProductAutoImage(it.name) : ''),
                        expiry: '',
                        updatedAt: window.__v179FreshStamp ? window.__v179FreshStamp() : new Date().toISOString()
                    };
                    if (window.vbkClearTombstoneForProduct) window.vbkClearTombstoneForProduct(npBulk);
                    currentUser.products.push(npBulk);
                    _touchedBulk181.push(npBulk);
                }
            });
            currentUser.stockHistory = currentUser.stockHistory || [];
            currentUser.stockHistory.unshift({
                id: Date.now(),
                supplier: 'Smart Bulk Grid Entry',
                date: new Date().toISOString().slice(0, 10),
                itemsSummary: valid.map(v => `${v.name} (+${v.qty} ${v.unit})`).join(', '),
                totalCost: Math.round(batchTotal),
                billImage: ''
            });
            resetBulkStockGrid();
            saveUser();
            if (window.vbkUpsertProductsDirect && _touchedBulk181.length) window.vbkUpsertProductsDirect(_touchedBulk181);
            if (window.vbkSupabaseSync) window.vbkSupabaseSync.flushUserSync();
            window.dispatchEvent(new CustomEvent('vbk:products-updated'));
            renderAll();
            if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
            alert(`✅ Bulk Added ${valid.length} product(s) to Stock Inventory!`);
        }
        window.initBulkStockGrid = renderBulkStockGrid;
        window.addBulkStockGridRows = addBulkStockGridRows;
        window.removeBulkGridRow = removeBulkGridRow;
        window.resetBulkStockGrid = resetBulkStockGrid;
        window.commitBulkStockGrid = commitBulkStockGrid;
        window.onBulkRowNameChange = onBulkRowNameChange;
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(renderBulkStockGrid, 150), { once: true });
        else setTimeout(renderBulkStockGrid, 150);

        function renderBillingHistory() {
            const q = (document.getElementById('billHistorySearch').value || '').toLowerCase();
            const sales = (currentUser.sales || []).filter(s => !q || s.id.toLowerCase().includes(q) || s.mode.toLowerCase().includes(q) || s.items.some(it => it.name.toLowerCase().includes(q)));
            document.getElementById('historyTotalCount').textContent = `${sales.length} Bills`;
            const _bhCap = sales.length > 120 ? sales.slice(0, 120) : sales;
            document.getElementById('billingHistoryList').innerHTML = _bhCap.length ? _bhCap.map(s => `<div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs"><div class="flex items-center justify-between"><span class="font-extrabold text-slate-900">${s.id} • <span class="text-slate-500 font-normal">${admEscHtml(s.time)}</span></span><span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold">₹${s.total} (${admEscHtml(s.mode === 'Kadan' ? 'Credit' : s.mode)})</span></div><div class="text-slate-700">${s.items.map(i => `${admEscHtml(i.name)} ×${i.qty} (₹${i.customSubtotal || Math.round(i.qty * i.price)})`).join(', ')}</div>${s.billPhoto ? `<details class="mt-2"><summary class="cursor-pointer text-indigo-700 font-bold">🖼️ Bill Photo</summary><img src="${s.billPhoto}" class="mt-2 max-h-48 rounded-xl border" alt="Bill photo" /></details>` : ''}</div>`).join('') : `<div class="py-8 text-center text-xs text-slate-400">No billing history yet.</div>`;
        }

        function openIdentitySessionModal() {
            document.getElementById('sessUniqueId').textContent = currentUser.uniqueId; document.getElementById('sessOwnerName').textContent = currentUser.name; document.getElementById('sessShopName').textContent = currentUser.shopName; document.getElementById('sessPlace').textContent = currentUser.place; document.getElementById('sessPhone').textContent = currentUser.phone; document.getElementById('sessWallet').textContent = (currentUser.walletBalance || 0).toLocaleString('en-IN');
            const notifs = b2bStore.b2bOrders.filter(o => o.sellerId === currentUser.uniqueId);
            const cloudNotifs = (window.vbkCloudNotifications || []).map(n => `<div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-0.5"><div class="font-extrabold text-emerald-950">${admEscHtml(n.title)}</div><div>${admEscHtml(n.body || '')}</div></div>`).join('');
            document.getElementById('sessNotificationsList').innerHTML = (notifs.length || cloudNotifs) ? (cloudNotifs + notifs.map(o => `<div class="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 space-y-0.5"><div class="font-extrabold text-indigo-950">${admEscHtml(o.status || 'Order Requested')} • ${admEscHtml(o.ticketId)}</div><div><b>${admEscHtml(o.productName)}</b> (×${o.qty}) — ₹${o.total.toLocaleString('en-IN')}</div><div class="text-[10px] text-slate-600">Consumer ID: <span class="font-mono font-bold">${admEscHtml(o.buyerId)}</span> • ${admEscHtml(o.paymentMethod)}</div></div>`).join('')) : `<div class="py-6 text-center text-slate-400">No order requests for ${admEscHtml(currentUser.uniqueId)} yet.</div>`;
            if (window.vbkSupabaseSync) window.vbkSupabaseSync.markNotificationsRead();
            document.getElementById('identitySessionModal').classList.remove('hidden');
        }
        function closeIdentitySessionModal() { document.getElementById('identitySessionModal').classList.add('hidden'); }

        let calViewYear = new Date().getFullYear();
        let calViewMonth = new Date().getMonth();
        let calSelectedDate = new Date().toISOString().slice(0, 10);

        function togglePersonalCustomStoreCat() {
            const catSel = document.getElementById('editProfStoreCat');
            const customInp = document.getElementById('editProfCustomStoreCat');
            if (!catSel || !customInp) return;
            const isOther = catSel.value === 'Other' || catSel.value === 'Others';
            customInp.classList.toggle('hidden', !isOther);
        }

        function openProfileDrawer() {
            document.getElementById('drawerShopTitle').textContent = currentUser.shopName; document.getElementById('drawerUserIdText').textContent = `ID: ${currentUser.uniqueId}`; document.getElementById('profId').textContent = currentUser.uniqueId;
            document.getElementById('editProfName').value = currentUser.name || '';
            const dispEl = document.getElementById('editProfDisplayName');
            if (dispEl) dispEl.value = currentUser.displayName || '';
            document.getElementById('editProfShop').value = currentUser.shopName || '';
            const profCatEl = document.getElementById('editProfStoreCat');
            const customCatEl = document.getElementById('editProfCustomStoreCat');
            const curCat = currentUser.storeCategory || 'Retail Shop';
            if (profCatEl) {
                const hasOpt = [...profCatEl.options].some(o => o.value === curCat);
                if (hasOpt) {
                    profCatEl.value = curCat;
                    if (customCatEl) { customCatEl.value = ''; customCatEl.classList.add('hidden'); }
                } else {
                    profCatEl.value = 'Other';
                    if (customCatEl) { customCatEl.value = curCat; customCatEl.classList.remove('hidden'); }
                }
            }
            populateStateDropdown('editProfState', 'editProfDistrict', currentUser.state || 'Tamil Nadu', currentUser.district || '');
            document.getElementById('editProfPlace').value = currentUser.city || currentUser.place || '';
            document.getElementById('editProfPhone').value = currentUser.phone || '';
            document.getElementById('editProfGmail').value = currentUser.gmail || '';
            document.getElementById('profLangSelect').value = currentUser.lang || 'en-IN';
            const postsBadge = document.getElementById('drawerPostsBadge');
            if (postsBadge) postsBadge.textContent = getMyDealerPosts().length;
            openAdvTool(activeAdvTool);
            const dr = document.getElementById('profileDrawer');
            const pnl = document.getElementById('profileDrawerPanel');
            dr.classList.remove('hidden');
            if (pnl) { pnl.classList.remove('drawer-slide-in'); void pnl.offsetWidth; pnl.classList.add('drawer-slide-in'); }
        }
        function closeProfileDrawer() { document.getElementById('profileDrawer').classList.add('hidden'); }
        function openMyPostsFromDrawer() {
            closeProfileDrawer();
            openMyPostsManagerModal();
        }
        function openProfileSection(id) { document.getElementById(id).classList.toggle('hidden'); }
        function saveEditablePersonalInfo() {
            const newName = (document.getElementById('editProfName').value || '').trim() || currentUser.name;
            const newPhone = normalizePhone10(document.getElementById('editProfPhone').value || '');
            if (newPhone && newPhone.length === 10 && isPhoneAlreadyUsed(newPhone, currentUser.uniqueId)) {
                return alert('This phone number is already registered with another account.');
            }
            if (isIdOrNameAlreadyUsed(newName, currentUser.uniqueId)) {
                return alert('This Name is already used by another user.');
            }
            currentUser.name = newName;
            const dispEl = document.getElementById('editProfDisplayName');
            currentUser.displayName = dispEl ? dispEl.value.trim() : (currentUser.displayName || '');
            currentUser.shopName = (document.getElementById('editProfShop').value || '').trim() || currentUser.shopName;
            const pSt = document.getElementById('editProfState') ? document.getElementById('editProfState').value : (currentUser.state || 'Tamil Nadu');
            const pDist = document.getElementById('editProfDistrict') ? document.getElementById('editProfDistrict').value : (currentUser.district || '');
            const pCity = (document.getElementById('editProfPlace').value || '').trim();
            currentUser.state = pSt;
            currentUser.district = pDist;
            currentUser.city = pCity;
            currentUser.place = pCity ? (pDist ? `${pCity}, ${pDist}` : pCity) : (pDist || currentUser.place);
            currentUser.phone = newPhone || currentUser.phone;
            currentUser.gmail = (document.getElementById('editProfGmail').value || '').trim();
            const catSel = document.getElementById('editProfStoreCat');
            const customCatEl = document.getElementById('editProfCustomStoreCat');
            if (catSel) {
                if (catSel.value === 'Other' || catSel.value === 'Others') {
                    currentUser.storeCategory = (customCatEl ? customCatEl.value.trim() : '') || 'Other';
                } else {
                    currentUser.storeCategory = catSel.value;
                }
            }
            saveUser();
            if (typeof window.vbkSyncHeaderStoreName === 'function') window.vbkSyncHeaderStoreName();
            alert('Personal info & Business Type saved!');
        }
        function saveLangChange() { currentUser.lang = document.getElementById('profLangSelect').value; if (recognition) recognition.lang = currentUser.lang; saveUser(); }

        function shiftCalendarMonth(delta) {
            calViewMonth += delta;
            if (calViewMonth < 0) { calViewMonth = 11; calViewYear--; }
            else if (calViewMonth > 11) { calViewMonth = 0; calViewYear++; }
            openAdvTool('calendar');
        }
        function goCalendarToday() {
            const now = new Date();
            calViewYear = now.getFullYear();
            calViewMonth = now.getMonth();
            calSelectedDate = now.toISOString().slice(0, 10);
            openAdvTool('calendar');
        }
        function selectCalendarDate(isoDate) {
            calSelectedDate = isoDate;
            openAdvTool('calendar');
        }
        function addCalendarEvent() {
            const inp = document.getElementById('advCalEventInp');
            const txt = (inp ? inp.value : '').trim();
            if (!txt) return;
            currentUser.calendarEvents = currentUser.calendarEvents || {};
            currentUser.calendarEvents[calSelectedDate] = currentUser.calendarEvents[calSelectedDate] || [];
            currentUser.calendarEvents[calSelectedDate].unshift({ id: Date.now(), text: txt });
            saveUser();
            openAdvTool('calendar');
        }
        function delCalendarEvent(id) {
            if (!currentUser.calendarEvents || !currentUser.calendarEvents[calSelectedDate]) return;
            currentUser.calendarEvents[calSelectedDate] = currentUser.calendarEvents[calSelectedDate].filter(e => e.id !== id);
            saveUser();
            openAdvTool('calendar');
        }

        function openAdvTool(tool) {
            activeAdvTool = tool;
            const panel = document.getElementById('advToolPanel');
            ['kadan', 'voice', 'calc', 'notes', 'calendar', 'reminder', 'orders', 'requests', 'notification', 'watch_earn', 'refer_store', 'theme'].forEach(k => {
                const el = document.getElementById('advTile_' + k);
                if (el) el.classList.toggle('ring-2', k === tool);
                if (el) el.classList.toggle('ring-slate-900', k === tool);
            });
            panel.classList.remove('tab-slide-in'); void panel.offsetWidth; panel.classList.add('tab-slide-in');

            if (tool === 'kadan') { const list = currentUser.kadan || [], total = list.reduce((s, x) => s + x.amount, 0); panel.innerHTML = `<div class="font-bold text-slate-900">Credit Ledger (Total: ₹${total})</div><div class="flex gap-1.5"><input id="advKadanName" type="text" placeholder="Customer" class="flex-1 px-2.5 py-1.5 rounded-lg bg-white border text-xs" /><input id="advKadanAmt" type="number" placeholder="₹" class="w-20 px-2.5 py-1.5 rounded-lg bg-white border text-xs" /><button type="button" onclick="addAdvKadan()" class="px-2.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold">Add</button></div><div class="max-h-32 overflow-y-auto divide-y">${list.map(k => `<div class="py-1.5 flex justify-between"><span><b>${admEscHtml(k.name)}</b> — ₹${k.amount}</span><button type="button" onclick="settleAdvKadan(${vbkIdArg(k.id)})" class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">Paid</button></div>`).join('') || '<div class="text-slate-400 py-2">No credit entries.</div>'}</div>`; }
            else if (tool === 'voice') {
                const activeLang = (typeof billingMicLang !== 'undefined' && billingMicLang) ? billingMicLang : 'auto';
                const r = currentUser.voiceRate || 1.0;
                const keyVal = typeof getSavedGeminiKey === 'function' ? getSavedGeminiKey() : (localStorage.getItem('vbk_gemini_api_key') || '');

                panel.innerHTML = `
          <div class="flex items-center justify-between">
            <div class="font-extrabold text-slate-900">🎙️ VBK Voice Billing</div>
            <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">Silent Observe Mode</span>
          </div>

          <div class="p-2.5 rounded-xl bg-gradient-to-r from-indigo-50 to-emerald-50 border border-emerald-200 text-[10px] font-bold text-slate-800 space-y-0.5">
            <div>Mode: <span class="text-emerald-700 uppercase">Listen Only (No AI Talk-Back)</span></div>
            <div>Mic Language: <span class="text-indigo-700">${activeLang === 'ta-IN' ? 'தமிழ்' : (activeLang === 'en-IN' ? 'English' : (activeLang === 'hi-IN' ? 'हिन्दी' : (activeLang === 'ml-IN' ? 'മലയാളം' : (activeLang === 'kn-IN' ? 'ಕನ್ನಡ' : '🌐 Auto'))))}</span></div>
          </div>

          <div class="grid grid-cols-3 gap-1.5 bg-slate-200/80 p-1 rounded-xl text-[10.5px] font-extrabold">
            <button type="button" onclick="if(typeof setAllVoiceLanguages==='function')setAllVoiceLanguages('auto');openAdvTool('voice');" class="py-1.5 rounded-lg transition ${activeLang === 'auto' ? 'bg-slate-900 text-white shadow' : 'text-slate-600'}">🌐 Auto</button>
            <button type="button" onclick="if(typeof setAllVoiceLanguages==='function')setAllVoiceLanguages('en-IN');openAdvTool('voice');" class="py-1.5 rounded-lg transition ${activeLang === 'en-IN' ? 'bg-indigo-600 text-white shadow' : 'text-slate-600'}">🇬🇧 English</button>
            <button type="button" onclick="if(typeof setAllVoiceLanguages==='function')setAllVoiceLanguages('ta-IN');openAdvTool('voice');" class="py-1.5 rounded-lg transition ${activeLang === 'ta-IN' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600'}">🇮🇳 தமிழ்</button>
            <button type="button" onclick="if(typeof setAllVoiceLanguages==='function')setAllVoiceLanguages('hi-IN');openAdvTool('voice');" class="py-1.5 rounded-lg transition ${activeLang === 'hi-IN' ? 'bg-amber-600 text-white shadow' : 'text-slate-600'}">🇮🇳 हिन्दी</button>
            <button type="button" onclick="if(typeof setAllVoiceLanguages==='function')setAllVoiceLanguages('ml-IN');openAdvTool('voice');" class="py-1.5 rounded-lg transition ${activeLang === 'ml-IN' ? 'bg-teal-600 text-white shadow' : 'text-slate-600'}">🇮🇳 മലയാളം</button>
            <button type="button" onclick="if(typeof setAllVoiceLanguages==='function')setAllVoiceLanguages('kn-IN');openAdvTool('voice');" class="py-1.5 rounded-lg transition ${activeLang === 'kn-IN' ? 'bg-rose-600 text-white shadow' : 'text-slate-600'}">🇮🇳 ಕನ್ನಡ</button>
          </div>

          <div class="flex items-center justify-between text-[11px]">
            <span>Speed: <b id="vtRateVal">${r}x</b></span>
            <input id="vtRate" type="range" min="0.85" max="1.20" step="0.05" value="${r}" oninput="saveVoiceRate()" class="w-36 accent-indigo-600" />
          </div>

          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" onclick="closeProfileDrawer();if(typeof openFullBillingAiV62==='function')openFullBillingAiV62();" class="py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-indigo-600 text-white font-extrabold shadow active:scale-95 transition">🎙️ Open Voice Billing</button>
            <button type="button" onclick="checkGeminiApiConnection()" class="py-2 rounded-xl bg-slate-900 text-emerald-300 font-extrabold shadow active:scale-95 transition">🩺 Test API Key</button>
          </div>

          <div class="pt-2 border-t border-slate-200 space-y-1.5">
            <label class="text-[11px] font-bold text-slate-700">✨ Gemini API Key</label>
            <div class="flex gap-1.5">
              <input id="vtGeminiKeyInp" type="password" value="${keyVal}" placeholder="Paste Gemini API Key (AQ. or AIza...)" class="flex-1 px-2.5 py-1.5 rounded-lg bg-white border text-[11px] font-mono" />
              <button type="button" onclick="toggleGeminiKeyVisibility()" class="px-2 py-1.5 rounded-lg bg-slate-200 text-slate-800 font-bold text-[10px]">👁️</button>
              <button type="button" onclick="saveGeminiApiKeyFromUi()" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px]">Save</button>
            </div>
          </div>`;
            }
            else if (tool === 'calc') {
                panel.innerHTML = `
          <div class="flex items-center justify-between">
            <div class="font-extrabold text-slate-900">🧮 Calculator</div>
            <button type="button" onclick="openFullScreenCalculator()" class="px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#fbf2d0] to-[#e5be5c] text-[#06070a] font-black text-[10px] shadow">⛶ Full Screen</button>
          </div>
          <input id="miniCalcDisp" type="text" readonly value="${calcExpr || '0'}" class="w-full px-3 py-2 rounded-lg bg-slate-900 text-emerald-400 font-mono text-right font-bold text-sm" />
          <div class="grid grid-cols-4 gap-1.5 font-bold">${['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', 'C', '0', '=', '+'].map(k => `<button type="button" onclick="pressMiniCalc('${k}')" class="py-2 rounded-lg bg-white border hover:bg-slate-100 active:scale-95 transition">${k}</button>`).join('')}</div>`;
            }
            else if (tool === 'notes') {
                const list = currentUser.notes || [];
                const sketches = currentUser.sketches || [];
                const mode = window._notesSubMode || 'typing';
                panel.innerHTML = `
          <div class="font-extrabold text-slate-900 flex items-center justify-between">
            <span>📝 Notes</span>
            <span class="text-[10px] text-emerald-700 font-bold">Typing &amp; Sketching</span>
          </div>
          <div class="grid grid-cols-2 gap-1.5 bg-slate-200/80 p-1 rounded-xl text-[11px] font-extrabold">
            <button type="button" onclick="setNotesSubMode('typing')" class="py-1.5 rounded-lg transition ${mode === 'typing' ? 'bg-slate-900 text-white shadow' : 'text-slate-600'}">⌨️ Typing Notes</button>
            <button type="button" onclick="setNotesSubMode('sketch')" class="py-1.5 rounded-lg transition ${mode === 'sketch' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600'}">✍️ Sketching Notes</button>
          </div>
          ${mode === 'typing' ? `
            <div class="flex gap-1.5">
              <input id="advNoteInp" type="text" placeholder="Type your note..." class="flex-1 px-2.5 py-1.5 rounded-lg bg-white border text-xs" />
              <button type="button" onclick="addAdvNote()" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold">Save</button>
            </div>
            <div class="space-y-1 max-h-36 overflow-y-auto">${list.map(n => `<div class="p-2 bg-white rounded-lg border flex justify-between items-center gap-2"><span>${admEscHtml(n.text)}</span><button type="button" onclick="delAdvNote(${vbkIdArg(n.id)})" class="text-rose-500 font-bold">✕</button></div>`).join('') || '<div class="text-slate-400 text-[11px] py-2">No typed notes yet.</div>'}</div>
          ` : `
            <button type="button" onclick="openSketchPad()" class="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 text-white font-extrabold text-xs shadow active:scale-95 transition">
              ✍️ Open Full-Screen Sketch Pad
            </button>
            <div class="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto">
              ${sketches.map(sk => `
                <div class="bg-white rounded-xl border p-1.5 space-y-1">
                  <img src="${vbkSafeUrl(sk.img)}" alt="Sketch" class="w-full h-20 object-contain bg-slate-50 rounded-lg border" />
                  <div class="flex items-center justify-between gap-1 text-[10px]">
                    <span class="font-bold truncate">${admEscHtml(sk.title)}</span>
                    <button type="button" onclick="delSketchNote(${vbkIdArg(sk.id)})" class="text-rose-500 font-black">✕</button>
                  </div>
                </div>`).join('') || '<div class="col-span-2 text-slate-400 text-[11px] text-center py-3">No hand-drawn sketches yet. Tap above to draw!</div>'}
            </div>
          `}`;
            }
            else if (tool === 'calendar') {
                const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                const firstDay = new Date(calViewYear, calViewMonth, 1).getDay();
                const daysInMonth = new Date(calViewYear, calViewMonth + 1, 0).getDate();
                const todayIso = new Date().toISOString().slice(0, 10);
                const evMap = currentUser.calendarEvents || {};
                let cells = '';
                for (let i = 0; i < firstDay; i++) cells += `<div></div>`;
                for (let d = 1; d <= daysInMonth; d++) {
                    const mm = String(calViewMonth + 1).padStart(2, '0');
                    const dd = String(d).padStart(2, '0');
                    const iso = `${calViewYear}-${mm}-${dd}`;
                    const isToday = iso === todayIso;
                    const isSel = iso === calSelectedDate;
                    const hasEv = (evMap[iso] || []).length > 0;
                    const cls = isSel
                        ? 'bg-sky-600 text-white font-black shadow'
                        : isToday
                            ? 'bg-emerald-100 text-emerald-900 font-black border border-emerald-400'
                            : 'bg-white text-slate-700 hover:bg-sky-50 border border-slate-200/70';
                    cells += `<button type="button" onclick="selectCalendarDate('${iso}')" class="relative h-8 rounded-lg text-[11px] flex flex-col items-center justify-center transition active:scale-90 ${cls}"><span>${d}</span>${hasEv ? `<span class="w-1.5 h-1.5 rounded-full ${isSel ? 'bg-amber-300' : 'bg-sky-500'} absolute bottom-0.5"></span>` : ''}</button>`;
                }
                const dayEvents = evMap[calSelectedDate] || [];
                panel.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <div class="font-extrabold text-slate-900">📅 ${monthNames[calViewMonth]} ${calViewYear}</div>
            <div class="flex items-center gap-1">
              <button type="button" onclick="shiftCalendarMonth(-1)" class="w-7 h-7 rounded-lg bg-white border font-bold hover:bg-slate-100">‹</button>
              <button type="button" onclick="goCalendarToday()" class="px-2 h-7 rounded-lg bg-sky-100 text-sky-900 font-bold text-[10px]">Today</button>
              <button type="button" onclick="shiftCalendarMonth(1)" class="w-7 h-7 rounded-lg bg-white border font-bold hover:bg-slate-100">›</button>
            </div>
          </div>
          <div class="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400">
            <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
          </div>
          <div class="grid grid-cols-7 gap-1">${cells}</div>
          <div class="pt-2 border-t border-slate-200 space-y-2">
            <div class="text-[11px] font-bold text-sky-800">Notes for ${calSelectedDate}</div>
            <div class="flex gap-1.5">
              <input id="advCalEventInp" type="text" placeholder="Add schedule / note..." class="flex-1 px-2.5 py-1.5 rounded-lg bg-white border text-xs" />
              <button type="button" onclick="addCalendarEvent()" class="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-bold">Add</button>
            </div>
            <div class="space-y-1 max-h-24 overflow-y-auto">${dayEvents.map(ev => `<div class="p-2 bg-white rounded-lg border flex justify-between items-center"><span>${admEscHtml(ev.text)}</span><button type="button" onclick="delCalendarEvent(${vbkIdArg(ev.id)})" class="text-rose-500 font-bold">✕</button></div>`).join('') || '<div class="text-slate-400 text-[11px]">No events on this date.</div>'}</div>
          </div>`;
            }
            else if (tool === 'reminder') { const list = currentUser.reminders || []; panel.innerHTML = `<div class="font-bold text-slate-900">Reminder</div><div class="flex gap-1.5"><input id="advRemTitle" type="text" placeholder="Reminder..." class="flex-1 px-2.5 py-1.5 rounded-lg bg-white border" /><input id="advRemTime" type="time" class="px-2 py-1.5 rounded-lg bg-white border" /><button type="button" onclick="addAdvRem()" class="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-bold">+</button></div><div class="space-y-1 max-h-32 overflow-y-auto">${list.map(r => `<div class="p-2 bg-white rounded-lg border flex justify-between"><span><b>${admEscHtml(r.time)}</b> — ${admEscHtml(r.title)}</span><button type="button" onclick="delAdvRem(${vbkIdArg(r.id)})" class="text-rose-500 font-bold">✓</button></div>`).join('') || '<div class="text-slate-400">No reminders.</div>'}</div>`; }
            else if (tool === 'orders') {
                const sent = (b2bStore.b2bOrders || []).filter(o => o.buyerId === currentUser.uniqueId);
                window.sendCustomerB2BOrderMessage = async function (ticketId) {
                    const inp = document.getElementById('custOrdMsg_' + ticketId);
                    const msg = (inp?.value || '').trim();
                    if (!msg) return;
                    const ord = (b2bStore.b2bOrders || []).find(o => o.ticketId === ticketId);
                    if (ord) {
                        ord.buyerMessage = msg;
                        saveB2B();
                        if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.sendB2BOrderMessage === 'function') {
                            await window.vbkSupabaseSync.sendB2BOrderMessage(ticketId, msg);
                        }
                    }
                    openAdvTool('orders');
                };
                panel.innerHTML = `<div class="font-bold text-slate-900">Orders &amp; Live Tracking</div><div class="space-y-2 max-h-60 overflow-y-auto">${sent.map(o => `
                  <div class="p-2.5 bg-white rounded-xl border border-slate-200 space-y-1 text-xs">
                    <div class="flex justify-between items-center gap-2">
                      <span><b>${admEscHtml(o.ticketId)}</b>: ${admEscHtml(o.productName)} (×${Number(o.qty || 1)})</span>
                      <span class="font-bold text-emerald-700">₹${Number(o.total || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold text-[10px]">${admEscHtml(o.status || 'Order Requested')}</span>
                      ${o.courierName ? `<span class="text-[10px] text-slate-600 font-bold">🚚 ${admEscHtml(o.courierName)}${o.trackingNumber ? ' • ' + admEscHtml(o.trackingNumber) : ''}</span>` : ''}
                    </div>
                    ${o.trackingUrl ? `<div><a href="${vbkSafeUrl(o.trackingUrl)}" target="_blank" rel="noopener" class="text-[11px] font-bold text-sky-600 underline">🔗 Track Live Shipment</a></div>` : ''}
                    ${o.adminResponse ? `<div class="p-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[10px] text-emerald-900"><b>Wholesale Support:</b> ${admEscHtml(o.adminResponse)}</div>` : ''}
                    <div class="flex gap-1 pt-1">
                      <input id="custOrdMsg_${o.ticketId}" type="text" value="${admEscHtml(o.buyerMessage || '')}" placeholder="Ask seller / report issue..." class="flex-1 px-2 py-1 rounded-lg bg-slate-50 border text-[11px]" />
                      <button type="button" onclick="sendCustomerB2BOrderMessage('${o.ticketId}')" class="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold text-[10px]">Send</button>
                    </div>
                  </div>`).join('') || '<div class="text-slate-400">No orders yet.</div>'}</div>`;
            }
            else if (tool === 'requests') { const list = currentUser.requests || []; panel.innerHTML = `<div class="font-bold text-slate-900">Requests</div><div class="flex gap-1.5"><input id="advReqDet" type="text" placeholder="Request..." class="flex-1 px-2.5 py-1.5 rounded-lg bg-white border" /><button type="button" onclick="addAdvReq()" class="px-2.5 py-1.5 rounded-lg bg-purple-600 text-white font-bold">Add</button></div><div class="space-y-1 max-h-32 overflow-y-auto">${list.map(r => `<div class="p-2 bg-white rounded-lg border">${r.detail}</div>`).join('') || '<div class="text-slate-400">No requests.</div>'}</div>`; }
            else if (tool === 'notification') { const isOff = (currentUser.role === 'wholesale_admin' || currentUser.role === 'admin' || isOfficialSupportAccount(currentUser.uniqueId)); const myReq = b2bStore.b2bOrders.filter(o => String(o.sellerId || '').toLowerCase() === String(currentUser.uniqueId || '').toLowerCase()); const cloudHtml = (window.vbkCloudNotifications || []).map(n => `<div class="p-2 bg-emerald-50 border border-emerald-200 rounded-lg"><b>${admEscHtml(n.title)}</b><br/>${admEscHtml(n.body || '')}</div>`).join(''); panel.innerHTML = `<div class="font-bold text-slate-900">Notification (${admEscHtml(currentUser.uniqueId)})</div><div class="space-y-1.5 max-h-36 overflow-y-auto">${(cloudHtml + myReq.map(o => `<div class="p-2 bg-indigo-50 border border-indigo-200 rounded-lg"><b>${admEscHtml(o.status || 'Order Requested')}</b> • ${admEscHtml(o.ticketId)}<br/>${admEscHtml(o.productName)} (×${o.qty}) ${isOff ? `from <b>${admEscHtml(o.buyerId)}</b>` : 'via <b>VBK Official Support</b>'}</div>`).join('')) || '<div class="text-slate-400">No notifications yet.</div>'}</div>`; if (window.vbkSupabaseSync) window.vbkSupabaseSync.markNotificationsRead(); }
            else if (tool === 'watch_earn') {
                const watched = currentUser.demoAdsWatched || 0;
                panel.innerHTML = `
          <div class="flex items-center justify-between">
            <div class="font-extrabold text-slate-900">📺 Watch &amp; Earn</div>
            <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-black text-[10px]">Coming Soon</span>
          </div>
          <div class="p-3 rounded-xl bg-gradient-to-br from-slate-900 to-indigo-950 text-white space-y-2">
            <div class="text-xs font-extrabold text-amber-300">Watch ads and earn in your VBK Wallet!</div>
            <p class="text-[11px] text-slate-300 leading-relaxed">Ad partner integration currently in progress. In a future update, you can watch verified sponsor ads and earn VBK Wallet rewards directly.</p>
            <div class="flex items-center justify-between pt-1 text-[11px]">
              <span class="text-emerald-300 font-bold">Demo Previews Watched: ${watched}</span>
              <button type="button" id="demoAdBtn" onclick="startDemoWatchAd()" class="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-black active:scale-95 transition">▶ Preview Ad</button>
            </div>
            <div id="demoAdStatus" class="hidden text-[11px] font-bold text-emerald-300 bg-white/10 p-2 rounded-lg"></div>
          </div>`;
            }
            else if (tool === 'theme') {
                const curT = localStorage.getItem('vbk_selected_theme_v31') || 'sovereign_noir';
                const themes = [
                    { id: 'sovereign_noir', name: 'Sovereign Noir & Gold', desc: 'Frosted Emerald Glass & Bento Grid', swatch: 'linear-gradient(135deg,#fbf7f0,#10b981)' },
                    { id: 'champagne', name: 'Haute Champagne', desc: 'Obsidian & Champagne Gold', swatch: 'linear-gradient(135deg,#080b14,#e5be5c)' },
                    { id: 'titanium', name: 'Apple Titanium', desc: 'Matte Black & Platinum', swatch: 'linear-gradient(135deg,#07090e,#e2e8f0)' },
                    { id: 'emerald', name: 'Royal Emerald', desc: 'Deep Forest & Mint', swatch: 'linear-gradient(135deg,#041410,#34d399)' },
                    { id: 'sapphire', name: 'Imperial Sapphire', desc: 'Midnight Blue & Cyan', swatch: 'linear-gradient(135deg,#061028,#38bdf8)' },
                    { id: 'pearl', name: 'Minimal Pearl', desc: 'Crisp White & Royal Blue', swatch: 'linear-gradient(135deg,#ffffff,#2563eb)' }
                ];
                const ds = (typeof window.getVsmartDesignStudio === 'function') ? window.getVsmartDesignStudio() : { layout: 'standard', radius: 'smooth', fontScale: 'normal', accent: '#f5d076' };
                const accents = [
                    { name: 'Royal Gold', val: '#f5d076' },
                    { name: 'Emerald Mint', val: '#34d399' },
                    { name: 'Electric Cyan', val: '#22d3ee' },
                    { name: 'Violet Luxe', val: '#a78bfa' },
                    { name: 'Sunset Coral', val: '#fb923c' },
                    { name: 'Rose Ruby', val: '#fb7185' }
                ];
                panel.innerHTML = `
          <div class="flex items-center justify-between">
            <div class="font-extrabold text-slate-900">🎨 Design Studio</div>
            <span class="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-black">Live Switch</span>
          </div>
          <div class="space-y-1.5">
            <div class="text-[10px] font-black uppercase tracking-wider text-slate-400">Theme Palette</div>
            ${themes.map(t => `
              <button type="button" onclick="applyVbkTheme('${t.id}')" class="w-full p-2 rounded-xl border flex items-center justify-between gap-2 text-left transition ${curT === t.id ? 'border-amber-300 bg-amber-400/10 ring-1 ring-amber-300/60' : 'border-white/10 bg-white/5 hover:bg-white/10'}">
                <div class="flex items-center gap-2.5">
                  <span class="w-7 h-7 rounded-lg border border-white/30 shrink-0 shadow" style="background:${t.swatch}"></span>
                  <div>
                    <div class="font-extrabold text-xs">${admEscHtml(t.name)}</div>
                    <div class="text-[9.5px] text-slate-400">${t.desc}</div>
                  </div>
                </div>
                <span class="text-[11px] font-black ${curT === t.id ? 'text-amber-300' : 'text-slate-500'}">${curT === t.id ? '✓' : 'Apply'}</span>
              </button>`).join('')}
          </div>
          <div class="pt-2 border-t border-white/10 space-y-2.5">
            <div>
              <div class="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Layout Style</div>
              <div class="grid grid-cols-2 gap-1.5 text-[10.5px] font-bold">
                ${[['standard', 'Standard'], ['compact', 'Compact POS'], ['glass', 'Glass Luxe'], ['minimal', 'Sharp Minimal']].map(([k, lbl]) => `<button type="button" onclick="setVsmartDesignOpt('layout','${k}')" class="py-1.5 px-2 rounded-lg border ${ds.layout === k ? 'bg-amber-300 text-slate-950 border-amber-200' : 'bg-white/5 text-slate-300 border-white/10'}">${lbl}</button>`).join('')}
              </div>
            </div>
            <div>
              <div class="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Card Corners</div>
              <div class="grid grid-cols-3 gap-1.5 text-[10.5px] font-bold">
                ${[['sharp', 'Sharp'], ['smooth', 'Smooth'], ['round', 'Ultra']].map(([k, lbl]) => `<button type="button" onclick="setVsmartDesignOpt('radius','${k}')" class="py-1.5 rounded-lg border ${ds.radius === k ? 'bg-emerald-400 text-slate-950 border-emerald-300' : 'bg-white/5 text-slate-300 border-white/10'}">${lbl}</button>`).join('')}
              </div>
            </div>
            <div>
              <div class="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Text Size</div>
              <div class="grid grid-cols-3 gap-1.5 text-[10.5px] font-bold">
                ${[['compact', 'Small'], ['normal', 'Normal'], ['large', 'Large']].map(([k, lbl]) => `<button type="button" onclick="setVsmartDesignOpt('fontScale','${k}')" class="py-1.5 rounded-lg border ${ds.fontScale === k ? 'bg-cyan-400 text-slate-950 border-cyan-300' : 'bg-white/5 text-slate-300 border-white/10'}">${lbl}</button>`).join('')}
              </div>
            </div>
            <div>
              <div class="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Accent Highlight Color</div>
              <div class="flex flex-wrap gap-2">
                ${accents.map(a => `<button type="button" title="${a.name}" onclick="setVsmartDesignOpt('accent','${a.val}')" class="w-7 h-7 rounded-full border-2 transition ${ds.accent === a.val ? 'border-white scale-110 ring-2 ring-white/50' : 'border-white/25'}" style="background:${a.val}"></button>`).join('')}
              </div>
            </div>
            <button type="button" onclick="resetVsmartDesignStudio()" class="w-full py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-bold text-slate-300">↺ Reset Design Defaults</button>
          </div>`;
            }
            else if (tool === 'refer_store') {
                const refCode = 'VBK-' + currentUser.uniqueId;
                const refs = currentUser.referrals || [];
                panel.innerHTML = `
          <div class="flex items-center justify-between">
            <div class="font-extrabold text-slate-900">🎁 Refer to Friend</div>
            <span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-black text-[10px]">Up to ₹1,000</span>
          </div>
          <div class="p-3 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white space-y-2">
            <div class="text-sm font-black">Earn up to ₹1,000 in VBK Wallet!</div>
            <div class="flex items-center justify-between bg-slate-950/35 px-3 py-2 rounded-xl border border-white/20">
              <span class="font-mono font-black text-emerald-200 tracking-wider">${refCode}</span>
              <div class="flex gap-1.5">
                <button type="button" onclick="copyReferralCode('${refCode}')" class="px-2.5 py-1 rounded-lg bg-white text-slate-900 font-extrabold text-[10px]">Copy</button>
                <button type="button" onclick="shareReferralWhatsApp('${refCode}')" class="px-2.5 py-1 rounded-lg bg-emerald-400 text-slate-950 font-extrabold text-[10px]">Share</button>
              </div>
            </div>
          </div>
          <div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 leading-relaxed">
            <b>📌 Note:</b> If you refer a shopkeeper / store and they install this VBK app and use it continuously for <b>1 month</b>, you will get a reward of <b>up to ₹1,000 in your VBK Wallet</b>!
          </div>
          <div class="space-y-1.5">
            <div class="text-[11px] font-bold text-slate-700">Track Referred Friends (${refs.length})</div>
            <div class="flex gap-1.5">
              <input id="refStoreNameInp" type="text" placeholder="Friend / Shop name..." class="flex-1 px-2.5 py-1.5 rounded-lg bg-white border text-xs" />
              <button type="button" onclick="addReferredStoreLog()" class="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold">Add</button>
            </div>
            <div class="space-y-1 max-h-24 overflow-y-auto">${refs.map(r => `<div class="p-2 bg-white rounded-lg border flex justify-between items-center text-[11px]"><span><b>${admEscHtml(r.shop)}</b> • ${admEscHtml(r.date)}</span><span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[9px]">1-Month Track</span></div>`).join('') || '<div class="text-slate-400 text-[11px]">No referred stores logged yet.</div>'}</div>
          </div>`;
            }
        }

        function addAdvKadan() { const n = (document.getElementById('advKadanName').value || '').trim(), a = Number(document.getElementById('advKadanAmt').value); if (!n || !a) return; currentUser.kadan = currentUser.kadan || []; currentUser.kadan.push({ id: Date.now(), name: n, amount: a }); saveUser(); openAdvTool('kadan'); }
        function settleAdvKadan(id) { currentUser.kadan = (currentUser.kadan || []).filter(k => k.id !== id); saveUser(); openAdvTool('kadan'); }
        function saveVoiceRate() { const r = Number(document.getElementById('vtRate').value); document.getElementById('vtRateVal').textContent = r + 'x'; currentUser.voiceRate = r; saveUser(); }
        function pressMiniCalc(k) { const d = document.getElementById('miniCalcDisp'); if (k === 'C') { calcExpr = ''; d.value = '0'; return; } if (k === '=') { try { calcExpr = String(Function('return ' + calcExpr)()); d.value = calcExpr; } catch (e) { d.value = 'Error'; calcExpr = ''; } return; } calcExpr += k; d.value = calcExpr; }
        function addAdvNote() { const t = (document.getElementById('advNoteInp').value || '').trim(); if (!t) return; currentUser.notes = currentUser.notes || []; currentUser.notes.unshift({ id: Date.now(), text: t }); saveUser(); openAdvTool('notes'); }
        function delAdvNote(id) { currentUser.notes = (currentUser.notes || []).filter(x => x.id !== id); saveUser(); openAdvTool('notes'); }
        function addAdvRem() { const t = (document.getElementById('advRemTitle').value || '').trim(), tm = document.getElementById('advRemTime').value || 'Today'; if (!t) return; currentUser.reminders = currentUser.reminders || []; currentUser.reminders.unshift({ id: Date.now(), title: t, time: tm }); saveUser(); openAdvTool('reminder'); }
        function delAdvRem(id) { currentUser.reminders = (currentUser.reminders || []).filter(x => x.id !== id); saveUser(); openAdvTool('reminder'); }
        function addAdvReq() { const d = (document.getElementById('advReqDet').value || '').trim(); if (!d) return; currentUser.requests = currentUser.requests || []; currentUser.requests.unshift({ id: Date.now(), detail: d }); saveUser(); openAdvTool('requests'); }

        // SIMPLE & PRO/ADVANCE HELPERS
        function setSimpleTab(t) {
            simpleTab = t;
            ['billing', 'loose', 'stocks_ai', 'profit'].forEach(k => {
                const btn = document.getElementById('simTab_' + k);
                const sec = document.getElementById('simSec_' + k);
                const active = k === t;
                if (btn) {
                    btn.className = active
                        ? 'tab-pill-btn bg-gradient-to-r from-slate-900 to-slate-800 text-white shadow-md'
                        : 'tab-pill-btn text-slate-600 hover:bg-slate-100';
                }
                if (sec) {
                    sec.classList.toggle('hidden', !active);
                    if (active) {
                        sec.classList.remove('tab-slide-in');
                        void sec.offsetWidth;
                        sec.classList.add('tab-slide-in');
                    }
                }
            });
            renderAll();
        }
        function updateAllTopCartCounters(animateBump) {
            try {
                const cart = (currentUser && Array.isArray(currentUser.cart)) ? currentUser.cart : [];
                let totalQty = 0;
                cart.forEach(c => { totalQty += Math.max(0, Number(c.qty || 1)); });
                const qtyLabel = Number.isInteger(totalQty) ? String(totalQty) : String(Number(totalQty.toFixed(2)));
                const totalAmt = typeof getCartTotal === 'function' ? getCartTotal() : 0;

                const hdrBadge = document.getElementById('hdrCartBadge');
                const hdrBtn = document.getElementById('hdrCartBtn');
                if (hdrBadge) {
                    const prev = hdrBadge.textContent;
                    hdrBadge.textContent = qtyLabel;
                    hdrBadge.classList.toggle('hidden', totalQty <= 0);
                    if (animateBump && prev !== qtyLabel && hdrBtn) {
                        hdrBtn.classList.remove('vbk-cart-pill-bump');
                        void hdrBtn.offsetWidth;
                        hdrBtn.classList.add('vbk-cart-pill-bump');
                    }
                }
                const fsPill = document.getElementById('fsPbCartPillV73');
                if (fsPill) {
                    const nextText = `🛒 ${qtyLabel} · ₹${totalAmt}`;
                    const prevFs = fsPill.textContent;
                    fsPill.innerHTML = `🛒 <span id="fsPbCartCountV73">${qtyLabel}</span> · ₹${totalAmt}`;
                    if (animateBump && prevFs !== nextText) {
                        fsPill.classList.remove('vbk-cart-pill-bump');
                        void fsPill.offsetWidth;
                        fsPill.classList.add('vbk-cart-pill-bump');
                    }
                }
                const bcGo = document.getElementById('bcTopGoCount');
                if (bcGo) bcGo.textContent = qtyLabel;
                const bcMeta = document.getElementById('bcTopCartMeta');
                if (bcMeta) bcMeta.textContent = `${cart.length} item${cart.length === 1 ? '' : 's'} · ₹${totalAmt}`;
            } catch (e) { }
        }
        window.updateAllTopCartCounters = updateAllTopCartCounters;

        function jumpToLiveBillCartHdr() {
            // 1) Close any active full-screen modals or side drawers cleanly
            try { if (typeof window.stopFullBillingAiV62 === 'function') window.stopFullBillingAiV62(); } catch (_) { }
            try { if (typeof window.stopFullPhotoLiveScanV73 === 'function') window.stopFullPhotoLiveScanV73(); } catch (_) { }
            try { if (typeof window.closePhotoBillingModal === 'function') window.closePhotoBillingModal(); } catch (_) { }
            try { if (typeof window.closeVbkBarcodeScanner === 'function') window.closeVbkBarcodeScanner(); } catch (_) { }
            try { if (typeof closeProfileDrawer === 'function') closeProfileDrawer(); } catch (_) { }
            try { if (typeof closeLeftHubDrawer === 'function') closeLeftHubDrawer(); } catch (_) { }
            try { if (typeof closeTransactionModal === 'function') closeTransactionModal(); } catch (_) { }
            try { if (typeof window.closeExternalCameraConnectModal === 'function') window.closeExternalCameraConnectModal(); } catch (_) { }
            try { document.getElementById('sketchNotesModal')?.classList.add('hidden'); } catch (_) { }

            // 2) Jump directly from ANY tab/mode into Simple Mode -> Billing -> Live Bill Cart
            if (typeof setAppMode === 'function') { try { setAppMode('simple'); } catch (_) { } }
            if (typeof setSimpleTab === 'function') { try { setSimpleTab('billing'); } catch (_) { } }
            if (typeof renderAll === 'function') { try { renderAll(); } catch (_) { } }

            setTimeout(() => {
                const target = document.getElementById('billCartHeading') || document.getElementById('cartItemsList');
                if (target) {
                    try { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) { }
                }
            }, 90);
        }
        window.jumpToLiveBillCartHdr = jumpToLiveBillCartHdr;

        function _vbkElVis(id) {
            const el = document.getElementById(id);
            return Boolean(el && !el.classList.contains('hidden') && el.offsetParent !== null);
        }
        function renderAll() {
            if (!currentUser) return;
            /* v174 PERFORMANCE: Render ONLY currently visible views + lightweight cart/badges!
               Switching tabs automatically triggers renderAll() for the newly visible tab. */
            if (_vbkElVis('simSec_billing')) renderSimpleProducts();
            if (_vbkElVis('simSec_loose')) populateLooseDropdown();
            renderCart();
            if (_vbkElVis('simSec_stocks_ai')) renderSimpleAllStocks();
            if (_vbkElVis('simSec_profit')) renderSimpleProfit();
            if (_vbkElVis('advSec_analysis')) renderProAnalytics();
            if (_vbkElVis('advSec_stock_update') || _vbkElVis('advSec_stocks')) renderStockHistory();
            if (_vbkElVis('advSec_stocks')) renderProStocks();
            if (_vbkElVis('advSec_history')) renderBillingHistory();
            if (_vbkElVis('advSec_b2b')) renderB2BMarketplace();
            updateNotificationDots(); updateChatUnreadDot();
            const rcBtn = document.getElementById('btnRecallBill');
            if (rcBtn) rcBtn.textContent = `Recall (${(currentUser.heldBills || []).length})`;
            renderChatAiAlertsAndB2BRecs();
            updateAllTopCartCounters(false);
            if (_vbkElVis('advSec_stock_update') && typeof updateBulkProdDatalist === 'function') updateBulkProdDatalist();
            if (typeof window.vbkRenderQuickRestockList === 'function') window.vbkRenderQuickRestockList();
        }
        window.toggleBillManualSelect = function (forceShow) {
            const wrap = document.getElementById('billManualSelectWrap');
            const btn = document.getElementById('btnToggleBillManualSelect');
            const st = document.getElementById('billManualToggleState');
            if (!wrap) return;
            const show = typeof forceShow === 'boolean' ? forceShow : wrap.classList.contains('hidden');
            wrap.classList.toggle('hidden', !show);
            if (st) {
                st.textContent = show ? 'ON' : 'OFF';
                st.className = show ? 'text-slate-950 font-black' : 'text-slate-400';
            }
            if (btn) {
                btn.className = show
                    ? 'flex-1 min-w-[190px] px-3 py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-[11px] text-left flex items-center justify-between gap-2 active:scale-95 transition'
                    : 'flex-1 min-w-[190px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-slate-200 font-black text-[11px] text-left flex items-center justify-between gap-2 active:scale-95 transition';
            }
            if (show) {
                renderSimpleProducts();
                const grid = document.getElementById('simpleProductGrid');
                if (grid) grid.classList.remove('hidden');
            }
        };
        window.setBillManualCategoryFilter = function (cat) {
            window._billCatFilter = String(cat || 'All');
            renderSimpleProducts();
            const grid = document.getElementById('simpleProductGrid');
            if (grid) grid.classList.remove('hidden');
        };
        function renderSimpleProducts() {
            const prods = (currentUser && Array.isArray(currentUser.products)) ? currentUser.products : [];
            const catCounts = { All: prods.length };
            for (const p of prods) {
                const c = inferLooseProductCategory(p);
                catCounts[c] = (catCounts[c] || 0) + 1;
            }
            const cats = ['All', ...Object.keys(catCounts).filter(c => c !== 'All').sort((a, b) => a.localeCompare(b))];
            const activeCat = cats.includes(window._billCatFilter) ? window._billCatFilter : 'All';
            window._billCatFilter = activeCat;
            const catBar = document.getElementById('billManualCatBar');
            if (catBar) {
                catBar.innerHTML = cats.map(c => {
                    const act = c === activeCat;
                    return `<button type="button" onclick="setBillManualCategoryFilter('${c.replace(/'/g, "\\'")}')" class="px-2.5 py-1 rounded-full text-[10px] font-black transition ${act ? 'bg-amber-400 text-slate-950' : 'bg-white/10 hover:bg-white/15 text-slate-200'}">${c} (${catCounts[c] || 0})</button>`;
                }).join('');
            }
            const q = (document.getElementById('simpleSearch')?.value || '').trim().toLowerCase();
            const arr = window.vbkRankSearchResults(prods.filter(p => (activeCat === 'All' || inferLooseProductCategory(p) === activeCat) && (!q || p.name.toLowerCase().includes(q))), q);
            const grid = document.getElementById('simpleProductGrid');
            if (!grid) return;
            const _visGridArr = arr.length > 120 ? arr.slice(0, 120) : arr;
            grid.innerHTML = _visGridArr.length ? (_visGridArr.map(p => { const u = getProductUnit(p); const uLbl = u === 'kg' ? '/kg' : u === 'l' ? '/L' : '/pc'; return `<button type="button" onclick="addToCart(${vbkIdArg(p.id)}, 1)" class="text-left p-2.5 rounded-xl border bg-slate-50 hover:border-emerald-500 flex items-center gap-2"><img src="${vbkSafeUrl(getProductImageSrc(p))}" loading="lazy" decoding="async" alt="" class="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-200/70" /><div class="min-w-0 flex-1"><div class="font-bold text-xs truncate">${admEscHtml(p.name)}</div><div class="flex justify-between items-center mt-1"><span class="font-black text-sm text-emerald-700">₹${p.sell}<span class="text-[9px] font-semibold text-slate-400">${uLbl}</span></span><span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 font-bold">${formatStockBadge(p.stock, u)}</span></div></div></button>`; }).join('') + (arr.length > 120 ? `<div class="col-span-full py-2 text-center text-[11px] font-bold text-amber-400">Showing 120 of ${arr.length.toLocaleString('en-IN')} items — type in Search to filter</div>` : '')) : `<div class="col-span-3 py-5 text-center text-xs text-slate-400">No items in this category yet.</div>`;
        }
        function toggleLooseCalc() { setSimpleTab('loose'); populateLooseDropdown(); }
        window._looseCatFilter = 'All';
        function inferLooseProductCategory(p) {
            /* V135: kudutha category mattum; name vachu define pannaadhu. */
            if (typeof window.vbkExplicitStockCategory === 'function') return window.vbkExplicitStockCategory(p);
            var c = String((p && p.category) || '').replace(/\s+/g, ' ').trim();
            return c || 'General';
        }
        window.toggleLooseManualSelect = function (forceShow) {
            const wrap = document.getElementById('looseManualProductWrap');
            const s1 = document.getElementById('looseStep1ManualGrid');
            const s2 = document.getElementById('looseStep2ManualWrap');
            const btn = document.getElementById('btnToggleLooseManualSelect');
            const btn2 = document.getElementById('btnToggleLooseStep2Manual');
            if (!wrap) return;
            const show = typeof forceShow === 'boolean' ? forceShow : wrap.classList.contains('hidden');
            wrap.classList.toggle('hidden', !show);
            if (s1) s1.classList.toggle('hidden', !show);
            if (s2) s2.classList.toggle('hidden', !show);
            const activeCls = 'px-2.5 py-2 rounded-xl bg-amber-400 text-slate-950 font-black text-[11px] active:scale-95 transition';
            const idleCls = 'px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-slate-200 font-black text-[11px] active:scale-95 transition';
            if (btn) {
                btn.textContent = show ? '📋 Manual Entry: ON' : '📋 Manual Entry: OFF';
                btn.className = show ? activeCls : idleCls;
            }
            if (btn2) {
                btn2.textContent = show ? '✍️ Manual Entry: ON' : '✍️ Manual Entry: OFF';
                btn2.className = show ? activeCls : idleCls;
            }
            if (show) populateLooseDropdown();
        };
        window.setLooseStockCategoryFilter = function (cat) {
            window._looseCatFilter = String(cat || 'All');
            populateLooseDropdown();
        };
        window.pickLooseProductChip = function (pid) {
            const sel = document.getElementById('looseProductSelect');
            if (sel) sel.value = String(pid);
            if (typeof window.onLooseStockSelected === 'function') window.onLooseStockSelected();
        };
        function populateLooseDropdown() {
            const sel = document.getElementById('looseProductSelect');
            if (!sel || !currentUser) return;
            const prods = currentUser.products || [];
            const catCounts = { All: prods.length };
            for (const p of prods) {
                const c = inferLooseProductCategory(p);
                catCounts[c] = (catCounts[c] || 0) + 1;
            }
            const cats = ['All', ...Object.keys(catCounts).filter(c => c !== 'All').sort((a, b) => a.localeCompare(b))];
            const activeCat = cats.includes(window._looseCatFilter) ? window._looseCatFilter : 'All';
            window._looseCatFilter = activeCat;
            const catBar = document.getElementById('looseCatFilterBar');
            if (catBar) {
                catBar.innerHTML = cats.map(c => {
                    const active = c === activeCat;
                    return `<button type="button" onclick="setLooseStockCategoryFilter('${c.replace(/'/g, "\\'")}')" class="px-2.5 py-1 rounded-full text-[10px] font-black transition ${active ? 'bg-amber-400 text-slate-950' : 'bg-white/10 hover:bg-white/15 text-slate-200'}">${c} (${catCounts[c] || 0})</button>`;
                }).join('');
            }
            const filtered = activeCat === 'All' ? prods : prods.filter(p => inferLooseProductCategory(p) === activeCat);
            const prev = sel.value;
            const _looseCap = filtered.length > 250 ? filtered.slice(0, 250) : filtered;
            sel.innerHTML = `<option value="">-- Select ${activeCat === 'All' ? 'Item' : activeCat} from Stock (${filtered.length}) --</option>` + _looseCap.map(p => {
                const r = Number(p.ratePerKg || 0) > 0 ? p.ratePerKg : p.sell;
                const u = typeof getProductUnit === 'function' ? getProductUnit(p) : (p.unit || 'kg');
                return `<option value="${admEscHtml(p.id)}">${admEscHtml(p.name)} (₹${r}/${u === 'kg' ? 'kg' : u} • Stock: ${p.stock})</option>`;
            }).join('');
            if (prev && filtered.some(p => String(p.id) === String(prev))) sel.value = prev;
            const chipsHost = document.getElementById('looseFilteredQuickChips');
            if (chipsHost) {
                chipsHost.innerHTML = filtered.slice(0, 18).map(p => {
                    const r = Number(p.ratePerKg || 0) > 0 ? p.ratePerKg : p.sell;
                    return `<button type="button" onclick="pickLooseProductChip('${String(p.id)}')" class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-emerald-500/25 border border-white/10 text-[10.5px] font-bold text-white whitespace-nowrap">${admEscHtml(p.name)} <span class="text-emerald-300">₹${r}</span></button>`;
                }).join('') || '<span class="text-[10px] text-slate-400">No items in this category.</span>';
            }
        }
        function quickGramPreset(g) { document.getElementById('looseGrams').value = g; calcLooseFromGrams(); }
        function calcLooseFromGrams() { const pid = String(document.getElementById('looseProductSelect')?.value || ''); const p = (currentUser.products || []).find(x => String(x.id) === pid), g = Number(document.getElementById('looseGrams')?.value || 0); if (p && g > 0) document.getElementById('looseRupees').value = Math.round((g / 1000) * p.sell); }
        function calcLooseFromRupees() { const pid = String(document.getElementById('looseProductSelect')?.value || ''); const p = (currentUser.products || []).find(x => String(x.id) === pid), r = Number(document.getElementById('looseRupees')?.value || 0); if (p && r > 0 && p.sell > 0) document.getElementById('looseGrams').value = Math.round((r / p.sell) * 1000); }
        function addLooseToCart() { const pid = String(document.getElementById('looseProductSelect')?.value || ''); const p = (currentUser.products || []).find(x => String(x.id) === pid), g = Number(document.getElementById('looseGrams')?.value || 0), r = Number(document.getElementById('looseRupees')?.value || 0); if (!p || !g || !r) return; currentUser.cart = currentUser.cart || []; window.vbkMergeOrPushCartItem(currentUser.cart, { productId: p.id, name: `${p.name} (${g}g)`, qty: Number((g / 1000).toFixed(3)), price: p.sell, buy: p.buy || 0, customSubtotal: r, isLooseWeight: true, _baseProductName: p.name }); document.getElementById('looseGrams').value = ''; document.getElementById('looseRupees').value = ''; saveUser(); renderAll(); }
        window.vbkMergeOrPushCartItem = function (cart, entry) {
            if (!Array.isArray(cart) || !entry) return null;
            const pidStr = entry.productId != null ? String(entry.productId) : '';
            const stripParen = (s) => String(s || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
            const normName = (s) => stripParen(s).toLowerCase().replace(/\s+/g, ' ').trim();
            const baseProdName = String(entry._baseProductName || stripParen(entry.name) || entry.name || 'Item').trim();
            const baseNorm = baseProdName.toLowerCase().replace(/\s+/g, ' ').trim();
            const maxStock = Number(entry._maxStock || 0);
            const isSyntheticPid = !pidStr || pidStr.startsWith('LOOSE-') || pidStr.startsWith('VOICE-CUSTOM-') || pidStr.startsWith('PHOTO-CUSTOM-') || pidStr.startsWith('DISC-') || pidStr.startsWith('BAG-');
            const isDiscountOrBag = pidStr.startsWith('DISC-') || pidStr.startsWith('BAG-');

            let existing = null;
            if (!isDiscountOrBag) {
                if (!entry.isOverridePrice && !isSyntheticPid) {
                    existing = cart.find(c => String(c.productId) === pidStr && !c.isOverridePrice && Boolean(c.isLooseWeight) === Boolean(entry.isLooseWeight));
                }
                if (!existing && !entry.isOverridePrice && baseNorm.length >= 2) {
                    existing = cart.find(c => {
                        const cPid = String(c.productId || '');
                        if (cPid.startsWith('DISC-') || cPid.startsWith('BAG-') || c.isOverridePrice) return false;
                        if (Boolean(c.isLooseWeight) !== Boolean(entry.isLooseWeight)) return false;
                        return normName(c.name) === baseNorm;
                    });
                }
                if (!existing && entry.isOverridePrice) {
                    const targetLow = String(entry.name || '').trim().toLowerCase();
                    existing = cart.find(c =>
                        Boolean(c.isOverridePrice)
                        && (
                            (!isSyntheticPid && String(c.productId) === pidStr && Number(c.price || 0) === Number(entry.price || 0))
                            || (normName(c.name) === baseNorm && Number(c.price || 0) === Number(entry.price || 0))
                            || (String(c.name || '').trim().toLowerCase() === targetLow && Number(c.price || 0) === Number(entry.price || 0))
                        )
                    );
                }
            }

            if (existing) {
                const stepQty = Number(entry.qty || 1);
                let nextQty = Number((Number(existing.qty || 0) + stepQty).toFixed(3));
                if (entry._enforceMaxStock && maxStock > 0 && nextQty > maxStock) nextQty = maxStock;
                existing.qty = nextQty;
                if (existing.isLooseWeight || entry.isLooseWeight || (!existing.isOverridePrice && (existing.customSubtotal || entry.customSubtotal))) {
                    const rate = Number(entry.price || existing.price || 0);
                    if (rate > 0) {
                        existing.price = rate;
                        existing.customSubtotal = Math.max(1, Math.round(nextQty * rate));
                        existing.isLooseWeight = true;
                        const _lu = entry._looseUnit || existing._looseUnit || 'g';
                        const wStr = _lu === 'ml' ? (nextQty < 1 ? `${Math.round(nextQty * 1000)}ml` : `${nextQty}L`)
                            : _lu === 'l' ? `${nextQty}L`
                            : (_lu === 'g' || _lu === 'kg') ? (nextQty < 1 ? `${Math.round(nextQty * 1000)}g` : `${nextQty}kg`)
                            : `${nextQty} ${_lu}`;
                        existing._looseUnit = _lu;
                        const catPart = (String(entry.name || existing.name || '').match(/•\s*([^)]+)\)$/) || [])[1];
                        existing.name = catPart ? `${baseProdName} (${wStr} • ${catPart.trim()})` : `${baseProdName} (${wStr})`;
                    }
                } else if (existing.isOverridePrice) {
                    const addSub = Number(entry.customSubtotal || entry.price || 0);
                    existing.customSubtotal = Math.round(Number(existing.customSubtotal || 0) + addSub);
                }
                return existing;
            }

            const cleanEntry = Object.assign({}, entry);
            delete cleanEntry._baseProductName;
            delete cleanEntry._maxStock;
            delete cleanEntry._enforceMaxStock;
            if (entry._enforceMaxStock && maxStock > 0 && Number(cleanEntry.qty || 0) > maxStock) cleanEntry.qty = maxStock;
            cart.push(cleanEntry);
            return cleanEntry;
        };

        window.vbkResolveUiLocale = function () {
            const cands = [
                window.currentUser && window.currentUser.lang,
                window.billingMicLang && window.billingMicLang !== 'auto' ? window.billingMicLang : '',
                window._vbkSelectedUiLang,
                document.documentElement && document.documentElement.lang
            ];
            for (const c of cands) {
                const s = String(c || '').toLowerCase();
                if (!s || s === 'auto' || s === 'tanglish') continue;
                if (s.startsWith('ta')) return 'ta';
                if (s.startsWith('hi')) return 'hi';
                if (s.startsWith('ml')) return 'ml';
                if (s.startsWith('kn')) return 'kn';
                if (s.startsWith('en')) return 'en';
            }
            return 'en';
        };

        window.vbkGetCartStockBadgeHtml = function (it, darkTheme) {
            if (!it || it.isManual || !it.productId || !window.currentUser || !Array.isArray(window.currentUser.products)) return '';
            const pidStr = String(it.productId);
            if (pidStr.startsWith('DISC-') || pidStr.startsWith('BAG-') || pidStr.startsWith('LOOSE-') || pidStr.startsWith('OV-')) return '';
            const prod = window.currentUser.products.find(x => String(x.id) === pidStr);
            if (!prod) return '';
            const stk = Number(prod.stock || 0);
            const inCartQty = (window.currentUser.cart || []).filter(c => String(c.productId) === pidStr).reduce((s, c) => s + Number(c.qty || 0), 0);
            const isEmpty = stk <= 0;
            const isShort = !isEmpty && (inCartQty > stk || stk <= 5);
            if (!isEmpty && !isShort) return '';
            const loc = window.vbkResolveUiLocale();
            const unit = typeof getProductUnit === 'function' ? getProductUnit(prod) : (prod.unit || 'pcs');
            const stkTxt = `${stk}${unit === 'kg' ? 'kg' : unit === 'l' ? 'L' : ''}`;
            const L = {
                en: { empty: '🔴 Stock Empty (0 left)', low: `🔴 Stock Low (Only ${stkTxt} left)` },
                ta: { empty: '🔴 ஸ்டாக் காலி (0)', low: `🔴 ஸ்டாக் குறைவு (${stkTxt} மட்டுமே)` },
                hi: { empty: '🔴 स्टॉक खाली (0)', low: `🔴 स्टॉक कम (${stkTxt} बचा)` },
                ml: { empty: '🔴 സ്റ്റോക്ക് കാലി (0)', low: `🔴 സ്റ്റോക്ക് കുറവ് (${stkTxt} മാത്രം)` },
                kn: { empty: '🔴 ಸ್ಟಾಕ್ ಖಾಲಿ (0)', low: `🔴 ಸ್ಟಾಕ್ ಕಡಿಮೆ (${stkTxt} ಮಾತ್ರ)` }
            }[loc] || { empty: '🔴 Stock Empty (0 left)', low: `🔴 Stock Low (Only ${stkTxt} left)` };
            const msg = isEmpty ? L.empty : L.low;
            const cls = darkTheme
                ? 'bg-rose-500/25 border-rose-400/70 text-rose-200'
                : 'bg-rose-600/15 border-rose-500/60 text-rose-500';
            return `<span class="vbk-cart-stock-red-mark inline-flex items-center gap-0.5 mt-0.5 px-1 py-px rounded-full border text-[10px] font-bold leading-none ${cls}">${msg}</span>`;
        };

        window.vbkToggleCartOverrideBox = function (cartKey) {
            const box = document.getElementById(`vbkOverrideBox_${cartKey}`);
            if (!box) return;
            if (!box.classList.contains('hidden')) {
                box.classList.add('hidden');
                box.innerHTML = '';
                return;
            }
            box.innerHTML = `
                <div class="flex items-center justify-between gap-2">
                    <span class="text-[10.5px] font-black uppercase tracking-wider text-amber-200">➕ Add Override Item (Unlisted / Custom)</span>
                    <button type="button" onclick="vbkToggleCartOverrideBox('${cartKey}')" class="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-bold">✕</button>
                </div>
                <div class="grid grid-cols-12 gap-1.5 text-xs">
                    <input id="vbkOvName_${cartKey}" type="text" placeholder="Product Name *" class="col-span-5 px-2.5 py-1.5 rounded-xl bg-black/55 border border-white/20 text-white placeholder-slate-400 font-bold outline-none focus:border-amber-300" />
                    <input id="vbkOvQty_${cartKey}" type="number" step="any" min="0.01" value="1" placeholder="Qty" class="col-span-3 px-2 py-1.5 rounded-xl bg-black/55 border border-white/20 text-white text-center font-black outline-none" />
                    <input id="vbkOvPrice_${cartKey}" type="number" step="any" min="0" placeholder="Rate ₹ *" class="col-span-4 px-2 py-1.5 rounded-xl bg-black/55 border border-amber-300/45 text-amber-200 placeholder-amber-200/60 font-black outline-none" />
                </div>
                <button type="button" onclick="vbkSubmitCartOverride('${cartKey}')" class="w-full py-2 rounded-xl bg-gradient-to-r from-amber-300 to-emerald-400 text-slate-950 font-black text-xs shadow active:scale-[0.99] transition">✓ Add Override to Bill Cart</button>
            `;
            box.classList.remove('hidden');
            setTimeout(() => { try { document.getElementById(`vbkOvName_${cartKey}`)?.focus(); } catch (_) { } }, 40);
        };

        window.vbkSubmitCartOverride = function (cartKey) {
            if (!window.currentUser) return;
            const nameEl = document.getElementById(`vbkOvName_${cartKey}`);
            const qtyEl = document.getElementById(`vbkOvQty_${cartKey}`);
            const priceEl = document.getElementById(`vbkOvPrice_${cartKey}`);
            const name = String(nameEl?.value || '').trim();
            const qty = Math.max(0.01, Number(qtyEl?.value || 1) || 1);
            const rate = Number(priceEl?.value);
            if (!name) return alert('Enter product name for Override.');
            if (!Number.isFinite(rate) || rate < 0 || priceEl?.value === '') return alert('Enter rate ₹ for Override.');
            currentUser.cart = currentUser.cart || [];
            const sub = Math.max(0, Math.round(qty * rate));
            window.vbkMergeOrPushCartItem(currentUser.cart, {
                productId: 'OV-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
                name,
                qty: Number(qty.toFixed(3)),
                price: rate,
                buy: 0,
                customSubtotal: sub,
                isManual: true,
                isOverridePrice: true,
                _baseProductName: name
            });
            const box = document.getElementById(`vbkOverrideBox_${cartKey}`);
            if (box) { box.classList.add('hidden'); box.innerHTML = ''; }
            saveUser();
            renderAll();
            if (typeof window.renderFsBillCart === 'function') window.renderFsBillCart();
            if (typeof window.renderFsAiCartV62 === 'function') window.renderFsAiCartV62();
            if (typeof window.playQuickAddBeep === 'function') window.playQuickAddBeep();
        };
        function addToCart(pid, qty = 1) {
            const p = currentUser.products.find(x => String(x.id) === String(pid));
            if (!p) return;
            currentUser.cart = currentUser.cart || [];
            const qNum = Number(qty || 1);
            const curInCart = currentUser.cart.filter(c => String(c.productId) === String(p.id)).reduce((s, c) => s + Number(c.qty || 0), 0);
            const stk = Number(p.stock || 0);
            if ((stk <= 0 || (curInCart + qNum) > stk) && typeof window.showVoiceStockRefillAlert === 'function') {
                window.showVoiceStockRefillAlert(p, curInCart + qNum);
            }
            window.vbkMergeOrPushCartItem(currentUser.cart, {
                productId: p.id,
                name: p.name,
                qty: qNum,
                price: Number(p.sell || 0),
                buy: Number(p.buy || 0),
                _baseProductName: p.name
            });
            saveUser();
            renderAll();
        }
        function updateCartQty(i, d) {
            const it = currentUser.cart && currentUser.cart[i];
            if (!it) return;
            const prevQty = Number(it.qty || 1);
            const nextQty = Number((prevQty + d).toFixed(3));
            if (nextQty <= 0) {
                currentUser.cart.splice(i, 1);
            } else {
                it.qty = nextQty;
                if (!it.isOverridePrice && (it.isLooseWeight || it.customSubtotal) && Number(it.price || 0) > 0) {
                    it.customSubtotal = Math.max(1, Math.round(nextQty * Number(it.price)));
                    const baseName = String(it.name || '').replace(/\s*\([^)]*\)\s*$/, '').trim() || it.name;
                    const wStr = nextQty < 1 ? `${Math.round(nextQty * 1000)}g` : `${nextQty}kg`;
                    const catPart = (String(it.name || '').match(/•\s*([^)]+)\)$/) || [])[1];
                    it.name = catPart ? `${baseName} (${wStr} • ${catPart.trim()})` : `${baseName} (${wStr})`;
                } else if (it.isOverridePrice && prevQty > 0 && it.customSubtotal) {
                    it.customSubtotal = Math.max(1, Math.round((Number(it.customSubtotal) / prevQty) * nextQty));
                }
            }
            saveUser(); renderAll();
        }
        function adjustExtraCharge(d) { currentUser.extraCharge = Math.max(0, (currentUser.extraCharge || 0) + d); saveUser(); renderAll(); }
        function setCustomExtraCharge() {
            const val = Number(document.getElementById('customExtraAmt').value);
            if (isNaN(val) || val < 0) return;
            currentUser.extraCharge = Math.round(val);
            document.getElementById('customExtraAmt').value = '';
            saveUser();
            renderAll();
        }
        function setCartItemExactQty(i, rawVal) {
            const it = currentUser && currentUser.cart && currentUser.cart[i];
            if (!it) return;
            const nextQty = Number(parseFloat(rawVal));
            if (!Number.isFinite(nextQty)) { renderCart(); return; }
            if (nextQty <= 0) {
                currentUser.cart.splice(i, 1);
            } else {
                const prevQty = Number(it.qty || 1);
                const cleanQ = Number(nextQty.toFixed(3));
                it.qty = cleanQ;
                if (!it.isOverridePrice && (it.isLooseWeight || it.customSubtotal) && Number(it.price || 0) > 0) {
                    it.customSubtotal = Math.max(1, Math.round(cleanQ * Number(it.price)));
                    const baseName = String(it.name || '').replace(/\s*\([^)]*\)\s*$/, '').trim() || it.name;
                    const wStr = cleanQ < 1 ? `${Math.round(cleanQ * 1000)}g` : `${cleanQ}kg`;
                    const catPart = (String(it.name || '').match(/•\s*([^)]+)\)$/) || [])[1];
                    it.name = catPart ? `${baseName} (${wStr} • ${catPart.trim()})` : `${baseName} (${wStr})`;
                } else if (it.isOverridePrice && prevQty > 0 && it.customSubtotal) {
                    it.customSubtotal = Math.max(1, Math.round((Number(it.customSubtotal) / prevQty) * cleanQ));
                }
            }
            saveUser(); renderAll();
            if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
        }
        window.setCartItemExactQty = setCartItemExactQty;

        function getCartTotal() { return currentUser.cart.reduce((s, it) => s + (it.customSubtotal ? it.customSubtotal : Math.round(it.qty * it.price)), currentUser.extraCharge || 0); }
        function renderCart() { const extra = currentUser.extraCharge || 0; document.getElementById('extraChargeVal').textContent = `+₹${extra}`; document.getElementById('cartItemsList').innerHTML = currentUser.cart.length ? currentUser.cart.map((it, idx) => { const sub = it.customSubtotal ? it.customSubtotal : Math.round(it.qty * it.price); const metaStr = it.isOverridePrice ? `Custom Rate • Qty ${it.qty}` : (it.customSubtotal ? `₹${it.price}/kg × ${it.qty}` : `₹${it.price} × ${it.qty}`); const stkRedMark = typeof window.vbkGetCartStockBadgeHtml === 'function' ? window.vbkGetCartStockBadgeHtml(it, false) : ''; return `<div class="py-2 flex items-center justify-between gap-2 text-xs"><div class="min-w-0 flex-1"><div class="font-bold truncate">${admEscHtml(it.name)}</div><div class="text-slate-400">${metaStr}</div>${stkRedMark}</div><div class="flex items-center gap-1 shrink-0"><button type="button" onclick="updateCartQty(${idx},-1)" class="w-6 h-6 rounded bg-slate-100 font-bold">-</button><input type="number" step="any" min="0" value="${it.qty}" onchange="setCartItemExactQty(${idx}, this.value)" aria-label="Cart Quantity" class="w-12 px-1 py-0.5 rounded border border-slate-300 bg-white text-slate-900 font-extrabold text-center text-[11px]" /><button type="button" onclick="updateCartQty(${idx},1)" class="w-6 h-6 rounded bg-slate-100 font-bold">+</button></div><div class="font-extrabold w-12 text-right shrink-0">₹${sub}</div></div>`; }).join('') : `<div class="py-5 text-center text-xs text-slate-400">Cart is empty.</div>`; document.getElementById('cartTotalDisplay').textContent = `₹${getCartTotal()}`; }
        function holdCurrentBill() { if (!currentUser.cart.length) return; currentUser.heldBills.push({ cart: JSON.parse(JSON.stringify(currentUser.cart)), extraCharge: currentUser.extraCharge || 0 }); currentUser.cart = []; currentUser.extraCharge = 0; saveUser(); renderAll(); }
        function recallHeldBill() { if (!currentUser.heldBills.length) return; const l = currentUser.heldBills.pop(); currentUser.cart = l.cart; currentUser.extraCharge = l.extraCharge; saveUser(); renderAll(); }
        function clearCart() { currentUser.cart = []; currentUser.extraCharge = 0; saveUser(); renderAll(); }
        function vbkNextBillId() {
            if (!currentUser) return 'BILL-' + Date.now();
            const existingMax = (Array.isArray(currentUser.sales) ? currentUser.sales : [])
                .concat(Array.isArray(currentUser.cancelledBills) ? currentUser.cancelledBills : [])
                .reduce((mx, s) => {
                    const m = String(s && s.id || '').match(/^BILL-(\d+)$/i);
                    return m ? Math.max(mx, Number(m[1])) : mx;
                }, 0);
            const seq = Math.max(Number(currentUser.nextBillSeq || 0), existingMax) + 1;
            currentUser.nextBillSeq = seq;
            return 'BILL-' + seq;
        }
        window.vbkNextBillId = vbkNextBillId;

        function checkoutBill(mode) {
            if (!currentUser.cart.length) return alert('Cart is empty'); const extra = currentUser.extraCharge || 0; let itemsSub = 0, costSub = 0; const recItems = JSON.parse(JSON.stringify(currentUser.cart)); const _soldProds181 = []; currentUser.cart.forEach((it, i) => { const sub = it.customSubtotal ? it.customSubtotal : Math.round(it.qty * it.price); itemsSub += sub; costSub += Math.round(it.qty * (it.buy || 0)); const p = currentUser.products.find(x => String(x.id) === String(it.productId)); if (p) { const beforeS = Number(p.stock || 0); const afterS = Math.max(0, Number((beforeS - it.qty).toFixed(3))); p.stock = afterS; p.updatedAt = window.__v179FreshStamp ? window.__v179FreshStamp() : new Date().toISOString(); p._localDirty = true; _soldProds181.push(p); recItems[i]._stockDeducted = Number((beforeS - afterS).toFixed(3)); } if (i === recItems.length - 1 && extra > 0) recItems[i].customSubtotal = sub + extra; }); const finalTotal = itemsSub + extra; const sale = { id: vbkNextBillId(), total: finalTotal, profit: finalTotal - costSub, extra, ts: Date.now(), mode, status: 'PAID', time: new Date().toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }), items: recItems }; window.vbkVtTag(sale); window._vbkActiveReceiptSaleId = sale.id; lastGeneratedSaleObj = sale; window.lastGeneratedSaleObj = sale; currentUser.sales.unshift(sale); if(window.__v76EnqueueBill)window.__v76EnqueueBill(sale); currentUser.cart = []; currentUser.extraCharge = 0; saveUser(); if (window.vbkUpsertProductsDirect && _soldProds181.length) window.vbkUpsertProductsDirect(_soldProds181); if (window.vbkSupabaseSync) window.vbkSupabaseSync.flushUserSync(); document.getElementById('recShopName').textContent = currentUser.shopName; document.getElementById('recDate').textContent = `${sale.id} • ${sale.time}`; document.getElementById('recItems').innerHTML = sale.items.map(i => {
                const qtyLbl = (i.qty < 1 && i.qty > 0) ? `${Math.round(i.qty * 1000)}g` : `${i.qty}`;
                const amt = i.customSubtotal ? i.customSubtotal : Math.round(i.qty * i.price);
                return `<div class="grid grid-cols-12 items-center py-0.5"><span class="col-span-6 font-bold text-slate-900">${admEscHtml(i.name)}</span><span class="col-span-3 text-center text-slate-600 font-semibold">${qtyLbl}</span><span class="col-span-3 text-right font-extrabold text-slate-900">₹${amt}</span></div>`;
            }).join(''); document.getElementById('recTotal').textContent = `₹${sale.total}`; document.getElementById('recPayMode').textContent = `Mode: ${sale.mode}`; if (typeof window.vbkShowPaySuccessAnimation === 'function') window.vbkShowPaySuccessAnimation(sale.total, sale.mode, sale.id); document.getElementById('receiptModal').classList.remove('hidden'); renderAll();
        }
        function closeReceiptModal() { document.getElementById('receiptModal').classList.add('hidden'); }
        function getStockBuckets() {
            const now = new Date(); now.setHours(0, 0, 0, 0);
            const todayMs = now.getTime();
            const weekMs = todayMs - 6 * 86400000;
            const monthMs = todayMs - 29 * 86400000;
            const soon = new Date(todayMs + 30 * 86400000);
            const all = (currentUser && currentUser.products) || [];
            const sales = (currentUser && Array.isArray(currentUser.sales)) ? currentUser.sales : [];
            const soldToday = new Map(), soldWeek = new Map(), soldMonth = new Map();
            const bump = (map, pid, nameKey, qty) => {
                if (pid) map.set('id:' + pid, (map.get('id:' + pid) || 0) + qty);
                if (nameKey) map.set('nm:' + nameKey, (map.get('nm:' + nameKey) || 0) + qty);
            };
            sales.forEach(s => {
                const ts = Number(s && s.ts ? s.ts : 0) || (s && s.date ? new Date(s.date).getTime() : 0) || Date.now();
                (s.items || []).forEach(it => {
                    const qty = Math.max(0, Number(it.qty || 0));
                    if (!qty) return;
                    const pid = it.productId ? String(it.productId) : '';
                    const nm = String(it.name || '').trim().toLowerCase();
                    if (ts >= monthMs) bump(soldMonth, pid, nm, qty);
                    if (ts >= weekMs) bump(soldWeek, pid, nm, qty);
                    if (ts >= todayMs) bump(soldToday, pid, nm, qty);
                });
            });
            const scoreOf = (map, p) => (map.get('id:' + String(p.id)) || map.get('nm:' + String(p.name || '').trim().toLowerCase()) || 0);
            const rankFrom = (map) => all.map(p => ({ p, q: scoreOf(map, p) })).filter(x => x.q > 0).sort((a, b) => b.q - a.q).map(x => { try { x.p._tmpSoldQty = Number(x.q.toFixed(2)); } catch (_) { } return x.p; });
            return {
                all,
                top_today: rankFrom(soldToday),
                top_week: rankFrom(soldWeek),
                top_month: rankFrom(soldMonth),
                low: all.filter(p => window.vbkStockInCategory ? window.vbkStockInCategory(p, 'low') : (Number(p.stock) > 0 && Number(p.stock) < 10)),
                empty: all.filter(p => window.vbkStockInCategory ? window.vbkStockInCategory(p, 'empty') : Number(p.stock) <= 0),
                high: all.filter(p => window.vbkStockInCategory ? window.vbkStockInCategory(p, 'high') : Number(p.stock) >= 100),
                healthy: all.filter(p => window.vbkStockInCategory ? window.vbkStockInCategory(p, 'healthy') : Number(p.stock) >= 10),
                available: all.filter(p => window.vbkStockInCategory ? window.vbkStockInCategory(p, 'available') : Number(p.stock) > 0),
                expiring: all.filter(p => window.vbkStockInCategory ? window.vbkStockInCategory(p, 'expiring') : (p.expiry && new Date(p.expiry) >= now && new Date(p.expiry) <= soon)),
                expired: all.filter(p => window.vbkStockInCategory ? window.vbkStockInCategory(p, 'expired') : (p.expiry && new Date(p.expiry) < now))
            };
        }
        function setSimpleStockFilter(f) {
            simpleStockFilter = f || 'all';
            renderSimpleAllStocks();
        }
        function deleteStockProduct(pid) {
            if (!currentUser || !Array.isArray(currentUser.products)) return;
            const p = currentUser.products.find(x => String(x.id) === String(pid));
            if (!p) return;
            if (!confirm(`Remove "${p.name}" from stocks?`)) return;
            const sid = String(pid);
            const _delTsP = Math.max(Date.now(), window.__v179MaxProdTs ? window.__v179MaxProdTs([p]) + 2000 : 0);
            // Optimistic UI & local delta cache purge immediately (zero hang!)
            currentUser.products = currentUser.products.filter(x => String(x.id) !== sid);
            currentUser.cart = (currentUser.cart || []).filter(c => String(c.productId) !== sid);
            try {
                document.querySelectorAll('[data-v118-id="' + sid.replace(/"/g, '') + '"]').forEach(function(el){ el.remove(); });
            } catch (_) {}
            if (window.__v182DeltaCachePurge && currentUser.uniqueId) {
                window.__v182DeltaCachePurge(currentUser.supabaseUserId || '', currentUser.uniqueId, [sid]);
            }
            if (window.vbkMarkStockTombstones) window.vbkMarkStockTombstones([sid], 0);
            if (window.__v156Tomb) window.__v156Tomb[sid] = _delTsP;
            if (currentUser.stockTombstones) currentUser.stockTombstones[sid] = _delTsP;
            if (window.__v179AbortAllQueues) window.__v179AbortAllQueues(currentUser.uniqueId, [sid]);
            if (window.__v153SyncExactCount) window.__v153SyncExactCount(currentUser.products.length);
            saveUser();
            if (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.deleteInventoryItem === 'function') {
                Promise.resolve(window.vbkSupabaseSync.deleteInventoryItem(pid)).then(function(res){
                    if (!res || !res.ok) {
                        alert('Cloud delete failed — product may reappear after refresh. Check internet and try again.');
                    }
                    /* Keep pendingDeleted + tombstone: clearing them lets canonical
                       caches (v137) resurrect the product and re-upload it. */
                }).catch(function(err){ console.warn('[v182 delete]', err); alert('Cloud delete failed — product may reappear after refresh.'); });
            }
            try { if (typeof renderCart === 'function') renderCart(); } catch (_) {}
            try { window.dispatchEvent(new Event('vbk:products-updated')); } catch (_) {}
            try { if (typeof renderProStocks === 'function') renderProStocks(); } catch (_) {}
        }
        function renderLowStockB2bInlineBadge(p) {
            try {
                if (typeof findSingleB2BMatchForStock !== 'function') return '';
                const hit = findSingleB2BMatchForStock(p);
                if (!hit) return '';
                const safePostId = admEscHtml(String(hit.id));
                const safeSrc = admEscHtml(String(hit._src || 'VBK Wholesale'));
                return `<div class="mt-2 pt-2 border-t border-amber-200/80 flex flex-wrap items-center justify-between gap-2 bg-amber-50/90 px-2.5 py-1.5 rounded-xl">
                  <span class="text-[10.5px] font-extrabold text-amber-900 truncate">🔥 Match: <b>${admEscHtml(hit.name)}</b> (₹${Number(hit.price || 0).toLocaleString('en-IN')})</span>
                  <button type="button" onclick="jumpToB2BReorder('${safePostId}', '${safeSrc}')" class="px-2.5 py-1 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-[10px] shadow-sm active:scale-95 transition shrink-0">Available in B2B Market — Reorder Now</button>
                </div>`;
            } catch (_) { return ''; }
        }
        function renderSimpleAllStocks() {
            const qEl = document.getElementById('simStockSearch');
            const q = (qEl ? qEl.value : '').toLowerCase().trim();
            const b = getStockBuckets();
            // V135: Stock Update-la kudutha category mattum filter-la varum.
            const catSel = document.getElementById('simStockCatFilter');
            let catFilter = '';
            if (catSel) {
                const prev = catSel.value || '';
                const catCounts = {};
                (b.all || []).forEach(p => { const c = window.vbkExplicitStockCategory ? window.vbkExplicitStockCategory(p) : (String(p.category || '').trim() || 'General'); catCounts[c] = (catCounts[c] || 0) + 1; });
                const cats = Object.keys(catCounts).sort((a, b2) => a.localeCompare(b2));
                catSel.innerHTML = '<option value="">All Categories (' + (b.all || []).length + ')</option>' + cats.map(c => `<option value="${String(c).replace(/"/g, '&quot;')}">${c} (${catCounts[c]})</option>`).join('');
                catSel.value = (prev && cats.includes(prev)) ? prev : '';
                catFilter = catSel.value || '';
            }
            // Update live counts & active highlight on all 9 filter pills
            const styles = {
                all: ['bg-slate-900 text-white border-slate-900', 'bg-slate-100 text-slate-700 border-slate-200'],
                top_today: ['bg-orange-500 text-white border-orange-500', 'bg-orange-100 text-orange-900 border-orange-200'],
                top_week: ['bg-sky-600 text-white border-sky-600', 'bg-sky-100 text-sky-900 border-sky-200'],
                top_month: ['bg-indigo-600 text-white border-indigo-600', 'bg-indigo-100 text-indigo-900 border-indigo-200'],
                low: ['bg-amber-500 text-slate-950 border-amber-500', 'bg-amber-100 text-amber-900 border-amber-200'],
                empty: ['bg-rose-600 text-white border-rose-600', 'bg-rose-100 text-rose-900 border-rose-200'],
                expiring: ['bg-purple-600 text-white border-purple-600', 'bg-purple-100 text-purple-900 border-purple-200'],
                expired: ['bg-slate-700 text-white border-slate-700', 'bg-slate-200 text-slate-800 border-slate-300'],
                high: ['bg-emerald-600 text-white border-emerald-600', 'bg-emerald-100 text-emerald-900 border-emerald-200']
            };
            Object.keys(styles).forEach(k => {
                const cntEl = document.getElementById('simStkCnt_' + k);
                if (cntEl) cntEl.textContent = String((b[k] || []).length);
                const btnEl = document.getElementById('simStkBtn_' + k);
                if (btnEl) {
                    const active = simpleStockFilter === k;
                    btnEl.className = `px-2 py-2 rounded-xl border transition flex items-center justify-center gap-1 whitespace-nowrap ${active ? styles[k][0] + ' ring-2 ring-amber-400/50 shadow-sm' : styles[k][1]}`;
                }
            });
            let arr = b[simpleStockFilter] || b.all;
            if (catFilter) {
                arr = arr.filter(p => (typeof window.inferStockCategoryV59 === 'function' ? window.inferStockCategoryV59(p) : (p.category || 'General')) === catFilter);
            }
            if (q) arr = window.vbkRankSearchResults(arr.filter(p => String(p.name || '').toLowerCase().includes(q) || String(p.serialNo || '').toLowerCase().includes(q) || String(p.barcode || '').toLowerCase().includes(q) || String(p.category || '').toLowerCase().includes(q)), q);
            const host = document.getElementById('simpleAllStocksList');
            if (host) {
                const _simCap = arr.length > 120 ? arr.slice(0, 120) : arr;
                host.innerHTML = _simCap.length ? (_simCap.map(p => {
                    const u = getProductUnit(p);
                    const uLbl = u === 'kg' ? '/kg' : u === 'l' ? '/L' : '/pc';
                    const catLbl = typeof window.inferStockCategoryV59 === 'function' ? window.inferStockCategoryV59(p) : (p.category || 'General');
                    const b2bInline = renderLowStockB2bInlineBadge(p);
                    const safePid = String(p.id).replace(/'/g, "\\'");
                    const snClean = String(p.serialNo || '').replace(/\|\|BC:[\s\S]*$/, '').trim();
                    return `<div class="p-3 rounded-2xl border ${b2bInline ? 'border-amber-300' : 'border-slate-200'} bg-gradient-to-br from-white to-slate-50 text-xs shadow-sm flex flex-col justify-between"><div class="flex items-center justify-between gap-2"><div class="flex items-center gap-2.5 min-w-0"><img src="${vbkSafeUrl(getProductImageSrc(p))}" alt="" class="w-10 h-10 rounded-xl object-cover shrink-0 border border-slate-200" /><div class="min-w-0"><div class="font-bold truncate">${admEscHtml(p.name)} ${snClean ? `<span class="text-[9px] px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 font-mono">#${admEscHtml(snClean)}</span>` : ''}</div><div class="text-[10.5px] text-slate-500 truncate">${admEscHtml(catLbl)} • ₹${p.sell}${uLbl} ${p.expiry ? '• Exp ' + admEscHtml(p.expiry) : ''}</div></div></div><div class="flex items-center gap-1 shrink-0"><span class="px-2 py-0.5 rounded-full font-bold text-[10px] bg-slate-200">${formatStockBadge(p.stock, u)}</span>${(document.body.classList.contains('v2-role-cashier')||document.body.classList.contains('vbk-cashier-mode')) ? '' : '<label title="Change Photo" class="px-2 py-1 rounded-lg bg-indigo-100 text-indigo-800 font-bold text-[10px] cursor-pointer">📷<input type="file" accept="image/*" onchange="uploadProductImageForExisting(\'' + safePid + '\', event)" class="hidden" /></label><button type="button" onclick="deleteStockProduct(\'' + safePid + '\')" title="Remove Stock" class="px-2 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 font-extrabold text-[10px] active:scale-95 transition">✕</button>'}</div></div>${b2bInline}</div>`;
                }).join('') + (arr.length > 120 ? `<div class="col-span-full py-2.5 text-center text-[11px] font-bold text-slate-500">Showing 120 of ${arr.length.toLocaleString('en-IN')} items — use Search to narrow down</div>` : '')) : `<div class="col-span-full py-6 text-center text-xs text-slate-400">No items match this filter.</div>`;
            }
            if (typeof window.renderSimB2bComparePanel === 'function') window.renderSimB2bComparePanel();
        }
        function vbkGetSaleTs(s) {
            if (!s) return 0;
            const n = Number(s.ts || 0);
            if (Number.isFinite(n) && n > 1000000000000) return n;
            if (s.date) { const d = new Date(s.date).getTime(); if (Number.isFinite(d) && d > 0) return d; }
            if (typeof s.id === 'string') { const m = s.id.match(/(\d{13})/); if (m) return Number(m[1]); }
            return 0;
        }
        function vbkIsTodaySale(s) {
            const now = new Date(); now.setHours(0, 0, 0, 0);
            const t = vbkGetSaleTs(s);
            return t >= now.getTime();
        }
        function vbkBuildOnlineCashSplit(salesArr) {
            const out = {
                online: { sales: 0, profit: 0, count: 0 },
                cash: { sales: 0, profit: 0, count: 0 },
                kadan: { sales: 0, profit: 0, count: 0 }
            };
            (salesArr || []).forEach(s => {
                const mode = String(s.mode || 'Cash').trim();
                const tot = Number(s.total || 0);
                const pft = Number(s.profit || 0);
                const key = /upi|gpay|phonepe|paytm|whatsapp|online|card|bank|razor/i.test(mode)
                    ? 'online'
                    : (/kadan|credit|due/i.test(mode) ? 'kadan' : 'cash');
                out[key].sales += tot;
                out[key].profit += pft;
                out[key].count += 1;
            });
            return out;
        }
        function vbkRenderOnlineCashCardsHtml(split) {
            const card = (icon, title, d, cls, acc) => `<div class="rounded-2xl ${cls} p-3 flex flex-col gap-1 border">
                <div class="flex items-center justify-between text-[10.5px] font-black ${acc}"><span>${icon} ${title}</span><span>${d.count} bill${d.count === 1 ? '' : 's'}</span></div>
                <div class="text-base font-black" style="color:#0f172a">₹${Math.round(d.sales).toLocaleString('en-IN')}</div>
                <div class="text-[10.5px] font-extrabold ${d.profit < 0 ? 'text-rose-700' : 'text-emerald-700'}">Profit: ${d.profit < 0 ? '-' : '+'}₹${Math.abs(Math.round(d.profit)).toLocaleString('en-IN')}</div>
            </div>`;
            return card('📱', 'Online (UPI/Card)', split.online, 'bg-sky-50 border-sky-200', 'text-sky-800')
                + card('💵', 'Cash', split.cash, 'bg-emerald-50 border-emerald-200', 'text-emerald-800')
                + card('📒', 'Credit', split.kadan, 'bg-amber-50 border-amber-200', 'text-amber-800');
        }
        function renderSimpleProfit() {
            const extra = (currentUser && currentUser.extraCharge) || 0;
            const cart = (currentUser && Array.isArray(currentUser.cart)) ? currentUser.cart : [];
            const sales = (currentUser && Array.isArray(currentUser.sales)) ? currentUser.sales : [];
            let totPft = extra;
            const brkEl = document.getElementById('liveCartProfitBreakdown');
            if (brkEl) {
                brkEl.innerHTML = cart.length ? cart.map(it => {
                    const sellSub = it.customSubtotal ? it.customSubtotal : Math.round(it.qty * it.price);
                    const buySub = Math.round(it.qty * (it.buy || 0));
                    const pft = sellSub - buySub;
                    totPft += pft;
                    return `<div class="py-2 flex justify-between"><span><b>${admEscHtml(it.name)}</b> (₹${buySub} → ₹${sellSub})</span><span class="font-extrabold ${pft < 0 ? 'text-rose-700' : 'text-emerald-700'}">${pft < 0 ? '-' : '+'}₹${Math.abs(pft)}</span></div>`;
                }).join('') : `<div class="py-4 text-center text-slate-400">Add items to cart to view profit.</div>`;
            }
            const totEl = document.getElementById('liveCartProfitTotal');
            if (totEl) totEl.textContent = `₹${totPft}`;

            // STRICT 24-HOUR TODAY ONLY — ZERO fallback to old sales!
            const todaySalesArr = sales.filter(vbkIsTodaySale);
            const tSales = todaySalesArr.reduce((a, x) => a + Number(x.total || 0), 0);
            const tProfit = todaySalesArr.reduce((a, x) => a + Number(x.profit || 0), 0);
            const marginPct = tSales > 0 ? Math.round((tProfit / tSales) * 100) : 0;

            const dLbl = document.getElementById('simProfitDateLabel');
            if (dLbl) dLbl.textContent = `${new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} • Strictly today (00:00 → Now)`;

            const sSalesEl = document.getElementById('simTodaySales');
            const sPftEl = document.getElementById('simTodayProfit');
            const sMgnEl = document.getElementById('simMarginPct');
            const sCntEl = document.getElementById('simBillsCount');
            const sLogCnt = document.getElementById('simTodayLogCount');
            if (sSalesEl) sSalesEl.textContent = `₹${Math.round(tSales).toLocaleString('en-IN')}`;
            if (sPftEl) sPftEl.textContent = `${tProfit < 0 ? '-' : ''}₹${Math.abs(Math.round(tProfit)).toLocaleString('en-IN')}`;
            if (sMgnEl) sMgnEl.textContent = `${marginPct}%`;
            if (sCntEl) sCntEl.textContent = String(todaySalesArr.length);
            if (sLogCnt) sLogCnt.textContent = `${todaySalesArr.length} Bill${todaySalesArr.length === 1 ? '' : 's'}`;

            const ocEl = document.getElementById('simTodayOnlineCashGrid');
            if (ocEl) ocEl.innerHTML = vbkRenderOnlineCashCardsHtml(vbkBuildOnlineCashSplit(todaySalesArr));

            const logEl = document.getElementById('simCompletedProfitList');
            if (logEl) {
                logEl.innerHTML = todaySalesArr.length
                    ? todaySalesArr.map(s => {
                        const tm = vbkGetSaleTs(s) ? new Date(vbkGetSaleTs(s)).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '';
                        return `<div class="flex justify-between items-center text-slate-300 py-0.5"><span class="truncate">${s.id} • ${admEscHtml(s.mode === 'Kadan' ? 'Credit' : (s.mode || 'Cash'))}${tm ? ' • ' + tm : ''} • ₹${Math.round(Number(s.total || 0))}</span><span class="${Number(s.profit || 0) < 0 ? 'text-rose-400' : 'text-emerald-400'} font-bold shrink-0">${Number(s.profit || 0) < 0 ? '-' : '+'}₹${Math.abs(Math.round(Number(s.profit || 0)))}</span></div>`;
                    }).join('')
                    : `<div class="text-slate-400 text-center py-3">No bills completed today yet. Past bills are safely stored in Advance → History.</div>`;
            }
        }

        let analysisMoreRange = 'day';
        function toggleAnalysisMorePanel() {
            const p = document.getElementById('analysisMorePanel');
            const arr = document.getElementById('analysisMoreArrow');
            if (!p) return;
            const opening = p.classList.contains('hidden');
            p.classList.toggle('hidden', !opening);
            if (arr) arr.textContent = opening ? 'Close ▴' : 'Open ▾';
            if (opening) renderAnalysisMore();
        }
        function setAnalysisMoreRange(r) {
            analysisMoreRange = r;
            ['day', 'week', 'month'].forEach(k => {
                const b = document.getElementById('amRange_' + k);
                if (b) b.className = k === r ? 'px-3 py-1.5 rounded-lg bg-slate-900 text-white shadow' : 'px-3 py-1.5 rounded-lg text-slate-600';
            });
            renderAnalysisMore();
        }
        function renderAnalysisMore() {
            const panel = document.getElementById('analysisMorePanel');
            if (!panel || panel.classList.contains('hidden') || !currentUser) return;
            const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
            const todayMs = todayStart.getTime();
            const cutoffMs = analysisMoreRange === 'day' ? todayMs : (analysisMoreRange === 'week' ? todayMs - 6 * 86400000 : todayMs - 29 * 86400000);
            const salesArr = (currentUser.sales || []).filter(s => vbkGetSaleTs(s) >= cutoffMs);
            const expArr = (currentUser.expenses || []).filter(e => Number(e.ts || e.id || 0) >= cutoffMs);
            const totalSales = salesArr.reduce((a, x) => a + (x.total || 0), 0);
            const totalProfit = salesArr.reduce((a, x) => a + (x.profit || 0), 0);
            const totalExtra = salesArr.reduce((a, x) => a + (x.extra || 0), 0);
            const totalLoss = expArr.reduce((a, x) => a + (x.amt || 0), 0);
            const net = totalProfit - totalLoss;
            const kadanTot = (currentUser.kadan || []).reduce((a, x) => a + (x.amount || 0), 0);

            document.getElementById('amSales').textContent = `₹${totalSales.toLocaleString('en-IN')}`;
            document.getElementById('amProfit').textContent = `₹${totalProfit.toLocaleString('en-IN')}`;
            document.getElementById('amExtra').textContent = `₹${totalExtra.toLocaleString('en-IN')}`;
            document.getElementById('amLoss').textContent = `₹${totalLoss.toLocaleString('en-IN')}`;
            const netEl = document.getElementById('amNet');
            netEl.textContent = `${net < 0 ? '-' : ''}₹${Math.abs(net).toLocaleString('en-IN')}`;
            netEl.className = `text-lg font-black mt-0.5 ${net < 0 ? 'text-rose-600' : 'text-indigo-800'}`;
            document.getElementById('amKadan').textContent = `₹${kadanTot.toLocaleString('en-IN')}`;
            document.getElementById('amChartRangeLabel').textContent = analysisMoreRange === 'day' ? 'Last 24 Hours' : analysisMoreRange === 'week' ? 'Last 7 Days' : 'Last 30 Days';

            // Draw crisp Canvas Bar Chart
            const cvs = document.getElementById('analysisBarCanvas');
            if (cvs) {
                const ctx = cvs.getContext('2d');
                const W = cvs.width, H = cvs.height;
                ctx.clearRect(0, 0, W, H);
                const bars = [
                    { label: 'Sales', val: totalSales, color: '#38bdf8' },
                    { label: 'Profit', val: Math.max(0, totalProfit), color: '#34d399' },
                    { label: 'Extra', val: totalExtra, color: '#fbbf24' },
                    { label: 'Loss/Exp', val: totalLoss, color: '#fb7185' },
                    { label: 'Net', val: Math.max(0, net), color: '#818cf8' }
                ];
                const maxVal = Math.max(100, ...bars.map(b => b.val));
                ctx.strokeStyle = 'rgba(148,163,184,0.18)';
                for (let i = 1; i <= 3; i++) { const y = 24 + i * 38; ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(W - 20, y); ctx.stroke(); }
                bars.forEach((b, idx) => {
                    const bw = 54, gap = (W - 40 - bars.length * bw) / (bars.length + 1);
                    const x = 20 + gap + idx * (bw + gap);
                    const bh = Math.max(6, Math.round((b.val / maxVal) * 125));
                    const y = H - 36 - bh;
                    ctx.fillStyle = b.color;
                    ctx.beginPath(); ctx.roundRect(x, y, bw, bh, 8); ctx.fill();
                    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText('₹' + b.val, x + bw / 2, y - 6);
                    ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 11px sans-serif';
                    ctx.fillText(b.label, x + bw / 2, H - 14);
                });
            }

            // Payment mode split
            const modes = { Cash: 0, UPI: 0, Card: 0, Kadan: 0 };
            salesArr.forEach(s => { modes[s.mode] = (modes[s.mode] || 0) + (s.total || 0); });
            const totM = Math.max(1, Object.values(modes).reduce((a, b) => a + b, 0));
            document.getElementById('amPaySplit').innerHTML = Object.entries(modes).map(([k, v]) => {
                const pct = Math.round((v / totM) * 100);
                return `<div><div class="flex justify-between text-[11px] font-bold"><span>${k === 'Kadan' ? 'Credit' : k}</span><span>₹${v} (${pct}%)</span></div><div class="h-1.5 rounded-full bg-slate-200 overflow-hidden mt-0.5"><div class="h-full bg-indigo-600 rounded-full" style="width:${pct}%"></div></div></div>`;
            }).join('');

            // Top selling items
            const itemMap = {};
            salesArr.forEach(s => (s.items || []).forEach(it => { itemMap[it.name] = (itemMap[it.name] || 0) + (it.qty || 1); }));
            const top = Object.entries(itemMap).sort((a, b) => b[1] - a[1]).slice(0, 4);
            document.getElementById('amTopItems').innerHTML = top.length
                ? top.map(([n, q]) => `<div class="flex justify-between p-1.5 rounded-lg bg-white border text-[11px] font-bold"><span class="truncate">${n}</span><span class="text-emerald-700">×${q}</span></div>`).join('')
                : `<div class="text-slate-400 text-[11px]">No sales in this period yet.</div>`;
        }

        function renderProAnalytics() {
            if (!currentUser) return;
            const allSales = Array.isArray(currentUser.sales) ? currentUser.sales : [];
            const allExp = Array.isArray(currentUser.expenses) ? currentUser.expenses : [];
            const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
            const todayMs = todayStart.getTime();
            const weekMs = todayMs - 6 * 86400000;
            const monthMs = todayMs - 29 * 86400000;

            const todaySalesArr = allSales.filter(vbkIsTodaySale);
            const todayExpArr = allExp.filter(e => Number(e.ts || e.id || 0) >= todayMs);
            const weekSalesArr = allSales.filter(s => vbkGetSaleTs(s) >= weekMs);
            const monthSalesArr = allSales.filter(s => vbkGetSaleTs(s) >= monthMs);

            const sumK = (arr, k) => arr.reduce((s, x) => s + Number(x[k] || 0), 0);
            const tSales = sumK(todaySalesArr, 'total');
            const tProfit = sumK(todaySalesArr, 'profit');
            const tExp = sumK(todayExpArr, 'amt');

            document.getElementById('statTotalSales').textContent = `₹${Math.round(tSales).toLocaleString('en-IN')}`;
            document.getElementById('statBillCount').textContent = `${todaySalesArr.length} Today • ${allSales.length} Total`;
            document.getElementById('statNetProfit').textContent = `${(tProfit - tExp) < 0 ? '-' : ''}₹${Math.abs(Math.round(tProfit - tExp)).toLocaleString('en-IN')}`;
            document.getElementById('statExpenses').textContent = `Today Expenses: ₹${Math.round(tExp).toLocaleString('en-IN')}`;

            const dtBadge = document.getElementById('advTodayDateBadge');
            if (dtBadge) dtBadge.textContent = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

            const ocHost = document.getElementById('advTodayOnlineCashGrid');
            if (ocHost) ocHost.innerHTML = vbkRenderOnlineCashCardsHtml(vbkBuildOnlineCashSplit(todaySalesArr));

            const wBox = document.getElementById('advWeekSummaryBox');
            if (wBox) wBox.innerHTML = `<div class="text-[10px] font-black text-sky-700 uppercase">Last 7 Days</div><div class="text-sm font-black text-slate-900">₹${Math.round(sumK(weekSalesArr, 'total')).toLocaleString('en-IN')}</div><div class="text-[10px] font-extrabold text-emerald-700">Profit +₹${Math.round(sumK(weekSalesArr, 'profit')).toLocaleString('en-IN')} • ${weekSalesArr.length} bills</div>`;
            const mBox = document.getElementById('advMonthSummaryBox');
            if (mBox) mBox.innerHTML = `<div class="text-[10px] font-black text-indigo-700 uppercase">Last 30 Days</div><div class="text-sm font-black text-slate-900">₹${Math.round(sumK(monthSalesArr, 'total')).toLocaleString('en-IN')}</div><div class="text-[10px] font-extrabold text-emerald-700">Profit +₹${Math.round(sumK(monthSalesArr, 'profit')).toLocaleString('en-IN')} • ${monthSalesArr.length} bills</div>`;

            const topHost = document.getElementById('advTopProfitItemsHost');
            if (topHost) {
                const map = new Map();
                todaySalesArr.concat(weekSalesArr.filter(x => !vbkIsTodaySale(x))).forEach(s => {
                    (s.items || []).forEach(it => {
                        const nm = String(it.name || 'Item');
                        const q = Number(it.qty || 0);
                        const sell = it.customSubtotal !== undefined ? Number(it.customSubtotal) : Math.round(q * Number(it.price || 0));
                        const buy = Math.round(q * Number(it.buy || 0));
                        const prev = map.get(nm) || { name: nm, q: 0, pft: 0, sales: 0 };
                        prev.q = Number((prev.q + q).toFixed(2));
                        prev.sales += sell;
                        prev.pft += (sell - buy);
                        map.set(nm, prev);
                    });
                });
                const top = [...map.values()].sort((a, b) => b.pft - a.pft).slice(0, 4);
                topHost.innerHTML = top.length
                    ? `<div class="text-[10px] font-black text-slate-500 uppercase tracking-wider pt-1">🏆 Top Profitable Items (7 Days)</div>` + top.map((t, i) => `<div class="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200"><span class="truncate font-bold text-slate-900"><b class="text-amber-600 mr-1">#${i + 1}</b>${admEscHtml(t.name)} <span class="text-[10px] text-slate-500">(×${t.q})</span></span><span class="font-black text-emerald-700 shrink-0">+₹${Math.round(t.pft)}</span></div>`).join('')
                    : '';
            }
            renderAnalysisMore();
        }
        function addExpense() { const n = (document.getElementById('expNote').value || '').trim(), a = Number(document.getElementById('expAmt').value); if (!n || !a) return; currentUser.expenses.push({ id: Date.now(), note: n, amt: a }); document.getElementById('expNote').value = ''; document.getElementById('expAmt').value = ''; saveUser(); renderAll(); }
        // =========================================================================
        // PRODUCT IMAGE AUTO-DETECTOR & AUTO-GENERATOR + MANUAL UPLOAD SUPPORT
        // =========================================================================
        var pendingManualProdImg = '';

        const VBK_PRODUCT_VISUAL_RULES = [
            { keys: ['vengayam', 'onion', 'shallot', 'வெங்காயம்'], icon: '🧅', bg1: '#fef3c7', bg2: '#fde68a', tag: 'VEG' },
            { keys: ['thakkali', 'tomato', 'தக்காளி'], icon: '🍅', bg1: '#fee2e2', bg2: '#fecaca', tag: 'VEG' },
            { keys: ['urulai', 'potato', 'உருளை'], icon: '🥔', bg1: '#fef3c7', bg2: '#e7e5e4', tag: 'VEG' },
            { keys: ['kathirikai', 'brinjal', 'eggplant', 'கத்திரி'], icon: '🍆', bg1: '#f3e8ff', bg2: '#d8b4fe', tag: 'VEG' },
            { keys: ['carrot', 'கேரட்'], icon: '🥕', bg1: '#ffedd5', bg2: '#fdba74', tag: 'VEG' },
            { keys: ['poondu', 'garlic', 'பூண்டு'], icon: '🧄', bg1: '#f8fafc', bg2: '#e2e8f0', tag: 'VEG' },
            { keys: ['milagai', 'chilli', 'pepper', 'மிளகாய்'], icon: '🌶️', bg1: '#fee2e2', bg2: '#fca5a5', tag: 'SPICE' },
            { keys: ['keerai', 'spinach', 'coriander', 'kothamalli', 'mint', 'pudina', 'கீரை'], icon: '🥬', bg1: '#dcfce7', bg2: '#86efac', tag: 'GREENS' },
            { keys: ['solam', 'corn', 'மக்காச்சோளம்'], icon: '🌽', bg1: '#fef9c3', bg2: '#fde047', tag: 'VEG' },
            { keys: ['kaalan', 'mushroom', 'காளான்'], icon: '🍄', bg1: '#f5f5f4', bg2: '#d6d3d1', tag: 'VEG' },
            { keys: ['vellari', 'cucumber', 'வெள்ளரி'], icon: '🥒', bg1: '#dcfce7', bg2: '#bbf7d0', tag: 'VEG' },
            { keys: ['elumichai', 'lemon', 'lime', 'எலுமிச்சை'], icon: '🍋', bg1: '#fef9c3', bg2: '#fde047', tag: 'CITRUS' },
            { keys: ['thengai', 'coconut', 'தேங்காய்'], icon: '🥥', bg1: '#f5f5f4', bg2: '#e7e5e4', tag: 'FRESH' },
            { keys: ['apple', 'ஆப்பிள்'], icon: '🍎', bg1: '#fee2e2', bg2: '#fca5a5', tag: 'FRUIT' },
            { keys: ['vazhai', 'banana', 'வாழை'], icon: '🍌', bg1: '#fef9c3', bg2: '#fde047', tag: 'FRUIT' },
            { keys: ['mango', 'maampazham', 'மாம்பழம்'], icon: '🥭', bg1: '#ffedd5', bg2: '#fdba74', tag: 'FRUIT' },
            { keys: ['orange', 'sathukudi', 'mosambi', 'ஆரஞ்சு'], icon: '🍊', bg1: '#ffedd5', bg2: '#fb923c', tag: 'FRUIT' },
            { keys: ['grapes', 'drakshai', 'thiratchai', 'dherachai', 'திராட்சை'], icon: '🍇', bg1: '#f3e8ff', bg2: '#c084fc', tag: 'FRUIT' },
            { keys: ['watermelon', 'tharpusani', 'தர்பூசணி'], icon: '🍉', bg1: '#dcfce7', bg2: '#fda4af', tag: 'FRUIT' },
            { keys: ['pineapple', 'annasi', 'அன்னாசி'], icon: '🍍', bg1: '#fef9c3', bg2: '#facc15', tag: 'FRUIT' },
            { keys: ['strawberry', 'ஸ்ட்ராபெர்ரி'], icon: '🍓', bg1: '#ffe4e6', bg2: '#fda4af', tag: 'FRUIT' },
            { keys: ['kiwi', 'கிவி'], icon: '🥝', bg1: '#ecfccb', bg2: '#bef264', tag: 'FRUIT' },
            { keys: ['egg', 'muttai', 'mutta', 'முட்டை'], icon: '🥚', bg1: '#fef3c7', bg2: '#fde68a', tag: 'EGG' },
            { keys: ['chicken', 'kozhi', 'koli', 'சிக்கன்', 'கோழி'], icon: '🍗', bg1: '#ffedd5', bg2: '#fdba74', tag: 'MEAT' },
            { keys: ['mutton', 'beef', 'pork', 'kari', 'liver', 'மட்டன்', 'கறி'], icon: '🥩', bg1: '#fee2e2', bg2: '#f87171', tag: 'MEAT' },
            { keys: ['fish', 'meen', 'karuvadu', 'மீன்'], icon: '🐟', bg1: '#e0f2fe', bg2: '#7dd3fc', tag: 'FISH' },
            { keys: ['prawn', 'shrimp', 'eraal', 'இறால்'], icon: '🦐', bg1: '#ffedd5', bg2: '#fca5a5', tag: 'SEAFOOD' },
            { keys: ['crab', 'nandu', 'நண்டு'], icon: '🦀', bg1: '#fee2e2', bg2: '#fb7185', tag: 'SEAFOOD' },
            { keys: ['milk', 'paal', 'aavin', 'hatsun', 'arokya', 'பால்'], icon: '🥛', bg1: '#e0f2fe', bg2: '#bae6fd', tag: 'DAIRY' },
            { keys: ['cheese', 'சீஸ்'], icon: '🧀', bg1: '#fef9c3', bg2: '#fde047', tag: 'DAIRY' },
            { keys: ['butter', 'vennai', 'ghee', 'nei', 'வெண்ணெய்', 'நெய்'], icon: '🧈', bg1: '#fef3c7', bg2: '#fcd34d', tag: 'DAIRY' },
            { keys: ['ice cream', 'kulfi', 'ஐஸ்கிரீம்'], icon: '🍨', bg1: '#fce7f3', bg2: '#f9a8d4', tag: 'DAIRY' },
            { keys: ['bread', 'bun', 'rusk', 'பிரெட்'], icon: '🍞', bg1: '#fef3c7', bg2: '#fcd34d', tag: 'BAKERY' },
            { keys: ['cake', 'கேக்'], icon: '🍰', bg1: '#fce7f3', bg2: '#fbcfe8', tag: 'BAKERY' },
            { keys: ['arisi', 'rice', 'ponni', 'basmati', 'அரிசி'], icon: '🍚', bg1: '#f8fafc', bg2: '#e2e8f0', tag: 'GROCERY' },
            { keys: ['wheat', 'gothumai', 'atta', 'maida', 'rava', 'maavu', 'கோதுமை', 'மாவு'], icon: '🌾', bg1: '#fef3c7', bg2: '#fde68a', tag: 'GROCERY' },
            { keys: ['paruppu', 'dal', 'dhal', 'chana', 'payaru', 'kadalai', 'பருப்பு'], icon: '🫘', bg1: '#fef3c7', bg2: '#fdba74', tag: 'DAL' },
            { keys: ['ennai', 'oil', 'எண்ணெய்'], icon: '🫗', bg1: '#fef9c3', bg2: '#facc15', tag: 'OIL' },
            { keys: ['masala', 'sakthi', 'aachi', 'turmeric', 'manjal', 'powder', 'மசாலா'], icon: '🌶️', bg1: '#ffedd5', bg2: '#fb923c', tag: 'MASALA' },
            { keys: ['sugar', 'sarkarai', 'vellam', 'honey', 'then', 'சர்க்கரை'], icon: '🍯', bg1: '#fef3c7', bg2: '#fbbf24', tag: 'SWEET' },
            { keys: ['salt', 'uppu', 'உப்பு'], icon: '🧂', bg1: '#f1f5f9', bg2: '#cbd5e1', tag: 'GROCERY' },
            { keys: ['chocolate', 'dairy milk', 'kitkat', 'munch', 'perk', 'snickers', 'cadbury', '5 star', 'சாக்லேட்'], icon: '🍫', bg1: '#ede9fe', bg2: '#c4b5fd', tag: 'CHOCO' },
            { keys: ['candy', 'toffee', 'mittai', 'மிட்டாய்'], icon: '🍬', bg1: '#fce7f3', bg2: '#f472b6', tag: 'SNACK' },
            { keys: ['biscuit', 'good day', 'marie', 'oreo', 'parle', 'britannia', 'பிஸ்கட்'], icon: '🍪', bg1: '#fef3c7', bg2: '#fbbf24', tag: 'SNACK' },
            { keys: ['chips', 'lays', 'bingo', 'kurkure', 'murukku', 'mixture', 'சிப்ஸ்'], icon: '🍟', bg1: '#ffedd5', bg2: '#fb923c', tag: 'SNACK' },
            { keys: ['noodles', 'maggi', 'yippee', 'pasta', 'நூடுல்ஸ்'], icon: '🍜', bg1: '#fef9c3', bg2: '#fbbf24', tag: 'INSTANT' },
            { keys: ['tea', 'coffee', 'bru', 'boost', 'horlicks', 'டீ', 'காபி'], icon: '☕', bg1: '#fef3c7', bg2: '#d6d3d1', tag: 'DRINK' },
            { keys: ['water', 'thanni', 'bisleri', 'kinley', 'தண்ணீர்'], icon: '💧', bg1: '#e0f2fe', bg2: '#7dd3fc', tag: 'WATER' },
            { keys: ['juice', 'maaza', 'frooti', 'pepsi', 'coke', 'sprite', 'soda', 'ஜூஸ்'], icon: '🧃', bg1: '#ffedd5', bg2: '#fdba74', tag: 'DRINK' },
            { keys: ['soap', 'soppu', 'shampoo', 'paste', 'colgate', 'dettol', 'vim', 'surf', 'harpic', 'சோப்பு'], icon: '🧼', bg1: '#e0e7ff', bg2: '#a5b4fc', tag: 'CARE' },
            { keys: ['pen', 'pencil', 'note', 'book', 'battery', 'bulb', 'பேனா'], icon: '✏️', bg1: '#e0f2fe', bg2: '#93c5fd', tag: 'STORE' }
        ];

        window.__v147AutoImgCache = window.__v147AutoImgCache || new Map();
        function generateProductAutoImage(name) {
            const _ck = String(name || 'Item').trim().toLowerCase();
            if (window.__v147AutoImgCache.has(_ck)) return window.__v147AutoImgCache.get(_ck);
            const _res = _generateProductAutoImageInner(name);
            if (window.__v147AutoImgCache.size > 3000) window.__v147AutoImgCache.clear();
            window.__v147AutoImgCache.set(_ck, _res);
            return _res;
        }
        function _generateProductAutoImageInner(name) {
            const clean = tamilToLatin((name || '').toLowerCase());
            let rule = { icon: '📦', bg1: '#ecfdf5', bg2: '#a7f3d0', tag: 'ITEM' };
            for (const r of VBK_PRODUCT_VISUAL_RULES) {
                if (r.keys.some(k => clean.includes(k) || (name || '').toLowerCase().includes(k))) {
                    rule = r;
                    break;
                }
            }
            const safeTag = (rule.tag || 'ITEM').slice(0, 7);
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
        <defs><linearGradient id="vbkProdGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${rule.bg1}"/><stop offset="100%" stop-color="${rule.bg2}"/></linearGradient></defs>
        <rect width="120" height="120" rx="24" fill="url(#vbkProdGrad)"/>
        <text x="60" y="68" font-size="52" text-anchor="middle" dominant-baseline="middle">${rule.icon}</text>
        <rect x="26" y="92" width="68" height="20" rx="10" fill="rgba(15,23,42,0.78)"/>
        <text x="60" y="105" font-family="sans-serif" font-size="10" font-weight="800" fill="#ffffff" text-anchor="middle">${safeTag}</text>
      </svg>`;
            return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        }

        function getProductImageSrc(p) {
            if (p && p.image) return p.image;
            return generateProductAutoImage((p && p.name) || 'Item');
        }

        function updateManualProductImgPreviewUi(src, statusTxt) {
            const img = document.getElementById('newProdImgPreview');
            const ph = document.getElementById('newProdImgPlaceholder');
            const st = document.getElementById('newProdImgStatus');
            if (!img || !ph || !st) return;
            if (src) {
                img.src = src;
                img.classList.remove('hidden');
                ph.classList.add('hidden');
            } else {
                img.classList.add('hidden');
                ph.classList.remove('hidden');
            }
            if (statusTxt) st.textContent = statusTxt;
        }

        function handleManualProductImageUpload(e) {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                pendingManualProdImg = reader.result;
                updateManualProductImgPreviewUi(pendingManualProdImg, '✓ Manual photo selected');
            };
            reader.readAsDataURL(file);
        }

        function resetManualProductImageToAuto() {
            pendingManualProdImg = '';
            const name = (document.getElementById('newProdName').value || '').trim();
            if (name) {
                updateManualProductImgPreviewUi(generateProductAutoImage(name), '✨ Auto-detected image ready');
            } else {
                updateManualProductImgPreviewUi('', 'Type product name — Image auto-generates!');
            }
        }

        function uploadProductImageForExisting(pid, e) {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const p = currentUser.products.find(x => String(x.id) === String(pid));
            if (!p) return;
            const reader = new FileReader();
            reader.onload = () => {
                p.image = reader.result;
                saveUser();
                renderAll();
            };
            reader.readAsDataURL(file);
        }

        function formatStockBadge(stock, unit) {
            const n = Number(stock || 0);
            const u = unit || 'pcs';
            if (u === 'kg') {
                if (n > 0 && n < 1) return `${Math.round(n * 1000)}g`;
                return `${Number(n.toFixed(3))} kg`;
            }
            if (u === 'l') {
                if (n > 0 && n < 1) return `${Math.round(n * 1000)}ml`;
                return `${Number(n.toFixed(3))} L`;
            }
            return `${Number(n.toFixed(3))} pcs`;
        }

        function getProductUnit(p) {
            if (p && p.unit) return p.unit;
            return detectProductUnitFromSheet((p && p.name) || '').unit;
        }

        function autoDetectManualProductUnit() {
            const name = (document.getElementById('newProdName').value || '').trim();
            const sel = document.getElementById('newProdUnit');
            const badge = document.getElementById('newProdUnitBadge');
            if (!sel || !badge) return;
            if (!name) {
                badge.textContent = 'Auto Unit: Ready';
                return;
            }
            const det = detectProductUnitFromSheet(name);
            sel.value = det.unit;
            badge.textContent = `✓ Auto: ${det.label}`;
            if (!pendingManualProdImg) {
                updateManualProductImgPreviewUi(generateProductAutoImage(name), `✨ Auto-detected image for "${name}"`);
            }
            onManualUnitChanged();
        }

        function onManualUnitChanged() {
            const sel = document.getElementById('newProdUnit');
            const stkInp = document.getElementById('newProdStock');
            const sellInp = document.getElementById('newProdSell');
            if (!sel || !stkInp || !sellInp) return;
            const u = sel.value;
            if (u === 'kg') { stkInp.placeholder = 'Stock in Kg (e.g. 10)'; sellInp.placeholder = 'Sell Price ₹ / 1 Kg *'; }
            else if (u === 'g') { stkInp.placeholder = 'Stock in Grams (e.g. 500)'; sellInp.placeholder = 'Sell Price ₹ / 1 Kg *'; }
            else if (u === 'l') { stkInp.placeholder = 'Stock in Litres (e.g. 5)'; sellInp.placeholder = 'Sell Price ₹ / 1 L *'; }
            else if (u === 'ml') { stkInp.placeholder = 'Stock in ml (e.g. 500)'; sellInp.placeholder = 'Sell Price ₹ / 1 L *'; }
            else { stkInp.placeholder = 'Stock Qty (e.g. 30 pcs)'; sellInp.placeholder = 'Sell Price ₹ / 1 pc *'; }
        }

        function addNewProduct() {
            const name = (document.getElementById('newProdName').value || '').trim();
            const buy = Number(document.getElementById('newProdBuy').value) || 0;
            const sell = Number(document.getElementById('newProdSell').value);
            const rawRatePerKg = Number(document.getElementById('newProdRatePerKg')?.value || 0);
            let stock = Number(document.getElementById('newProdStock').value) || 0;
            const expiry = document.getElementById('newProdExpiry').value || '';
            const unitSel = document.getElementById('newProdUnit');
            const chosenUnit = unitSel ? unitSel.value : detectProductUnitFromSheet(name).unit;
            const resolvedSell = (sell > 0) ? sell : (rawRatePerKg > 0 ? rawRatePerKg : 0);
            if (!name || !resolvedSell) return alert('Enter Name and Sell Price / 1 Kg Base Rate');

            let storedUnit = chosenUnit;
            if (chosenUnit === 'g') {
                stock = Number((stock / 1000).toFixed(3));
                storedUnit = 'kg';
            } else if (chosenUnit === 'ml') {
                stock = Number((stock / 1000).toFixed(3));
                storedUnit = 'l';
            }
            const ratePerKg = rawRatePerKg > 0 ? rawRatePerKg : (storedUnit === 'kg' ? resolvedSell : 0);

            const ex = currentUser.products.find(p => p.name.toLowerCase() === name.toLowerCase());
            const finalImg = pendingManualProdImg || generateProductAutoImage(name);
            let _savedMan181 = ex || null;
            if (ex) {
                ex.stock = Number((Number(ex.stock || 0) + stock).toFixed(3));
                ex.buy = buy || ex.buy;
                ex.sell = resolvedSell;
                if (ratePerKg > 0) ex.ratePerKg = ratePerKg;
                ex.unit = storedUnit;
                if (pendingManualProdImg || !ex.image) ex.image = finalImg;
                if (expiry) ex.expiry = expiry;
                ex.updatedAt = window.__v179FreshStamp ? window.__v179FreshStamp() : new Date().toISOString();
                if (window.vbkClearTombstoneForProduct) window.vbkClearTombstoneForProduct(ex);
            } else {
                const npMan = { id: Date.now(), name, buy, sell: resolvedSell, ratePerKg, stock, unit: storedUnit, image: finalImg, expiry, updatedAt: window.__v179FreshStamp ? window.__v179FreshStamp() : new Date().toISOString() };
                if (window.vbkClearTombstoneForProduct) window.vbkClearTombstoneForProduct(npMan);
                currentUser.products.push(npMan);
                _savedMan181 = npMan;
            }
            pendingManualProdImg = '';
            updateManualProductImgPreviewUi('', 'Type product name — Image auto-generates!');
            ['newProdName', 'newProdBuy', 'newProdSell', 'newProdRatePerKg', 'newProdStock', 'newProdExpiry'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
            const badge = document.getElementById('newProdUnitBadge');
            if (badge) badge.textContent = 'Auto Unit: Ready';
            saveUser();
            if (window.vbkUpsertProductsDirect && _savedMan181) window.vbkUpsertProductsDirect([_savedMan181]);
            renderAll();
        }
        function setStockFilter(f) { stockFilter = f; renderProStocks(); }
        function renderProStocks() { const b = getStockBuckets(); document.getElementById('cntStkAll').textContent = b.all.length; document.getElementById('cntStkLow').textContent = b.low.length; document.getElementById('cntStkEmpty').textContent = b.empty.length; document.getElementById('cntStkExp').textContent = b.expiring.length + b.expired.length; const list = b[stockFilter] || b.all; const _proCap = list.length > 120 ? list.slice(0, 120) : list; document.getElementById('proStockList').innerHTML = _proCap.length ? _proCap.map(p => { const u = getProductUnit(p); const uLbl = u === 'kg' ? '/kg' : u === 'l' ? '/L' : '/pc'; const b2bInline = renderLowStockB2bInlineBadge(p); return `<div class="bg-white p-3 rounded-2xl border ${b2bInline ? 'border-amber-300' : ''} text-xs"><div class="flex items-center justify-between gap-2"><div class="flex items-center gap-2.5 min-w-0"><img src="${vbkSafeUrl(getProductImageSrc(p))}" alt="" class="w-11 h-11 rounded-xl object-cover shrink-0 border border-slate-200" /><div class="min-w-0"><div class="font-bold truncate">${admEscHtml(p.name)} <span class="text-[9px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-extrabold uppercase ml-1">${u}</span></div><div class="text-slate-400">${(document.body.classList.contains('v2-role-cashier')||document.body.classList.contains('vbk-cashier-mode')) ? '' : 'Buy ₹' + p.buy + ' • '}Sell ₹${p.sell}${uLbl} ${p.expiry ? '• Exp ' + admEscHtml(p.expiry) : ''}</div></div></div><div class="flex items-center gap-1.5 shrink-0"><span class="px-2.5 py-1 rounded-full font-extrabold bg-slate-100">${formatStockBadge(p.stock, u)}</span>${(document.body.classList.contains('v2-role-cashier')||document.body.classList.contains('vbk-cashier-mode')) ? '' : '<label title="Change Photo" class="px-2 py-1 rounded-xl bg-indigo-100 text-indigo-800 font-bold text-[10px] cursor-pointer">📷<input type="file" accept="image/*" onchange="uploadProductImageForExisting(' + vbkIdArg(p.id) + ', event)" class="hidden" /></label><button type="button" onclick="deleteStockProduct(' + vbkIdArg(p.id) + ')" title="Remove Stock" class="px-2.5 py-1 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 font-extrabold text-[10px] active:scale-95 transition">Remove</button>'}</div></div>${b2bInline}</div>`; }).join('') : `<div class="bg-white p-6 rounded-2xl text-center text-xs text-slate-400 border">No items.</div>`; }

        // =========================================================================
        // VBK SMART LIVE MIC BILLING v7 (TAMIL + TANGLISH + PHONETIC FUZZY MATCH + KG/GRAM + MINUS + FULL-SCREEN BILL)
        // =========================================================================
        let billingAiActive = false;
        let billingAiRec = null;
        let billingAiListening = false;
        let billingAiSilenceTimer = null;
        let billingAiRestartTimer = null;
        let lastBillingSpokenKey = '';
        let lastBillingSpokenTime = 0;
        let billingMicLang = 'auto';

        function setBillingMicLang(lang) {
            var _okL=['auto','ta-IN','en-IN','hi-IN','ml-IN','kn-IN','tanglish']; billingMicLang = _okL.indexOf(lang)>=0 ? lang : 'ta-IN';
            if (currentUser) {
                currentUser.billingMicLang = billingMicLang;
                saveUser();
            }
            const bTa = document.getElementById('billMicLang_ta');
            const bEn = document.getElementById('billMicLang_en');
            if (bTa) bTa.className = billingMicLang === 'ta-IN'
                ? 'px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 transition'
                : 'px-2 py-0.5 rounded-full text-slate-200 transition';
            if (bEn) bEn.className = billingMicLang === 'en-IN'
                ? 'px-2 py-0.5 rounded-full bg-cyan-300 text-slate-950 transition'
                : 'px-2 py-0.5 rounded-full text-slate-200 transition';

            if (billingAiActive) {
                // Restart mic immediately with the newly selected language
                if (billingAiRec) {
                    try { billingAiRec.stop(); } catch (e) { }
                }
                setBillingAiStatus(billingMicLang === 'ta-IN'
                    ? '🔴 தமிழ் Mic ON — வெங்காயம், தக்காளி, சக்தி மசாலா 250g, பில் nu sollunga'
                    : '🔴 Tanglish Mic ON — Say "Vengayam 1", "Sakthi masala 250g", "Bill"');
            }
        }

        function stopAllAiAudioPlayback() {
            try {
                if (window._vbkCheckAiTtsAudio) {
                    window._vbkCheckAiTtsAudio.onended = null;
                    window._vbkCheckAiTtsAudio.onerror = null;
                    window._vbkCheckAiTtsAudio.pause();
                    window._vbkCheckAiTtsAudio.src = '';
                    window._vbkCheckAiTtsAudio = null;
                }
            } catch (e) { }
            try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) { }
        }

        window.isVbkAndroidDevice = function () {
            return /Android/i.test(navigator.userAgent || '');
        };

        window.vbkUnlockVoiceAudioSession = function () {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx) {
                    if (!window._vbkBeepCtx) window._vbkBeepCtx = new AudioCtx();
                    if (window._vbkBeepCtx.state === 'suspended') {
                        window._vbkBeepCtx.resume().catch(() => { });
                    }
                }
            } catch (_) { }
        };

        window.vbkReleaseAllActiveMics = function (exceptOwner) {
            try {
                if (exceptOwner !== 'billing') {
                    if (typeof billingAiActive !== 'undefined' && billingAiActive && typeof stopBillingAi === 'function') stopBillingAi();
                    if (typeof window.stopFullBillingAiV62 === 'function') {
                        const m = document.getElementById('vbkFullBillingAiModal');
                        if (m && !m.classList.contains('hidden')) window.stopFullBillingAiV62();
                        else if (typeof window.vbkStopBillingMicOnly === 'function') window.vbkStopBillingMicOnly();
                    }
                }
            } catch (_) { }
            try {
                if (exceptOwner !== 'stock' && typeof stockAiActive !== 'undefined' && stockAiActive && typeof stopStockAi === 'function') {
                    stopStockAi();
                }
            } catch (_) { }
            try {
                if (exceptOwner !== 'loose' && typeof window.stopLooseVoiceMode === 'function') {
                    window.stopLooseVoiceMode();
                }
            } catch (_) { }
        };

        window.vbkDetectReplyLang = function (msgText, langHint) {
            const s = String(msgText || '').trim();
            if (/[\u0B80-\u0BFF]/.test(s)) return 'ta-IN';
            if (/[\u0900-\u097F]/.test(s)) return 'hi-IN';
            if (/[\u0C80-\u0CFF]/.test(s)) return 'kn-IN';
            if (/[\u0D00-\u0D7F]/.test(s)) return 'ml-IN';
            if (/[\u0C00-\u0C7F]/.test(s)) return 'te-IN';
            if (/\b(vanakkam|nandri|sollu|enna|evlo|evvalavu|vilai|pannu|pannunga|podu|podunga|kudu|serkkappattathu|motham|iruppu|mutta|muttai|thakkali|vengayam|poondu|arisi|paal|ennai|uppu|sari|seri|podhum|vendam)\b/i.test(s)) return 'ta-IN';
            if (langHint && langHint !== 'auto' && langHint !== 'tanglish') return langHint;
            const userLang = (window.currentUser && currentUser.lang) || '';
            if (userLang && userLang !== 'auto' && userLang !== 'tanglish') return userLang;
            return 'en-IN';
        };

        // Disable spoken TTS talk-back by default so speaker output never echoes back into the mic (feedback loop fix across Windows/Android/iPhone)
        window._vbkVoiceFeedbackMuted = true;
        window.vbkSpeakVoiceConfirm = function (msgText, langHint) {
            try {
                if (window._vbkVoiceFeedbackMuted !== false) return;
                const clean = String(msgText || '').replace(/[✅➕➖✨🛒💰🔴🎙️⚠️💬📦⚖️]/g, '').replace(/₹/g, ' rupees ').replace(/\s+/g, ' ').trim();
                if (!clean || !('speechSynthesis' in window)) return;
                const isIos = typeof isVbkIosDevice === 'function' && isVbkIosDevice();
                const uttLang = window.vbkDetectReplyLang(clean, langHint);

                clearTimeout(window._vbkTtsFailsafe);
                try { window.speechSynthesis.cancel(); } catch (_) { }
                if (window.speechSynthesis.paused) {
                    try { window.speechSynthesis.resume(); } catch (_) { }
                }

                const holdMic = isIos && typeof window.vbkSetActiveRecorderPlaybackHold === 'function';
                if (holdMic) window.vbkSetActiveRecorderPlaybackHold(true);

                const releaseHold = () => {
                    clearTimeout(window._vbkTtsFailsafe);
                    if (holdMic) window.vbkSetActiveRecorderPlaybackHold(false);
                    try { if (typeof window.vbkResumeActiveRecorderVad === 'function') window.vbkResumeActiveRecorderVad(); } catch (_) { }
                };

                const u = new SpeechSynthesisUtterance(clean.slice(0, 120));
                u.lang = uttLang;
                try {
                    const voices = typeof window.speechSynthesis.getVoices === 'function' ? window.speechSynthesis.getVoices() : [];
                    if (voices && voices.length) {
                        const prefix = uttLang.slice(0, 2).toLowerCase();
                        const exactVoice = voices.find(v => String(v.lang || '').toLowerCase() === uttLang.toLowerCase())
                            || voices.find(v => String(v.lang || '').toLowerCase().startsWith(prefix));
                        if (exactVoice) u.voice = exactVoice;
                    }
                } catch (_) { }
                u.rate = uttLang.startsWith('ta') ? 1.0 : 1.06;
                u.volume = 1.0;
                u.onend = releaseHold;
                u.onerror = releaseHold;
                window._vbkTtsFailsafe = setTimeout(releaseHold, 2600);
                window.speechSynthesis.speak(u);
            } catch (_) { }
        };

        function initSpeechRecognition() {
            // Initialized cleanly on Start button tap
        }

        function renderChatAiAlertsAndB2BRecs() {
            const b2bBox = document.getElementById('b2bStockAlertsAndRecs');
            if (b2bBox) b2bBox.innerHTML = '';
        }

        function playQuickAddBeep() {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                if (!window._vbkBeepCtx) window._vbkBeepCtx = new AudioCtx();
                const ctx = window._vbkBeepCtx;
                if (ctx.state === 'suspended') { try { ctx.resume().catch(() => { }); } catch (_) { } }
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.value = 880;
                gain.gain.setValueAtTime(0.06, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start();
                osc.stop(ctx.currentTime + 0.1);
            } catch (e) { }
        }

        function updateBillingAiUi() {
            const dot = document.getElementById('billingAiDot');
            const wave = document.getElementById('billingWaveAnim');
            const btnStart = document.getElementById('btnBillingAiStart');
            const btnIcon = document.getElementById('btnBillingAiIcon');
            const btnLbl = document.getElementById('btnBillingAiLabel');
            const btnStop = document.getElementById('btnBillingAiStop');

            if (!btnStart) return;

            if (billingAiActive) {
                btnStop.classList.remove('hidden');
                btnStart.className = 'px-4 py-2.5 rounded-full bg-rose-500 text-white font-black text-xs flex items-center gap-1.5 shadow-lg mic-listening-glow transition';
                btnIcon.textContent = '🔴';
                btnLbl.textContent = 'Listening';
                if (dot) dot.className = 'w-2.5 h-2.5 rounded-full bg-rose-400 animate-ping shrink-0';
                if (wave) { wave.classList.remove('hidden'); wave.classList.add('flex'); }
            } else {
                btnStop.classList.add('hidden');
                btnStart.className = 'px-4 py-2.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg transition active:scale-95';
                btnIcon.textContent = '🎙️';
                btnLbl.textContent = 'Start';
                if (dot) dot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0';
                if (wave) { wave.classList.add('hidden'); wave.classList.remove('flex'); }
            }
        }

        function setBillingAiStatus(txt) {
            const el = document.getElementById('billingAiStatusText');
            if (el) el.textContent = txt;
        }

        function setBillingAiCaption(txt) {
            const el = document.getElementById('billingLiveSpokenCaption');
            if (el) el.textContent = txt;
        }

        function toggleBillingAiStart() {
            if (!billingAiActive) {
                startBillingAi();
            } else if (!billingAiListening) {
                startBillingMicCycle();
            }
        }

        function startBillingAi() {
            stopAllAiAudioPlayback();
            if (currentUser && currentUser.billingMicLang) {
                billingMicLang = currentUser.billingMicLang;
            }
            setBillingMicLang(billingMicLang);
            billingAiActive = true;
            lastBillingSpokenKey = '';
            lastBillingSpokenTime = 0;
            updateBillingAiUi();
            setBillingAiStatus('🔴 Mic ON — Say "Vengayam 1", "Sakthi masala 250g", "Vengayam 1 vendam", "Bill"');
            startBillingMicCycle();
        }

        function stopBillingAi() {
            billingAiActive = false;
            billingAiListening = false;
            clearTimeout(billingAiSilenceTimer);
            clearTimeout(billingAiRestartTimer);
            stopAllAiAudioPlayback();
            if (billingAiRec) {
                try { billingAiRec.abort(); } catch (e) { }
                billingAiRec = null;
            }
            setBillingAiCaption('');
            setBillingAiStatus('Stopped — Press Start to turn on the mic');
            updateBillingAiUi();
        }

        // Pick best matching alternative out of up to 5 speech recognition alternatives
        function pickBestBillingTranscript(alts) {
            const cleanAlts = (alts || []).map(a => (a || '').trim()).filter(Boolean);
            if (!cleanAlts.length) return '';
            if (cleanAlts.length === 1) return cleanAlts[0];

            // 1. Prefer any alternative that matches a stock item with highest confidence
            let bestAlt = cleanAlts[0];
            let bestScore = -1;
            for (const alt of cleanAlts) {
                const q = normalizeSpokenNumbers(alt);
                if (/\b(bill|bill podu|checkout|final bill|stop|podhum|clear cart)\b/.test(q)) {
                    return alt;
                }
                const m = matchStoreStockItemWithScore(q);
                if (m && m.score > bestScore) {
                    bestScore = m.score;
                    bestAlt = alt;
                }
            }
            return bestAlt;
        }

        let holdMicRec = null;
        let holdMicBuffer = '';
        let holdMicActive = false;

        function startHoldToSpeakBilling(e) {
            if (e) e.preventDefault();
            if (holdMicActive) return;
            if (billingAiActive) stopBillingAi();
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SR) { setBillingAiStatus('⚠️ Hold-to-Speak unavailable on this device'); return; }
            if (window.location.protocol === 'file:' || !window.isSecureContext) {
                setBillingAiStatus('⚠️ Mic needs HTTPS link (Netlify / localhost)'); return;
            }
            holdMicActive = true;
            holdMicBuffer = '';
            const btn = document.getElementById('btnBillingHoldMic');
            if (btn) btn.classList.add('ring-4', 'ring-cyan-300/60', 'scale-105');
            setBillingAiStatus('✊ Hold & Speak full order (e.g. "Mutta 11, Chicken 500g, Orange 1")...');
            try {
                const rec = new SR();
                rec.lang = (billingMicLang==='auto'||billingMicLang==='tanglish'||!billingMicLang)?'en-IN':billingMicLang;
                rec.continuous = true;
                rec.interimResults = true;
                rec.onresult = (ev) => {
                    let full = '';
                    for (let i = 0; i < ev.results.length; i++) {
                        full += (ev.results[i][0]?.transcript || '') + ' ';
                    }
                    holdMicBuffer = full.trim();
                    if (holdMicBuffer) setBillingAiCaption('🎤 ' + holdMicBuffer);
                };
                rec.onerror = () => { };
                rec.onend = () => {
                    const textToProcess = holdMicBuffer.trim();
                    holdMicBuffer = '';
                    if (textToProcess) {
                        processBillingUtteranceOnce([textToProcess]);
                    }
                };
                holdMicRec = rec;
                rec.start();
            } catch (err) {
                holdMicActive = false;
            }
        }

        function endHoldToSpeakBilling(e) {
            if (e) e.preventDefault();
            if (!holdMicActive) return;
            holdMicActive = false;
            const btn = document.getElementById('btnBillingHoldMic');
            if (btn) btn.classList.remove('ring-4', 'ring-cyan-300/60', 'scale-105');
            if (holdMicRec) {
                try { holdMicRec.stop(); } catch (err) { }
                holdMicRec = null;
            }
        }

        async function parseBillingWithGeminiAI(spokenText) {
            if (!navigator.onLine) return null;
            const prods = (currentUser && currentUser.products) || [];
            if (!prods.length) return null;

            // 1) Try Supabase Edge Function (vbk-ai-billing, mode: 'voice') first
            if (typeof window._vbkInvokeEdgeAiBilling === 'function') {
                const compactInv = typeof window._vbkBuildCompactEdgeInventory === 'function'
                    ? window._vbkBuildCompactEdgeInventory(prods, 500)
                    : prods.map(p => ({ id: String(p.id), name: p.name, brand: p.brand || '', category: p.category || '', sell_price: p.sell, unit: getProductUnit(p), stock: p.stock }));
                const edgeRes = await window._vbkInvokeEdgeAiBilling({ mode: 'voice', transcript: spokenText, inventory: compactInv }, 4500);
                if (edgeRes && edgeRes.ok && Array.isArray(edgeRes.data?.items)) {
                    const converted = [];
                    for (const it of edgeRes.data.items) {
                        if (!it || !it.matched_product_id) continue;
                        const prod = prods.find(p => String(p.id) === String(it.matched_product_id));
                        if (!prod) continue;
                        const baseUnit = String(getProductUnit(prod) || prod.unit || 'pcs').toLowerCase();
                        const spUnit = String(it.unit || baseUnit).toLowerCase();
                        let q = Number(it.quantity) || 1;
                        if (spUnit === 'g' && baseUnit === 'kg') q = q / 1000;
                        else if (spUnit === 'kg' && baseUnit === 'g') q = q * 1000;
                        else if (spUnit === 'ml' && (baseUnit === 'l' || baseUnit === 'ltr' || baseUnit === 'litre')) q = q / 1000;
                        else if ((spUnit === 'l' || spUnit === 'ltr' || spUnit === 'litre') && baseUnit === 'ml') q = q * 1000;
                        converted.push({
                            type: it.action === 'remove' ? 'remove' : 'add',
                            productId: prod.id,
                            qty: Number(q.toFixed(3)),
                            customSubtotal: null,
                            label: `${it.quantity || q} ${spUnit}`
                        });
                    }
                    if (converted.length) return converted;
                }
            }

            const rawKey = (typeof getCheckAiGeminiKey === 'function' ? getCheckAiGeminiKey() : '') || (typeof CHECK_AI_DEFAULT_KEY !== 'undefined' ? CHECK_AI_DEFAULT_KEY : '');
            const key = String(rawKey || '').replace(/[^\x21-\x7E]/g, '').trim();
            if (!key) return null;

            const catalog = prods.map(p => ({ id: p.id, name: p.name, sell: p.sell, unit: getProductUnit(p), stock: p.stock }));
            const prompt = `You are a multilingual Indian retail billing parser. Automatically understand the spoken input in ANY language; do not assume the app UI language or a fixed speech language. Support Tamil, English, Hindi, Kannada, Malayalam, Telugu, Hinglish, Tanglish, transliteration, regional pronunciations, and mixed-language/code-switched phrases.
Store Inventory JSON (the ONLY source of products, IDs, prices and stock): ${JSON.stringify(catalog)}
Spoken Input: "${spokenText}"

CRITICAL PRODUCT MATCHING RULES:
1. Identify the customer's intended product by meaning, not by the spelling or language used. Internally translate/transliterate the product phrase to a canonical concept, then match it to the closest exact inventory product and return that product's existing EXACT id. Never create a new product or invent an id.
2. The same product must match across languages and scripts. Example: Egg = egg/eggs, முட்டை, mutta/muttai, anda/ande/अंडा, motte/ಮೊಟ್ಟೆ, mutta/മുട്ട. All of these mean the SAME Egg inventory product. Likewise understand common equivalents such as onion = வெங்காயம்/vengayam/प्याज/ಈರುಳ್ಳಿ/സവാള; tomato = தக்காளி/thakkali/टमाटर/ಟೊಮೇಟೊ/തക്കാളി; potato = உருளைக்கிழங்கு/urulai/आलू/ಆಲೂಗಡ್ಡೆ/ഉരുളക്കിഴങ്ങ്; chicken = கோழி/kozhi/मुर्गा/ಕೋಳಿ/കോഴി; milk = பால்/paal/दूध/ಹಾಲು/പാൽ; rice = அரிசி/arisi/चावल/ಅಕ್ಕಿ/അരി.
3. Product names may be spoken in native script, Latin transliteration, local colloquial words, or mixed scripts. Match based on meaning. A phrase like "5 mutta", "5 egg", "5 anda", or "5 motte" must add the SAME Egg product ID with quantity 5.
4. If two inventory products are genuinely ambiguous, do not guess; return no action for that item. Never match unrelated words or colors (e.g. orange fruit != green). If an item is not in inventory, ignore it.
5. Understand quantities and number words in all supported languages, weights (250g -> qty 0.25 when product unit is kg), half kg (0.5), quarter kg (0.25), ml (500ml -> 0.5 when product unit is litre), packet/piece/dozen, and rupee amounts (e.g. "50 rupees" -> customSubtotal: 50, qty: round(50/sell, 3)). Preserve decimals.
6. Detect add, remove/negative (vendam, வேண்டாம், मत, ಬೇಡ, വേണ്ട), checkout/bill (including Cash/UPI/Card/Kadan), and clear-cart commands in the spoken language.
7. Use only product IDs from inventory. Price and stock are never language-dependent; do not alter either.
8. Return ONLY valid raw JSON (no markdown): {"actions":[{"type":"add","productId":123,"qty":5,"customSubtotal":null,"label":"5"}]}`;

            const payload = {
                contents: [{ role: 'user', parts: [{ text: prompt }] }],
                generationConfig: { temperature: 0.1, responseMimeType: 'application/json' }
            };

            const encKey = encodeURIComponent(key);
            const isAiza = /^AIza/i.test(key);
            const routes = [
                {
                    url: isAiza
                        ? `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encKey}`
                        : `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent`,
                    headers: isAiza ? { 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json', 'X-goog-api-key': key }
                },
                {
                    url: isAiza
                        ? `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encKey}`
                        : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`,
                    headers: isAiza ? { 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json', 'X-goog-api-key': key }
                },
                {
                    url: `https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent?key=${encKey}`,
                    headers: { 'Content-Type': 'application/json' }
                }
            ];

            for (const rt of routes) {
                const ctrl = new AbortController();
                const t = setTimeout(() => ctrl.abort(), 3500);
                try {
                    const res = await fetch(rt.url, {
                        method: 'POST',
                        headers: rt.headers,
                        body: JSON.stringify(payload),
                        signal: ctrl.signal
                    });
                    clearTimeout(t);
                    if (!res.ok) continue;
                    const data = await res.json();
                    const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
                    const cleanJson = txt.replace(/```json|```/gi, '').trim();
                    const parsed = JSON.parse(cleanJson);
                    if (parsed && Array.isArray(parsed.actions)) return parsed.actions;
                } catch (err) {
                    clearTimeout(t);
                }
            }
            return null;
        }

        function executeGeminiBillingActions(actions, rawSpoken) {
            if (!actions || !actions.length) return false;
            const messages = [];
            for (const act of actions) {
                if (act.type === 'clear') {
                    clearCart();
                    messages.push('🗑️ Cart cleared');
                    continue;
                }
                if (act.type === 'bill') {
                    if ((currentUser.cart || []).length > 0) {
                        const mode = act.mode || 'Cash';
                        const tot = getCartTotal();
                        checkoutBill(mode);
                        playQuickAddBeep();
                        setBillingAiStatus(`✨ VBK AI: ${mode === 'Kadan' ? 'Credit' : mode} Bill ₹${tot} opened in full screen!`);
                        return true;
                    } else {
                        setBillingAiStatus('⚠️ Cart is empty — please say an item');
                        return true;
                    }
                }
                const prod = (currentUser.products || []).find(p => String(p.id) === String(act.productId));
                if (!prod) continue;
                const qty = Number(act.qty) > 0 ? Number(Number(act.qty).toFixed(3)) : 1;
                const lbl = act.label || String(qty);

                if (act.type === 'remove') {
                    const idx = (currentUser.cart || []).findIndex(c => String(c.productId) === String(prod.id));
                    if (idx >= 0) {
                        const item = currentUser.cart[idx];
                        const newQty = Number((Number(item.qty || 0) - qty).toFixed(3));
                        if (newQty <= 0) { currentUser.cart.splice(idx, 1); messages.push(`➖ ${prod.name} removed`); }
                        else {
                            item.qty = newQty;
                            if (!item.isOverridePrice && (item.isLooseWeight || item.customSubtotal) && Number(item.price || 0) > 0) {
                                item.customSubtotal = Math.max(1, Math.round(newQty * Number(item.price)));
                            }
                            messages.push(`➖ ${prod.name} -${lbl}`);
                        }
                        saveUser(); renderAll();
                    }
                    continue;
                }

                const currentInCart = (currentUser.cart || []).filter(c => String(c.productId) === String(prod.id)).reduce((s, c) => s + Number(c.qty || 0), 0);
                if (Number(prod.stock) <= 0) { messages.push(`⚠️ ${prod.name} is not in stock (0)`); continue; }
                if (Number((currentInCart + qty).toFixed(3)) > Number(prod.stock)) { messages.push(`⚠️ ${prod.name}: only ${prod.stock} in stock`); continue; }

                if (act.customSubtotal) {
                    currentUser.cart = currentUser.cart || [];
                    window.vbkMergeOrPushCartItem(currentUser.cart, {
                        productId: prod.id,
                        name: `${prod.name} (${lbl})`,
                        qty,
                        price: prod.sell,
                        buy: prod.buy || 0,
                        customSubtotal: Math.round(Number(act.customSubtotal)),
                        isLooseWeight: true,
                        _baseProductName: prod.name
                    });
                    saveUser(); renderAll();
                    messages.push(`✅ ${prod.name} ${lbl}`);
                } else {
                    addToCart(prod.id, qty);
                    messages.push(`✅ ${prod.name} ${lbl} (₹${Math.round(qty * prod.sell)})`);
                }
            }
            if (messages.length > 0) {
                playQuickAddBeep();
                setBillingAiStatus(`✨ VBK AI: ${messages.join(' | ')} • Total: ₹${getCartTotal()}`);
                return true;
            }
            return false;
        }

        async function processBillingUtteranceOnce(altsOrText) {
            const alts = Array.isArray(altsOrText) ? altsOrText : [altsOrText];
            const chosen = pickBestBillingTranscript(alts);
            const cleanKey = (chosen || '').toLowerCase().trim().replace(/\s+/g, ' ');
            if (!cleanKey) return;
            const now = Date.now();
            if (cleanKey === lastBillingSpokenKey && (now - lastBillingSpokenTime) < 2500) {
                return;
            }
            lastBillingSpokenKey = cleanKey;
            lastBillingSpokenTime = now;

            if (window.__v183OfflineVoiceMode || !navigator.onLine) {
                if (typeof window.__v183HandleOfflineVoiceText === 'function' && window.__v183HandleOfflineVoiceText(chosen)) return;
            }
            // 1. Try VBK AI Smart Parser first when online
            if (navigator.onLine && !window.__v183OfflineVoiceMode) {
                setBillingAiStatus('✨ VBK AI understanding "' + chosen + '"...');
                const aiActions = await parseBillingWithGeminiAI(chosen);
                if (aiActions && aiActions.length > 0) {
                    if (executeGeminiBillingActions(aiActions, chosen)) return;
                }
            }
            // 2. Instant offline / fallback local bilingual engine
            handleBillingVoiceSpoken(chosen);
        }

        function startBillingMicCycle() {
            if (!billingAiActive || billingAiListening) return;
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SR) {
                setBillingAiStatus('⚠️ Please use Google Chrome for the live mic');
                return;
            }
            if (window.location.protocol === 'file:' || !window.isSecureContext) {
                setBillingAiStatus('⚠️ The mic needs an HTTPS link (Netlify Drop / localhost) to work');
                billingAiActive = false;
                updateBillingAiUi();
                return;
            }

            try {
                const rec = new SR();
                rec.lang = (billingMicLang==='auto'||billingMicLang==='tanglish'||!billingMicLang)?'en-IN':billingMicLang;
                // Single-utterance mode per cycle prevents Android Chrome's notorious
                // multi-isFinal bug ("orange" -> "orange 1" -> "orange one" adding 3x!)
                rec.continuous = false;
                rec.interimResults = true;
                rec.maxAlternatives = 5;

                let handledThisCycle = false;
                let latestInterimAlts = [];

                rec.onstart = () => {
                    billingAiListening = true;
                    handledThisCycle = false;
                    latestInterimAlts = [];
                    updateBillingAiUi();
                    setBillingAiStatus(billingMicLang === 'ta-IN'
                        ? '🔴 Listening (தமிழ்)... பொருள் பெயர் மற்றும் அளவு/எடை சொல்லுங்கள்'
                        : '🔴 Listening (Tanglish)... Please say the item name and qty/weight');
                };

                rec.onresult = (ev) => {
                    if (!billingAiActive || handledThisCycle) return;

                    // Read ONLY the final complete phrase for this cycle
                    let finalAlts = [];
                    let interimAlts = [];

                    for (let i = 0; i < ev.results.length; i++) {
                        const resObj = ev.results[i];
                        const alts = [];
                        for (let a = 0; a < resObj.length; a++) {
                            const t = (resObj[a] && resObj[a].transcript || '').trim();
                            if (t) alts.push(t);
                        }
                        if (!alts.length) continue;

                        if (resObj.isFinal) {
                            finalAlts = alts;
                        } else {
                            interimAlts = alts;
                        }
                    }

                    if (finalAlts.length) {
                        handledThisCycle = true;
                        latestInterimAlts = [];
                        clearTimeout(billingAiSilenceTimer);
                        setBillingAiCaption('🎤 ' + finalAlts[0]);
                        processBillingUtteranceOnce(finalAlts);
                        return;
                    }

                    if (interimAlts.length) {
                        latestInterimAlts = interimAlts;
                        setBillingAiCaption('🎤 ' + interimAlts[0]);
                    }
                };

                rec.onerror = (ev) => {
                    billingAiListening = false;
                    clearTimeout(billingAiSilenceTimer);
                    if (ev.error === 'not-allowed') {
                        billingAiActive = false;
                        updateBillingAiUi();
                        setBillingAiStatus('⚠️ Please allow the microphone in your browser settings');
                        return;
                    }
                    if (billingAiActive) {
                        clearTimeout(billingAiRestartTimer);
                        billingAiRestartTimer = setTimeout(startBillingMicCycle, 220);
                    }
                };

                rec.onend = () => {
                    billingAiListening = false;
                    clearTimeout(billingAiSilenceTimer);
                    // Fallback: if mic closed with a complete interim phrase and never fired isFinal
                    if (billingAiActive && !handledThisCycle && latestInterimAlts.length) {
                        handledThisCycle = true;
                        setBillingAiCaption('🎤 ' + latestInterimAlts[0]);
                        processBillingUtteranceOnce(latestInterimAlts);
                    }
                    if (billingAiActive) {
                        clearTimeout(billingAiRestartTimer);
                        billingAiRestartTimer = setTimeout(startBillingMicCycle, 180);
                    }
                };

                billingAiRec = rec;
                rec.start();
            } catch (e) {
                billingAiListening = false;
                if (billingAiActive) {
                    clearTimeout(billingAiRestartTimer);
                    billingAiRestartTimer = setTimeout(startBillingMicCycle, 250);
                }
            }
        }

        // Lightweight Tamil Unicode -> Tanglish/Latin transliterator so ANY Tamil spoken word matches Tanglish stock names!
        function tamilToLatin(input) {
            if (!input || !/[\u0B80-\u0BFF]/.test(input)) return input || '';
            const vowels = {
                'அ': 'a', 'ஆ': 'aa', 'இ': 'i', 'ஈ': 'ee', 'உ': 'u', 'ஊ': 'oo',
                'எ': 'e', 'ஏ': 'e', 'ஐ': 'ai', 'ஒ': 'o', 'ஓ': 'o', 'ஔ': 'au', 'ஃ': 'h'
            };
            const consonants = {
                'க': 'k', 'ங': 'ng', 'ச': 's', 'ஜ': 'j', 'ஞ': 'nj', 'ட': 't', 'ண': 'n',
                'த': 'th', 'ந': 'n', 'ன': 'n', 'ப': 'p', 'ம': 'm', 'ய': 'y', 'ர': 'r',
                'ற': 'r', 'ல': 'l', 'ள': 'l', 'ழ': 'zh', 'வ': 'v', 'ஶ': 'sh', 'ஷ': 'sh',
                'ஸ': 's', 'ஹ': 'h'
            };
            const signs = {
                '\u0BBE': 'a', '\u0BBF': 'i', '\u0BC0': 'ee', '\u0BC1': 'u', '\u0BC2': 'oo',
                '\u0BC6': 'e', '\u0BC7': 'e', '\u0BC8': 'ai', '\u0BCA': 'o', '\u0BCB': 'o', '\u0BCC': 'au', '\u0BCD': ''
            };
            let out = '';
            const chars = Array.from(input);
            for (let i = 0; i < chars.length; i++) {
                const ch = chars[i];
                if (vowels[ch]) {
                    out += vowels[ch];
                } else if (consonants[ch]) {
                    const next = chars[i + 1];
                    if (next && Object.prototype.hasOwnProperty.call(signs, next)) {
                        out += consonants[ch] + signs[next];
                        i++;
                    } else {
                        out += consonants[ch] + 'a';
                    }
                } else {
                    out += ch;
                }
            }
            return out;
        }

        // Phonetic normalizer: collapses common Indian English / Tanglish speech-to-text spelling errors
        // e.g. "Vengayam", "Venkayam", "Vengaiyam", "Vangayam", "Bengayam", "Vengayum" -> near-identical phonetic form
        function phoneticKey(word) {
            let w = tamilToLatin((word || '').toLowerCase()).replace(/[^a-z0-9]/g, '');
            if (!w) return '';
            w = w
                .replace(/th/g, 't')
                .replace(/dh/g, 'd')
                .replace(/bh/g, 'b')
                .replace(/gh/g, 'g')
                .replace(/kh/g, 'k')
                .replace(/ph/g, 'f')
                .replace(/sh/g, 's')
                .replace(/ch/g, 's')
                .replace(/zh/g, 'l')
                .replace(/ng/g, 'n')
                .replace(/nk/g, 'n')
                .replace(/w/g, 'v')
                .replace(/b/g, 'v')
                .replace(/g/g, 'k')
                .replace(/c/g, 'k')
                .replace(/q/g, 'k')
                .replace(/z/g, 's')
                .replace(/aa|ah/g, 'a')
                .replace(/ee|ea|ei/g, 'i')
                .replace(/oo|ou/g, 'u')
                .replace(/ai|ay|ey/g, 'a')
                .replace(/y/g, 'i')
                .replace(/(.)\1+/g, '$1');
            return w;
        }

        function levenshteinDist(a, b) {
            if (a === b) return 0;
            const m = a.length, n = b.length;
            if (!m) return n;
            if (!n) return m;
            const dp = Array.from({ length: n + 1 }, (_, j) => j);
            for (let i = 1; i <= m; i++) {
                let prev = dp[0];
                dp[0] = i;
                for (let j = 1; j <= n; j++) {
                    const temp = dp[j];
                    const cost = a[i - 1] === b[j - 1] ? 0 : 1;
                    dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
                    prev = temp;
                }
            }
            return dp[n];
        }

        // Consonant skeleton ignores stretched/dropped vowels during voice distraction
        // e.g. "vengayam" -> "vnkm", "vegaayam" -> "vkm" (sim 0.75), "mutta" -> "mt", "muttai" -> "mt" (sim 1.0)
        function consonantSkeleton(word) {
            const p = phoneticKey(word);
            if (!p) return '';
            return p[0] + p.slice(1).replace(/[aeiou]/g, '');
        }

        function fuzzyWordScore(a, b) {
            if (!a || !b) return 0;
            if (a === b) return 1.0;
            const pa = phoneticKey(a), pb = phoneticKey(b);
            if (pa && pb && pa === pb) return 0.96;

            // Substring bonus for longer words (e.g. "vengayam" vs "vengaya" / "vengam")
            const minLen = Math.min(pa.length, pb.length);
            const maxLen = Math.max(pa.length, pb.length);
            if (minLen >= 4 && (pa.includes(pb) || pb.includes(pa))) {
                return 0.86 + 0.1 * (minLen / maxLen);
            }

            // Exact consonant-skeleton match ONLY (prevents false matches like orange "orn" vs green "krn")
            const ca = consonantSkeleton(a), cb = consonantSkeleton(b);
            let consSim = 0;
            if (ca.length >= 3 && cb.length >= 3 && ca === cb) {
                consSim = 0.90;
            }

            const rawMax = Math.max(a.length, b.length);
            const rawSim = rawMax ? 1 - levenshteinDist(a, b) / rawMax : 0;
            const phoSim = maxLen ? 1 - levenshteinDist(pa, pb) / maxLen : 0;
            return Math.max(rawSim, phoSim, consSim);
        }

        // =========================================================================
        // FULL SUPERMARKET & BIG DEPARTMENTAL STORE DICTIONARY (TAMIL + TANGLISH + ENGLISH + BRANDS)
        // Covers: Vegetables, Greens, Fruits, Rice, Millets, Pulses, Flours, Masalas, Oils,
        // Dairy, Bakery, Snacks, Sweets, Instant Foods, Beverages, Dry Fruits, Personal Care,
        // Baby Care, Household Cleaning, Pooja Items, Stationery, Plastics & General Dept Store
        // =========================================================================
        const VBK_SYNONYM_GROUPS = [
            // --- 1. VEGETABLES & GREENS (KAIKARI & KEERAI) ---
            ['vengayam', 'venkayam', 'vengaiyam', 'vegaayam', 'vegayam', 'vengam', 'vengay', 'vangayam', 'bengayam', 'vengayum', 'wingayam', 'chinna vengayam', 'periya vengayam', 'sambar vengayam', 'onion', 'onions', 'aniyan', 'shallot', 'shallots', 'வெங்காயம்', 'வேங்காயம்', 'வெங்காய', 'ஆனியன்', 'சின்ன வெங்காயம்', 'பெரிய வெங்காயம்'],
            ['thakkali', 'thakali', 'takkali', 'takali', 'thakkli', 'thakli', 'thakali', 'nattu thakkali', 'bangalore thakkali', 'tomato', 'tomatoes', 'tomatto', 'தக்காளி', 'தக்களி', 'டொமேட்டோ'],
            ['urulaikizhangu', 'urulai', 'urulakizhangu', 'urulaikilangu', 'urulaikelambu', 'urulaikilambu', 'urulaikelangu', 'potato', 'potatoes', 'pottato', 'உருளைக்கிழங்கு', 'உருளை', 'பொட்டேட்டோ'],
            ['kathirikai', 'kathirikkai', 'kattirikai', 'brinjal', 'eggplant', 'aubergine', 'கத்திரிக்காய்'],
            ['vendakkai', 'vendakai', 'vendakka', 'ladies finger', 'lady finger', 'okra', 'bhindi', 'வெண்டைக்காய்'],
            ['murungakkai', 'murungai', 'murungakai', 'drumstick', 'drumsticks', 'முருங்கைக்காய்'],
            ['poondu', 'pundu', 'vellai poondu', 'garlic', 'பூண்டு'],
            ['inji', 'ginger', 'இஞ்சி'],
            ['pachai milagai', 'pacha milagai', 'milagai', 'molaga', 'green chilli', 'chilli', 'chili', 'chillies', 'பச்சை மிளகாய்', 'மிளகாய்'],
            ['kothamalli', 'kothamalli thazhai', 'coriander', 'coriander leaves', 'cilantro', 'கொத்தமல்லி'],
            ['karuveppilai', 'karuvepilai', 'kariveppilai', 'curry leaves', 'கறிவேப்பிலை'],
            ['pudina', 'pudinaa', 'mint', 'mint leaves', 'புதினா'],
            ['keerai', 'kirai', 'arai keerai', 'siru keerai', 'palak', 'spinach', 'greens', 'கீரை', 'பாலக்'],
            ['carrot', 'kerat', 'கேரட்'],
            ['beans', 'bins', 'french beans', 'பீன்ஸ்'],
            ['beetroot', 'bitrut', 'பீட்ரூட்'],
            ['cabbage', 'muttaikose', 'muttaikos', 'முட்டைக்கோஸ்'],
            ['cauliflower', 'gobi', 'காலிஃப்ளவர்'],
            ['mullangi', 'mulangi', 'radish', 'முள்ளங்கி'],
            ['surakkai', 'sorakkai', 'bottle gourd', 'சுரைக்காய்'],
            ['peerkangai', 'peerkankai', 'ridge gourd', 'பீர்க்கங்காய்'],
            ['pudalangai', 'pudalankai', 'snake gourd', 'புடலங்காய்'],
            ['pavakkai', 'pagarkai', 'bitter gourd', 'பாகற்காய்'],
            ['poosanikai', 'poosani', 'pumpkin', 'ash gourd', 'பூசணிக்காய்'],
            ['vazhaikkai', 'valakkai', 'raw banana', 'plantain', 'வாழைக்காய்'],
            ['vazhaipoo', 'banana flower', 'வாழைப்பூ'],
            ['vazhaithandu', 'banana stem', 'வாழைத்தண்டு'],
            ['senai kizhangu', 'karunai kizhangu', 'yam', 'elephant yam', 'சேனைக்கிழங்கு'],
            ['seppankizhangu', 'colocasia', 'taro', 'சேப்பங்கிழங்கு'],
            ['sarkaraivalli', 'sweet potato', 'சர்க்கரைவள்ளிக்கிழங்கு'],
            ['kothavarangai', 'cluster beans', 'கொத்தவரங்காய்'],
            ['avarakkai', 'broad beans', 'அவரைக்காய்'],
            ['kovakkai', 'ivy gourd', 'கோவைக்காய்'],
            ['chow chow', 'chayote', 'சௌசௌ'],
            ['kudaimilagai', 'capsicum', 'bell pepper', 'குடைமிளகாய்'],
            ['vellari', 'vellarikkai', 'cucumber', 'வெள்ளரிக்காய்'],
            ['pachai pattani', 'pattani', 'green peas', 'peas', 'பட்டாணி'],
            ['kaalan', 'mushroom', 'mushrooms', 'காளான்'],
            ['solam', 'makka solam', 'sweet corn', 'corn', 'மக்காச்சோளம்'],
            ['elumichai', 'elumichampazham', 'lemon', 'lime', 'எலுமிச்சை'],
            ['nellikai', 'nellikkai', 'amla', 'gooseberry', 'நெல்லிக்காய்'],
            ['thengai', 'tengai', 'coconut', 'தேங்காய்'],
            ['elaneer', 'ilani', 'tender coconut', 'இளநீர்'],

            // --- 2. FRUITS (PAZHANGAL) ---
            ['apple', 'appil', 'apil', 'ஆப்பிள்', 'ஆப்பில்'],
            ['vazhaipazham', 'valapazham', 'vazhapazham', 'pazham', 'poovan', 'robusta', 'rasthali', 'nendran', 'banana', 'bananas', 'வாழைப்பழம்', 'பனானா'],
            ['maampazham', 'mampazham', 'mango', 'mangoes', 'மாம்பழம்'],
            ['orange', 'oranj', 'oranje', 'aranchu', 'ஆரஞ்சு', 'ஆரஞ்ச்'],
            ['sathukudi', 'mosambi', 'sweet lime', 'சாத்துக்குடி'],
            ['drakshai', 'thiratchai', 'dherachai', 'therachai', 'thirachai', 'drachai', 'grapes', 'graphes', 'grape', 'திராட்சை', 'கிரேப்ஸ்'],
            ['madhulai', 'mathulai', 'pomegranate', 'மாதுளை'],
            ['pappali', 'papaya', 'பப்பாளி'],
            ['tharpusani', 'tharpoosani', 'watermelon', 'தர்பூசணி'],
            ['kirni', 'muskmelon', 'cantaloupe', 'கிர்ணி'],
            ['annasi', 'pineapple', 'அன்னாசி'],
            ['koyya', 'koyyapazham', 'guava', 'கொய்யா'],
            ['sappotta', 'sapota', 'chikoo', 'சப்போட்டா'],
            ['seethapazham', 'custard apple', 'சீதாப்பழம்'],
            ['palapazham', 'jackfruit', 'பலாப்பழம்'],
            ['kiwi', 'கிவி'],
            ['strawberry', 'ஸ்ட்ராபெர்ரி'],
            ['dragon fruit', 'டிராகன் பழம்'],
            ['avocado', 'butter fruit', 'அவகேடோ'],
            ['pear', 'perikkai', 'பேரிக்காய்'],
            ['plum', 'பிளம்ஸ்'],
            ['cherry', 'செர்ரி'],
            ['athi', 'athipazham', 'fig', 'அத்திப்பழம்'],

            // --- 3. RICE, MILLETS, GRAINS, PULSES & FLOURS ---
            ['arisi', 'arsi', 'ponni', 'ponni arisi', 'sona masoori', 'basmati', 'idli arisi', 'pacharisi', 'puzhungal', 'seeraga samba', 'matta', 'rice', 'rais', 'அரிசி', 'ரைஸ்', 'பொன்னி அரிசி', 'பாஸ்மதி'],
            ['gothumai', 'godhumai', 'wheat', 'கோதுமை'],
            ['gothumai maavu', 'atta', 'wheat flour', 'aashirvaad', 'ashirvaad', 'pillsbury', 'கோதுமை மாவு', 'ஆட்டா'],
            ['maida', 'maida maavu', 'all purpose flour', 'மைதா'],
            ['arisi maavu', 'rice flour', 'அரிசி மாவு'],
            ['kadalai maavu', 'besan', 'gram flour', 'கடலை மாவு'],
            ['rava', 'ravai', 'sooji', 'suji', 'semolina', 'ரவை'],
            ['bansi rava', 'gothumai rava', 'wheat rava', 'samba rava', 'கோதுமை ரவை'],
            ['semi', 'semiya', 'vermicelli', 'சேமியா'],
            ['aval', 'poha', 'flattened rice', 'அவல்'],
            ['javvarisi', 'sabudana', 'sago', 'ஜவ்வரிசி'],
            ['ragi', 'kelvaragu', 'finger millet', 'ராகி', 'கேழ்வரகு'],
            ['kambu', 'pearl millet', 'bajra', 'கம்பு'],
            ['thinai', 'foxtail millet', 'தினை'],
            ['samai', 'little millet', 'சாமை'],
            ['varagu', 'kodo millet', 'வரகு'],
            ['kuthiraivali', 'barnyard millet', 'குதிரைவாலி'],
            ['oats', 'quaker', 'saffola oats', 'ஓட்ஸ்'],
            ['cornflakes', 'kelloggs', 'chocos', 'கார்ன்ஃப்ளேக்ஸ்'],
            ['maavu', 'idli maavu', 'dosa maavu', 'batter', 'flour', 'மாவு', 'இட்லி மாவு'],
            ['thuvaram paruppu', 'toor dal', 'tur dal', 'paruppu', 'parupu', 'dal', 'dhal', 'துவரம் பருப்பு', 'பருப்பு'],
            ['pasi paruppu', 'paasi paruppu', 'moong dal', 'பாசிப்பருப்பு'],
            ['ulundhu', 'ulutham paruppu', 'urad dal', 'உளுந்து', 'உளுத்தம் பருப்பு'],
            ['kadalai paruppu', 'chana dal', 'கடலைப்பருப்பு'],
            ['masoor dal', 'mysore paruppu', 'மைசூர் பருப்பு'],
            ['pottukadalai', 'fried gram', 'பொட்டுக்கடலை'],
            ['verkadalai', 'nilakadalai', 'kadalai', 'groundnut', 'peanut', 'peanuts', 'வேர்க்கடலை', 'நிலக்கடலை'],
            ['kondaikadalai', 'kondakadalai', 'chana', 'chickpeas', 'கொண்டைக்கடலை'],
            ['karamani', 'thatta payaru', 'cowpea', 'காராமணி'],
            ['pachai payaru', 'green gram', 'பச்சைப்பயறு'],
            ['kollu', 'horse gram', 'கொள்ளு'],
            ['rajma', 'kidney beans', 'ராஜ்மா'],
            ['soya', 'soya chunks', 'meal maker', 'சோயா'],

            // --- 4. SPICES, MASALAS, OILS, GHEE, SUGAR & SALT ---
            ['sarkarai', 'sakkarai', 'sakkara', 'cheeni', 'seeni', 'sugar', 'shugar', 'சர்க்கரை', 'சீனி', 'சுகர்'],
            ['vellam', 'jaggery', 'வெல்லம்'],
            ['karupatti', 'palm jaggery', 'கருப்பட்டி'],
            ['nattu sakkarai', 'brown sugar', 'cane sugar', 'நாட்டு சர்க்கரை'],
            ['kalkandu', 'sugar candy', 'கல்கண்டு'],
            ['then', 'honey', 'dabur honey', 'தேன்'],
            ['uppu', 'kallu uppu', 'thool uppu', 'salt', 'tata salt', 'உப்பு'],
            ['ennai', 'ennay', 'enna', 'samayal ennai', 'oil', 'ayil', 'cooking oil', 'sunflower oil', 'gold winner', 'fortune', 'saffola', 'freedom', 'எண்ணெய்', 'ஆயில்'],
            ['nallennai', 'gingelly oil', 'sesame oil', 'idhayam', 'நல்லெண்ணெய்'],
            ['kadalai ennai', 'groundnut oil', 'கடலை எண்ணெய்'],
            ['thengai ennai', 'coconut oil', 'parachute', 'தேங்காய் எண்ணெய்'],
            ['kadu ennai', 'mustard oil', 'கடுகு எண்ணெய்'],
            ['vilakennai', 'castor oil', 'விளக்கெண்ணெய்'],
            ['olive oil', 'ஆலிவ் எண்ணெய்'],
            ['nei', 'ney', 'ghee', 'aavin ghee', 'grb', 'udhayam ghee', 'நெய்'],
            ['puli', 'tamarind', 'புளி'],
            ['manjal', 'manjal thool', 'turmeric', 'turmeric powder', 'மஞ்சள்', 'மஞ்சள் தூள்'],
            ['milagai thool', 'chilli powder', 'red chilli powder', 'மிளகாய் தூள்'],
            ['malli thool', 'dhania powder', 'coriander powder', 'மல்லி தூள்'],
            ['sambar powder', 'sambar thool', 'சாம்பார் தூள்'],
            ['rasam powder', 'rasam thool', 'ரசம் தூள்'],
            ['garam masala', 'கரம் மசாலா'],
            ['chicken masala', 'சிக்கன் மசாலா'],
            ['mutton masala', 'மட்டன் மசாலா'],
            ['biryani masala', 'பிரியாணி மசாலா'],
            ['kulambu masala', 'kuzhambu thool', 'குழம்பு மிளகாய் தூள்'],
            ['curry masala', 'கறி மசாலா'],
            ['idli podi', 'milagai podi', 'இட்லி பொடி'],
            ['masala', 'sakthi', 'shakti', 'sakti', 'aachi', 'achi', 'mtr', 'eastern', 'everest', 'mdh', 'மசாலா', 'சக்தி', 'ஆச்சி'],
            ['kadugu', 'mustard', 'கடுகு'],
            ['seeragam', 'jeeragam', 'cumin', 'jeera', 'சீரகம்'],
            ['sombu', 'perunjeeragam', 'fennel', 'சோம்பு'],
            ['vendhayam', 'venthayam', 'fenugreek', 'methi', 'வெந்தயம்'],
            ['milagu', 'kurumilagu', 'pepper', 'black pepper', 'மிளகு'],
            ['perungayam', 'hing', 'asafoetida', 'lg hing', 'பெருங்காயம்'],
            ['elakkai', 'yelakkai', 'cardamom', 'ஏலக்காய்'],
            ['krambu', 'lavangam', 'cloves', 'கிராம்பு'],
            ['pattai', 'cinnamon', 'பட்டை'],
            ['kasakasa', 'poppy seeds', 'கசகசா'],
            ['omam', 'ajwain', 'ஓமம்'],
            ['ellu', 'sesame', 'எள்ளு'],
            ['varamilagai', 'dry chilli', 'வரமிளகாய்'],
            ['appalam', 'papad', 'bindu', 'ambika', 'அப்பளம்'],
            ['vathal', 'vadagam', 'வத்தல்', 'வடகம்'],
            ['oorugai', 'pickle', 'priya pickle', 'aachi pickle', 'ஊறுகாய்'],
            ['sauce', 'ketchup', 'tomato sauce', 'kissan', 'maggi sauce', 'சோயா சாஸ்', 'கெட்சப்'],
            ['jam', 'kissan jam', 'ஜாம்'],
            ['vinegar', 'வினிகர்'],
            ['mayonnaise', 'mayo', 'மயோனைஸ்'],
            ['peanut butter', 'பீனட் பட்டர்'],
            ['baking soda', 'baking powder', 'சமையல் சோடா'],

            // --- 5. DAIRY, BAKERY & EGGS ---
            ['paal', 'pal', 'milk', 'aavin', 'hatsun', 'arokya', 'dodla', 'heritage', 'cavins', 'பால்', 'ஆவின்', 'மில்க்'],
            ['thayir', 'tayir', 'curd', 'kerd', 'yogurt', 'தயிர்', 'கர்ட்'],
            ['more', 'mor', 'buttermilk', 'மோர்'],
            ['vennai', 'butter', 'amul butter', 'வெண்ணெய்', 'பட்டர்'],
            ['cheese', 'chees', 'amul cheese', 'சீஸ்'],
            ['paneer', 'panir', 'பன்னீர்'],
            ['cream', 'fresh cream', 'கிரீம்'],
            ['milkmaid', 'condensed milk', 'மில்க்மெய்ட்'],
            ['milk powder', 'paal powder', 'பால் பவுடர்'],
            ['ice cream', 'arun', 'kwality', 'amul ice cream', 'ஐஸ்கிரீம்'],
            ['kulfi', 'குல்பி'],
            ['muttai', 'mutta', 'mutai', 'muta', 'mottai', 'motta', 'egg', 'eggs', 'ek', 'eks', 'eg', 'nattu kozhi muttai', 'முட்டை', 'முட்ட', 'எக்', 'எக்ஸ்'],
            ['bread', 'bred', 'milk bread', 'wheat bread', 'modern bread', 'britannia bread', 'பிரெட்'],
            ['bun', 'ban', 'பன்'],
            ['rusk', 'rask', 'ரஸ்க்'],
            ['cake', 'plum cake', 'cupcake', 'கிரீம் கேக்', 'கேக்'],
            ['puff', 'puffs', 'பப்ஸ்'],
            ['samosa', 'சமோசா'],

            // --- 5B. CHICKEN, MUTTON, MEAT, FISH & SEAFOOD (TAMIL + SPOKEN TAMIL + ENGLISH + TANGLISH) ---
            ['chicken', 'chiken', 'kozhi', 'koli', 'koli kari', 'kozhi kari', 'broiler', 'broiler chicken', 'nattu kozhi', 'nattukozhi', 'country chicken', 'chicken leg', 'chicken breast', 'boneless chicken', 'சிக்கன்', 'கோழி', 'கோழிக்கறி', 'நாட்டுக்கோழி', 'பிராய்லர்'],
            ['mutton', 'matton', 'aattu kari', 'aattukari', 'aadu', 'kari', 'goat meat', 'lamb', 'ஆட்டுக்கறி', 'மட்டன்', 'கறி', 'ஆடு'],
            ['fish', 'meen', 'min', 'vanjaram', 'seer fish', 'mathi', 'sardine', 'ayila', 'mackerel', 'nethili', 'anchovy', 'sankara', 'rohu', 'katla', 'மீன்', 'வஞ்சிரம்', 'மத்தி', 'அயிலை', 'நெத்திலி'],
            ['prawn', 'prawns', 'shrimp', 'eraal', 'iraal', 'eral', 'இறால்', 'பிரான்'],
            ['crab', 'nandu', 'நண்டு'],
            ['beef', 'maattu kari', 'maattukari', 'மாட்டுக்கறி', 'பீஃப்'],
            ['pork', 'pandri kari', 'பன்றிக்கறி'],
            ['karuvadu', 'dry fish', 'கருவாடு'],
            ['liver', 'eeral', 'chicken liver', 'mutton liver', 'ஈரல்'],

            // --- 6. SNACKS, BISCUITS, CHIPS, NOODLES & CHOCOLATES ---
            ['biscuit', 'biskat', 'britannia', 'good day', 'marie', 'marie gold', 'parle', 'parle g', 'sunfeast', 'dark fantasy', 'bourbon', 'oreo', 'jim jam', 'hide and seek', 'monaco', 'krackjack', '50 50', 'milk bikis', 'tiger', 'பிஸ்கட்'],
            ['chips', 'lays', 'bingo', 'pringles', 'banana chips', 'potato chips', 'சிப்ஸ்', 'லேஸ்'],
            ['kurkure', 'cheetos', 'குர்குரே'],
            ['murukku', 'thenkuzhal', 'முறுக்கு'],
            ['mixture', 'mikchar', 'மிக்சர்'],
            ['sev', 'omapodi', 'காராசேவு', 'ஓமப்பொடி'],
            ['thattai', 'தட்டை'],
            ['seedai', 'சீடை'],
            ['boondi', 'kara boondi', 'பூந்தி'],
            ['haldiram', 'bikaji', 'a2b', 'grand sweets', 'ஹல்திராம்'],
            ['popcorn', 'act ii', 'பாப்கார்ன்'],
            ['noodles', 'maggi', 'yippee', 'top ramen', 'ching', 'hakka noodles', 'நூடுல்ஸ்', 'மேகி'],
            ['pasta', 'macaroni', 'பாஸ்தா'],
            ['soup', 'knorr', 'சூப்'],
            ['chocolate', 'dairy milk', 'cadbury', 'kitkat', 'munch', 'perk', '5 star', 'five star', 'snickers', 'milkybar', 'ferrero', 'gems', 'kinder joy', 'சாக்லேட்'],
            ['candy', 'toffee', 'alpenliebe', 'melody', 'eclairs', 'kopiko', 'pulse', 'center fresh', 'mentos', 'happydent', 'மிட்டாய்', 'சூயிங்கம்'],
            ['kadalai mittai', 'chikki', 'கடலை மிட்டாய்'],
            ['laddu', 'jangiri', 'mysore pak', 'halwa', 'gulab jamun', 'mtr jamun', 'லட்டு', 'அல்வா', 'குலாப் ஜாமுன்'],

            // --- 7. BEVERAGES, TEA, COFFEE, COOL DRINKS & WATER ---
            ['tea', 'tea dust', 'tea powder', 'deethool', '3 roses', 'three roses', 'red label', 'taj mahal', 'chakra gold', 'tata tea', 'kannan devan', 'green tea', 'டீ', 'தேயிலை', 'டீ தூள்'],
            ['coffee', 'kapi', 'bru', 'sunrise', 'nescafe', 'narasus', 'cothas', 'filter coffee', 'காபி'],
            ['boost', 'பூஸ்ட்'],
            ['horlicks', 'ஹார்லிக்ஸ்'],
            ['complan', 'காம்ப்ளான்'],
            ['bournvita', 'போர்ன்விட்டா'],
            ['milo', 'மைலோ'],
            ['pediasure', 'ensure', 'பீடியாஷ்யூர்'],
            ['badam mix', 'badam powder', 'பாதாம் பவுடர்'],
            ['thanni', 'thanneer', 'water', 'water bottle', 'mineral water', 'bisleri', 'kinley', 'aquafina', 'bailey', 'தண்ணி', 'தண்ணீர்', 'வாட்டர் பாட்டில்'],
            ['soda', 'club soda', 'goli soda', 'சோடா'],
            ['cool drink', 'soft drink', 'pepsi', 'coca cola', 'coke', 'sprite', '7up', 'seven up', 'thums up', 'thumbs up', 'mirinda', 'fanta', 'mountain dew', 'limca', 'bovonto', 'கூல்டிரிங்க்ஸ்', 'பெப்சி', 'கோக்', 'ஸ்பிரைட்'],
            ['juice', 'maaza', 'frooti', 'slice', 'tropicana', 'real juice', 'paper boat', 'appy', 'appy fizz', 'rasna', 'tang', 'rooh afza', 'ஜூஸ்', 'மாசா', 'ப்ரூட்டி'],
            ['energy drink', 'red bull', 'sting', 'monster', 'gatorade', 'glucon d', 'electral', 'எனர்ஜி டிரிங்க்'],
            ['rose milk', 'badam milk', 'flavored milk', 'ரோஸ் மில்க்'],

            // --- 8. DRY FRUITS & NUTS ---
            ['badam', 'almond', 'almonds', 'பாதாம்'],
            ['mundhiri', 'munthiri', 'cashew', 'cashews', 'kaju', 'முந்திரி'],
            ['pista', 'pistachio', 'பிஸ்தா'],
            ['ulandha drakshai', 'kishmish', 'raisins', 'dry grapes', 'உலர் திராட்சை'],
            ['perichampazham', 'dates', 'lion dates', 'பேரீச்சம்பழம்'],
            ['walnut', 'akhrot', 'வால்நட்'],
            ['anjeer', 'dry fig', 'அத்திப்பழம்'],
            ['pumpkin seeds', 'chia seeds', 'flax seeds', 'sunflower seeds', 'சியா விதை'],

            // --- 9. PERSONAL CARE, BATH, HAIR, SKIN & BABY CARE ---
            ['soap', 'soppu', 'bath soap', 'lifebuoy', 'lux', 'hamam', 'dove', 'cinthol', 'medimix', 'mysore sandal', 'pears', 'santoor', 'dettol soap', 'liril', 'rexona', 'margo', 'chandrika', 'fiama', 'சோப்பு'],
            ['handwash', 'hand wash', 'dettol', 'savlon', 'lifebuoy handwash', 'ஹேண்ட் வாஷ்'],
            ['sanitizer', 'சானிடைசர்'],
            ['body wash', 'shower gel', 'பாடி வாஷ்'],
            ['shampoo', 'sampoo', 'clinic plus', 'head and shoulders', 'pantene', 'sunsilk', 'dove shampoo', 'meera', 'chik', 'karthika', 'tresemme', 'garnier', 'loreal', 'himalaya shampoo', 'ஷாம்பு'],
            ['conditioner', 'கண்டிஷனர்'],
            ['hair oil', 'thala ennai', 'parachute', 'navratna', 'dabur amla', 'indulekha', 'bajaj almond', 'vvd', 'தலை எண்ணெய்', 'ஹேர் ஆயில்'],
            ['hair dye', 'hair colour', 'godrej', 'garnier color', 'ஹேர் டை'],
            ['toothpaste', 'paste', 'colgate', 'pepsodent', 'close up', 'sensodyne', 'dabur red', 'meswak', 'patanjali dant kanti', 'பற்பசை', 'பேஸ்ட்', 'கோல்கேட்'],
            ['toothbrush', 'brush', 'oral b', 'colgate brush', 'பல் துலக்கி', 'பிரஷ்'],
            ['mouthwash', 'listerine', 'மவுத் வாஷ்'],
            ['face wash', 'facewash', 'ponds', 'himalaya face wash', 'garnier men', 'clean and clear', 'nivea', 'ஃபேஸ் வாஷ்'],
            ['face cream', 'cream', 'fair and lovely', 'glow and lovely', 'ponds cream', 'nivea cream', 'boroplus', 'vaseline', 'moisturizer', 'sunscreen', 'கிரீம்'],
            ['powder', 'talcum powder', 'ponds powder', 'gokul santol', 'cuticura', 'yardley', 'nycil', 'dermicool', 'பவுடர்'],
            ['deodorant', 'deo', 'perfume', 'spray', 'fogg', 'axe', 'wild stone', 'engage', 'nivea deo', 'சென்ட்', 'ஸ்பிரே'],
            ['razor', 'blade', 'gillette', 'shaving cream', 'shaving foam', 'after shave', 'ரேசர்', 'பிளேடு'],
            ['sanitary pad', 'napkin', 'whisper', 'stayfree', 'sofy', 'நாப்கின்', 'பேட்'],
            ['diaper', 'pampers', 'huggies', 'mamy poko', 'டயபர்'],
            ['baby soap', 'baby powder', 'baby oil', 'baby lotion', 'johnsons', 'himalaya baby', 'cerelac', 'lactogen', 'பேபி பவுடர்', 'செரிலாக்'],
            ['wet wipes', 'wipes', 'வைப்ஸ்'],
            ['cotton', 'ear buds', 'cotton buds', 'பஞ்சு', 'பட்ஸ்'],
            ['comb', 'seepu', 'சீப்பு'],
            ['lip balm', 'vaseline', 'லிப் பாம்'],
            ['nail polish', 'nail cutter', 'நெயில் கட்டர்'],
            ['pain balm', 'amrutanjan', 'zandu balm', 'vicks', 'iodex', 'moov', 'volini', 'band aid', 'தைலம்', 'விக்ஸ்'],

            // --- 10. HOUSEHOLD, LAUNDRY, CLEANING & KITCHEN ESSENTIALS ---
            ['detergent', 'washing powder', 'surf', 'surf excel', 'tide', 'ariel', 'rin', 'wheel', 'henko', 'ponvandu', 'power soap', 'சலவை தூள்', 'சர்ஃப்'],
            ['washing soap', 'rin bar', 'wheel bar', 'detergent bar', 'துணி சோப்பு'],
            ['liquid detergent', 'ezee', 'ariel liquid', 'surf liquid', 'லிக்விட்'],
            ['fabric softener', 'comfort', 'கம்ஃபர்ட்'],
            ['neelam', 'ujala', 'robin blue', 'நீலம்', 'உஜாலா'],
            ['bleach', 'ala', 'rin ala', 'பிளீச்'],
            ['dishwash', 'vim', 'vim bar', 'vim liquid', 'pril', 'exo', 'பாத்திரம் கழுவும் சோப்பு', 'விம்'],
            ['scrubber', 'scotch brite', 'steel wool', 'ஸ்க்ரப்பர்'],
            ['floor cleaner', 'lizol', 'domex', 'phenyl', 'phenyle', 'பினாயில்', 'லைசால்'],
            ['toilet cleaner', 'harpic', 'ஹார்பிக்'],
            ['glass cleaner', 'colin', 'கோலின்'],
            ['room freshener', 'odonil', 'air wick', 'godrej aer', 'ரூம் ஸ்பிரே'],
            ['naphthalene', 'odour balls', 'அந்துருண்டை'],
            ['mosquito', 'good knight', 'all out', 'mortein', 'hit', 'kala hit', 'lal hit', 'odomos', 'tortoise', 'கொசு வர்த்தி', 'கொசு மருந்து'],
            ['broom', 'thudappam', 'துடைப்பம்'],
            ['mop', 'மாப்'],
            ['bucket', 'வாளி', 'பக்கெட்'],
            ['mug', 'மக்'],
            ['dustbin', 'குப்பை தொட்டி'],
            ['garbage bag', 'trash bag', 'குப்பை பை'],
            ['tissue', 'napkin paper', 'kitchen towel', 'toilet paper', 'டிஷ்யூ'],
            ['aluminium foil', 'foil', 'cling wrap', 'பாயில்'],
            ['matchbox', 'theepetti', 'தீப்பெட்டி'],
            ['candle', 'mezhuguvarthi', 'மெழுகுவர்த்தி'],
            ['gas lighter', 'lighter', 'லைட்டர்'],

            // --- 11. POOJA ITEMS ---
            ['agarbatti', 'oothuvathi', 'incense', 'cycle agarbatti', 'mangaldeep', 'ஊதுபத்தி'],
            ['karpooram', 'camphor', 'கற்பூரம்'],
            ['sambrani', 'dhoop', 'சாம்பிராணி'],
            ['vibhuthi', 'thiruneeru', 'விபூதி', 'திருநீறு'],
            ['kumkum', 'kungumam', 'குங்குமம்'],
            ['sandhanam', 'sandal paste', 'சந்தனம்'],
            ['deepam oil', 'vilakku ennai', 'தீபம் எண்ணெய்'],
            ['thiri', 'cotton wick', 'திரி'],
            ['panneer', 'rose water', 'பன்னீர்'],

            // --- 12. STATIONERY, ELECTRICAL & GENERAL DEPARTMENTAL STORE ---
            ['pen', 'ball pen', 'gel pen', 'reynolds', 'cello', 'parker', 'பேனா'],
            ['pencil', 'apsara', 'natraj', 'பென்சில்'],
            ['eraser', 'rubber', 'அழிப்பான்'],
            ['sharpener', 'ஷார்ப்னர்'],
            ['scale', 'ruler', 'ஸ்கேல்'],
            ['notebook', 'note', 'classmate', 'long size note', 'நோட்டு'],
            ['paper', 'a4 sheet', 'chart paper', 'பேப்பர்'],
            ['glue', 'fevicol', 'fevistick', 'fevikwik', 'பசை', 'ஃபெவிகால்'],
            ['tape', 'cello tape', 'டேப்'],
            ['marker', 'sketch pen', 'crayons', 'color pencil', 'ஸ்கெட்ச்'],
            ['stapler', 'pins', 'clips', 'ஸ்டேப்லர்'],
            ['scissors', 'kathirikol', 'கத்திரிக்கோல்'],
            ['school bag', 'lunch box', 'tiffin box', 'water bottle', 'டிபன் பாக்ஸ்'],
            ['battery', 'cell', 'duracell', 'eveready', 'nippo', 'பேட்டரி'],
            ['bulb', 'led bulb', 'philips', 'syska', 'tube light', 'பல்ப்'],
            ['extension box', 'plug', 'wire', 'பிளக்'],
            ['umbrella', 'kudai', 'குடை'],
            ['raincoat', 'ரெயின்கோட்'],
            ['slipper', 'chappal', 'செருப்பு'],
            ['towel', 'thundu', 'துண்டு'],
            ['hanger', 'ஹேங்கர்'],
            ['lock', 'poottu', 'பூட்டு'],
            ['plastic container', 'dabba', 'jar', 'bottle', 'டப்பா'],
            ['plate', 'tumbler', 'spoon', 'glass', 'cup', 'தட்டு', 'டம்ளர்', 'ஸ்பூன்'],
            ['toy', 'ball', 'பந்து', 'பொம்மை']
        ];

        // Pre-indexed O(1) lookup tables + distraction-tolerant fuzzy synonym matcher
        const VBK_SYN_EXACT_MAP = new Map();
        const VBK_SYN_PHONETIC_MAP = new Map();
        const VBK_SYN_ALL_TERMS = [];
        (function buildVbkSynonymIndex() {
            VBK_SYNONYM_GROUPS.forEach((grp, idx) => {
                grp.forEach(term => {
                    const t = term.toLowerCase().trim();
                    if (!t) return;
                    if (!VBK_SYN_EXACT_MAP.has(t)) VBK_SYN_EXACT_MAP.set(t, []);
                    VBK_SYN_EXACT_MAP.get(t).push(idx);
                    const pt = phoneticKey(t);
                    if (pt && pt.length >= 2) {
                        if (!VBK_SYN_PHONETIC_MAP.has(pt)) VBK_SYN_PHONETIC_MAP.set(pt, []);
                        const arr = VBK_SYN_PHONETIC_MAP.get(pt);
                        if (!arr.includes(idx)) arr.push(idx);
                    }
                    if (pt && pt.length >= 4 && !t.includes(' ')) {
                        VBK_SYN_ALL_TERMS.push({ t, pt, idx });
                    }
                });
            });
        })();

        function getSynonymGroupIds(word, allowFuzzy = false) {
            const hits = new Set();
            const w = (word || '').toLowerCase().trim();
            if (!w || w.length < 2) return hits;
            const exactArr = VBK_SYN_EXACT_MAP.get(w);
            if (exactArr) exactArr.forEach(id => hits.add(id));
            const pw = phoneticKey(w);
            if (pw && pw.length >= 2) {
                const phoArr = VBK_SYN_PHONETIC_MAP.get(pw);
                if (phoArr) phoArr.forEach(id => hits.add(id));
            }
            // If voice was distracted/mispronounced (e.g. "vegaayam", "vengay", "thakli"),
            // fuzzily connect it to the closest synonym group so it matches BOTH Tamil & English stock names!
            if (allowFuzzy && hits.size === 0 && pw && pw.length >= 4) {
                let bestId = -1;
                let bestSim = 0.74;
                for (const entry of VBK_SYN_ALL_TERMS) {
                    if (Math.abs(entry.pt.length - pw.length) > 3) continue;
                    const sim = fuzzyWordScore(w, entry.t);
                    if (sim > bestSim) {
                        bestSim = sim;
                        bestId = entry.idx;
                    }
                }
                if (bestId >= 0) hits.add(bestId);
            }
            return hits;
        }

        // =========================================================================
        // IN-BUILT MASTER UNIT TYPE DETECTOR (DATA SHEET FOR KG/G, L/ML, QTY/PCS)
        // =========================================================================
        const VBK_WEIGHT_KEYWORDS = new Set([
            'vengayam', 'onion', 'shallot', 'thakkali', 'tomato', 'urulaikizhangu', 'urulaikelambu', 'potato',
            'kathirikai', 'brinjal', 'vendakkai', 'okra', 'bhindi', 'murungakkai', 'drumstick', 'poondu', 'garlic',
            'inji', 'ginger', 'milagai', 'chilli', 'carrot', 'beans', 'beetroot', 'cabbage', 'cauliflower', 'gobi',
            'mullangi', 'radish', 'surakkai', 'peerkangai', 'pudalangai', 'pavakkai', 'poosanikai', 'pumpkin',
            'vazhaikkai', 'senai', 'seppankizhangu', 'sarkaraivalli', 'kothavarangai', 'avarakkai', 'kovakkai',
            'capsicum', 'vellari', 'cucumber', 'pattani', 'peas', 'kaalan', 'mushroom', 'solam', 'corn', 'nellikai', 'amla',
            'apple', 'banana', 'vazhaipazham', 'mango', 'maampazham', 'orange', 'sathukudi', 'mosambi', 'grapes', 'dherachai', 'thiratchai', 'drakshai',
            'pomegranate', 'madhulai', 'papaya', 'pappali', 'watermelon', 'tharpusani', 'muskmelon', 'kirni', 'pineapple', 'annasi',
            'guava', 'koyya', 'sapota', 'chikoo', 'custard', 'jackfruit', 'kiwi', 'strawberry', 'avocado', 'pear', 'plum', 'cherry', 'fig',
            'arisi', 'rice', 'ponni', 'basmati', 'gothumai', 'wheat', 'atta', 'maida', 'maavu', 'flour', 'besan', 'rava', 'sooji',
            'semiya', 'aval', 'poha', 'javvarisi', 'ragi', 'kambu', 'thinai', 'samai', 'varagu', 'kuthiraivali', 'oats',
            'paruppu', 'dal', 'dhal', 'toor', 'moong', 'urad', 'ulundhu', 'chana', 'masoor', 'pottukadalai', 'verkadalai', 'groundnut', 'peanut',
            'kondaikadalai', 'karamani', 'payaru', 'kollu', 'rajma', 'soya',
            'sarkarai', 'sugar', 'cheeni', 'vellam', 'jaggery', 'karupatti', 'kalkandu', 'uppu', 'salt', 'puli', 'tamarind',
            'manjal', 'turmeric', 'masala', 'powder', 'thool', 'podi', 'kadugu', 'mustard', 'seeragam', 'cumin', 'jeera',
            'sombu', 'fennel', 'vendhayam', 'fenugreek', 'milagu', 'pepper', 'elakkai', 'cardamom', 'krambu', 'cloves', 'pattai', 'cinnamon',
            'kasakasa', 'omam', 'ellu', 'sesame', 'varamilagai', 'badam', 'almond', 'mundhiri', 'cashew', 'kaju', 'pista', 'raisins', 'kishmish',
            'dates', 'perichampazham', 'walnut', 'anjeer', 'paneer', 'butter', 'vennai', 'cheese', 'murukku', 'mixture', 'sev', 'boondi', 'laddu', 'halwa', 'tea', 'coffee', 'chicken', 'kozhi', 'koli', 'mutton', 'kari', 'fish', 'meen', 'prawn', 'eraal', 'crab', 'nandu', 'beef', 'pork', 'karuvadu', 'liver', 'eeral'
        ]);
        const VBK_VOLUME_KEYWORDS = new Set([
            'paal', 'milk', 'aavin', 'hatsun', 'arokya', 'thayir', 'curd', 'yogurt', 'more', 'buttermilk',
            'ennai', 'oil', 'nallennai', 'gingelly', 'sunflower', 'olive', 'nei', 'ghee', 'then', 'honey',
            'thanni', 'water', 'bisleri', 'kinley', 'soda', 'pepsi', 'coke', 'cola', 'sprite', '7up', 'fanta', 'mirinda',
            'juice', 'maaza', 'frooti', 'slice', 'tropicana', 'appy', 'drink', 'shampoo', 'handwash', 'sanitizer',
            'lizol', 'domex', 'phenyl', 'harpic', 'colin', 'vinegar', 'sauce', 'ketchup', 'deepam', 'panneer'
        ]);

        function detectProductUnitFromSheet(name) {
            const clean = tamilToLatin((name || '').toLowerCase()).replace(/[^a-z0-9\s]/g, ' ').trim();
            if (!clean) return { unit: 'pcs', label: 'Qty (pcs)' };

            // Explicit unit written inside product name takes top priority (e.g. "Sakthi Masala 50g", "Milk 500ml", "Biscuit Pack")
            if (/\b(kg|kilo|gram|grams|gm|g)\b/i.test(clean)) return { unit: 'kg', label: 'Kg / Gram' };
            if (/\b(ltr|litre|liter|ml)\b/i.test(clean)) return { unit: 'l', label: 'Litre / ml' };
            if (/\b(pkt|pack|packet|box|bar|tube|piece|pcs|pc|tin|bottle|egg|muttai|mutta|soap|biscuit|chips|lays|maggi|noodles|chocolate|pen|pencil|note|battery|bulb)\b/i.test(clean)) {
                return { unit: 'pcs', label: 'Qty (pcs)' };
            }

            const words = clean.split(/\s+/).filter(Boolean);
            // Check synonym groups as well so "egg"/"muttai", "dherachai"/"grapes", "urulaikelambu"/"potato" all resolve identically!
            const synGroups = new Set();
            words.forEach(w => getSynonymGroupIds(w, true).forEach(id => synGroups.add(id)));
            getSynonymGroupIds(clean, true).forEach(id => synGroups.add(id));

            const expanded = new Set(words);
            synGroups.forEach(id => {
                (VBK_SYNONYM_GROUPS[id] || []).forEach(term => {
                    tamilToLatin(term.toLowerCase()).split(/\s+/).forEach(tw => expanded.add(tw));
                });
            });

            for (const w of expanded) {
                if (VBK_VOLUME_KEYWORDS.has(w)) return { unit: 'l', label: 'Litre / ml' };
            }
            for (const w of expanded) {
                if (VBK_WEIGHT_KEYWORDS.has(w)) return { unit: 'kg', label: 'Kg / Gram' };
            }
            return { unit: 'pcs', label: 'Qty (pcs)' };
        }

        // =========================================================================
        // FULL 1 TO 1,00,000 (1 LAKH) BILINGUAL NUMBER PARSER (ENGLISH + TAMIL + TANGLISH)
        // =========================================================================
        const VBK_NUM_WORDS = {
            // English 0-19
            'zero': 0, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
            'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10,
            'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15,
            'sixteen': 16, 'seventeen': 17, 'eighteen': 18, 'nineteen': 19,
            // English Tens
            'twenty': 20, 'thirty': 30, 'forty': 40, 'fourty': 40, 'fifty': 50,
            'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90,
            // Tanglish 1-19
            'oru': 1, 'onnu': 1, 'ondru': 1, 'onru': 1,
            'rendu': 2, 'irandu': 2, 'randu': 2,
            'moonu': 3, 'moondru': 3, 'moonru': 3,
            'naalu': 4, 'nalu': 4, 'naangu': 4, 'nangu': 4,
            'anju': 5, 'ainthu': 5, 'ainju': 5, 'anchu': 5,
            'aaru': 6, 'aru': 6,
            'ezhu': 7, 'elu': 7, 'yelu': 7, 'yezhu': 7,
            'ettu': 8, 'yettu': 8,
            'ombathu': 9, 'onbathu': 9, 'onpathu': 9, 'ombothu': 9,
            'pathu': 10, 'paththu': 10,
            'pathinonnu': 11, 'pathinondru': 11, 'padhinonnu': 11,
            'pannirendu': 12, 'pannendu': 12, 'panirendu': 12,
            'pathimoonu': 13, 'padhimoonu': 13,
            'pathinaalu': 14, 'pathinalu': 14, 'padhinaalu': 14,
            'pathinanju': 15, 'pathinainthu': 15, 'padhinanju': 15,
            'pathinaaru': 16, 'pathinaru': 16, 'padhinaaru': 16,
            'pathinezhu': 17, 'pathinelu': 17, 'padhinezhu': 17,
            'pathinettu': 18, 'padhinettu': 18,
            'pathombathu': 19, 'paththonbathu': 19, 'pathonbathu': 19,
            // Tanglish Tens & Compound Prefixes
            'irupathu': 20, 'iruvathu': 20, 'irupathi': 20, 'iruvathi': 20, 'irupath': 20,
            'muppathu': 30, 'muppathi': 30, 'muppath': 30,
            'naappathu': 40, 'nappathu': 40, 'naarpadhu': 40, 'naappathi': 40, 'nappathi': 40, 'naarpatti': 40,
            'aimbathu': 50, 'ambathu': 50, 'aimbathi': 50, 'ambathi': 50, 'aimpathu': 50, 'aimpathi': 50,
            'arupathu': 60, 'aruvathu': 60, 'arupathi': 60, 'aruvathi': 60,
            'ezhupathu': 70, 'elupathu': 70, 'ezhuvathu': 70, 'ezhupathi': 70, 'elupathi': 70,
            'enbathu': 80, 'embathu': 80, 'enpathi': 80, 'embathi': 80,
            'thonnooru': 90, 'thonnootri': 90, 'thonnoothi': 90, 'thonnur': 90,
            // Tanglish Hundreds (100 - 900)
            'nooru': 100, 'nuru': 100, 'nootri': 100, 'noothi': 100, 'nootru': 100,
            // Hindi 1-20 & tens (Latin/Romanized + Devanagari normalized)
            'ek': 1, 'do': 2, 'teen': 3, 'char': 4, 'paanch': 5, 'panch': 5, 'chhe': 6, 'chhah': 6,
            'saat': 7, 'sat': 7, 'aath': 8, 'ath': 8, 'nau': 9, 'das': 10,
            'gyarah': 11, 'barah': 12, 'terah': 13, 'chaudah': 14, 'pandrah': 15,
            'bees': 20, 'tees': 30, 'chalis': 40, 'pachas': 50,
            // Malayalam 1-10
            'onnu': 1, 'onnum': 1, 'rand': 2, 'randu': 2, 'moonnu': 3, 'moonn': 3,
            'naal': 4, 'naalu': 4, 'anch': 5, 'anchu': 5, 'anju': 5, 'aar': 6, 'aaru': 6,
            'ezh': 7, 'ezhu': 7, 'ettu': 8, 'onpathu': 9, 'pathu': 10,
            // Kannada 1-10
            'ondu': 1, 'eradu': 2, 'mooru': 3, 'nalku': 4, 'aidu': 5, 'aaru': 6, 'elu': 7, 'entu': 8, 'ombattu': 9, 'hattu': 10,
            'irunooru': 200, 'irunuru': 200, 'irunootri': 200, 'irunoothi': 200,
            'munnooru': 300, 'munnuru': 300, 'munnootri': 300, 'munnoothi': 300,
            'naanooru': 400, 'nanooru': 400, 'naanootri': 400, 'naanoothi': 400,
            'ainooru': 500, 'ainuru': 500, 'ainootri': 500, 'ainoothi': 500,
            'arunooru': 600, 'arunuru': 600, 'arunootri': 600, 'arunoothi': 600,
            'ezhunooru': 700, 'elunooru': 700, 'ezhunootri': 700, 'ezhunoothi': 700,
            'ennooru': 800, 'ennuru': 800, 'ennootri': 800, 'ennoothi': 800,
            'thollayiram': 900, 'thollayirathu': 900, 'thollayirathi': 900,
            // Tanglish Thousands Shortcut Words
            'rendayiram': 2000, 'irandayiram': 2000,
            'moonayiram': 3000, 'moondrayiram': 3000,
            'naalayiram': 4000, 'nangayiram': 4000,
            'anjayiram': 5000, 'aiyayiram': 5000,
            'aarayiram': 6000, 'ezhayiram': 7000, 'ettayiram': 8000,
            'ombathayiram': 9000, 'pathayiram': 10000, 'paththayiram': 10000
        };

        const VBK_MULT_WORDS = {
            'hundred': 100, 'hundreds': 100,
            'thousand': 1000, 'thousands': 1000, 'aayiram': 1000, 'ayiram': 1000, 'aayirathu': 1000, 'ayirathu': 1000, 'aayirathi': 1000,
            'lakh': 100000, 'lakhs': 100000, 'lac': 100000, 'lacs': 100000, 'latcham': 100000, 'laksham': 100000, 'ilatcham': 100000
        };

        // Split Tamil Unicode compound number words into clean space-separated tokens before converting 1..100,000
        function preNormalizeTamilUnicodeNumbers(str) {
            let s = str || '';
            const pairs = [
                // Lakhs & Thousands
                [/இலட்சம்|லட்சம்/g, ' latcham '],
                [/பத்தாயிரத்து|பத்தாயிரம்/g, ' 10000 '],
                [/ஒன்பதாயிரத்து|ஒன்பதாயிரம்/g, ' 9000 '],
                [/எட்டாயிரத்து|எட்டாயிரம்/g, ' 8000 '],
                [/ஏழாயிரத்து|ஏழாயிரம்/g, ' 7000 '],
                [/ஆறாயிரத்து|ஆறாயிரம்/g, ' 6000 '],
                [/ஐயாயிரத்து|ஐயாயிரம்|அஞ்சாயிரம்/g, ' 5000 '],
                [/நாலாயிரத்து|நான்காயிரம்|நாலாயிரம்/g, ' 4000 '],
                [/மூவாயிரத்து|மூவாயிரம்|மூணாயிரம்/g, ' 3000 '],
                [/இரண்டாயிரத்து|இரண்டாயிரம்|ரெண்டாயிரம்/g, ' 2000 '],
                [/ஆயிரத்து|ஆயிரத்தி|ஆயிரம்/g, ' aayiram '],
                // Hundreds (900 down to 100)
                [/தொள்ளாயிரத்து|தொள்ளாயிரத்தி|தொள்ளாயிரம்/g, ' 900 '],
                [/எண்ணூற்று|எண்ணூத்தி|எண்ணூறு/g, ' 800 '],
                [/எழுநூற்று|எழுநூத்தி|எழுநூறு/g, ' 700 '],
                [/அறுநூற்று|அறுநூத்தி|அறுநூறு/g, ' 600 '],
                [/ஐநூற்று|ஐநூத்தி|ஐநூறு/g, ' 500 '],
                [/நானூற்று|நானூத்தி|நானூறு/g, ' 400 '],
                [/முன்னூற்று|முன்னூத்தி|முன்னூறு/g, ' 300 '],
                [/இருநூற்று|இருநூத்தி|இருநூறு/g, ' 200 '],
                [/நூற்று|நூத்தி|நூறு/g, ' 100 '],
                // Tens (90 down to 20 — both standalone and compound prefixes!)
                [/தொண்ணூற்றி|தொண்ணூற்று|தொண்ணூறு/g, ' 90 '],
                [/எண்பத்தி|எண்பத்து|எண்பது|எம்பத்தி|எம்பது/g, ' 80 '],
                [/எழுபத்தி|எழுபத்து|எழுபது/g, ' 70 '],
                [/அறுபத்தி|அறுபத்து|அறுபது/g, ' 60 '],
                [/ஐம்பத்தி|ஐம்பத்து|ஐம்பது|அம்பத்தி|அம்பது/g, ' 50 '],
                [/நாற்பத்தி|நாற்பத்து|நாற்பது|நாப்பத்தி|நாப்பது/g, ' 40 '],
                [/முப்பத்தி|முப்பத்து|முப்பது/g, ' 30 '],
                [/இருபத்தி|இருபத்து|இருபது/g, ' 20 '],
                // Teens (11-19)
                [/பத்தொன்பது|பத்தொம்பது/g, ' 19 '],
                [/பதினெட்டு/g, ' 18 '],
                [/பதினேழு/g, ' 17 '],
                [/பதினாறு/g, ' 16 '],
                [/பதினைந்து|பதினஞ்சு/g, ' 15 '],
                [/பதினான்கு|பதினாலு/g, ' 14 '],
                [/பதின்மூன்று|பதிமூன்று|பதிமூனு/g, ' 13 '],
                [/பன்னிரண்டு|பன்னெண்டு/g, ' 12 '],
                [/பதினொன்று|பதினொன்னு/g, ' 11 '],
                // Single digits (1-10) — standalone word boundaries only
                [/(^|\s)(பத்து)(?=\s|$)/g, '$1 10 '],
                [/(^|\s)(ஒன்பது|ஒம்பது)(?=\s|$)/g, '$1 9 '],
                [/(^|\s)(எட்டு)(?=\s|$)/g, '$1 8 '],
                [/(^|\s)(ஏழு)(?=\s|$)/g, '$1 7 '],
                [/(^|\s)(ஆறு)(?=\s|$)/g, '$1 6 '],
                [/(^|\s)(ஐந்து|அஞ்சு)(?=\s|$)/g, '$1 5 '],
                [/(^|\s)(நான்கு|நாலு)(?=\s|$)/g, '$1 4 '],
                [/(^|\s)(மூன்று|மூனு|மூணு)(?=\s|$)/g, '$1 3 '],
                [/(^|\s)(இரண்டு|ரெண்டு)(?=\s|$)/g, '$1 2 '],
                [/(^|\s)(ஒன்று|ஒன்னு|ஒரு)(?=\s|$)/g, '$1 1 ']
            ];
            pairs.forEach(([rx, rep]) => { s = s.replace(rx, rep); });
            return s;
        }

        // Converts any sequence of English / Tamil / Tanglish number words (1 to 1,00,000) into exact digits
        function parseBilingualNumberSequences(str) {
            const tokens = (str || '').split(/\s+/).filter(Boolean);
            const out = [];
            let i = 0;

            while (i < tokens.length) {
                const tok = tokens[i];
                const isNumTok = (t) =>
                    /^\d+(?:\.\d+)?$/.test(t) ||
                    Object.prototype.hasOwnProperty.call(VBK_NUM_WORDS, t) ||
                    Object.prototype.hasOwnProperty.call(VBK_MULT_WORDS, t);

                if (!isNumTok(tok)) {
                    out.push(tok);
                    i++;
                    continue;
                }

                // Accumulate contiguous number phrase (e.g. "twenty five", "20 5", "one thousand two hundred fifty", "1 latcham")
                let total = 0;
                let current = 0;
                let hasDecimal = false;
                let decVal = null;
                let consumed = 0;

                while (i < tokens.length && isNumTok(tokens[i])) {
                    const t = tokens[i];
                    if (/^\d+\.\d+$/.test(t)) {
                        if (consumed > 0) break;
                        hasDecimal = true;
                        decVal = t;
                        consumed++;
                        i++;
                        break;
                    } else if (/^\d+$/.test(t)) {
                        const v = Number(t);
                        // If we already have a standalone integer like "20" followed by "5" (from Tamil இருபத்தி அஞ்சு -> 20 5), add them!
                        if (current > 0 && v < current && (current % 10 === 0 || current % 100 === 0 || current % 1000 === 0)) {
                            current += v;
                        } else if (current === 0) {
                            current = v;
                        } else {
                            break;
                        }
                    } else if (Object.prototype.hasOwnProperty.call(VBK_NUM_WORDS, t)) {
                        const v = VBK_NUM_WORDS[t];
                        if (current > 0 && v < current && (current % 10 === 0 || current % 100 === 0 || current % 1000 === 0)) {
                            current += v;
                        } else if (current === 0) {
                            current = v;
                        } else {
                            current += v;
                        }
                    } else if (Object.prototype.hasOwnProperty.call(VBK_MULT_WORDS, t)) {
                        const mult = VBK_MULT_WORDS[t];
                        if (mult === 100) {
                            current = (current === 0 ? 1 : current) * 100;
                        } else {
                            total += (current === 0 ? 1 : current) * mult;
                            current = 0;
                        }
                    }
                    consumed++;
                    i++;
                }

                if (hasDecimal) {
                    out.push(decVal);
                } else {
                    const finalNum = Math.min(100000, total + current);
                    out.push(String(finalNum));
                }
            }
            return out.join(' ');
        }

        window.vbkCleanVoiceHomophones = function (str) {
            let s = String(str || '').toLowerCase();
            // Common ASR mishearings of multi-digit Indian prices/weights and Tanglish item boundaries
            s = s.replace(/\b(to|too)\s+hundred\b/gi, '200')
                .replace(/\bfor\s+hundred\b/gi, '400')
                .replace(/\b(to|too)\s+fifty\b/gi, '250')
                .replace(/\bfor\s+fifty\b/gi, '450')
                .replace(/\b([1-9])\s+fifty\b/gi, (_, d) => String(Number(d) * 100 + 50))
                .replace(/\bwon\s+(?=(?:kg|kilo|kilos|g|gm|gms|gram|l|ltr|litre|ml|pcs|pc|piece|packet|pack|pkt|bottle|box|dozen|egg|eggs|mutta|muttai|tomato|thakkali|onion|vengayam|milk|paal|rice|arisi|oil|sugar|salt|soap|masala)\b)/gi, '1 ')
                .replace(/\b(?:to|too)\s+(?=(?:kg|kilo|kilos|g|gm|gms|gram|l|ltr|litre|ml|pcs|pc|piece|packet|pack|pkt|bottle|box|dozen|egg|eggs|mutta|muttai|tomato|thakkali|onion|vengayam|milk|paal|rice|arisi|oil|sugar|salt|soap|masala)\b)/gi, '2 ')
                .replace(/\bfor\s+(?=(?:kg|kilo|kilos|g|gm|gms|gram|l|ltr|litre|ml|pcs|pc|piece|packet|pack|pkt|bottle|box|dozen|egg|eggs|mutta|muttai|tomato|thakkali|onion|vengayam|milk|paal|rice|arisi|oil|sugar|salt|soap|masala)\b)/gi, '4 ')
                .replace(/\bate\s+(?=(?:kg|kilo|kilos|g|gm|gms|gram|l|ltr|litre|ml|pcs|pc|piece|packet|pack|pkt|bottle|box|dozen|egg|eggs|mutta|muttai|tomato|thakkali|onion|vengayam|milk|paal)\b)/gi, '8 ')
                .replace(/\bthe\s+kali\b|\bthak\s*kali\b|\btak\s*kali\b/gi, 'thakkali')
                .replace(/\bven\s+kayam\b|\bven\s+gayam\b/gi, 'vengayam')
                .replace(/\bva\s*zhai\s*pazham\b|\bvalai\s*pazham\b/gi, 'vazhaipazham')
                .replace(/\burulai\s+kizhangu\b|\burala\s*kilangu\b/gi, 'urulaikizhangu')
                .replace(/\bmudda\b|\bmudde\b|\bmotte\b/gi, 'muttai')
                .replace(/\bshakti\b|\bsakti\b/gi, 'sakthi');
            return s.replace(/\s+/g, ' ').trim();
        };

        function normalizeSpokenNumbers(str) {
            // Normalize regional Indic digits (Hindi Devanagari ०-९, Malayalam ൦-൯, Kannada ೦-೯, Tamil ௦-௯) to ASCII digits first
            let pre = String(str || '').replace(/[\u0966-\u096F]/g, d => String(d.charCodeAt(0) - 0x0966))
                .replace(/[\u0D66-\u0D6F]/g, d => String(d.charCodeAt(0) - 0x0D66))
                .replace(/[\u0CE6-\u0CEF]/g, d => String(d.charCodeAt(0) - 0x0CE6))
                .replace(/[\u0BE6-\u0BEF]/g, d => String(d.charCodeAt(0) - 0x0BE6));
            let s = window.vbkCleanVoiceHomophones(pre);

            // 1. Tamil, Hindi, Malayalam & Kannada Unicode commands, fractions & units
            const tamilDirectMap = [
                [/பில்\s*போடு|பில்லு|பில்|बिल/g, ' bill '],
                [/வேண்டாம்|வேணாம்|வேணா|குறை|மைனஸ்|எடு|நீக்கு|हटाओ|कम\s*करो|माइनस|निकालो|नहीं\s*चाहिए|വേണ്ട|കളയൂ|കുറയ്ക്കൂ|മാറ്റൂ|ಬೇಡ|ತೆಗೆದುಹಾಕು|ಕಡಿಮೆ\s*ಮಾಡು/g, ' vendam '],
                [/நிறுத்து|போதும்|रुको|बस/g, ' stop '],
                [/அரை\s*(கிலோ|kg)|आधा\s*(किलो|kg)|അര\s*(കിലോ|kg)|ಅರ್ಧ\s*(ಕೆಜಿ|ಕಿಲೋ|kg)/g, ' 0.5 kg '],
                [/கால்\s*(கிலோ|kg)|पाव\s*(किलो|kg)|പാവ്\s*(കിലോ|kg)|കാൽ\s*(കിലോ|kg)|ಕಾಲು\s*(ಕೆಜಿ|ಕಿಲೋ|kg)/g, ' 0.25 kg '],
                [/முக்கால்\s*(கிலோ|kg)|पौना\s*(किलो|kg)|മുക്കാൽ\s*(കിലോ|kg)|ಮುಕ್ಕಾಲು\s*(ಕೆಜಿ|ಕಿಲೋ|kg)/g, ' 0.75 kg '],
                [/ஒன்றரை\s*(கிலோ|kg)|डेढ़\s*(किलो|kg)|ഒന്നര\s*(കിലോ|kg)|ಒಂದೂವರೆ\s*(ಕೆಜಿ|ಕಿಲೋ|kg)/g, ' 1.5 kg '],
                [/அரை\s*(லிட்டர்|litre|liter)|आधा\s*(लीटर|litre|liter)|അര\s*(ലിറ്റർ|litre|liter)|ಅರ್ಧ\s*(ಲೀಟರ್|litre|liter)/g, ' 0.5 l '],
                [/கால்\s*(லிட்டர்|litre|liter)|കാൽ\s*(ലിറ്റർ|litre|liter)|ಕಾಲು\s*(ಲೀಟರ್|litre|liter)/g, ' 0.25 l '],
                [/அரை\s*(டஜன்|dozen)/g, ' 6 '],
                [/டஜன்|दर्जन/g, ' dozen '],
                [/கிலோ|किलो|കിലോ|ಕೆಜಿ|ಕಿಲೋ/g, ' kg '],
                [/கிராம்|ग्राम|ഗ്രാം|ಗ್ರಾಂ/g, ' g '],
                [/லிட்டர்|लीटर|ലിറ്റർ|ಲೀಟರ್/g, ' l '],
                [/மில்லி|मिली|മില്ലി|ಮಿಲಿ/g, ' ml '],
                [/பாக்கெட்|पैकेट|പാക്കറ്റ്|ಪ್ಯಾಕೆಟ್/g, ' packet '],
                [/பாட்டில்|बोतल|ബോട്ടിൽ|ಬಾಟಲ್/g, ' bottle '],
                [/பாக்ஸ்|बॉक्स/g, ' box '],
                [/கட்டு/g, ' bunch '],
                [/ரூபாய்|ரூபா|रुपये|रुपया|രൂപ|ರೂಪಾಯಿ/g, ' rs '],
                [/(^|\s)(அரை|आधा|അര|ಅರ್ಧ)(?=\s|$)/g, '$1 0.5 '],
                [/(^|\s)(கால்|पाव|കാൽ|ಕಾಲು)(?=\s|$)/g, '$1 0.25 '],
                [/(^|\s)(முக்கால்|മുക്കാൽ|ಮುಕ್ಕಾಲು)(?=\s|$)/g, '$1 0.75 '],
                [/மற்றும்|அப்புறம்|அப்றம்|और|പിന്നെ|മറ്റും|ಮತ್ತು/g, ' and '],
                // Hindi native number words
                [/(^|\s)(एक)(?=\s|$)/g, '$1 1 '], [/(^|\s)(दो)(?=\s|$)/g, '$1 2 '], [/(^|\s)(तीन)(?=\s|$)/g, '$1 3 '],
                [/(^|\s)(चार)(?=\s|$)/g, '$1 4 '], [/(^|\s)(पाँच|पांच)(?=\s|$)/g, '$1 5 '], [/(^|\s)(छह|छः)(?=\s|$)/g, '$1 6 '],
                [/(^|\s)(सात)(?=\s|$)/g, '$1 7 '], [/(^|\s)(आठ)(?=\s|$)/g, '$1 8 '], [/(^|\s)(नौ)(?=\s|$)/g, '$1 9 '],
                [/(^|\s)(दस)(?=\s|$)/g, '$1 10 '], [/(^|\s)(बीस)(?=\s|$)/g, '$1 20 '], [/(^|\s)(पचास)(?=\s|$)/g, '$1 50 '], [/(^|\s)(सौ)(?=\s|$)/g, '$1 100 '],
                // Malayalam native number words
                [/(^|\s)(ഒന്ന്|ഒരു)(?=\s|$)/g, '$1 1 '], [/(^|\s)(രണ്ട്|രണ്ടു)(?=\s|$)/g, '$1 2 '], [/(^|\s)(മൂന്ന്|മൂന്നു)(?=\s|$)/g, '$1 3 '],
                [/(^|\s)(നാല്|നാലു)(?=\s|$)/g, '$1 4 '], [/(^|\s)(അഞ്ച്|അഞ്ചു)(?=\s|$)/g, '$1 5 '], [/(^|\s)(ആറ്|ആറു)(?=\s|$)/g, '$1 6 '],
                [/(^|\s)(ഏഴ്|ഏഴു)(?=\s|$)/g, '$1 7 '], [/(^|\s)(എട്ട്|എട്ടു)(?=\s|$)/g, '$1 8 '], [/(^|\s)(ഒൻപത്|ഒമ്പത്)(?=\s|$)/g, '$1 9 '], [/(^|\s)(പത്ത്|പത്തു)(?=\s|$)/g, '$1 10 '],
                // Kannada native number words
                [/(^|\s)(ಒಂದು)(?=\s|$)/g, '$1 1 '], [/(^|\s)(ಎರಡು)(?=\s|$)/g, '$1 2 '], [/(^|\s)(ಮೂರು)(?=\s|$)/g, '$1 3 '],
                [/(^|\s)(ನಾಲ್ಕು)(?=\s|$)/g, '$1 4 '], [/(^|\s)(ಐದು)(?=\s|$)/g, '$1 5 '], [/(^|\s)(ಆರು)(?=\s|$)/g, '$1 6 '],
                [/(^|\s)(ಏಳು)(?=\s|$)/g, '$1 7 '], [/(^|\s)(ಎಂಟು)(?=\s|$)/g, '$1 8 '], [/(^|\s)(ಒಂಬತ್ತು)(?=\s|$)/g, '$1 9 '], [/(^|\s)(ಹತ್ತು)(?=\s|$)/g, '$1 10 ']
            ];
            tamilDirectMap.forEach(([rx, rep]) => { s = s.replace(rx, rep); });

            // 2. Full Tamil Unicode 1..1,00,000 numbers
            s = preNormalizeTamilUnicodeNumbers(s);

            // 3. Transliterate remaining Tamil Unicode product words to Latin
            if (/[\u0B80-\u0BFF]/.test(s)) {
                s = tamilToLatin(s);
            }

            // 4. Tanglish/English fractions
            s = s.replace(/\b(half|ara|arai|1\/2)\s*(kg|kilo|kilos|kilogram)\b/gi, '0.5 kg');
            s = s.replace(/\b(quarter|kaal|kal|1\/4)\s*(kg|kilo|kilos|kilogram)\b/gi, '0.25 kg');
            s = s.replace(/\b(mukkal|mukkall|3\/4)\s*(kg|kilo|kilos|kilogram)\b/gi, '0.75 kg');
            s = s.replace(/\b(onnarai|onnara|1\.5)\s*(kg|kilo|kilos|kilogram)\b/gi, '1.5 kg');
            s = s.replace(/\b(half|ara|arai|1\/2)\s*(l|ltr|litre|liter|litres|liters)\b/gi, '0.5 l');
            s = s.replace(/\b(quarter|kaal|kal|1\/4)\s*(l|ltr|litre|liter|litres|liters)\b/gi, '0.25 l');
            s = s.replace(/\b(half|ara|arai|1\/2)\s*(dozen|dajan)\b/gi, '6');
            s = s.replace(/(^|\s)(ara|arai|half)(?=\s|$)/gi, '$1 0.5 ');
            s = s.replace(/(^|\s)(kaal|quarter)(?=\s|$)/gi, '$1 0.25 ');
            s = s.replace(/(^|\s)(mukkal)(?=\s|$)/gi, '$1 0.75 ');

            // 5. Parse all English & Tamil/Tanglish numbers from 1 to 1,00,000!
            s = parseBilingualNumberSequences(s);
            return s.replace(/\s+/g, ' ').trim();
        }

        function matchStoreStockItemWithScore(phrase) {
            const prods = (currentUser && currentUser.products) || [];
            if (!prods.length || !phrase) return null;

            const cleanText = tamilToLatin((phrase || '').toLowerCase()).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
            if (!cleanText) return null;

            // Strip command, unit & packaging noise words when extracting candidate product tokens
            const stopWords = new Set([
                'kg', 'kilo', 'kilos', 'kilogram', 'g', 'gm', 'gms', 'gram', 'grams',
                'l', 'ltr', 'litre', 'liter', 'litres', 'liters', 'ml', 'millilitre', 'milliliter',
                'dozen', 'dajan', 'packet', 'pack', 'pkt', 'pouch', 'piece', 'pieces', 'pcs', 'pc',
                'bottle', 'box', 'tin', 'can', 'jar', 'bar', 'tube', 'strip', 'roll', 'bag', 'bunch', 'kattu',
                'rs', 'rupee', 'rupees', 'rooba', 'ruba',
                'vendam', 'venam', 'vena', 'remove', 'delete', 'edu', 'minus', 'kammi', 'cancel', 'kuraivu',
                'bill', 'podu', 'cash', 'upi', 'card', 'kadan', 'add', 'kudu', 'kudunga', 'venum', 'vendum', 'please', 'oru', 'onnu', 'plus', 'minus', 'increase', 'decrease', 'extra', 'innum', 'add', 'remove', 'delete', 'removeall'
            ]);
            const tokens = cleanText.split(' ').filter(t => t && !/^\d+(?:\.\d+)?$/.test(t) && !stopWords.has(t));
            if (!tokens.length) return null;

            // Build unigrams + bigrams + trigrams from spoken text
            const spokenUnits = [...tokens];
            for (let i = 0; i < tokens.length - 1; i++) {
                spokenUnits.push(tokens[i] + ' ' + tokens[i + 1]);
            }
            for (let i = 0; i < tokens.length - 2; i++) {
                spokenUnits.push(tokens[i] + ' ' + tokens[i + 1] + ' ' + tokens[i + 2]);
            }

            // Collect synonym groups of spoken tokens (fuzzy enabled for voice distractions!)
            const spokenSynGroups = new Set();
            spokenUnits.forEach(u => getSynonymGroupIds(u, true).forEach(id => spokenSynGroups.add(id)));

            let bestProd = null;
            let bestScore = 0;

            for (const p of prods) {
                const pnRaw = tamilToLatin((p.name || '').toLowerCase()).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
                if (!pnRaw) continue;
                const pWords = pnRaw.split(' ').filter(w => w.length >= 2);
                let score = 0;

                // 1. Exact full product name match
                if (cleanText.includes(pnRaw)) {
                    score = Math.max(score, 1.0 + Math.min(0.15, pnRaw.length * 0.01));
                }

                // 2. Two-way synonym match (e.g. spoken "onion" / "வெங்காயம்" / "venkayam" <-> stock "Vengayam")
                const prodSynGroups = new Set();
                getSynonymGroupIds(pnRaw).forEach(id => prodSynGroups.add(id));
                pWords.forEach(pw => getSynonymGroupIds(pw).forEach(id => prodSynGroups.add(id)));
                for (const sg of prodSynGroups) {
                    if (spokenSynGroups.has(sg)) {
                        score = Math.max(score, 0.94);
                    }
                }

                // 3. Phonetic + Fuzzy Levenshtein similarity on full name & individual words
                for (const su of spokenUnits) {
                    if (su.length < 2) continue;
                    const fullSim = fuzzyWordScore(su, pnRaw);
                    const fullMin = Math.min(su.length, pnRaw.length) <= 3 ? 0.88 : 0.68;
                    if (fullSim >= fullMin) score = Math.max(score, fullSim);

                    for (const pw of pWords) {
                        if (pw.length < 2) continue;
                        const wSim = fuzzyWordScore(su, pw);
                        const minReq = Math.min(su.length, pw.length) <= 3 ? 0.88 : (Math.min(su.length, pw.length) <= 4 ? 0.76 : 0.64);
                        if (wSim >= minReq) {
                            score = Math.max(score, wSim * (pWords.length > 1 ? 0.95 : 1.0));
                        }
                    }
                }

                // Multi-word boost (e.g. "Sakthi Masala", "Surf Excel", "Aavin Milk", "Good Day Biscuit")
                if (pWords.length >= 2) {
                    let matchedWords = 0;
                    for (const pw of pWords) {
                        if (tokens.some(t => fuzzyWordScore(t, pw) >= 0.72)) matchedWords++;
                    }
                    if (matchedWords === pWords.length) {
                        score = Math.max(score, 0.99);
                    } else if (matchedWords > 0 && pWords.length > 1) {
                        score = Math.max(score, 0.72 + 0.15 * (matchedWords / pWords.length));
                    }
                }

                if (score > bestScore) {
                    bestScore = score;
                    bestProd = p;
                }
            }

            return bestScore >= 0.75 ? { prod: bestProd, score: bestScore } : null;
        }

        function matchStoreStockItem(phrase) {
            const res = matchStoreStockItemWithScore(phrase);
            return res ? res.prod : null;
        }

        function parseSpokenQtyAndWeight(clean, prod) {
            const gramM = clean.match(/(\d+(?:\.\d+)?)\s*(g|gm|gms|gram|grams)\b/i);
            const kgM = clean.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|kilogram|kilograms)\b/i);
            const mlM = clean.match(/(\d+(?:\.\d+)?)\s*(ml|millilitre|milliliter)\b/i);
            const ltrM = clean.match(/(\d+(?:\.\d+)?)\s*(l|ltr|litre|liter|litres|liters)\b/i);
            const dozM = clean.match(/(?:(\d+(?:\.\d+)?)\s*)?\b(dozen|dajan)\b/i);
            const rsM = clean.match(/(\d+(?:\.\d+)?)\s*(rs|rupees|rupee|rooba|ruba)\b/i);
            const qtyM = clean.match(/(\d+(?:\.\d+)?)/);

            if (rsM && prod && Number(prod.sell) > 0) {
                const rs = Math.round(Number(rsM[1]));
                const qtyKg = Number((rs / prod.sell).toFixed(3));
                const grams = Math.round(qtyKg * 1000);
                return { qty: qtyKg, isWeight: true, customSubtotal: rs, label: `${grams}g (₹${rs})` };
            }
            if (gramM) {
                const g = Number(gramM[1]);
                const qtyKg = Number((g / 1000).toFixed(3));
                return { qty: qtyKg, isWeight: true, customSubtotal: null, label: `${g}g` };
            }
            if (kgM) {
                const kg = Number(kgM[1]);
                return { qty: Number(kg.toFixed(3)), isWeight: true, customSubtotal: null, label: `${kg}kg` };
            }
            if (mlM) {
                const ml = Number(mlM[1]);
                const qtyL = Number((ml / 1000).toFixed(3));
                return { qty: qtyL, isWeight: true, customSubtotal: null, label: `${ml}ml` };
            }
            if (ltrM) {
                const ltr = Number(ltrM[1]);
                return { qty: Number(ltr.toFixed(3)), isWeight: true, customSubtotal: null, label: `${ltr}L` };
            }
            if (dozM) {
                const dCount = dozM[1] ? Number(dozM[1]) : 1;
                const pcs = Math.round(dCount * 12);
                return { qty: pcs, isWeight: false, customSubtotal: null, label: `${pcs} pcs` };
            }
            if (qtyM) {
                const qNum = Number(qtyM[1]);
                const isFrac = qNum > 0 && qNum < 1;
                return { qty: Number(qNum.toFixed(3)), isWeight: isFrac, customSubtotal: null, label: isFrac ? `${Math.round(qNum * 1000)}g` : `${qNum}` };
            }
            return { qty: 1, isWeight: false, customSubtotal: null, label: '1' };
        }

        function handleBillingVoiceSpoken(raw) {
            const q = normalizeSpokenNumbers(raw);
            if (!q || !currentUser) return;
            if (/(^|\s)(stop|podhum|bye|close|exit|niruthu)(\s|$)/.test(q)) { stopBillingAi(); return; }
            if (/(clear cart|cart clear|cancel bill)/.test(q)) { clearCart(); playQuickAddBeep(); setBillingAiStatus('🗑️ Cart cleared — please say the next item'); return; }
            if (/\b(bill podu|bill pannu|save bill|complete bill|checkout|final bill|cash bill|upi bill|card bill|kadan bill)\b/i.test(q) && !matchStoreStockItem(q)) {
                if ((currentUser.cart || []).length) { const mode = (q.includes('upi') || q.includes('gpay') || q.includes('phonepe')) ? 'UPI' : q.includes('card') ? 'Card' : q.includes('kadan') ? 'Kadan' : 'Cash'; const tot = getCartTotal(); checkoutBill(mode); playQuickAddBeep(); setBillingAiStatus(`✅ ${mode === 'Kadan' ? 'Credit' : mode} Bill ₹${tot} opened in full screen!`); }
                else setBillingAiStatus('⚠️ Cart is empty — please say an item');
                return;
            }
            // Only act on a completed transcript. Never commit interim speech.
            const chunks = q.split(/,|\band\b|\bapram\b|\bappuram\b/i).map(x => x.trim()).filter(Boolean);
            const messages = [];
            for (const rawChunk of chunks) {
                const clean = rawChunk.trim(); if (!clean) continue;
                const scored = matchStoreStockItemWithScore(clean);
                if (!scored || scored.score < 0.50) continue;
                const prod = scored.prod;
                const parsed = parseSpokenQtyAndWeight(clean, prod);
                const hasQty = /(\d+(?:\.\d+)?\s*(?:kg|kilo|kilos|g|gm|gms|gram|grams|ml|l|ltr|litre|liter|pcs|pc|packet|pack|bags?|bottles?|dozen)?\b)/i.test(clean) || /\b(half|ara|arai|quarter|kaal|mukkal|one|two|three|four|five|six|seven|eight|nine|ten|oru|onnu|rendu|moonu|naalu|anju|aaru|ezhu|ettu|pathu|irupathu|muppathu|aimbathu)\b/i.test(clean);
                const isMinus = /(^|\s)(minus|remove|delete|kurai|kammi|vendam|venam|edu)(\s|$)/i.test(clean) || /(?:^|\s)-\s*\d/i.test(clean);
                const isPlus = /(^|\s)(plus|increase|extra|add|innum)(\s|$)/i.test(clean) || /\+\s*\d/i.test(clean);
                const idx = (currentUser.cart || []).findIndex(c => String(c.productId) === String(prod.id));
                const current = idx >= 0 ? Number(currentUser.cart[idx].qty || 0) : 0;
                if (isMinus) {
                    if (idx < 0) { messages.push(`⚠️ ${prod.name} is not in the cart`); continue; }
                    const removeAll = /\b(remove|delete|edu|vendam|venam)\b/i.test(clean) && !hasQty;
                    const amount = removeAll ? current : parsed.qty;
                    const next = Number((current - amount).toFixed(3));
                    if (next <= 0) { currentUser.cart.splice(idx, 1); messages.push(`➖ ${prod.name} removed`); } else { currentUser.cart[idx].qty = next; messages.push(`➖ ${prod.name} -${amount} (Bal: ${next})`); }
                    saveUser(); renderAll(); continue;
                }
                const addQty = hasQty ? parsed.qty : 1;
                const stock = Number(prod.stock || 0);
                const target = isPlus ? current + addQty : (idx >= 0 && hasQty ? current + addQty : (idx >= 0 ? current + 1 : addQty));
                if (stock > 0 && target > stock) { messages.push(`⚠️ ${prod.name}: only ${stock} in stock`); continue; }
                if (idx >= 0 && !isPlus && hasQty) { currentUser.cart[idx].qty = target; saveUser(); renderAll(); }
                else addToCart(prod.id, addQty);
                messages.push(`✅ ${prod.name} +${addQty} → Cart ${target}`);
            }
            if (messages.length) {
                playQuickAddBeep();
                const statusStr = `${messages.join(' | ')} • Total: ₹${getCartTotal()}`;
                setBillingAiStatus(statusStr);
                const fsSt = document.getElementById('fsAiStatusLine');
                if (fsSt) fsSt.textContent = statusStr;
                if (typeof renderFsAiCartV62 === 'function') renderFsAiCartV62();
            } else {
                const missStr = `🎤 "${raw}" — no close product match found.`;
                setBillingAiStatus(missStr);
                const fsSt = document.getElementById('fsAiStatusLine');
                if (fsSt) fsSt.textContent = missStr;
            }
        }

        // NOTES & DIGITAL HANDWRITING BILL / STOCK SEARCH PAD
        window._notesSubMode = 'typing';
        window._sketchPadMode = 'note';
        window._sketchParsedItems = [];
        let sketchCtx = null, sketchDrawing = false, sketchColor = '#0f172a', sketchHistory = [];

        function setNotesSubMode(m) {
            window._notesSubMode = m;
            openAdvTool('notes');
        }

        function openSketchPad(mode) {
            window._sketchPadMode = mode || 'note';
            window._sketchParsedItems = [];
            closeProfileDrawer();
            const modal = document.getElementById('sketchNotesModal');
            modal.classList.remove('hidden');
            const badge = document.getElementById('sketchModeBadge');
            if (badge) {
                badge.textContent = mode === 'bill' ? '🧾 Write Bill Mode' : (mode === 'stock' ? '🔍 Draw Stock Search' : '📝 Sketch Pad');
            }
            const resBar = document.getElementById('sketchAiResultBar');
            if (resBar) resBar.classList.toggle('hidden', window._sketchPadMode === 'note');
            const btnStock = document.getElementById('btnApplySketchStock');
            if (btnStock) btnStock.classList.toggle('hidden', window._sketchPadMode !== 'stock');
            const txtBox = document.getElementById('sketchRecognizedText');
            if (txtBox) txtBox.value = '';
            const prev = document.getElementById('sketchMatchedPreview');
            if (prev) prev.innerHTML = '';
            const stEl = document.getElementById('sketchAiStatusText');
            if (stEl) {
                stEl.textContent = mode === 'stock'
                    ? 'Draw product name on the white canvas, then tap "Search Stock".'
                    : 'Write items/qty/price on the canvas (e.g. "Milk 2 60"), then tap "Digital Bill".';
            }
            const canvas = document.getElementById('sketchCanvas');
            const rect = canvas.parentElement.getBoundingClientRect();
            canvas.width = Math.max(320, Math.floor(rect.width));
            canvas.height = Math.max(260, Math.floor(rect.height));
            sketchCtx = canvas.getContext('2d');
            sketchCtx.fillStyle = '#ffffff';
            sketchCtx.fillRect(0, 0, canvas.width, canvas.height);
            sketchCtx.lineCap = 'round';
            sketchCtx.lineJoin = 'round';
            sketchHistory = [canvas.toDataURL()];
            bindSketchEvents(canvas);
        }

        function closeSketchPad() {
            const prevMode = window._sketchPadMode;
            document.getElementById('sketchNotesModal').classList.add('hidden');
            if (prevMode === 'note') {
                openProfileDrawer();
                window._notesSubMode = 'sketch';
                openAdvTool('notes');
            }
        }

        function parseHandwrittenTextToItems(rawText) {
            const lines = String(rawText || '').split(/[\r\n,;]+/).map(s => s.trim()).filter(Boolean);
            const prods = (window.currentUser && Array.isArray(currentUser.products)) ? currentUser.products : [];
            const out = [];
            const charBigrams = (str) => {
                const s = String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
                if (s.length < 2) return s ? [s] : [];
                const bg = [];
                for (let i = 0; i < s.length - 1; i++) bg.push(s.slice(i, i + 2));
                return bg;
            };
            const diceSim = (a, b) => {
                const la = String(a || '').toLowerCase().replace(/[^a-z0-9]/g, '');
                const lb = String(b || '').toLowerCase().replace(/[^a-z0-9]/g, '');
                if (!la || !lb) return 0;
                if (la === lb) return 1;
                if (la.length >= 3 && (lb.includes(la) || la.includes(lb))) return 0.88;
                const ba = charBigrams(la), bb = charBigrams(lb);
                if (!ba.length || !bb.length) return 0;
                const counts = {};
                ba.forEach(x => { counts[x] = (counts[x] || 0) + 1; });
                let hits = 0;
                bb.forEach(x => { if (counts[x] > 0) { hits++; counts[x]--; } });
                return (2 * hits) / (ba.length + bb.length);
            };
            const fuzzyFindProduct = (query) => {
                const q = String(query || '').trim().toLowerCase();
                if (!q || q.length < 2 || !prods.length) return { best: null, suggestions: [] };
                // Exact & substring check first
                const exact = prods.find(p => String(p.name || '').toLowerCase() === q)
                    || prods.find(p => {
                        const pn = String(p.name || '').toLowerCase();
                        return pn.includes(q) || (pn.length >= 3 && q.includes(pn));
                    });
                if (exact) return { best: exact, suggestions: [exact] };
                // Ranked bigram similarity for noisy handwriting OCR (e.g. "T0mato"->"Tomato", "MiIk"->"Milk")
                const scored = prods.map(p => ({ p, score: diceSim(q, p.name) }))
                    .filter(x => x.score >= 0.44)
                    .sort((a, b) => b.score - a.score);
                const top = scored[0];
                const best = (top && top.score >= 0.56) ? top.p : null;
                return { best, suggestions: scored.slice(0, 3).map(x => x.p) };
            };

            for (const rawLine of lines) {
                // Strip stray OCR symbol garbage & normalize embedded OCR digit-inside-word typos (e.g. "T0mato"->"Tomato", "Mi1k"->"Milk") without touching "500g"/"2kg"
                let line = rawLine.replace(/[|~_`^{}[\]<>\\]+/g, ' ').replace(/\s+/g, ' ').trim();
                line = line.split(' ').map(tok => {
                    if (/^\d+(?:\.\d+)?(?:kg|g|gm|gms|grams?|l|ltr|ml|pcs?|pack)?$/i.test(tok)) return tok;
                    if (!/[a-z]/i.test(tok)) return tok;
                    return tok.replace(/0/g, 'o').replace(/1/g, 'l').replace(/5/g, 's').replace(/8/g, 'b');
                }).join(' ');
                if (!line || line.length < 2) continue;
                let qty = 1, explicitRate = null;
                const priceMatch = line.match(/(?:₹|rs\.?|rupees?|ruba|@)\s*(\d+(?:\.\d+)?)/i);
                let cleaned = line;
                if (priceMatch) {
                    explicitRate = Number(priceMatch[1]);
                    cleaned = cleaned.replace(priceMatch[0], ' ');
                }
                const wtMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*(kg|g|gm|gms|grams?|l|ltr|ml|pcs?|pack)/i);
                if (wtMatch) {
                    const n = Number(wtMatch[1]);
                    const u = wtMatch[2].toLowerCase();
                    if (u === 'g' || u === 'gm' || u === 'gms' || u.startsWith('gram') || u === 'ml') qty = Math.max(0.01, +(n / 1000).toFixed(3));
                    else if (n > 0) qty = n;
                    cleaned = cleaned.replace(wtMatch[0], ' ');
                } else {
                    const numTokens = cleaned.split(/\s+/).filter(t => /^\d+(?:\.\d+)?$/.test(t));
                    if (numTokens.length >= 2 && explicitRate === null) {
                        qty = Math.max(0.5, Number(numTokens[numTokens.length - 2]));
                        explicitRate = Number(numTokens[numTokens.length - 1]);
                        cleaned = cleaned.replace(new RegExp('(?:^|\\s)' + numTokens[numTokens.length - 1] + '(?=\\s|$)'), ' ').replace(new RegExp('(?:^|\\s)' + numTokens[numTokens.length - 2] + '(?=\\s|$)'), ' ');
                    } else if (numTokens.length === 1) {
                        const val = Number(numTokens[0]);
                        if (val > 0 && val <= 50) qty = val;
                        else if (val > 50 && explicitRate === null) explicitRate = val;
                        cleaned = cleaned.replace(new RegExp('(?:^|\\s)' + numTokens[0] + '(?=\\s|$)'), ' ');
                    }
                }
                const nameClean = cleaned.replace(/[^\p{L}\p{N}\s\-&./]/gu, ' ').replace(/\s+/g, ' ').trim();
                if (!nameClean || (nameClean.length < 2 && explicitRate === null)) continue;
                const { best, suggestions } = fuzzyFindProduct(nameClean);
                let match = best;
                if (!match && typeof window.matchStoreStockItem === 'function') {
                    match = window.matchStoreStockItem(nameClean);
                }
                const finalRate = explicitRate !== null && explicitRate > 0 ? explicitRate : (match ? Number(match.sell || 0) : 0);
                out.push({
                    product: match || null,
                    suggestions: suggestions || [],
                    rawName: nameClean,
                    name: match ? match.name : (nameClean || 'Written Item'),
                    qty: qty > 0 ? qty : 1,
                    rate: finalRate,
                    isOverride: explicitRate !== null && explicitRate > 0 && (!match || Number(match.sell) !== explicitRate)
                });
            }
            return out;
        }
        window.parseHandwrittenTextToItems = parseHandwrittenTextToItems;

        function snapSketchItemToProduct(idx, prodId) {
            const it = (window._sketchParsedItems || [])[idx];
            const p = (currentUser?.products || []).find(x => String(x.id) === String(prodId));
            if (!it || !p) return;
            it.product = p;
            it.name = p.name;
            if (!it.isOverride) it.rate = Number(p.sell || 0);
            renderSketchParsedPreview();
        }
        window.snapSketchItemToProduct = snapSketchItemToProduct;

        function renderSketchParsedPreview() {
            const list = window._sketchParsedItems || [];
            const box = document.getElementById('sketchMatchedPreview');
            if (!box) return;
            box.innerHTML = list.length ? list.map((it, i) => `
                <div class="p-2 rounded-xl bg-slate-800/90 border border-white/10 space-y-1.5 text-xs">
                  <div class="flex items-center justify-between gap-2">
                    <div class="min-w-0 flex-1">
                        <div class="font-extrabold text-white truncate">${admEscHtml(it.name)}</div>
                        <div class="text-[10px] ${it.product ? 'text-emerald-300' : 'text-amber-300'} font-bold">${it.product ? '✓ Stock Matched (₹' + Number(it.product.sell || 0) + ')' : '✍️ Tap match below or enter Rate'}</div>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <input type="number" step="any" min="0.1" value="${it.qty}" onchange="window._sketchParsedItems[${i}].qty=Math.max(0.1,Number(this.value)||1)" class="w-14 px-1.5 py-1 rounded bg-slate-950 border border-white/15 text-white text-center font-bold text-[11px]" />
                        <span class="text-slate-400">×</span>
                        <input type="number" step="any" min="0" value="${it.rate}" onchange="window._sketchParsedItems[${i}].rate=Math.max(0,Number(this.value)||0)" class="w-16 px-1.5 py-1 rounded bg-slate-950 border border-white/15 text-emerald-300 text-center font-bold text-[11px]" />
                    </div>
                  </div>
                  ${!it.product && Array.isArray(it.suggestions) && it.suggestions.length ? `
                    <div class="flex flex-wrap items-center gap-1 pt-1 border-t border-white/10">
                        <span class="text-[9.5px] text-slate-400 font-bold">Did you mean:</span>
                        ${it.suggestions.map(sp => `<button type="button" onclick="snapSketchItemToProduct(${i}, '${String(sp.id).replace(/'/g, "\\'")}')" class="px-2 py-0.5 rounded-lg bg-indigo-500/25 border border-indigo-400/40 text-indigo-200 text-[10px] font-bold">${admEscHtml(sp.name)} ₹${Number(sp.sell || 0)}</button>`).join('')}
                    </div>` : ''}
                </div>`).join('') : '<div class="text-[11px] text-slate-400">No items matched yet — write clearly along the guide lines or edit text above.</div>';
        }

        function reparseSketchTextToItems() {
            const raw = document.getElementById('sketchRecognizedText')?.value || '';
            window._sketchParsedItems = parseHandwrittenTextToItems(raw);
            renderSketchParsedPreview();
        }
        window.reparseSketchTextToItems = reparseSketchTextToItems;

        function applySketchMatchedToCart() {
            if (!window.currentUser) return;
            if (!window._sketchParsedItems.length) reparseSketchTextToItems();
            const list = (window._sketchParsedItems || []).filter(it => it.name && (it.rate > 0 || it.product));
            if (!list.length) return alert('Write or type at least one product with stock match or rate first.');
            let added = 0;
            for (const it of list) {
                if (typeof window.vbkMergeOrPushCartItem === 'function') {
                    window.vbkMergeOrPushCartItem(currentUser.cart, {
                        productId: it.product ? it.product.id : ('sketch-' + Date.now() + '-' + added),
                        name: it.name,
                        qty: it.qty,
                        price: it.rate,
                        isOverridePrice: Boolean(it.isOverride)
                    });
                } else {
                    currentUser.cart = currentUser.cart || [];
                    currentUser.cart.push({ id: it.product ? it.product.id : ('sketch-' + Date.now()), name: it.name, qty: it.qty, price: it.rate });
                }
                added++;
            }
            saveUser();
            renderAll();
            if (typeof updateAllTopCartCounters === 'function') updateAllTopCartCounters();
            if (typeof jumpToLiveBillCartHdr === 'function') jumpToLiveBillCartHdr();
            else closeSketchPad();
            if (typeof showBillingAiToast === 'function') showBillingAiToast(`✍️ Added ${added} handwritten item(s) to Bill Cart!`, true);
        }
        window.applySketchMatchedToCart = applySketchMatchedToCart;

        function applySketchQueryToStocks() {
            const raw = (document.getElementById('sketchRecognizedText')?.value || '').trim();
            const query = raw.split(/[\r\n]/)[0]?.replace(/\d+/g, '').trim() || raw;
            if (!query) return alert('Write a product name to search stocks.');
            closeSketchPad();
            setAppMode('simple');
            setSimpleTab('stocks_ai');
            const simInp = document.getElementById('simStockSearch');
            if (simInp) { simInp.value = query; if (typeof renderSimpleAllStocks === 'function') renderSimpleAllStocks(); }
            const fsInp = document.getElementById('fsStockSearchV95');
            if (fsInp) { fsInp.value = query; if (typeof renderFsAllStocksGrid === 'function') renderFsAllStocksGrid(); }
        }
        window.applySketchQueryToStocks = applySketchQueryToStocks;

        function extractCrispSketchForOcr(canvas) {
            const w = canvas.width, h = canvas.height;
            const ctx = canvas.getContext('2d');
            const imgData = ctx.getImageData(0, 0, w, h);
            const d = imgData.data;
            let minX = w, minY = h, maxX = -1, maxY = -1;
            for (let y = 0; y < h; y++) {
                const rowOff = y * w * 4;
                for (let x = 0; x < w; x++) {
                    const p = rowOff + x * 4;
                    if (d[p] < 225 || d[p + 1] < 225 || d[p + 2] < 225) {
                        if (x < minX) minX = x;
                        if (x > maxX) maxX = x;
                        if (y < minY) minY = y;
                        if (y > maxY) maxY = y;
                    }
                }
            }
            if (maxX < minX || maxY < minY) return null;
            const pad = 28;
            const sx = Math.max(0, minX - pad), sy = Math.max(0, minY - pad);
            const sw = Math.min(w - sx, (maxX - minX) + pad * 2);
            const sh = Math.min(h - sy, (maxY - minY) + pad * 2);
            const scale = (sw < 600 && sh < 400) ? 2 : 1.5;
            const out = document.createElement('canvas');
            out.width = Math.max(120, Math.round(sw * scale));
            out.height = Math.max(80, Math.round(sh * scale));
            const octx = out.getContext('2d');
            octx.fillStyle = '#ffffff';
            octx.fillRect(0, 0, out.width, out.height);
            octx.drawImage(canvas, sx, sy, sw, sh, 0, 0, out.width, out.height);
            // Binarize to razor-sharp black strokes on pure white for higher OCR/Vision accuracy
            const od = octx.getImageData(0, 0, out.width, out.height);
            const px = od.data;
            for (let i = 0; i < px.length; i += 4) {
                const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
                const v = lum < 215 ? 0 : 255;
                px[i] = px[i + 1] = px[i + 2] = v;
                px[i + 3] = 255;
            }
            octx.putImageData(od, 0, 0);
            return out;
        }

        async function recognizeSketchContent(targetMode) {
            window._sketchPadMode = targetMode || window._sketchPadMode || 'bill';
            const resBar = document.getElementById('sketchAiResultBar');
            const stEl = document.getElementById('sketchAiStatusText');
            const txtBox = document.getElementById('sketchRecognizedText');
            const btnStock = document.getElementById('btnApplySketchStock');
            if (resBar) resBar.classList.remove('hidden');
            if (btnStock) btnStock.classList.toggle('hidden', window._sketchPadMode !== 'stock');
            if (stEl) stEl.textContent = '✨ Reading your digital handwriting cleanly...';

            const canvas = document.getElementById('sketchCanvas');
            if (!canvas) return;
            const hi = extractCrispSketchForOcr(canvas);
            if (!hi) {
                if (stEl) stEl.textContent = '✍️ Canvas is empty — write clearly along the lines or type items below.';
                return;
            }
            const dataUrl = hi.toDataURL('image/png');
            const b64 = dataUrl.split(',')[1] || '';

            let rawText = '';
            let edgeStructuredItems = null;
            const prods = (currentUser?.products || []);

            // Stage 1: Online Edge Function (Gemini Vision handwriting OCR) — zero user API key required!
            if (navigator.onLine && b64 && typeof window._vbkInvokeEdgeAiBilling === 'function') {
                try {
                    const inv = typeof window._vbkBuildCompactEdgeInventory === 'function'
                        ? window._vbkBuildCompactEdgeInventory(prods, 220)
                        : prods.slice(0, 120).map(p => ({ id: String(p.id), name: p.name, sell_price: p.sell }));
                    const edgeRes = await window._vbkInvokeEdgeAiBilling({
                        mode: 'handwriting',
                        imageBase64: b64,
                        mimeType: 'image/png',
                        inventory: inv
                    }, 11000);
                    if (edgeRes && edgeRes.ok && edgeRes.data) {
                        if (typeof edgeRes.data.raw_text === 'string' && edgeRes.data.raw_text.trim()) {
                            rawText = edgeRes.data.raw_text.trim();
                        }
                        if (Array.isArray(edgeRes.data.items) && edgeRes.data.items.length) {
                            edgeStructuredItems = edgeRes.data.items;
                        }
                    }
                } catch (_) { }
            }

            // Stage 2: Online BYOK Gemini Vision fallback if user set a personal API key
            if (!rawText && navigator.onLine && b64) {
                try {
                    const key = (typeof getCheckAiGeminiKey === 'function' ? getCheckAiGeminiKey() : '') || (localStorage.getItem('vbk_gemini_api_key') || '');
                    const prodNames = prods.slice(0, 80).map(p => p.name).join(', ');
                    const promptTxt = `Read ONLY clearly handwritten product names, quantities/weights, and prices on this crisp black-and-white note. Inventory reference: ${prodNames || 'general grocery'}. Fix small spelling slips against inventory when obvious. Output ONLY plain lines "<ProductName> <Qty> <PriceOptional>".`;
                    if (key && key.trim().length > 12) {
                        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key.trim())}`, {
                            method: 'POST', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: promptTxt }, { inlineData: { mimeType: 'image/png', data: b64 } }] }] })
                        });
                        if (res.ok) {
                            const j = await res.json();
                            rawText = (j?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
                        }
                    }
                } catch (_) { }
            }

            // Stage 3: Offline high-accuracy Tesseract.js (PSM 6 uniform block + whitespace preservation)
            if (!rawText && window.Tesseract && typeof window.Tesseract.recognize === 'function') {
                try {
                    const ocr = await window.Tesseract.recognize(hi, 'eng', { tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
                    rawText = String(ocr?.data?.text || '')
                        .replace(/[|~_`^{}[\]<>\\]+/g, ' ')
                        .split(/[\r\n]+/)
                        .map(l => l.trim())
                        .filter(l => l.length >= 2 && /[a-z0-9]/i.test(l))
                        .join('\n');
                } catch (_) { }
            }

            if (txtBox && rawText) txtBox.value = rawText;
            if (Array.isArray(edgeStructuredItems) && edgeStructuredItems.length) {
                window._sketchParsedItems = edgeStructuredItems.map(ei => {
                    const match = ei.matched_product_id ? prods.find(p => String(p.id) === String(ei.matched_product_id)) : null;
                    const r = Number(ei.rate);
                    const rate = Number.isFinite(r) && r > 0 ? r : (match ? Number(match.sell || 0) : 0);
                    return {
                        product: match || null,
                        suggestions: [],
                        rawName: String(ei.name || '').trim(),
                        name: match ? match.name : String(ei.name || 'Written Item').trim(),
                        qty: Math.max(0.01, Number(ei.quantity) || 1),
                        rate,
                        isOverride: Boolean(r > 0 && (!match || Number(match.sell) !== r))
                    };
                });
            } else {
                const currentTxt = (txtBox?.value || rawText || '').trim();
                window._sketchParsedItems = parseHandwrittenTextToItems(currentTxt);
            }
            renderSketchParsedPreview();
            if (stEl) {
                stEl.textContent = (window._sketchParsedItems && window._sketchParsedItems.length)
                    ? `✅ Detected ${window._sketchParsedItems.length} item(s) — tap suggestion chips or edit qty/rate, then Add to Cart!`
                    : '✍️ Handwriting unclear — tap the text box below to quickly type or fix & press Add to Cart.';
            }
        }
        window.recognizeSketchContent = recognizeSketchContent;

        function setSketchColor(c) { sketchColor = c; }

        function clearSketchCanvas() {
            const canvas = document.getElementById('sketchCanvas');
            if (!sketchCtx) return;
            sketchCtx.fillStyle = '#ffffff';
            sketchCtx.fillRect(0, 0, canvas.width, canvas.height);
            sketchHistory.push(canvas.toDataURL());
        }

        function undoSketchStroke() {
            if (sketchHistory.length <= 1) return;
            sketchHistory.pop();
            const img = new Image();
            img.onload = () => {
                const canvas = document.getElementById('sketchCanvas');
                sketchCtx.clearRect(0, 0, canvas.width, canvas.height);
                sketchCtx.drawImage(img, 0, 0);
            };
            img.src = sketchHistory[sketchHistory.length - 1];
        }

        function bindSketchEvents(canvas) {
            if (canvas.dataset.bound) return;
            canvas.dataset.bound = '1';
            const getPos = (e) => {
                const r = canvas.getBoundingClientRect();
                const t = e.touches ? e.touches[0] : e;
                return { x: (t.clientX - r.left) * (canvas.width / r.width), y: (t.clientY - r.top) * (canvas.height / r.height) };
            };
            const start = (e) => {
                e.preventDefault();
                sketchDrawing = true;
                const p = getPos(e);
                sketchCtx.beginPath();
                sketchCtx.moveTo(p.x, p.y);
            };
            const move = (e) => {
                if (!sketchDrawing) return;
                e.preventDefault();
                const p = getPos(e);
                sketchCtx.strokeStyle = sketchColor;
                sketchCtx.lineWidth = Number(document.getElementById('sketchPenSize').value) || 4;
                sketchCtx.lineTo(p.x, p.y);
                sketchCtx.stroke();
            };
            const end = () => {
                if (!sketchDrawing) return;
                sketchDrawing = false;
                sketchHistory.push(canvas.toDataURL());
                if (sketchHistory.length > 20) sketchHistory.shift();
            };
            canvas.addEventListener('mousedown', start);
            canvas.addEventListener('mousemove', move);
            window.addEventListener('mouseup', end);
            canvas.addEventListener('touchstart', start, { passive: false });
            canvas.addEventListener('touchmove', move, { passive: false });
            canvas.addEventListener('touchend', end);
        }

        function saveSketchNote() {
            const canvas = document.getElementById('sketchCanvas');
            const title = (document.getElementById('sketchTitleInp').value || '').trim() || ('Sketch ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
            currentUser.sketches = currentUser.sketches || [];
            currentUser.sketches.unshift({ id: Date.now(), title, img: canvas.toDataURL('image/png') });
            document.getElementById('sketchTitleInp').value = '';
            saveUser();
            closeSketchPad();
        }

        function delSketchNote(id) {
            currentUser.sketches = (currentUser.sketches || []).filter(s => s.id !== id);
            saveUser();
            openAdvTool('notes');
        }

        // WATCH & EARN (FUTURE AD PARTNER DEMO)
        function startDemoWatchAd() {
            const btn = document.getElementById('demoAdBtn');
            const st = document.getElementById('demoAdStatus');
            if (!btn || !st) return;
            btn.disabled = true;
            st.classList.remove('hidden');
            let sec = 5;
            st.textContent = `Playing demo sponsor preview... ${sec}s`;
            const timer = setInterval(() => {
                sec--;
                if (sec > 0) st.textContent = `Playing demo sponsor preview... ${sec}s`;
                else {
                    clearInterval(timer);
                    currentUser.demoAdsWatched = (currentUser.demoAdsWatched || 0) + 1;
                    saveUser();
                    st.textContent = '✓ Preview complete! Real VBK Wallet ad rewards will activate once ad partners go live.';
                    btn.disabled = false;
                    setTimeout(() => { if (activeAdvTool === 'watch_earn') openAdvTool('watch_earn'); }, 1800);
                }
            }, 1000);
        }

        // REFER A STORE (UP TO ₹1,000 AFTER 1 MONTH ACTIVE USE)
        function copyReferralCode(code) {
            if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => { });
            alert(`Referral Code ${code} copied! Share with shopkeepers — earn up to ₹1,000 in VBK Wallet when they install and use for 1 month.`);
        }

        function shareReferralWhatsApp(code) {
            const msg = encodeURIComponent(`Use VBK — Your Wish Your Platform for easy shop billing, voice AI & wholesale! Install with my Referral Code: ${code}`);
            window.open(`https://wa.me/?text=${msg}`, '_blank');
        }

        function addReferredStoreLog() {
            const inp = document.getElementById('refStoreNameInp');
            const shop = (inp ? inp.value : '').trim();
            if (!shop) return;
            currentUser.referrals = currentUser.referrals || [];
            currentUser.referrals.unshift({ id: Date.now(), shop, date: new Date().toLocaleDateString('en-IN') });
            saveUser();
            openAdvTool('refer_store');
        }

        // =========================================================================
        // TIME PASS ARCADE: 10 PLAYABLE MINI-GAMES (5 SHOPKEEPER + 5 CLASSIC)
        // =========================================================================
        let tpLoopId = null, tpTimerId = null;

        function stopActiveGame() {
            if (tpLoopId) { cancelAnimationFrame(tpLoopId); tpLoopId = null; }
            if (tpTimerId) { clearInterval(tpTimerId); tpTimerId = null; }
        }

        function openTimePassModal() {
            closeProfileDrawer();
            document.getElementById('timePassModal').classList.remove('hidden');
            showTimePassLobby();
        }

        function closeTimePassModal() {
            stopActiveGame();
            document.getElementById('timePassModal').classList.add('hidden');
        }

        function showTimePassLobby() {
            stopActiveGame();
            document.getElementById('tpModalTitle').textContent = '🎮 50 Fun &amp; Joy Games';
            document.getElementById('tpBackBtn').classList.add('hidden');
            document.getElementById('tpLobbyView').classList.remove('hidden');
            document.getElementById('tpGameStage').classList.add('hidden');
            document.getElementById('tpGameStage').innerHTML = '';
        }

        function launchGame(id) {
            stopActiveGame();
            document.getElementById('tpLobbyView').classList.add('hidden');
            const stage = document.getElementById('tpGameStage');
            stage.classList.remove('hidden');
            document.getElementById('tpBackBtn').classList.remove('hidden');

            if (id === 'fruit_cut') startFruitCut(stage);
            else if (id === 'shop_rush') startShopRush(stage);
            else if (id === 'cash_change') startCashChange(stage);
            else if (id === 'stock_catcher') startStockCatcher(stage);
            else if (id === 'shelf_stack') startShelfStack(stage);
            else if (id === 'memory') startMemoryGame(stage);
            else if (id === 'tictactoe') startTicTacToe(stage);
            else if (id === 'speed_math') startSpeedMath(stage);
            else if (id === 'snake') startSnakeGame(stage);
            else if (id === 'reflex') startTapReflex(stage);
            else if (id === 'whack_mole') startWhackMole(stage);
            else if (id === 'color_rush') startColorRush(stage);
            else if (id === 'emoji_spin') startEmojiSpin(stage);
            else if (id === 'balloon_pop') startBalloonPop(stage);
            else if (id === 'num_guess') startNumGuess(stage);
            else if (id === 'rps_battle') startRpsBattle(stage);
            else if (id === 'jump_dodge') startJumpDodge(stage);
            else if (id === 'word_scramble') startWordScramble(stage);
            else if (id === 'dice_hl') startDiceHighLow(stage);
            else if (id === 'aim_rush') startAimRush(stage);
        }

        // 1. FRUIT CUT (Swipe/Touch Canvas Slicing)
        function startFruitCut(stage) {
            document.getElementById('tpModalTitle').textContent = '🍉 1. Fruit Cut';
            stage.innerHTML = `
        <div class="w-full flex justify-between text-xs font-extrabold px-1">
          <span>Score: <b id="fcScore" class="text-emerald-400">0</b></span>
          <span>Lives: <b id="fcLives" class="text-rose-400">❤️❤️❤️</b></span>
          <button type="button" onclick="launchGame('fruit_cut')" class="px-2.5 py-1 rounded-lg bg-white/10">Restart</button>
        </div>
        <canvas id="fcCanvas" width="340" height="360" class="w-full max-w-[340px] rounded-2xl bg-slate-950 border border-orange-400/30 touch-none"></canvas>
        <div class="text-[11px] text-slate-400">Swipe / drag over fruits 🍉🍎🍌🍊 — avoid 💣!</div>`;
            const cvs = document.getElementById('fcCanvas'), ctx = cvs.getContext('2d');
            let score = 0, lives = 3, items = [], trail = [], active = true, frame = 0, down = false;
            const fruits = ['🍉', '🍎', '🍌', '🍊', '🥭', '🍇'];
            const spawn = () => {
                const isBomb = Math.random() < 0.16;
                items.push({ x: 40 + Math.random() * 260, y: 375, vx: (Math.random() - 0.5) * 2.6, vy: -(8.6 + Math.random() * 2.6), r: 22, icon: isBomb ? '💣' : fruits[Math.floor(Math.random() * fruits.length)], bomb: isBomb, sliced: false });
            };
            const sliceAt = (x, y) => {
                trail.push({ x, y, life: 10 });
                items.forEach(it => {
                    if (!it.sliced && Math.hypot(it.x - x, it.y - y) < it.r + 12) {
                        it.sliced = true;
                        if (it.bomb) { lives = 0; active = false; }
                        else { score += 10; const el = document.getElementById('fcScore'); if (el) el.textContent = score; }
                    }
                });
            };
            const pos = (e) => { const r = cvs.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; return { x: (t.clientX - r.left) * (cvs.width / r.width), y: (t.clientY - r.top) * (cvs.height / r.height) }; };
            cvs.onmousedown = (e) => { down = true; const p = pos(e); sliceAt(p.x, p.y); };
            cvs.onmousemove = (e) => { if (down) { const p = pos(e); sliceAt(p.x, p.y); } };
            cvs.onmouseup = () => down = false;
            cvs.ontouchstart = (e) => { e.preventDefault(); down = true; const p = pos(e); sliceAt(p.x, p.y); };
            cvs.ontouchmove = (e) => { e.preventDefault(); if (down) { const p = pos(e); sliceAt(p.x, p.y); } };
            cvs.ontouchend = () => down = false;

            const loop = () => {
                ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, cvs.width, cvs.height);
                if (active) {
                    frame++; if (frame % 42 === 0) spawn();
                    items.forEach(it => { it.x += it.vx; it.y += it.vy; it.vy += 0.22; });
                    items = items.filter(it => {
                        if (it.y > 400) {
                            if (!it.sliced && !it.bomb) { lives--; const l = document.getElementById('fcLives'); if (l) l.textContent = '❤️'.repeat(Math.max(0, lives)) || '0'; if (lives <= 0) active = false; }
                            return false;
                        }
                        return !it.sliced;
                    });
                    ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    items.forEach(it => ctx.fillText(it.icon, it.x, it.y));
                    trail = trail.filter(t => --t.life > 0);
                    if (trail.length > 1) {
                        ctx.strokeStyle = '#34d399'; ctx.lineWidth = 4; ctx.beginPath();
                        trail.forEach((t, i) => i === 0 ? ctx.moveTo(t.x, t.y) : ctx.lineTo(t.x, t.y));
                        ctx.stroke();
                    }
                } else {
                    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText('Game Over! Score: ' + score, cvs.width / 2, cvs.height / 2);
                }
                tpLoopId = requestAnimationFrame(loop);
            };
            spawn(); loop();
        }

        // 2. SHOPKEEPER RUSH (Pack Customer Orders)
        function startShopRush(stage) {
            document.getElementById('tpModalTitle').textContent = '🏪 2. Shopkeeper Rush';
            const catalog = [{ n: 'Milk', i: '🥛' }, { n: 'Rice', i: '🍚' }, { n: 'Oil', i: '🫗' }, { n: 'Apple', i: '🍎' }, { n: 'Bread', i: '🍞' }, { n: 'Soap', i: '🧼' }];
            let score = 0, timeLeft = 30, order = [], picked = [];
            const nextOrder = () => {
                const len = 2 + Math.floor(Math.random() * 2);
                order = Array.from({ length: len }, () => catalog[Math.floor(Math.random() * catalog.length)]);
                picked = [];
                render();
            };
            const render = () => {
                stage.innerHTML = `
          <div class="w-full flex justify-between text-xs font-extrabold">
            <span>Served: <b class="text-emerald-400">${score}</b></span>
            <span>Time: <b id="srTime" class="text-amber-300">${timeLeft}s</b></span>
            <button type="button" onclick="launchGame('shop_rush')" class="px-2.5 py-1 rounded-lg bg-white/10">Restart</button>
          </div>
          <div class="w-full p-4 rounded-2xl bg-slate-800 border border-emerald-400/30 text-center space-y-2">
            <div class="text-[11px] text-emerald-300 font-bold">Customer Order:</div>
            <div class="text-3xl tracking-widest">${order.map((o, idx) => `<span class="${idx < picked.length ? 'opacity-30' : ''}">${o.i}</span>`).join(' ')}</div>
            <div class="text-[11px] text-slate-300">${order.map(o => o.n).join(' + ')}</div>
          </div>
          <div class="grid grid-cols-3 gap-2.5 w-full">
            ${catalog.map((c, i) => `<button type="button" onclick="window._srPick(${i})" class="p-3 rounded-2xl bg-slate-800 hover:bg-emerald-600/30 border border-slate-700 flex flex-col items-center gap-1 active:scale-95 transition"><span class="text-2xl">${c.i}</span><span class="text-xs font-bold">${c.n}</span></button>`).join('')}
          </div>`;
            };
            window._srPick = (idx) => {
                if (timeLeft <= 0) return;
                const need = order[picked.length];
                if (catalog[idx].n === need.n) {
                    picked.push(need);
                    if (picked.length === order.length) { score++; nextOrder(); } else render();
                } else { picked = []; render(); }
            };
            nextOrder();
            tpTimerId = setInterval(() => {
                timeLeft--;
                const el = document.getElementById('srTime'); if (el) el.textContent = timeLeft + 's';
                if (timeLeft <= 0) { clearInterval(tpTimerId); stage.innerHTML = `<div class="py-10 text-center space-y-3"><div class="text-3xl">🏆</div><div class="text-lg font-black">Shift Done! Customers Served: ${score}</div><button type="button" onclick="launchGame('shop_rush')" class="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs">Play Again</button></div>`; }
            }, 1000);
        }

        // 3. CASH COUNTER CHANGE
        function startCashChange(stage) {
            document.getElementById('tpModalTitle').textContent = '💵 3. Cash Counter';
            let score = 0, bill = 0, paid = 0, given = 0;
            const newRound = () => {
                paid = [100, 200, 500][Math.floor(Math.random() * 3)];
                bill = (Math.floor(Math.random() * ((paid / 10) - 2)) + 1) * 10;
                given = 0; render();
            };
            const render = () => {
                const need = paid - bill;
                stage.innerHTML = `
          <div class="w-full flex justify-between text-xs font-extrabold">
            <span>Correct Bills: <b class="text-emerald-400">${score}</b></span>
            <button type="button" onclick="launchGame('cash_change')" class="px-2.5 py-1 rounded-lg bg-white/10">Reset</button>
          </div>
          <div class="w-full p-4 rounded-2xl bg-slate-800 border border-amber-400/30 space-y-2 text-center">
            <div class="flex justify-around text-sm font-black">
              <div><div class="text-[10px] text-slate-400">Bill</div><div class="text-amber-300">₹${bill}</div></div>
              <div><div class="text-[10px] text-slate-400">Customer Gave</div><div class="text-emerald-300">₹${paid}</div></div>
              <div><div class="text-[10px] text-slate-400">Your Return</div><div class="text-cyan-300">₹${given}</div></div>
            </div>
            <div class="text-[11px] text-slate-400">Tap notes below to return exact balance!</div>
          </div>
          <div class="grid grid-cols-4 gap-2 w-full">
            ${[10, 20, 50, 100, 200].map(v => `<button type="button" onclick="window._ccAdd(${v})" class="py-3 rounded-xl bg-emerald-600/25 border border-emerald-400/40 font-black text-sm active:scale-95 transition">+₹${v}</button>`).join('')}
            <button type="button" onclick="window._ccClear()" class="py-3 rounded-xl bg-rose-600/30 border border-rose-400/40 font-black text-xs">Clear</button>
            <button type="button" onclick="window._ccCheck()" class="col-span-2 py-3 rounded-xl bg-amber-400 text-slate-950 font-black text-xs">Give Change ✓</button>
          </div>`;
            };
            window._ccAdd = (v) => { given += v; render(); };
            window._ccClear = () => { given = 0; render(); };
            window._ccCheck = () => {
                if (given === paid - bill) { score++; newRound(); }
                else { alert(`Wrong change! Correct balance is ₹${paid - bill}. Try again.`); given = 0; render(); }
            };
            newRound();
        }

        // 4. STOCK CATCHER
        function startStockCatcher(stage) {
            document.getElementById('tpModalTitle').textContent = '📦 4. Stock Catcher';
            stage.innerHTML = `
        <div class="w-full flex justify-between text-xs font-extrabold">
          <span>Caught: <b id="scScore" class="text-emerald-400">0</b></span>
          <span>Lives: <b id="scLives" class="text-rose-400">3</b></span>
          <button type="button" onclick="launchGame('stock_catcher')" class="px-2.5 py-1 rounded-lg bg-white/10">Restart</button>
        </div>
        <canvas id="scCanvas" width="340" height="340" class="w-full max-w-[340px] rounded-2xl bg-slate-950 border border-sky-400/30 touch-none"></canvas>
        <div class="text-[11px] text-slate-400">Drag basket left/right to catch 📦🥛🍎 — dodge 🗑️!</div>`;
            const cvs = document.getElementById('scCanvas'), ctx = cvs.getContext('2d');
            let px = 170, score = 0, lives = 3, drops = [], f = 0, alive = true;
            const moveTo = (e) => { const r = cvs.getBoundingClientRect(), t = e.touches ? e.touches[0] : e; px = Math.max(30, Math.min(310, (t.clientX - r.left) * (cvs.width / r.width))); };
            cvs.onmousemove = moveTo; cvs.ontouchmove = (e) => { e.preventDefault(); moveTo(e); };
            const loop = () => {
                ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, cvs.width, cvs.height);
                if (alive) {
                    f++; if (f % 36 === 0) { const bad = Math.random() < 0.25; drops.push({ x: 25 + Math.random() * 290, y: -10, vy: 2.8 + Math.random() * 2, bad, icon: bad ? '🗑️' : ['📦', '🥛', '🍎', '🍪'][Math.floor(Math.random() * 4)] }); }
                    ctx.fillStyle = '#38bdf8'; ctx.fillRect(px - 34, 308, 68, 16);
                    ctx.font = '24px sans-serif'; ctx.textAlign = 'center';
                    drops = drops.filter(d => {
                        d.y += d.vy;
                        ctx.fillText(d.icon, d.x, d.y);
                        if (d.y > 295 && d.y < 322 && Math.abs(d.x - px) < 40) {
                            if (d.bad) { lives--; const l = document.getElementById('scLives'); if (l) l.textContent = lives; if (lives <= 0) alive = false; }
                            else { score += 5; const s = document.getElementById('scScore'); if (s) s.textContent = score; }
                            return false;
                        }
                        return d.y < 355;
                    });
                } else {
                    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Game Over! Score: ' + score, 170, 170);
                }
                tpLoopId = requestAnimationFrame(loop);
            };
            loop();
        }

        // 5. SHELF STACKER
        function startShelfStack(stage) {
            document.getElementById('tpModalTitle').textContent = '🧱 5. Shelf Stacker';
            stage.innerHTML = `
        <div class="w-full flex justify-between text-xs font-extrabold">
          <span>Height: <b id="ssScore" class="text-emerald-400">0</b></span>
          <button type="button" onclick="launchGame('shelf_stack')" class="px-2.5 py-1 rounded-lg bg-white/10">Restart</button>
        </div>
        <canvas id="ssCanvas" width="320" height="330" class="w-full max-w-[320px] rounded-2xl bg-slate-950 border border-purple-400/30 touch-none"></canvas>
        <div class="text-[11px] text-slate-400">Tap anywhere on canvas to drop the moving crate!</div>`;
            const cvs = document.getElementById('ssCanvas'), ctx = cvs.getContext('2d');
            let stack = [{ x: 90, w: 140 }], cur = { x: 10, w: 140, dir: 3.2 }, alive = true;
            const drop = () => {
                if (!alive) return;
                const prev = stack[stack.length - 1];
                const left = Math.max(prev.x, cur.x), right = Math.min(prev.x + prev.w, cur.x + cur.w);
                const overlap = right - left;
                if (overlap <= 8) { alive = false; return; }
                stack.push({ x: left, w: overlap });
                if (stack.length > 10) stack.shift();
                const sc = document.getElementById('ssScore'); if (sc) sc.textContent = Number(sc.textContent) + 1;
                cur = { x: 10, w: overlap, dir: (cur.dir > 0 ? 1 : -1) * Math.min(6.5, Math.abs(cur.dir) + 0.25) };
            };
            cvs.onclick = drop; cvs.ontouchstart = (e) => { e.preventDefault(); drop(); };
            const loop = () => {
                ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 320, 330);
                stack.forEach((b, i) => { ctx.fillStyle = i % 2 ? '#34d399' : '#818cf8'; ctx.fillRect(b.x, 300 - i * 26, b.w, 22); });
                if (alive) {
                    cur.x += cur.dir; if (cur.x < 0 || cur.x + cur.w > 320) cur.dir *= -1;
                    ctx.fillStyle = '#fbbf24'; ctx.fillRect(cur.x, 300 - stack.length * 26, cur.w, 22);
                } else {
                    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Stack Fell! Tap Restart', 160, 140);
                }
                tpLoopId = requestAnimationFrame(loop);
            };
            loop();
        }

        // 6. MEMORY MATCH
        function startMemoryGame(stage) {
            document.getElementById('tpModalTitle').textContent = '🃏 6. Memory Match';
            const icons = ['🍎', '🥛', '🍚', '🧼', '🍪', '☕'];
            const deck = [...icons, ...icons].sort(() => Math.random() - 0.5).map((icon, i) => ({ i, icon, open: false, done: false }));
            let picks = [], moves = 0;
            const render = () => {
                const won = deck.every(c => c.done);
                stage.innerHTML = `
          <div class="w-full flex justify-between text-xs font-extrabold">
            <span>Moves: <b class="text-emerald-400">${moves}</b></span>
            <button type="button" onclick="launchGame('memory')" class="px-2.5 py-1 rounded-lg bg-white/10">Restart</button>
          </div>
          ${won ? `<div class="text-emerald-400 font-black text-sm">🎉 All Matched in ${moves} moves!</div>` : ''}
          <div class="grid grid-cols-4 gap-2.5 w-full max-w-xs">
            ${deck.map((c, idx) => `<button type="button" onclick="window._memFlip(${idx})" class="h-16 rounded-2xl text-2xl font-bold flex items-center justify-center transition ${c.open || c.done ? 'bg-emerald-500/25 border border-emerald-400' : 'bg-slate-800 border border-slate-700'}">${c.open || c.done ? c.icon : '❓'}</button>`).join('')}
          </div>`;
            };
            window._memFlip = (idx) => {
                const c = deck[idx]; if (c.open || c.done || picks.length === 2) return;
                c.open = true; picks.push(c); render();
                if (picks.length === 2) {
                    moves++;
                    if (picks[0].icon === picks[1].icon) { picks[0].done = picks[1].done = true; picks = []; render(); }
                    else setTimeout(() => { picks[0].open = picks[1].open = false; picks = []; render(); }, 600);
                }
            };
            render();
        }

        // 7. TIC-TAC-TOE
        function startTicTacToe(stage) {
            document.getElementById('tpModalTitle').textContent = '❌ 7. Tic-Tac-Toe';
            let board = Array(9).fill(''), status = 'Your turn (X)';
            const wins = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
            const checkWin = (p) => wins.some(w => w.every(i => board[i] === p));
            const render = () => {
                stage.innerHTML = `
          <div class="w-full flex justify-between text-xs font-extrabold">
            <span class="text-emerald-300">${status}</span>
            <button type="button" onclick="launchGame('tictactoe')" class="px-2.5 py-1 rounded-lg bg-white/10">Restart</button>
          </div>
          <div class="grid grid-cols-3 gap-2.5 w-60">
            ${board.map((v, i) => `<button type="button" onclick="window._tttPlay(${i})" class="h-18 py-5 rounded-2xl bg-slate-800 border border-slate-700 text-2xl font-black ${v === 'X' ? 'text-emerald-400' : 'text-rose-400'}">${v || ''}</button>`).join('')}
          </div>`;
            };
            window._tttPlay = (i) => {
                if (board[i] || status.includes('Wins') || status.includes('Draw')) return;
                board[i] = 'X';
                if (checkWin('X')) { status = '🎉 You Win!'; render(); return; }
                const empty = board.map((v, idx) => v ? -1 : idx).filter(x => x >= 0);
                if (!empty.length) { status = '🤝 Draw!'; render(); return; }
                board[empty[Math.floor(Math.random() * empty.length)]] = 'O';
                if (checkWin('O')) status = '🤖 VBK Bot Wins!';
                render();
            };
            render();
        }

        // 8. SPEED BILLING MATH
        function startSpeedMath(stage) {
            document.getElementById('tpModalTitle').textContent = '🧮 8. Speed Billing Math';
            let score = 0, timeLeft = 30, q = { text: '', ans: 0, opts: [] };
            const nextQ = () => {
                const a = 10 + Math.floor(Math.random() * 45), b = 5 + Math.floor(Math.random() * 35), ans = a + b;
                const opts = [ans, ans + 5, ans - 5, ans + 10].sort(() => Math.random() - 0.5);
                q = { text: `₹${a} + ₹${b} = ?`, ans, opts };
                render();
            };
            const render = () => {
                stage.innerHTML = `
          <div class="w-full flex justify-between text-xs font-extrabold">
            <span>Score: <b class="text-emerald-400">${score}</b></span>
            <span>Time: <b id="smTime" class="text-amber-300">${timeLeft}s</b></span>
          </div>
          <div class="w-full p-6 rounded-2xl bg-slate-800 text-center text-2xl font-black text-white">${q.text}</div>
          <div class="grid grid-cols-2 gap-2.5 w-full">
            ${q.opts.map(o => `<button type="button" onclick="window._smPick(${o})" class="py-3.5 rounded-2xl bg-indigo-600/30 hover:bg-indigo-500/50 border border-indigo-400/40 text-lg font-black">₹${o}</button>`).join('')}
          </div>`;
            };
            window._smPick = (v) => { if (timeLeft <= 0) return; if (v === q.ans) score++; nextQ(); };
            nextQ();
            tpTimerId = setInterval(() => {
                timeLeft--;
                const el = document.getElementById('smTime'); if (el) el.textContent = timeLeft + 's';
                if (timeLeft <= 0) { clearInterval(tpTimerId); stage.innerHTML = `<div class="py-10 text-center space-y-3"><div class="text-3xl">🧮</div><div class="text-lg font-black">Time Up! Score: ${score}</div><button type="button" onclick="launchGame('speed_math')" class="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs">Play Again</button></div>`; }
            }, 1000);
        }

        // 9. SNAKE CLASSIC
        function startSnakeGame(stage) {
            document.getElementById('tpModalTitle').textContent = '🐍 9. Snake Classic';
            stage.innerHTML = `
        <div class="w-full flex justify-between text-xs font-extrabold">
          <span>Score: <b id="snScore" class="text-emerald-400">0</b></span>
          <button type="button" onclick="launchGame('snake')" class="px-2.5 py-1 rounded-lg bg-white/10">Restart</button>
        </div>
        <canvas id="snCanvas" width="280" height="280" class="rounded-2xl bg-slate-950 border border-emerald-400/30"></canvas>
        <div class="grid grid-cols-3 gap-1.5 w-36 text-sm font-black">
          <div></div><button type="button" onclick="window._snDir(0,-1)" class="py-2 rounded-xl bg-slate-800">▲</button><div></div>
          <button type="button" onclick="window._snDir(-1,0)" class="py-2 rounded-xl bg-slate-800">◀</button>
          <button type="button" onclick="window._snDir(0,1)" class="py-2 rounded-xl bg-slate-800">▼</button>
          <button type="button" onclick="window._snDir(1,0)" class="py-2 rounded-xl bg-slate-800">▶</button>
        </div>`;
            const cvs = document.getElementById('snCanvas'), ctx = cvs.getContext('2d');
            let snake = [{ x: 7, y: 7 }], dir = { x: 1, y: 0 }, food = { x: 10, y: 7 }, score = 0;
            window._snDir = (x, y) => { if (dir.x + x !== 0 || dir.y + y !== 0) dir = { x, y }; };
            tpTimerId = setInterval(() => {
                const head = { x: (snake[0].x + dir.x + 14) % 14, y: (snake[0].y + dir.y + 14) % 14 };
                if (snake.some(s => s.x === head.x && s.y === head.y)) { clearInterval(tpTimerId); ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Game Over! ' + score, 140, 140); return; }
                snake.unshift(head);
                if (head.x === food.x && head.y === food.y) { score += 10; const el = document.getElementById('snScore'); if (el) el.textContent = score; food = { x: Math.floor(Math.random() * 14), y: Math.floor(Math.random() * 14) }; }
                else snake.pop();
                ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 280, 280);
                ctx.fillStyle = '#f43f5e'; ctx.fillRect(food.x * 20 + 2, food.y * 20 + 2, 16, 16);
                snake.forEach((s, i) => { ctx.fillStyle = i === 0 ? '#34d399' : '#10b981'; ctx.fillRect(s.x * 20 + 1, s.y * 20 + 1, 18, 18); });
            }, 160);
        }

        // 10. TAP REFLEX
        function startTapReflex(stage) {
            document.getElementById('tpModalTitle').textContent = '⚡ 10. Tap Reflex';
            let score = 0, timeLeft = 20, activeIdx = Math.floor(Math.random() * 9);
            const render = () => {
                stage.innerHTML = `
          <div class="w-full flex justify-between text-xs font-extrabold">
            <span>Hits: <b class="text-emerald-400">${score}</b></span>
            <span>Time: <b id="rfTime" class="text-amber-300">${timeLeft}s</b></span>
          </div>
          <div class="grid grid-cols-3 gap-2.5 w-64">
            ${Array.from({ length: 9 }, (_, i) => `<button type="button" onclick="window._rfHit(${i})" class="h-20 rounded-2xl text-2xl font-black transition active:scale-90 ${i === activeIdx ? 'bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-400/50 scale-105' : 'bg-slate-800 border border-slate-700'}">${i === activeIdx ? '⚡' : ''}</button>`).join('')}
          </div>`;
            };
            window._rfHit = (i) => { if (timeLeft <= 0) return; if (i === activeIdx) { score++; activeIdx = Math.floor(Math.random() * 9); render(); } };
            render();
            tpTimerId = setInterval(() => {
                timeLeft--;
                const el = document.getElementById('rfTime'); if (el) el.textContent = timeLeft + 's';
                if (timeLeft <= 0) { clearInterval(tpTimerId); stage.innerHTML = `<div class="py-10 text-center space-y-3"><div class="text-3xl">⚡</div><div class="text-lg font-black">Great Reflex! Hits: ${score}</div><button type="button" onclick="launchGame('reflex')" class="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs">Play Again</button></div>`; }
            }, 1000);
        }

        // =========================================================================
        // CHECK AI — HD TAMIL / ENGLISH CUTE LADY VOICE (GEMINI TTS) + 24 STORE QUESTIONS + 50 TAMIL JOKES
        // =========================================================================
        const CHECK_AI_DEFAULT_KEY = '';
        let checkAiLang = 'ta-IN';
        let checkAiCategory = 'all';
        let checkAiAudioCtx = null;
        let checkAiActiveSource = null;
        let checkAiSpeakToken = 0;
        let checkAiWorkingRoute = null;
        let checkAiJokeIndex = 0;
        const checkAiAudioCache = new Map();

        // 100 Clean, Audience-Friendly Funny Tamil Jokes for Shopkeepers
        const TAMIL_50_JOKES = [
            "கஸ்டமர்: அண்ணா, இந்த பால் பாக்கெட் பிரெஷ்ஷா? கடைக்காரர்: இப்போதான் மாடு செல்ஃபி எடுத்து அனுப்புச்சு தம்பி!",
            "கஸ்டமர்: அரிசி கிலோ என்ன விலை? கடைக்காரர்: 60 ரூபாய். கஸ்டமர்: பக்கத்து கடையில 50 ரூபாய் சொல்றாங்க! கடைக்காரர்: அங்க போய் வாங்குங்க. கஸ்டமர்: அங்க ஸ்டாக் இல்லண்ணே! கடைக்காரர்: எங்கிட்ட ஸ்டாக் இல்லாதப்போ நானும் 40 ரூபாய்னு தான் சொல்லுவேன்!",
            "டீச்சர்: நீ ஏன் லேட்டா வந்த? மாணவன்: வழியில மெதுவா போங்கன்னு போர்டு போட்டுருந்துச்சு மிஸ்!",
            "நண்பன் 1: நேத்து நான் ஒரு சிங்கத்தை பார்த்தேன்! நண்பன் 2: எங்க ஜூலயா? நண்பன் 1: இல்ல, சன் பிக்சர்ஸ் படத்துல!",
            "கஸ்டமர்: அண்ணா கடன் தருவீங்களா? கடைக்காரர்: போர்டு பாருங்க தம்பி, 'இன்று ரொக்கம், நாளை கடன்'னு போட்டுருக்கேன், தினமும் வந்து போர்டு படிச்சிட்டு போங்க!",
            "அப்பா: ஏன்டா எக்ஸாம்ல ஜீரோ மார்க் எடுத்த? பையன்: பேப்பர் திருத்துற டீச்சருக்கு சர்க்கரை வியாதி அப்பா, அதான் அதிக மார்க் போடல!",
            "டாக்டர்: உங்களுக்கு தூக்கத்துல நடக்குற வியாதி இருக்கு. நோயாளி: அப்போ நைட்ல நடந்துட்டா காலைல வாக்கிங் போக வேண்டாம்ல டாக்டர்!",
            "கஸ்டமர்: இந்த சோப்பு போட்டா கலர் ஆவேனா? கடைக்காரர்: எருமை மாட்டுக்கே போட்டோம், இப்போ பால் மாடு மாதிரி வெள்ளையா இருக்கு!",
            "மனைவி: என்னங்க, நான் சமைச்ச உப்புமா எப்படி இருக்கு? கணவன்: ரொம்ப நல்லா இருக்கு, ஆனா இதுக்கு ஏன் உப்புமான்னு பேர் வச்சாங்கன்னு தான் யோசிக்கிறேன்!",
            "நண்பன் 1: என் போன் தண்ணில விழுந்துடுச்சு. நண்பன் 2: அரிசில போட்டு வை! நண்பன் 1: போட்டேன், இப்போ அரிசி எல்லாம் போன் பேச ஆரம்பிச்சிடுச்சு!",
            "கஸ்டமர்: அண்ணா, சில்லறை இல்ல, ஒரு சாக்லேட் எடுத்துக்கோங்க. அடுத்த நாள் கஸ்டமர்: அண்ணா 10 சாக்லேட் வச்சிருக்கேன், ஒரு பால் பாக்கெட் குடுங்க!",
            "பஸ் கண்டக்டர்: எங்க போகணும்? பயணி: முன்னாடி போகணும்! கண்டக்டர்: முன்னாடி டிரைவர் தான் உட்கார முடியும், பின்னாடி வா!",
            "டாக்டர்: தினமும் 10 கிலோமீட்டர் நடங்க. ஒரு மாசம் கழிச்சு போன் பண்ண நோயாளி: டாக்டர் நான் இப்போ திருச்சி தாண்டி போயிட்டு இருக்கேன், எப்ப திரும்பி வரட்டும்?",
            "மாணவன்: சார், செய்யாத தப்புக்கு தண்டனை குடுக்கலாமா? டீச்சர்: கூடாது! மாணவன்: அப்போ நான் ஹோம்வொர்க் செய்யல, விட்டுடுங்க சார்!",
            "கஸ்டமர்: இந்த வாழைப்பழம் இனிப்பா இருக்குமா? கடைக்காரர்: சாப்பிட்டு பாருங்க, சுகர் டெஸ்ட் எடுத்தா 300 வரும்!",
            "நண்பன் 1: நேத்து நைட் கனவுல ரசகுல்லா சாப்பிட்டேன். நண்பன் 2: சூப்பர்! நண்பன் 1: ஆனா காலைல எந்திரிச்சு பார்த்தா தலையணை காணோம்!",
            "அம்மா: ஏன்டா பிரிட்ஜ் கதவை திறந்து வச்சிட்டு நிக்கிற? பையன்: உள்ள இருக்குற லைட் எப்ப ஆஃப் ஆகுதுன்னு செக் பண்றேன் அம்மா!",
            "கஸ்டமர்: அண்ணா, கொசு கடிக்காம இருக்க மருந்து குடுங்க. கடைக்காரர்: கொசு கடிக்காம இருக்கணும்னா நீங்க கடையிலயே படுத்துக்கோங்க!",
            "டீச்சர்: இந்தியாவின் தலைநகரம் எது? மாணவன்: 'இ' தான் மிஸ்!",
            "நண்பன் 1: என் நாய்க்கு கணக்கு தெரியும். நண்பன் 2: எப்படி? நண்பன் 1: 2 மைனஸ் 2 எவ்வளவுன்னு கேட்டா ஒண்ணுமே சொல்லாம அமைதியா இருக்கும்!",
            "கஸ்டமர்: இந்த பிஸ்கட் பாக்கெட் எக்ஸ்பயரி ஆயிடுச்சா? கடைக்காரர்: இல்ல தம்பி, அதுக்கு இன்னும் வயசே ஆகல, சின்ன குழந்தை!",
            "கணவன்: இன்னைக்கு சமையல் சூப்பர்! மனைவி: பொய் சொல்லாதீங்க, இன்னைக்கு ஹோட்டல்ல இருந்து வாங்கினேன்!",
            "பயணி: இந்த ரயில் மதுரைக்கு போகுமா? ஸ்டேஷன் மாஸ்டர்: போகாது சார், தண்டவாளம் மேல தான் போகும்!",
            "நண்பன் 1: உன் வாட்ச் ஓடுதா? நண்பன் 2: இல்ல, கையில தான் கட்டி வச்சிருக்கேன், ஓடுனா பிடிக்க முடியாது!",
            "டாக்டர்: உங்க பல்லு ரொம்ப வீக்கா இருக்கு. நோயாளி: அப்போ பல்லுக்கு பூஸ்ட் குடுக்கலாமா டாக்டர்?",
            "கஸ்டமர்: அண்ணா, மிளகாய் தூள் காரமா இருக்குமா? கடைக்காரர்: கண்ணுல பட்டா உலகமே தெரியாது, அவ்வளவு பவர்!",
            "மாணவன்: சார், நான் பெரியவனானதும் பைலட் ஆவேன். டீச்சர்: ஏன்? மாணவன்: அப்போதான் ஸ்கூல் மேல பறக்கும்போது டாட்டா காட்ட முடியும்!",
            "நண்பன் 1: நேத்து நான் புலி கூட சண்டை போட்டேன். நண்பன் 2: அப்புறம்? நண்பன் 1: அப்புறம் அம்மா எழுப்பி விட்டாங்க, எழுந்து ஸ்கூலுக்கு வந்துட்டேன்!",
            "கஸ்டமர்: இந்த எண்ணெய் சுத்தமானதா? கடைக்காரர்: தேங்காயே எங்ககிட்ட பெர்மிஷன் கேட்டு தான் எண்ணெய் ஆச்சு தம்பி!",
            "அப்பா: ஏன்டா கரண்ட் போனதும் மெழுகுவர்த்தி ஏத்தாம ஃபேன் போடுற? பையன்: இருட்டுல வேர்க்குது அப்பா!",
            "நண்பன் 1: என் கிட்ட மந்திரக் கண்ணாடி இருக்கு. நண்பன் 2: என்ன பண்ணும்? நண்பன் 1: அதுல பார்த்தா என் மூஞ்சியே தெரியும்!",
            "கஸ்டமர்: அண்ணா, தக்காளி ஏன் இவ்வளவு சிவப்பா இருக்கு? கடைக்காரர்: வெயில்ல நின்னு வெட்கப்படுது தம்பி!",
            "டீச்சர்: பூமி உருண்டையானதுன்னு நிரூபி. மாணவன்: எங்க வீட்டு பந்து உருண்டையா இருக்கு, அதனால பூமியும் உருண்டை தான் மிஸ்!",
            "நண்பன் 1: நீ ஏன் கண்ணாடி போட்டுட்டு தூங்குற? நண்பன் 2: கனவு தெளிவா தெரியணும்ல!",
            "கஸ்டமர்: அண்ணா, 10 ரூபாய்க்கு பருப்பு குடுங்க. கடைக்காரர்: எண்ணிக் குடுக்கவா இல்ல எடை போட்டு குடுக்கவா?",
            "பையன்: அப்பா, எனக்கு ஒரு சைக்கிள் வாங்கித் தாங்க. அப்பா: முதல்ல நடக்க கத்துக்கோ, அப்புறம் ஓட்டலாம்!",
            "டாக்டர்: தினமும் 8 கிளாஸ் தண்ணி குடிங்க. நோயாளி: என்கிட்ட 2 கிளாஸ் தான் டாக்டர் இருக்கு, அதையே 4 தடவை கழுவி குடிக்கட்டுமா?",
            "நண்பன் 1: உன் புது செருப்பு எப்படி இருக்கு? நண்பன் 2: நடக்கும்போது சூப்பரா இருக்கு, நின்னா தான் கால் வலிக்குது!",
            "கஸ்டமர்: இந்த டீ தூள் போட்டா நல்லா கலர் வருமா? கடைக்காரர்: பெயிண்ட் அடிக்க தேவையில்ல, அவ்வளவு கலர் வரும்!",
            "மாணவன்: சார், நிலாவுக்கு முதல்ல போனது யாரு? டீச்சர்: நீல் ஆம்ஸ்ட்ராங். மாணவன்: அப்போ நிலாவுக்கு செகண்ட் போனது யாரு சார்?",
            "நண்பன் 1: என் போன் பேட்டரி ரொம்ப நேரம் நிக்கும். நண்பன் 2: எப்படி? நண்பன் 1: நான் சுவிட்ச் ஆஃப் பண்ணி வச்சிருப்பேன்!",
            "கஸ்டமர்: அண்ணா, வெங்காயம் நறுக்கும்போது கண்ணுல தண்ணி வராம இருக்க என்ன பண்ணனும்? கடைக்காரர்: நீங்க நறுக்காம பக்கத்து வீட்டுக்காரங்களை நறுக்க சொல்லுங்க!",
            "அம்மா: ஏன்டா காலையிலயே ஐஸ்கிரீம் சாப்பிடுற? பையன்: வெயில் வரதுக்கு முன்னாடி சாப்பிட்டா உருகாம இருக்கும்ல அம்மா!",
            "நண்பன் 1: நேத்து நான் 100 மீட்டர் ஓட்டப்பந்தயத்துல ஜெயிச்சேன். நண்பன் 2: எத்தனை பேர் ஓடுனீங்க? நண்பன் 1: நான் மட்டும் தான்!",
            "கஸ்டமர்: அண்ணா, இந்த குடை மழைக்கு தாங்குமா? கடைக்காரர்: மழை பெய்யாதப்போ ரொம்ப நல்லா தாங்கும் தம்பி!",
            "டீச்சர்: ஒரு கிலோ பஞ்சு பெருசா இல்ல ஒரு கிலோ இரும்பு பெருசா? மாணவன்: தலையில விழுந்து பார்த்தா தெரியும் மிஸ்!",
            "நண்பன் 1: என் புது கார் செம ஸ்பீடா போகும். நண்பன் 2: எவ்வளவு ஸ்பீடு? நண்பன் 1: பிரேக் போட்டா கூட நிக்காது!",
            "கஸ்டமர்: அண்ணா, சர்க்கரை எறும்பு ஏறாம இருக்க என்ன வழி? கடைக்காரர்: சர்க்கரை டப்பா மேல 'உப்பு'ன்னு எழுதி ஒட்டிடுங்க!",
            "பையன்: அம்மா, இன்னைக்கு ஸ்கூல்ல என்னை எல்லாரும் பாராட்டுனாங்க. அம்மா: எதுக்கு? பையன்: ஸ்கூல் பெல் அடிச்சதும் முதல்ல வெளிய ஓடி வந்ததுக்கு!",
            "கஸ்டமர்: அண்ணா, கடை எப்ப மூடுவீங்க? கடைக்காரர்: கடைசி கஸ்டமர் சிரிச்சிட்டு போனதும் மூடுவோம்! இப்போ நீங்க சிரிங்க!"
            ,
            "கஸ்டமர்: அண்ணா, இந்த தக்காளி எவ்வளவு ஃப்ரெஷ்? கடைக்காரர்: இப்போதான் செடியில இருந்து ரீல்ஸ் போட்டுட்டு வந்தது தம்பி!",
            "கஸ்டமர்: அண்ணா, 10 ரூபாய்க்கு சில்லறை இருக்கா? கடைக்காரர்: 10 ரூபாய்க்கு சில்லறை இல்லை, ஆனா 10 ரூபாய்க்கு சாக்லேட் நிறைய இருக்கு!",
            "நண்பன் 1: என் போன் பேட்டரி சீக்கிரம் இறங்குதுடா! நண்பன் 2: நீ சார்ஜர்ல போடாம ஃபிரிட்ஜ்ல வச்சா எப்படி நிக்கும்?",
            "கஸ்டமர்: இந்த நெய் சுத்தமான பசு நெய்யா? கடைக்காரர்: பசுவே கடைக்கு வந்து சர்டிபிகேட் குடுத்துட்டு போச்சு சார்!",
            "ஆசிரியர்: ஏன்டா ஹோம்வொர்க் எழுதல? மாணவன்: நேத்து கரண்ட் போயிடுச்சு சார்! ஆசிரியர்: மெழுகுவர்த்தி ஏத்தி எழுத வேண்டியதுதானே? மாணவன்: தீப்பெட்டி தேடும்போது தூங்கிட்டேன் சார்!",
            "கஸ்டமர்: அண்ணா, வெங்காயம் விலை ஏன் இப்படி ஏறுது? கடைக்காரர்: நறுக்காமலே கண்ணீர் வர வைக்கணும்னு வெங்காயம் முடிவெடுத்துடுச்சு!",
            "மனைவி: இன்னைக்கு சமையல் எப்படி இருக்கு? கணவர்: சூப்பர்! ஆனா உப்பு மட்டும் கொஞ்சம் ஜாஸ்தி. மனைவி: அப்போ ரெண்டு டம்ளர் தண்ணி குடிங்க, பேலன்ஸ் ஆயிடும்!",
            "கஸ்டமர்: அண்ணா, இட்லி மாவு புளிக்குமா? கடைக்காரர்: புளிக்கலைன்னா எலுமிச்சை பழம் ஃப்ரீயா தரேன் தம்பி!",
            "நண்பன் 1: டேய், நான் ஜிம் போய் 1 வாரம் ஆச்சு! நண்பன் 2: சூப்பர், எவ்வளவு கிலோ குறைஞ்ச? நண்பன் 1: என் பர்ஸ்ல 2000 ரூபாய் குறைஞ்சதுடா!",
            "கஸ்டமர்: இந்த ஆப்பிள் இனிக்குமா? கடைக்காரர்: சர்க்கரை வியாதி இருக்கவங்க பார்த்தாலே சுகர் ஏறும், அவ்வளவு இனிப்பு!",
            "டாக்டர்: தினமும் 5 கிலோமீட்டர் நடக்கணும்! நோயாளி: சார், என் வீட்டுல இருந்து டீக்கடை 50 மீட்டர் தான், 100 தடவை போயிட்டு வரட்டா?",
            "கஸ்டமர்: அண்ணா, தேங்காய் நல்லா இருக்குமா? கடைக்காரர்: உடைச்சுப் பாருங்க, உள்ள தண்ணி இல்லைன்னா மினரல் வாட்டர் ஊத்தித் தரேன்!",
            "மாணவன்: சார், ஒருத்தர் செய்யாத தப்புக்கு தண்டனை குடுக்கலாமா? ஆசிரியர்: கூடாதுப்பா! மாணவன்: அப்போ சரி, நான் ஹோம்வொர்க் செய்யல சார்!",
            "கஸ்டமர்: இந்த வாஷிங் பவுடர் அழுக்கு போக்குமா? கடைக்காரர்: அழுக்கு மட்டுமில்ல, பழைய கவலைகளையும் சேர்த்து வெளுத்துடும் சார்!",
            "நண்பன் 1: நான் காலையில 5 மணிக்கு எழுந்துருவேன்! நண்பன் 2: வாவ், அப்புறம்? நண்பன் 1: அலாரம் ஆஃப் பண்ணிட்டு மறுபடியும் 8 மணி வரைக்கும் தூங்குவேன்!",
            "கஸ்டமர்: அண்ணா, முட்டை எவ்வளவு? கடைக்காரர்: 6 ரூபாய் தம்பி! கஸ்டமர்: கோழிக்கு எவ்வளவு கமிஷன்? கடைக்காரர்: தீனி மட்டும் போதும்னு சொல்லிடுச்சு!",
            "மனைவி: நம்ம பையனுக்கு மூளை ரொம்ப ஷார்ப்! கணவர்: ஆமாம், அதனாலதான் படிப்பை மட்டும் தொடாம ஷார்ப்பா எஸ்கேப் ஆகறான்!",
            "கஸ்டமர்: அண்ணா, நல்ல காபி தூள் குடுங்க. கடைக்காரர்: இதை குடிச்சா தூக்கம் போயிடும், ஞாபக சக்தி வந்துடும்! கஸ்டமர்: அப்போ என் கடனை ஞாபகம் வச்சுக்குவீங்களா? கடைக்காரர்: அதை நான் காபி குடிக்காமலே ஞாபகம் வச்சிருக்கேன்!",
            "கஸ்டமர்: இந்த பிஸ்கட் மொறுமொறுன்னு இருக்குமா? கடைக்காரர்: கடிச்சா பக்கத்து தெரு வரைக்கும் சவுண்ட் கேட்கும் தம்பி!",
            "நண்பன் 1: என் வைஃபை ரொம்ப ஸ்லோவா இருக்குடா! நண்பன் 2: பக்கத்து வீட்டு பாஸ்வேர்ட் மாத்திட்டாங்களா?",
            "கஸ்டமர்: அண்ணா, 2 கிலோ அரிசிக்கு டிஸ்கவுண்ட் உண்டா? கடைக்காரர்: 2 கிலோவுக்கு சிரிப்பு மட்டும் ஃப்ரீ, 25 கிலோ வாங்குனா டிஸ்கவுண்ட் உண்டு!",
            "அப்பா: ஏன்டா கணக்குல 0 மார்க்? பையன்: அப்பா, பூஜ்ஜியத்தை கண்டுபிடிச்சது நம்ம இந்தியாதானே, அதான் மரியாதை குடுத்தேன்!",
            "கஸ்டமர்: இந்த ஷாம்பு போட்டா முடி கொட்டாதா? கடைக்காரர்: முடி கொட்டாது, சீப்பு கூட சறுக்கிட்டு போகும் சார்!",
            "நண்பன் 1: எனக்கு ரொம்ப மறதிடா! நண்பன் 2: எப்போ இருந்து? நண்பன் 1: என்ன கேட்ட?",
            "கஸ்டமர்: அண்ணா, கடலை எண்ணெய் சுத்தமானதா? கடைக்காரர்: கடலையை செக்குல போட்டு லைவ் வீடியோ எடுத்து வச்சிருக்கேன் பாருங்க!",
            "கஸ்டமர்: இந்த மாம்பழம் தித்திக்குமா? கடைக்காரர்: எறும்புங்க எல்லாம் க்யூ கட்டி நிக்குது, நீங்களே பாருங்க!",
            "டீச்சர்: நீ பெருசானதும் என்ன ஆவ? பையன்: கல்யாணம் பண்ணிப்பேன் மேடம்! டீச்சர்: அதில்லை, என்ன வேலை பார்ப்ப? பையன்: மனைவி சொல்ற வேலையெல்லாம் பார்ப்பேன் மேடம்!",
            "கஸ்டமர்: அண்ணா, கூல்டிரிங்க்ஸ் ஜில்லுன்னு இருக்கா? கடைக்காரர்: ஊட்டியில இருந்து இப்போதான் பஸ் ஏறி வந்துச்சு தம்பி!",
            "நண்பன் 1: நான் டயட்ல இருக்கேன்டா! நண்பன் 2: அப்போ இந்த பிரியாணி? நண்பன் 1: இது பிரியாணி இல்லை, மசாலா கலந்த அரிசி சாலட்!",
            "கஸ்டமர்: அண்ணா, இந்த சோப்பு வாசனையா இருக்குமா? கடைக்காரர்: குளிச்சிட்டு வெளிய வந்தா பூக்காரங்களே உங்களை பார்ப்பாங்க சார்!",
            "கஸ்டமர்: 100 கிராம் மிளகு எவ்வளவு? கடைக்காரர்: 80 ரூபாய். கஸ்டமர்: ஏன் இவ்வளவு காரம்? கடைக்காரர்: மிளகு காரமா இல்லாம இனிப்பாவா இருக்கும்!",
            "மனைவி: எனக்கு தங்க வளையல் வாங்கித் தாங்க! கணவர்: முதல்ல வெங்காயம் வாங்கிட்டு வரேன், அதுவே இப்போ தங்கம் விலைதான்!",
            "கஸ்டமர்: அண்ணா, பிரெட் சாஃப்டா இருக்குமா? கடைக்காரர்: தலையணையா வச்சு தூங்கலாம், அவ்வளவு சாஃப்ட்!",
            "நண்பன் 1: என் புது ஷூ எப்படி இருக்கு? நண்பன் 2: சூப்பர்! ஆனா ஏன் கையில வச்சிருக்க? நண்பன் 1: மழையில நனைஞ்சா அழுக்காகிடும்டா!",
            "கஸ்டமர்: இந்த பேனா நல்லா எழுதுமா? கடைக்காரர்: நீங்க எழுத ஆரம்பிச்சா கவிதையா கொட்டும் தம்பி!",
            "ஆசிரியர்: நிலாவுக்கு முதல்ல போனது யாரு? மாணவன்: நிலாவுக்கு முதல்ல போனது பாட்டி வடை சுடத்தான் சார்!",
            "கஸ்டமர்: அண்ணா, கடன் தருவீங்களா? கடைக்காரர்: நாளைக்கு வாங்க தம்பி! (அடுத்த நாள் வந்ததும்: இன்னைக்கும் அதே போர்டுதான், நாளைக்கு வாங்க!)",
            "நண்பன் 1: நீ ஏன் எப்பவும் சிரிச்சிட்டே இருக்க? நண்பன் 2: சிரிச்சா ஃப்ரீ, கோவப்பட்டா பிபி மாத்திரைக்கு காசு செலவாகும்டா!",
            "கஸ்டமர்: இந்த தயிர் கெட்டியா இருக்குமா? கடைக்காரர்: கப்பு கவிழ்த்தாலும் கீழ விழாது சார்!",
            "கஸ்டமர்: அண்ணா, ஐஸ்கிரீம் உருகிடுமா? கடைக்காரர்: நீங்க சாப்பிடுற வேகத்தை பார்த்தா உருகுறதுக்கு முன்னாடியே காலியாகிடும் தம்பி!",
            "நண்பன் 1: காலையில வாக்கிங் போனியா? நண்பன் 2: ஆமாம், பெட்ல இருந்து பாத்ரூம், அப்புறம் டைனிங் டேபிள் — மொத்தம் 30 அடி!",
            "கஸ்டமர்: இந்த பேட்டரி எவ்வளவு நாள் வரும்? கடைக்காரர்: ரிமோட் தொலைஞ்சு போற வரைக்கும் வரும் சார்!",
            "கஸ்டமர்: அண்ணா, கொத்தமல்லி ஃப்ரீயா குடுங்க! கடைக்காரர்: 10 ரூபாய்க்கு பொருள் வாங்கிட்டு 20 ரூபாய்க்கு கொத்தமல்லி கேட்காதீங்க தம்பி!",
            "மனைவி: நீங்க என்னை எவ்வளவு லவ் பண்றீங்க? கணவர்: உனக்காக நிலாவையே கொண்டு வருவேன்! மனைவி: சரி முதல்ல கடையில போய் பால் பாக்கெட் கொண்டு வாங்க!",
            "கஸ்டமர்: இந்த குடை மழையில தாங்குமா? கடைக்காரர்: மழை மட்டுமில்ல, வெயிலுக்கும் சூப்பரா சல்யூட் அடிக்கும் சார்!",
            "நண்பன் 1: எனக்கு தூக்கமே வரமாட்டேங்குதுடா! நண்பன் 2: புக் எடுத்து படி, 2 நிமிஷத்துல குறட்டை வரும்!",
            "கஸ்டமர்: அண்ணா, சர்க்கரை எறும்பு இல்லாம இருக்கா? கடைக்காரர்: எறும்புக்கெல்லாம் நோ என்ட்ரி போர்டு போட்டு வச்சிருக்கோம் சார்!",
            "கஸ்டமர்: இந்த கேக் ஃப்ரெஷ்ஷா? கடைக்காரர்: இன்னும் சூடு கூட ஆறல, பிறந்தநாள் பாட்டு பாடுனா போதும்!",
            "நண்பன் 1: உன் சம்பளம் எவ்வளவுடா? நண்பன் 2: மாசம் 1-ஆம் தேதி ராஜா, 5-ஆம் தேதி காலியாகிடும் பிரஜா!",
            "கஸ்டமர்: அண்ணா, உங்க கடை ஏன் எப்பவும் கூட்டமா இருக்கு? கடைக்காரர்: பொருள் தரமா இருக்கும், கூடவே VBK ஆப்-ல பில்லு 2 செகண்ட்ல வந்துடும் அதான்!"
        ];

        // 24 Pre-Built Shopkeeper Questions (Pure native Tamil & English scripts!)
        const CHECK_AI_QUESTIONS = [
            { id: 'expired', cat: 'stocks', icon: '🚫', ta: 'காலாவதியான பொருட்கள் எவை?', en: 'Which products are already expired?' },
            { id: 'expiring', cat: 'stocks', icon: '⏳', ta: 'விரைவில் காலாவதியாகும் பொருட்கள் எவை?', en: 'Which products are expiring soon?' },
            { id: 'low_stock', cat: 'stocks', icon: '⚠️', ta: 'குறைவாக உள்ள பொருட்கள் (Low stock) எவை?', en: 'Which products have low stock (<10)?' },
            { id: 'empty_stock', cat: 'stocks', icon: '📭', ta: 'காலியான பொருட்கள் (Zero stock) எவை?', en: 'Which products are out of stock?' },
            { id: 'high_stock', cat: 'stocks', icon: '📦', ta: 'அதிகமாக உள்ள பொருட்கள் (High stock) எவை?', en: 'Which products have high stock?' },
            { id: 'all_stocks', cat: 'stocks', icon: '📋', ta: 'மொத்த ஸ்டாக் பட்டியல் & எண்ணிக்கை சொல்லு', en: 'Show total stock count and summary' },
            { id: 'sales_pickup', cat: 'analysis', icon: '🚀', ta: 'விற்பனை வேகமாக நடக்கும் பொருட்கள் எவை?', en: 'Which products are top-selling / picking up?' },
            { id: 'sales_down', cat: 'analysis', icon: '📉', ta: 'விற்பனை குறைவாக உள்ள பொருட்கள் எவை?', en: 'Which products have low or zero sales?' },
            { id: 'today_profit', cat: 'analysis', icon: '💰', ta: 'இன்று எவ்வளவு லாபம் கிடைத்தது?', en: 'How much profit did we make today?' },
            { id: 'today_loss', cat: 'analysis', icon: '🔻', ta: 'இன்று ஏதேனும் நஷ்டம் உள்ளதா?', en: 'Do we have any loss today?' },
            { id: 'today_expenses', cat: 'analysis', icon: '💸', ta: 'இன்று எவ்வளவு செலவு ஆகியுள்ளது?', en: 'How much expenses did we spend today?' },
            { id: 'today_sales', cat: 'analysis', icon: '🧾', ta: 'இன்றைய மொத்த விற்பனை & பில் எவ்வளவு?', en: 'What are today’s total sales and bills?' },
            { id: 'net_summary', cat: 'analysis', icon: '📊', ta: 'மொத்த விற்பனை, லாபம் & நிகர இருப்பு சொல்லு', en: 'Give overall sales, profit and net balance' },
            { id: 'payment_split', cat: 'analysis', icon: '💳', ta: 'Cash, UPI, Card, கடன் பிரிவு எவ்வளவு?', en: 'Show Cash, UPI, Card, and Credit split' },
            { id: 'last_stock', cat: 'store', icon: '🚚', ta: 'கடைசியாக வந்த ஸ்டாக் எது?', en: 'What was the last stock purchase entry?' },
            { id: 'last_billing', cat: 'store', icon: '🕒', ta: 'கடைசி பில் விவரம் & தொகை என்ன?', en: 'Show details of the last completed bill' },
            { id: 'kadan_pending', cat: 'store', icon: '📒', ta: 'மொத்த கடன் பாக்கி எவ்வளவு?', en: 'How much credit is pending?' },
            { id: 'wallet_bal', cat: 'store', icon: '👛', ta: 'VBK வாலட் இருப்பு எவ்வளவு?', en: 'What is my VBK Wallet balance?' },
            { id: 'b2b_offers', cat: 'store', icon: '🤝', ta: 'B2B மொத்த சந்தையில் என்ன சலுகைகள் உள்ளன?', en: 'What wholesale offers are on B2B?' },
            { id: 'reminders_notes', cat: 'store', icon: '⏰', ta: 'இன்றைய நினைவூட்டல்கள் & குறிப்புகள் என்ன?', en: 'Check today’s reminders and calendar notes' },
            { id: 'restock_advice', cat: 'store', icon: '💡', ta: 'உடனே ஆர்டர் செய்ய வேண்டிய பொருட்கள் எவை?', en: 'Which items need immediate restocking?' },
            { id: 'date_time', cat: 'store', icon: '📅', ta: 'இன்றைய தேதி, கிழமை & நேரம் என்ன?', en: 'What is today’s date, day, and current time?' },
            { id: 'tamil_joke', cat: 'jokes', icon: '😂', ta: 'ஒரு நகைச்சுவை ஜோக் சொல்லு!', en: 'Tell me a funny joke!' },
            { id: 'another_joke', cat: 'jokes', icon: '🤣', ta: 'இன்னொரு சூப்பர் ஜோக் சொல்லு!', en: 'Tell another funny joke!' }
        ];

        function openCheckAiModal() {
            const modal = document.getElementById('checkAiModal');
            if (!modal) return;
            modal.classList.remove('hidden');
            renderCheckAiChips();
            const box = document.getElementById('checkAiChatBox');
            if (box && box.children.length === 0) {
                appendCheckAiMsg('ai', 'வணக்கம்! நான் உங்க Check AI. மேல இருக்குற "Start" பட்டனை அழுத்துங்க, இல்லனா கீழ இருக்குற கேள்விகளை டச் பண்ணுங்க!');
            }
        }

        function closeCheckAiModal() {
            stopCheckAiAudio();
            const modal = document.getElementById('checkAiModal');
            if (modal) modal.classList.add('hidden');
        }

        function setCheckAiLang(lang) {
            checkAiLang = (lang === 'en-IN') ? 'en-IN' : 'ta-IN';
            const bTa = document.getElementById('chkLang_ta');
            const bEn = document.getElementById('chkLang_en');
            if (bTa) bTa.className = checkAiLang === 'ta-IN'
                ? 'px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-400 text-slate-950 transition'
                : 'px-2.5 py-1 rounded-full text-[10px] font-bold text-slate-200 transition';
            if (bEn) bEn.className = checkAiLang === 'en-IN'
                ? 'px-2.5 py-1 rounded-full text-[10px] font-black bg-cyan-300 text-slate-950 transition'
                : 'px-2.5 py-1 rounded-full text-[10px] font-bold text-slate-200 transition';
            renderCheckAiChips();
            const greet = checkAiLang === 'ta-IN'
                ? 'வணக்கம் நான் உங்க செக் ஏஐ, நம்ம இப்போ ஸ்டாக்ஸ் அண்ட் அனாலிசிஸ் பார்ப்போமா? கேளுங்க உங்க டவுட்ட!'
                : 'Hello! I am your Check AI. Shall we check your stocks and store analysis now? Tap any question below!';
            appendCheckAiMsg('ai', greet);
            const chkModal = document.getElementById('checkAiModal');
            if (chkModal && !chkModal.classList.contains('hidden')) {
                speakCheckAiHd(greet);
            }
        }

        function setCheckAiCategory(cat) {
            checkAiCategory = cat;
            ['all', 'stocks', 'analysis', 'store', 'jokes'].forEach(k => {
                const btn = document.getElementById('chkCat_' + k);
                if (!btn) return;
                btn.className = k === cat
                    ? 'px-3 py-1 rounded-full bg-slate-900 text-white shrink-0 shadow-sm'
                    : 'px-3 py-1 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 shrink-0';
            });
            renderCheckAiChips();
        }

        function getSalesMetricsForWindow(windowMs) {
            const now = Date.now();
            const salesArr = ((currentUser && currentUser.sales) || []).filter(s => !windowMs || !s.ts || (now - s.ts) <= windowMs);
            const expArr = ((currentUser && currentUser.expenses) || []).filter(e => !windowMs || !e.id || (now - e.id) <= windowMs);
            const totalSales = salesArr.reduce((a, x) => a + (Number(x.total) || 0), 0);
            const totalProfit = salesArr.reduce((a, x) => a + (Number(x.profit) || 0), 0);
            const totalExpenses = expArr.reduce((a, x) => a + (Number(x.amt) || 0), 0);
            const modes = { Cash: 0, UPI: 0, Card: 0, Kadan: 0 };
            const itemMap = {};
            salesArr.forEach(s => {
                modes[s.mode] = (modes[s.mode] || 0) + (Number(s.total) || 0);
                (s.items || []).forEach(it => {
                    const nm = (it.name || 'Item').replace(/\s*\([^)]*\)/g, '').trim();
                    itemMap[nm] = Number(((itemMap[nm] || 0) + Number(it.qty || 1)).toFixed(3));
                });
            });
            const sortedItems = Object.entries(itemMap).sort((a, b) => b[1] - a[1]);
            return { totalSales, totalProfit, totalExpenses, netProfit: totalProfit - totalExpenses, modes, sortedItems };
        }

        function getTodayTamilDayAndDate() {
            const now = new Date();
            const taDays = ['ஞாயிற்றுக்கிழமை', 'திங்கட்கிழமை', 'செவ்வாய்க்கிழமை', 'புதன்கிழமை', 'வியாழக்கிழமை', 'வெள்ளிக்கிழமை', 'சனிக்கிழமை'];
            const enStr = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
            const taStr = `${taDays[now.getDay()]}, ${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}`;
            return { ta: taStr, en: enStr };
        }

        function triggerSpecificTamilJoke(idx) {
            unlockCheckAiAudio();
            const i = ((idx % TAMIL_50_JOKES.length) + TAMIL_50_JOKES.length) % TAMIL_50_JOKES.length;
            const joke = TAMIL_50_JOKES[i];
            const num = i + 1;
            checkAiJokeIndex = (i + 1) % TAMIL_50_JOKES.length;
            appendCheckAiMsg('user', checkAiLang === 'ta-IN' ? `😂 தமிழ் ஜோக் #${num}` : `😂 Tamil Joke #${num}`);
            const reply = checkAiLang === 'ta-IN' ? `ஜோக் நம்பர் ${num}: ${joke}` : `Tamil Joke #${num}: ${joke}`;
            appendCheckAiMsg('ai', reply);
            speakCheckAiHd(reply);
        }

        function triggerRandomTamilJoke() {
            const randIdx = Math.floor(Math.random() * TAMIL_50_JOKES.length);
            triggerSpecificTamilJoke(randIdx);
        }

        function renderCheckAiChips() {
            const grid = document.getElementById('checkAiChipsGrid');
            if (!grid) return;

            // Show 1,000 Tamil Jokes with fast pagination (25 per page) + instant Random (1-1000)
            if (checkAiCategory === 'jokes') {
                ensure1000TamilJokes();
                const total = TAMIL_50_JOKES.length;
                const perPage = 24;
                const maxPage = Math.max(1, Math.ceil(total / perPage));
                window._vbkJokePage = Math.min(maxPage, Math.max(1, window._vbkJokePage || 1));
                const start = (window._vbkJokePage - 1) * perPage;
                const slice = TAMIL_50_JOKES.slice(start, start + perPage);
                const topControls = `
          <div class="col-span-1 sm:col-span-2 flex flex-wrap items-center gap-1.5">
            <button type="button" onclick="triggerRandomTamilJoke()" class="flex-1 p-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition">
              <span>🎲</span><span>Random Joke (1 – ${total})</span>
            </button>
            <div class="flex items-center gap-1 bg-white/10 p-1 rounded-xl text-[10px] font-bold">
              <button type="button" onclick="window._vbkJokePage=Math.max(1,(window._vbkJokePage||1)-1);renderCheckAiChips()" class="px-2 py-1 rounded-lg bg-white/10 text-white">‹</button>
              <span class="px-1.5 text-amber-200">${window._vbkJokePage}/${maxPage}</span>
              <button type="button" onclick="window._vbkJokePage=Math.min(${maxPage},(window._vbkJokePage||1)+1);renderCheckAiChips()" class="px-2 py-1 rounded-lg bg-white/10 text-white">›</button>
            </div>
          </div>`;
                const cardsHtml = slice.map((jk, off) => {
                    const idx = start + off;
                    const preview = jk.length > 54 ? jk.slice(0, 54) + '…' : jk;
                    return `<button type="button" onclick="triggerSpecificTamilJoke(${idx})" class="joke-card-item p-2.5 rounded-xl text-left text-xs transition flex items-start gap-2">
            <span class="px-1.5 py-0.5 rounded-lg bg-pink-600 text-white font-black text-[10px] shrink-0">#${idx + 1}</span>
            <span class="font-semibold leading-snug line-clamp-2">${preview}</span>
          </button>`;
                }).join('');
                grid.innerHTML = topControls + cardsHtml;
                return;
            }

            const list = checkAiCategory === 'all'
                ? CHECK_AI_QUESTIONS
                : CHECK_AI_QUESTIONS.filter(q => q.cat === checkAiCategory);
            grid.innerHTML = list.map(q => {
                const label = checkAiLang === 'ta-IN' ? q.ta : q.en;
                return `<button type="button" onclick="triggerCheckAiQuestion('${q.id}')" class="p-2.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-400 text-xs font-bold text-slate-800 flex items-center gap-2 transition active:scale-[0.98]">
          <span class="text-base shrink-0">${q.icon}</span>
          <span class="leading-snug">${label}</span>
        </button>`;
            }).join('');
        }

        function appendCheckAiMsg(sender, text) {
            const box = document.getElementById('checkAiChatBox');
            if (!box) return;
            const cleanTxt = text || 'No data available yet.';
            const div = document.createElement('div');
            if (sender === 'user') {
                div.className = 'vbk-chk-user-bubble ml-auto max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-br-sm font-bold shadow-sm';
                div.textContent = cleanTxt;
            } else {
                div.className = 'vbk-chk-ai-bubble mr-auto max-w-[92%] px-3.5 py-2.5 rounded-2xl rounded-bl-sm font-medium leading-relaxed shadow-sm whitespace-pre-line';
                const txtSpan = document.createElement('div');
                txtSpan.textContent = cleanTxt;
                div.appendChild(txtSpan);
                const bar = document.createElement('div');
                bar.className = 'mt-1.5 flex items-center justify-end';
                const playBtn = document.createElement('button');
                playBtn.type = 'button';
                playBtn.className = 'vbk-chk-replay-btn inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-700 transition active:scale-95';
                playBtn.textContent = '🔊 Play Voice';
                playBtn.addEventListener('click', () => {
                    if (typeof primeCheckAiAudioEl === 'function') primeCheckAiAudioEl();
                    if (typeof unlockCheckAiAudio === 'function') unlockCheckAiAudio();
                    if (typeof speakCheckAiHd === 'function') speakCheckAiHd(cleanTxt);
                });
                bar.appendChild(playBtn);
                div.appendChild(bar);
            }
            box.appendChild(div);
            box.scrollTop = box.scrollHeight;
        }

        function startCheckAiSession() {
            unlockCheckAiAudio();
            const startMsg = checkAiLang === 'ta-IN'
                ? 'வணக்கம் நான் உங்க செக் ஏஐ, நம்ம இப்போ ஸ்டாக்ஸ் அண்ட் அனாலிசிஸ் பார்ப்போமா? கேளுங்க உங்க டவுட்ட!'
                : 'Hello! I am your Check AI. Shall we check your stocks and store analysis now? Tap your question below!';
            appendCheckAiMsg('ai', startMsg);
        }

        function triggerCheckAiQuestion(qid) {
            unlockCheckAiAudio();
            const qObj = CHECK_AI_QUESTIONS.find(x => x.id === qid);
            if (!qObj) return;
            const userPromptText = checkAiLang === 'ta-IN' ? qObj.ta : qObj.en;
            appendCheckAiMsg('user', userPromptText);
            const answer = buildCheckAiStoreAnswer(qid);
            appendCheckAiMsg('ai', answer);
        }

        function buildCheckAiStoreAnswer(qid) {
            const isTa = (window.checkAiLang || checkAiLang) === 'ta-IN';
            const buckets = getStockBuckets();
            const allProds = buckets.all || [];
            const sales = (currentUser && currentUser.sales) || [];
            const expenses = (currentUser && currentUser.expenses) || [];
            const kadan = (currentUser && currentUser.kadan) || [];
            const stockHist = (currentUser && currentUser.stockHistory) || [];

            const todayStart = new Date();
            todayStart.setHours(0, 0, 0, 0);
            const todayMs = todayStart.getTime();

            const todaySales = sales.filter(s => !s.ts || s.ts >= todayStart.getTime());
            const todayExp = expenses.filter(e => !e.id || e.id >= todayMs);

            const sum = (arr, key) => arr.reduce((a, x) => a + (Number(x[key]) || 0), 0);

            if (qid === 'expired') {
                if (!buckets.expired.length) {
                    return isTa
                        ? 'நல்ல செய்தி! உங்க கடையில எக்ஸ்பயர் ஆன பொருள் எதுவுமே இல்ல.'
                        : 'Good news! You have zero expired products in your store.';
                }
                const names = buckets.expired.map(p => `${p.name} (${p.expiry})`).join(', ');
                return isTa
                    ? `கவனம்! மொத்தம் ${buckets.expired.length} பொருட்கள் எக்ஸ்பயர் ஆகிடுச்சு: ${names}. உடனே ஷெல்ஃப்ல இருந்து எடுத்துடுங்க.`
                    : `Alert! ${buckets.expired.length} products have expired: ${names}. Please remove them from shelves.`;
            }

            if (qid === 'expiring') {
                if (!buckets.expiring.length) {
                    return isTa
                        ? 'அடுத்த 30 நாள்ல எக்ஸ்பயர் ஆகப் போற பொருள் எதுவும் இல்ல, எல்லாம் சேஃப்!'
                        : 'No products are expiring in the next 30 days. Everything is safe!';
                }
                const names = buckets.expiring.map(p => `${p.name} (${p.expiry})`).join(', ');
                return isTa
                    ? `அடுத்த 30 நாள்ல ${buckets.expiring.length} பொருட்கள் எக்ஸ்பயர் ஆகப் போகுது: ${names}. இத முதல்ல வித்துடுங்க.`
                    : `${buckets.expiring.length} products are expiring within 30 days: ${names}. Sell these on priority.`;
            }

            if (qid === 'low_stock') {
                if (!allProds.length) {
                    return isTa
                        ? 'ஸ்டாக் இல்ல! உங்க கடையில இன்னும் எந்த பொருளும் ஸ்டாக்ல சேர்க்கல.'
                        : 'No stock available! You have not added any products to your stock yet.';
                }
                if (!buckets.low.length) {
                    const hasAnyStock = allProds.some(p => Number(p.stock) > 0);
                    if (!hasAnyStock) {
                        return isTa
                            ? 'எல்லா பொருட்களும் ஸ்டாக் காலி (0) ஆகிடுச்சு! உடனே ஸ்டாக் ஏத்துங்க.'
                            : 'All products are completely out of stock (0)! Please restock immediately.';
                    }
                    return isTa
                        ? 'கம்மியா இருக்குற ஸ்டாக் எதுவுமே இல்ல, எல்லா பொருளும் போதுமான அளவு இருக்கு.'
                        : 'No low stock items right now. All products have healthy quantities.';
                }
                const list = buckets.low.map(p => `${p.name} (${p.stock})`).join(', ');
                return isTa
                    ? `மொத்தம் ${buckets.low.length} பொருட்கள் 10-க்கும் கம்மியா இருக்கு: ${list}. சீக்கிரம் ஆர்டர் போடுங்க.`
                    : `${buckets.low.length} items are running low (below 10): ${list}. Reorder soon.`;
            }

            if (qid === 'empty_stock') {
                if (!allProds.length) {
                    return isTa
                        ? 'ஸ்டாக் இல்ல! உங்க கடையில இன்னும் ஒரு பொருளும் சேர்க்கல.'
                        : 'No stock available! Your store inventory is completely empty.';
                }
                if (!buckets.empty.length) {
                    return isTa
                        ? 'காலியான ஸ்டாக் எதுவும் இல்ல! எல்லா ஐட்டமும் ஸ்டாக்ல இருக்கு.'
                        : 'Zero out-of-stock items! Everything is currently available.';
                }
                const list = buckets.empty.map(p => p.name).join(', ');
                return isTa
                    ? `${buckets.empty.length} பொருட்கள் சுத்தமா காலி ஆகிடுச்சு: ${list}. உடனே ஸ்டாக் அப்டேட் பண்ணுங்க.`
                    : `${buckets.empty.length} products are completely out of stock: ${list}. Restock immediately.`;
            }

            if (qid === 'high_stock') {
                if (!allProds.length) {
                    return isTa ? 'ஸ்டாக் லிஸ்ட் இன்னும் காலியா இருக்கு.' : 'Your stock list is currently empty.';
                }
                const sortedHigh = [...allProds].filter(p => Number(p.stock) > 0).sort((a, b) => Number(b.stock) - Number(a.stock)).slice(0, 5);
                const list = sortedHigh.map(p => `${p.name} (${p.stock})`).join(', ');
                return isTa
                    ? `கடையில அதிகமா இருக்குற டாப் ஸ்டாக்ஸ்: ${list}.`
                    : `Top high-stock items in your store: ${list}.`;
            }

            if (qid === 'all_stocks') {
                if (!allProds.length) {
                    return isTa
                        ? 'ஸ்டாக் இல்ல! இன்னும் எந்த பொருளும் ஸ்டாக்ல சேர்க்கல. Advance → Stock Update-ல போய் பொருள் சேருங்க.'
                        : 'No stock available! Your store inventory is empty. Go to Advance → Stock Update to add products.';
                }
                const totUnits = allProds.reduce((s, p) => s + (Number(p.stock) || 0), 0);
                if (totUnits <= 0) {
                    return isTa
                        ? `மொத்தம் ${allProds.length} பொருட்கள் இருக்கு, ஆனா எல்லாமே 0 ஸ்டாக்! உடனே ஸ்டாக் அப்டேட் பண்ணுங்க.`
                        : `You have ${allProds.length} items listed, but all are at 0 stock! Please restock.`;
                }
                return isTa
                    ? `மொத்தம் ${allProds.length} வகை பொருட்கள், ${totUnits} யூனிட்ஸ் இருக்கு. இதுல ${buckets.low.length} கம்மி ஸ்டாக், ${buckets.empty.length} காலி ஸ்டாக்.`
                    : `You have ${allProds.length} product varieties totaling ${totUnits} units, with ${buckets.low.length} low-stock and ${buckets.empty.length} empty items.`;
            }

            if (qid === 'sales_pickup') {
                const m = getSalesMetricsForWindow(null);
                if (!m.sortedItems.length) {
                    return isTa ? 'இன்னும் பில் எதுவும் போடல. பில் போட ஆரம்பிச்சதும் டாப் சேல்ஸ் ஐட்டம் சொல்றேன்.' : 'No bills recorded yet. Once you bill items, I will track top performers.';
                }
                const top = m.sortedItems.slice(0, 4).map(([n, q]) => `${n} (${q} வித்திருக்கு)`).join(', ');
                return isTa
                    ? `சேல்ஸ் பிக்கப்ல டாப்ல இருக்குற பொருட்கள்: ${top}. இதுக்கு நல்ல டிமாண்ட் இருக்கு!`
                    : `Products picking up fast in sales: ${m.sortedItems.slice(0, 4).map(([n, q]) => `${n} (${q} sold)`).join(', ')}.`;
            }

            if (qid === 'sales_down') {
                if (!allProds.length) {
                    return isTa ? 'முதல்ல ஸ்டாக்ஸ்ல பொருட்களை சேருங்க.' : 'Please add products to your stocks first.';
                }
                const soldMap = {};
                sales.forEach(s => (s.items || []).forEach(it => {
                    const k = (it.name || '').replace(/\s*\([^)]*\)/g, '').trim().toLowerCase();
                    soldMap[k] = (soldMap[k] || 0) + Number(it.qty || 1);
                }));
                const slow = allProds
                    .map(p => ({ name: p.name, sold: soldMap[p.name.toLowerCase()] || 0 }))
                    .sort((a, b) => a.sold - b.sold)
                    .slice(0, 4);
                const list = slow.map(x => `${x.name} (${x.sold} வித்திருக்கு)`).join(', ');
                return isTa
                    ? `சேல்ஸ் டவுனா இருக்குற மெதுவா நகரும் பொருட்கள்: ${list}. இதுக்கு ஆஃபர் போட்டு விக்கலாம்.`
                    : `Slow-moving products with low sales: ${slow.map(x => `${x.name} (${x.sold} sold)`).join(', ')}.`;
            }

            if (qid === 'today_profit') {
                const gross = sum(todaySales, 'profit');
                const exp = sum(todayExp, 'amt');
                const net = gross - exp;
                return isTa
                    ? `இன்னைக்கு ${todaySales.length} பில் மூலமா மொத்த லாபம் ${gross} ரூபாய், செலவு ${exp} ரூபாய் போக நிகர லாபம் ${net} ரூபாய்.`
                    : `Today across ${todaySales.length} bills, gross profit is ${gross} rupees, and after ${exp} rupees expenses, net profit is ${net} rupees.`;
            }

            if (qid === 'today_loss') {
                const gross = sum(todaySales, 'profit');
                const exp = sum(todayExp, 'amt');
                const net = gross - exp;
                if (net < 0) {
                    return isTa
                        ? `இன்னைக்கு செலவு ${exp} ரூபாய், லாபம் ${gross} ரூபாய். அதனால ${Math.abs(net)} ரூபாய் நஷ்டம் காட்டுது.`
                        : `Today expenses are ${exp} rupees against ${gross} rupees profit, showing a net loss of ${Math.abs(net)} rupees.`;
                }
                return isTa
                    ? `நல்ல செய்தி! இன்னைக்கு நஷ்டம் எதுவும் இல்ல, ஜீரோ நஷ்டம். நிகர லாபம் ${net} ரூபாய் இருக்கு.`
                    : `Good news! Zero loss today. You have a net profit of ${net} rupees.`;
            }

            if (qid === 'today_expenses') {
                const exp = sum(todayExp, 'amt');
                if (!todayExp.length) {
                    return isTa ? 'இன்னைக்கு கடை செலவு எதுவும் பதிவு ஆகல, ஜீரோ ரூபாய்.' : 'No shop expenses recorded today (₹0).';
                }
                const notes = todayExp.slice(0, 4).map(e => `${e.note} ₹${e.amt}`).join(', ');
                return isTa
                    ? `இன்னைக்கு மொத்த செலவு ${exp} ரூபாய். விவரம்: ${notes}.`
                    : `Today’s total expenses are ${exp} rupees: ${notes}.`;
            }

            if (qid === 'today_sales') {
                const tot = sum(todaySales, 'total');
                return isTa
                    ? `இன்னைக்கு மொத்தம் ${todaySales.length} பில் போட்டுருக்கோம், மொத்த விற்பனை ${tot} ரூபாய்.`
                    : `Today you completed ${todaySales.length} bills for a total sales value of ${tot} rupees.`;
            }

            if (qid === 'net_summary') {
                const allM = getSalesMetricsForWindow(null);
                return isTa
                    ? `இதுவரைக்கும் மொத்த விற்பனை ${allM.totalSales} ரூபாய், மொத்த லாபம் ${allM.totalProfit} ரூபாய், செலவு ${allM.totalExpenses} ரூபாய், நிகர லாபம் ${allM.netProfit} ரூபாய்.`
                    : `Overall total sales are ${allM.totalSales} rupees, gross profit ${allM.totalProfit} rupees, expenses ${allM.totalExpenses} rupees, and net profit ${allM.netProfit} rupees.`;
            }

            if (qid === 'payment_split') {
                const allM = getSalesMetricsForWindow(null);
                return isTa
                    ? `பேமென்ட் விவரம்: கேஷ் ${allM.modes.Cash} ரூபாய், UPI ${allM.modes.UPI} ரூபாய், கார்ட் ${allM.modes.Card} ரூபாய், கடன் ${allM.modes.Kadan} ரூபாய்.`
                    : `Payment split: Cash ${allM.modes.Cash} rupees, UPI ${allM.modes.UPI} rupees, Card ${allM.modes.Card} rupees, and Credit ${allM.modes.Kadan} rupees.`;
            }

            if (qid === 'last_stock') {
                if (!stockHist.length) {
                    return isTa ? 'ஸ்டாக் பர்ச்சேஸ் ஹிஸ்டரியில இன்னும் எந்த என்ட்ரியும் இல்ல.' : 'No stock purchase history recorded yet.';
                }
                const last = stockHist[0];
                return isTa
                    ? `கடைசியா ${last.date} அன்னைக்கு ${last.supplier} கிட்ட இருந்து ${last.itemsSummary} வாங்கியிருக்கோம், மொத்த செலவு ${last.totalCost} ரூபாய்.`
                    : `Last stock purchase was on ${last.date} from ${last.supplier}: ${last.itemsSummary} for ${last.totalCost} rupees.`;
            }

            if (qid === 'last_billing') {
                if (!sales.length) {
                    return isTa ? 'இன்னும் ஒரு பில் கூட போடல.' : 'No bills have been created yet.';
                }
                const last = sales[0];
                const itemsStr = (last.items || []).map(i => `${i.name} ×${i.qty}`).join(', ');
                return isTa
                    ? `கடைசி பில் ${last.id} (${last.time}) — ${itemsStr}. மொத்த தொகை ${last.total} ரூபாய், பேமென்ட் ${last.mode}.`
                    : `Last bill is ${last.id} at ${last.time}: ${itemsStr}. Total ${last.total} rupees via ${last.mode === 'Kadan' ? 'Credit' : last.mode}.`;
            }

            if (qid === 'kadan_pending') {
                const tot = sum(kadan, 'amount');
                if (!kadan.length) {
                    return isTa ? 'கடன் பாக்கி யாரும் இல்ல, ஜீரோ ரூபாய்!' : 'No pending credit entries (₹0).';
                }
                const who = kadan.slice(0, 4).map(k => `${k.name} ₹${k.amount}`).join(', ');
                return isTa
                    ? `மொத்த கடன் பாக்கி ${tot} ரூபாய். விவரம்: ${who}.`
                    : `Total pending credit is ${tot} rupees: ${who}.`;
            }

            if (qid === 'wallet_bal') {
                const bal = (currentUser && currentUser.walletBalance) || 0;
                return isTa
                    ? `உங்க VBK வாலெட் பேலன்ஸ் ${bal} ரூபாய் இருக்கு.`
                    : `Your VBK Wallet balance is ${bal} rupees.`;
            }

            if (qid === 'b2b_offers') {
                const posts = [...((b2bStore && b2bStore.vbkWholesalePosts) || []), ...((b2bStore && b2bStore.dealerWholesalePosts) || [])];
                if (!posts.length) {
                    return isTa ? 'இப்போ B2B ஹோல்சேல் மார்க்கெட்ல புது ஆஃபர்ஸ் எதுவும் இல்ல.' : 'No active B2B wholesale offers right now.';
                }
                const top = posts.slice(0, 3).map(p => `${p.name} ₹${p.price}`).join(', ');
                return isTa
                    ? `B2B ஹோல்சேல்ல ${posts.length} ஆஃபர்ஸ் இருக்கு: ${top}.`
                    : `There are ${posts.length} B2B wholesale offers: ${top}.`;
            }

            if (qid === 'reminders_notes') {
                const rems = (currentUser && currentUser.reminders) || [];
                const todayIso = new Date().toISOString().slice(0, 10);
                const calToday = ((currentUser && currentUser.calendarEvents) || {})[todayIso] || [];
                if (!rems.length && !calToday.length) {
                    return isTa ? 'இன்னைக்கு ரிமைண்டர்ஸ் மற்றும் காலண்டர் நோட்ஸ் எதுவும் இல்ல.' : 'No reminders or calendar events scheduled for today.';
                }
                const remTxt = rems.slice(0, 3).map(r => `${r.time} ${r.title}`).join(', ');
                const calTxt = calToday.slice(0, 3).map(c => c.text).join(', ');
                return isTa
                    ? `இன்னைக்கு ரிமைண்டர்ஸ்: ${remTxt || 'இல்ல'}. காலண்டர் நோட்ஸ்: ${calTxt || 'இல்ல'}.`
                    : `Today’s reminders: ${remTxt || 'None'}. Calendar notes: ${calTxt || 'None'}.`;
            }

            if (qid === 'restock_advice') {
                const urgent = [...buckets.empty.map(x => x.name), ...buckets.low.map(x => x.name)];
                if (!urgent.length) {
                    return isTa ? 'எல்லா பொருட்களும் நல்ல ஸ்டாக்ல இருக்கு, இப்போதைக்கு அவசர ஆர்டர் தேவையில்ல.' : 'All items are well-stocked. No urgent restocking needed right now.';
                }
                return isTa
                    ? `உடனே ஆர்டர் போட வேண்டிய பொருட்கள்: ${urgent.slice(0, 6).join(', ')}. B2B ஹோல்சேல்ல செக் பண்ணி ஆர்டர் போடுங்க.`
                    : `Items to restock immediately: ${urgent.slice(0, 6).join(', ')}. Check B2B Wholesale to place orders.`;
            }

            if (qid === 'date_time') {
                const dt = getTodayTamilDayAndDate();
                const tm = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
                return isTa
                    ? `இன்னைக்கு ${dt.ta}, இப்போ மணி ${tm} ஆகுது.`
                    : `Today is ${dt.en}, and the current time is ${tm}.`;
            }

            if (qid === 'tamil_joke' || qid === 'another_joke') {
                const joke = TAMIL_50_JOKES[checkAiJokeIndex % TAMIL_50_JOKES.length];
                const num = (checkAiJokeIndex % TAMIL_50_JOKES.length) + 1;
                checkAiJokeIndex++;
                return isTa
                    ? `ஜோக் நம்பர் ${num}: ${joke}`
                    : `Tamil Joke #${num}: ${joke}`;
            }

            return isTa ? 'சொல்லுங்க, வேற என்ன தகவல் வேணும்?' : 'Tell me what else you would like to check.';
        }

        // =========================================================================
        // SEAMLESS ZERO-BREAK GEMINI HD LADY VOICE ENGINE (24kHz PCM SINGLE-BUFFER)
        // =========================================================================
        function getCheckAiAudioEl() {
            let el = document.getElementById('vbkCheckAiAudioEl');
            if (!el) {
                el = document.createElement('audio');
                el.id = 'vbkCheckAiAudioEl';
                el.preload = 'auto';
                el.setAttribute('playsinline', 'true');
                el.setAttribute('webkit-playsinline', 'true');
                el.setAttribute('referrerpolicy', 'no-referrer');
                el.style.display = 'none';
                (document.body || document.documentElement).appendChild(el);
            }
            return el;
        }

        function primeCheckAiAudioEl() {
            try {
                const el = getCheckAiAudioEl();
                window._vbkPreUnlockedAudio = el;
                if (window._vbkCheckAiElPrimed) return;
                window._vbkCheckAiElPrimed = true;
                if (el.paused && !el.currentSrc) {
                    el.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
                    el.muted = true;
                    const p = el.play();
                    if (p && typeof p.then === 'function') {
                        p.then(() => { el.pause(); el.muted = false; }).catch(() => { el.muted = false; });
                    } else {
                        el.muted = false;
                    }
                }
            } catch (_) { }
        }

        // Eagerly warm up browser SpeechSynthesis voices (Windows/Android load them asynchronously!)
        try {
            if ('speechSynthesis' in window) {
                window._vbkCachedSynthVoices = window.speechSynthesis.getVoices() || [];
                window.speechSynthesis.addEventListener?.('voiceschanged', () => {
                    try { window._vbkCachedSynthVoices = window.speechSynthesis.getVoices() || []; } catch (_) { }
                });
            }
        } catch (_) { }

        function unlockCheckAiAudio() {
            try {
                if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
                primeCheckAiAudioEl();
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx) {
                    if (!checkAiAudioCtx) checkAiAudioCtx = new AudioCtx();
                    if (checkAiAudioCtx.state === 'suspended') {
                        checkAiAudioCtx.resume().catch(() => { });
                    }
                }
            } catch (e) { }
        }

        function stopCheckAiAudio() {
            checkAiSpeakToken++;
            try {
                if (checkAiActiveSource) {
                    checkAiActiveSource.onended = null;
                    checkAiActiveSource.stop();
                    checkAiActiveSource.disconnect();
                    checkAiActiveSource = null;
                }
            } catch (e) { }
            try {
                if (window.VbkNativeTts && typeof window.VbkNativeTts.stop === 'function') {
                    window.VbkNativeTts.stop();
                }
            } catch (e) { }
            try {
                const aEl = window._vbkCheckAiTtsAudio || document.getElementById('vbkCheckAiAudioEl');
                if (aEl) {
                    aEl.onended = null;
                    aEl.onerror = null;
                    aEl.pause();
                    aEl.muted = false;
                }
                window._vbkCheckAiTtsAudio = null;
            } catch (e) { }
            try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) { }
            setCheckAiSpeakingUi(false);
        }

        function setCheckAiSpeakingUi(speaking) {
            const dot = document.getElementById('checkAiVoiceDot');
            const wave = document.getElementById('checkAiWave');
            const banner = document.getElementById('checkAiVoiceBanner');
            const muteBtn = document.getElementById('btnCheckAiMute');
            if (dot) {
                dot.className = speaking
                    ? 'w-2.5 h-2.5 rounded-full bg-cyan-300 animate-ping shrink-0'
                    : 'w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0';
            }
            if (wave) {
                wave.classList.toggle('hidden', !speaking);
                wave.classList.toggle('flex', speaking);
            }
            if (muteBtn) muteBtn.classList.toggle('hidden', !speaking);
            if (banner && !speaking) {
                banner.textContent = checkAiLang === 'ta-IN'
                    ? 'Ready — கீழ இருக்குற கேள்வியை டச் பண்ணுங்க'
                    : 'Ready — Tap any question below';
            }
        }

        function getCheckAiGeminiKey() {
            const isStaleOldKey = (k) => typeof k === 'string' && k.length === 53 && k.startsWith('AQ.Ab8R') && k.endsWith('KWv1w');
            const stored = (currentUser && currentUser.geminiApiKey ? currentUser.geminiApiKey : '').trim();
            if (isStaleOldKey(stored) && currentUser) {
                currentUser.geminiApiKey = '';
                try { saveUser(); } catch (e) { }
                return '';
            }
            if (stored.length >= 15) return stored;
            const localSaved = (localStorage.getItem('vbk_gemini_api_key') || '').trim();
            if (isStaleOldKey(localSaved)) {
                try { localStorage.removeItem('vbk_gemini_api_key'); } catch (e) { }
                return '';
            }
            if (localSaved.length >= 15) return localSaved;
            return '';
        }

        function getSavedGeminiKey() {
            return getCheckAiGeminiKey();
        }
        window.getSavedGeminiKey = getSavedGeminiKey;

        function toggleGeminiKeyVisibility() {
            const inp = document.getElementById('vtGeminiKeyInp');
            if (!inp) return;
            inp.type = inp.type === 'password' ? 'text' : 'password';
        }
        window.toggleGeminiKeyVisibility = toggleGeminiKeyVisibility;

        function saveGeminiApiKeyFromUi() {
            const inp = document.getElementById('vtGeminiKeyInp');
            const st = document.getElementById('vtGeminiStatusTxt');
            const cleaned = String(inp ? inp.value : '').replace(/[^\x21-\x7E]/g, '').trim();
            if (cleaned && cleaned.length < 15) {
                if (st) st.textContent = 'Invalid Gemini API key format (too short).';
                return alert('Please enter a valid Gemini API key.');
            }
            try {
                if (cleaned) localStorage.setItem('vbk_gemini_api_key', cleaned);
                else localStorage.removeItem('vbk_gemini_api_key');
            } catch (_) { }
            if (window.currentUser) {
                window.currentUser.geminiApiKey = cleaned;
                try { if (typeof saveUser === 'function') saveUser(); } catch (_) { }
            }
            window._lastPhotoAiErr75 = '';
            if (st) st.textContent = cleaned ? 'Gemini API key saved & synced to your profile.' : 'Gemini API key cleared.';
            alert(cleaned ? '✅ Gemini API key saved! Photo AI & Voice AI are ready.' : 'Gemini API key cleared.');
        }
        window.saveGeminiApiKeyFromUi = saveGeminiApiKeyFromUi;

        async function checkGeminiApiConnection() {
            const inp = document.getElementById('vtGeminiKeyInp');
            const st = document.getElementById('vtGeminiStatusTxt');
            const candidate = String((inp && inp.value) || getCheckAiGeminiKey() || '').replace(/[^\x21-\x7E]/g, '').trim();
            if (!candidate || candidate.length < 15) {
                if (st) st.textContent = 'Enter a Gemini API key first (or use Edge Function AI).';
                return alert('Paste your Gemini API key (AIza...) and click Save first.');
            }
            if (st) st.textContent = 'Testing Gemini API connection...';
            try {
                const isAiza = /^AIza/i.test(candidate);
                let res = null;
                for (const model of ['gemini-3.5-flash-lite', 'gemini-2.5-flash']) {
                    const url = isAiza
                        ? `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(candidate)}`
                        : `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
                    const headers = isAiza
                        ? { 'Content-Type': 'application/json' }
                        : { 'Content-Type': 'application/json', 'X-goog-api-key': candidate };
                    res = await fetch(url, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify({
                            contents: [{ role: 'user', parts: [{ text: 'Reply OK' }] }],
                            generationConfig: { maxOutputTokens: 8, temperature: 0 }
                        })
                    });
                    if (res.ok || res.status === 401 || res.status === 403) break;
                }
                if (!res.ok) {
                    let msg = `HTTP ${res.status}`;
                    try { const j = await res.json(); if (j?.error?.message) msg = j.error.message; } catch (_) { }
                    if (st) st.textContent = 'Key test failed. Please check the key and try again.';
                    return alert('AI key check failed. Please check the key and try again.');
                }
                if (inp && inp.value.trim()) saveGeminiApiKeyFromUi();
                if (st) st.textContent = '✅ Gemini 2.5 Flash Connected & Working!';
                alert('✅ Gemini API Key is valid and connected!');
            } catch (err) {
                const msg = (err && err.message) || 'Network error';
                if (st) st.textContent = `Key check failed: ${msg}`;
                alert(`Network error testing Gemini API key: ${msg}`);
            }
        }
        window.checkGeminiApiConnection = checkGeminiApiConnection;

        function cleanTextForHdVoice(txt) {
            return (txt || '')
                .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}✓✔✗✕•|]/gu, ' ')
                .replace(/₹\s*(\d[\d,]*)/g, (_, n) => n.replace(/,/g, '') + (checkAiLang === 'ta-IN' ? ' ரூபாய்' : ' rupees'))
                .replace(/BILL-(\d+)/gi, checkAiLang === 'ta-IN' ? 'பில் $1' : 'Bill $1')
                .replace(/\s*—\s*/g, ', ')
                .replace(/\s+/g, ' ')
                .trim();
        }

        async function fetchCheckAiGeminiLadyPcm(cleanText) {
            if (!navigator.onLine) return null;
            const cacheKey = `KORE_SINGLE_HD|${checkAiLang}|${cleanText}`; const singleVoiceName = 'Kore';
            if (checkAiAudioCache.has(cacheKey)) return checkAiAudioCache.get(cacheKey);

            const key = getCheckAiGeminiKey();
            const encKey = encodeURIComponent(key);

            // Cute, sweet, natural Tamil / Indian English Lady voice instruction
            const styledPrompt = checkAiLang === 'ta-IN'
                ? `Speak warmly, clearly, and sweetly like a friendly Tamil woman assistant at natural smooth pace without pauses: ${cleanText}`
                : `Speak warmly, clearly, and sweetly like a friendly Indian woman assistant at natural smooth pace: ${cleanText}`;

            const payload = {
                contents: [{ role: 'user', parts: [{ text: styledPrompt }] }],
                generationConfig: {
                    temperature: 0.9,
                    responseModalities: ['AUDIO'],
                    speechConfig: {
                        voiceConfig: {
                            prebuiltVoiceConfig: { voiceName: 'Kore' }
                        }
                    }
                }
            };

            const routes = checkAiWorkingRoute ? [checkAiWorkingRoute] : [
                `https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash-preview-tts:generateContent?key=${encKey}`,
                `https://aiplatform.googleapis.com/v1beta1/publishers/google/models/gemini-2.5-flash-preview-tts:generateContent?key=${encKey}`,
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encKey}`
            ];

            for (const url of routes) {
                const ctrl = new AbortController();
                const t = setTimeout(() => ctrl.abort(), 5500);
                try {
                    const res = await fetch(url, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload),
                        signal: ctrl.signal
                    });
                    clearTimeout(t);
                    if (!res.ok) continue;
                    const data = await res.json();
                    const parts = data?.candidates?.[0]?.content?.parts || [];
                    const audioPart = parts.find(p => p.inlineData && p.inlineData.data);
                    if (!audioPart) continue;
                    const mime = (audioPart.inlineData.mimeType || 'audio/L16;codec=pcm;rate=24000').toLowerCase();
                    const rateM = mime.match(/rate=(\d+)/);
                    const sampleRate = rateM ? Number(rateM[1]) : 24000;
                    const parsed = { base64: audioPart.inlineData.data, mime, sampleRate };
                    checkAiWorkingRoute = url;
                    if (checkAiAudioCache.size > 40) checkAiAudioCache.delete(checkAiAudioCache.keys().next().value);
                    checkAiAudioCache.set(cacheKey, parsed);
                    return parsed;
                } catch (e) {
                    clearTimeout(t);
                }
            }
            return null;
        }

        function cleanTextForClearSpeech(txt, lang) {
            const isTa = (lang === 'ta-IN');
            return (txt || '')
                .replace(/₹\s*([\d,]+)/g, (_, n) => (isTa ? n.replace(/,/g, '') + ' ரூபாய் ' : 'rupees ' + n.replace(/,/g, '') + ' '))
                .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ' ')
                .replace(/[•|*_#`~<>\[\]{}()]/g, ' ')
                .replace(/\s*[-—–]+\s*/g, ', ')
                .replace(/\s+/g, ' ')
                .trim();
        }

        function splitIntoSmoothVoiceChunks(text, maxLen = 115) {
            const parts = (text || '').split(/(?<=[.!?।,])\s+/).filter(Boolean);
            const chunks = [];
            let cur = '';
            for (const p of parts) {
                if ((cur + ' ' + p).trim().length <= maxLen) {
                    cur = (cur + ' ' + p).trim();
                } else {
                    if (cur) chunks.push(cur);
                    if (p.length <= maxLen) { cur = p; }
                    else {
                        const words = p.split(' ');
                        let sub = '';
                        for (const w of words) {
                            if ((sub + ' ' + w).trim().length <= maxLen) sub = (sub + ' ' + w).trim();
                            else { if (sub) chunks.push(sub); sub = w; }
                        }
                        cur = sub;
                    }
                }
            }
            if (cur) chunks.push(cur);
            return chunks.length ? chunks : [text];
        }

        function pickBestNaturalVoice(lang) {
            const voices = (window.speechSynthesis && window.speechSynthesis.getVoices()) || [];
            if (!voices.length) return null;
            const lc = String(lang || 'en-IN').toLowerCase();
            const prefix = lc.slice(0, 2);
            const preferredNames = {
                ta: /pallavi|valluvar|google.*tamil|tamil|shruti|natural|neural/i,
                hi: /swara|madhur|lekha|google.*hindi|hindi|natural|neural/i,
                ml: /sobhana|midhun|google.*malayalam|malayalam|natural|neural/i,
                kn: /sapna|gagan|google.*kannada|kannada|natural|neural/i,
                te: /shruti|mohan|google.*telugu|telugu|natural|neural/i,
                en: /neerja|prabhat|rishi|heera|veena|samantha|google.*india|google.*english|natural|neural/i
            };
            const nameRe = preferredNames[prefix] || preferredNames.en;
            const nativeMatch = (
                voices.find(v => (v.lang || '').toLowerCase().startsWith(prefix) && /neural|natural|online|google|enhanced/i.test(v.name || '')) ||
                voices.find(v => (v.lang || '').toLowerCase().replace('_', '-') === lc && nameRe.test(v.name || '')) ||
                voices.find(v => (v.lang || '').toLowerCase().startsWith(prefix) && nameRe.test(v.name || '')) ||
                voices.find(v => (v.lang || '').toLowerCase().startsWith(prefix)) ||
                null
            );
            // STRICT: Never fall back to an English voice when an Indian language (ta/hi/ml/kn/te) is selected!
            if (prefix !== 'en') return nativeMatch;
            return nativeMatch
                || voices.find(v => /^en[-_]IN/i.test(v.lang || '') && /neural|natural|google|neerja/i.test(v.name || ''))
                || voices.find(v => /^en[-_]IN/i.test(v.lang || ''))
                || voices.find(v => /^en/i.test(v.lang || ''))
                || voices[0];
        }

        function splitIntoSafeTtsChunks(raw, maxLen) {
            const text = String(raw || '').replace(/\s+/g, ' ').trim();
            if (!text) return [];
            // Google TTS limits query length heavily for 3-byte Indic scripts (ta/ml/kn/te)!
            const hasIndic = /[\u0900-\u0DFF]/.test(text);
            const charLimit = hasIndic ? Math.min(maxLen || 55, 55) : (maxLen || 140);
            const sentences = text.split(/(?<=[.!?।])\s+/);
            const out = [];
            for (const sent of sentences) {
                const words = sent.trim().split(/\s+/).filter(Boolean);
                let cur = '';
                for (const w of words) {
                    const cand = (cur + ' ' + w).trim();
                    if (cand.length <= charLimit) {
                        cur = cand;
                    } else {
                        if (cur) out.push(cur);
                        cur = w.length <= charLimit ? w : w.slice(0, charLimit);
                    }
                }
                if (cur) out.push(cur);
            }
            return out.length ? out : [text.slice(0, charLimit)];
        }

        function vbkPlayCloudNativeTtsChunks(cleanText, langCode, myToken, onDone, onFail) {
            try {
                const tl = String(langCode || 'ta-IN').slice(0, 2).toLowerCase();
                const chunks = splitIntoSafeTtsChunks(cleanText, 55);
                if (!chunks.length) { onFail('empty'); return; }
                const isLocalHttpProxy = (location.protocol === 'http:' && (location.hostname === '127.0.0.1' || location.hostname === 'localhost'));
                const buildCandidateUrls = (part) => {
                    const enc = encodeURIComponent(part);
                    const urls = [];
                    urls.push(`https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(tl)}&client=tw-ob&q=${enc}`);
                    if (isLocalHttpProxy) urls.push(`/api/tts?tl=${encodeURIComponent(tl)}&q=${enc}`);
                    urls.push(`https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(tl)}&client=gtx&q=${enc}`);
                    urls.push(`https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(tl)}&client=tw-ob&q=${enc}`);
                    return urls;
                };
                let idx = 0;
                let lastErrReason = '';
                const audio = getCheckAiAudioEl();
                const playChunkWithUrl = (part, urls, urlIdx, cbNext, cbFailAll) => {
                    if (myToken !== checkAiSpeakToken) return;
                    const url = urls[urlIdx];
                    if (!url) { cbFailAll(lastErrReason || 'stream_failed'); return; }
                    audio.onended = null;
                    audio.onerror = null;
                    audio.muted = false;
                    audio.setAttribute('referrerpolicy', 'no-referrer');
                    audio.referrerPolicy = 'no-referrer';
                    audio.preload = 'auto';
                    audio.src = url;
                    window._vbkCheckAiTtsAudio = audio;
                    audio.playbackRate = (currentUser && currentUser.voiceRate) ? Math.min(1.15, Math.max(0.88, Number(currentUser.voiceRate))) : 1.0;
                    let settled = false;
                    const failThis = (reason) => {
                        if (settled || myToken !== checkAiSpeakToken) return;
                        settled = true;
                        lastErrReason = String(reason || lastErrReason || (audio.error ? `MEDIA_ERR_${audio.error.code}` : 'play_error'));
                        // Don't retry multiple URLs if browser blocked autoplay — show Tap Play immediately!
                        if (lastErrReason === 'NotAllowedError') {
                            cbFailAll('NotAllowedError');
                            return;
                        }
                        playChunkWithUrl(part, urls, urlIdx + 1, cbNext, cbFailAll);
                    };
                    audio.onended = () => {
                        if (settled || myToken !== checkAiSpeakToken) return;
                        settled = true;
                        setTimeout(cbNext, 25);
                    };
                    audio.onerror = () => failThis(audio.error ? `MEDIA_ERR_${audio.error.code}` : 'media_error');
                    try { audio.load(); } catch (_) { }
                    const p = audio.play();
                    if (p && typeof p.catch === 'function') {
                        p.catch((err) => failThis(err && err.name ? err.name : 'play_rejected'));
                    }
                };
                const playNext = () => {
                    if (myToken !== checkAiSpeakToken) return;
                    if (idx >= chunks.length) {
                        window._vbkCheckAiTtsAudio = null;
                        onDone();
                        return;
                    }
                    const part = chunks[idx++];
                    playChunkWithUrl(part, buildCandidateUrls(part), 0, playNext, onFail);
                };
                playNext();
            } catch (err) {
                onFail((err && err.name) || 'tts_exception');
            }
        }

        async function speakCheckAiHd(rawText) {
            stopCheckAiAudio();
            const myToken = ++checkAiSpeakToken;
            const activeLang = window.checkAiLang || checkAiLang || 'en-IN';
            const prefix = String(activeLang).slice(0, 2).toLowerCase();
            const clean = cleanTextForClearSpeech(rawText, activeLang);
            if (!clean) return;

            unlockCheckAiAudio();
            setCheckAiSpeakingUi(true);
            const bannerLabels = {
                ta: '🔊 தமிழ் Voice பேசுது...',
                hi: '🔊 हिन्दी Voice बोल रही है...',
                ml: '🔊 മലയാളം Voice സംസാരിക്കുന്നു...',
                kn: '🔊 ಕನ್ನಡ Voice ಮಾತನಾಡುತ್ತಿದೆ...',
                te: '🔊 తెలుగు Voice మాట్లాడుతోంది...',
                en: '🔊 Clear English Voice speaking...'
            };
            const banner = document.getElementById('checkAiVoiceBanner');
            if (banner) banner.textContent = bannerLabels[prefix] || bannerLabels.en;

            // 1. Try VBK AI Voice ONLY if a BYOK key exists
            const hasByokTtsKey = Boolean(typeof getCheckAiGeminiKey === 'function' && String(getCheckAiGeminiKey() || '').trim());
            const pcmObj = hasByokTtsKey ? await fetchCheckAiGeminiLadyPcm(clean) : null;
            if (myToken !== checkAiSpeakToken) return;

            if (pcmObj && checkAiAudioCtx) {
                try {
                    if (checkAiAudioCtx.state === 'suspended') await checkAiAudioCtx.resume();
                    const bin = atob(pcmObj.base64);
                    let audioBuf;
                    if (pcmObj.base64.startsWith('UklGR') || pcmObj.mime.includes('wav') || pcmObj.mime.includes('mp3')) {
                        const bytes = new Uint8Array(bin.length);
                        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                        audioBuf = await checkAiAudioCtx.decodeAudioData(bytes.buffer);
                    } else {
                        const sampleCount = Math.floor(bin.length / 2);
                        audioBuf = checkAiAudioCtx.createBuffer(1, sampleCount, pcmObj.sampleRate || 24000);
                        const ch = audioBuf.getChannelData(0);
                        for (let i = 0; i < sampleCount; i++) {
                            let val = (bin.charCodeAt(i * 2 + 1) << 8) | bin.charCodeAt(i * 2);
                            if (val >= 0x8000) val -= 0x10000;
                            ch[i] = val / 32768.0;
                        }
                    }
                    if (myToken !== checkAiSpeakToken) return;
                    const src = checkAiAudioCtx.createBufferSource();
                    src.buffer = audioBuf;
                    src.playbackRate.value = (currentUser && currentUser.voiceRate) ? Number(currentUser.voiceRate) : 1.0;
                    src.connect(checkAiAudioCtx.destination);
                    checkAiActiveSource = src;
                    src.onended = () => {
                        if (myToken === checkAiSpeakToken) {
                            checkAiActiveSource = null;
                            setCheckAiSpeakingUi(false);
                        }
                    };
                    src.start(0);
                    return;
                } catch (e) { }
            }

            // 2. STRICT NATIVE-LANGUAGE SPEECH:
            //    If matching browser native voice exists -> use it instantaneously!
            //    If NOT (very common on Windows/iPhone for Tamil/Hindi/Kannada/Malayalam/Telugu!) -> stream native Google TTS audio!
            const speakWithBrowserSynth = (forceLangOnly) => {
                if (myToken !== checkAiSpeakToken) return;
                if (!('speechSynthesis' in window)) { setCheckAiSpeakingUi(false); return; }
                try {
                    window.speechSynthesis.cancel();
                    const chunks = splitIntoSmoothVoiceChunks(clean, 115);
                    let idx = 0;
                    const keepAliveTimer = setInterval(() => {
                        if (myToken !== checkAiSpeakToken) { clearInterval(keepAliveTimer); return; }
                        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
                    }, 2500);
                    const nativeVoice = pickBestNaturalVoice(activeLang);
                    const speakNext = () => {
                        if (myToken !== checkAiSpeakToken || idx >= chunks.length) {
                            clearInterval(keepAliveTimer);
                            if (myToken === checkAiSpeakToken) setCheckAiSpeakingUi(false);
                            return;
                        }
                        const u = new SpeechSynthesisUtterance(chunks[idx++]);
                        if (nativeVoice) { u.voice = nativeVoice; u.lang = nativeVoice.lang || activeLang; }
                        else { u.lang = activeLang; }
                        if (forceLangOnly && !nativeVoice) u.lang = activeLang;
                        u.rate = (currentUser && currentUser.voiceRate) ? Math.min(1.08, Math.max(0.88, Number(currentUser.voiceRate))) : 0.96;
                        u.pitch = 1.03;
                        u.volume = 1.0;
                        u.onend = () => { setTimeout(speakNext, 45); };
                        u.onerror = () => { clearInterval(keepAliveTimer); if (myToken === checkAiSpeakToken) setCheckAiSpeakingUi(false); };
                        window.speechSynthesis.speak(u);
                    };
                    setTimeout(speakNext, 50);
                } catch (_) {
                    setCheckAiSpeakingUi(false);
                }
            };

            const matchedNativeVoice = pickBestNaturalVoice(activeLang);
            const tryAndroidNativeTts = () => {
                try {
                    if (window.VbkNativeTts && typeof window.VbkNativeTts.isAvailable === 'function' && window.VbkNativeTts.isAvailable(activeLang)) {
                        const ok = window.VbkNativeTts.speak(clean, activeLang);
                        if (ok) {
                            setTimeout(() => { if (myToken === checkAiSpeakToken) setCheckAiSpeakingUi(false); }, Math.min(18000, Math.max(2500, clean.length * 85)));
                            return true;
                        }
                    }
                } catch (_) { }
                return false;
            };
            const showNoNativeVoiceNotice = (errReason) => {
                if (myToken === checkAiSpeakToken) setCheckAiSpeakingUi(false);
                if (banner) {
                    const names = { ta: 'Tamil', hi: 'Hindi', ml: 'Malayalam', kn: 'Kannada', te: 'Telugu' };
                    const lName = names[prefix] || activeLang;
                    if (!navigator.onLine) {
                        banner.textContent = `📴 ${lName} voice offline — connect internet or install voice pack`;
                    } else if (errReason === 'NotAllowedError') {
                        banner.textContent = `🔇 Tap "🔊 Play Voice" on the reply to hear ${lName} voice`;
                    } else {
                        banner.textContent = `⚠️ ${lName} voice blocked (${errReason || 'retry'}) — tap "🔊 Play Voice"`;
                    }
                }
            };
            if (prefix !== 'en') {
                // STRICT: Never fall back to an English voice (which skips Indic letters & reads ONLY numbers!).
                if (navigator.onLine && (!matchedNativeVoice || !/natural|neural|google|online|enhanced/i.test(matchedNativeVoice.name || ''))) {
                    vbkPlayCloudNativeTtsChunks(
                        clean,
                        activeLang,
                        myToken,
                        () => { if (myToken === checkAiSpeakToken) setCheckAiSpeakingUi(false); },
                        (errReason) => {
                            if (tryAndroidNativeTts()) return;
                            if (matchedNativeVoice) speakWithBrowserSynth(false);
                            else showNoNativeVoiceNotice(errReason);
                        }
                    );
                    return;
                }
                if (matchedNativeVoice) { speakWithBrowserSynth(false); return; }
                if (tryAndroidNativeTts()) return;
                showNoNativeVoiceNotice(!navigator.onLine ? 'offline' : 'no_native_voice');
                return;
            }
            if (!matchedNativeVoice && tryAndroidNativeTts()) return;
            speakWithBrowserSynth(false);
        }
    