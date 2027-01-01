/* VBK Proper Tamil (authored dictionary, no Google Translate for Tamil UI).
   Exact-match translation of main UI strings only; user data (product /
   customer names) is untouched unless identical to a UI word. */
(function () {
  'use strict';
  var DICT = {
    /* Login / sign up */
    'Login': 'உள்நுழைக', 'Sign Up': 'பதிவு செய்க', 'Sign In': 'உள்நுழைக',
    'Welcome Back': 'மீண்டும் வருக', 'Welcome Back to VSmart Store': 'VSmart Store-க்கு மீண்டும் வருக',
    'Unique ID': 'தனிப்பட்ட ஐடி', 'UNIQUE ID': 'தனிப்பட்ட ஐடி', 'Password': 'கடவுச்சொல்', 'PASSWORD': 'கடவுச்சொல்',
    'Enter your Unique ID': 'உங்கள் தனிப்பட்ட ஐடியை உள்ளிடவும்',
    'Enter your Password': 'உங்கள் கடவுச்சொல்லை உள்ளிடவும்',
    'Forgot Password?': 'கடவுச்சொல் மறந்துவிட்டதா?', 'Create Account': 'கணக்கை உருவாக்கவும்',
    'Name': 'பெயர்', 'Name *': 'பெயர் *', 'Shop Name': 'கடை பெயர்', 'Shop Name *': 'கடை பெயர் *',
    'Store Name': 'கடை பெயர்', 'Phone': 'தொலைபேசி', 'Phone Number': 'தொலைபேசி எண்',
    'Phone Number (+91) *': 'தொலைபேசி எண் (+91) *', 'State': 'மாநிலம்', 'State *': 'மாநிலம் *',
    'District': 'மாவட்டம்', 'District *': 'மாவட்டம் *', 'City': 'நகரம்', 'Town': 'ஊர்',
    'City / Town (Ooru) *': 'நகரம் / ஊர் *', 'Gmail (Optional)': 'ஜிமெயில் (விருப்பம்)',
    'Send OTP': 'OTP அனுப்பவும்', 'Verify OTP': 'OTP சரிபார்க்கவும்', 'Enter OTP': 'OTP உள்ளிடவும்',
    'Request Approval': 'ஒப்புதல் கேட்கவும்', 'Staff Login': 'பணியாளர் உள்நுழைவு',
    'Are you VTeam? — Staff Login →': 'நீங்கள் VTeam-ஆ? — பணியாளர் உள்நுழைவு →',
    'Logout': 'வெளியேறவும்', 'Log Out': 'வெளியேறவும்',
    'Your Wish Your Platform': 'உங்கள் விருப்பம், உங்கள் தளம்',
    /* Nav / home */
    'Home': 'முகப்பு', 'Billing': 'பில்லிங்', 'Stocks': 'சரக்குகள்', 'Stock': 'சரக்கு',
    'Profit': 'லாபம்', 'Analysis': 'பகுப்பாய்வு', 'History': 'வரலாறு', 'B2B': 'B2B சந்தை',
    'B2B Market': 'B2B சந்தை', 'Simple': 'எளியது', 'Advance': 'மேம்பட்டது', 'Advanced': 'மேம்பட்டது',
    'Dashboard': 'முகப்புப் பலகை', 'Today Sales': 'இன்றைய விற்பனை', 'Total Sales': 'மொத்த விற்பனை',
    'Today': 'இன்று', 'Yesterday': 'நேற்று', 'This Week': 'இந்த வாரம்', 'This Month': 'இந்த மாதம்',
    'Week': 'வாரம்', 'Month': 'மாதம்', 'Day': 'நாள்', 'Date': 'தேதி', 'Time': 'நேரம்',
    'Tools': 'கருவிகள்', 'All Tools': 'அனைத்து கருவிகள்', 'Menu': 'பட்டியல்',
    'Notifications': 'அறிவிப்புகள்', 'Chat': 'அரட்டை', 'Orders': 'ஆர்டர்கள்', 'Order': 'ஆர்டர்',
    'Customers': 'வாடிக்கையாளர்கள்', 'Customer': 'வாடிக்கையாளர்', 'Reports': 'அறிக்கைகள்',
    'Report': 'அறிக்கை', 'Settings': 'அமைப்புகள்', 'Profile': 'சுயவிவரம்', 'Help': 'உதவி',
    'Help & Support': 'உதவி மற்றும் ஆதரவு', 'Language Change': 'மொழியை மாற்றவும்',
    'Language': 'மொழி', 'English': 'ஆங்கிலம்', 'Tamil': 'தமிழ்', 'Hindi': 'இந்தி', 'Kannada': 'கன்னடம்',
    /* Billing */
    'Bill Cart': 'பில் கூடை', 'Cart': 'கூடை', 'Bill': 'பில்', 'Bills': 'பில்கள்',
    'Total': 'மொத்தம்', 'Grand Total': 'மொத்த தொகை', 'Subtotal': 'துணை மொத்தம்',
    'Cash': 'ரொக்கம்', 'UPI QR': 'UPI QR', 'UPI': 'UPI', 'Card': 'அட்டை', 'Kadan': 'கடன்',
    'Discount': 'தள்ளுபடி', 'Tax': 'வரி', 'GST': 'GST வரி', 'Amount': 'தொகை',
    'Balance': 'மீதம்', 'Change': 'சில்லறை', 'Paid': 'செலுத்தப்பட்டது', 'Due': 'நிலுவை',
    'Payment': 'பணம் செலுத்துதல்', 'Checkout': 'பணம் செலுத்தவும்', 'Print': 'அச்சிடவும்',
    'Print Bill': 'பில் அச்சிடவும்', 'Digital Bill': 'டிஜிட்டல் பில்', 'Hold': 'நிறுத்தி வைக்கவும்',
    'Clear': 'அழிக்கவும்', 'Clear Cart': 'கூடையை அழிக்கவும்', 'Recall': 'திரும்பப் பெறவும்',
    'Search item or scan barcode...': 'பொருளைத் தேடவும் அல்லது பார்கோடு ஸ்கேன் செய்யவும்...',
    'Search': 'தேடவும்', 'Scan': 'ஸ்கேன்', 'Barcode': 'பார்கோடு', 'Photo Billing': 'புகைப்பட பில்லிங்',
    'Voice Billing': 'குரல் பில்லிங்', 'Loose Items': 'தளர்வான பொருட்கள்',
    'Add All to Bill Cart': 'அனைத்தையும் பில் கூடையில் சேர்க்கவும்',
    'Go to Bill →': 'பில்லுக்குச் செல்லவும் →', 'Items': 'பொருட்கள்', 'Item': 'பொருள்',
    'Qty': 'அளவு', 'Quantity': 'அளவு', 'Rate': 'விலை', 'Price': 'விலை', 'MRP': 'அதிகபட்ச விலை',
    'Selling Price': 'விற்பனை விலை', 'Cost Price': 'கொள்முதல் விலை', 'Buy ₹': 'வாங்கும் விலை ₹',
    'Sell ₹': 'விற்பனை விலை ₹', 'Unit': 'அலகு', 'Weight': 'எடை',
    /* Stock / products */
    'Add Product': 'பொருளைச் சேர்க்கவும்', 'Edit Product': 'பொருளைத் திருத்தவும்',
    'Product Name': 'பொருளின் பெயர்', 'Product Name *': 'பொருளின் பெயர் *',
    'Category': 'வகை', 'Categories': 'வகைகள்', 'All Categories': 'அனைத்து வகைகள்', 'All': 'அனைத்தும்',
    'Stock Update': 'சரக்கு புதுப்பிப்பு', 'Add Stock': 'சரக்கு சேர்க்கவும்', 'Low Stock': 'குறைந்த சரக்கு',
    'Out of Stock': 'சரக்கு இல்லை', 'In Stock': 'சரக்கு உள்ளது', 'Available': 'கிடைக்கிறது',
    'Expiry': 'காலாவதி தேதி', 'Expired': 'காலாவதியானது', 'Expiring': 'காலாவதியாகப் போகிறது',
    'Batch': 'தொகுதி', 'Brand': 'பிராண்ட்', 'Grade': 'தரம்', 'Grade (Optional)': 'தரம் (விருப்பம்)',
    'Search stock items...': 'சரக்குப் பொருட்களைத் தேடவும்...',
    'Grocery': 'மளிகை', 'Dairy': 'பால் பொருட்கள்', 'Fruits': 'பழங்கள்', 'Vegetables': 'காய்கறிகள்',
    'Snacks': 'தின்பண்டங்கள்', 'Beverages': 'பானங்கள்', 'Personal Care': 'தனிப்பட்ட பராமரிப்பு',
    'Pharmacy': 'மருந்தகம்', 'General': 'பொது', 'Other': 'மற்றவை', 'Bakery & Snacks': 'பேக்கரி மற்றும் தின்பண்டங்கள்',
    'Fruits & Vegetables': 'பழங்கள் மற்றும் காய்கறிகள்', 'Meat & Seafood': 'இறைச்சி மற்றும் கடல் உணவு',
    'Retail Shop': 'சில்லறைக் கடை', 'Supermarket': 'பல்பொருள் அங்காடி', 'Mini Supermarket': 'சிறு பல்பொருள் அங்காடி',
    'Departmental Store': 'துறை அங்காடி', 'Retail Store': 'சில்லறை அங்காடி', 'Wholesale Shop': 'மொத்த விற்பனைக் கடை',
    'Hotel / Restaurant': 'ஹோட்டல் / உணவகம்',
    /* Kadan / customers */
    'Kadan Book': 'கடன் புத்தகம்', 'Add Customer': 'வாடிக்கையாளரைச் சேர்க்கவும்',
    'Customer Name': 'வாடிக்கையாளர் பெயர்', 'Address': 'முகவரி', 'Notes': 'குறிப்புகள்',
    'Note': 'குறிப்பு', 'Pending': 'நிலுவையில்', 'Remaining': 'மீதம்', 'Received': 'பெறப்பட்டது',
    'Collect': 'வசூலிக்கவும்', 'Reminder': 'நினைவூட்டல்', 'Send Reminder': 'நினைவூட்டல் அனுப்பவும்',
    /* Reports / money */
    'Sales': 'விற்பனை', 'Expenses': 'செலவுகள்', 'Expense': 'செலவு', 'Loss': 'நஷ்டம்',
    'Income': 'வருமானம்', 'Cash in Hand': 'கையில் உள்ள பணம்', 'Opening Cash': 'தொடக்கப் பணம்',
    'Closing Cash': 'முடிவுப் பணம்', 'Daily Report': 'தினசரி அறிக்கை', 'Z-Report': 'Z-அறிக்கை',
    'Download': 'பதிவிறக்கவும்', 'Download Backup': 'காப்பு நகலைப் பதிவிறக்கவும்',
    'Backup': 'காப்பு நகல்', 'Restore': 'மீட்டமைக்கவும்', 'Export': 'ஏற்றுமதி செய்யவும்',
    'Import': 'இறக்குமதி செய்யவும்', 'Error Log': 'பிழைப் பதிவு',
    /* Common buttons / labels */
    'Save': 'சேமிக்கவும்', 'Save Changes': 'மாற்றங்களைச் சேமிக்கவும்', 'Cancel': 'ரத்து செய்யவும்',
    'Delete': 'நீக்கவும்', 'Edit': 'திருத்தவும்', 'Add': 'சேர்க்கவும்', 'Remove': 'நீக்கவும்',
    'Close': 'மூடவும்', 'Back': 'பின்செல்லவும்', 'Next': 'அடுத்தது', 'Done': 'முடிந்தது',
    'Open': 'திறக்கவும்', 'Show': 'காட்டவும்', 'Hide': 'மறைக்கவும்', 'Start': 'தொடங்கவும்',
    'Stop': 'நிறுத்தவும்', 'Pause': 'இடைநிறுத்தவும்', 'Send': 'அனுப்பவும்', 'Share': 'பகிரவும்',
    'Copy': 'நகலெடுக்கவும்', 'Upload': 'பதிவேற்றவும்', 'Update': 'புதுப்பிக்கவும்',
    'Apply': 'பயன்படுத்தவும்', 'Confirm': 'உறுதிப்படுத்தவும்', 'Verify': 'சரிபார்க்கவும்',
    'Select': 'தேர்ந்தெடுக்கவும்', 'Choose': 'தேர்வு செய்யவும்', 'Filter': 'வடிகட்டவும்',
    'Refresh': 'புதுப்பிக்கவும்', 'Retry': 'மீண்டும் முயற்சிக்கவும்', 'Exit': 'வெளியேறவும்',
    'Yes': 'ஆம்', 'No': 'இல்லை', 'OK': 'சரி', 'Optional': 'விருப்பம்', 'Required': 'கட்டாயம்',
    'Status': 'நிலை', 'Active': 'செயலில் உள்ளது', 'Inactive': 'செயலில் இல்லை',
    'Online': 'ஆன்லைன்', 'Offline': 'ஆஃப்லைன்', 'Sync': 'ஒத்திசைக்கவும்',
    'Loading...': 'ஏற்றுகிறது...', 'Please wait...': 'தயவுசெய்து காத்திருக்கவும்...',
    'No data': 'தகவல் இல்லை', 'No items': 'பொருட்கள் இல்லை', 'No orders yet.': 'இன்னும் ஆர்டர்கள் இல்லை.',
    'No notifications yet.': 'இன்னும் அறிவிப்புகள் இல்லை.', 'No kadan entries.': 'கடன் பதிவுகள் இல்லை.',
    'Success': 'வெற்றி', 'Error': 'பிழை', 'Warning': 'எச்சரிக்கை',
    'Suggestions': 'ஆலோசனைகள்', 'Suggestion': 'ஆலோசனை', 'Report a Problem': 'சிக்கலைத் தெரிவிக்கவும்',
    'Submit Feedback': 'கருத்தை அனுப்பவும்', 'Submit': 'சமர்ப்பிக்கவும்',
    'Type your suggestion or explain the problem...': 'உங்கள் ஆலோசனை அல்லது சிக்கலை எழுதவும்...',
    'Contact details (optional)': 'தொடர்பு விவரங்கள் (விருப்பம்)',
    'Device Name': 'சாதனத்தின் பெயர்', 'Device': 'சாதனம்', 'Devices': 'சாதனங்கள்',
    'Connect': 'இணைக்கவும்', 'Disconnect': 'துண்டிக்கவும்', 'Connect Machine': 'இயந்திரத்தை இணைக்கவும்',
    'Printer': 'அச்சுப்பொறி', 'Camera': 'கேமரா', 'Photo': 'புகைப்படம்', 'Photos': 'புகைப்படங்கள்',
    'Voice': 'குரல்', 'Owner': 'உரிமையாளர்', 'Staff': 'பணியாளர்கள்', 'Cashier': 'காசாளர்',
    'Wholesale': 'மொத்த விற்பனை', 'Dealer': 'வியாபாரி', 'Dealers': 'வியாபாரிகள்',
    'Market': 'சந்தை', 'Wallet': 'பணப்பை', 'Account': 'கணக்கு', 'Terms': 'விதிமுறைகள்',
    'Install App': 'செயலியை நிறுவவும்', 'Get Started': 'தொடங்கவும்',
    /* Emoji / symbol variants seen in UI */
    '✕ Close': '✕ மூடவும்', '✕ Exit': '✕ வெளியேறவும்', '✕ Clear': '✕ அழிக்கவும்',
    '⏸ Hold': '⏸ நிறுத்தி வைக்கவும்', '⏸ Pause': '⏸ இடைநிறுத்தவும்',
    '🧾 Bill Cart': '🧾 பில் கூடை', '🧾 Digital Bill': '🧾 டிஜிட்டல் பில்',
    '✅ Add All to Bill Cart': '✅ அனைத்தையும் பில் கூடையில் சேர்க்கவும்',
    '📦 Stocks': '📦 சரக்குகள்', '🛒 Grocery': '🛒 மளிகை', '🥬 Vegetables': '🥬 காய்கறிகள்',
    '🍎 Fruits': '🍎 பழங்கள்', '🥛 Dairy': '🥛 பால் பொருட்கள்', '🍪 Snacks': '🍪 தின்பண்டங்கள்',
    '📦 General': '📦 பொது', '🟢 Online': '🟢 ஆன்லைன்', '🔔 Beep': '🔔 ஒலி',
    '⬇️ Download Backup': '⬇️ காப்பு நகலைப் பதிவிறக்கவும்', '🐞 Error Log': '🐞 பிழைப் பதிவு',
    'Open →': 'திறக்கவும் →', 'Show ▾': 'காட்டவும் ▾', '+ Add': '+ சேர்க்கவும்', '+ Save': '+ சேமிக்கவும்'
  };

  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, INPUT: 1, CODE: 1, PRE: 1 };
  var USER_DATA_SEL = '#hdrShopName,#topRightUniqueId,#drawerUserIdText,#profId,#drawerShopTitle,' +
    '#royalBannerShopTag,#sessUniqueId,#sessOwnerName,#sessShopName,#sessPlace,#sessPhone,' +
    '#myDealerPostBadge,[data-no-i18n],[contenteditable="true"],' +
    /* hangfix: never walk 1590-card product lists (names are user data) */
    '#simpleAllStocksList,#proStockList,#simpleProductGrid,#fsStocksGridList,#advStockList';
  var origText = new WeakMap();
  var origAttr = new WeakMap();
  var active = false;
  var applying = false;
  var observer = null;
  var timer = 0;

  function lookup(raw) {
    if (!raw) return null;
    var trim = String(raw).replace(/\s+/g, ' ').trim();
    if (!trim || !/[A-Za-z]/.test(trim)) return null;
    if (Object.prototype.hasOwnProperty.call(DICT, trim)) return DICT[trim];
    var noColon = trim.replace(/:$/, '');
    if (DICT[noColon]) return DICT[noColon] + (trim.endsWith(':') ? ':' : '');
    var m = trim.match(/^([^A-Za-z]+)([A-Za-z].*)$/);
    if (m && DICT[m[2]]) return m[1] + DICT[m[2]];
    return null;
  }
  function translateNode(node) {
    var p = node.parentElement;
    if (!p || SKIP_TAGS[p.tagName]) return;
    if (!node.nodeValue || !String(node.nodeValue).trim()) return;
    if (p.closest && p.closest(USER_DATA_SEL)) return;
    var base = origText.has(node) ? origText.get(node)
      : (node._origEnText !== undefined ? node._origEnText : node.nodeValue);
    if (!base || !String(base).trim()) return;
    var out = lookup(base);
    if (out) {
      if (!origText.has(node)) origText.set(node, base);
      var lead = String(base).match(/^\s*/)[0];
      var tail = String(base).match(/\s*$/)[0];
      var next = lead + out + tail;
      if (node.nodeValue !== next) node.nodeValue = next;
    }
  }
  function translateAttrs(root) {
    var els = [];
    if (root.nodeType === 1) {
      if (root.matches && root.matches('[placeholder],[title]')) els.push(root);
      if (root.querySelectorAll) els = els.concat([].slice.call(root.querySelectorAll('[placeholder],[title]')));
    }
    els.forEach(function (el) {
      if (el.closest && el.closest(USER_DATA_SEL)) return;
      ['placeholder', 'title'].forEach(function (attr) {
        var cur = el.getAttribute && el.getAttribute(attr);
        if (!cur) return;
        var store = origAttr.get(el) || {};
        var base = store[attr] !== undefined ? store[attr]
          : (attr === 'placeholder' && el.dataset && el.dataset.origPh ? el.dataset.origPh
            : attr === 'title' && el.dataset && el.dataset.origTitle ? el.dataset.origTitle : cur);
        var out = lookup(base);
        if (out) {
          store[attr] = base; origAttr.set(el, store);
          if (cur !== out) el.setAttribute(attr, out);
        }
      });
    });
  }
  function apply(root) {
    if (!active || applying || !document.body) return;
    applying = true;
    try {
      var scope = root && root.nodeType ? root : document.body;
      if (scope.nodeType === 3) translateNode(scope);
      else {
        var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
        var n; while ((n = walker.nextNode())) translateNode(n);
        translateAttrs(scope);
      }
    } catch (e) { /* never break app for i18n */ }
    applying = false;
  }
  function restore() {
    if (applying || !document.body) return;
    applying = true;
    try {
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      var n;
      while ((n = walker.nextNode())) {
        if (origText.has(n) && n.nodeValue !== origText.get(n)) n.nodeValue = origText.get(n);
      }
      document.querySelectorAll('[placeholder],[title]').forEach(function (el) {
        var store = origAttr.get(el); if (!store) return;
        ['placeholder', 'title'].forEach(function (attr) {
          if (store[attr] !== undefined && el.getAttribute(attr) !== store[attr]) {
            el.setAttribute(attr, store[attr]);
          }
        });
      });
    } catch (e) { }
    applying = false;
  }
  var _pendingRoots = [];
  function schedule(muts) {
    if (!active || applying) return;
    /* Hangfix: translate only newly added subtrees, not full body.
       Own nodeValue writes are characterData (not observed) -> no 2x walk. */
    if (muts) muts.forEach(function (m) {
      m.addedNodes.forEach(function (n) { if (n.nodeType === 1) _pendingRoots.push(n); });
    });
    clearTimeout(timer);
    timer = setTimeout(function () {
      var roots = _pendingRoots; _pendingRoots = [];
      if (!roots.length) return;
      roots = roots.filter(function (r, i) {
        return r.isConnected && !roots.some(function (o, j) { return j !== i && o.contains(r); });
      });
      roots.forEach(function (r) { apply(r); });
    }, 150);
  }
  function setActive(on) {
    active = !!on;
    if (active) {
      apply(document.body);
      if (!observer && window.MutationObserver) {
        observer = new MutationObserver(schedule);
        observer.observe(document.body, { childList: true, subtree: true });
      }
    } else if (observer) {
      observer.disconnect(); observer = null;
    }
  }
  function currentLang() {
    try {
      var sel = document.getElementById('profLangSelect');
      return (window.currentUser && window.currentUser.lang) ||
        localStorage.getItem('vbk_language') || (sel && sel.value) || 'en-IN';
    } catch (e) { return 'en-IN'; }
  }
  function sync(lang) {
    var chosen = lang || currentLang();
    if (chosen === 'ta-IN') setActive(true);
    else {
      var was = active;
      setActive(false);
      if (was && chosen === 'en-IN') restore();
      /* hi/kn: existing engine already retranslated from English originals */
    }
  }

  /* Hook existing language engine: Tamil = authored dictionary on top of
     existing phrase engine, never Google Translate. Others unchanged. */
  if (typeof window.applyStrictAppLanguage === 'function' && !window.applyStrictAppLanguage._vbkTamil) {
    var origStrict = window.applyStrictAppLanguage;
    var wrapped = function (lang) {
      var r = origStrict.apply(this, arguments);
      sync(lang);
      return r;
    };
    wrapped._vbkTamil = true;
    window.applyStrictAppLanguage = wrapped;
  }
  ['profLangSelect', 'vbkCcLanguage'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) ['change', 'input'].forEach(function (ev) {
      el.addEventListener(ev, function () {
        try {
          localStorage.setItem('vbk_language', el.value);
          localStorage.setItem('vbk_language_user_selected', '1');
          if (window.currentUser) {
            currentUser.lang = el.value;
            localStorage.setItem('vbk_language_pref_' + (currentUser.uniqueId || 'guest'), el.value);
          }
        } catch (e) { }
        // Apply immediately on change, like the pre-login selector.
        if (typeof window.applyStrictAppLanguage === 'function') {
          try { window.applyStrictAppLanguage(el.value); } catch (e) { }
        }
        sync(el.value);
      });
    });
  });

  window.vbkTamil = {
    dict: DICT,
    count: Object.keys(DICT).length,
    apply: function () { setActive(true); },
    restore: function () { setActive(false); restore(); },
    sync: sync
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { sync(); });
  } else sync();
  setTimeout(sync, 1500);
})();
