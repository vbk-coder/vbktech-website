/* Phone fix6 FINAL last. Ripple deleted at source in index.html
   (deleted at source); this only keeps
   Voice Exit instant + remaining phone alignment. */
(function(){'use strict';if(window.__vbkPhoneFix6)return;window.__vbkPhoneFix6=true;
var css=document.createElement('style');css.id='vbkPhoneFix6Css';
css.textContent=[
'@media(max-width:900px){',
/* switch fan centred (source layout also centred) */
'.vbk-ms-item{width:min(320px,calc(100vw - 32px))!important;max-width:calc(100vw - 32px)!important;height:52px!important;opacity:1!important}',
/* barcode header equal heights, placeholder fits */
'#vbkBarcodeModal{width:100vw!important;max-width:100vw!important;overflow-x:clip!important}',
'#vbkBarcodeModal>div{width:100%!important;max-width:100%!important;margin:0!important;border-radius:0!important}',
'#vbkBarcodeModal .flex{align-items:stretch!important}',
'#vbkBarcodeModal button,#vbkBarcodeModal label,#vbkBarcodeModal select{min-height:48px!important;height:auto!important;display:flex!important;align-items:center!important;justify-content:center!important;white-space:normal!important;text-align:center!important}',
'#manualBarcodeInput{flex:1 1 auto!important;min-width:0!important;min-height:48px!important;height:48px!important}',
'#manualBarcodeInput::placeholder{font-size:12px!important;white-space:nowrap!important}',
'#btnBcAutoLookup,#manualBarcodeInput+button{min-height:48px!important;height:48px!important;flex:0 0 auto!important}',
'#barcodeCamStatus{white-space:normal!important;overflow-wrap:anywhere!important;width:100%!important;height:auto!important}',
/* photo top, no empty quarter, equal buttons */
'#vbkPhotoBillingModal{align-items:flex-start!important;justify-content:center!important;padding:0!important;background:#04060a!important;overflow-x:clip!important}',
'#vbkPhotoBillingModal>div{width:100%!important;max-width:100%!important;height:100dvh!important;max-height:100dvh!important;margin:0!important;border-radius:0!important}',
'#vbkPhotoBillingModal .grid.grid-cols-2{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important;width:100%!important}',
'#vbkPhotoBillingModal .grid.grid-cols-2>button,#vbkPhotoBillingModal .grid.grid-cols-2>label{height:52px!important;min-height:52px!important;width:100%!important;display:flex!important;align-items:center!important;justify-content:center!important;text-align:center!important;white-space:normal!important}',
'#vbkPhotoBillingModal input[type=file]{display:none!important}',
/* loose/main header: lock, Customer, Simple, tabs, train, toggle, language */
'#modeToggleTrack{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;width:100%!important;max-width:100%!important;gap:4px!important;overflow:visible!important}',
'#modeToggleTrack>button{min-width:0!important;padding:9px 1px!important;font-size:10.5px!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.15!important;text-align:center!important}',
'#btnVTeamMode{position:relative!important;overflow:visible!important}',
'#btnVTeamMode span{position:static!important;transform:none!important}',
'.vbk-tab-rail-simple,.vbk-tab-rail-advance{display:grid!important;grid-auto-flow:column!important;grid-auto-columns:minmax(0,1fr)!important;width:100%!important;max-width:100%!important;overflow:visible!important}',
'.vbk-tab-rail-simple>button,.vbk-tab-rail-advance>button,[id^="simTab_"]{min-width:0!important;padding:8px 1px!important;font-size:10.5px!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.15!important}',
'#b2bTrainWrapSimple,#b2bTrainWrapAdvance{width:100%!important;max-width:100%!important;margin-left:0!important;margin-right:0!important;overflow:hidden!important}',
'.sticky,[class*="sticky"]{background-color:#070d1a!important;background-image:none!important;backdrop-filter:none!important;opacity:1!important}',
'#simSec_loose{width:100%!important;max-width:100%!important;padding-left:0!important;padding-right:0!important;margin:0!important;overflow-x:clip!important}',
'#simSec_loose>div,#simSec_loose .glass-card{width:100%!important;max-width:100%!important;margin-left:0!important;margin-right:0!important;border-radius:0!important}',
'#vbkLooseToggle{display:flex!important;gap:6px!important;width:100%!important;justify-content:stretch!important}',
'#vbkLooseToggle>button{flex:1 1 0!important;min-width:0!important;min-height:48px!important;white-space:nowrap!important;font-size:11.5px!important;padding:6px 1px!important;overflow:hidden!important;text-overflow:ellipsis!important}',
'[id^="looseMicLang_"]{min-height:40px!important;padding:6px 8px!important;white-space:nowrap!important}',
'#simSec_loose .flex.flex-wrap{align-items:center!important}',
/* main margins flush, Quick Board no wrap */
'#simpleView,#advanceView{width:100%!important;max-width:100%!important;padding-left:0!important;padding-right:0!important;margin-left:0!important;margin-right:0!important;overflow-x:clip!important}',
'#simpleView>section,#advanceView>section{width:100%!important;max-width:100%!important;margin-left:0!important;margin-right:0!important}',
'#vbkFullBillingAiModal.hidden{display:none!important}',
'}'
].join('\n');
document.head.appendChild(css);
/* Voice Exit instant to main (ripple source deleted, no freeze) */
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('button');if(!b)return;
 var vc=document.getElementById('vbkFullBillingAiModal');
 if(!vc||vc.classList.contains('hidden')||!vc.contains(b))return;
 var oc=b.getAttribute('onclick')||'';
 if(b.id!=='vbkVoiceExitBtn'&&!/stopFullBillingAiV62/.test(oc))return;
 if(/v2OpenGoToBill/.test(oc))return;
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 vc.classList.add('hidden');vc.style.display='none';vc.style.pointerEvents='none';
 var fan=document.getElementById('vbkModeSwitchFan');if(fan)fan.classList.remove('open');
 var d=document.getElementById('vbkVoiceOptionsDrawer');if(d)d.classList.remove('open');
 requestAnimationFrame(function(){requestAnimationFrame(function(){
  var orig=window.renderAll;try{window.renderAll=function(){};}catch(_){}
  try{if(typeof window.stopFullBillingAiV62==='function')window.stopFullBillingAiV62();}catch(_){}
  try{if(orig)window.renderAll=orig;}catch(_){}
  try{if(window.speechSynthesis)speechSynthesis.cancel();}catch(_){}
 });});
},true);
/* centre fan + Quick Board heading fit + language row together */
function enforce(){try{
 document.querySelectorAll('.vbk-ms-item').forEach(function(el){
  var w=Math.min(320,innerWidth-32);
  el.style.width=w+'px';el.style.left=Math.round((innerWidth-w)/2)+'px';el.style.opacity='1';
 });
 document.querySelectorAll('h1,h2,h3,div,span').forEach(function(el){
  if(el.children.length===0&&/Quick Board/.test(el.textContent||'')){
   el.style.whiteSpace='nowrap';el.style.overflow='hidden';el.style.textOverflow='ellipsis';el.style.maxWidth='100%';
  }
 });
 var lang=document.getElementById('looseMicLang_auto');
 if(lang&&lang.parentElement){lang.parentElement.style.display='flex';lang.parentElement.style.flexWrap='wrap';lang.parentElement.style.gap='6px';lang.parentElement.style.alignItems='center';lang.parentElement.style.width='100%';}
 var vc=document.getElementById('vbkFullBillingAiModal');
 if(vc&&!vc.classList.contains('hidden')&&vc.style.display==='none'){vc.style.display='';vc.style.pointerEvents='';}
}catch(e){}}
setInterval(enforce,1200);enforce();
window.vbkPhoneFix6=enforce;
})();
