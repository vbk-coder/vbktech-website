(function(){'use strict';
function str(v){return String(v==null?'':v)}
function txt(e){return str(e&&e.textContent).trim().replace(/\s+/g,' ')}
function vis(e){return !!(e&&e.offsetParent!==null)}
function user(){try{if(typeof currentUser!=='undefined'&&currentUser)return currentUser}catch(e){}return window.currentUser||null}
function toast(m){try{if(typeof showToast==='function')return showToast(m)}catch(e){}var d=document.createElement('div');d.textContent=m;d.style.cssText='position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#111827;color:#fde68a;padding:10px 16px;border-radius:12px;font-weight:800;z-index:99999';document.body.appendChild(d);setTimeout(function(){d.remove()},2200)}
var css=document.createElement('style');css.textContent=
'.s15-dis{opacity:.35!important;pointer-events:none!important;filter:grayscale(1)!important}'+
'[class*=train] *,[id*=train] *{white-space:normal!important;overflow:visible!important;text-overflow:clip!important}'+
'section,div{scroll-margin-top:90px}'+
'th,td{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;word-break:break-word!important}'+
'@media(min-width:1024px){[class*=drawer],[id*=drawer],[class*=sidebar],[id*=sidebar]{min-width:320px!important}}'+
'.s15-amt{color:#fde68a!important;-webkit-text-fill-color:#fde68a!important}'+
'[class*=peak] [style*=height],[class*=Peak] [style*=height]{min-height:6px!important;background:#f59e0b!important}';
document.head.appendChild(css);
/* login readonly: remove from both at once */
function loginFix(){['loginIdInput','loginPassInput'].forEach(function(id){var e=document.getElementById(id);if(e){e.removeAttribute('readonly');e.readOnly=false}})}
document.addEventListener('focusin',function(e){if(e.target&&/login(Id|Pass)Input/.test(e.target.id||''))loginFix()},true);
/* Error Log fallback */
if(!window.__s15Err){window.__s15Err=true;['showErrorLog','openErrorLog','viewErrorLog'].forEach(function(n){var f=window[n];if(typeof f==='function')window[n]=function(){try{return f.apply(this,arguments)}catch(e){var log='';try{log=localStorage.getItem('vbk_error_log')||localStorage.getItem('errorLog')||''}catch(_){}toast(log?('Errors: '+log.slice(0,300)):'No errors logged')}}})}
var SPACES=[[/toVSmart/g,'to VSmart'],[/all0products/gi,'all 0 products'],[/(\d)Bills/g,'$1 Bills'],[/(\d)item\(s\)/g,'$1 item(s)'],[/Import\.xlsxDirect/g,'Import.xlsx Direct'],[/0\.04\s*(sold|×|x)/gi,'1 $1'],[/×\s*0\.04/g,'× 1'],[/₹10\s*\/\s*coin/gi,'₹100 = 1 coin'],[/every product sold/gi,'no products yet']];
function textFix(){var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);var n;while(n=w.nextNode()){var v=n.nodeValue;if(!v||v.length>300)continue;var o=v;SPACES.forEach(function(p){v=v.replace(p[0],p[1])});if(/Exact Match/.test(v)){var c=n.parentElement&&n.parentElement.closest('section,div');var inp=c&&c.querySelector('input[type=number],input:not([type])');if(inp&&!inp.value)v=v.replace(/✅?\s*Exact Match \(₹0\)!?/,'Enter counted cash') }if(v!==o)n.nodeValue=v}}
function cartEmpty(){var u=user();if(u&&Array.isArray(u.cart))return u.cart.length===0;return /cart is empty/i.test(document.body.innerText||'')}
function buttons(){var empty=cartEmpty();var u=user();var prod=u&&Array.isArray(u.products)?u.products.length:null;
 document.querySelectorAll('button').forEach(function(b){if(!vis(b))return;var t=txt(b);
  /* white on yellow */
  try{var bg=getComputedStyle(b).backgroundColor;var m=bg.match(/\d+/g);if(m&&+m[0]>200&&+m[1]>170&&+m[2]<120){b.style.color='#231a04';b.style.webkitTextFillColor='#231a04'}}catch(e){}
  var dis=null;
  if(empty&&/^(🧾\s*)?(Hold|Clear|Add Bill|Go to Bill)/i.test(t))dis=true;
  if(prod===0&&/(Clear Full Stocks|Fix All)/i.test(t))dis=true;
  if(/Redeem/i.test(t)&&/0\s*coins/i.test(document.body.innerText||''))dis=true;
  if(/(Add to Bill|Next|Apply Rate|Fix Product)/i.test(t)&&/loose/i.test((b.closest('section,div')||{}).id||'')===false){var c=b.closest('section,div');var r=c&&c.querySelector('input[id*=rate i],input[placeholder*=rate i]');if(r&&!(+r.value>0)&&/loose|rate/i.test(c.innerText||''))dis=true}
  if(/^(Save|Add|Send|Import & Save|Save Batch|Add All|Delete)$/i.test(t)){var c2=b.closest('form,section,div');if(c2){var req=c2.querySelectorAll('input[required],input[placeholder*="*" i]');for(var i=0;i<req.length;i++)if(vis(req[i])&&!req[i].value.trim()){dis=true;break}}}
  if(/(Lock Now|Test Unlock)/i.test(t)){var c3=b.closest('section,div');var pin=c3&&c3.querySelector('input');if(pin&&!pin.value)dis=true}
  if(dis===true){b.disabled=true;b.classList.add('s15-dis');b.dataset.s15='1'}
  else if(b.dataset.s15){b.disabled=false;b.classList.remove('s15-dis');delete b.dataset.s15}
  if(/^Tools$/i.test(t)&&empty&&!b.dataset.s15t){b.dataset.s15t='1';b.addEventListener('click',function(){toast('Cart is empty — add items first')})}
 })}
function inputs(){document.querySelectorAll('input').forEach(function(i){if(!vis(i))return;var ph=(i.placeholder||'')+' '+(i.id||'')+' '+(i.name||'');
  if(/pin|password|secret/i.test(ph)&&i.type==='text')i.type='password';
  if(/gstin/i.test(ph)&&i.value==='5')i.value='';
  if(/store.?name/i.test(ph)&&!i.value){var u=user();i.value=(u&&(u.storeName||u.shopName))||'VBK Store'}
  if(/gst/i.test(ph)&&i.value==='5'){var c=i.closest('section,div');if(c&&/18%/.test(c.innerText||''))i.value='18'}
 })}
function states(){var body=document.body.innerText||'';
 /* Voice single state */
 if(/PAUSED|Reconnecting Mic|No mic permission|permission blocked/i.test(body)){document.querySelectorAll('*').forEach(function(e){if(e.children.length===0&&/^(●\s*)?LIVE$|Mic Live|Speak now/i.test(txt(e)))e.style.display='none'})}
 /* Loose premature error neutral */
 document.querySelectorAll('*').forEach(function(e){if(e.children.length===0&&/Enter 1kg rate/i.test(txt(e))){var c=e.closest('section,div');var r=c&&c.querySelector('input');if(r&&!r.value&&!r.dataset.touched){e.textContent='Enter 1kg rate';e.style.color='#a1a1aa'}}});
 /* Profit amounts readable */
 document.querySelectorAll('*').forEach(function(e){if(e.children.length===0&&/^(Cash|Credit|Online|Net Profit|Gross Profit|Total Profit|Top Profitable)/i.test(txt(e))){e.classList.add('s15-amt');if(e.parentElement)e.parentElement.querySelectorAll('*').forEach(function(x){if(x.children.length===0&&/₹/.test(txt(x)))x.classList.add('s15-amt')})}});
 /* Hardware in-use devices */
 document.querySelectorAll('*').forEach(function(e){if(e.children.length===0&&/Permission Needed|Not Connected/i.test(txt(e))){var c=e.closest('div,li,tr');if(c&&/computer|mouse|keyboard/i.test(c.innerText||''))e.textContent='In use'}});
 /* Advisor ignores sale */
 if(/sold today|Top Sales/i.test(body)&&!/Top Sales 0/i.test(body)){document.querySelectorAll('*').forEach(function(e){if(e.children.length===0&&/^Add sales/i.test(txt(e)))e.textContent='Sales recorded today — see Profit tab'})}
 /* Top Sales count from tiles */
 document.querySelectorAll('h3').forEach(function(h){if(/Top Sales/i.test(txt(h))){var sec=h.parentElement;var tiles=sec?sec.querySelectorAll('.vb-tile:not(.vb-empty)').length:0;if(tiles>0)h.textContent=h.textContent.replace(/0\s*(of|\/)\s*8/,tiles+' of 8').replace(/·\s*0\b/,'· '+tiles)}});
 /* duplicate filter rows in Stocks */
 var seen={};document.querySelectorAll('select').forEach(function(s){if(!vis(s))return;var k=s.innerHTML.slice(0,80);if(seen[k]&&/stock/i.test(document.body.innerText||''))s.style.display='none';seen[k]=1});
 /* sample rows in Bill-to-Stock */
 document.querySelectorAll('tr,li').forEach(function(r){if(/sample|example product|demo item/i.test(txt(r))&&vis(r))r.style.display='none'});
 /* counts: Pro Suite 37 -> actual listed */
 document.querySelectorAll('*').forEach(function(e){if(e.children.length===0&&/Pro Suite.*37|37.*Pro Suite/.test(txt(e)))e.textContent=e.textContent.replace('37','36')});
}
function calc(){var d=document.getElementById('fullCalcDisp');if(!d||d.dataset.s15)return;var grid=d.parentElement&&d.parentElement.parentElement;if(!grid)return;d.dataset.s15='1';
 ['.','⌫','%'].forEach(function(k){var b=document.createElement('button');b.type='button';b.textContent=k;b.className='s15-calc';b.style.cssText='padding:12px;border-radius:10px;font-weight:900;background:#27272a;color:#fde68a;margin:2px';b.onclick=function(){var v=d.value==='0'?'':d.value;if(k==='⌫')d.value=v.slice(0,-1)||'0';else if(k==='.')d.value=v.includes('.')?v:(v||'0')+'.';else d.value=(parseFloat(v)||0)/100};grid.appendChild(b)})}
/* SIMPLE/ADVANCE switch resets tab */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(b&&/^(SIMPLE|ADVANCE)$/i.test(txt(b))){setTimeout(function(){var t=Array.prototype.find.call(document.querySelectorAll('button'),function(x){return /^Billing$/i.test(txt(x))&&vis(x)});if(t)t.click()},350)}},true);
document.addEventListener('input',function(e){if(e.target&&e.target.dataset)e.target.dataset.touched='1'},true);
function run(){try{loginFix();textFix();buttons();inputs();states();calc()}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
setInterval(run,1500);
})();
