/* Step58 phone faults: speed pill overlap, blank coaches, voice LIVE wrong,
   swipe AI accidental, header ghost, analysis dim, GST category mismatch */
(function(){'use strict';
var st=document.createElement('style');st.id='vbkStep58Style';
st.textContent=[
/* 1 speed pill: coaches-ku keezha thani space, overlap illa */
'#b2bTrainWrapSimple,#b2bTrainWrapAdvance{padding-bottom:38px!important}',
'@media(max-width:640px){#b2bTrainWrapSimple,#b2bTrainWrapAdvance{padding-bottom:36px!important;min-height:158px!important;max-height:166px!important}}',
'#b2bTrainWrapSimple .vbk-train-speed,#b2bTrainWrapAdvance .vbk-train-speed{bottom:4px!important;right:6px!important;z-index:9!important}',
/* 2 blank coaches: index body style dark text (#1c1005) dark coach mela —
   ID scope white text, ella coach-layum name+rate theriyum */
'#b2bTrainWrapSimple .vsmart-train-car,#b2bTrainWrapAdvance .vsmart-train-car{color:#fff!important}',
'#b2bTrainWrapSimple .vsmart-train-car .text-white,#b2bTrainWrapAdvance .vsmart-train-car .text-white{color:#fff!important;text-shadow:0 1px 2px rgba(0,0,0,.8)!important}',
'#b2bTrainWrapSimple .vsmart-train-car .text-slate-300,#b2bTrainWrapAdvance .vsmart-train-car .text-slate-300{color:#e2e8f0!important}',
'#b2bTrainWrapSimple .vsmart-train-car .text-emerald-300,#b2bTrainWrapAdvance .vsmart-train-car .text-emerald-300{color:#6ee7b7!important}',
'#b2bTrainWrapSimple .vsmart-train-car .text-amber-200,#b2bTrainWrapAdvance .vsmart-train-car .text-amber-200{color:#fde68a!important}',
/* 5 header ghost: sticky header/tab rail solid bg, keezha text theriyadhu */
'header.sticky,.vbk-top-bar{ background:#06080f!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
'html body .vbk-tab-rail-simple,html body .vbk-tab-rail-advance{background:#0b1120!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
/* 6 analysis dim text bright */
'#advSec_analysis{color:#e2e8f0!important}',
'#advSec_analysis .text-slate-400,#advSec_analysis .text-slate-500,#advSec_analysis .text-gray-400,#advSec_analysis .text-gray-500{color:#cbd5e1!important}',
'#advSec_analysis .text-slate-300,#advSec_analysis .text-gray-300{color:#f1f5f9!important}',
'#advModeTab_analysis{color:#e2e8f0!important}'
].join('\n');document.head.appendChild(st);

function $(id){return document.getElementById(id)}

/* 3 voice LIVE wrong: mic blocked-na flags clear + badge OFF */
function micOff(){
  window.isListening=false;window.continuousVoiceActive=false;
  if(typeof window.setVsmartMicStateBadge==='function')try{window.setVsmartMicStateBadge('off','OFF')}catch(e){}
  var b=$('fsAiMicStateBadge');if(b&&/LIVE/i.test(b.textContent||''))b.textContent='🎙️ Mic OFF';
}
if(!window.__s58Alert){
  window.__s58Alert=1;var _alert=window.alert;
  window.alert=function(msg){
    if(/microphone blocked|mic(rophone)?[^.]{0,40}(blocked|denied|allow)|allow microphone/i.test(String(msg||'')))micOff();
    return _alert.apply(this,arguments);
  };
}
function micPermCheck(){
  try{
    if(!navigator.permissions||!navigator.permissions.query)return;
    navigator.permissions.query({name:'microphone'}).then(function(p){
      if(p.state==='denied')micOff();
    }).catch(function(){});
  }catch(e){}
}

/* 4 swipe AI accidental: 28px scroll swipe AI open aachu.
   Ippo periya swipe (110px) mattum, voice modal open-na illa,
   button/input mela start panna illa. Double-tap pazhaya mari. */
var _sy=null,_sx=null,_trig=false,_lastTap=0;
window.handleVbkWakePointerDown=function(e){
  _sy=e.clientY;_sx=e.clientX;_trig=false;
};
window.handleVbkWakePointerMove=function(e){
  if(_sy===null||_trig)return;
  var dy=_sy-e.clientY,dx=Math.abs(e.clientX-_sx);
  if(dy>=110&&dx<60){
    var m=$('vbkFullBillingAiModal');
    if(m&&!m.classList.contains('hidden'))return;
    _trig=true;_sy=null;_lastTap=0;
    if(typeof window.openVbkSiriAi==='function')window.openVbkSiriAi();
  }
};
window.handleVbkWakePointerUp=function(e){
  if(_trig){_sy=null;return}
  _sy=null;
  if(e&&e.target&&e.target.closest&&e.target.closest('button,input,select,textarea,a'))return;
  var now=Date.now();
  if(now-_lastTap<=380){_lastTap=0;if(typeof window.openVbkSiriAi==='function')window.openVbkSiriAi()}
  else _lastTap=now;
};

/* 7 GST category mismatch: category "Other — GST 18%" aana GST box 5.
   Category select panna / load-la GST box category GST-ku sync.
   User GST box manual-a maathina adha thodadhu (category maathina reset). */
var PAIRS=[['newProdCategory','newProdGstPct'],['editStkCat','editStkGstPct'],['looseCategorySel','looseGstPct']];
function gstSync(){
  PAIRS.forEach(function(pr){
    var sel=$(pr[0]),inp=$(pr[1]);if(!sel||!inp)return;
    if(!inp.__s58Wired){inp.__s58Wired=1;
      inp.addEventListener('input',function(){inp.__s58Manual=1});
      sel.addEventListener('change',function(){delete inp.__s58Manual;setTimeout(gstSync,30)});
    }
    if(inp.__s58Manual)return;
    var opt=sel.options&&sel.selectedIndex>=0?sel.options[sel.selectedIndex]:null;
    if(!opt)return;
    var g=opt.dataset&&opt.dataset.gst;
    if(g==null||g===''){var m=/GST\s*([\d.]+)\s*%/.exec(opt.textContent||'');g=m?m[1]:null}
    if(g!=null&&String(inp.value)!==String(g))inp.value=g;
  });
}

function tick(){gstSync();micPermCheck()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tick);else tick();
setInterval(tick,1500);
})();
