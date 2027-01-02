/* Step19: unknown barcode -> number + Add beside it; Add -> name+rate -> stock+cart */
(function(){'use strict';if(window.__vbkBcAdd)return;window.__vbkBcAdd=true;
var css='.vbk-bca{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:100003;max-width:520px;margin:0 auto;background:#0b101e;border:2px solid #fbbf24;border-radius:18px;padding:12px;color:#fff7db;font-family:system-ui,sans-serif;box-shadow:0 22px 55px rgba(0,0,0,.7);box-sizing:border-box}'
+'.vbk-bca-top{display:flex;align-items:center;gap:10px}.vbk-bca-code{flex:1;min-width:0;font-family:ui-monospace,monospace;font-size:15px;font-weight:900;color:#fcd34d;word-break:break-all}'
+'.vbk-bca-add{flex:0 0 auto;border:0;border-radius:13px;padding:13px 22px;background:linear-gradient(135deg,#34d399,#10b981);color:#04150e;font:1000 15px system-ui;cursor:pointer;min-height:48px}'
+'.vbk-bca-x{flex:0 0 auto;width:40px;height:48px;border:0;border-radius:12px;background:rgba(255,255,255,.1);color:#fff;font-weight:1000;cursor:pointer}'
+'.vbk-bca-msg{font-size:12.5px;font-weight:800;color:#fde68a;margin:8px 0 2px}'
+'.vbk-bca label{display:block;font-size:11px;font-weight:900;color:#e5c168;margin:10px 0 4px}'
+'.vbk-bca input{width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1.5px solid rgba(229,193,104,.45);background:#05070d;color:#fff;font-size:16px;font-weight:700;outline:none}'
+'.vbk-bca input.err{border-color:#f43f5e}.vbk-bca-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:9px}'
+'.vbk-bca-save{width:100%;margin-top:13px;border:0;border-radius:14px;padding:14px;background:linear-gradient(135deg,#fff1be,#e5c168);color:#06090e;font:1000 15px system-ui;cursor:pointer;min-height:50px}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
function user(){return window.currentUser||null}
function norm(s){return String(s||'').replace(/[^0-9A-Za-z]/g,'').toLowerCase()}
function find(code){var u=user();if(!u||!Array.isArray(u.products))return null;var c=norm(code),n=c.replace(/^0+/,'');
 return u.products.find(function(p){if(!p)return false;var f=[p.barcode,p.serialNo];
  for(var i=0;i<f.length;i++){if(f[i]==null)continue;var parts=String(f[i]).split(/[\s,;]+/);
   for(var j=0;j<parts.length;j++){var b=norm(parts[j]);if(b&&(b===c||b.replace(/^0+/,'')===n))return true}}
  return norm(p.name)===c})||null}
var el=null,code='';
function hide(){if(el){el.remove();el=null}}
function save(name,rate,qty){var u=user();if(!u)return;u.products=Array.isArray(u.products)?u.products:[];
 var prod={name:name,barcode:code,unit:'pcs',buy:0,sell:rate,stock:qty,expiry:'',entryDate:new Date().toISOString(),updatedAt:new Date().toISOString(),
  image:(typeof window.generateProductAutoImage==='function')?window.generateProductAutoImage(name):''};
 prod.id=(typeof window.vbkStableProductId==='function')?window.vbkStableProductId(prod):('bc-'+norm(code));
 var ex=u.products.find(function(p){return String(p.id)===String(prod.id)});
 if(ex){ex.barcode=code;ex.sell=rate;prod=ex}else u.products.push(prod);
 if(typeof window.vbkClearTombstoneForProduct==='function')try{window.vbkClearTombstoneForProduct(prod)}catch(_){}
 if(typeof window.saveUser==='function')window.saveUser();
 if(typeof window.vbkUpsertProductsDirect==='function')try{window.vbkUpsertProductsDirect([prod])}catch(_){}
 try{window.dispatchEvent(new Event('vbk:products-updated'))}catch(_){}
 if(typeof window.addToCart==='function')window.addToCart(prod.id,qty);
 else if(typeof window.renderAll==='function')window.renderAll();}
function show(c){hide();code=String(c||'').trim();if(!code)return;
 el=document.createElement('div');el.className='vbk-bca';el.setAttribute('role','dialog');
 var top=document.createElement('div');top.className='vbk-bca-top';
 var codeEl=document.createElement('div');codeEl.className='vbk-bca-code';codeEl.textContent='▦ '+code;
 var add=document.createElement('button');add.type='button';add.className='vbk-bca-add';add.textContent='＋ Add';
 var x=document.createElement('button');x.type='button';x.className='vbk-bca-x';x.textContent='✕';x.onclick=hide;
 top.appendChild(codeEl);top.appendChild(add);top.appendChild(x);
 var msg=document.createElement('div');msg.className='vbk-bca-msg';msg.textContent='⚠️ Not in stock — Add press panna name + rate kekum';
 el.appendChild(top);el.appendChild(msg);
 add.onclick=function(){add.remove();msg.textContent='Name + rate podunga 👇';
  var nl=document.createElement('label');nl.textContent='Product Name';
  var ni=document.createElement('input');ni.type='text';ni.placeholder='e.g. Tata Tea 250g';ni.autocomplete='off';
  var row=document.createElement('div');row.className='vbk-bca-row';
  var rw=document.createElement('div'),rl=document.createElement('label');rl.textContent='Rate ₹';
  var ri=document.createElement('input');ri.type='number';ri.inputMode='decimal';ri.min='0';ri.placeholder='50';
  rw.appendChild(rl);rw.appendChild(ri);
  var qw=document.createElement('div'),ql=document.createElement('label');ql.textContent='Qty';
  var qi=document.createElement('input');qi.type='number';qi.inputMode='numeric';qi.min='1';qi.value='1';
  qw.appendChild(ql);qw.appendChild(qi);row.appendChild(rw);row.appendChild(qw);
  var sv=document.createElement('button');sv.type='button';sv.className='vbk-bca-save';sv.textContent='💾 Save to Stock + Add to Cart';
  sv.onclick=function(){var name=ni.value.trim(),rate=Number(ri.value),qty=Math.max(1,Math.round(Number(qi.value)||1));
   ni.classList.toggle('err',!name);ri.classList.toggle('err',!(rate>0));
   if(!name){ni.focus();return}if(!(rate>0)){ri.focus();return}
   save(name,rate,qty);hide();};
  el.appendChild(nl);el.appendChild(ni);el.appendChild(row);el.appendChild(sv);
  setTimeout(function(){try{ni.focus()}catch(_){}},150);};
 document.body.appendChild(el);}
function hook(){var orig=window.handleScannedBarcodeValue;
 if(typeof orig!=='function'||orig.__vbkBca)return typeof orig==='function';
 var wrapped=async function(raw){var c=String(raw||'').trim();
  var target=(typeof vbkBarcodeTargetInputId!=='undefined'&&vbkBarcodeTargetInputId);
  var r=orig.apply(this,arguments);try{await r}catch(_){}
  if(c&&!target&&user()&&!find(c))setTimeout(function(){if(!find(c))show(c)},300);
  else if(c&&find(c))hide();
  return r};
 wrapped.__vbkBca=true;window.handleScannedBarcodeValue=wrapped;return true}
hook();setInterval(hook,1000);
window.vbkBarcodeAddShow=show;
})();
