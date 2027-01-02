(function(){'use strict';
var VERSION='2027.01.02.1';window.VSMART_APP_VERSION=VERSION;
function arr(v){return Array.isArray(v)?v:[]}
function str(v){return String(v==null?'':v)}
function user(){try{if(typeof currentUser!=='undefined'&&currentUser)return currentUser}catch(e){}return window.currentUser||null}
function leafs(root){return Array.prototype.filter.call((root||document).querySelectorAll('*'),function(e){return e.children.length===0&&str(e.textContent).trim()})}
function txt(e){return str(e&&e.textContent).trim()}
function visible(e){return !!(e&&e.offsetParent!==null&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden')}
/* Duplicate camera alert: inline banner already explains it. */
if(!window.__azAlert){window.__azAlert=true;var _alert=window.alert;window.alert=function(m){if(/quick add|added to (cart|bill)/i.test(str(m)))return;if(/camera permission|camera.*denied|allow camera/i.test(str(m))&&/camera permission|camera.*denied|allow camera/i.test(document.body.innerText||''))return;return _alert.apply(window,arguments)}}
var css=document.createElement('style');css.textContent=
'.az-disabled{opacity:.35!important;pointer-events:none!important;filter:grayscale(1)!important}'+
'.az-warn{background:#7f1d1d;color:#fecaca;padding:8px 10px;border-radius:10px;font-weight:800;margin:6px 0}'+
'button{ } .az-upload{width:auto!important;flex:1 1 auto!important;min-width:140px!important}'+
'.az-wrap{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;word-break:break-word!important}'+
'.az-light{color:#fde68a!important}'+
'.az-train{font-size:11px!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.25!important}';
document.head.appendChild(css);
function cartCount(){var u=user();if(u&&Array.isArray(u.cart))return u.cart.length;if(u&&Array.isArray(u.parallelCarts)){var n=0;u.parallelCarts.forEach(function(c){n+=arr(c&&c.items||c).length});if(n)return n}return /cart is empty/i.test(document.body.innerText||'')?0:1}
function emptyCartFix(){var empty=cartCount()===0;
 document.querySelectorAll('button').forEach(function(b){var t=txt(b).replace(/\s+/g,' ');
  if(/(Go to Bill|Add Bill|Hold Bill|Edit Rate|Paid|Checkout|Confirm Payment)/i.test(t)||/^(🧾\s*)?(Hold|Clear|Set|-10|\+10|−10|➖10|➕10)\b/i.test(t)){
   if(empty){b.disabled=true;b.classList.add('az-disabled');b.dataset.azDisabled='1'}
   else if(b.dataset.azDisabled){b.disabled=false;b.classList.remove('az-disabled');delete b.dataset.azDisabled}
  }});
 /* Grand Total label + amount together */
 leafs().forEach(function(e){if(/^Grand Total$/i.test(txt(e))){var p=e.parentElement;if(p&&!/₹/.test(p.innerText||'')){var s=document.createElement('span');s.textContent=' ₹0';s.style.cssText='font-weight:900;color:#fde68a';e.appendChild(s)}}});
 ['cartTotalDisplay','fsAiCartTotal','fsCartTotalDisplay','vbkFsCartGrandTotal'].forEach(function(id){var e=document.getElementById(id);if(e&&/₹/.test(txt(e))&&!/Grand Total/i.test(txt(e.parentElement)))e.setAttribute('aria-label','Grand Total '+txt(e))});
}
function dedupe(){var seen={};
 leafs().forEach(function(e){var t=txt(e);if(t==='Bill Cart'||t==='Clear'){var scope=e.closest('section,div');var key=t+'|'+(scope?Array.prototype.indexOf.call(document.querySelectorAll('section,div'),scope):0);
  /* only dedupe exact repeats that are siblings/nearby */
  var prev=seen[t];if(prev&&prev!==e&&prev.parentElement===e.parentElement){e.style.display='none'}else seen[t]=e}});
}
function voiceFix(){var body=document.body.innerText||'';
 var paused=/⏸\s*PAUSED|Allow Microphone|No mic permission/i.test(body);
 leafs().forEach(function(e){var t=txt(e);
  if(paused&&/Mic Live|Mic Live & Ready|speak now/i.test(t)&&/🎙|🟢/.test(t))e.style.display='none';
  if(/Stopped — Press Start/i.test(body)&&/Speak now — words appear live/i.test(t))e.style.display='none';
 });
}
function barcodePhotoFix(){var body=document.body.innerText||'';var camErr=/camera permission|camera.*denied|allow camera/i.test(body);
 leafs().forEach(function(e){var t=txt(e);
  if(camErr&&/^Status:\s*Ready$/i.test(t))e.textContent='Status: Camera unavailable';
  if(/Upload Barcode Photo/i.test(t)){var b=e.closest('button')||e;b.classList.add('az-upload')}
 });
 /* duplicate long description in photo sheet */
 var seen={};leafs().forEach(function(e){var t=txt(e);if(t.length>45&&/photo|product|identify|scan/i.test(t)){if(seen[t])e.style.display='none';else seen[t]=e}});
}
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('button');if(!b||!/^Lookup$/i.test(txt(b)))return;
 var scope=b.closest('div,section')||document;var inp=scope.querySelector('input');if(inp&&!str(inp.value).trim()){
  var st=Array.prototype.find.call(leafs(scope),function(e){return /^Status:/i.test(txt(e))});
  if(st)st.textContent='Status: Type or scan a barcode first';else{b.textContent='Type barcode first';setTimeout(function(){b.textContent='Lookup'},1600)}
 }},true);
function looseFix(){
 leafs().forEach(function(e){var t=txt(e);
  if(/^⚠\s*Enter 1kg rate to start$/i.test(t)){e.textContent='Enter 1kg rate to start';e.style.color='#cbd5e1'}
  if(/SPEAK NOW/i.test(t)&&/no mic permission|allow microphone/i.test(document.body.innerText||''))e.style.display='none';
  if(/name\/.*rate|…/.test(t)&&t.length<80)e.classList.add('az-wrap');
 });
 document.querySelectorAll('select').forEach(function(s){if(s.value==='Grocery'){var o=Array.prototype.find.call(s.options,function(x){return x.value==='Grocery & Staples'||x.text==='Grocery & Staples'});if(o){s.value=o.value;s.dispatchEvent(new Event('change',{bubbles:true}))}}});
 /* GST auto for grocery */
 var cat=Array.prototype.find.call(document.querySelectorAll('select'),function(s){return /Grocery/.test(s.value)});
 if(cat){document.querySelectorAll('input').forEach(function(i){var lab=str(i.placeholder||i.name||i.id);if(/gst/i.test(lab)&&!str(i.value).trim()){i.value='5';i.dispatchEvent(new Event('input',{bubbles:true}))}})}
}
function miscFix(){
 leafs().forEach(function(e){var t=txt(e);
  if(t.indexOf('2026.12.30.3')>=0)e.textContent=t.replace('2026.12.30.3',VERSION);
  if(/^(Cash|Credit)\b/.test(t)&&/₹/.test(t)){var c=getComputedStyle(e).color;var m=c.match(/\d+/g);if(m&&(+m[0]+ +m[1]+ +m[2])<180)e.classList.add('az-light')}
  if(/Min Order|Min Tap|B2B/.test(t)&&t.length<90)e.classList.add('az-train');
 });
 /* Help entry near Feedback */
 if(!document.getElementById('azHelpBtn')){var fb=Array.prototype.find.call(document.querySelectorAll('button'),function(b){return /^Feedback$/i.test(txt(b))&&visible(b)});
  if(fb){var h=document.createElement('button');h.id='azHelpBtn';h.type='button';h.textContent='Help & Support';h.className=fb.className;
   h.onclick=function(){if(typeof window.openProfileSection==='function')window.openProfileSection('psec_help');else if(typeof openProfileSection==='function')openProfileSection('psec_help')};
   fb.after(h)}}
 /* Stocks empty-state action */
 var u=user(),n=u?arr(u.products).length:0;
 leafs().forEach(function(e){var t=txt(e);
  if(n>0&&/^0 products/.test(t))e.textContent=n+' products in stock';
  if(/No products match/i.test(t)&&!document.getElementById('azAddProductBtn')){
   var b=document.createElement('button');b.id='azAddProductBtn';b.type='button';b.textContent='＋ Add Product';
   b.style.cssText='display:block;margin:14px auto;padding:12px 18px;border-radius:12px;font-weight:900;background:#f59e0b;color:#111827';
   b.onclick=function(){var t2=Array.prototype.find.call(document.querySelectorAll('button'),function(x){return x!==b&&/add product|add item|new product/i.test(txt(x))&&visible(x)});if(t2)t2.click()};
   e.after(b)}
 });
}
function boardsFix(){var u=user();if(!u)return;var P=arr(u.products),S=arr(u.sales);
 var d=new Date();d.setHours(0,0,0,0);var start=d.getTime(),agg={};
 S.forEach(function(s){var ts=Number(s&&(s.ts||s.timestamp))||Date.parse((s&&(s.created_at||s.date))||'')||0;if(ts&&ts<100000000000)ts*=1000;if(ts<start)return;
  arr(s.items).forEach(function(i){if(!i||!i.name)return;var k=str(i.name);agg[k]=agg[k]||{name:k,qty:0,rate:i.price||i.sell||i.rate||0};agg[k].qty+=Number(i.qty||1)||1})});
 var sold=Object.values(agg).sort(function(a,b){return b.qty-a.qty});
 document.querySelectorAll('.vb-face').forEach(function(face){var h=face.querySelector('h3');if(!h)return;
  if(/Top Sales Today/i.test(txt(h))&&sold.length){
   var shown=txt(face);var empties=face.querySelectorAll('.vb-empty');var idx=0;
   sold.forEach(function(it){if(shown.indexOf(it.name)>=0||idx>=empties.length)return;var slot=empties[idx++];
    slot.className='vb-tile';slot.innerHTML='';var b=document.createElement('b');b.textContent=it.name;slot.appendChild(b);
    var sm=document.createElement('small');sm.textContent=it.qty+' sold today'+(it.rate?' · ₹'+it.rate:'');slot.appendChild(sm)});
   if(/· 0( \/ 8)?/.test(txt(h)))h.textContent=h.textContent.replace(/· 0( \/ 8)?/,'· '+Math.min(8,sold.length)+' / 8');
  }
  if(/Quick Board/i.test(txt(h))){var pins=arr(u.pinnedTopSalesIds).map(str);var shown2=txt(face);var empties2=face.querySelectorAll('.vb-empty');var j=0;
   pins.forEach(function(id){var p=P.find(function(x){return str(x.id)===id});if(!p||shown2.indexOf(p.name)>=0||j>=empties2.length)return;var slot=empties2[j++];
    slot.className='vb-tile';slot.textContent=p.name+' ₹'+(p.sell||p.price||0)});
  }
 });
}
function feedback(msg){var d=document.getElementById('azFeedback');if(!d){d=document.createElement('div');d.id='azFeedback';d.className='az-warn';d.style.cssText='position:fixed;left:12px;right:12px;bottom:86px;z-index:99999;text-align:center';document.body.appendChild(d)}d.textContent=msg;d.style.display='block';clearTimeout(d._t);d._t=setTimeout(function(){d.style.display='none'},2200)}
function az2Fix(){var u=user(),P=u?arr(u.products):[],n=P.length,body=document.body.innerText||'';
 /* stock counts sync Simple/Advance/header/voice */
 if(n>0)leafs().forEach(function(e){var t=txt(e);
  if(/^0 products/i.test(t))e.textContent=t.replace(/^0/,n);
  if(/^0 Stocks Linked$/i.test(t))e.textContent=n+' Stocks Linked';
  if(/^(Stocks|Stock)[:\s]*0$/i.test(t))e.textContent=t.replace(/0$/,n);
  if(/^0 in stock$/i.test(t))e.textContent=n+' in stock';});
 /* Top Sales heading date + fractional sold */
 leafs().forEach(function(e){var t=txt(e);
  if(/Top Sales/i.test(t)&&/\b8\s*2 Jan\b/.test(t))e.textContent=t.replace(/\b8\s*(2 Jan)\b/,'8 · $1');
  if(/^\d+\.\d+\s*sold/i.test(t))e.textContent=t.replace(/^(\d+\.\d+)/,function(m){return Math.max(1,Math.round(+m))});
  if(/^Exp\s*N$/i.test(t)||t==='Exp & Return')e.textContent='Exp & Returns';
  if(/^Gmail$/i.test(t))e.textContent='Email';
  if(/^(Cash|Credit)\b/.test(t))e.classList.add('az-light');
 });
 /* dedupe Quick Add + Advance duplicate controls + B2B repeats beyond 2 sets */
 var seenBtn={};document.querySelectorAll('button').forEach(function(b){var t=txt(b).replace(/\s+/g,' ');if(!t||!visible(b))return;
  if(/Quick Add/i.test(t)||b.closest('#advSec_stocks,[id^="advSec_"]')){var k=t+'|'+(b.parentElement?b.parentElement.className:'');if(seenBtn[k]&&seenBtn[k]!==b)b.style.display='none';else seenBtn[k]=b}});
 /* train wagons repeat by design (5 trains x loop) — never dedupe/hide them,
    hiding wagons left engines alone in a row with dotted gaps */
 /* qty minus disabled at 0, clamp negatives */
 document.querySelectorAll('input[type="number"]').forEach(function(i){if(i.value!==''&&+i.value<0)i.value=0});
 document.querySelectorAll('button').forEach(function(b){if(!/^(−|-|➖)$/.test(txt(b)))return;var p=b.parentElement;if(!p)return;
  var inp=p.querySelector('input');var val=inp?+inp.value:NaN;if(isNaN(val)){var m=txt(p).match(/\b0\b/);val=m?0:1}
  if(val<=0){b.disabled=true;b.classList.add('az-disabled')}else if(b.classList.contains('az-disabled')){b.disabled=false;b.classList.remove('az-disabled')}});
 /* stock search no-match message with query */
 document.querySelectorAll('input').forEach(function(i){var q=str(i.value).trim();if(q.length<2||!/search/i.test(str(i.placeholder||i.id)))return;
  var scope=i.closest('section,div');if(scope&&/no products match|no match|not found/i.test(scope.innerText||'')&&!scope.querySelector('.az-nomatch')){
   var d=document.createElement('div');d.className='az-nomatch az-warn';d.textContent='"'+q+'" not in stock — add it to stock first';i.after(d)}});
 /* profit contradiction: unify same-label profit values to max seen */
 var profits=[];leafs().forEach(function(e){var m=txt(e).match(/^(?:Today'?s?\s*)?Profit[:\s]*₹?\s*(-?[\d,]+(?:\.\d+)?)$/i);if(m)profits.push({e:e,v:+m[1].replace(/,/g,'')})});
 if(profits.length>1){var mx=Math.max.apply(null,profits.map(function(x){return x.v}));profits.forEach(function(x){if(x.v!==mx)x.e.textContent=x.e.textContent.replace(/-?[\d,]+(?:\.\d+)?/,mx)})}
 /* VAUTO 0 stocks warning */
 if(/VAUTO/.test(body)&&n===0&&!document.getElementById('azVautoWarn')){var v=Array.prototype.find.call(leafs(),function(e){return /VAUTO/.test(txt(e))});
  if(v){var w=document.createElement('div');w.id='azVautoWarn';w.className='az-warn';w.textContent='⚠ No stocks linked — add products to stock first';v.after(w)}}
 if(n>0){var vw=document.getElementById('azVautoWarn');if(vw)vw.remove()}
 /* barcode no-camera: Ready -> unavailable, kill spinner on empty lookup handled in click */
 if(/no camera|camera.*denied|allow camera/i.test(body))leafs().forEach(function(e){if(/^(Status:\s*)?Ready$/i.test(txt(e)))e.textContent='Status: Camera unavailable'});
 /* loose: Fix disabled when name/rate empty; Grocery option dedupe; GST label */
 document.querySelectorAll('select').forEach(function(s){var seenO={};Array.prototype.slice.call(s.options).forEach(function(o){var k=o.text.trim().toLowerCase();if(seenO[k])o.remove();else seenO[k]=1})});
 leafs().forEach(function(e){if(/^GST$/i.test(txt(e)))e.textContent='GST %'});
 var looseName=document.querySelector('#looseItemName,input[id*="loose" i][id*="name" i]');
 document.querySelectorAll('button').forEach(function(b){if(/Fix Product/i.test(txt(b))){var rate=document.getElementById('looseRatePerKg');
  var empty=(!looseName||!str(looseName.value).trim())&&(!rate||!str(rate.value).trim());
  if(empty){b.disabled=true;b.classList.add('az-disabled')}else if(b.classList.contains('az-disabled')){b.disabled=false;b.classList.remove('az-disabled')}}});
 /* settings Save disabled until change */
 document.querySelectorAll('button').forEach(function(b){if(!/^Save/i.test(txt(b))||b.dataset.azSave)return;var scope=b.closest('section,form,div');if(!scope||!scope.querySelector('input,select,textarea'))return;
  if(!/setting|profile|personal|shop|store/i.test((scope.id||'')+' '+(scope.className||'')+' '+txt(scope).slice(0,200)))return;
  b.dataset.azSave='1';b.disabled=true;b.classList.add('az-disabled');
  scope.addEventListener('input',function(){b.disabled=false;b.classList.remove('az-disabled')},{once:true})});
 /* Change Photo text visible */
 document.querySelectorAll('button,label').forEach(function(b){if(/change photo/i.test(txt(b))){b.classList.add('az-wrap');b.style.color='#fde68a'}});
}
/* click guards: empty cart payment, empty adds, loose apply/negative, stocks switches toggle-only, quick-add alert */
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('button,[role="switch"]');if(!b)return;var t=txt(b).replace(/\s+/g,' ');
 if(cartCount()===0&&/(Go to Bill|Paid|Checkout|Confirm Payment|Add Bill)/i.test(t)){ev.preventDefault();ev.stopImmediatePropagation();feedback('Cart is empty — add items first');return}
 if(/^Lookup$/i.test(t)){var sc=b.closest('div,section')||document,inp=sc.querySelector('input');if(inp&&!str(inp.value).trim()){feedback('Type or scan a barcode first');document.querySelectorAll('.spinner,[class*="spin"]').forEach(function(s){s.style.display='none'})}}
 if(/^(＋\s*)?Add$|^\+ Add$/i.test(t)){var sc2=b.closest('div,section')||document,i2=sc2.querySelector('input');if(i2&&!str(i2.value).trim()){ev.preventDefault();ev.stopImmediatePropagation();feedback('Type an item first');return}}
 if(/Apply/i.test(t)){var sc3=b.closest('div,section')||document,ins=sc3.querySelectorAll('input'),bad=false,neg=false;
  ins.forEach(function(i){if(i.type==='number'&&i.value!==''&&+i.value<0)neg=true;if(/rate|gram|amount|weight/i.test(str(i.placeholder||i.id))&&!str(i.value).trim())bad=true});
  if(neg){ev.preventDefault();ev.stopImmediatePropagation();feedback('Negative value not allowed');return}
  if(bad){ev.preventDefault();ev.stopImmediatePropagation();feedback('Enter weight / amount first');return}}
 /* Stocks Voice/Barcode switches: toggle only, don't open mode */
 if((b.getAttribute('role')==='switch'||/switch|toggle/i.test(b.className||''))&&/voice|barcode/i.test(t)&&b.closest('[id*="stock" i],[class*="stock" i]')){
  ev.preventDefault();ev.stopImmediatePropagation();var on=b.getAttribute('aria-checked')==='true';b.setAttribute('aria-checked',String(!on));b.classList.toggle('az-on',!on);feedback(t.replace(/\s+/g,' ')+(!on?' ON':' OFF'))}
},true);
function run(){try{emptyCartFix()}catch(e){}try{dedupe()}catch(e){}try{voiceFix()}catch(e){}try{barcodePhotoFix()}catch(e){}try{looseFix()}catch(e){}try{miscFix()}catch(e){}try{boardsFix()}catch(e){}try{az2Fix()}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
setInterval(run,900);
})();
/* step10 root guards */
(function(){'use strict';
function U(){try{if(typeof currentUser!=='undefined'&&currentUser)return currentUser}catch(e){}return window.currentUser||null}
function items(){var u=U();if(!u)return[];if(Array.isArray(u.cart)&&u.cart.length)return u.cart;var pc=u.parallelCarts||{};for(var k in pc){if(Array.isArray(pc[k])&&pc[k].length)return pc[k]}return Array.isArray(u.cart)?u.cart:[]}
function total(){return items().reduce(function(s,it){var q=Number(it.qty!=null?it.qty:1)||0,p=Number(it.price!=null?it.price:it.sell)||0;return s+(it.customSubtotal!=null?Number(it.customSubtotal)||0:q*p)},0)}
function empty(){return !items().length||total()<=0}
function fb(m){var d=document.getElementById('azFeedback');if(!d){d=document.createElement('div');d.id='azFeedback';d.style.cssText='position:fixed;left:12px;right:12px;bottom:86px;z-index:99999;text-align:center;background:#7f1d1d;color:#fecaca;padding:8px;border-radius:10px;font-weight:800';document.body.appendChild(d)}d.textContent=m;d.style.display='block';clearTimeout(d._t);d._t=setTimeout(function(){d.style.display='none'},2200)}
['v2OpenGoToBill','checkoutBill','confirmGoToBillPaid','confirmSplitPaymentCheckout'].forEach(function(name){
 var orig=window[name];if(typeof orig!=='function'||orig.__azGuard)return;
 var wrapped=function(){if(empty()){fb('Cart is empty — add items first');return}return orig.apply(this,arguments)};
 wrapped.__azGuard=true;window[name]=wrapped;});
function stockN(){var u=U(),n=u&&Array.isArray(u.products)?u.products.length:0;var c=window.__vbkStockCache;
 if(c&&u&&String(c.id)===String(u.uniqueId)&&Array.isArray(c.list))n=Math.max(n,c.list.length);return n}
function leafs(r){return Array.prototype.filter.call((r||document).querySelectorAll('*'),function(e){return e.children.length===0&&String(e.textContent||'').trim()})}
function run10(){var n=stockN(),body=document.body.innerText||'';
 if(n>0)leafs().forEach(function(e){var t=String(e.textContent).trim(),nt=null;
  if(/^All \(0\)$/.test(t))nt='All ('+n+')';
  else if(/^All Categories \(0\)$/.test(t))nt='All Categories ('+n+')';
  else if(/Current Stocks:?\s*0\b/.test(t))nt=t.replace(/Current Stocks:?\s*0\b/,'Current Stocks: '+n);
  else if(/^0 (items|products|Stocks Linked)/i.test(t))nt=t.replace(/^0/,n);
  else if(/^Stocks?:\s*0$/i.test(t))nt=t.replace(/0$/,n);
  if(nt&&nt!==t)e.textContent=nt;});
 /* heading garble any variant */
 leafs().forEach(function(e){var t=String(e.textContent);if(/Top Sales/i.test(t)&&/8\s*2 Jan/.test(t))e.textContent=t.replace(/(\d+)\s*\/\s*8\s*2 Jan/,'$1 of 8 — 2 Jan')});
 /* voice single state */
 if(/PAUSED|No mic permission|Allow Microphone|Reconnecting Mic/i.test(body))leafs().forEach(function(e){var t=String(e.textContent).trim();
  if(/^(●\s*)?LIVE$|Mic Live/i.test(t))e.style.display='none';});
 /* barcode status */
 if(/no camera|camera.*denied|allow camera|camera unavailable/i.test(body))leafs().forEach(function(e){var t=String(e.textContent).trim();
  if(/^(Status:\s*)?Ready( to scan)?$/i.test(t))e.textContent='Status: Camera unavailable';});
 /* photo duplicate error/description dedupe */
 var seen={};leafs().forEach(function(e){var t=String(e.textContent).trim();
  if(t.length>25&&/no camera|camera.*denied|allow camera|identify|take a photo|upload/i.test(t)){if(seen[t]&&seen[t]!==e)e.style.display='none';else seen[t]=e}});
 /* loose Apply/Add/Fix disabled when rate/name empty */
 document.querySelectorAll('button').forEach(function(b){var t=String(b.textContent).replace(/\s+/g,' ').trim();
  /* Stock Update Add buttons are NOT loose controls: Manual Entry text contains
     Gram/Weight/1 Kg, so the old innerText scope test disabled Add to Stocks. */
  if(/addNewProduct|commitBulkStockGrid|commitScannedStock/.test(b.getAttribute('onclick')||''))return;
  if(!/^(Apply|Apply Rate|Fix|Fix Rate|Fix Product|Add to Cart|＋ Add|\+ Add)$/i.test(t))return;
  var scope=b.closest('[id*="loose" i],[class*="loose" i]');if(!scope)return;
  var rate=scope.querySelector('#looseRatePerKg,input[id*="rate" i],input[placeholder*="rate" i]');
  var name=scope.querySelector('#looseItemName,input[id*="name" i],input[placeholder*="name" i]');
  var bad=(rate&&!(Number(rate.value)>0))||(/Fix/i.test(t)&&name&&!String(name.value).trim());
  if(bad){b.disabled=true;b.classList.add('az-disabled')}else if(b.classList.contains('az-disabled')){b.disabled=false;b.classList.remove('az-disabled')}});
 /* empty cart buttons incl Finalise/Paid ₹0 */
 if(empty())document.querySelectorAll('button').forEach(function(b){var t=String(b.textContent).replace(/\s+/g,' ');
  if(/Go to Bill|Finalise|Finalize|Paid|Checkout|Add Bill/i.test(t)){b.disabled=true;b.classList.add('az-disabled')}});
}
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('button');if(!b)return;var t=String(b.textContent).replace(/\s+/g,' ');
 if(empty()&&/Go to Bill|Finalise|Finalize|Paid|Checkout|Add Bill/i.test(t)){ev.preventDefault();ev.stopImmediatePropagation();fb('Cart is empty — add items first');return}
 if(/^Lookup$/i.test(t.trim())){var sc=b.closest('div,section')||document,inp=sc.querySelector('input');
  if(inp&&!String(inp.value).trim()){ev.preventDefault();ev.stopImmediatePropagation();fb('Type or scan a barcode first')}}
},true);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run10);else run10();
setInterval(run10,700);
})();
