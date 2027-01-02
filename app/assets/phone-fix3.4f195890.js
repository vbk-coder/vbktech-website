/* Phone fix3 — FINAL override, loaded after phone-fix2/app-22.
   Remaining live phone bugs: switch menu opaque/clamped, barcode/photo/
   loose alignment, voice re-entry collapse, options gun tile, exit overlay. */
(function(){'use strict';if(window.__vbkPhoneFix3)return;window.__vbkPhoneFix3=true;
var css=document.createElement('style');css.id='vbkPhoneFix3Css';
css.textContent=[
'@media(max-width:640px){',
'html,body{overflow-x:clip!important;max-width:100vw!important}',
'*,*::before,*::after{box-sizing:border-box!important}',
/* ---- Switch menu: opaque, clamped, current row solid ---- */
'#vbkModeSwitchFan{background:rgba(2,6,16,.72)!important;z-index:2147483000!important}',
'.vbk-ms-item{width:min(224px,calc(100vw - 16px))!important;max-width:calc(100vw - 16px)!important;height:52px!important;min-height:52px!important;opacity:1!important;background:#0b1526!important;color:#fff!important;border:2px solid rgba(255,255,255,.35)!important;border-radius:16px!important;overflow:hidden!important;white-space:nowrap!important}',
'.vbk-ms-item.current{opacity:1!important;border:2px solid #f5d076!important;background:#1c1607!important;color:#fff4cc!important}',
'.vbk-ms-item.hot{background:linear-gradient(135deg,#f5d076,#d9a441)!important;color:#1a1205!important;opacity:1!important}',
'.vbk-ms-item .tick{margin-left:auto!important;flex:0 0 auto!important;color:#34d399!important;font-size:11px!important}',
/* ---- Barcode ---- */
'#vbkBarcodeModal{width:100vw!important;max-width:100vw!important;overflow-x:clip!important}',
'#vbkBarcodeModal>div:first-child{width:100%!important;max-width:100%!important;padding:8px 10px!important}',
'#vbkBarcodeModal>div:first-child>div:first-child{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:6px!important;width:100%!important}',
'#vbkBarcodeModal>div:first-child>div:first-child>div:first-child{flex:1 1 140px!important;min-width:0!important}',
'#vbkBarcodeModal .truncate{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;overflow-wrap:anywhere!important}',
'#barcodeCamStatus{white-space:normal!important;overflow:visible!important;line-height:1.3!important;font-size:11px!important}',
'#vbkBarcodeModal .vbk-cross-tab,#vbkBarcodeModal .vbk-ms-trigger,#vbkBarcodeModal button[onclick*="closeVbkBarcodeScanner"]{flex:0 1 auto!important;min-height:44px!important;padding:6px 8px!important;font-size:11px!important;white-space:nowrap!important}',
'#vbkBarcodeModal [class*="warning"],#vbkBarcodeModal [id*="Warn"],#vbkBarcodeModal [id*="warn"]{width:100%!important;max-width:100%!important;white-space:normal!important;overflow-wrap:anywhere!important;height:auto!important;min-height:0!important}',
'#vbkBarcodeModal label,#vbkBcUploadTop{display:inline-flex!important;flex-direction:row!important;align-items:center!important;justify-content:center!important;gap:6px!important;min-height:44px!important;max-width:100%!important;white-space:normal!important;overflow-wrap:anywhere!important;text-align:center!important}',
'#vbkBarcodeModal input[type=file]{display:none!important}',
'#vbkBarcodeModal button,#vbkBarcodeModal select{min-height:44px!important;max-width:100%!important}',
'#vbkBarcodeModal input{max-width:100%!important;min-width:0!important}',
'#vbkBarcodeModal input::placeholder{font-size:12px!important}',
/* ---- Photo ---- */
'#vbkPhotoBillingModal{padding:8px!important;overflow-x:clip!important}',
'#vbkPhotoBillingModal>div{width:100%!important;max-width:100%!important;max-height:94dvh!important}',
'#vbkPhotoBillingModal input[type=file]{display:none!important}',
'#vbkPhotoBillingModal .grid.grid-cols-2{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important}',
'#vbkPhotoBillingModal .grid.grid-cols-2>button,#vbkPhotoBillingModal .grid.grid-cols-2>label{min-height:52px!important;height:52px!important;width:100%!important;display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:center!important;gap:6px!important;white-space:normal!important;text-align:center!important}',
'#vbkPhotoBillingModal .vbk-cross-tab,#vbkPhotoBillingModal .vbk-ms-trigger{min-height:44px!important;padding:6px 8px!important;font-size:11px!important;white-space:nowrap!important;flex:0 1 auto!important}',
/* ---- Loose ---- */
'#simSec_loose{width:100%!important;max-width:100%!important;padding-left:0!important;padding-right:0!important;overflow-x:clip!important}',
'#simSec_loose>div,#simSec_loose .glass-card{width:100%!important;max-width:100%!important;margin-left:0!important;margin-right:0!important}',
'#vbkLooseToggle{display:flex!important;gap:6px!important;width:100%!important}',
'#vbkLooseToggle>button{flex:1 1 0!important;min-width:0!important;min-height:52px!important;white-space:nowrap!important;font-size:12px!important;padding:6px 2px!important;overflow:hidden!important;text-overflow:ellipsis!important}',
'#vbkLooseRateFixBar{width:100%!important;max-width:100%!important}',
'#vbkLooseRateFixStatus{display:block!important;width:100%!important;white-space:normal!important}',
'#simSec_loose input,#simSec_loose select{max-width:100%!important;min-width:0!important}',
'#simSec_loose input::placeholder{font-size:12px!important}',
'#simSec_loose [class*="sticky"],#vbkLooseStickyBar{position:sticky!important;background:#070d1a!important;backdrop-filter:none!important;opacity:1!important;z-index:30!important}',
'.sticky,[class*="sticky"]{background-color:#070d1a!important;backdrop-filter:none!important}',
/* ---- Voice re-entry: never collapse ---- */
'#vbkFullBillingAiModal{width:100vw!important;max-width:100vw!important;height:100dvh!important;display:flex;flex-direction:column!important;overflow-x:clip!important}',
'#vbkFullBillingAiModal.hidden{display:none!important}',
'#vbkFullBillingAiModal .vbk-fs-ai-studio-top{flex:0 0 auto!important;width:100%!important;max-width:100%!important;min-height:0!important}',
'#fsAiRightCartPane{flex:1 1 auto!important;width:100%!important;max-width:100%!important;min-height:160px!important;min-width:0!important}',
'#fsAiMicOrbBtn{flex:0 0 56px!important;width:56px!important;height:56px!important;min-width:56px!important}',
'#fsAiLiveSectionMob{width:100%!important;max-width:100%!important}',
'#fsAiLiveWords{flex:1 1 auto!important;min-width:0!important;max-width:100%!important;overflow-wrap:anywhere!important}',
'#vbkFullBillingAiModal .vbk-voice-row1{display:flex!important;flex-wrap:nowrap!important;align-items:center!important;gap:6px!important;width:100%!important}',
'#vbkVoiceExitBtn{flex:0 0 auto!important;min-height:44px!important;position:relative!important;z-index:5!important;pointer-events:auto!important}',
'#vbkVoiceOptionsDrawer{max-width:calc(100vw - 16px)!important}',
/* Options gun tile: label + ON never overlap/clip */
'#vbkVoiceOptionsDrawer [data-vbk-gun-toggle="voice"],#vbkFullBillingAiModal [data-vbk-gun-toggle="voice"]{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;width:100%!important;min-height:52px!important;padding:8px 12px!important;white-space:normal!important;overflow:visible!important;text-align:left!important}',
'[data-vbk-gun-toggle] .dot{flex:0 0 auto!important;position:static!important;transform:none!important}',
'[data-vbk-gun-toggle] .st{flex:0 0 auto!important;position:static!important;transform:none!important;margin-left:auto!important;padding:2px 8px!important;border-radius:999px!important;background:rgba(52,211,153,.25)!important;color:#6ee7b7!important;font-weight:900!important}',
'}'
].join('\n');
document.head.appendChild(css);
function txt(el){return (el&&el.textContent||'').trim();}
function clampFan(){
 document.querySelectorAll('.vbk-ms-item').forEach(function(el){
  var w=Math.min(224,innerWidth-16);el.style.width=w+'px';
  var r=el.getBoundingClientRect();
  if(r.right>innerWidth-8)el.style.left=Math.max(8,innerWidth-w-8)+'px';
  if(r.left<8)el.style.left='8px';
  el.style.opacity='1';
 });
}
function enforce(){
 try{
  clampFan();
  /* voice re-entry repair */
  var vc=document.getElementById('vbkFullBillingAiModal');
  if(vc&&!vc.classList.contains('hidden')){
    vc.style.width='100vw';vc.style.maxWidth='100vw';
    var cart=document.getElementById('fsAiRightCartPane');
    if(cart){cart.style.width='100%';cart.style.maxWidth='100%';cart.style.flex='1 1 auto';}
    var mic=document.getElementById('fsAiMicOrbBtn');
    if(mic){mic.style.width='56px';mic.style.height='56px';mic.style.flex='0 0 56px';}
    if(typeof window.vbkVoiceSimpleFix==='function')window.vbkVoiceSimpleFix();
    if(typeof window.vbkVoiceAlignFix==='function')window.vbkVoiceAlignFix();
  }
  /* loose placeholders shorter so not truncated */
  var ph={'vbkLooseStockSearch':'Search product…','looseCustomName':'Item name','looseRatePerKg':'1 kg rate ₹'};
  Object.keys(ph).forEach(function(id){var el=document.getElementById(id);if(el&&el.placeholder&&el.placeholder.length>22)el.placeholder=ph[id];});
 }catch(e){}
}
function cleanupOverlays(){
 try{
  var fan=document.getElementById('vbkModeSwitchFan');
  if(fan)fan.classList.remove('open');
  var d=document.getElementById('vbkVoiceOptionsDrawer');
  if(d)d.classList.remove('open');
  try{if(window.speechSynthesis)speechSynthesis.cancel();}catch(_){}
  ['vbkStopVoiceRecognition','stopVoiceRecognition','vbkMicStop'].forEach(function(fn){
    try{if(typeof window[fn]==='function')window[fn]();}catch(_){}
  });
  /* stuck yellow/black fixed overlays not part of a modal */
  document.querySelectorAll('body>div,body>section').forEach(function(el){
    if(el.id==='vbkModeSwitchFan')return;
    var cs=getComputedStyle(el);
    if(cs.position!=='fixed')return;
    var t=txt(el);
    if(/Listening|Mic Live|speak now|Speak items/i.test(t)&&t.length<120){el.style.display='none';el.style.pointerEvents='none';return;}
    var r=el.getBoundingClientRect();
    if(r.width>=innerWidth*0.9&&r.height>=innerHeight*0.9&&!el.querySelector('button,input,select')){
      el.style.display='none';el.style.pointerEvents='none';
    }
  });
  var vc=document.getElementById('vbkFullBillingAiModal');
  if(vc&&!vc.classList.contains('hidden')){
    /* exit failed to close: force close so user is never stuck */
    vc.classList.add('hidden');
  }
 }catch(e){}
}
/* Voice Exit: cleanup even if stop handler stalls */
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('button');if(!b)return;
 var vc=document.getElementById('vbkFullBillingAiModal');
 var inVoice=vc&&vc.contains(b);
 if(inVoice&&(/Exit|Stop/i.test(txt(b))||b.id==='vbkVoiceExitBtn')){
   setTimeout(cleanupOverlays,400);
   setTimeout(cleanupOverlays,1200);
 }
 if(b.classList&&b.classList.contains('vbk-ms-trigger'))setTimeout(clampFan,60);
},true);
setInterval(enforce,900);enforce();
document.addEventListener('DOMContentLoaded',enforce);
window.vbkPhoneFix3=enforce;
})();
