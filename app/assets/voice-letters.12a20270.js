(function(){'use strict';
/* Step 12: spoken words must always be visible in Voice Billing. */
var style=document.createElement('style');
style.textContent='#vbkFullBillingAiModal #fsAiLiveSectionMob{display:flex!important;flex-direction:column!important;gap:6px!important}'
+'#vbkFullBillingAiModal #fsAiLiveWords{display:block!important;visibility:visible!important;opacity:1!important;width:100%!important;min-height:44px!important;max-height:72px!important;overflow-y:auto!important;font-size:15px!important;line-height:1.35!important;white-space:normal!important;overflow-wrap:anywhere!important}'
+'#billingLiveSpokenCaption{display:flex!important;visibility:visible!important;opacity:1!important;min-height:36px!important;font-size:14px!important;white-space:normal!important;overflow-wrap:anywhere!important}';
document.head.appendChild(style);
function show(text){
  var msg=String(text||'').trim();
  var live=document.getElementById('fsAiLiveWords');
  var section=document.getElementById('fsAiLiveSectionMob');
  if(section){section.classList.add('is-open');section.classList.remove('hidden');}
  if(live){
    live.classList.remove('hidden');
    if(msg)live.textContent=msg.indexOf('🎤')===0?msg:'🎤 '+msg;
    else if(!live.textContent.trim())live.textContent='🎤 Speak items — your words will appear here...';
  }
  var cap=document.getElementById('billingLiveSpokenCaption');
  if(cap){cap.classList.remove('hidden');if(msg)cap.textContent=msg.indexOf('🎤')===0?msg:'🎤 '+msg;}
}
function wrap(){
  if(window.setBillingAiCaption&&!window.setBillingAiCaption._voiceLetters){
    var orig=window.setBillingAiCaption;
    var wrapped=function(txt){try{orig(txt);}catch(_){}show(txt);};
    wrapped._voiceLetters=true;
    window.setBillingAiCaption=wrapped;
  }
}
wrap();show('');
setInterval(function(){
  wrap();
  var modal=document.getElementById('vbkFullBillingAiModal');
  if(modal&&!modal.classList.contains('hidden'))show('');
},700);
})();
