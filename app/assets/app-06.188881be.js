
        // =========================================================================
        // VBK v35 PRO STORE SUITE: ALL 43 FEATURES + 3-LANGUAGE (TANGLISH/தமிழ்/ENGLISH) ⓘ INFO SYSTEM
        // =========================================================================

        const VBK_PRO_CATALOG = [
            // --- CATEGORY 1: COUNTER & BILLING (11) ---
            {
                id: 'split_pay', cat: 'counter', icon: '💳', name: 'Split Payment (Cash+UPI)',
                short: 'Cash + UPI in one bill',
                info: {
                    tanglish: 'Oru bill-la customer paadhi Cash-um meedhi UPI-um kuduthaa, indha option use panni exact-aa rendu mode-layum split panni bill podalam.',
                    tamil: 'ஒரு பில்லில் வாடிக்கையாளர் பாதி பணமாகவும் மீதி UPI மூலமாகவும் செலுத்தினால், இரண்டையும் தனித்தனியாக பிரித்து ஒரே பில் போடலாம்.',
                    english: 'Accept both Cash and UPI in a single bill. Enter the cash received and the remaining balance automatically splits to UPI.'
                }
            },
            {
                id: 'combos', cat: 'counter', icon: '🎁', name: 'Combo / Bundle Billing',
                short: '1-tap kit & combo packs',
                info: {
                    tanglish: 'Pongal Kit, Tea+Biscuit, Grocery Pack maari combos create panni vachaa, 1 tap-la direct-aa billing cart-la add aagum.',
                    tamil: 'பொங்கல் கிட், டீ+பிஸ்கட் போன்ற காம்போ பேக்குகளை உருவாக்கி வைத்து, ஒரே டச்சில் பில்லில் சேர்க்கலாம்.',
                    english: 'Create pre-priced product bundles (e.g., Festival Kit or Tea Combo) and add them to the cart with a single tap.'
                }
            },
            {
                id: 'bt_scale', cat: 'counter', icon: '⚖️', name: 'Weighing Scale Connect',
                short: 'Bluetooth / USB weight auto-read',
                info: {
                    tanglish: 'Digital weighing machine-a Bluetooth/Serial vazhiyaa connect panna, weight automatic-aa loose billing-la fill aagum. Demo test mode-um irukku.',
                    tamil: 'டிஜிட்டல் எடை மிஷினை Bluetooth மூலம் இணைத்தால், எடை தானாகவே பில்லிங் கார்ட்டில் பதிவாகும்.',
                    english: 'Connect a Bluetooth or USB digital weighing scale to auto-fill exact product weight into the billing cart.'
                }
            },
            {
                id: 'voice_kadan', cat: 'counter', icon: '🗣️', name: 'Voice-to-Credit Entry',
                short: 'Say it and save credit',
                info: {
                    tanglish: 'Billing AI-la "Ramesh 350 kadan" nu sonnaalo, illa inga quick voice/type pannaalo direct-aa Kadan Kanakku-la save aagum.',
                    tamil: 'பில்லிங் AI-ல் "ரமேஷ் 350 கடன்" என்று சொன்னாலே போதும், நேரடியாக கடன் கணக்கில் பதிவாகிவிடும்.',
                    english: 'Speak or type a quick command like "Ramesh 350 kadan" to directly record credit entries into the Credit Ledger.'
                }
            },
            {
                id: 'quick_discount', cat: 'counter', icon: '🏷️', name: 'Quick Discount & Coupon',
                short: 'Flat ₹ / % instant off',
                info: {
                    tanglish: 'Bill-la instant-aa ₹10, 5%, 10% discount kodukka indha tool use pannalam. Coupon codes-um create pannalam.',
                    tamil: 'பில்லில் உடனடியாக ₹10, 5% அல்லது 10% தள்ளுபடி மற்றும் கூப்பன் கோட் கொடுக்க இதைப் பயன்படுத்தலாம்.',
                    english: 'Apply instant flat rupee or percentage discounts to the current cart or create reusable store coupon codes.'
                }
            },
            {
                id: 'token_slip', cat: 'counter', icon: '🎫', name: 'Token / Queue Number',
                short: 'Bakery & rush counter slip',
                info: {
                    tanglish: 'Bakery, juice shop, chicken stall maari rush kadaigaluku Token ON panna, ovvoru bill-layum Token #1, #2 nu print aagum.',
                    tamil: 'பேக்கரி, ஜூஸ் கடை, சிக்கன் கடைகளில் கூட்டத்தை சமாளிக்க ஒவ்வொரு பில்லிலும் டோக்கன் எண் (#1, #2) தானாக வரும்.',
                    english: 'Enable auto-incrementing Queue Token numbers (#1, #2, #3...) on every generated receipt for busy counters.'
                }
            },
            {
                id: 'parallel_tabs', cat: 'counter', icon: '🗂️', name: 'Parallel Tabs (C1/C2/C3)',
                short: '3 customers at the same time',
                info: {
                    tanglish: 'Oru customer porul edukka pona, Bill Cart mela irukkara C1, C2, C3 tabs-la switch panni adutha customer-ku instant-aa bill podalam.',
                    tamil: 'ஒரு வாடிக்கையாளர் பொருள் எடுக்கச் சென்றால், C1 / C2 / C3 டேப்களை மாற்றி அடுத்த வாடிக்கையாளருக்கு உடனே பில் போடலாம்.',
                    english: 'Serve up to 3 customers simultaneously using C1, C2, and C3 cart tabs without losing or clearing any cart.'
                }
            },
            {
                id: 'carry_bag', cat: 'counter', icon: '🛍️', name: 'Carry Bag / Box Prompt',
                short: '1-tap ₹5 / ₹10 packing add',
                info: {
                    tanglish: 'Cloth Bag ₹10, Sweet Box ₹5 maari packing items-a 1 tap-la bill-la add panna packing cost miss aagadhu.',
                    tamil: 'துணிப்பை ₹10, ஸ்வீட் பாக்ஸ் ₹5 போன்ற பேக்கிங் கட்டணங்களை ஒரே டச்சில் பில்லில் சேர்க்கலாம்.',
                    english: 'Quickly add carry bags or sweet boxes to any bill with 1 tap so packing costs are never missed.'
                }
            },
            {
                id: 'fast_pad', cat: 'counter', icon: '⚡', name: 'Top-20 Fast Photo Pad',
                short: 'Pin daily fast items',
                info: {
                    tanglish: 'Daily adhigamaa sell aagura paal, mutta, thakkali, samosa maari items-a pin panni vachaa, search pannamale 1 tap-la bill aagum.',
                    tamil: 'தினமும் அதிகம் விற்கும் பால், முட்டை, தக்காளி போன்ற பொருட்களை பின் செய்து வைத்தால் தேடாமல் ஒரே டச்சில் பில் போடலாம்.',
                    english: 'Pin up to 20 fast-moving products as large 1-tap photo buttons right at the top of the Billing screen.'
                }
            },
            {
                id: 'multi_mrp', cat: 'counter', icon: '🔖', name: 'Multi-MRP & Wt Barcode',
                short: 'Old/New MRP + Scale barcode',
                info: {
                    tanglish: 'Ore product-ku old MRP (₹10) & new MRP (₹12) batches save pannalam. Weight-embedded barcode scan panna gram auto-detect aagum.',
                    tamil: 'ஒரே பொருளுக்கு பழைய MRP மற்றும் புதிய MRP விலைகளை சேமித்து பில் போடும்போது சரியான விலையை தேர்வு செய்யலாம்.',
                    english: 'Store multiple MRP price batches for the same product and auto-decode weight-embedded supermarket scale barcodes.'
                }
            },

            // --- CATEGORY 2: FRUITS, VEG & SNACKS SPECIALS (9) ---
            {
                id: 'mandi_board', cat: 'fresh', icon: '🥬', name: 'Morning Mandi Rate Board',
                short: 'Bulk rate update + WA Status',
                info: {
                    tanglish: 'Kaalaiyila market rate maarumbodhu, ore screen-la ella kaaykari/pazham rate-aiyum 30 seconds-la update panni WhatsApp Status-la share pannalam.',
                    tamil: 'காலையில் காய்கறி, பழம் விலை மாறும்போது ஒரே திரையில் அனைத்து விலைகளையும் மாற்றி WhatsApp ஸ்டேட்டஸில் பகிரலாம்.',
                    english: 'Update all daily fruit & vegetable prices on one fast sheet and share the formatted rate board to WhatsApp.'
                }
            },
            {
                id: 'wastage_log', cat: 'fresh', icon: '🗑️', name: 'Daily Wastage & Spoilage',
                short: 'Track rotten / damaged kg',
                info: {
                    tanglish: 'Pazham azhugurathu, keerai vaadurathu maari daily waste aagura weight-a log panna, stock & loss exact-aa track aagum.',
                    tamil: 'பழம் அழுகுதல், கீரை வாடுதல் போன்ற தினசரி கழிவுகளைப் பதிவு செய்தால், நஷ்டம் மற்றும் ஸ்டாக் துல்லியமாக கணக்கிடப்படும்.',
                    english: 'Log daily spoiled or damaged stock quantities to automatically adjust inventory and track spoilage loss.'
                }
            },
            {
                id: 'happy_hour', cat: 'fresh', icon: '🌅', name: 'Evening Clearance Pricing',
                short: 'Auto 15-20% off after 7 PM',
                info: {
                    tanglish: 'Evening 7 PM-ku mela keerai, pazham, snacks-ku automatic-aa 15%–20% price kuraiya set panna, antha naal stock full-aa sell aagidum.',
                    tamil: 'மாலை 7 மணிக்கு மேல் கீரை, பழம், ஸ்நாக்ஸ் விலையை தானாக 15%-20% குறைத்து அன்றே விற்றுத் தீர்க்க உதவும்.',
                    english: 'Configure an automatic evening clearance discount percentage on perishable items so daily stock sells out.'
                }
            },
            {
                id: 'uom_convert', cat: 'fresh', icon: '📐', name: 'Crate/Dozen → Kg/Pcs',
                short: 'Multi-UOM stock converter',
                info: {
                    tanglish: 'Mandi-la 1 Crate (20kg) thakkali illa 10 Dozen vazhaipazham nu vaangi enter panna, automatic-aa Kg / Pcs-aa convert aagi stock-la add aagum.',
                    tamil: 'மண்டியில் 1 கிரேட் (20 கிலோ) அல்லது 10 டஜன் என்று வாங்கிப் போட்டால், தானாக கிலோ/எண்ணிக்கையாக மாறி ஸ்டாக்கில் சேரும்.',
                    english: 'Convert wholesale crates, sacks, dozens, or bunches directly into retail kilograms or pieces in your stock.'
                }
            },
            {
                id: 'crate_tracker', cat: 'fresh', icon: '🧺', name: 'Mandi Crate & Sack Return',
                short: 'Track dealer crates & bags',
                info: {
                    tanglish: 'Wholesale mandi-la irundhu plastic crate, ice box, gunny bag eduthuttu vandhaa, endha dealer-ku ethana crate thiruppi tharanum nu track pannalam.',
                    tamil: 'மண்டியில் இருந்து கொண்டு வந்த பிளாஸ்டிக் கிரேட், சாக்கு பைகளை எந்த வியாபாரிக்கு எத்தனை திருப்பித் தர வேண்டும் என கணக்கிடலாம்.',
                    english: 'Track returnable plastic crates, ice boxes, and gunny sacks owed to each wholesale mandi supplier.'
                }
            },
            {
                id: 'recipe_cost', cat: 'fresh', icon: '🍲', name: 'Batch Recipe Cost Calc',
                short: 'Snacks making cost per kg',
                info: {
                    tanglish: 'Kadalai maavu + oil + masala pottu 10 kg mixture/murukku ready panna, 1 kg-ku exact making cost & profit margin auto-calculate aagum.',
                    tamil: 'கடலை மாவு, எண்ணெய், மசாலா செலவுகளைப் போட்டு 1 கிலோ மிக்சர்/முறுக்கு தயாரிக்க எவ்வளவு செலவு மற்றும் லாபம் என கணக்கிடலாம்.',
                    english: 'Enter ingredient costs and batch yield (kg) to calculate exact making cost per kg and net profit margin.'
                }
            },
            {
                id: 'expiry_disc', cat: 'fresh', icon: '⏳', name: 'Expiry Clearance Discount',
                short: 'Auto-tag items expiring soon',
                info: {
                    tanglish: 'Next 15 days-la expire aaga pora products-a auto-list panni, 1-tap-la 10% or 20% clearance price update pannalam.',
                    tamil: 'அடுத்த 15 நாட்களில் காலாவதியாகும் பொருட்களைக் காட்டி, உடனே 10% அல்லது 20% தள்ளுபடி விலையில் விற்க உதவும்.',
                    english: 'Automatically list products expiring within 15 days and apply 1-tap clearance discounts to prevent loss.'
                }
            },

            // --- CATEGORY 3: SMART INVENTORY (8) ---
            {
                id: 'dead_stock', cat: 'stock', icon: '🧊', name: 'Dead / Slow Stock Alert',
                short: 'Unsold items clearance',
                info: {
                    tanglish: 'Romba naalaa sale aagama shelf-la irukkara items-a identify panni kaattum, clearance offer pottu cash-aa maathalam.',
                    tamil: 'நீண்ட நாட்களாக விற்பனையாகாமல் இருக்கும் பொருட்களை அடையாளம் காட்டி, ஆஃபர் போட்டு விற்க உதவும்.',
                    english: 'Identify slow-moving or unsold items sitting on shelves so you can run clearance offers and free up cash.'
                }
            },
            {
                id: 'demand_forecast', cat: 'stock', icon: '📈', name: 'AI Demand Forecast',
                short: 'Weekend & fast-mover predict',
                info: {
                    tanglish: 'Unga sales history paathu top fast-selling items-ku adutha vaaram evlo extra stock vaanganum nu smart-aa calculate panni sollum.',
                    tamil: 'உங்கள் விற்பனை வரலாற்றை ஆய்வு செய்து, அடுத்த வாரம் எந்த பொருளை எவ்வளவு கூடுதலாக வாங்க வேண்டும் என கணிக்கும்.',
                    english: 'Analyzes your sales velocity to recommend exact reorder quantities for fast-moving items before weekends.'
                }
            },
            {
                id: 'price_history', cat: 'stock', icon: '📉', name: 'Price / MRP History',
                short: 'Track rate increases',
                info: {
                    tanglish: 'Oru item-oda rate pona vaaram evlo, innaiku evlo maaruchu nu full price history log paakkalam.',
                    tamil: 'ஒரு பொருளின் விலை முன்பு எவ்வளவு இருந்தது, இப்போது எவ்வளவு உயர்ந்துள்ளது என்ற வரலாற்றைப் பார்க்கலாம்.',
                    english: 'View historical buy and sell price changes for your products to spot supplier rate hikes.'
                }
            },
            {
                id: 'rack_tags', cat: 'stock', icon: '🗄️', name: 'Shelf / Rack Location Tag',
                short: 'Tag Rack A1, B2 for staff',
                info: {
                    tanglish: 'Ovvoru product-kum "Rack A1", "Fridge 2" nu location tag save panna, pudhu staff easy-aa item eduthu kuduppanga.',
                    tamil: 'ஒவ்வொரு பொருளுக்கும் "ரேக் A1", "ஃப்ரிட்ஜ் 2" என இடம் குறித்தால், புதிய ஊழியர்கள் எளிதில் பொருளை எடுக்கலாம்.',
                    english: 'Assign shelf, aisle, or rack codes (e.g., Rack A2) to products so new staff can locate items immediately.'
                }
            },
            {
                id: 'bulk_csv', cat: 'stock', icon: '📄', name: 'Bulk Excel / CSV Import',
                short: 'Upload 500+ items at once',
                info: {
                    tanglish: 'CSV file (Name, Buy, Sell, Stock, Unit) upload panni 100–1000 items-a ore shot-la unga stock-la load pannikalam.',
                    tamil: 'CSV கோப்பை அப்லோட் செய்து நூற்றுக்கணக்கான பொருட்களை ஒரே நேரத்தில் உங்கள் ஸ்டாக்கில் சேர்க்கலாம்.',
                    english: 'Upload a CSV spreadsheet (Name, Buy, Sell, Stock, Unit) to bulk-import hundreds of products in seconds.'
                }
            },
            {
                id: 'custom_reorder', cat: 'stock', icon: '🔔', name: 'Item-Wise Reorder Limit',
                short: 'Custom low-stock alerts',
                info: {
                    tanglish: 'Ella item-kum flat 10 illama, paal-ku 20, oil tin-ku 3 nu product-ku etha maari custom low-stock limit set pannalam.',
                    tamil: 'எல்லா பொருளுக்கும் 10 என்று இல்லாமல், பாலுக்கு 20, எண்ணெய் டின்னுக்கு 3 என தனித்தனி குறைந்தபட்ச ஸ்டாக் அளவு வைக்கலாம்.',
                    english: 'Set custom minimum stock thresholds per product (e.g., 20 for milk, 3 for oil tins) for accurate alerts.'
                }
            },
            {
                id: 'stock_audit', cat: 'stock', icon: '🕵️', name: 'Mobile Stock Audit',
                short: 'Check shortage / theft',
                info: {
                    tanglish: 'Shelf-la irukkara actual count-aiyum app stock-aiyum compare panni, shortage / missing items-a instant-aa kandupidikkalam.',
                    tamil: 'கடையில் நேரில் இருக்கும் ஸ்டாக்கையும் ஆப் ஸ்டாக்கையும் ஒப்பிட்டு, காணாமல் போன பொருட்களை உடனே கண்டறியலாம்.',
                    english: 'Compare physical shelf counts against app stock to instantly spot inventory shortages or shrinkage.'
                }
            },

            // --- CATEGORY 4: ACCOUNTS & GROWTH (9) ---
            {
                id: 'supplier_payable', cat: 'accounts', icon: '🏦', name: 'Supplier Credit Payable',
                short: 'Track dealer pending dues',
                info: {
                    tanglish: 'Namma wholesale dealer / agency-ku thara vendiya pending balance & due date track panni time-ku settle pannalam.',
                    tamil: 'மொத்த வியாபாரிகளுக்கு நாம் செலுத்த வேண்டிய பாக்கி தொகை மற்றும் காலக்கெடுவைப் பதிவு செய்து கண்காணிக்கலாம்.',
                    english: 'Track credit balances, invoice dates, and payment due dates owed to your wholesale suppliers.'
                }
            },
            {
                id: 'margin_checker', cat: 'accounts', icon: '💎', name: 'Profit Margin Checker',
                short: 'Rank high & low margin items',
                info: {
                    tanglish: 'Endha product-la margin romba kammi (<5%), endha item-la high profit (>25%) nu automatic-aa rank panni kaattum.',
                    tamil: 'எந்த பொருளில் லாபம் குறைவாக உள்ளது, எதில் அதிக லாபம் கிடைக்கிறது என்பதை வரிசைப்படுத்தி காட்டும்.',
                    english: 'Ranks all products by profit margin percentage so you can spot low-margin leaks and top profit drivers.'
                }
            },
            {
                id: 'petty_cash', cat: 'accounts', icon: '🪙', name: 'Petty Cash In / Out',
                short: 'Tea, auto, owner drawings',
                info: {
                    tanglish: 'Tea selavu, auto vaadagai, owner cash withdrawal maari daily cash in / cash out ellam separate-aa log pannalam.',
                    tamil: 'டீ செலவு, ஆட்டோ வாடகை, உரிமையாளர் எடுத்த பணம் போன்ற தினசரி வரவு செலவுகளைத் தனியாக பதிவு செய்யலாம்.',
                    english: 'Log small daily cash inflows and outflows (tea, transport, owner withdrawals) for accurate cash drawer tally.'
                }
            },
            {
                id: 'fixed_bills', cat: 'accounts', icon: '⚡', name: 'Rent, EB & Fixed Bills',
                short: 'Monthly shop overhead tracker',
                info: {
                    tanglish: 'Kadai vaadagai (Rent), EB bill, WiFi bill due dates & monthly total fixed expenses-a ore idathula track pannalam.',
                    tamil: 'கடை வாடகை, மின் கட்டணம், இன்டர்நெட் பில் ஆகியவற்றின் கடைசி தேதி மற்றும் மாத செலவை கண்காணிக்கலாம்.',
                    english: 'Track recurring monthly shop bills like rent, electricity, and internet with paid/pending status.'
                }
            },
            {
                id: 'wa_catalog', cat: 'accounts', icon: '🛍️', name: 'WhatsApp Online Catalog',
                short: 'Share live shop menu',
                info: {
                    tanglish: 'Unga kadai stock-la irukkara items & rate-a neat WhatsApp Catalog message-aa generate panni customers-ku share pannalam.',
                    tamil: 'கடையில் உள்ள பொருட்கள் மற்றும் விலைகளை அழகான WhatsApp கேட்டலாக் மெசேஜாக மாற்றி வாடிக்கையாளர்களுக்கு அனுப்பலாம்.',
                    english: 'Generate a clean, ready-to-share WhatsApp product catalog from your live in-stock inventory.'
                }
            },
            {
                id: 'subscriptions', cat: 'accounts', icon: '🥛', name: 'Daily Milk / Water Sub',
                short: 'Monthly recurring house bills',
                info: {
                    tanglish: 'Daily paal, thayir, water can vaangura regular veedugaluku daily mark panni, month-end total bill 1-tap WhatsApp anuppalam.',
                    tamil: 'தினமும் பால், தயிர், வாட்டர் கேன் வாங்கும் வீடுகளுக்கு மாத இறுதியில் மொத்த பில்லை தானாக கணக்கிட்டு அனுப்பலாம்.',
                    english: 'Track daily milk, curd, or water can deliveries for regular households and auto-calculate monthly bills.'
                }
            },
            {
                id: 'cust_wish', cat: 'accounts', icon: '🎂', name: 'Customer History & Wishes',
                short: 'Festival auto-wish + history',
                info: {
                    tanglish: 'Regular customers-ku Pongal, Diwali, Birthday wishes + special offer message 1-tap WhatsApp-la anuppalam.',
                    tamil: 'வழக்கமான வாடிக்கையாளர்களுக்கு பண்டிகை மற்றும் பிறந்தநாள் வாழ்த்துகளை ஆஃபருடன் ஒரே டச்சில் WhatsApp அனுப்பலாம்.',
                    english: 'Send 1-tap personalized festival or birthday greetings with store offers to your saved customers via WhatsApp.'
                }
            },

            // --- CATEGORY 5: B2B & SECURITY (6) ---
            {
                id: 'b2b_rfq', cat: 'b2bsec', icon: '📢', name: 'B2B Bulk Price Quote (RFQ)',
                short: 'Post need & compare quotes',
                info: {
                    tanglish: 'Ungaluku 50kg arisi / 10 tin oil venum-na B2B RFQ post potta, dealers avanga lowest rate quote anuppuvanga.',
                    tamil: 'உங்களுக்கு மொத்தமாக தேவைப்படும் பொருட்களை பதிவிட்டால், வியாபாரிகள் தங்கள் குறைந்தபட்ச விலையை கொடுப்பார்கள்.',
                    english: 'Post bulk purchase requirements (RFQ) and compare competitive price quotes from wholesale dealers.'
                }
            },
            {
                id: 'b2b_invoice', cat: 'b2bsec', icon: '🧾', name: 'B2B Tracking & Invoice',
                short: 'Live order status & print',
                info: {
                    tanglish: 'Neenga potta B2B wholesale orders-oda live status paathu, printable B2B Invoice receipt generate pannalam.',
                    tamil: 'நீங்கள் போட்ட B2B ஆர்டர்களின் தற்போதைய நிலையைப் பார்த்து, பிரிண்ட் செய்யக்கூடிய B2B இன்வாய்ஸ் எடுக்கலாம்.',
                    english: 'Track live dispatch status of your B2B wholesale orders and print clean B2B order invoices.'
                }
            },
            {
                id: 'app_lock', cat: 'b2bsec', icon: '🔐', name: 'Owner PIN / Biometric Lock',
                short: 'Protect Profit & Owner tools',
                info: {
                    tanglish: 'Owner Mode, Profit tab, Secret Door ellam 4-digit PIN lock panni safety-aa vachukalam.',
                    tamil: 'உரிமையாளர் பகுதி, லாப கணக்கு மற்றும் ரகசிய பெட்டகத்தை 4 இலக்க PIN போட்டு பாதுகாப்பாக வைக்கலாம்.',
                    english: 'Lock sensitive Owner tools and Profit analytics behind a 4-digit PIN or quick Cashier lock.'
                }
            },
            false && {
                id: 'cloud_backup', cat: 'b2bsec', icon: '☁️', name: 'Auto Backup & 1-Tap Restore',
                short: 'Export/Import full shop JSON',
                info: {
                    tanglish: 'Unga full shop data (stocks, bills, customers, kadan) ellathaiyum 1 tap-la backup download panni, pudhu phone-la restore pannalam.',
                    tamil: 'உங்கள் கடையின் முழு தரவையும் (ஸ்டாக், பில், கடன்) ஒரே டச்சில் பேக்கப் எடுத்து புதிய போனில் மீட்டெடுக்கலாம்.',
                    english: 'Download a complete encrypted-ready JSON backup of your store data and restore it anytime on a new device.'
                }
            },
            {
                id: 'open_gst', cat: 'b2bsec', icon: '📊', name: 'GST Invoice & CA Export',
                short: 'CGST/SGST + CSV report',
                info: {
                    tanglish: 'Shop GSTIN, UPI ID, GST % set panni proper GST bill + CA filing CSV report download pannalam.',
                    tamil: 'கடையின் GSTIN மற்றும் வரி விகிதத்தை அமைத்து, GST பில் மற்றும் ஆடிட்டருக்கான CSV அறிக்கையை பதிவிறக்கலாம்.',
                    english: 'Configure GSTIN, GST slab rates, and Shop UPI ID, and export CA-ready GST sales CSV reports.'
                }
            },
            {
                id: 'open_zreport', cat: 'b2bsec', icon: '💵', name: 'Day-End Cash Tally',
                short: 'Night cash box match',
                info: {
                    tanglish: 'Morning opening cash + day sales - expenses calculate panni, night cash box balance match aagudha nu check pannalam.',
                    tamil: 'காலை இருப்பு + அன்றைய விற்பனை - செலவுகளை கணக்கிட்டு, இரவு கடையை மூடும்போது பணப்பெட்டி சரியாக உள்ளதா என சரிபார்க்கலாம்.',
                    english: 'Reconcile opening cash, daily cash/UPI/card sales, and expenses against physical cash box totals.'
                }
            }
        ];

        // Extra info entries for core drawer tools so EVERY tool has ⓘ
        const EXTRA_CORE_INFO = {
            my_customers: { icon: '👥', name: 'My Customers CRM', tanglish: 'Unga kadai customers name, phone, address save panni ovvoru customer-kum separate chat/notes maintain pannalam.', tamil: 'வாடிக்கையாளர்களின் பெயர், போன், முகவரி மற்றும் தனிப்பட்ட குறிப்புகளை சேமித்து வைக்கலாம்.', english: 'Save shop customer profiles and maintain individual chat and order note histories.' },
            kadan: { icon: '📒', name: 'Credit Ledger', tanglish: 'Customer kadan amount, phone & due date save panni 1-tap WhatsApp + UPI reminder anuppalam.', tamil: 'வாடிக்கையாளர் கடன் தொகையை பதிவு செய்து, ஒரே டச்சில் WhatsApp நினைவூட்டல் அனுப்பலாம்.', english: 'Track customer credit balances and send polite 1-tap WhatsApp reminders with your UPI ID.' },
            calc: { icon: '🧮', name: 'Pro Calculator', tanglish: 'Quick mini calculator + Full-Screen Pro Calculator with +5%/12%/18% GST buttons & calculation history.', tamil: 'சிறிய மற்றும் முழு-திரை கால்குலேட்டர், உடனடி GST கணக்கீடு மற்றும் வரலாற்றுடன்.', english: 'Mini and full-screen calculator with quick GST buttons and a scrollable history tape.' },
            notes: { icon: '📝', name: 'Typing & Sketch Notes', tanglish: 'Type panni notes save pannalam OR kaiyala draw panni full-screen sketch notes save pannalam.', tamil: 'டைப் செய்தும், கையால் வரைந்தும் குறிப்புகளை சேமித்து வைக்கலாம்.', english: 'Save both typed text notes and hand-drawn full-screen sketch notes.' },
            barcode_gen: { icon: '🏷️', name: 'Barcode Sticker Maker', tanglish: 'Barcode illadha loose items-ku pudhu barcode generate panni sticker print eduthu scan panni bill podalam.', tamil: 'பார்கோடு இல்லாத பொருட்களுக்கு புதிய பார்கோடு உருவாக்கி ஸ்டிக்கர் பிரிண்ட் எடுக்கலாம்.', english: 'Generate and print custom barcode stickers for loose or non-barcoded store items.' },
            poster: { icon: '🎨', name: 'Festival Offer Poster', tanglish: 'Pongal, Diwali, Weekend offers-ku shop name & rate pottu 1-tap HD poster download panni WhatsApp Status podalam.', tamil: 'பண்டிகை மற்றும் வார இறுதி ஆஃபர்களுக்கு HD போஸ்டர் உருவாக்கி WhatsApp ஸ்டேட்டஸில் பகிரலாம்.', english: 'Create and download ready-made festival and weekend sale posters for WhatsApp Status.' },
            branches: { icon: '🏪', name: 'Multi-Branch Manager', tanglish: '2-3 kadaigal irundhaa ore account-la irundhe separate stock, sales & profit switch panni manage pannalam.', tamil: 'ஒன்றுக்கு மேற்பட்ட கிளைகளை ஒரே கணக்கில் மாற்றி மாற்றி ஸ்டாக் மற்றும் விற்பனையை நிர்வகிக்கலாம்.', english: 'Manage multiple shop branches with isolated inventories and combined revenue tracking.' },
            cashier: { icon: '🧑‍💼', name: 'Staff / Cashier Mode', tanglish: 'Owner PIN set panni Cashier Mode ON panna, staff bill mattum thaan poda mudiyum — profit & owner tools lock aagum.', tamil: 'PIN போட்டு கேஷியர் மோட் ஆன் செய்தால், ஊழியர்கள் பில் மட்டுமே போட முடியும்; லாபம் மறைக்கப்படும்.', english: 'PIN-locked mode restricting staff to Billing and Stock viewing while hiding Profit and Owner tools.' }
        };

        // --- 1. 3-LANGUAGE ⓘ INFO MODAL CONTROLLER ---
        let _activeInfoKey = null;
        let _activeInfoLang = 'english';

        function openFeatureInfo(key) {
            _activeInfoKey = key;
            const modal = document.getElementById('featureInfoModal');
            if (!modal) return;
            const item = VBK_PRO_CATALOG.find(x => x.id === key);
            const core = EXTRA_CORE_INFO[key];
            const title = item ? item.name : (core ? core.name : 'VBK Feature');
            const icon = item ? item.icon : (core ? core.icon : 'ℹ️');
            document.getElementById('fiIcon').textContent = icon;
            document.getElementById('fiTitle').textContent = title;
            const openBtn = document.getElementById('fiOpenToolBtn');
            if (openBtn) openBtn.classList.toggle('hidden', !item);
            setFeatureInfoLang(_activeInfoLang);
            modal.classList.remove('hidden');
        }

        function setFeatureInfoLang(lang) {
            _activeInfoLang = lang;
            ['tanglish', 'tamil', 'english'].forEach(k => {
                const b = document.getElementById('fiLang_' + k);
                if (b) b.className = k === lang ? 'py-2 rounded-xl bg-amber-400 text-slate-950' : 'py-2 rounded-xl text-slate-300';
            });
            const item = VBK_PRO_CATALOG.find(x => x.id === _activeInfoKey);
            const core = EXTRA_CORE_INFO[_activeInfoKey];
            const text = item ? item.info[lang] : (core ? core[lang] : 'Tap to use this VBK feature.');
            const heading = lang === 'tamil' ? 'எப்படி பயன்படுத்துவது?' : lang === 'english' ? 'How it works:' : 'How it works:';
            document.getElementById('fiBodyBox').innerHTML = `
        <div class="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">${heading}</div>
        <div class="text-[13px] leading-relaxed">${text}</div>`;
        }

        function closeFeatureInfo() {
            document.getElementById('featureInfoModal')?.classList.add('hidden');
        }

        function openToolFromInfoModal() {
            const k = _activeInfoKey;
            closeFeatureInfo();
            if (k) openProSuiteTool(k);
        }

        // Auto-inject ⓘ buttons onto core Right Drawer tiles cleanly on load
        window.addEventListener('DOMContentLoaded', () => {
            const mapIds = {
                advTile_my_customers: 'my_customers',
                advTile_kadan: 'kadan',
                advTile_calc: 'calc',
                advTile_notes: 'notes',
                advTile_gst: 'open_gst',
                advTile_zreport: 'open_zreport',
                advTile_barcode_gen: 'barcode_gen',
                advTile_poster: 'poster',
                advTile_branches: 'branches',
                advTile_cashier: 'cashier'
            };
            Object.entries(mapIds).forEach(([domId, infoKey]) => {
                const el = document.getElementById(domId);
                if (!el || el.querySelector('.vbk-info-btn')) return;
                const btn = document.createElement('span');
                btn.className = 'vbk-info-btn ml-auto';
                btn.textContent = 'i';
                btn.title = '3-Language Guide';
                btn.onclick = (e) => { e.stopPropagation(); openFeatureInfo(infoKey); };
                el.appendChild(btn);
            });
        });

        // --- 2. PARALLEL CUSTOMER TABS (C1/C2/C3) + FAST PHOTO PAD + QUICK COUNTER ACTIONS ---
        let activeParallelSlot = 1;
        function switchParallelCustomer(slot) {
            if (!currentUser) return;
            currentUser.parallelCarts = currentUser.parallelCarts || { 1: [], 2: [], 3: [] };
            currentUser.parallelCarts[activeParallelSlot] = JSON.parse(JSON.stringify(currentUser.cart || []));
            activeParallelSlot = slot;
            currentUser.cart = JSON.parse(JSON.stringify(currentUser.parallelCarts[slot] || []));
            [1, 2, 3].forEach(n => {
                const b = document.getElementById('custSlot_' + n);
                if (b) b.className = n === slot ? 'px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950' : 'px-2 py-0.5 rounded-lg text-slate-300';
            });
            saveUser(); renderAll();
        }

        function renderFastMovingPhotoPad() {
            const box = document.getElementById('fastMovingPhotoPad');
            if (!box || !currentUser) return;
            const pinnedIds = currentUser.pinnedFastIds || [];
            let items = (currentUser.products || []).filter(p => pinnedIds.includes(p.id));
            if (!items.length) items = (currentUser.products || []).slice(0, 8);
            if (!items.length) {
                box.innerHTML = `<div class="text-[10.5px] text-slate-400 py-1">Add products in Stocks to see 1-tap Fast Photo Pad here.</div>`;
                return;
            }
            box.innerHTML = items.slice(0, 20).map(p => `
        <button type="button" onclick="addToCart(${vbkIdArg(p.id)}, 1); if(typeof playQuickAddBeep==='function') playQuickAddBeep();" class="vbk-fast-pad-chip p-1.5 flex flex-col items-center text-center gap-1 shrink-0 active:scale-95 transition">
          <img src="${vbkSafeUrl(getProductImageSrc(p))}" alt="" class="w-10 h-10 rounded-lg object-cover border border-white/10" />
          <div class="text-[10px] font-bold truncate w-full">${admEscHtml(p.name)}</div>
          <div class="text-[10px] font-black text-emerald-400">₹${p.sell}</div>
        </button>`).join('');
        }
        const _origRenderAllV35 = renderAll;
        renderAll = function () {
            _origRenderAllV35();
            renderFastMovingPhotoPad();
        };

        function applyQuickCartDiscount() {
            if (!currentUser || !(currentUser.cart || []).length) return alert('Add items to cart first.');
            const val = prompt('Enter Discount (e.g. "10" for ₹10 OFF, or "10%" for 10% OFF):', '10%');
            if (!val || !val.trim()) return;
            const tot = getCartTotal();
            let disc = 0;
            if (val.trim().endsWith('%')) {
                const pct = parseFloat(val);
                if (pct > 0) disc = Math.round((tot * pct) / 100);
            } else {
                disc = Math.round(Number(val) || 0);
            }
            if (disc <= 0 || disc >= tot) return alert('Enter a valid discount smaller than total.');
            currentUser.cart.push({ productId: 'DISC-' + Date.now(), name: `🏷️ Discount (${val.trim()})`, qty: 1, price: -disc, buy: 0, customSubtotal: -disc });
            saveUser(); renderAll();
        }

        function quickAddCarryBagPrompt() {
            const choice = prompt('Select Packing Item:\n1 = Cloth Carry Bag (₹10)\n2 = Sweet / Snack Box (₹5)\nOr type custom ₹ amount:', '1');
            if (!choice) return;
            let name = '🛍️ Carry Bag', amt = 10;
            if (choice.trim() === '2') { name = '📦 Packing Box'; amt = 5; }
            else if (choice.trim() !== '1' && Number(choice) > 0) { name = '🛍️ Carry Bag / Pack'; amt = Math.round(Number(choice)); }
            currentUser.cart.push({ productId: 'BAG-' + Date.now(), name, qty: 1, price: amt, buy: Math.round(amt * 0.5), customSubtotal: amt });
            saveUser(); renderAll();
            if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
        }

        function toggleTokenSlipMode() {
            currentUser.tokenModeOn = !currentUser.tokenModeOn;
            saveUser();
            const b = document.getElementById('btnTokenToggle');
            if (b) b.textContent = currentUser.tokenModeOn ? '🎫 Token: ON' : '🎫 Token: OFF';
            if (b) b.className = currentUser.tokenModeOn
                ? 'px-2.5 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-black shrink-0'
                : 'px-2.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-slate-200 shrink-0';
        }

        // Hook Token Number onto Receipt Header
        const _origCheckoutV35 = checkoutBill;
        checkoutBill = function (mode) {
            _origCheckoutV35(mode);
            if (currentUser && currentUser.tokenModeOn) {
                currentUser.tokenCounter = (currentUser.tokenCounter || 0) + 1;
                saveUser();
                const dtEl = document.getElementById('recDate');
                if (dtEl) dtEl.textContent = `TOKEN #${currentUser.tokenCounter} • ` + dtEl.textContent;
            }
        };

        // Split Payment Modal
        function openSplitPaymentModal() {
            const tot = getCartTotal();
            if (tot <= 0) return alert('Cart is empty!');
            document.getElementById('spTotalLbl').textContent = '₹' + tot;
            document.getElementById('spCashInp').value = Math.floor(tot / 2);
            document.getElementById('spUpiInp').value = tot - Math.floor(tot / 2);
            document.getElementById('splitPayModal').classList.remove('hidden');
        }
        function closeSplitPaymentModal() { document.getElementById('splitPayModal').classList.add('hidden'); }
        function syncSplitPayUpi() {
            const tot = getCartTotal();
            const c = Math.min(tot, Math.max(0, Number(document.getElementById('spCashInp').value || 0) || 0));
            document.getElementById('spUpiInp').value = Math.max(0, tot - c);
        }
        function confirmSplitPaymentCheckout() {
            const tot = getCartTotal();
            const c = Number(document.getElementById('spCashInp').value || 0);
            const u = Number(document.getElementById('spUpiInp').value || 0);
            if (!tot || tot <= 0) return alert('Cart is empty!');
            if (!Number.isFinite(c) || !Number.isFinite(u) || c < 0 || u < 0) {
                return alert('⚠️ Cash / UPI amount cannot be negative.');
            }
            if (Math.abs((c + u) - tot) > 0.01) {
                // Keep the modal open: previously any cash+UPI (even ₹0+₹0)
                // billed the full total with a wrong split recorded.
                return alert(`⚠️ Split total is not correct!\nBill Total: ₹${tot}\nCash ₹${c} + UPI ₹${u} = ₹${c + u}\nBoth together must be ₹${tot}.`);
            }
            closeSplitPaymentModal();
            checkoutBill(`Split (Cash ₹${c} + UPI ₹${u})`);
        }

        // Customer-Facing 2nd Screen
        function openCustomerSecondScreen() {
            const tot = getCartTotal();
            document.getElementById('cdShopName').textContent = currentUser.shopName || 'VBK Store';
            document.getElementById('cdTotalAmt').textContent = '₹' + tot;
            document.getElementById('cdItemsList').innerHTML = (currentUser.cart || []).length
                ? currentUser.cart.map(i => `<div class="flex justify-between border-b border-white/10 pb-1.5"><span><b>${admEscHtml(i.name)}</b> ×${i.qty}</span><span class="font-black text-emerald-300">₹${i.customSubtotal || Math.round(i.qty * i.price)}</span></div>`).join('')
                : '<div class="text-slate-400">Ready for your next bill...</div>';
            const upiId = String(currentUser.shopUpiId || '').trim();
            const cdQr = document.getElementById('cdQrImg');
            let cdPrompt = document.getElementById('cdUpiPrompt');
            if (!cdPrompt && cdQr && cdQr.parentNode) {
                cdPrompt = document.createElement('div');
                cdPrompt.id = 'cdUpiPrompt';
                cdPrompt.className = 'text-xs text-amber-300 font-bold';
                cdQr.parentNode.insertBefore(cdPrompt, cdQr.nextSibling);
            }
            if (currentUser.masterBankQrImg) {
                cdQr.src = currentUser.masterBankQrImg;
                cdQr.classList.remove('hidden');
                if (cdPrompt) cdPrompt.textContent = upiId.includes('@') ? `UPI: ${upiId}` : '';
            } else if (upiId.includes('@')) {
                const upiUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(currentUser.shopName || 'VBK')}&am=${tot || 1}&cu=INR`;
                cdQr.src = (window.vbkLocalQrImgSrc && window.vbkLocalQrImgSrc(upiUrl)) || `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUrl)}`;
                cdQr.classList.remove('hidden');
                if (cdPrompt) cdPrompt.textContent = `UPI: ${upiId}`;
            } else {
                cdQr.removeAttribute('src');
                cdQr.classList.add('hidden');
                if (cdPrompt) cdPrompt.textContent = '⚠️ Please set your UPI ID — About → Bank QR & Master UPI Settings';
            }
            document.getElementById('customerDisplayModal').classList.remove('hidden');
        }

        // Voice-to-Kadan hook inside Billing AI ("Ramesh 350 kadan")
        const _origBillingVoiceV35 = handleBillingVoiceSpoken;
        handleBillingVoiceSpoken = function (raw) {
            const q = normalizeSpokenNumbers(raw);
            const km = q.match(/^([a-z\s]{2,24}?)\s+(\d+)\s*(?:rs|rupees|ruba)?\s*kadan/i) || q.match(/kadan\s+([a-z\s]{2,24}?)\s+(\d+)/i);
            if (km) {
                const cust = km[1].trim().replace(/\b(ku|kku)\b/gi, '').trim();
                const amt = Number(km[2]);
                if (cust && amt > 0) {
                    currentUser.kadan = currentUser.kadan || [];
                    currentUser.kadan.unshift({ id: Date.now(), name: cust.charAt(0).toUpperCase() + cust.slice(1), amount: amt, phone: '', dueDate: '' });
                    saveUser();
                    if (typeof playQuickAddBeep === 'function') playQuickAddBeep();
                    setBillingAiStatus(`📒 Voice-to-Credit Saved: ${cust} — ₹${amt}`);
                    return;
                }
            }
            return _origBillingVoiceV35(raw);
        };


        // B2B RFQ: posts into the existing vbk_b2b_posts table (source
        // 'Dealers Wholesale', category 'RFQ / Bulk Need') so every dealer
        // loading the B2B market sees it — previously it only went into the
        // local b2bStore.rfqs array and no dealer ever saw it.
        function vbkRfqPostRow(rfq, authUid) {
            return {
                user_id: authUid,
                client_post_id: String(rfq.id),
                source: 'Dealers Wholesale',
                seller_unique_id: currentUser.uniqueId || '',
                dealer_name: currentUser.shopName || currentUser.name || '',
                title: '📢 RFQ: ' + rfq.item,
                category: 'RFQ / Bulk Need',
                description: `Bulk RFQ from ${currentUser.shopName || ''} (${currentUser.uniqueId || ''}). Target ₹${rfq.target || 0}. Dealers, please send your quote!`,
                price: Number(rfq.target || 0),
                unit: '',
                district: currentUser.district || '',
                grade: '',
                offer_ends: '',
                image_url: '',
                moq: 1,
                stock_qty: 0,
                specs: '📢 BULK RFQ — this is not a stock sale, it is a buyer need. Please quote for the target price.',
                posted_at: new Date().toLocaleString(),
                updated_at: new Date().toISOString()
            };
        }
        async function postB2BRfq() {
            const item = (document.getElementById('rfqItem')?.value || '').trim();
            const target = Number(document.getElementById('rfqTarget')?.value || 0);
            if (!item) return alert('Please enter the item you need (e.g. 50kg Rice).');
            if (!Number.isFinite(target) || target < 0) return alert('Please enter a correct target price.');
            b2bStore.rfqs = b2bStore.rfqs || [];
            const rfq = {
                id: 'RFQ-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(Math.random() * 10000),
                shop: currentUser.shopName || '', item, target,
                date: new Date().toLocaleDateString('en-IN'), status: 'posting'
            };
            b2bStore.rfqs.unshift(rfq);
            saveB2B();
            openProSuiteTool('b2b_rfq');
            let posted = false, postErr = null;
            try {
                if (!navigator.onLine) throw new Error('offline');
                const client = (window.vbkSupabaseSync && typeof window.vbkSupabaseSync.getClient === 'function')
                    ? await window.vbkSupabaseSync.getClient()
                    : window.supabaseClient;
                if (!client) throw new Error('Supabase client is not ready');
                const authRes = await client.auth.getUser();
                const authUser = authRes && authRes.data && authRes.data.user;
                if (!authUser) throw new Error('login session not found');
                const { error } = await client.from('vbk_b2b_posts')
                    .upsert(vbkRfqPostRow(rfq, authUser.id), { onConflict: 'client_post_id' });
                if (error) throw error;
                // Verify the row really landed (RLS can silently drop writes).
                const chk = await client.from('vbk_b2b_posts')
                    .select('client_post_id').eq('client_post_id', String(rfq.id));
                if (chk.error || !Array.isArray(chk.data) || !chk.data.length) {
                    throw new Error('post was not confirmed on the server');
                }
                posted = true;
            } catch (e) { postErr = e; }
            rfq.status = posted ? 'posted' : 'failed';
            if (posted) {
                // Show immediately in the local Dealers Wholesale grid too.
                b2bStore.dealerWholesalePosts = b2bStore.dealerWholesalePosts || [];
                if (!b2bStore.dealerWholesalePosts.some(x => String(x.id) === String(rfq.id))) {
                    b2bStore.dealerWholesalePosts.unshift({
                        id: rfq.id, sellerId: currentUser.uniqueId || '',
                        dealerName: currentUser.shopName || '', name: '📢 RFQ: ' + item,
                        category: 'RFQ / Bulk Need', price: target, unit: '',
                        district: currentUser.district || '', moq: 1, stockQty: 0,
                        specs: '📢 BULK RFQ — this is not a stock sale, it is a buyer need. Please quote for the target price.',
                        notes: '', postedAt: new Date().toLocaleString()
                    });
                }
            }
            saveB2B();
            openProSuiteTool('b2b_rfq');
            alert(posted
                ? '✅ RFQ posted to dealers! It will appear in B2B → Dealers Wholesale under the "RFQ / Bulk Need" category.'
                : `⚠️ RFQ could not be posted${postErr && postErr.message ? ' (' + postErr.message + ')' : ''}. The RFQ is saved on this phone, but dealers cannot see it. Please post again after your internet/login is fixed.`);
            return { ok: posted, rfq };
        }
        window.postB2BRfq = postB2BRfq;
        // RFQs visible to this user: own local list + RFQ posts loaded from
        // vbk_b2b_posts into dealerWholesalePosts (other shops' RFQs included).
        function vbkVisibleRfqs() {
            const byId = new Map();
            ((b2bStore && b2bStore.rfqs) || []).forEach(r => { if (r && r.id) byId.set(String(r.id), r); });
            ((b2bStore && b2bStore.dealerWholesalePosts) || [])
                .filter(x => x && (x.category === 'RFQ / Bulk Need' || String(x.name || '').startsWith('📢 RFQ:')))
                .forEach(x => {
                    if (!byId.has(String(x.id))) {
                        byId.set(String(x.id), {
                            id: x.id, shop: x.dealerName || x.sellerId || '',
                            item: String(x.name || '').replace(/^📢 RFQ:\s*/, ''),
                            target: Number(x.price || 0), date: x.postedAt || '', status: 'posted'
                        });
                    }
                });
            return Array.from(byId.values());
        }
        window.vbkVisibleRfqs = vbkVisibleRfqs;

        // --- 3. VBK PRO STORE SUITE HUB (43 FEATURES ORGANIZED INTO 5 TABS + INTERACTIVE WORKSPACE) ---
        let activeProSuiteCat = 'all';

        function openProSuiteHub(cat = 'all') {
            activeProSuiteCat = cat;
            document.getElementById('vbkProSuiteModal').classList.remove('hidden');
            setProSuiteCategory(cat);
            showProSuiteGrid();
        }
        function closeProSuiteHub() {
            document.getElementById('vbkProSuiteModal').classList.add('hidden');
        }
        function showProSuiteGrid() {
            document.getElementById('proSuiteTitle').textContent = 'VBK Pro Store Suite (37 Features)';
            document.getElementById('proSuiteBackBtn').classList.add('hidden');
            document.getElementById('proSuiteFilterBar').classList.remove('hidden');
            document.getElementById('proSuiteGridView').classList.remove('hidden');
            document.getElementById('proSuiteWorkspace').classList.add('hidden');
            renderProSuiteGrid();
        }
        function setProSuiteCategory(cat) {
            activeProSuiteCat = cat;
            ['all', 'counter', 'fresh', 'stock', 'accounts', 'b2bsec'].forEach(k => {
                const b = document.getElementById('psCat_' + k);
                if (b) b.className = k === cat ? 'px-3 py-1.5 rounded-full bg-amber-400 text-slate-950 shrink-0' : 'px-3 py-1.5 rounded-full bg-white/10 text-slate-200 shrink-0';
            });
            renderProSuiteGrid();
        }
        function renderProSuiteGrid() {
            const grid = document.getElementById('proSuiteGridView');
            if (!grid) return;
            const q = (document.getElementById('proSuiteSearchInp')?.value || '').toLowerCase().trim();
            const list = VBK_PRO_CATALOG.filter(f =>
                (activeProSuiteCat === 'all' || f.cat === activeProSuiteCat) &&
                (!q || f.name.toLowerCase().includes(q) || f.short.toLowerCase().includes(q) || f.info.tanglish.toLowerCase().includes(q))
            );
            grid.innerHTML = list.map(f => `
        <div onclick="openProSuiteTool('${f.id}')" class="vbk-pro-card p-3 cursor-pointer flex items-start justify-between gap-2">
          <div class="flex items-start gap-2.5 min-w-0">
            <span class="text-2xl leading-none shrink-0">${f.icon}</span>
            <div class="min-w-0">
              <div class="font-extrabold text-amber-100 text-[12px] leading-snug">${admEscHtml(f.name)}</div>
              <div class="text-[10.5px] text-slate-400 mt-0.5 leading-snug">${f.short}</div>
            </div>
          </div>
          <button type="button" onclick="event.stopPropagation(); openFeatureInfo('${f.id}')" class="vbk-info-btn" title="Tanglish / தமிழ் / English Info">i</button>
        </div>`).join('') || '<div class="col-span-full py-10 text-center text-slate-400">No matching feature found.</div>';
        }

        function openProSuiteTool(id) {
            // Shortcuts for direct modals / existing drawer tools
            if (id === 'split_pay') { closeProSuiteHub(); return openSplitPaymentModal(); }
            if (id === 'second_screen') { closeProSuiteHub(); return openCustomerSecondScreen(); }
            if (id === 'quick_discount') { closeProSuiteHub(); return applyQuickCartDiscount(); }
            if (id === 'carry_bag') { closeProSuiteHub(); return quickAddCarryBagPrompt(); }
            if (id === 'token_slip') { toggleTokenSlipMode(); return alert(currentUser.tokenModeOn ? '🎫 Token Slip Mode ON!' : '🎫 Token Slip Mode OFF'); }
            if (id === 'parallel_tabs') { closeProSuiteHub(); setAppMode('simple'); setSimpleTab('billing'); return; }
            if (id === 'open_gst') { closeProSuiteHub(); openProfileDrawer(); return openAdvTool('gst'); }
            if (id === 'open_zreport') { closeProSuiteHub(); openProfileDrawer(); return openAdvTool('zreport'); }
            if (id === 'app_lock') { closeProSuiteHub(); return toggleCashierMode(); }
            if (id === 'cloud_backup') { closeProSuiteHub(); openLeftHubDrawer(); return openLeftHubTool('data'); }

            const f = VBK_PRO_CATALOG.find(x => x.id === id);
            if (!f) return;
            document.getElementById('vbkProSuiteModal').classList.remove('hidden');
            document.getElementById('proSuiteTitle').innerHTML = `${f.icon} ${f.name} <button type="button" onclick="openFeatureInfo('${f.id}')" class="vbk-info-btn ml-1">i</button>`;
            document.getElementById('proSuiteBackBtn').classList.remove('hidden');
            document.getElementById('proSuiteFilterBar').classList.add('hidden');
            document.getElementById('proSuiteGridView').classList.add('hidden');
            const ws = document.getElementById('proSuiteWorkspace');
            ws.classList.remove('hidden');
            renderProSuiteWorkspace(id, ws, f);
        }

        function renderProSuiteWorkspace(id, ws, f) {
            const prods = currentUser.products || [];
            const infoBanner = `<div class="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25 text-[11px] text-emerald-200 flex items-center justify-between gap-2"><span>${f.info.english}</span><button type="button" onclick="openFeatureInfo('${f.id}')" class="px-2 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-[10px] shrink-0">ⓘ 3-Lang</button></div>`;

            if (id === 'combos') {
                currentUser.combos = currentUser.combos || [];
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-3 gap-2">
            <input id="cbName" placeholder="Combo Name (e.g. Pongal Kit)" class="col-span-2 px-3 py-2 rounded-xl border" />
            <input id="cbPrice" type="number" placeholder="Price ₹" class="px-3 py-2 rounded-xl border" />
          </div>
          <input id="cbItems" placeholder="Items included (e.g. Rice 1kg + Jaggery + Ghee)" class="w-full px-3 py-2 rounded-xl border" />
          <button type="button" onclick="const n=cbName.value.trim(),p=Number(cbPrice.value);if(!n||!p)return;currentUser.combos.unshift({id:Date.now(),name:n,price:p,items:cbItems.value});saveUser();openProSuiteTool('combos');" class="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black">+ Save Combo Pack</button>
          <div class="space-y-2">${currentUser.combos.map(c => `<div class="p-3 rounded-xl bg-white/5 border border-white/10 flex justify-between items-center"><div><div class="font-extrabold text-amber-200">${admEscHtml(c.name)} — ₹${c.price}</div><div class="text-[10px] text-slate-400">${admEscHtml(c.items || '')}</div></div><button type="button" onclick="proAddComboToCart(${vbkIdArg(c.id)})" class="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-[11px]">+ Bill</button></div>`).join('') || '<div class="text-slate-400 text-center py-4">No combos created yet.</div>'}</div>`;
            } else if (id === 'fast_pad') {
                currentUser.pinnedFastIds = currentUser.pinnedFastIds || [];
                ws.innerHTML = infoBanner + `<div class="grid grid-cols-2 sm:grid-cols-3 gap-2">${prods.map(p => {
                    const on = currentUser.pinnedFastIds.includes(p.id);
                    return `<button type="button" onclick="const a=currentUser.pinnedFastIds||[];const i=a.indexOf(${vbkIdArg(p.id)});if(i>=0)a.splice(i,1);else a.push(${vbkIdArg(p.id)});currentUser.pinnedFastIds=a;saveUser();renderFastMovingPhotoPad();openProSuiteTool('fast_pad');" class="p-2.5 rounded-xl border flex items-center gap-2 text-left ${on ? 'border-amber-300 bg-amber-400/15' : 'border-white/10 bg-white/5'}"><img src="${vbkSafeUrl(getProductImageSrc(p))}" class="w-9 h-9 rounded-lg object-cover"/><div class="min-w-0 flex-1"><div class="font-bold truncate">${admEscHtml(p.name)}</div><div class="text-[10px] text-emerald-300">₹${p.sell} • ${on ? '📌 Pinned' : 'Tap Pin'}</div></div></button>`;
                }).join('') || '<div class="col-span-full text-center text-slate-400 py-6">Add products in Stocks first.</div>'}</div>`;
            } else if (id === 'mandi_board') {
                ws.innerHTML = infoBanner + `
          <div class="space-y-2">${prods.map((p, i) => `<div class="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2"><span class="font-bold truncate flex-1">${admEscHtml(p.name)} (${getProductUnit(p)})</span><input type="number" value="${p.sell}" onchange="currentUser.products[${i}].sell=Number(this.value)||currentUser.products[${i}].sell;currentUser.priceLogs=currentUser.priceLogs||[];currentUser.priceLogs.unshift({name:currentUser.products[${i}].name,sell:currentUser.products[${i}].sell,date:new Date().toLocaleDateString('en-IN')});saveUser();renderAll();" class="w-24 px-2.5 py-1.5 rounded-lg border text-right font-black text-emerald-300" /></div>`).join('') || '<div class="text-slate-400 text-center py-4">Add items in Stocks first.</div>'}</div>
          <button type="button" onclick="const lines=(currentUser.products||[]).map(p=>'• '+p.name+': ₹'+p.sell+'/'+getProductUnit(p)).join('\n');window.open('https://wa.me/?text='+encodeURIComponent('🥬 *'+currentUser.shopName+' — Today Fresh Rates*\n'+lines),'_blank');" class="w-full py-3 rounded-xl bg-emerald-500 text-slate-950 font-black">📲 Share Today Rate Board to WhatsApp</button>`;
            } else if (id === 'wastage_log') {
                currentUser.wastageLogs = currentUser.wastageLogs || [];
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-3 gap-2">
            <select id="wsProd" class="col-span-2 px-3 py-2 rounded-xl border">${prods.map(p => `<option value="${p.id}">${admEscHtml(p.name)} (Stock: ${p.stock})</option>`).join('')}</select>
            <input id="wsQty" type="number" step="any" placeholder="Waste Qty" class="px-3 py-2 rounded-xl border" />
          </div>
          <button type="button" onclick="const p=currentUser.products.find(x=>x.id===Number(wsProd.value));const q=Number(wsQty.value);if(!p||!q)return;p.stock=Math.max(0,Number((p.stock-q).toFixed(3)));const loss=Math.round(q*(p.buy||p.sell));currentUser.wastageLogs.unshift({id:Date.now(),name:p.name,qty:q,loss,date:new Date().toLocaleDateString('en-IN')});currentUser.expenses.push({id:Date.now(),note:'Wastage: '+p.name+' ('+q+')',amt:loss});saveUser();renderAll();openProSuiteTool('wastage_log');" class="w-full py-2.5 rounded-xl bg-rose-600 text-white font-black">Log Wastage &amp; Deduct Stock</button>
          <div class="space-y-1.5">${currentUser.wastageLogs.map(w => `<div class="p-2.5 rounded-xl bg-white/5 flex justify-between"><span><b>${admEscHtml(w.name)}</b> (-${w.qty}) • ${admEscHtml(w.date)}</span><span class="text-rose-400 font-black">-₹${w.loss}</span></div>`).join('') || '<div class="text-slate-400 text-center py-3">Zero wastage logged.</div>'}</div>`;
            } else if (id === 'happy_hour') {
                const hh = currentUser.happyHour || { active: false, pct: 15, hour: '19:00' };
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-2 gap-2">
            <input id="hhTime" type="time" value="${hh.hour}" class="px-3 py-2 rounded-xl border" />
            <input id="hhPct" type="number" value="${hh.pct}" placeholder="Discount %" class="px-3 py-2 rounded-xl border" />
          </div>
          <button type="button" onclick="currentUser.happyHour={active:true,pct:Number(hhPct.value)||15,hour:hhTime.value};saveUser();alert('✅ Evening Clearance '+currentUser.happyHour.pct+'% OFF saved! Apply to any item below.');openProSuiteTool('happy_hour');" class="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black">Save Evening Clearance Rule</button>
          <div class="space-y-1.5">${prods.slice(0, 12).map(p => `<div class="p-2 rounded-xl bg-white/5 flex justify-between items-center"><span><b>${admEscHtml(p.name)}</b> (₹${p.sell})</span><button type="button" onclick="proBillHappyHourItem(${vbkIdArg(p.id)}, ${hh.pct})" class="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black text-[10px]">Bill ₹${Math.max(1, Math.round(p.sell * (1 - hh.pct / 100)))}</button></div>`).join('')}</div>`;
            } else if (id === 'uom_convert') {
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-2 gap-2">
            <select id="uomProd" class="col-span-2 px-3 py-2 rounded-xl border">${prods.map(p => `<option value="${p.id}">${admEscHtml(p.name)} (Current: ${p.stock} ${getProductUnit(p)})</option>`).join('')}</select>
            <input id="uomPacks" type="number" placeholder="Crates / Dozens (e.g. 2)" class="px-3 py-2 rounded-xl border" />
            <input id="uomPerPack" type="number" placeholder="Kg/Pcs per Pack (e.g. 20)" class="px-3 py-2 rounded-xl border" />
          </div>
          <button type="button" onclick="const p=currentUser.products.find(x=>x.id===Number(uomProd.value));const add=(Number(uomPacks.value)||0)*(Number(uomPerPack.value)||0);if(!p||!add)return;p.stock=Number((Number(p.stock||0)+add).toFixed(3));saveUser();renderAll();alert('✅ Added +'+add+' '+getProductUnit(p)+' to '+p.name);openProSuiteTool('uom_convert');" class="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black">Convert &amp; Add to Stock</button>`;
            } else if (id === 'crate_tracker') {
                currentUser.crates = currentUser.crates || [];
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-3 gap-2">
            <input id="crDealer" placeholder="Mandi Dealer Name" class="col-span-2 px-3 py-2 rounded-xl border" />
            <input id="crCnt" type="number" placeholder="Crates" class="px-3 py-2 rounded-xl border" />
          </div>
          <button type="button" onclick="if(!crDealer.value||!Number(crCnt.value))return;currentUser.crates.unshift({id:Date.now(),dealer:crDealer.value,cnt:Number(crCnt.value)});saveUser();openProSuiteTool('crate_tracker');" class="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black">+ Record Crates / Sacks</button>
          <div class="space-y-1.5">${currentUser.crates.map(c => `<div class="p-2.5 rounded-xl bg-white/5 flex justify-between items-center"><span><b>${admEscHtml(c.dealer)}</b> — ${c.cnt} Crates Pending</span><button type="button" onclick="currentUser.crates=currentUser.crates.filter(x=>x.id!==${vbkIdArg(c.id)});saveUser();openProSuiteTool('crate_tracker');" class="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black text-[10px]">Returned ✓</button></div>`).join('') || '<div class="text-slate-400 text-center py-3">No pending crates.</div>'}</div>`;
            } else if (id === 'recipe_cost') {
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-2 gap-2">
            <input id="rcName" placeholder="Snack Name (e.g. Mixture)" class="col-span-2 px-3 py-2 rounded-xl border" />
            <input id="rcIng" type="number" placeholder="Total Ingredients Cost ₹" class="px-3 py-2 rounded-xl border" />
            <input id="rcGas" type="number" placeholder="Oil + Gas + Labor ₹" class="px-3 py-2 rounded-xl border" />
            <input id="rcKg" type="number" step="any" placeholder="Output Yield (Kg)" class="px-3 py-2 rounded-xl border" />
            <input id="rcSell" type="number" placeholder="Selling Price / Kg ₹" class="px-3 py-2 rounded-xl border" />
          </div>
          <button type="button" onclick="const tot=(Number(rcIng.value)||0)+(Number(rcGas.value)||0);const kg=Number(rcKg.value)||1;const perKg=Math.round(tot/kg);const sp=Number(rcSell.value)||0;rcOut.innerHTML='Cost/Kg: <b>₹'+perKg+'</b> • Profit/Kg: <b class=text-emerald-300>₹'+(sp-perKg)+'</b> • Total Batch Profit: <b class=text-amber-300>₹'+Math.round((sp-perKg)*kg)+'</b>';" class="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black">Calculate Making Cost &amp; Profit</button>
          <div id="rcOut" class="p-3 rounded-xl bg-white/5 text-center font-bold"></div>`;
            } else if (id === 'fresh_timer') {
                currentUser.freshBatches = currentUser.freshBatches || [];
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-3 gap-2">
            <input id="ftItem" placeholder="Hot Item (e.g. Samosa)" class="col-span-2 px-3 py-2 rounded-xl border" />
            <input id="ftHrs" type="number" value="4" placeholder="Fresh Hrs" class="px-3 py-2 rounded-xl border" />
          </div>
          <button type="button" onclick="if(!ftItem.value)return;currentUser.freshBatches.unshift({id:Date.now(),name:ftItem.value,madeAt:Date.now(),hrs:Number(ftHrs.value)||4});saveUser();openProSuiteTool('fresh_timer');" class="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black">⏱️ Start Fresh Batch Timer</button>
          <div class="space-y-1.5">${currentUser.freshBatches.map(b => { const left = Math.round(((b.madeAt + b.hrs * 3600000) - Date.now()) / 60000); return `<div class="p-2.5 rounded-xl bg-white/5 flex justify-between items-center"><span><b>${admEscHtml(b.name)}</b> (${b.hrs}h batch)</span><span class="font-black ${left > 0 ? 'text-emerald-300' : 'text-rose-400'}">${left > 0 ? left + ' min left' : 'EXPIRED!'}</span></div>`; }).join('') || '<div class="text-slate-400 text-center py-3">No active batch timers.</div>'}</div>`;
            } else if (id === 'party_orders') {
                currentUser.partyOrders = currentUser.partyOrders || [];
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-2 gap-2">
            <input id="poCust" placeholder="Customer Name *" class="px-3 py-2 rounded-xl border" />
            <input id="poDate" type="date" class="px-3 py-2 rounded-xl border" />
            <input id="poItems" placeholder="Order Details (e.g. 10kg Laddu)" class="col-span-2 px-3 py-2 rounded-xl border" />
            <input id="poTotal" type="number" placeholder="Total ₹" class="px-3 py-2 rounded-xl border" />
            <input id="poAdv" type="number" placeholder="Advance Paid ₹" class="px-3 py-2 rounded-xl border" />
          </div>
          <button type="button" onclick="if(!poCust.value)return;currentUser.partyOrders.unshift({id:Date.now(),cust:poCust.value,date:poDate.value,items:poItems.value,total:Number(poTotal.value)||0,adv:Number(poAdv.value)||0});saveUser();openProSuiteTool('party_orders');" class="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black">+ Book Function Order</button>
          <div class="space-y-1.5">${currentUser.partyOrders.map(o => `<div class="p-2.5 rounded-xl bg-white/5 flex justify-between items-center"><div><b>${admEscHtml(o.cust)}</b> (${admEscHtml(o.date)})<div class="text-[10px] text-slate-400">${admEscHtml(o.items)} • Adv: ₹${o.adv}</div></div><span class="text-amber-300 font-black">Bal: ₹${Math.max(0, o.total - o.adv)}</span></div>`).join('') || '<div class="text-slate-400 text-center py-3">No party bookings yet.</div>'}</div>`;
            } else if (id === 'expiry_disc') {
                const expSoon = getStockBuckets().expiring || [];
                ws.innerHTML = infoBanner + (expSoon.length ? expSoon.map(p => `<div class="p-2.5 rounded-xl bg-white/5 flex justify-between items-center"><div><b>${admEscHtml(p.name)}</b> • Exp: ${admEscHtml(p.expiry)} (₹${p.sell})</div><button type="button" onclick="const prod=currentUser.products.find(x=>x.id===${vbkIdArg(p.id)});if(prod){prod.sell=Math.max(1,Math.round(prod.sell*0.85));saveUser();renderAll();openProSuiteTool('expiry_disc');}" class="px-2.5 py-1 rounded-lg bg-rose-500 text-white font-black text-[10px]">-15% OFF</button></div>`).join('') : '<div class="text-center text-emerald-300 py-6">✅ No products expiring in next 30 days!</div>');
            } else if (id === 'dead_stock') {
                const soldIds = new Set((currentUser.sales || []).flatMap(s => (s.items || []).map(i => i.productId)));
                const dead = prods.filter(p => Number(p.stock) > 0 && !soldIds.has(p.id));
                ws.innerHTML = infoBanner + (dead.length ? dead.map(p => `<div class="p-2.5 rounded-xl bg-white/5 flex justify-between"><span><b>${admEscHtml(p.name)}</b> (Stock: ${p.stock})</span><span class="text-amber-300 font-bold">Unsold — Run Offer</span></div>`).join('') : '<div class="text-center text-emerald-300 py-6">✅ All stocked items have active sales!</div>');
            } else if (id === 'demand_forecast') {
                const m = getSalesMetricsForWindow(30 * 86400000);
                const top = (m.sortedItems || []).slice(0, 8);
                ws.innerHTML = infoBanner + (top.length ? top.map(([nm, qty]) => `<div class="p-2.5 rounded-xl bg-white/5 flex justify-between"><span><b>${nm}</b> (Sold: ${qty})</span><span class="text-emerald-300 font-black">Suggested Stock: +${Math.max(5, Math.ceil(qty * 1.3))}</span></div>`).join('') : '<div class="text-center text-slate-400 py-6">Complete a few bills to generate AI Demand Forecast.</div>');
            } else if (id === 'price_history') {
                const logs = currentUser.priceLogs || [];
                ws.innerHTML = infoBanner + (logs.length ? logs.map(l => `<div class="p-2 rounded-xl bg-white/5 flex justify-between"><span><b>${admEscHtml(l.name)}</b> • ${admEscHtml(l.date)}</span><span class="text-amber-300 font-black">₹${l.sell}</span></div>`).join('') : '<div class="text-center text-slate-400 py-6">Update rates in Mandi Rate Board to track price history automatically.</div>');
            } else if (id === 'rack_tags') {
                ws.innerHTML = infoBanner + `<div class="space-y-2">${prods.map((p, i) => `<div class="p-2 rounded-xl bg-white/5 flex justify-between items-center gap-2"><span class="font-bold truncate">${admEscHtml(p.name)}</span><input value="${admEscHtml(p.rack || '')}" onchange="currentUser.products[${i}].rack=this.value;saveUser();" placeholder="e.g. Rack A2" class="w-28 px-2.5 py-1 rounded-lg border text-xs" /></div>`).join('') || '<div class="text-center text-slate-400 py-6">Add products first.</div>'}</div>`;
            } else if (id === 'bulk_csv') {
                ws.innerHTML = infoBanner + `
          <div class="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2">
            <div class="text-[11px] text-slate-300">CSV Format per line: <code>Name,BuyPrice,SellPrice,Stock,Unit</code></div>
            <input type="file" accept=".csv,.txt" onchange="const f=this.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{let c=0;r.result.split(/\r?\n/).forEach(l=>{const [n,b,s,st,u]=l.split(',').map(x=>(x||'').trim());if(n&&Number(s)>0){currentUser.products.push({id:Date.now()+Math.random(),name:n,buy:Number(b)||0,sell:Number(s),stock:Number(st)||10,unit:u||'pcs',image:generateProductAutoImage(n),expiry:''});c++;}});saveUser();renderAll();alert('✅ Imported '+c+' products!');};r.readAsText(f);" class="w-full text-xs" />
          </div>`;
            } else if (id === 'custom_reorder') {
                ws.innerHTML = infoBanner + `<div class="space-y-2">${prods.map((p, i) => `<div class="p-2 rounded-xl bg-white/5 flex justify-between items-center gap-2"><span class="font-bold truncate">${admEscHtml(p.name)} (Now: ${p.stock})</span><input type="number" value="${p.minReorder || 10}" onchange="currentUser.products[${i}].minReorder=Number(this.value)||10;saveUser();" class="w-20 px-2 py-1 rounded-lg border text-center font-bold" /></div>`).join('') || '<div class="text-center text-slate-400 py-6">Add products first.</div>'}</div>`;
            } else if (id === 'stock_audit') {
                ws.innerHTML = infoBanner + `<div class="space-y-2">${prods.map((p, i) => `<div class="p-2 rounded-xl bg-white/5 flex justify-between items-center gap-2"><span class="font-bold truncate">${admEscHtml(p.name)} (App: ${p.stock})</span><input type="number" step="any" placeholder="Actual" onchange="const diff=Number(this.value)-${p.stock};this.nextElementSibling.textContent=diff===0?'OK ✓':(diff>0?'+'+diff:diff);" class="w-20 px-2 py-1 rounded-lg border text-center" /><span class="text-[10px] font-black text-amber-300 w-12 text-right">-</span></div>`).join('') || '<div class="text-center text-slate-400 py-6">Add products first.</div>'}</div>`;
            } else if (id === 'branch_transfer') {
                ensureBranchesInit();
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-2 gap-2">
            <select id="btProd" class="col-span-2 px-3 py-2 rounded-xl border">${prods.map(p => `<option value="${p.id}">${admEscHtml(p.name)} (Stock: ${p.stock})</option>`).join('')}</select>
            <select id="btTarget" class="px-3 py-2 rounded-xl border">${(currentUser.branches || []).map(b => `<option value="${b.id}">${admEscHtml(b.name)}</option>`).join('')}</select>
            <input id="btQty" type="number" placeholder="Transfer Qty" class="px-3 py-2 rounded-xl border" />
          </div>
          <button type="button" onclick="const p=currentUser.products.find(x=>x.id===Number(btProd.value));const q=Number(btQty.value);const tb=currentUser.branches.find(b=>b.id===btTarget.value);if(!p||!q||!tb||tb.id===currentUser.activeBranchId)return alert('Select another branch & qty');p.stock=Math.max(0,p.stock-q);tb.products=tb.products||[];const ex=tb.products.find(x=>x.name.toLowerCase()===p.name.toLowerCase());if(ex)ex.stock+=q;else tb.products.push({...p,id:Date.now(),stock:q});saveUser();renderAll();alert('✅ Transferred '+q+' '+p.name+' to '+tb.name);" class="w-full py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-black">🚚 Transfer Stock Now</button>`;
            } else if (id === 'supplier_payable') {
                currentUser.supplierPayables = currentUser.supplierPayables || [];
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-3 gap-2">
            <input id="spName" placeholder="Dealer / Agency" class="col-span-2 px-3 py-2 rounded-xl border" />
            <input id="spAmt" type="number" placeholder="Due ₹" class="px-3 py-2 rounded-xl border" />
          </div>
          <button type="button" onclick="if(!spName.value||!Number(spAmt.value))return;currentUser.supplierPayables.unshift({id:Date.now(),name:spName.value,amt:Number(spAmt.value)});saveUser();openProSuiteTool('supplier_payable');" class="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black">+ Add Supplier Payable</button>
          <div class="space-y-1.5">${currentUser.supplierPayables.map(x => `<div class="p-2.5 rounded-xl bg-white/5 flex justify-between items-center"><span><b>${admEscHtml(x.name)}</b> — ₹${x.amt}</span><button type="button" onclick="currentUser.supplierPayables=currentUser.supplierPayables.filter(k=>k.id!==${vbkIdArg(x.id)});saveUser();openProSuiteTool('supplier_payable');" class="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black text-[10px]">Paid ✓</button></div>`).join('') || '<div class="text-slate-400 text-center py-3">Zero supplier dues.</div>'}</div>`;
            } else if (id === 'margin_checker') {
                const ranked = [...prods].map(p => ({ ...p, margin: p.sell > 0 ? Math.round(((p.sell - (p.buy || 0)) / p.sell) * 100) : 0 })).sort((a, b) => b.margin - a.margin);
                ws.innerHTML = infoBanner + (ranked.length ? ranked.map(p => `<div class="p-2.5 rounded-xl bg-white/5 flex justify-between"><span><b>${admEscHtml(p.name)}</b> (Buy ₹${p.buy || 0} → Sell ₹${p.sell})</span><span class="font-black ${p.margin >= 20 ? 'text-emerald-300' : p.margin < 10 ? 'text-rose-400' : 'text-amber-300'}">${p.margin}%</span></div>`).join('') : '<div class="text-center text-slate-400 py-6">Add products with Buy &amp; Sell price.</div>');
            } else if (id === 'petty_cash') {
                currentUser.pettyCash = currentUser.pettyCash || [];
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-3 gap-2">
            <select id="pcType" class="px-2 py-2 rounded-xl border font-bold"><option value="out">Cash Out (-)</option><option value="in">Cash In (+)</option></select>
            <input id="pcNote" placeholder="Note (Tea/Auto)" class="px-2.5 py-2 rounded-xl border" />
            <input id="pcAmt" type="number" placeholder="₹" class="px-2.5 py-2 rounded-xl border" />
          </div>
          <button type="button" onclick="if(!pcNote.value||!Number(pcAmt.value))return;currentUser.pettyCash.unshift({id:Date.now(),type:pcType.value,note:pcNote.value,amt:Number(pcAmt.value),time:new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})});saveUser();openProSuiteTool('petty_cash');" class="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black">+ Save Petty Entry</button>
          <div class="space-y-1.5">${currentUser.pettyCash.map(c => `<div class="p-2 rounded-xl bg-white/5 flex justify-between"><span>${admEscHtml(c.note)} (${admEscHtml(c.time)})</span><span class="font-black ${c.type === 'in' ? 'text-emerald-300' : 'text-rose-400'}">${c.type === 'in' ? '+' : '-'}₹${c.amt}</span></div>`).join('') || '<div class="text-slate-400 text-center py-3">No petty cash entries.</div>'}</div>`;
            } else if (id === 'fixed_bills') {
                currentUser.fixedBills = currentUser.fixedBills || [];
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-3 gap-2">
            <input id="fbName" placeholder="Bill (Rent / EB)" class="px-2.5 py-2 rounded-xl border" />
            <input id="fbAmt" type="number" placeholder="₹" class="px-2.5 py-2 rounded-xl border" />
            <input id="fbDue" type="date" class="px-2 py-2 rounded-xl border" />
          </div>
          <button type="button" onclick="if(!fbName.value||!Number(fbAmt.value))return;currentUser.fixedBills.unshift({id:Date.now(),name:fbName.value,amt:Number(fbAmt.value),due:fbDue.value,paid:false});saveUser();openProSuiteTool('fixed_bills');" class="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black">+ Add Monthly Bill</button>
          <div class="space-y-1.5">${currentUser.fixedBills.map(b => `<div class="p-2.5 rounded-xl bg-white/5 flex justify-between items-center"><span><b>${admEscHtml(b.name)}</b> — ₹${b.amt} (Due: ${b.due || '-'})</span><button type="button" onclick="const x=currentUser.fixedBills.find(k=>k.id===${vbkIdArg(b.id)});if(x)x.paid=!x.paid;saveUser();openProSuiteTool('fixed_bills');" class="px-2.5 py-1 rounded-lg ${b.paid ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-amber-200'} font-black text-[10px]">${b.paid ? 'Paid ✓' : 'Mark Paid'}</button></div>`).join('')}</div>`;
            } else if (id === 'purchase_reg') {
                currentUser.gstPurchases = currentUser.gstPurchases || [];
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-2 gap-2">
            <input id="prSup" placeholder="Supplier Name" class="px-3 py-2 rounded-xl border" />
            <input id="prGstin" placeholder="Supplier GSTIN" class="px-3 py-2 rounded-xl border font-mono uppercase" />
            <input id="prAmt" type="number" placeholder="Bill Amount ₹" class="px-3 py-2 rounded-xl border" />
            <input id="prTax" type="number" placeholder="GST Paid (ITC) ₹" class="px-3 py-2 rounded-xl border" />
          </div>
          <button type="button" onclick="if(!prSup.value||!Number(prAmt.value))return;currentUser.gstPurchases.unshift({id:Date.now(),sup:prSup.value,gstin:prGstin.value,amt:Number(prAmt.value),tax:Number(prTax.value)||0,date:new Date().toLocaleDateString('en-IN')});saveUser();openProSuiteTool('purchase_reg');" class="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black">+ Save Purchase Bill</button>
          <div class="space-y-1.5">${currentUser.gstPurchases.map(x => `<div class="p-2 rounded-xl bg-white/5 flex justify-between"><span><b>${x.sup}</b> (${x.gstin || 'No GSTIN'})</span><span class="text-emerald-300 font-bold">₹${x.amt} (ITC: ₹${x.tax})</span></div>`).join('')}</div>`;
            } else if (id === 'wa_catalog') {
                const catText = `🛒 *${currentUser.shopName} — Online Order Menu*\n` + (prods.filter(p => Number(p.stock) > 0).map((p, i) => `${i + 1}. ${p.name} — ₹${p.sell}/${getProductUnit(p)}`).join('\n') || 'Fresh items available!') + `\n\n📲 Reply with item names to order!`;
                ws.innerHTML = infoBanner + `<textarea id="waCatTxt" rows="7" class="w-full p-3 rounded-xl border text-xs font-mono">${catText}</textarea><button type="button" onclick="window.open('https://wa.me/?text='+encodeURIComponent(waCatTxt.value),'_blank');" class="w-full py-3 rounded-xl bg-emerald-500 text-slate-950 font-black">📲 Share Shop Catalog on WhatsApp</button>`;
            } else if (id === 'home_delivery') {
                currentUser.deliveries = currentUser.deliveries || [];
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-2 gap-2">
            <input id="hdCust" placeholder="Customer Name & Street *" class="col-span-2 px-3 py-2 rounded-xl border" />
            <input id="hdItems" placeholder="Items & Total ₹" class="col-span-2 px-3 py-2 rounded-xl border" />
          </div>
          <button type="button" onclick="if(!hdCust.value)return;currentUser.deliveries.unshift({id:Date.now(),cust:hdCust.value,items:hdItems.value,status:'Packed'});saveUser();openProSuiteTool('home_delivery');" class="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black">+ Add Delivery Order</button>
          <div class="space-y-1.5">${currentUser.deliveries.map(d => `<div class="p-2.5 rounded-xl bg-white/5 flex justify-between items-center gap-2"><div><b>${admEscHtml(d.cust)}</b><div class="text-[10px] text-slate-400">${admEscHtml(d.items)}</div></div><button type="button" onclick="const x=currentUser.deliveries.find(k=>k.id===${vbkIdArg(d.id)});if(x)x.status=x.status==='Packed'?'Out for Delivery':x.status==='Out for Delivery'?'Delivered ✓':'Packed';saveUser();openProSuiteTool('home_delivery');" class="px-2.5 py-1 rounded-lg bg-cyan-400 text-slate-950 font-black text-[10px] shrink-0">${admEscHtml(d.status)}</button></div>`).join('')}</div>`;
            } else if (id === 'subscriptions') {
                currentUser.subs = currentUser.subs || [];
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-3 gap-2">
            <input id="sbHome" placeholder="House / Name" class="px-2.5 py-2 rounded-xl border" />
            <input id="sbItem" placeholder="Milk / Water" class="px-2.5 py-2 rounded-xl border" />
            <input id="sbRate" type="number" placeholder="₹/Day" class="px-2.5 py-2 rounded-xl border" />
          </div>
          <button type="button" onclick="if(!sbHome.value||!Number(sbRate.value))return;currentUser.subs.unshift({id:Date.now(),home:sbHome.value,item:sbItem.value||'Milk',rate:Number(sbRate.value),days:1});saveUser();openProSuiteTool('subscriptions');" class="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black">+ Add Daily Customer</button>
          <div class="space-y-1.5">${currentUser.subs.map(s => `<div class="p-2.5 rounded-xl bg-white/5 flex justify-between items-center"><div><b>${admEscHtml(s.home)}</b> (${admEscHtml(s.item)}) • ${s.days} days = <b class="text-amber-300">₹${s.days * s.rate}</b></div><button type="button" onclick="const x=currentUser.subs.find(k=>k.id===${vbkIdArg(s.id)});if(x)x.days++;saveUser();openProSuiteTool('subscriptions');" class="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-[10px]">+1 Day</button></div>`).join('')}</div>`;
            } else if (id === 'cust_wish') {
                const custs = currentUser.myCustomers || [];
                ws.innerHTML = infoBanner + `
          <input id="cwMsg" value="🎉 Happy Festival from ${admEscHtml(currentUser.shopName)}! Enjoy Special 10% OFF on fresh arrivals today!" class="w-full px-3 py-2 rounded-xl border" />
          <div class="space-y-1.5">${custs.map(c => `<div class="p-2.5 rounded-xl bg-white/5 flex justify-between items-center"><span><b>${admEscHtml(c.name)}</b> (${admEscHtml(c.phone || 'No phone')})</span><button type="button" onclick="proSendCustWishByIndex(this.dataset.idx)" data-idx="${custs.indexOf(c)}" class="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black text-[10px]">📲 Wish</button></div>`).join('') || '<div class="text-slate-400 text-center py-4">Add customers in Right Drawer → My Customers first!</div>'}</div>`;
            } else if (id === 'b2b_rfq') {
                b2bStore.rfqs = b2bStore.rfqs || [];
                const rfqList = (typeof vbkVisibleRfqs === 'function') ? vbkVisibleRfqs() : b2bStore.rfqs;
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-3 gap-2">
            <input id="rfqItem" placeholder="Need Item (e.g. 50kg Rice)" class="col-span-2 px-3 py-2 rounded-xl border" />
            <input id="rfqTarget" type="number" placeholder="Target ₹" class="px-3 py-2 rounded-xl border" />
          </div>
          <button type="button" onclick="postB2BRfq()" class="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black">📢 Post Bulk RFQ to Dealers</button>
          <div class="text-[10px] text-slate-400">This RFQ will be visible to all dealers in the B2B market (Dealers Wholesale → RFQ / Bulk Need).</div>
          <div class="space-y-1.5">${rfqList.map(r => `<div class="p-2.5 rounded-xl bg-white/5 flex justify-between gap-2"><span><b>${admEscHtml(r.item)}</b> (${admEscHtml(r.shop)})${r.status === 'failed' ? ' <span class="text-rose-300 font-bold">⚠️ Not posted</span>' : r.status === 'posting' ? ' <span class="text-amber-300 font-bold">⏳ Posting…</span>' : ''}</span><span class="text-emerald-300 font-bold shrink-0">Target: ₹${r.target}</span></div>`).join('') || '<div class="text-slate-400 text-center py-3">No RFQ requests posted yet.</div>'}</div>`;
            } else if (id === 'b2b_invoice') {
                const myOrds = (b2bStore.b2bOrders || []).filter(o => o.buyerId === currentUser.uniqueId);
                ws.innerHTML = infoBanner + (myOrds.length ? myOrds.map(o => `<div class="p-3 rounded-xl bg-white/5 border border-white/10 flex justify-between items-center"><div><b>${admEscHtml(o.ticketId)}</b> • ${admEscHtml(o.productName)} (×${o.qty})<div class="text-[10px] text-emerald-300">Status: ${admEscHtml(o.status)} • ₹${o.total}</div></div><button type="button" onclick="const w=window.open('','_blank','width=420,height=480');if(w){w.document.write('<body style=font-family:monospace;padding:20px><h2>VBK B2B INVOICE</h2><p>Ticket: ${admEscHtml(o.ticketId)}</p><p>Item: ${admEscHtml(o.productName)} x${o.qty}</p><p>Seller: ${o.sellerId}</p><p>Buyer: ${o.buyerId}</p><h3>Total: Rs.${o.total}</h3><scr' + 'ipt>window.print()</scr' + 'ipt></bo' + 'dy>');}" class="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-[10px]">🖨️ Invoice</button></div>`).join('') : '<div class="text-slate-400 text-center py-6">No B2B orders placed yet.</div>');
            } else if (id === 'bt_scale') {
                ws.innerHTML = infoBanner + `
          <div class="p-4 rounded-2xl bg-white/5 border border-white/10 text-center space-y-3">
            <div id="btScaleReadout" class="text-4xl font-black font-mono text-emerald-300">0.000 kg</div>
            <div class="grid grid-cols-2 gap-2">
              <button type="button" onclick="if(!navigator.bluetooth){alert('Bluetooth scale/printer does not work on iPhone. Please use Android Chrome or Windows Chrome.');}else if(typeof connectLooseWeighingScale==='function'){connectLooseWeighingScale();}else{alert('Scale connect function is not ready. Please connect from the loose-item weighing section.');}" class="py-2.5 rounded-xl bg-indigo-500 text-white font-black">📡 Connect BT Scale (Live)</button>
              <button type="button" onclick="const w=(0.25+Math.random()*2).toFixed(3);btScaleReadout.textContent=w+' kg';document.getElementById('looseGrams').value=Math.round(Number(w)*1000);" class="py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black">⚖️ Simulate Weight</button>
            </div>
          </div>`;
            } else if (id === 'voice_kadan') {
                ws.innerHTML = infoBanner + `
          <div class="flex gap-2">
            <input id="vkInp" placeholder='Try: "Ramesh 350 kadan"' class="flex-1 px-3 py-2 rounded-xl border" />
            <button type="button" onclick="handleBillingVoiceSpoken(vkInp.value);vkInp.value='';alert('Processed! Check the Credit Ledger.');" class="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black">Run</button>
          </div>`;
            } else if (id === 'multi_mrp') {
                ws.innerHTML = infoBanner + `
          <div class="grid grid-cols-3 gap-2">
            <select id="mmProd" class="col-span-2 px-3 py-2 rounded-xl border">${prods.map(p => `<option value="${p.id}">${admEscHtml(p.name)} (₹${p.sell})</option>`).join('')}</select>
            <input id="mmAltMrp" type="number" placeholder="Alt MRP ₹" class="px-3 py-2 rounded-xl border" />
          </div>
          <button type="button" onclick="const p=currentUser.products.find(x=>x.id===Number(mmProd.value));const m=Number(mmAltMrp.value);if(!p||!m)return;p.altMrps=p.altMrps||[];if(!p.altMrps.includes(m))p.altMrps.push(m);saveUser();openProSuiteTool('multi_mrp');" class="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black">+ Add Alternate MRP Batch</button>
          <div class="space-y-1.5">${prods.filter(p => p.altMrps && p.altMrps.length).map(p => `<div class="p-2.5 rounded-xl bg-white/5 flex justify-between items-center"><span><b>${admEscHtml(p.name)}</b>: ₹${p.sell}, ${p.altMrps.map(x => '₹' + x).join(', ')}</span><button type="button" onclick="proBillMultiMrpItem(${vbkIdArg(p.id)})" class="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black text-[10px]">Bill MRP</button></div>`).join('') || '<div class="text-slate-400 text-center py-3">No alternate MRP batches added yet.</div>'}</div>`;
            }
        }
    