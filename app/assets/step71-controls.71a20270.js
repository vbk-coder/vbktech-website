(function(){'use strict';
/* Step71: Controls thana open-close flicker guard + mic ON indication.
   Desired state = Controls button aria-expanded (step69 own pannum).
   Vera yaarum section class/display maathina, paint-ku munnadiye
   (MutationObserver microtask) desired state-ku thirumba kondu varum —
   user-ku flicker theriyadhu. Mic badge: 🟢 MIC ON / 🔴 MIC OFF clear. */
var style=document.createElement('style');
style.textContent=
 '#vbkFullBillingAiModal #fsAiMicStateBadge{display:inline-flex!important;align-items:center!important;gap:6px!important;visibility:visible!important;opacity:1!important;font-size:13px!important;font-weight:800!important;padding:5px 14px!important;border-radius:999px!important}'
 +'#vbkFullBillingAiModal #fsAiMicStateBadge.vbk-mic-on{background:#052e16!important;color:#4ade80!important;border:1px solid #22c55e!important;box-shadow:0 0 12px rgba(34,197,94,.55)!important}'
 +'#vbkFullBillingAiModal #fsAiMicStateBadge.vbk-mic-off{background:#2a0a0a!important;color:#f87171!important;border:1px solid #ef4444!important;box-shadow:none!important}'
 +'#vbkFullBillingAiModal #fsAiMicOrbBtn.vbk-mic-on{box-shadow:0 0 0 3px #22c55e,0 0 18px rgba(34,197,94,.7)!important}'
 +'#vbkFullBillingAiModal #fsAiMobSecBtn_live.vbk-mic-on{border:2px solid #22c55e!important;box-shadow:0 0 12px rgba(34,197,94,.55)!important}'
 +'#vbkFullBillingAiModal #fsAiMobSecBtn_live.vbk-mic-on::after{content:" 🟢 MIC ON";color:#4ade80;font-weight:900}'
 +'#vbkFullBillingAiModal #fsAiMobSecBtn_live.vbk-mic-off::after{content:" 🔴 MIC OFF";color:#f87171;font-weight:900}';
document.head.appendChild(style);

function el(id){return document.getElementById(id);}
function isPhone(){return window.innerWidth<=767;}
function modalVisible(){var m=el('vbkFullBillingAiModal');return !!(m&&!m.classList.contains('hidden')&&m.style.display!=='none');}
function desiredOpen(){
  if(!isPhone())return true;
  var btn=el('fsAiMobSecBtn_live');
  return !!(btn&&btn.getAttribute('aria-expanded')==='true');
}
var enforcing=false;
function enforce(){
  if(enforcing)return;
  var sec=el('fsAiLiveSectionMob');
  if(!sec)return;
  var open=desiredOpen();
  var disp=open?'flex':'none';
  if(sec.classList.contains('is-open')===open&&sec.style.display===disp)return;
  enforcing=true;
  sec.classList.toggle('is-open',open);
  sec.style.display=disp;
  enforcing=false;
}
function micOn(){
  return modalVisible()&&!!(window.isListening||window.continuousVoiceActive);
}
function syncMic(){
  var on=micOn();
  var b=el('fsAiMicStateBadge');
  if(b){
    var label=on?'🟢 MIC ON':'🔴 MIC OFF';
    if(b.textContent!==label)b.textContent=label;
    b.classList.toggle('vbk-mic-on',on);
    b.classList.toggle('vbk-mic-off',!on);
    b.setAttribute('aria-label',on?'Microphone on, listening':'Microphone off');
  }
  var orb=el('fsAiMicOrbBtn');
  if(orb)orb.classList.toggle('vbk-mic-on',on);
  var btn=el('fsAiMobSecBtn_live');
  if(btn){btn.classList.toggle('vbk-mic-on',on);btn.classList.toggle('vbk-mic-off',!on);}
}
function watch(){
  var sec=el('fsAiLiveSectionMob'),btn=el('fsAiMobSecBtn_live'),m=el('vbkFullBillingAiModal');
  if(!sec||!btn||!m)return false;
  new MutationObserver(enforce).observe(sec,{attributes:true,attributeFilter:['class','style']});
  new MutationObserver(enforce).observe(btn,{attributes:true,attributeFilter:['aria-expanded']});
  new MutationObserver(function(){enforce();syncMic();}).observe(m,{attributes:true,attributeFilter:['class','style']});
  enforce();syncMic();
  return true;
}
if(!watch()){
  var tries=0;
  var iv=setInterval(function(){if(watch()||++tries>20)clearInterval(iv);},500);
}
setInterval(syncMic,500);
window.addEventListener('resize',enforce);
})();
