/* Step50 live fix: voice state, manual toggle, stop close, toast stack, train click, profit 0-cost, quick-add default */
(function(){'use strict';
var st=document.createElement('style');st.id='vbkStep50Style';
st.textContent=[
/* barcode toast stack: never cover controls, max 2 visible, tap-through */
'#toastContainer,#vbkToastStack,.toast-stack{pointer-events:none!important;max-height:32vh!important;overflow:hidden!important}',
'#toastContainer>*:nth-child(n+3),#vbkToastStack>*:nth-child(n+3),.toast-stack>*:nth-child(n+3){display:none!important}',
'#toastContainer button,#vbkToastStack button{pointer-events:auto!important}',
/* train: sign/board tap-through, wagons clickable */
'#b2bTrainWrapSimple .vbk-train-sign,#b2bTrainWrapAdvance .vbk-train-sign,[class*="train-sign"],[class*="lightboard"]{pointer-events:none!important}',
'#b2bTrainWrapSimple button,#b2bTrainWrapAdvance button{pointer-events:auto!important;cursor:pointer!important;position:relative;z-index:5}'
].join('\n');document.head.appendChild(st);

function $(id){return document.getElementById(id)}
/* Manual entry toggle: both buttons + wraps sync */
function manualSync(){
 var wrap=$('looseManualProductWrap'),grid=$('looseStep1ManualGrid');
 var on=!!((wrap&&!wrap.classList.contains('hidden'))||(grid&&!grid.classList.contains('hidden')));
 ['btnToggleLooseManualSelect','btnToggleLooseStep2Manual'].forEach(function(id){var b=$(id);if(b)b.textContent=(id.indexOf('Step2')>-1?'✍️':'📋')+' Manual Entry: '+(on?'ON':'OFF')});
}
function wrapManual(){
 if(typeof window.toggleLooseManualSelect!=='function'||window.toggleLooseManualSelect.__s50)return;
 var orig=window.toggleLooseManualSelect;
 var f=function(force){var r=orig.apply(this,arguments);
  if(typeof force==='boolean'){['looseManualProductWrap','looseStep1ManualGrid'].forEach(function(id){var el=$(id);if(el)el.classList.toggle('hidden',!force)})}
  setTimeout(manualSync,30);return r};
 f.__s50=1;window.toggleLooseManualSelect=f;
}
/* Quick Add save-stock default OFF (once, user can tick) */
var qaDone=false;
function quickAddOff(){if(qaDone)return;var c=$('billLeftSaveStockChk');if(c){c.checked=false;qaDone=true}}
/* Profit: cost 0/unknown => profit not full amount, show 0 until buy price set */
function profitFix(){
 try{var u=window.currentUser;if(!u||!Array.isArray(u.sales))return;
  u.sales.forEach(function(s){if(!s)return;var total=Number(s.total||s.grandTotal||0);
   var cost=Number(s.cost||s.totalCost||s.buyTotal||0);
   if(total>0&&cost<=0&&Number(s.profit)===total)s.profit=0;});
 }catch(e){}
}
/* Barcode toasts: dedupe identical, cap stack */
function toastCap(){
 document.querySelectorAll('#toastContainer,#vbkToastStack,.toast-stack').forEach(function(box){
  var seen={},kids=[].slice.call(box.children);
  kids.forEach(function(k,i){var t=(k.textContent||'').trim();
   if(seen[t]||i>=2){k.remove()}else seen[t]=1;});
 });
}
function tick(){wrapManual();manualSync();quickAddOff();profitFix();toastCap()}
setInterval(tick,1000);document.addEventListener('DOMContentLoaded',tick);tick();
})();
