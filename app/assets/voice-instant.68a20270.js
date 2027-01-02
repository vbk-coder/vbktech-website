(function(){'use strict';
/* Step 17: voice instant open, spoken words always visible, only mic observing state. */
var style=document.createElement('style');
style.textContent=
 /* spoken words: beat the :not(.is-open) phone rule that hid the live section */
 '#vbkFullBillingAiModal #fsAiLiveSectionMob,#vbkFullBillingAiModal #fsAiLiveSectionMob:not(.is-open){display:flex!important;flex-direction:column!important;gap:6px!important;visibility:visible!important;opacity:1!important}'
 +'#vbkFullBillingAiModal #fsAiLiveSectionMob{position:sticky!important;bottom:0!important;z-index:30!important;background:#070b16!important;padding:6px 0!important}'
 +'#vbkFullBillingAiModal #fsAiLiveWords{display:block!important;visibility:visible!important;opacity:1!important;width:100%!important;min-height:44px!important;max-height:76px!important;overflow-y:auto!important;font-size:16px!important;line-height:1.35!important;white-space:normal!important;overflow-wrap:anywhere!important}'
 +'#billingLiveSpokenCaption{display:flex!important;visibility:visible!important;opacity:1!important;min-height:36px!important;font-size:15px!important;white-space:normal!important;overflow-wrap:anywhere!important}'
 /* no open animation delay */
 +'#vbkFullBillingAiModal{animation:none!important;transition:none!important}'
 /* top labels vendam: mic observing label remove (step68) */
 +'#vbkFullBillingAiModal #fsAiStatusLine,#vbkFullBillingAiModal #v183ModalNetBadge{display:none!important}'
 +'#vbkFullBillingAiModal #fsAiMicStateBadge{display:inline-flex!important;visibility:visible!important;opacity:1!important;font-size:11px!important;padding:3px 10px!important}';
document.head.appendChild(style);

function modal(){return document.getElementById('vbkFullBillingAiModal');}
function showWords(text){
  var msg=String(text||'').trim();
  var section=document.getElementById('fsAiLiveSectionMob');
  if(section){section.classList.add('is-open');section.classList.remove('hidden');section.style.display='flex';}
  var live=document.getElementById('fsAiLiveWords');
  if(live){
    live.classList.remove('hidden');live.style.display='block';
    if(msg)live.textContent=msg.indexOf('🎤')===0?msg:'🎤 '+msg;
    else if(!live.textContent.trim())live.textContent='🎤 Speak — your words appear here';
  }
  var cap=document.getElementById('billingLiveSpokenCaption');
  if(cap){cap.classList.remove('hidden');cap.style.display='flex';if(msg)cap.textContent=msg.indexOf('🎤')===0?msg:'🎤 '+msg;}
}
/* mirror every caption update into the words box */
function wrapCaption(){
  if(window.setBillingAiCaption&&!window.setBillingAiCaption._voiceInstant){
    var orig=window.setBillingAiCaption;
    var wrapped=function(txt){try{orig(txt);}catch(_){}showWords(txt);};
    wrapped._voiceInstant=true;
    window.setBillingAiCaption=wrapped;
  }
}
/* step68: "Mic observing" / speech-recognition label remove only */
function cleanLabels(){
  document.querySelectorAll('*').forEach(function(e){
    if(e.children.length===0&&(/speech\s*recognition/i.test(e.textContent||'')||/mic\s*observing/i.test(e.textContent||''))){
      e.textContent='';e.style.display='none';
    }
  });
  var badge=document.getElementById('fsAiMicStateBadge');
  if(badge){badge.style.display=/mic\s*observing|speech\s*recognition/i.test(badge.textContent||'')?'none':'inline-flex';}
}
/* instant open: show the voice screen on pointerdown, before click handler runs;
   original handler then starts the mic immediately on click (ms later). */
function instantShow(){
  var m=modal();if(!m)return;
  m.classList.remove('hidden');m.style.display='flex';
  showWords('');
}
/* step63: pointerdown modal-show removed - old click flow.
   Controls press -> section open, spoken text keezha sticky visible. */
document.addEventListener('click',function(ev){
  var t=ev.target&&ev.target.closest?ev.target.closest('#fsAiMobSecBtn_live'):null;
  if(t)setTimeout(function(){showWords('');},60);
},true);

wrapCaption();showWords('');cleanLabels();
setInterval(function(){
  wrapCaption();
  var m=modal();
  if(m&&!m.classList.contains('hidden')){showWords('');cleanLabels();}
},500);
})();
