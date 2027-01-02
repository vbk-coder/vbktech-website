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
'.vsmart-train-car .text-white{color:#ffffff!important}'+
'.vsmart-train-car .text-slate-300{color:#e2e8f0!important;font-size:12px!important}'+
'.vsmart-train-car .text-emerald-300{color:#6ee7b7!important}'+
'.vsmart-train-car .vbk-train-tap{color:#fde68a!important;font-size:12px!important;font-weight:900!important}'+
'.vsmart-train-loco{flex:0 0 auto!important}'+
'.vsmart-train-loco svg{width:92px!important;height:48px!important}'+
'@media(max-width:640px){.vsmart-train-car{font-size:13px!important;padding:8px 11px 9px!important}}';
var st=document.createElement('style');st.id='font-clear-css';st.textContent=css;
(document.head||document.documentElement).appendChild(st);
})();
