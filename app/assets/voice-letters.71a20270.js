(function(){'use strict';
/* Step71: spoken words mirror mattum. Section open/close Controls
   state dhaan decide pannum — inga force-open / interval illa
   (700ms force-open dhaan Controls open-close flicker root). */
var style=document.createElement('style');
style.textContent='#vbkFullBillingAiModal #fsAiLiveWords{display:block!important;visibility:visible!important;opacity:1!important;width:100%!important;min-height:44px!important;max-height:72px!important;overflow-y:auto!important;font-size:15px!important;line-height:1.35!important;white-space:normal!important;overflow-wrap:anywhere!important}'
+'#billingLiveSpokenCaption{display:flex!important;visibility:visible!important;opacity:1!important;min-height:36px!important;font-size:14px!important;white-space:normal!important;overflow-wrap:anywhere!important}';
document.head.appendChild(style);
var last='';
function show(text){
  var msg=String(text||'').trim();
  var out=msg?(msg.indexOf('🎤')===0?msg:'🎤 '+msg):'';
  if(out===last)return;
  last=out;
  var live=document.getElementById('fsAiLiveWords');
  if(live&&out){live.classList.remove('hidden');live.textContent=out;}
  var cap=document.getElementById('billingLiveSpokenCaption');
  if(cap&&out){cap.classList.remove('hidden');cap.textContent=out;}
}
function wrap(){
  if(window.setBillingAiCaption&&!window.setBillingAiCaption._voiceLetters71){
    var orig=window.setBillingAiCaption;
    var wrapped=function(txt){try{orig(txt);}catch(_){}show(txt);};
    wrapped._voiceLetters71=true;
    window.setBillingAiCaption=wrapped;
    return true;
  }
  return !!(window.setBillingAiCaption&&window.setBillingAiCaption._voiceLetters71);
}
if(!wrap()){
  var tries=0;
  var iv=setInterval(function(){if(wrap()||++tries>20)clearInterval(iv);},500);
}
})();
