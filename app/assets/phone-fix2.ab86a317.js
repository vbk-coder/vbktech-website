/* Phone fix2 — final override, loaded LAST after app-22 so late re-renders
   cannot undo it. Fixes live phone audit: switch position consistent,
   voice simplified + banners gone, truncation, sticky opaque, train width,
   duplicates, button fit 320-430px. */
(function(){'use strict';if(window.__vbkPhoneFix2)return;window.__vbkPhoneFix2=true;
var css=document.createElement('style');css.id='vbkPhoneFix2Css';
css.textContent=[
'@media(max-width:640px){',
'html,body{overflow-x:clip!important}',
/* sticky opaque, no ghosting */
'[class*="sticky"],.sticky{background-color:#070d1a!important;backdrop-filter:none!important}',
/* header tabs: no truncate/overlap */
'#vbkModeTabs,#vbkSimpleTabs{display:grid!important;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px;width:100%}',
'button{max-width:100%}',
/* main manual bar: heading only — no Switch, no Barcode Machine toggle */
'#vbkManualModeBar{display:flex!important;align-items:center!important;justify-content:flex-start!important;flex-wrap:nowrap!important;width:100%;max-width:100%;min-height:44px;box-sizing:border-box;padding:6px 8px!important;overflow:visible!important}',
'#vbkManualModeBar>*{min-width:0!important;position:static!important;transform:none!important}',
'#vbkManualModeBar .vbk-manual-heading{display:block;font-weight:900;font-size:15px;line-height:1.2;color:#fff4cc;white-space:nowrap;overflow:visible}',
'#vbkManualModeBar .vbk-ms-trigger,#vbkManualModeBar .vbk-switch-btn,#vbkManualModeBar [data-vbk-switch],#vbkManualModeBar [data-vbk-gun-toggle]{display:none!important}',
/* switch fan clamp inside screen, opaque current row */
'.vbk-switch-fan,#vbkSwitchFan,[class*="switch-fan"]{max-width:calc(100vw - 16px)!important;right:8px!important;left:auto!important;z-index:9999!important}',
'.vbk-switch-fan button,#vbkSwitchFan button{width:100%!important;min-height:48px!important;opacity:1!important;background:#0b1526!important;color:#fff!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
/* train full width, no black gaps/clip */
'[class*="b2b"][class*="train"],[id*="b2bTrain"],[class*="train-track"]{width:100%!important;max-width:100%!important;overflow:hidden!important}',
/* barcode/photo/loose/voice headers: switch top-right consistent */
'#vbkBarcodeModal button,#vbkPhotoBillingModal button,#vbkFullBillingAiModal button{min-height:44px!important;white-space:normal!important;word-break:break-word;line-height:1.15!important}',
'#vbkBarcodeModal input::placeholder{font-size:13px!important}',
'#vbkPhotoBillingModal input[type=file]{width:100%!important;min-height:44px!important}',
/* voice: no huge empty gap, controls fit */
'#vbkFullBillingAiModal{overflow-x:clip!important}',
'#vbkFullBillingAiModal .vbk-switch-btn{flex:0 0 auto!important}',
'}'
].join('\n');
document.head.appendChild(css);

function txt(el){return (el&&el.textContent||'').trim();}
function hide(el){if(el&&el.style.display!=='none')el.style.display='none';}

function enforce(){
 try{
  /* 0. Main bar: heading only; remove Switch + gun toggle if re-injected */
  var mbar=document.getElementById('vbkManualModeBar');
  if(mbar){
    mbar.querySelectorAll('[data-vbk-ms-trigger],[data-vbk-gun-toggle],.vbk-ms-trigger,.vbk-gun-toggle').forEach(function(el){el.remove();});
    if(!mbar.querySelector('.vbk-manual-heading'))mbar.innerHTML='<span class="vbk-manual-heading">🧾 Manual Billing</span>';
    try{localStorage.setItem('vbkGunToggle_manual','1');}catch(_){}
  }
  /* 1. Listening/Mic Live banners: hide fixed/absolute banners anywhere */
  document.querySelectorAll('body>div,body>section').forEach(function(el){
    var t=txt(el);if(t.length>90)return;
    if(/Listening|Mic Live|speak now/i.test(t)&&!/Grand Total|Cart/i.test(t)){
      var cs=getComputedStyle(el);
      if(cs.position==='fixed'||cs.position==='absolute')hide(el);
    }
  });
  /* 2. Voice simplified: if Options drawer exists, move stray control rows in */
  var modal=document.getElementById('vbkFullBillingAiModal');
  var drawer=document.getElementById('vbkVoiceOptionsDrawer');
  if(modal&&drawer&&!modal.classList.contains('hidden')){
    modal.querySelectorAll('button').forEach(function(b){
      var t=txt(b);
      if(/^(More|Hide|Pause|Offline|Read|Controls|Tools|Stocks|Loose|New|Log|Ext)$/i.test(t)&&!drawer.contains(b)){
        drawer.appendChild(b.parentElement&&b.parentElement.children.length<=6?b.parentElement:b);
      }
    });
    /* duplicate VM/VAUTO: keep first pair */
    var seen={};
    modal.querySelectorAll('button').forEach(function(b){
      var t=txt(b);if(/^(VM|VAUTO)\b/.test(t)){if(seen[t])hide(b);seen[t]=1;}
    });
  }
  /* 3. Duplicates: Quick Board Add item keep 1, offers keep 1 per text */
  var seen2={};
  document.querySelectorAll('button').forEach(function(b){
    var t=txt(b);
    if(/^\+?\s*Add item$/i.test(t)){if(seen2.add)hide(b);seen2.add=1;}
  });
  /* 4. Photo close labelled Exit */
  ['vbkPhotoBillingModal','vbkFullPhotoLiveModalV73'].forEach(function(id){
    var m=document.getElementById(id);if(!m)return;
    m.querySelectorAll('button').forEach(function(b){
      if(/^[✕×xX]$/.test(txt(b))){b.textContent='✕ Exit';b.style.minWidth='72px';}
    });
  });
  /* 5. Switch fan clamp */
  document.querySelectorAll('.vbk-switch-fan,#vbkSwitchFan').forEach(function(f){
    var r=f.getBoundingClientRect();
    if(r.right>innerWidth-8)f.style.left=Math.max(8,innerWidth-r.width-8)+'px';
    f.style.opacity='1';
  });
 }catch(e){}
}
/* Exit stops mic + banners */
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('button');if(!b)return;
 if(/Exit|Stop/i.test(txt(b))){
   setTimeout(function(){
     try{if(window.speechSynthesis)speechSynthesis.cancel();}catch(_){}
     document.querySelectorAll('body>div').forEach(function(el){
       if(/Listening|Mic Live|speak now/i.test(txt(el)))hide(el);
     });
   },300);
 }
},true);
setInterval(enforce,900);enforce();
document.addEventListener('DOMContentLoaded',enforce);
})();
