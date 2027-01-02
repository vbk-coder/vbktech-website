/* Step11: Top Sales + Quick Board instant on open.
   Snapshot of last rendered boards is restored from localStorage the moment
   the bar exists (before login sync / 8s board tick), then the real render
   replaces it when data arrives. No other behaviour changed. */
(function(){'use strict';
var KEY='vbk_boards_snapshot_v1',restored=false,lastHtml='';
function bar(){return document.getElementById('billingTopSalesTodayBar')}
function box(create){var b=bar();if(!b)return null;var x=document.getElementById('vbkBoards');if(!x&&create){x=document.createElement('div');x.id='vbkBoards';b.after(x)}return x}
function restore(){if(restored)return true;var x=box(true);if(!x)return false;try{var html=localStorage.getItem(KEY);if(html&&html.length<60000&&!x.innerHTML){x.innerHTML=html;lastHtml=html}}catch(e){}restored=true;return true}
function save(){var x=box(false);if(!x)return;var html=x.innerHTML;if(html&&html!==lastHtml&&html.indexOf('vb-tile')>=0&&html.length<60000){lastHtml=html;try{localStorage.setItem(KEY,html)}catch(e){}}}
/* Instant restore: run now, on DOM ready, and poll briefly until bar exists */
restore();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',restore);
var tries=0,iv=setInterval(function(){tries++;if(restore()||tries>100)clearInterval(iv)},50);
/* Keep snapshot fresh whenever real boards render/change */
try{var mo=new MutationObserver(function(){save()});var watch=function(){var x=box(false);if(x){mo.observe(x,{childList:true,subtree:true});save();return true}return false};if(!watch()){var w=0,wiv=setInterval(function(){w++;if(watch()||w>100)clearInterval(wiv)},100)}}catch(e){}
setInterval(save,3000);
window.addEventListener('beforeunload',save);
})();
