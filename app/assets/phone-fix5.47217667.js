/* Phone fix5 — FINAL, loaded last, max-width 900.
   1 CRITICAL Voice Exit gold expanding circle: source = .u3d-ripple
     (index pointerdown capture spawnRipple, gold radial-gradient scale
     animation) frozen mid-expansion when deferred stopFullBillingAiV62
     ran renderAll() over 1591 products and blocked paint/timers.
     Killed entirely: ripple/shockwave/gyro nodes never paint, removed
     on sight; exit hides modal instantly in capture phase and the
     deferred stop runs with renderAll neutralised (also removed at
     source in app-14 stop handler).
   2-7 remaining phone alignment (mic, barcode, switch fan, main,
     loose, photo). */
(function(){'use strict';if(window.__vbkPhoneFix5)return;window.__vbkPhoneFix5=true;
var css=document.createElement('style');css.id='vbkPhoneFix5Css';
css.textContent=[
'@media(max-width:900px){',
/* ---- 1 kill gold circle / ripple / shockwave everywhere ---- */
'.u3d-ripple,.vbk-ripple-dot,.u3d-shockwave,.u3d-gyro,.u3d-fly-comet{display:none!important;opacity:0!important;pointer-events:none!important;animation:none!important}',
'#vbkFullBillingAiModal,#vbkFullBillingAiModal.vbk-voice-opening{animation:none!important;transition:none!important;transform:none!important}',
'#vbkFullBillingAiModal.hidden{display:none!important}',
'button{transition:none!important}',
/* ---- 2 voice mic round, feedback, cart full, total full ---- */
'#vbkFullBillingAiModal{width:100vw!important;max-width:100vw!important;height:100dvh!important;display:flex!important;flex-direction:column!important;overflow-x:clip!important;z-index:2147482000!important;background:#04060a!important}',
'#vbkFullBillingAiModal>.vbk-fs-ai-studio-top{flex:0 0 auto!important;width:100%!important;max-width:100%!important;margin:0!important;border-radius:0!important;overflow:visible!important}',
'#fsAiLiveSectionMob{width:100%!important;max-width:100%!important}',
'#fsAiLiveSectionMob>div:first-child{display:flex!important;align-items:center!important;gap:8px!important;width:100%!important;overflow:visible!important}',
'#fsAiLiveSectionMob>div:first-child>div:first-child{flex:0 0 64px!important;width:64px!important;height:64px!important;min-width:64px!important;overflow:visible!important;display:flex!important;align-items:center!important;justify-content:center!important}',
'#fsAiMicOrbBtn{flex:0 0 56px!important;width:56px!important;height:56px!important;min-width:56px!important;min-height:56px!important;border-radius:50%!important;aspect-ratio:1!important;overflow:hidden!important;animation:none!important}',
'#fsAiMicOrbBtn.vbk-mic-tapped{outline:3px solid #34d399!important;outline-offset:2px!important}',
'#fsAiLiveWords{flex:1 1 auto!important;min-width:0!important;max-width:100%!important}',
'#fsAiRightCartPane{flex:1 1 auto!important;width:100%!important;max-width:100%!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;border-radius:0!important}',
'#fsAiRightCartPane>div{width:100%!important;max-width:100%!important;margin:0!important}',
'#fsAiCartTotal{white-space:nowrap!important;flex:0 0 auto!important}',
'#fsAiRightCartPane .flex.items-center.justify-between{width:100%!important;max-width:100%!important}',
/* ---- 3 barcode denied layout, toast, placeholder ---- */
'#vbkBarcodeModal{width:100vw!important;max-width:100vw!important;overflow-x:clip!important;animation:none!important;z-index:2147482000!important;background:#04060a!important}',
'#vbkBarcodeModal>div{width:100%!important;max-width:100%!important;min-width:0!important;margin:0!important;border-radius:0!important}',
'#barcodeCamStatus{white-space:normal!important;overflow:visible!important;overflow-wrap:anywhere!important;line-height:1.35!important;font-size:12px!important;width:100%!important;max-width:100%!important;height:auto!important}',
'#vbkBarcodeModal .truncate{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;overflow-wrap:anywhere!important}',
'#vbkBarcodeModal [class*="warning"],#vbkBarcodeModal [id*="Warn"],#vbkBarcodeModal [id*="warn"],#vbkBarcodeModal [id*="Banner"]{width:100%!important;max-width:100%!important;flex:1 1 100%!important;white-space:normal!important;overflow-wrap:anywhere!important;height:auto!important;min-height:0!important}',
'#vbkBarcodeModal input{flex:1 1 auto!important;min-width:0!important;max-width:100%!important}',
'#vbkBarcodeModal input::placeholder{font-size:11px!important}',
'#vbkBarcodeModal button,#vbkBarcodeModal select,#vbkBarcodeModal label{min-height:44px!important;max-width:100%!important;white-space:normal!important;overflow-wrap:anywhere!important}',
'body>div[class*="toast"],body>div[id*="toast"],body>div[id*="Toast"]{left:8px!important;right:8px!important;max-width:calc(100vw - 16px)!important;pointer-events:none!important;z-index:2147481000!important}',
/* ---- 4 switch fan centred, not right-anchored oversized ---- */
'#vbkModeSwitchFan{background:rgba(2,6,16,.82)!important;z-index:2147483000!important}',
'.vbk-ms-item{width:min(320px,calc(100vw - 32px))!important;max-width:calc(100vw - 32px)!important;height:48px!important;min-height:48px!important;opacity:1!important;background:#0b1526!important;color:#fff!important;border:2px solid rgba(255,255,255,.35)!important;border-radius:14px!important;overflow:hidden!important;white-space:nowrap!important}',
'.vbk-ms-item.current{opacity:1!important;border:2px solid #f5d076!important;background:#1c1607!important;color:#fff4cc!important}',
/* ---- 5 main: Customer Book/VTeam fit, tab icons, sticky opaque ---- */
'#modeToggleTrack{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;width:100%!important;max-width:100%!important;gap:4px!important;padding:4px!important;overflow:visible!important}',
'#modeToggleTrack>button{min-width:0!important;padding:9px 2px!important;font-size:11px!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.15!important}',
'#btnVTeamMode{position:relative!important;overflow:visible!important}',
'#btnVTeamMode .vbk-lock-badge,#btnVTeamMode span{position:static!important;transform:none!important}',
'.vbk-tab-rail-simple,.vbk-tab-rail-advance{display:grid!important;grid-auto-flow:column!important;grid-auto-columns:minmax(0,1fr)!important;width:100%!important;max-width:100%!important;overflow:visible!important}',
'.vbk-tab-rail-simple>button,.vbk-tab-rail-advance>button{min-width:0!important;padding:8px 2px!important;font-size:11px!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.15!important}',
'[id^="simTab_"],[id^="advModeTab_"]{min-width:0!important;overflow:visible!important;white-space:normal!important}',
'.sticky,[class*="sticky"]{background-color:#070d1a!important;background-image:none!important;backdrop-filter:none!important;opacity:1!important}',
/* ---- 6 loose flush, toggle one line, rate label with input ---- */
'#simSec_loose{width:100%!important;max-width:100%!important;padding-left:0!important;padding-right:0!important;margin-left:0!important;margin-right:0!important;overflow-x:clip!important}',
'#simSec_loose>div,#simSec_loose .glass-card{width:100%!important;max-width:100%!important;margin-left:0!important;margin-right:0!important;border-radius:0!important}',
'#vbkLooseToggle{display:flex!important;gap:6px!important;width:100%!important}',
'#vbkLooseToggle>button{flex:1 1 0!important;min-width:0!important;min-height:48px!important;white-space:nowrap!important;font-size:12px!important;padding:6px 2px!important;overflow:hidden!important;text-overflow:ellipsis!important}',
'#vbkLooseRateFixBar{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:8px!important;width:100%!important;max-width:100%!important}',
'#vbkLooseRateFixBar label,#vbkLooseRateFixBar>span:first-child{flex:0 0 auto!important;white-space:nowrap!important}',
'#vbkLooseRateFixBar input{flex:1 1 120px!important;min-width:0!important;width:auto!important}',
'#vbkLooseRateFixStatus{flex:1 1 100%!important;display:block!important;width:100%!important;white-space:normal!important;margin:0!important}',
/* ---- 7 photo header row, equal widths, opaque over main ---- */
'#vbkPhotoBillingModal{background:#04060a!important;backdrop-filter:none!important;padding:0!important;overflow-x:clip!important;animation:none!important;z-index:2147482000!important}',
'#vbkPhotoBillingModal>div{width:100%!important;max-width:100%!important;max-height:100dvh!important;height:100dvh!important;margin:0!important;border-radius:0!important}',
'#photoBillHeroStage{width:100%!important;max-width:100%!important}',
'#vbkPhotoBillingModal .vbk-vision-lens-orb{flex:0 0 auto!important;margin:0!important}',
'#vbkPhotoBillingModal input[type=file]{display:none!important}',
'#vbkPhotoBillingModal .grid.grid-cols-2{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important;width:100%!important}',
'#vbkPhotoBillingModal .grid.grid-cols-2>button,#vbkPhotoBillingModal .grid.grid-cols-2>label{min-height:52px!important;height:52px!important;width:100%!important;display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:center!important;gap:6px!important;white-space:normal!important;text-align:center!important}',
'#vbkPhotoBillingModal .vbk-cross-tab,#vbkPhotoBillingModal .vbk-ms-trigger{min-height:44px!important;padding:6px 8px!important;font-size:11px!important;white-space:nowrap!important;flex:0 1 auto!important}',
'}'
].join('\n');
document.head.appendChild(css);
function txt(el){return (el&&el.textContent||'').trim();}
function killFx(){
 document.querySelectorAll('.u3d-ripple,.vbk-ripple-dot,.u3d-shockwave,.u3d-fly-comet').forEach(function(el){el.remove();});
}
function centreFan(){
 document.querySelectorAll('.vbk-ms-item').forEach(function(el){
  var w=Math.min(320,innerWidth-32);
  el.style.width=w+'px';
  el.style.left=Math.round((innerWidth-w)/2)+'px';
  el.style.opacity='1';
 });
}
/* Mic tap instant feedback (handler still runs) */
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('button');if(!b)return;
 if(b.id==='fsAiMicOrbBtn'||b.id==='fsAiMicPauseHeaderBtn'){
  b.classList.add('vbk-mic-tapped');
  var badge=document.getElementById('fsAiMicStateBadge');
  var words=document.getElementById('fsAiLiveWords');
  if(badge&&/OFF/i.test(badge.textContent)){badge.textContent='🟡 WAIT';}
  if(words&&/speak items/i.test(words.textContent))words.textContent='🎙️ Starting mic…';
  setTimeout(function(){
   b.classList.remove('vbk-mic-tapped');
   var bd=document.getElementById('fsAiMicStateBadge');
   if(bd&&/OFF|WAIT/i.test(bd.textContent)){
     bd.textContent='🔴 OFF — tap mic / allow permission';
     var w=document.getElementById('fsAiLiveWords');
     if(w)w.textContent='🎙️ Mic OFF — allow microphone permission, then tap mic again.';
   }
  },1400);
 }
 if(b.classList&&b.classList.contains('vbk-ms-trigger')){setTimeout(centreFan,30);setTimeout(centreFan,150);}
},true);
/* Voice Exit FIRST, instant, no transition, no renderAll freeze */
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('button');if(!b)return;
 var vc=document.getElementById('vbkFullBillingAiModal');
 if(!vc||vc.classList.contains('hidden')||!vc.contains(b))return;
 var oc=b.getAttribute('onclick')||'';
 if(b.id!=='vbkVoiceExitBtn'&&!/stopFullBillingAiV62/.test(oc))return;
 if(/v2OpenGoToBill/.test(oc))return;
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 killFx();
 vc.classList.remove('vbk-voice-opening');
 vc.classList.add('hidden');
 vc.style.display='none';vc.style.pointerEvents='none';vc.style.animation='none';vc.style.transition='none';
 try{vc.getAnimations&&vc.getAnimations().forEach(function(a){a.cancel();});}catch(_){}
 var fan=document.getElementById('vbkModeSwitchFan');if(fan)fan.classList.remove('open');
 var d=document.getElementById('vbkVoiceOptionsDrawer');if(d)d.classList.remove('open');
 requestAnimationFrame(function(){requestAnimationFrame(function(){
  killFx();
  var origRender=window.renderAll;
  try{window.renderAll=function(){};}catch(_){}
  try{if(typeof window.stopFullBillingAiV62==='function')window.stopFullBillingAiV62();}catch(_){}
  try{if(origRender)window.renderAll=origRender;}catch(_){}
  try{if(window.speechSynthesis)speechSynthesis.cancel();}catch(_){}
  killFx();
  document.querySelectorAll('body>div').forEach(function(el){
   var t=txt(el);
   if(/Listening|Mic Live|speak now/i.test(t)&&t.length<120&&getComputedStyle(el).position==='fixed'){
    el.style.display='none';el.style.pointerEvents='none';
   }
  });
 });});
},true);
/* photo header: icon inline with title, not above */
function fixPhotoHeader(){
 var m=document.getElementById('vbkPhotoBillingModal');if(!m||m.classList.contains('hidden'))return;
 var orb=m.querySelector('.vbk-vision-lens-orb');
 if(orb&&orb.parentElement){
  var p=orb.parentElement;
  p.style.display='flex';p.style.flexDirection='row';p.style.alignItems='center';
  p.style.justifyContent='center';p.style.gap='10px';p.style.width='100%';
 }
}
function enforce(){try{killFx();centreFan();fixPhotoHeader();
 var vc=document.getElementById('vbkFullBillingAiModal');
 if(vc&&!vc.classList.contains('hidden')&&vc.style.display==='none'){vc.style.display='';vc.style.pointerEvents='';}
}catch(e){}}
setInterval(enforce,900);enforce();
window.vbkPhoneFix5=enforce;
})();
