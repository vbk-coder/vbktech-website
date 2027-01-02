/* Smart Loose: quick buttons, top list, big display, voice loose. */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  if (window.__vbkLooseSmart) return;
  window.__vbkLooseSmart = true;
  var DEFAULTS = ['Sakkarai','Arisi','Paruppu','Atta','Maida','Rava','Ennai','Uppu','Milagai','Manjal','Vengayam','Poondu','Inji','Thakkali','Paal','Tea','Coffee','Puli','Vellam','Kadugu','Seeragam','Milagu','Thengai','Nei','Thayir'];
  var LOOSE_NAMES = {};
  DEFAULTS.concat(['sugar','rice','dal','flour','oil','salt','chilli','turmeric','onion','garlic','ginger','tomato','milk','tamarind','jaggery','mustard','cumin','pepper','coconut','ghee','curd','ponni','toor','urad','moong','chana','wheat','semolina','groundnut','sesame','coriander','fenugreek','asafoetida','perungayam','vendhayam','kothamalli','kadalai','payaru','ulundhu','thooram','masala','powder']).forEach(function(n){LOOSE_NAMES[n.toLowerCase()]=1;});

  function $(id){return document.getElementById(id);}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function num(v){var n=Number(v);return isFinite(n)?n:0;}
  function factor(q,unit){return (unit==='g'||unit==='ml')?q/1000:q;}
  function calc(o){
    var rate=num(o.rate),unit=o.unit||'g',q=num(o.qty),rs=num(o.rupees);
    if(rs>0&&rate>0&&!q){q=(unit==='g'||unit==='ml')?Math.round(rs/rate*1000):Number((rs/rate).toFixed(3));}
    if(q>0&&rate>0&&!rs){rs=Math.round(factor(q,unit)*rate);}
    return {qty:q,rupees:rs,kg:Number(factor(q,unit).toFixed(3)),rate:rate,unit:unit};
  }
  function label(q,unit){
    if(!q)return '—';
    if(unit==='g')return q>=1000?(q/1000)+'kg':q+'g';
    if(unit==='ml')return q>=1000?(q/1000)+'L':q+'ml';
    return q+unit;
  }
  function products(){return (window.currentUser&&Array.isArray(currentUser.products))?currentUser.products:[];}
  function rateOf(p){return p?(num(p.ratePerKg)>0?num(p.ratePerKg):num(p.sell)):0;}
  function isLooseProd(p){
    if(!p)return false;
    var u=String(p.unit||'').toLowerCase();
    return num(p.ratePerKg)>0||['kg','g','gram','grams','l','litre','liter','ml'].indexOf(u)>=0||!!LOOSE_NAMES[String(p.name||'').toLowerCase().split(/\s+/)[0]];
  }
  function match(name){
    var t=window.vbkVoiceModesTest;
    if(t&&t.matchStock){var m=t.matchStock(name,products());if(m)return m.prod;}
    if(typeof window.matchStoreStockItem==='function'){try{return window.matchStoreStockItem(name);}catch(_){}}
    return null;
  }

  /* ---------- Voice loose ---------- */
  function parseLooseVoice(text){
    var t=window.vbkVoiceModesTest;
    if(!t||!t.parseVoiceItems)return null;
    var raw=String(text||'');
    if(/\b(clear|undo|remove|delete|discount|hold|expense|selavu)\b/i.test(raw))return null;
    var items=t.parseVoiceItems(raw);
    if(!items.length)return null;
    var out=[];
    for(var i=0;i<items.length;i++){
      var it=items[i],unit=it.unit||'';
      var weightUnit=['g','kg','ml','l'].indexOf(unit)>=0;
      var prod=match(it.name);
      var first=String(it.name||'').toLowerCase().split(/\s+/)[0];
      var rupeesPhrase=it.totalPrice>0&&/\b(rupees|rupee|rs|ruba|₹)\b/i.test(raw);
      var loose=weightUnit||(rupeesPhrase&&(isLooseProd(prod)||LOOSE_NAMES[first]));
      if(!loose)return null; /* normal voice item — don't hijack */
      var rate=0,rs=0,qtyBase=0; /* qtyBase in kg/L */
      var stockRate=rateOf(prod);
      if(weightUnit){
        qtyBase=(unit==='g'||unit==='ml')?it.qty/1000:it.qty;
        /* spoken rate = per-kg rate when explicitly "rate 40"; totalPrice from rupees = final ₹ */
        if(/\brate\b/i.test(raw)&&it.rate>0)rate=it.rate;
        else if(it.totalPrice>0&&it.qty>0&&!rupeesPhrase)rate=it.rate;
        if(!rate)rate=stockRate;
        rs=rupeesPhrase?it.totalPrice:(rate?Math.round(qtyBase*rate):0);
      }else{
        rs=it.totalPrice;
        rate=stockRate;
        if(rate>0)qtyBase=Number((rs/rate).toFixed(3));
      }
      out.push({name:prod?prod.name:(it.rawName||it.name),spoken:it.rawName||it.name,prod:prod||null,
        unit:(unit==='ml'||unit==='l')?'ml':'g',qtyBase:qtyBase,rate:rate,rupees:rs,
        qtyDisplay:qtyBase?label(Math.round(qtyBase*1000),(unit==='ml'||unit==='l')?'ml':'g'):'₹'+rs});
    }
    return out.length?out:null;
  }
  function addLooseVoice(text){
    var parsed=parseLooseVoice(text);
    if(!parsed)return false;
    var u=window.currentUser;if(!u)return false;
    var mode=(typeof window.vbkGetVoiceBillingMode==='function')?window.vbkGetVoiceBillingMode():'vauto';
    u.cart=u.cart||[];
    var msgs=[],missing=null;
    parsed.forEach(function(it,idx){
      if(mode!=='vm'&&!it.prod){missing=it;return;}
      var entry={
        productId:it.prod?it.prod.id:('LOOSE-'+Date.now()+'-'+idx),
        name:it.name+' ('+it.qtyDisplay+' • Grocery)',
        qty:it.qtyBase>0?it.qtyBase:1,
        price:it.rate||it.rupees,
        buy:it.prod?num(it.prod.buy):0,
        customSubtotal:it.rupees>0?it.rupees:undefined,
        isLooseWeight:true,isManual:!it.prod,
        _looseUnit:it.unit,_baseProductName:it.name
      };
      if(typeof window.vbkMergeOrPushCartItem==='function')window.vbkMergeOrPushCartItem(u.cart,entry);
      else u.cart.push(entry);
      msgs.push('✅ '+it.name+' '+it.qtyDisplay+(it.rupees?' ₹'+it.rupees:' — please say the rate'));
    });
    if(msgs.length){
      if(typeof window.saveUser==='function')window.saveUser();
      if(typeof window.renderAll==='function')window.renderAll();
      if(typeof window.renderCart==='function')window.renderCart();
      if(typeof window.playQuickAddBeep==='function')window.playQuickAddBeep();
      if(typeof window.setBillingAiStatus==='function')window.setBillingAiStatus('⚖️ Loose: '+msgs.join(' | '));
    }
    if(missing&&window.vbkVoiceModesTest&&window.vbkVoiceModesTest.promptNotInStock){
      window.vbkVoiceModesTest.promptNotInStock(missing.spoken,missing.qtyBase||1,missing.rate);
    }
    return true;
  }
  function wrapVoice(){
    ['handleBillingVoiceSpoken','processBillingUtteranceOnce','__v183HandleOfflineVoiceText'].forEach(function(fn){
      var orig=window[fn];
      if(typeof orig!=='function'||orig.__vbkLooseWrapped)return;
      var wrapped=function(arg){
        try{
          var text=Array.isArray(arg)?String(arg[0]||''):String(arg||'');
          var clean=text.replace(/\b(make bill|print bill|bill pannu|bill podu|bill|checkout)\b/gi,' ').trim();
          if(window.currentUser&&clean&&addLooseVoice(clean)){
            if(/\b(bill|checkout)\b/i.test(text)&&typeof window.checkoutBill==='function'){
              setTimeout(function(){window.checkoutBill('Cash');},60);
            }
            return true;
          }
        }catch(_){}
        return orig.apply(this,arguments);
      };
      wrapped.__vbkLooseWrapped=true;wrapped.__vbkLooseOrig=orig;
      window[fn]=wrapped;
    });
  }

  /* ---------- Smart panel UI ---------- */
  function topLoose(){
    var counts={},order=[];
    var sales=(window.currentUser&&Array.isArray(currentUser.sales))?currentUser.sales:[];
    sales.forEach(function(s){
      (s.items||s.cart||[]).forEach(function(it){
        if(it&&(it.isLooseWeight||it._looseUnit)){
          var n=it._baseProductName||String(it.name||'').replace(/\s*\(.*$/,'');
          if(n){if(!counts[n])order.push(n);counts[n]=(counts[n]||0)+1;}
        }
      });
    });
    order.sort(function(a,b){return counts[b]-counts[a];});
    var seen={},list=[];
    order.concat(DEFAULTS).forEach(function(n){
      var p=match(n),key=(p?p.name:n).toLowerCase();
      if(seen[key])return;seen[key]=1;
      list.push({name:p?p.name:n,prod:p||null,rate:rateOf(p)});
    });
    return list.slice(0,12);
  }
  function selectedProd(){
    var pid=String(($('looseProductSelect')||{}).value||'');
    if(pid){var p=products().find(function(x){return String(x.id)===pid;});if(p)return p;}
    var nm=String(($('looseCustomName')||{}).value||'').trim();
    return nm?match(nm):null;
  }
  function selectLoose(name){
    var p=match(name);
    var nm=$('looseCustomName'),rt=$('looseRatePerKg'),sel=$('looseProductSelect'),unitSel=$('looseUnitTypeSel');
    if(nm)nm.value=p?p.name:name;
    if(sel&&p)sel.value=String(p.id);
    if(rt&&p){rt.value=rateOf(p);rt.dataset.userLocked='';}
    if(unitSel&&p){
      var u=String(p.unit||'').toLowerCase();
      unitSel.value=(u==='l'||u==='litre'||u==='liter'||u==='ml')?'ml':'g';
      if(typeof window.onLooseUnitTypeChanged==='function')window.onLooseUnitTypeChanged();
    }
    if(typeof window.autoDetectLooseCategory==='function')try{window.autoDetectLooseCategory(p?p.name:name);}catch(_){}
    updateDisplay();
    if(typeof fixProduct==='function')fixProduct(true);
  }
  function setWeight(q){
    var unit=($('looseUnitTypeSel')||{}).value||'g';
    var qty=q;
    if(unit==='kg'||unit==='l')qty=q/1000;
    var g=$('looseGrams'),r=$('looseRupees');
    if(g)g.value=qty;
    if(r){r.value='';r.dataset.manualOverride='';}
    if(typeof window.calcLooseFromGrams==='function')window.calcLooseFromGrams();
    updateDisplay();
  }
  function setRupees(rs){
    var g=$('looseGrams'),r=$('looseRupees');
    if(g)g.value='';
    if(r)r.value=rs;
    if(typeof window.calcLooseFromRupees==='function')window.calcLooseFromRupees();
    updateDisplay();
  }
  function updateDisplay(){
    if(typeof updateRateFixStatus==='function')updateRateFixStatus();
    var box=$('vbkLooseSmartDisplay');if(!box)return;
    var p=selectedProd();
    var name=String(($('looseCustomName')||{}).value||'').trim()||(p?p.name:'Select a product');
    var rate=(typeof window.getActiveLooseRate==='function')?num(window.getActiveLooseRate()):num(($('looseRatePerKg')||{}).value);
    var unit=($('looseUnitTypeSel')||{}).value||'g';
    var c=calc({rate:rate,qty:num(($('looseGrams')||{}).value),rupees:num(($('looseRupees')||{}).value),unit:unit});
    var per=(unit==='ml'||unit==='l')?'L':'kg';
    var remain='';
    if(p){
      var stock=num(p.qty!=null?p.qty:p.stock);
      var left=Number((stock-c.kg).toFixed(3));
      remain='Stock: '+stock+per+' → after billing '+left+per+(left<0?' ⚠️ not enough stock':'');
    }
    box.innerHTML='<div style="font-size:20px;font-weight:900;color:#fff;line-height:1.15;overflow-wrap:anywhere">'+esc(name)+'</div>'+
      '<div style="font-size:13px;font-weight:800;color:#6ee7b7;margin-top:2px">'+(rate?'✓ ₹'+rate+' / '+per+' fixed':'Enter 1'+per+' rate above')+'</div>'+
      '<div style="display:flex;gap:8px;margin-top:8px">'+
      '<div style="flex:1 1 0;min-width:0;background:rgba(255,255,255,.08);border-radius:12px;padding:8px;text-align:center"><div style="font-size:10px;color:#94a3b8;font-weight:800">WEIGHT</div><div style="font-size:19px;font-weight:900;color:#fff">'+esc(label(c.qty,unit))+'</div></div>'+
      '<div style="flex:1 1 0;min-width:0;background:rgba(16,185,129,.18);border-radius:12px;padding:8px;text-align:center"><div style="font-size:10px;color:#6ee7b7;font-weight:800">AMOUNT</div><div style="font-size:19px;font-weight:900;color:#6ee7b7">'+(c.rupees?'₹'+c.rupees:'—')+'</div></div></div>'+
      (remain?'<div style="font-size:11px;font-weight:700;color:#cbd5e1;margin-top:6px">'+esc(remain)+'</div>':'');
  }
  var _topSig='';
  function renderTop(){
    var bar=$('vbkLooseTopBar');if(!bar)return;
    var list=topLoose();
    var sig=list.map(function(x){return x.name+':'+x.rate;}).join('|');
    if(sig===_topSig)return;_topSig=sig;
    bar.innerHTML=list.map(function(x){
      return '<button type="button" data-vbk-loose-top="'+esc(x.name)+'" style="max-width:100%;min-width:0;overflow-wrap:anywhere;min-height:42px;padding:7px 11px;border-radius:12px;border:1px solid rgba(252,211,77,.4);background:rgba(245,158,11,.14);color:#fde68a;font-size:12px;font-weight:900;cursor:pointer">'+esc(x.name)+(x.rate?' <span style="color:#fff">₹'+x.rate+'</span>':'')+'</button>';
    }).join('');
    bar.querySelectorAll('[data-vbk-loose-top]').forEach(function(b){
      b.addEventListener('click',function(){selectLoose(b.getAttribute('data-vbk-loose-top'));});
    });
  }
  function block(id,title){
    var d=document.createElement('div');d.id=id;
    d.style.cssText='box-sizing:border-box;max-width:100%;min-width:0;overflow-x:clip;border:1px solid rgba(252,211,77,.35);background:rgba(2,6,23,.55);border-radius:18px;padding:12px;margin:0';
    if(title)d.innerHTML='<div style="font-size:10px;font-weight:900;letter-spacing:.12em;color:#fcd34d;margin-bottom:8px">'+title+'</div>';
    return d;
  }
  /* ---------- Loose v2: toggle modes + scale pill + product-fix panel ---------- */
  var _mode='voice', _lastFixedName='';
  function scaleState(){
    var conn=!!window._looseScaleConn;
    var st=String(($('looseScaleStatus')||{}).textContent||'');
    if(!conn&&/connected|live|🟢/i.test(st)&&!/disconnect|standby|manual|pairing/i.test(st))conn=true;
    var readout=String(($('looseScaleLiveReadout')||{}).textContent||'').trim();
    var kg=parseFloat(readout)||0;
    return {connected:conn,status:st,readout:readout,weightKg:kg,checked:conn&&kg>0};
  }
  function updateScalePill(){
    var pill=$('vbkLooseScalePill');if(!pill)return;
    var s=scaleState();
    pill.style.display=s.connected?'':'none';
    pill.textContent=s.connected?('⚖️ Scale Connected'+(s.readout?' · '+s.readout:'')):'';
    pill.style.background=s.connected?'rgba(16,185,129,.22)':'rgba(255,255,255,.08)';
    pill.style.borderColor=s.connected?'rgba(52,211,153,.7)':'rgba(255,255,255,.25)';
    pill.style.color=s.connected?'#6ee7b7':'#cbd5e1';
    var chk=$('vbkLooseScaleChecked');
    if(chk){chk.style.display=s.checked?'block':'none';chk.textContent='✓ Weight checked by weight machine'+(s.readout?' · '+s.readout:'');}
  }
  function setMode(m){
    _mode=m;
    ['voice','manual','stock'].forEach(function(k){
      var btn=$('vbkLooseMode_'+k),pan=$('vbkLoosePanel_'+k);
      if(btn){var on=k===m;btn.style.background=on?'#f59e0b':'rgba(255,255,255,.07)';btn.style.color=on?'#0f172a':'#e2e8f0';btn.setAttribute('aria-pressed',on?'true':'false');}
      if(pan)pan.style.display=k===m?'block':'none';
    });
    if(m==='stock'){renderTop();renderStockResults();}
  }
  function searchStock(q){
    q=String(q||'').trim().toLowerCase();
    var list=products().filter(function(p){return !q||String(p.name||'').toLowerCase().indexOf(q)>=0||String(p.barcode||'').toLowerCase().indexOf(q)>=0;});
    if(q&&window.vbkRankSearchResults)list=window.vbkRankSearchResults(list,q);
    return list.slice(0,30);
  }
  function renderStockResults(){
    var box=$('vbkLooseStockResults');if(!box)return;
    var q=($('vbkLooseStockSearch')||{}).value||'';
    var list=searchStock(q);
    if(!list.length){box.innerHTML='<div style="font-size:12px;font-weight:800;color:#94a3b8;padding:8px">No product in stock — use Manual / Voice</div>';return;}
    box.innerHTML=list.map(function(p){
      var r=rateOf(p);
      return '<button type="button" data-vbk-loose-stock="'+esc(p.name)+'" style="width:100%;min-height:48px;display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;margin-top:6px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#fff;font-size:13px;font-weight:900;cursor:pointer;text-align:left;box-sizing:border-box;max-width:100%"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(p.name)+'</span><span style="color:#fcd34d;white-space:nowrap">'+(r?'₹'+r+'/kg':'no rate')+'</span></button>';
    }).join('');
    box.querySelectorAll('[data-vbk-loose-stock]').forEach(function(b){
      b.addEventListener('click',function(){selectLoose(b.getAttribute('data-vbk-loose-stock'));});
    });
  }
  /* 1kg rate is fixed at the fix point (rate bar above the mode panels),
     never in the below quantity tab. */
  function updateRateFixStatus(){
    var st=$('vbkLooseRateFixStatus');if(!st)return;
    var rate=num(($('looseRatePerKg')||{}).value);
    var unit=($('looseUnitTypeSel')||{}).value||'g';
    var per=(unit==='ml'||unit==='l')?'L':'kg';
    st.textContent=rate>0?('✓ ₹'+rate+' / '+per+' fixed'):'Enter 1'+per+' rate';
    st.style.color=rate>0?'#6ee7b7':'#fcd34d';
    var bar=$('vbkLooseRateFixBar');
    if(bar)bar.style.borderColor=rate>0?'rgba(52,211,153,.55)':'rgba(252,211,77,.35)';
  }
  function fixProduct(scroll){
    var pan=$('vbkLooseProductPanel');if(!pan)return false;
    var name=String(($('looseCustomName')||{}).value||'').trim();
    var p=selectedProd();
    if(!name&&!p)return false;
    var rateEl=$('looseRatePerKg');
    if(rateEl&&!num(rateEl.value)&&p&&rateOf(p)>0)rateEl.value=rateOf(p);
    updateRateFixStatus();
    if(!num((rateEl||{}).value)){
      /* Rate not fixed yet: stay at the fix point, do not open below tab. */
      pan.style.display='none';
      if(scroll!==false){
        var bar=$('vbkLooseRateFixBar');
        if(bar&&bar.scrollIntoView)try{bar.scrollIntoView({behavior:'smooth',block:'center'});}catch(_){}
        if(rateEl)setTimeout(function(){try{rateEl.focus();rateEl.select();}catch(_){}},250);
      }
      return false;
    }
    _lastFixedName=name||(p?p.name:'');
    pan.style.display='block';
    updateDisplay();updateScalePill();
    if(scroll!==false&&pan.scrollIntoView)try{pan.scrollIntoView({behavior:'smooth',block:'start'});}catch(_){}
    return true;
  }
  function watchName(){
    var nm=$('looseCustomName');if(!nm)return;
    var name=String(nm.value||'').trim();
    if(name&&name!==_lastFixedName&&document.activeElement!==nm)fixProduct(false);
  }
  function injectAlignCss(){
    if($('vbkLooseAlignCss'))return;
    var st=document.createElement('style');st.id='vbkLooseAlignCss';
    st.textContent=[
      '#simSec_loose{box-sizing:border-box;max-width:100%;min-width:0;overflow-x:clip}',
      '#simSec_loose *,#simSec_loose *::before,#simSec_loose *::after{box-sizing:border-box}',
      '#simSec_loose>div{max-width:100%;min-width:0}',
      '#simSec_loose input,#simSec_loose select,#simSec_loose textarea,#simSec_loose button{max-width:100%;min-width:0}',
      '#simSec_loose input:not([type=checkbox]):not([type=radio]),#simSec_loose select{width:100%}',
      '#simSec_loose #looseTopVoiceCmd,#simSec_loose #looseBottomVoiceCmd{flex:1 1 0;width:auto}',
      '#simSec_loose .grid{grid-template-columns:repeat(2,minmax(0,1fr))}',
      '#simSec_loose .grid>*{min-width:0}',
      '#simSec_loose .flex>*{min-width:0}',
      '#simSec_loose #looseStep1ManualGrid{grid-template-columns:repeat(2,minmax(0,1fr))}',
      '#simSec_loose #looseFilteredQuickChips,#simSec_loose #looseCatFilterBar,#simSec_loose #looseQuickPresetsBar{max-width:100%;overflow-x:clip}',
      '#simSec_loose #looseFilteredQuickChips button,#simSec_loose #looseCatFilterBar button,#simSec_loose #looseQuickPresetsBar button{max-width:100%;overflow-wrap:anywhere}',
      '#simSec_loose #looseLiveSpokenCaption{overflow-wrap:anywhere}',
      '#simSec_loose #vbkLooseTopBar button{max-width:100%}',
      '#simSec_loose #vbkLooseStickyBar .grid{grid-template-columns:repeat(2,minmax(0,1fr))}',
      '#simSec_loose #vbkLooseStickyBar button{overflow-wrap:anywhere;line-height:1.15}',
      '@media (max-width:360px){#simSec_loose>div{padding:10px;border-radius:16px}#simSec_loose #vbkLooseToggle button{font-size:12px}}'
    ].join('\n');
    document.head.appendChild(st);
  }
  function injectPanel(){
    injectAlignCss();
    if($('vbkLooseSmart'))return;
    var sec=$('simSec_loose');if(!sec)return;
    var cards=Array.prototype.slice.call(sec.children);
    var card1=cards[0],card2=cards[1];
    if(!card1||!card2)return;
    var wBtns=[50,100,250,500,1000].map(function(q){
      return '<button type="button" data-vbk-loose-w="'+q+'" style="flex:1 1 0;min-width:0;padding:0 2px;min-height:52px;border-radius:12px;border:0;background:#059669;color:#fff;font-size:14px;font-weight:900;cursor:pointer">'+(q===1000?'1kg':q+'g')+'</button>';
    }).join('');
    var rBtns=[10,20,50,100].map(function(rs){
      return '<button type="button" data-vbk-loose-r="'+rs+'" style="flex:1 1 0;min-width:0;padding:0 2px;min-height:52px;border-radius:12px;border:0;background:#f59e0b;color:#0f172a;font-size:14px;font-weight:900;cursor:pointer">₹'+rs+'</button>';
    }).join('');

    /* Header: title + scale pill only (no scale tab/section) */
    var head=block('vbkLooseSmart','');
    head.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">'+
      '<div style="font-size:17px;font-weight:900;color:#fff;min-width:0">⚖️ Loose Weight</div>'+
      '<button type="button" id="vbkLooseScalePill" style="display:none;flex:1 1 180px;min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere;min-height:40px;padding:7px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#cbd5e1;font-size:11px;font-weight:900;cursor:pointer">⚖️ Scale Not Connected — tap connect</button></div>'+
      '<div id="vbkLooseScaleChecked" style="display:none;margin-top:8px;font-size:12px;font-weight:900;color:#6ee7b7">✓ Weight checked by weight machine</div>';
    head.querySelector('#vbkLooseScalePill').addEventListener('click',function(){
      if(typeof window.connectLooseWeighingScale==='function')window.connectLooseWeighingScale();
      setTimeout(updateScalePill,600);
    });

    /* Toggle segmented control */
    var tog=block('vbkLooseToggle','');
    tog.innerHTML='<div style="display:flex;gap:6px">'+
      [['voice','🎙️ Voice'],['manual','✍️ Manual'],['stock','🔍 Stock Search']].map(function(m){
        return '<button type="button" id="vbkLooseMode_'+m[0]+'" aria-pressed="false" style="flex:1 1 0;min-width:0;padding:6px 2px;min-height:52px;border-radius:14px;border:0;background:rgba(255,255,255,.07);color:#e2e8f0;font-size:13px;line-height:1.15;font-weight:900;cursor:pointer">'+m[1]+'</button>';
      }).join('')+'</div>';
    ['voice','manual','stock'].forEach(function(m){
      tog.querySelector('#vbkLooseMode_'+m).addEventListener('click',function(){setMode(m);});
    });

    /* Rate fix bar: 1kg rate fixed HERE, at the product-fix point,
       above the mode panels — not in the below quantity tab. */
    var rate=$('looseRatePerKg');
    var rateBar=block('vbkLooseRateFixBar','');
    rateBar.innerHTML='<div style="display:flex;align-items:center;gap:8px;min-width:0">'+
      '<div style="font-size:13px;font-weight:900;color:#fcd34d;white-space:nowrap">1 kg Rate ₹</div></div>'+
      '<div id="vbkLooseRateFixStatus" style="font-size:12px;font-weight:900;color:#fcd34d;margin-top:6px">Enter 1kg rate</div>';
    if(rate){
      rate.placeholder='e.g. 40';
      rate.setAttribute('aria-label','Rate per kg');
      rate.style.cssText+=';flex:1 1 0;min-width:0;width:100%;box-sizing:border-box;min-height:52px;font-size:18px;font-weight:900;text-align:center';
      rateBar.firstChild.appendChild(rate);
    }

    /* Voice panel */
    var pVoice=block('vbkLoosePanel_voice','🎙️ VOICE — SPEAK NOW');
    var mic=$('btnLooseTopMic');
    if(mic){mic.style.cssText+=';width:100%;min-height:56px;font-size:15px;justify-content:center';pVoice.appendChild(mic);}
    var caption=$('looseLiveSpokenCaption');if(caption){caption.style.marginTop='8px';pVoice.appendChild(caption);}
    var cmd=$('looseTopVoiceCmd');
    if(cmd&&cmd.parentNode){cmd.parentNode.style.marginTop='8px';pVoice.appendChild(cmd.parentNode);}
    var langBtn=$('looseMicLang_auto');
    if(langBtn){var langWrap=langBtn.closest('div')&&langBtn.closest('div').parentNode;if(langWrap){langWrap.style.marginTop='8px';pVoice.appendChild(langWrap);}}
    var hintLine=document.createElement('div');
    hintLine.style.cssText='font-size:12px;font-weight:800;color:#cbd5e1;margin-top:8px';
    hintLine.textContent='🎤 Say: "sakkarai 50 rupees" · "paruppu 250 gram" · "arisi rendu kilo" — 1kg rate fixes above, quantity opens below';
    pVoice.appendChild(hintLine);

    /* Manual panel: name/category/unit (1kg rate fixed in rate bar above) */
    var pManual=block('vbkLoosePanel_manual','✍️ MANUAL — ENTER NAME');
    var manGrid=$('looseStep1ManualGrid');
    if(manGrid){manGrid.classList.remove('hidden');pManual.appendChild(manGrid);}
    var fixBtn=document.createElement('button');fixBtn.type='button';fixBtn.id='vbkLooseManualFix';
    fixBtn.textContent='✓ Fix Product + 1kg Rate';
    fixBtn.style.cssText='width:100%;min-height:52px;margin-top:10px;border-radius:14px;border:0;background:#f59e0b;color:#0f172a;font-size:15px;font-weight:900;cursor:pointer';
    fixBtn.addEventListener('click',function(){
      var nm=$('looseCustomName');
      if(nm&&nm.value.trim()){var p=match(nm.value.trim());if(p&&rate&&!num(rate.value))rate.value=rateOf(p);fixProduct(true);}
      else if(nm)nm.focus();
    });
    pManual.appendChild(fixBtn);

    /* Stock panel: search + results + daily chips */
    var pStock=block('vbkLoosePanel_stock','🔍 STOCK SEARCH');
    var search=document.createElement('input');search.id='vbkLooseStockSearch';search.type='text';
    search.placeholder='Search product… (starts-with matches first)';
    search.style.cssText='width:100%;min-height:52px;padding:10px 14px;border-radius:14px;border:1px solid rgba(252,211,77,.4);background:rgba(255,255,255,.07);color:#fff;font-size:15px;font-weight:800;box-sizing:border-box';
    search.addEventListener('input',renderStockResults);
    pStock.appendChild(search);
    var daily=document.createElement('div');
    daily.innerHTML='<div style="font-size:10px;font-weight:900;letter-spacing:.12em;color:#fcd34d;margin:12px 0 8px">⚡ DAILY LOOSE — ONE TAP</div><div id="vbkLooseTopBar" style="display:flex;flex-wrap:wrap;gap:6px"></div>';
    pStock.appendChild(daily);
    var results=document.createElement('div');results.id='vbkLooseStockResults';results.style.marginTop='6px';
    pStock.appendChild(results);
    var sel=$('looseProductSelect'),chips=$('looseFilteredQuickChips');
    if(sel){sel.style.cssText+=';width:100%;min-height:44px;font-size:13px;margin-top:10px';pStock.appendChild(sel);}
    if(chips)pStock.appendChild(chips);

    /* Below tab: quantity only. Rate already fixed above; display shows it. */
    var pan=block('vbkLooseProductPanel','✅ SELECT QUANTITY');
    pan.style.display='none';
    var disp=document.createElement('div');disp.id='vbkLooseSmartDisplay';pan.appendChild(disp);
    var miniMic=$('btnLooseBottomMic');
    if(miniMic){miniMic.style.cssText+=';width:100%;min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;min-height:52px;white-space:nowrap;margin-top:10px';pan.appendChild(miniMic);}
    var grams=$('looseGrams'),rupees=$('looseRupees');
    var grid=(grams&&grams.closest('.grid'))||null;
    if(grid){
      grid.style.marginTop='10px';pan.appendChild(grid);
      [grams,rupees].forEach(function(el){if(el)el.style.cssText+=';width:100%;max-width:100%;min-width:0;box-sizing:border-box;min-height:60px;font-size:21px;font-weight:900;text-align:center';});
    }
    var qr=document.createElement('div');
    qr.innerHTML='<div style="display:flex;gap:6px;margin-top:10px">'+wBtns+'</div><div style="display:flex;gap:6px;margin-top:6px">'+rBtns+'</div>';
    pan.appendChild(qr);
    var sticky=document.createElement('div');sticky.id='vbkLooseStickyBar';
    sticky.style.cssText='box-sizing:border-box;max-width:100%;min-width:0;position:sticky;bottom:8px;z-index:30;background:rgba(2,6,23,.94);border:1px solid rgba(252,211,77,.4);border-radius:18px;padding:10px;margin-top:12px';
    var addGrid=null;
    Array.prototype.forEach.call(card2.querySelectorAll('button'),function(btn){
      if(/addLooseToCart/.test(btn.getAttribute('onclick')||''))addGrid=btn.closest('.grid')||btn.parentNode;
    });
    if(addGrid)sticky.appendChild(addGrid);
    var go=document.createElement('button');go.type='button';go.id='vbkLooseGoBill';
    go.textContent='🧾 Go to Bill →';
    go.style.cssText='width:100%;min-height:52px;margin-top:8px;border-radius:14px;border:0;background:#059669;color:#fff;font-size:16px;font-weight:900;cursor:pointer';
    go.addEventListener('click',function(){
      if(typeof window.addLooseToCart==='function'&&num(($('looseRupees')||{}).value)>0)window.addLooseToCart();
      if(typeof window.v2OpenGoToBill==='function')window.v2OpenGoToBill();
      else if(typeof window.setSimpleTab==='function')window.setSimpleTab('billing');
    });
    sticky.appendChild(go);
    pan.appendChild(sticky);

    /* Leftovers holder: scale card hidden (pill only, no section). */
    /* Advanced tools removed from Loose UI: hidden holder keeps ids/handlers in DOM for other flows. */
    var adv=document.createElement('div');adv.id='vbkLooseAdvanced';adv.hidden=true;adv.setAttribute('aria-hidden','true');
    adv.style.cssText='display:none!important';
    var advBody=document.createElement('div');advBody.style.cssText='display:none';
    adv.appendChild(advBody);
    ['btnToggleLooseManualSelect','btnToggleLooseStep2Manual'].forEach(function(id){var b=$(id);if(b){b.style.display='none';advBody.appendChild(b);}});
    var wrap=$('looseManualProductWrap');if(wrap)advBody.appendChild(wrap);
    var scale=$('looseScaleCard');if(scale){scale.style.display='none';advBody.appendChild(scale);}
    var s2=$('looseStep2ManualWrap');if(s2){s2.classList.remove('hidden');advBody.appendChild(s2);}
    var hint=$('looseAutoHint');
    if(hint&&hint.parentNode)advBody.appendChild(hint.parentNode);

    [head,tog,rateBar,pVoice,pManual,pStock,pan,adv].forEach(function(el){sec.appendChild(el);});
    [card1,card2].forEach(function(c){if(!c.textContent.trim())c.style.display='none';else advBody.appendChild(c);});

    sec.querySelectorAll('[data-vbk-loose-w]').forEach(function(b){b.addEventListener('click',function(){setWeight(Number(b.getAttribute('data-vbk-loose-w')));});});
    sec.querySelectorAll('[data-vbk-loose-r]').forEach(function(b){b.addEventListener('click',function(){setRupees(Number(b.getAttribute('data-vbk-loose-r')));});});
    ['looseGrams','looseRupees','looseRatePerKg','looseCustomName'].forEach(function(id){
      var el=$(id);if(el&&!el.__vbkLooseSmartBound){el.__vbkLooseSmartBound=true;el.addEventListener('input',updateDisplay);}
    });
    if(rate&&!rate.__vbkLooseRateFixBound){rate.__vbkLooseRateFixBound=true;
      rate.addEventListener('input',function(){updateRateFixStatus();if(num(rate.value)>0)fixProduct(false);});
    }
    var nm=$('looseCustomName');
    if(nm&&!nm.__vbkLooseFixBound){nm.__vbkLooseFixBound=true;
      nm.addEventListener('blur',function(){if(nm.value.trim())fixProduct(false);});
      nm.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();fixBtn.click();}});
    }
    if(sel&&!sel.__vbkLooseSmartBound){sel.__vbkLooseSmartBound=true;sel.addEventListener('change',function(){setTimeout(function(){fixProduct(true);},30);});}
    if(typeof window.populateLooseDropdown==='function')try{window.populateLooseDropdown();}catch(_){}
    setMode('voice');renderTop();renderStockResults();updateDisplay();updateScalePill();
    var stEl=$('looseScaleStatus'),roEl=$('looseScaleLiveReadout');
    if(window.MutationObserver){var mo=new MutationObserver(updateScalePill);
      if(stEl)mo.observe(stEl,{childList:true,characterData:true,subtree:true});
      if(roEl)mo.observe(roEl,{childList:true,characterData:true,subtree:true});}
  }
  function boot(){wrapVoice();injectPanel();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
  setInterval(function(){
    boot();updateScalePill();watchName();
    var sec=$('simSec_loose');
    if(sec&&!sec.classList.contains('hidden')){renderTop();updateDisplay();var _sel=$('looseProductSelect');if(_sel&&_sel.options.length<2&&typeof window.populateLooseDropdown==='function')try{window.populateLooseDropdown();}catch(_){}}
  },1500);
  window.vbkLooseSmartTest={calc:calc,parseLooseVoice:parseLooseVoice,addLooseVoice:addLooseVoice,topLoose:topLoose,selectLoose:selectLoose,setWeight:setWeight,setRupees:setRupees,setMode:setMode,fixProduct:fixProduct,scaleState:scaleState,searchStock:searchStock};
})();
