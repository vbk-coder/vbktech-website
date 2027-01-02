(function(){'use strict';
var VERSION='2027.01.02.1';window.VSMART_APP_VERSION=VERSION;
function arr(v){return Array.isArray(v)?v:[]}
function str(v){return String(v==null?'':v)}
function user(){try{if(typeof currentUser!=='undefined'&&currentUser)return currentUser}catch(e){}return window.currentUser||null}
function leafs(root){return Array.prototype.filter.call((root||document).querySelectorAll('*'),function(e){return e.children.length===0&&str(e.textContent).trim()})}
function txt(e){return str(e&&e.textContent).trim()}
function visible(e){return !!(e&&e.offsetParent!==null&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden')}
/* Duplicate camera alert: inline banner already explains it. */
if(!window.__azAlert){window.__azAlert=true;var _alert=window.alert;window.alert=function(m){if(/camera permission|camera.*denied|allow camera/i.test(str(m))&&/camera permission|camera.*denied|allow camera/i.test(document.body.innerText||''))return;return _alert.apply(window,arguments)}}
var css=document.createElement('style');css.textContent=
'.az-disabled{opacity:.45!important;pointer-events:none!important}'+
'button{ } .az-upload{width:auto!important;flex:1 1 auto!important;min-width:140px!important}'+
'.az-wrap{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;word-break:break-word!important}'+
'.az-light{color:#fde68a!important}'+
'.az-train{font-size:11px!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.25!important}';
document.head.appendChild(css);
function cartCount(){var u=user();if(u&&Array.isArray(u.cart))return u.cart.length;if(u&&Array.isArray(u.parallelCarts)){var n=0;u.parallelCarts.forEach(function(c){n+=arr(c&&c.items||c).length});if(n)return n}return /cart is empty/i.test(document.body.innerText||'')?0:1}
function emptyCartFix(){var empty=cartCount()===0;
 document.querySelectorAll('button').forEach(function(b){var t=txt(b).replace(/\s+/g,' ');
  if(/^(🧾\s*)?(Go to Bill|Add Bill|Hold|Clear|Edit Rate|Set|Paid( ₹.*)?|-10|\+10|−10)$/i.test(t)||/^Paid ₹/i.test(t)){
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
function run(){try{emptyCartFix()}catch(e){}try{dedupe()}catch(e){}try{voiceFix()}catch(e){}try{barcodePhotoFix()}catch(e){}try{looseFix()}catch(e){}try{miscFix()}catch(e){}try{boardsFix()}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
setInterval(run,900);
})();
