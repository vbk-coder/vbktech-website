/* Step104 audit fix: version, non-blocking alert, lazy img, tiny-text/input floor, dup-id, console silence */
(function(){'use strict';
var VERSION='2027.01.03.1';window.VSMART_APP_VERSION=VERSION;
try{console.log=function(){};console.debug=function(){};}catch(e){}
/* alert -> toast (app block aagadhu, mic/train nikkaadhu) */
var nativeAlert=window.alert;
window.alert=function(msg){try{var t=String(msg==null?'':msg);if(!t)return;
 if(typeof window.toast==='function'){window.toast(t);return;}
 var d=document.createElement('div');d.textContent=t;
 d.style.cssText='position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:99999;max-width:92vw;background:#111827;color:#fff;border:1px solid #f59e0b;border-radius:14px;padding:12px 16px;font:600 14px system-ui;box-shadow:0 10px 30px rgba(0,0,0,.5);white-space:pre-wrap';
 document.body.appendChild(d);setTimeout(function(){d.remove();},4500);
}catch(e){try{nativeAlert(msg);}catch(_){}}};
var css=document.createElement('style');css.id='step104-css';
css.textContent='[class*="text-[10px]"]{font-size:11px!important}'
 +'@media (max-width:768px){input,select,textarea{font-size:16px!important}}';
(document.head||document.documentElement).appendChild(css);
function fix(root){try{
 (root.querySelectorAll?root.querySelectorAll('img'):[]).forEach(function(im){
   if(!im.getAttribute('loading'))im.setAttribute('loading','lazy');
   if(!im.getAttribute('decoding'))im.setAttribute('decoding','async');
   if(!im.getAttribute('alt'))im.setAttribute('alt','');});
 ['vbkFeedbackTypeSuggestion','vbkFeedbackTypeReport'].forEach(function(id){
   var all=document.querySelectorAll('#'+id);
   for(var i=1;i<all.length;i++){all[i].id=id+'_dup'+i;all[i].dataset.feedbackType=id.replace('vbkFeedbackType','');}});
}catch(e){}}
function versionText(){try{document.querySelectorAll('body *').forEach(function(el){
 if(el.children.length===0&&el.textContent&&(el.textContent.indexOf('2026.12.30.3')>=0||el.textContent.indexOf('2027.01.02.1')>=0))
  el.textContent=el.textContent.replace(/2026\.12\.30\.3|2027\.01\.02\.1/g,VERSION);});}catch(e){}}
function boot(){fix(document);versionText();
 var pending=false;
 new MutationObserver(function(){if(pending)return;pending=true;
  requestAnimationFrame(function(){pending=false;fix(document);});})
  .observe(document.body,{childList:true,subtree:true});
 setTimeout(versionText,1500);setTimeout(versionText,4000);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
