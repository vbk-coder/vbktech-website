(function(){'use strict';
/* Step69: Offline button remove. Phone-la Controls press panna keezha
   pesurathu words tab open/close aaganum (motha irundha mari).
   voice-instant interval words section-a force-open pannitu irundhadhu,
   adhaan Controls toggle work aagala — inga desired state enforce pannum. */
var style=document.createElement('style');
style.textContent=
 '#vbkFullBillingAiModal #fsAiOfflineVoiceBtn{display:none!important}'
 +'@media (max-width:767px){'
 +'#vbkFullBillingAiModal #fsAiLiveSectionMob:not(.is-open){display:none!important}'
 +'#vbkFullBillingAiModal #fsAiLiveSectionMob.is-open{display:flex!important;flex-direction:column!important;visibility:visible!important;opacity:1!important}'
 +'#vbkFullBillingAiModal #fsAiLiveSectionMob.is-open #fsAiLiveWords{display:block!important;visibility:visible!important;opacity:1!important}'
 +'}';
document.head.appendChild(style);

var desiredOpen=false;
var wasVisible=false;
function el(id){return document.getElementById(id);}
function isPhone(){return window.innerWidth<=767;}
function modalVisible(){var m=el('vbkFullBillingAiModal');return !!(m&&!m.classList.contains('hidden')&&m.style.display!=='none');}

function enforce(){
  var off=el('fsAiOfflineVoiceBtn');
  if(off){off.style.display='none';off.disabled=true;off.setAttribute('aria-hidden','true');off.removeAttribute('onclick');}
  var visible=modalVisible();
  if(visible&&!wasVisible)desiredOpen=false; /* fresh open: Controls press panna dhaan words tab */
  wasVisible=visible;
  var cap=el('billingLiveSpokenCaption');
  if(cap&&visible)cap.style.display='none'; /* empty observing bar duplicate vendam */
  var sec=el('fsAiLiveSectionMob');
  var btn=el('fsAiMobSecBtn_live');
  if(!sec)return;
  if(!isPhone()){
    sec.classList.add('is-open');sec.style.display='flex';
    if(btn)btn.setAttribute('aria-expanded','true');
    return;
  }
  sec.classList.toggle('is-open',desiredOpen);
  sec.classList.remove('hidden');
  sec.style.display=desiredOpen?'flex':'none';
  var words=el('fsAiLiveWords');
  if(words&&desiredOpen){
    words.classList.remove('hidden');words.style.display='block';
    if(!words.textContent.trim())words.textContent='🎤 Speak — your words appear here';
  }
  if(btn){
    btn.textContent=desiredOpen?'🎙️ Controls ▴':'🎙️ Controls ▾';
    btn.setAttribute('aria-expanded',desiredOpen?'true':'false');
  }
}
function toggleControls(){
  desiredOpen=!desiredOpen;
  var tools=el('fsAiMobileControlsWrap');
  if(desiredOpen&&tools)tools.classList.remove('is-open');
  enforce();
  if(desiredOpen){
    var sec=el('fsAiLiveSectionMob');
    if(sec&&sec.scrollIntoView)try{sec.scrollIntoView({behavior:'smooth',block:'nearest'});}catch(_){sec.scrollIntoView();}
  }
}
/* capture: pazhaya inline toggle + voice-instant force-open rendu-me bypass */
document.addEventListener('click',function(ev){
  var t=ev.target&&ev.target.closest?ev.target.closest('#fsAiMobSecBtn_live'):null;
  if(!t)return;
  ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation();
  toggleControls();
},true);
/* vera edathula irundhu toggleFsAiMobSection('live') vandhaalum same state */
if(typeof window.toggleFsAiMobSection==='function'&&!window.toggleFsAiMobSection._step69){
  var origToggle=window.toggleFsAiMobSection;
  var wrapped=function(which){
    if(which==='live'){toggleControls();return;}
    origToggle(which);
    if(which==='tools')desiredOpen=false;
    enforce();
  };
  wrapped._step69=true;
  window.toggleFsAiMobSection=wrapped;
}
enforce();
setInterval(enforce,120);
})();
