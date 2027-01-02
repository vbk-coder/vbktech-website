/* Step51: Stock Update "Add to Stocks" root fix + safety net.
   Root cause: az-fix loose guard matched Manual Product Entry (its text has
   Gram / Weight / 1 Kg) and disabled every button starting with "Add"
   whenever the global looseRatePerKg field was empty. az-fix.51 fixes that;
   this final asset also re-enables stock-add buttons and guarantees the add
   lands even if an older wrapper throws. */
(function(){'use strict';
function $(id){return document.getElementById(id)}
function val(id){var e=$(id);return e?String(e.value||'').trim():''}
function num(id){var n=Number(val(id));return isFinite(n)?n:0}
function user(){try{if(typeof currentUser!=='undefined'&&currentUser)return currentUser}catch(e){}return window.currentUser||null}
function toast(m){try{if(typeof showVbkToast==='function')return showVbkToast(m,'success')}catch(e){}
 try{if(typeof showToast==='function')return showToast(m)}catch(e){}
 var d=document.createElement('div');d.textContent=m;
 d.style.cssText='position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#064e3b;color:#ecfdf5;padding:10px 16px;border-radius:12px;font-weight:800;z-index:99999;max-width:92vw;text-align:center';
 document.body.appendChild(d);setTimeout(function(){d.remove()},2400)}
function stockBtns(){return Array.prototype.filter.call(document.querySelectorAll('button'),function(b){
 return /addNewProduct|commitBulkStockGrid|commitScannedStock/.test(b.getAttribute('onclick')||'')})}
function enable(){stockBtns().forEach(function(b){
 if(/saving|adding/i.test(b.textContent||''))return;
 if(b.disabled)b.disabled=false;
 b.classList.remove('az-disabled','s15-dis');delete b.dataset.azDisabled;delete b.dataset.s15;
 b.style.pointerEvents='';})}
function findP(u,name){return (u.products||[]).find(function(p){return p&&String(p.name||'').trim().toLowerCase()===name.toLowerCase()})}
function fallbackAdd(name){
 var u=user();if(!u)return false;if(!Array.isArray(u.products))u.products=[];
 var sell=num('newProdSell')||num('newProdRatePerKg');if(!name||!(sell>0))return false;
 var unit=($('newProdUnit')||{}).value||'pcs',stock=num('newProdStock');
 if(unit==='g'){stock=Number((stock/1000).toFixed(3));unit='kg'}
 if(unit==='ml'){stock=Number((stock/1000).toFixed(3));unit='l'}
 var ex=findP(u,name),p;
 if(ex){ex.stock=Number(((Number(ex.stock)||0)+stock).toFixed(3));ex.sell=sell;
  if(num('newProdBuy')>0)ex.buy=num('newProdBuy');ex.unit=unit;p=ex}
 else{p={id:'stk-'+Date.now().toString(36),name:name,buy:num('newProdBuy'),sell:sell,
  ratePerKg:num('newProdRatePerKg')||(unit==='kg'?sell:0),stock:stock,unit:unit,
  barcode:val('newProdBarcode'),category:val('newProdCategory'),brand:val('newProdBrand'),
  grade:val('newProdGrade'),serialNo:val('newProdSerial'),expiry:val('newProdExpiry'),
  image:'',updatedAt:new Date().toISOString()};u.products.push(p)}
 try{if(window.vbkClearTombstoneForProduct)window.vbkClearTombstoneForProduct(p)}catch(e){}
 ['newProdName','newProdBuy','newProdSell','newProdRatePerKg','newProdStock','newProdExpiry','newProdBarcode','newProdSerial','newProdBrand','newProdGrade']
  .forEach(function(id){var e=$(id);if(e)e.value=''});
 try{if(typeof saveUser==='function')saveUser()}catch(e){}
 try{if(window.vbkUpsertProductsDirect)window.vbkUpsertProductsDirect([p])}catch(e){}
 try{window.dispatchEvent(new Event('vbk:products-updated'))}catch(e){}
 try{if(typeof renderAll==='function')renderAll()}catch(e){}
 toast('✓ Added — '+name);return true}
function wrap(){
 if(typeof window.addNewProduct!=='function'||window.addNewProduct._s51)return false;
 var orig=window.addNewProduct;
 var wrapped=function(){
  enable();
  var name=val('newProdName'),sell=num('newProdSell')||num('newProdRatePerKg');
  if(!name||!(sell>0)){toast('Enter Name and Sell Price / 1 Kg Base Rate');
   var f=!name?$('newProdName'):$('newProdSell');if(f)try{f.focus()}catch(e){}return}
  var u=user(),before=u?findP(u,name):null,beforeStock=before?Number(before.stock)||0:null;
  var err=null,result;
  try{result=orig.apply(this,arguments)}catch(e){err=e}
  var after=u?findP(u,name):null;
  var landed=!!after&&(!before||(Number(after.stock)||0)!==beforeStock||!val('newProdName'));
  if(!landed){if(fallbackAdd(name))return}
  if(err&&!landed)throw err;
  return result};
 wrapped._s51=true;window.addNewProduct=wrapped;return true}
if(!wrap()){var tries=0,iv=setInterval(function(){if(wrap()||++tries>40)clearInterval(iv)},250)}
enable();
setInterval(enable,1000);
window.__s51Test={enable:enable,fallbackAdd:fallbackAdd,wrap:wrap};
})();
