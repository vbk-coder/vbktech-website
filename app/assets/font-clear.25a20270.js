(function(){'use strict';
var css=
/* clear readable font all devices */
'body{-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}'+
'.text-\\[8px\\],.text-\\[8\\.5px\\],.text-\\[9px\\],.text-\\[9\\.5px\\]{font-size:11px!important;line-height:1.35!important}'+
'.text-\\[10px\\]{font-size:12px!important;line-height:1.4!important}'+
'.text-\\[11px\\]{font-size:12.5px!important;line-height:1.4!important}'+
/* train wagons: clear white letters, no wrap-shrink, full train visible */
'.vsmart-train-car{white-space:nowrap!important;font-size:14px!important;font-weight:800!important;color:#ffffff!important;padding:9px 14px 10px!important;min-height:40px!important;flex:0 0 auto!important}'+
'.vsmart-train-car *{white-space:nowrap!important}'+
'#b2bTrainWrapSimple .vsmart-train-car,#b2bTrainWrapAdvance .vsmart-train-car{color:#ffffff!important}'+
'#b2bTrainWrapSimple .vsmart-train-car .text-white,#b2bTrainWrapAdvance .vsmart-train-car .text-white{color:#ffffff!important}'+
'#b2bTrainWrapSimple .vsmart-train-car .text-slate-300,#b2bTrainWrapAdvance .vsmart-train-car .text-slate-300{color:#ffffff!important;font-size:12.5px!important;font-weight:800!important;opacity:1!important}'+
'#b2bTrainWrapSimple .vsmart-train-car .text-emerald-300,#b2bTrainWrapAdvance .vsmart-train-car .text-emerald-300{color:#a7f3d0!important}'+
'#b2bTrainWrapSimple .vsmart-train-car .vbk-train-tap,#b2bTrainWrapAdvance .vsmart-train-car .vbk-train-tap{color:#fde68a!important;font-size:12.5px!important;font-weight:900!important}'+
/* wagons attached to engine: coupler only, no empty dashed gap */
'#b2bTrainWrapSimple .vsmart-train-gap,#b2bTrainWrapAdvance .vsmart-train-gap{flex:0 0 14px!important;width:14px!important;min-width:14px!important}'+
'#b2bTrainWrapSimple .vsmart-train-coupler,#b2bTrainWrapAdvance .vsmart-train-coupler{flex:0 0 10px!important;width:10px!important}'+
'#b2bTrainWrapSimple .vsmart-train-loco,#b2bTrainWrapAdvance .vsmart-train-loco{margin:0!important}'+
'.vsmart-train-loco{flex:0 0 auto!important}'+
'.vsmart-train-loco svg{width:92px!important;height:48px!important}'+
'@media(max-width:640px){.vsmart-train-car{font-size:13px!important;padding:8px 11px 9px!important}}';
var st=document.createElement('style');st.id='font-clear-css';st.textContent=css;
(document.head||document.documentElement).appendChild(st);
})();
