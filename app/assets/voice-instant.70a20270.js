(function(){'use strict';
/* Step70: words mirror mattum. Section open/close Controls state dhaan
   decide pannum — inga force-open panna maaten (step69-oda sanda dhaan
   open-close flicker + lag). Heavy querySelectorAll('*') scan-um illa. */
var style=document.createElement('style');
style.textContent=
 '@media (min-width:768px){#vbkFullBillingAiModal #fsAiLiveSectionMob{display:flex!important;flex-direction:column!important;gap:6px!important;visibility:visible!important;opacity:1!important}}'
 +'#vbkFullBillingAiModal #fsAiLiveWords{display:block!important;visibility:visible!important;opacity:1!important;width:100%!important;min-height:44px!important;max-height:76px!important;overflow-y:auto!important;font-size:16px!important;line-height:1.35!important;white-space:normal!important;overflow-wrap:anywhere!important}'
 +'#vbkFullBillingAiModal{animation:none!important;transition:none!important}'
 +'#vbkFullBillingAiModal #fsAiStatusLine,#vbkFullBillingAiModal #v183ModalNetBadge{display:none!important}'
 +'#vbkFullBillingAiModal #fsAiMicStateBadge{display:inline-flex!important;visibility:visible!important;opacity:1!important;font-size:11px!important;padding:3px 10px!important}';
document.head.appendChild(style);

var lastText='';
function showWords(text){
  var msg=String(text||'').trim();
  var out=msg?(msg.indexOf('🎤')===0?msg:'🎤 '+msg):'';
  if(out===lastText)return; /* same interim repeat-na DOM touch illa = lag illa */
  lastText=out;
  var live=document.getElementById('fsAiLiveWords');
  if(live&&out)live.textContent=out;
  var cap=document.getElementById('billingLiveSpokenCaption');
  if(cap&&out)cap.textContent=out;
}
function wrapCaption(){
  if(window.setBillingAiCaption&&!window.setBillingAiCaption._voiceInstant70){
    var orig=window.setBillingAiCaption;
    var wrapped=function(txt){try{orig(txt);}catch(_){}showWords(txt);};
    wrapped._voiceInstant70=true;
    window.setBillingAiCaption=wrapped;
    return true;
  }
  return !!(window.setBillingAiCaption&&window.setBillingAiCaption._voiceInstant70);
}
if(!wrapCaption()){
  var tries=0;
  var iv=setInterval(function(){if(wrapCaption()||++tries>20)clearInterval(iv);},500);
}
})();
