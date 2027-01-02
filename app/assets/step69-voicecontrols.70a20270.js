(function(){'use strict';
/* Step70: Controls open/close ore state, interval sanda illa.
   Manual Entry / Controls tab flicker + lag fix. Offline button remove.
   Phone: Controls press -> keezha words tab open, thirumba press -> close.
   Mic engine touch pannala — pazhaya mic appadiye accurate-a work aagum. */
var style=document.createElement('style');
style.textContent=
 '#vbkFullBillingAiModal #fsAiOfflineVoiceBtn{display:none!important}'
 +'@media (max-width:767px){'
 +'#vbkFullBillingAiModal #fsAiLiveSectionMob:not(.is-open){display:none!important}'
 +'#vbkFullBillingAiModal #fsAiLiveSectionMob.is-open{display:flex!important;flex-direction:column!important;visibility:visible!important;opacity:1!important}'
 +'}';
document.head.appendChild(style);

var desiredOpen=false;
var wasVisible=false;
function el(id){return document.getElementById(id);}
function isPhone(){return window.innerWidth<=767;}
function modalVisible(){var m=el('vbkFullBillingAiModal');return !!(m&&!m.classList.contains('hidden')&&m.style.display!=='none');}

function apply(){
  var off=el('fsAiOfflineVoiceBtn');
  if(off&&off.style.display!=='none'){off.style.display='none';off.disabled=true;off.setAttribute('aria-hidden','true');}
  var visible=modalVisible();
  if(visible&&!wasVisible)desiredOpen=false; /* fresh open: closed, Controls press dhaan open */
  wasVisible=visible;
  var sec=el('fsAiLiveSectionMob');
  var btn=el('fsAiMobSecBtn_live');
  if(!sec)return;
  var open=!isPhone()||desiredOpen;
  if(sec.classList.contains('is-open')!==open)sec.classList.toggle('is-open',open);
  var disp=open?'flex':'none';
  if(sec.style.display!==disp)sec.style.display=disp;
  if(btn){
    var label=desiredOpen?'🎙️ Controls ▴':'🎙️ Controls ▾';
    if(btn.textContent!==label)btn.textContent=label;
    btn.setAttribute('aria-expanded',desiredOpen?'true':'false');
  }
}
function toggleControls(){
  desiredOpen=!desiredOpen;
  if(desiredOpen){var tools=el('fsAiMobileControlsWrap');if(tools)tools.classList.remove('is-open');}
  apply();
}
document.addEventListener('click',function(ev){
  var t=ev.target&&ev.target.closest?ev.target.closest('#fsAiMobSecBtn_live'):null;
  if(!t)return;
  ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation();
  toggleControls();
},true);
if(typeof window.toggleFsAiMobSection==='function'&&!window.toggleFsAiMobSection._step70){
  var origToggle=window.toggleFsAiMobSection;
  var wrapped=function(which){
    if(which==='live'){toggleControls();return;}
    origToggle(which);
    if(which==='tools')desiredOpen=false;
    apply();
  };
  wrapped._step70=true;
  window.toggleFsAiMobSection=wrapped;
}
/* modal open/close mattum observe — 120ms interval illa, lag illa */
function watch(){
  var m=el('vbkFullBillingAiModal');
  if(!m)return false;
  new MutationObserver(function(){apply();}).observe(m,{attributes:true,attributeFilter:['class','style']});
  apply();
  return true;
}
if(!watch()){
  var tries=0;
  var iv=setInterval(function(){if(watch()||++tries>20)clearInterval(iv);},500);
}
window.addEventListener('resize',apply);
})();
