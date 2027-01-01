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
      msgs.push('✅ '+it.name+' '+it.qtyDisplay+(it.rupees?' ₹'+it.rupees:' — rate sollunga'));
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
    var g=$('looseGrams');if(g)g.focus();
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
    var box=$('vbkLooseSmartDisplay');if(!box)return;
    var p=selectedProd();
    var name=String(($('looseCustomName')||{}).value||'').trim()||(p?p.name:'Product select pannunga');
    var rate=(typeof window.getActiveLooseRate==='function')?num(window.getActiveLooseRate()):num(($('looseRatePerKg')||{}).value);
    var unit=($('looseUnitTypeSel')||{}).value||'g';
    var c=calc({rate:rate,qty:num(($('looseGrams')||{}).value),rupees:num(($('looseRupees')||{}).value),unit:unit});
    var per=(unit==='ml'||unit==='l')?'L':'kg';
    var remain='';
    if(p){
      var stock=num(p.qty!=null?p.qty:p.stock);
      var left=Number((stock-c.kg).toFixed(3));
      remain='Stock: '+stock+per+' → bill apram '+left+per+(left<0?' ⚠️ stock pathala':'');
    }
    box.innerHTML='<div style="font-size:20px;font-weight:900;color:#fff;line-height:1.15">'+esc(name)+'</div>'+
      '<div style="font-size:13px;font-weight:800;color:#fcd34d;margin-top:2px">'+(rate?'₹'+rate+' / '+per:'Rate podunga')+'</div>'+
      '<div style="display:flex;gap:8px;margin-top:8px">'+
      '<div style="flex:1;background:rgba(255,255,255,.08);border-radius:12px;padding:8px;text-align:center"><div style="font-size:10px;color:#94a3b8;font-weight:800">WEIGHT</div><div style="font-size:19px;font-weight:900;color:#fff">'+esc(label(c.qty,unit))+'</div></div>'+
      '<div style="flex:1;background:rgba(16,185,129,.18);border-radius:12px;padding:8px;text-align:center"><div style="font-size:10px;color:#6ee7b7;font-weight:800">AMOUNT</div><div style="font-size:19px;font-weight:900;color:#6ee7b7">'+(c.rupees?'₹'+c.rupees:'—')+'</div></div></div>'+
      (remain?'<div style="font-size:11px;font-weight:700;color:#cbd5e1;margin-top:6px">'+esc(remain)+'</div>':'');
  }
  var _topSig='';
  function renderTop(){
    var bar=$('vbkLooseTopBar');if(!bar)return;
    var list=topLoose();
    var sig=list.map(function(x){return x.name+':'+x.rate;}).join('|');
    if(sig===_topSig)return;_topSig=sig;
    bar.innerHTML=list.map(function(x){
      return '<button type="button" data-vbk-loose-top="'+esc(x.name)+'" style="min-height:42px;padding:7px 11px;border-radius:12px;border:1px solid rgba(252,211,77,.4);background:rgba(245,158,11,.14);color:#fde68a;font-size:12px;font-weight:900;cursor:pointer">'+esc(x.name)+(x.rate?' <span style="color:#fff">₹'+x.rate+'</span>':'')+'</button>';
    }).join('');
    bar.querySelectorAll('[data-vbk-loose-top]').forEach(function(b){
      b.addEventListener('click',function(){selectLoose(b.getAttribute('data-vbk-loose-top'));});
    });
  }
  function injectPanel(){
    if($('vbkLooseSmart'))return;
    var hint=$('looseAutoHint');if(!hint)return;
    var anchor=hint.closest('div');if(!anchor||!anchor.parentNode)return;
    var panel=document.createElement('div');
    panel.id='vbkLooseSmart';
    panel.style.cssText='border:1px solid rgba(252,211,77,.35);background:rgba(2,6,23,.55);border-radius:18px;padding:12px;margin:4px 0';
    var wBtns=[50,100,250,500,1000].map(function(q){
      return '<button type="button" data-vbk-loose-w="'+q+'" style="flex:1;min-height:46px;border-radius:12px;border:0;background:#059669;color:#fff;font-size:14px;font-weight:900;cursor:pointer">'+(q===1000?'1kg':q+'g')+'</button>';
    }).join('');
    var rBtns=[10,20,50,100].map(function(rs){
      return '<button type="button" data-vbk-loose-r="'+rs+'" style="flex:1;min-height:46px;border-radius:12px;border:0;background:#f59e0b;color:#0f172a;font-size:14px;font-weight:900;cursor:pointer">₹'+rs+'</button>';
    }).join('');
    panel.innerHTML=
      '<div style="font-size:10px;font-weight:900;letter-spacing:.12em;color:#fcd34d">⚡ DAILY LOOSE — ORU TAP</div>'+
      '<div id="vbkLooseTopBar" style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0"></div>'+
      '<div id="vbkLooseSmartDisplay"></div>'+
      '<div style="display:flex;gap:6px;margin-top:10px">'+wBtns+'</div>'+
      '<div style="display:flex;gap:6px;margin-top:6px">'+rBtns+'</div>'+
      '<button type="button" id="vbkLooseSmartAdd" style="width:100%;min-height:54px;margin-top:10px;border-radius:14px;border:0;background:linear-gradient(90deg,#fbf2d0,#e5be5c);color:#06070a;font-size:16px;font-weight:900;cursor:pointer">✓ Add to Bill Cart</button>';
    anchor.parentNode.insertBefore(panel,anchor);
    panel.querySelectorAll('[data-vbk-loose-w]').forEach(function(b){b.addEventListener('click',function(){setWeight(Number(b.getAttribute('data-vbk-loose-w')));});});
    panel.querySelectorAll('[data-vbk-loose-r]').forEach(function(b){b.addEventListener('click',function(){setRupees(Number(b.getAttribute('data-vbk-loose-r')));});});
    $('vbkLooseSmartAdd').addEventListener('click',function(){
      if(typeof window.addLooseToCart==='function')window.addLooseToCart();
      setTimeout(updateDisplay,60);
    });
    ['looseGrams','looseRupees','looseRatePerKg','looseCustomName'].forEach(function(id){
      var el=$(id);if(el&&!el.__vbkLooseSmartBound){el.__vbkLooseSmartBound=true;el.addEventListener('input',updateDisplay);}
    });
    var sel=$('looseProductSelect');
    if(sel&&!sel.__vbkLooseSmartBound){sel.__vbkLooseSmartBound=true;sel.addEventListener('change',function(){setTimeout(updateDisplay,30);});}
    renderTop();updateDisplay();
  }
  function boot(){wrapVoice();injectPanel();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
  setInterval(function(){
    boot();
    var sec=$('simSec_loose');
    if(sec&&!sec.classList.contains('hidden')){renderTop();updateDisplay();}
  },4000);
  window.vbkLooseSmartTest={calc:calc,parseLooseVoice:parseLooseVoice,addLooseVoice:addLooseVoice,topLoose:topLoose,selectLoose:selectLoose,setWeight:setWeight,setRupees:setRupees};
})();
