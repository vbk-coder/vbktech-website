/* Phone fix4 — FINAL, loaded last. Root causes fixed:
   1 Voice Exit stuck: stop handler hides modal THEN renderAll() (1591
     products) blocks main thread; gold/black modal frame stayed painted.
     Capture-phase exit hides modal + kills animation BEFORE onclick runs,
     stop handler deferred to after paint.
   2 Mic oval: orb forced 56px inside 64x44 overflow-hidden wave box.
   3 Switch fan: layout math used 132px, CSS width 224px -> overflow.
     (source fixed in mode-switch; clamp here as guard)
   4 Barcode header: fix3 selectors used >div:first-child but first child
     is <style>, so header rules never matched.
   5 Photo bleed: /92 translucent + blur; native file input in grid.
   6 Loose inset: section padding/margins vs full-width tab bar.
   Media widened to 900px: audit viewport 780 CSS px escaped 640 fixes,
   and 768-900 grid split made voice cart half-width. */
(function(){'use strict';if(window.__vbkPhoneFix4)return;window.__vbkPhoneFix4=true;
var css=document.createElement('style');css.id='vbkPhoneFix4Css';
css.textContent=[
'@media(max-width:900px){',
'html,body{overflow-x:clip!important;max-width:100vw!important}',
'*,*::before,*::after{box-sizing:border-box!important}',
/* ---- Switch fan ---- */
'#vbkModeSwitchFan{background:rgba(2,6,16,.78)!important;z-index:2147483000!important}',
'.vbk-ms-item{width:min(224px,calc(100vw - 16px))!important;max-width:calc(100vw - 16px)!important;height:52px!important;min-height:52px!important;opacity:1!important;background:#0b1526!important;color:#fff!important;border:2px solid rgba(255,255,255,.35)!important;border-radius:16px!important;overflow:hidden!important;white-space:nowrap!important}',
'.vbk-ms-item.current{opacity:1!important;border:2px solid #f5d076!important;background:#1c1607!important;color:#fff4cc!important}',
'.vbk-ms-item.hot{background:linear-gradient(135deg,#f5d076,#d9a441)!important;color:#1a1205!important;opacity:1!important}',
/* ---- Voice: single column, mic round, cart full ---- */
'#vbkFullBillingAiModal{width:100vw!important;max-width:100vw!important;height:100dvh!important;display:flex!important;flex-direction:column!important;overflow-x:clip!important;animation:none!important}',
'#vbkFullBillingAiModal.hidden{display:none!important}',
'#vbkFullBillingAiModal>.vbk-fs-ai-studio-top{flex:0 0 auto!important;width:100%!important;max-width:100%!important;height:auto!important;max-height:52dvh!important;overflow-y:auto!important;border-right:0!important}',
'#fsAiRightCartPane{flex:1 1 auto!important;width:100%!important;max-width:100%!important;min-height:0!important;min-width:0!important;margin:0!important}',
'#fsAiRightCartPane>div{width:100%!important;max-width:100%!important}',
'#fsAiMicOrbBtn{flex:0 0 56px!important;width:56px!important;height:56px!important;min-width:56px!important;border-radius:50%!important;aspect-ratio:1!important}',
'#vbkFullBillingAiModal .vbk-fs-ai-studio-top .w-16,#vbkFullBillingAiModal .vbk-fs-ai-studio-top .sm\\:w-20{width:auto!important;height:auto!important;min-width:64px!important;min-height:64px!important;overflow:visible!important}',
'#fsAiLiveWords{flex:1 1 auto!important;min-width:0!important;max-width:100%!important}',
'#vbkVoiceExitBtn{min-height:44px!important;pointer-events:auto!important;position:relative!important;z-index:9!important}',
/* ---- Barcode header (style tag is first child: target header div) ---- */
'#vbkBarcodeModal{width:100vw!important;max-width:100vw!important;overflow-x:clip!important;animation:none!important}',
'#vbkBarcodeModal>div{width:100%!important;max-width:100%!important;min-width:0!important}',
'#vbkBarcodeModal>div:first-of-type{padding:8px 10px!important}',
'#vbkBarcodeModal>div:first-of-type>div:first-child{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:6px!important;width:100%!important}',
'#vbkBarcodeModal>div:first-of-type>div:first-child>div:first-child{flex:1 1 150px!important;min-width:0!important}',
'#vbkBarcodeModal .truncate{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;overflow-wrap:anywhere!important}',
'#barcodeCamStatus{white-space:normal!important;overflow:visible!important;line-height:1.3!important;font-size:11px!important;max-width:100%!important}',
'#vbkBarcodeModal [class*="warning"],#vbkBarcodeModal [id*="Warn"],#vbkBarcodeModal [id*="warn"],#vbkBarcodeModal [id*="Banner"]{width:100%!important;max-width:100%!important;white-space:normal!important;overflow-wrap:anywhere!important;height:auto!important;min-height:0!important;flex:1 1 100%!important}',
'#vbkBarcodeModal button,#vbkBarcodeModal select,#vbkBarcodeModal label{min-height:44px!important;max-width:100%!important;white-space:normal!important;overflow-wrap:anywhere!important}',
'#vbkBarcodeModal label{display:inline-flex!important;flex-direction:row!important;align-items:center!important;justify-content:center!important;gap:6px!important;text-align:center!important}',
'#vbkBarcodeModal input[type=file]{display:none!important}',
'#vbkBarcodeModal input{max-width:100%!important;min-width:0!important}',
'#vbkBarcodeModal .overflow-x-auto{flex-wrap:wrap!important;overflow-x:visible!important}',
/* toast never covers header controls */
'body>div[class*="toast"],body>div[id*="toast"],body>div[id*="Toast"]{max-width:calc(100vw - 16px)!important;left:8px!important;right:8px!important}',
/* ---- Photo: opaque, no bleed, file input out of grid ---- */
'#vbkPhotoBillingModal{background:#04060a!important;backdrop-filter:none!important;padding:8px!important;overflow-x:clip!important;animation:none!important}',
'#vbkPhotoBillingModal>div{width:100%!important;max-width:100%!important;max-height:94dvh!important}',
'#vbkPhotoBillingModal input[type=file]{display:none!important}',
'#vbkPhotoBillingModal .grid.grid-cols-2{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important}',
'#vbkPhotoBillingModal .grid.grid-cols-2>button,#vbkPhotoBillingModal .grid.grid-cols-2>label{min-height:52px!important;height:52px!important;width:100%!important;display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:center!important;gap:6px!important;white-space:normal!important;text-align:center!important}',
'#vbkPhotoBillingModal .vbk-cross-tab,#vbkPhotoBillingModal .vbk-ms-trigger{min-height:44px!important;padding:6px 8px!important;font-size:11px!important;white-space:nowrap!important;flex:0 1 auto!important}',
/* ---- Loose: flush full width, toggle one line, pills even ---- */
'#simSec_loose{width:100%!important;max-width:100%!important;padding-left:0!important;padding-right:0!important;margin-left:0!important;margin-right:0!important;overflow-x:clip!important}',
'#simSec_loose>div,#simSec_loose .glass-card{width:100%!important;max-width:100%!important;margin-left:0!important;margin-right:0!important}',
'#vbkLooseToggle{display:flex!important;gap:6px!important;width:100%!important}',
'#vbkLooseToggle>button{flex:1 1 0!important;min-width:0!important;min-height:52px!important;white-space:nowrap!important;font-size:12px!important;padding:6px 2px!important;overflow:hidden!important;text-overflow:ellipsis!important}',
'#simSec_loose .vbk-lang-selector-bar{display:inline-flex!important;flex-wrap:wrap!important;gap:6px!important}',
'#simSec_loose .vbk-lang-selector-bar>button{min-height:36px!important;padding:6px 12px!important;border-radius:999px!important;border:1px solid rgba(255,255,255,.25)!important;display:inline-flex!important;align-items:center!important}',
'#simSec_loose input,#simSec_loose select{max-width:100%!important;min-width:0!important}',
'.sticky,[class*="sticky"]{background-color:#070d1a!important;backdrop-filter:none!important}',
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
/* Voice Exit FIRST: hide before onclick renderAll can block paint */
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('button');if(!b)return;
 if(b.classList&&b.classList.contains('vbk-ms-trigger')){setTimeout(clampFan,30);setTimeout(clampFan,120);return;}
 var vc=document.getElementById('vbkFullBillingAiModal');
 if(!vc||vc.classList.contains('hidden')||!vc.contains(b))return;
 var oc=b.getAttribute('onclick')||'';
 if(b.id!=='vbkVoiceExitBtn'&&!/stopFullBillingAiV62/.test(oc))return;
 if(/v2OpenGoToBill/.test(oc))return; /* Go to Bill keeps its flow */
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 vc.classList.remove('vbk-voice-opening');
 vc.classList.add('hidden');
 vc.style.display='none';vc.style.pointerEvents='none';
 try{vc.getAnimations&&vc.getAnimations().forEach(function(a){a.cancel();});}catch(_){}
 var fan=document.getElementById('vbkModeSwitchFan');if(fan)fan.classList.remove('open');
 var d=document.getElementById('vbkVoiceOptionsDrawer');if(d)d.classList.remove('open');
 /* stop mic/render after main screen has painted */
 requestAnimationFrame(function(){requestAnimationFrame(function(){
   try{if(typeof window.stopFullBillingAiV62==='function')window.stopFullBillingAiV62();}catch(_){}
   try{if(window.speechSynthesis)speechSynthesis.cancel();}catch(_){}
   document.querySelectorAll('body>div').forEach(function(el){
     var t=txt(el);
     if(/Listening|Mic Live|speak now/i.test(t)&&t.length<120&&getComputedStyle(el).position==='fixed'){
       el.style.display='none';el.style.pointerEvents='none';
     }
   });
 });});
},true);
function enforce(){
 try{
  clampFan();
  var vc=document.getElementById('vbkFullBillingAiModal');
  if(vc&&!vc.classList.contains('hidden')){
    if(vc.style.display==='none')vc.style.display='';
    vc.style.pointerEvents='';
  }
 }catch(e){}
}
setInterval(enforce,900);enforce();
window.vbkPhoneFix4=enforce;
})();
