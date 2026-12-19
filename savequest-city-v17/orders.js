/* One-shot alerts and good-till-cancelled limits on the shared monthly tape. */
globalThis.SaveQuestOrders = (() => {
  'use strict';
  const maxOpen=6,maxLog=6;
  const trade=kind=>kind==='buy'||kind==='sell';
  const alert=kind=>kind==='above'||kind==='below';
  const enabled=a=>a&&!a.future&&['stocks','funds'].includes(a.category);
  const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  const canTrade=(s,a)=>s.prototypeToolsAccess||s.completedModules.includes(a.moduleId);
  const validQuantity=(kind,n)=>trade(kind)?int(n,1,1000000):alert(kind)&&n===0;
  const empty=()=>({pending:[],log:[]});
  const fmt=c=>(c/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const description={cash:'not enough cash',units:'not enough units',locked:'tool locked',limit:'trade limit',cancel:'canceled'};
  const priceAt=(quote,kind)=>kind==='buy'?quote.askCents:kind==='sell'?quote.bidCents:quote.midCents;
  const reached=(kind,price,limit)=>kind==='buy'||kind==='below'?price<=limit:price>=limit;
  function record(s,row,status,price=row[4]){
    const [,asset,kind,quantity]=row;
    s.orders.log.push([s.tick,asset,kind,quantity,price,status]);
    s.orders.log=s.orders.log.slice(-maxLog);
  }
  function fills(s){
    let cashDelta=0,count=0;
    for(const [tick,,kind,quantity,price,status] of s.orders?.log||[]){
      if(tick!==s.tick||status!=='filled')continue;
      count++;
      cashDelta+=price*quantity*(kind==='sell'?1:-1);
    }
    return {cashDelta,count};
  }
  function create({catalog,metrics,orderQuote,transact}){
    const assets=new Map(catalog.filter(enabled).map(a=>[a.id,a]));
    // Small numeric tuples keep all active orders and the latest six notices in the save.
    function restore(raw,s){
      if(raw===undefined)return empty();
      if(!raw||!Array.isArray(raw.pending)||raw.pending.length>maxOpen||
         !Array.isArray(raw.log)||raw.log.length>maxLog)return null;
      const out=empty(),seen=new Set([...(s.goals||[]),...(s.deposits||[])].map(item=>item.id));
      for(const row of raw.pending){
        if(!Array.isArray(row)||row.length!==6)return null;
        const [id,asset,kind,quantity,limit,tick]=row;
        if(!int(id,1,s.nextId-1)||seen.has(id)||!assets.has(asset)||!validQuantity(kind,quantity)||
           !int(limit,1,100000000)||!int(tick,0,s.tick))return null;
        seen.add(id);out.pending.push([...row]);
      }
      for(const row of raw.log){
        if(!Array.isArray(row)||row.length!==6)return null;
        const [tick,asset,kind,quantity,price,status]=row;
        if(!int(tick,0,s.tick)||!assets.has(asset)||!validQuantity(kind,quantity)||!int(price,1,101000000)||
           !(alert(kind)?['alert','cancel']:['filled','cancel','cash','units','locked','limit']).includes(status))return null;
        out.log.push([...row]);
      }
      return out;
    }
    function place(s,input){
      if(!input||!assets.has(input.assetId))return 'Choose a stock or fund.';
      const {assetId,kind,priceCents,expectedTick,quantity=0}=input;
      if(expectedTick!==s.tick)return 'The month changed. Check the price and try again.';
      if(!int(priceCents,1,100000000))return 'Use a price from 0.01 to 1,000,000 with up to two decimals.';
      if(!validQuantity(kind,quantity))return 'Check the number of whole units above.';
      const asset=assets.get(assetId),quote=orderQuote(s,assetId);
      if(trade(kind)&&!canTrade(s,asset))return 'Unlock this tool to place an order.';
      if(reached(kind,priceAt(quote,kind),priceCents)){
        if(alert(kind))return 'Choose an alert price above or below the current mid price.';
        return 'Already at your limit. Use Review '+kind+' to trade now.';
      }
      if(kind==='buy'&&quantity*priceCents>metrics(s).availableCashCents)return 'Not enough available cash at this limit.';
      if(kind==='sell'&&quantity>(s.holdings[assetId]?.quantity||0))return 'You cannot sell more than you hold.';
      const {pending}=s.orders;
      if(pending.length>=maxOpen)return 'You can have six open orders and alerts. Cancel one first.';
      if(pending.some(([,a,k,n,p])=>a===assetId&&k===kind&&n===quantity&&p===priceCents))return 'Already active at this price.';
      if(alert(kind)&&!s.watch.includes(assetId)){
        if(s.watch.length>=18)return 'Remove an item from your watchlist first.';
        s.watch.push(assetId);
      }
      pending.push([s.nextId++,assetId,kind,quantity,priceCents,s.tick]);
    }
    function cancel(s,id){
      const pending=s.orders.pending,i=pending.findIndex(row=>row[0]===id);
      if(i<0)return 'This order or alert is no longer active.';
      record(s,pending.splice(i,1)[0],'cancel');
    }
    function unwatch(s,id){
      for(const [orderId,a,k] of [...s.orders.pending])if(a===id&&alert(k))cancel(s,orderId);
    }
    function settle(s){
      if(!s.orders?.pending.length)return;
      // transact validates and copies the whole ledger. Resolve by ID after each fill.
      for(const row of [...s.orders.pending]){
        const [id,assetId,kind,quantity,limit,opened]=row;
        if(s.tick<=opened)continue;
        const price=priceAt(orderQuote(s,assetId),kind);
        const locked=trade(kind)&&!canTrade(s,assets.get(assetId));
        if(!locked&&!reached(kind,price,limit))continue;
        s.orders.pending=s.orders.pending.filter(r=>r[0]!==id);
        if(locked){record(s,row,'locked');continue;}
        if(alert(kind)){record(s,row,'alert',price);continue;}
        if(kind==='buy'&&price*quantity>metrics(s).availableCashCents){record(s,row,'cash');continue;}
        if(kind==='sell'&&quantity>(s.holdings[assetId]?.quantity||0)){record(s,row,'units');continue;}
        const result=transact(s,{assetId,kind,quantity,quoted:true,expectedTick:s.tick,expectedPriceCents:price});
        if(result.error){record(s,row,'limit');continue;}
        Object.assign(s,result.state);
        record(s,row,'filled',price);
      }
    }
    return Object.freeze({restore,place,cancel,unwatch,settle});
  }

  const sessions=new WeakMap();
  const model=()=>globalThis.SaveQuestHubModel;
  const nameOf=id=>model().catalog.find(a=>a.id===id).name;
  const label=(kind,n)=>trade(kind)?(kind==='buy'?'Buy ':'Sell ')+n:'Alert';
  const condition=(kind,n,price)=>label(kind,n)+(kind==='buy'||kind==='below'?' ≤ ':' ≥ ')+fmt(price);
  const placed=(row,compact)=>{
    const [id,asset,kind,n,p]=row;
    const desc=condition(kind,n,p),name=nameOf(asset);
    return '<div class="sqo-row"><div>'+(compact?'':'<b>'+name+'</b>')+'<span>'+desc+'</span></div>'+
      '<button class="hub-link" type="button" data-sqo-cancel="'+id+'" aria-label="Cancel '+desc+' for '+name+'">Cancel</button></div>';
  };
  function activity([,,kind,n,price,status]){
    return status==='filled'?(kind==='buy'?'Bought ':'Sold ')+n+' at '+fmt(price):
      status==='alert'?'Price alert · '+fmt(price):label(kind,n)+' · '+description[status];
  }
  function receipt(row){
    return '<div class="sqo-row"><div><b>'+nameOf(row[1])+'</b><span>'+activity(row)+'</span></div><span>Month '+row[0]+'</span></div>';
  }
  function summary(s){
    const {pending,log}=s.orders||empty();
    if(!pending.length&&!log.length)return '';
    const recent=log.at(-1);
    const headline=recent?'Month '+recent[0]+' · '+nameOf(recent[1])+' · '+(recent[5]==='filled'?'order filled':recent[5]==='alert'?'price alert':'canceled'):'';
    return '<details class="hub-disclosure sqo-book" id="sqo-book"><summary>Orders &amp; alerts'+
      (pending.length?' · '+pending.length+' open':'')+'<span role="status">'+headline+'</span></summary>'+
      pending.map(row=>placed(row,false)).join('')+
      (log.length?'<h4>Recent activity</h4>'+[...log].reverse().map(receipt).join(''):'')+
      '<p class="sqo-feedback" role="status"></p></details>';
  }
  function ticket(s,asset,{side='buy',quantity=1,unlocked,host}={}){
    if(!enabled(asset))return '';
    const rows=(s.orders?.pending||[]).filter(row=>row[1]===asset.id);
    const notices=(s.orders?.log||[]).filter(row=>row[0]===s.tick&&row[1]===asset.id&&row[5]!=='cancel');
    const draft=sessions.get(host)?.[asset.id];
    const value=draft&&/^[\d.]{0,20}$/.test(draft.price)?draft.price:'';
    return '<details class="hub-disclosure sqo-editor" id="sqo-editor" data-sqo-asset="'+asset.id+'" data-sqo-side="'+side+'" data-sqo-month="'+s.tick+'"'+(draft?.open?' open':'')+'>'+
      '<summary>'+(unlocked?'Limit order or alert':'Price alert')+(rows.length?' · '+rows.length+' open':'')+
      (notices.length?'<span class="sqo-triggered" role="status">'+notices.map(activity).join(' · ')+'</span>':'')+'</summary>'+
      '<label class="hub-field" for="sqo-target">Target price per unit<input id="sqo-target" type="number" step="0.01" min="0.01" max="1000000" inputmode="decimal" value="'+value+'" aria-describedby="sqo-hint sqo-feedback"></label>'+
      (unlocked?'<p id="sqo-estimate" role="status">'+estimate(side,quantity,value)+'</p>':'')+
      '<div class="sqo-actions">'+(unlocked?'<button type="button" class="hub-secondary" id="sqo-place">'+orderLabel(side,quantity)+'</button>':'')+
      '<button type="button" class="hub-secondary" id="sqo-alert">Set alert</button></div>'+
      '<p id="sqo-hint">'+(unlocked?'Orders are checked monthly. Cash and units aren’t reserved. ':'')+
      'Alerts use the mid price and add this asset to your watchlist.</p><p id="sqo-feedback" class="sqo-feedback" role="status"></p>'+
      rows.map(row=>placed(row,true)).join('')+'</details>';
  }
  function orderLabel(side,n){
    return (side==='buy'?'Limit buy':'Limit sell')+(int(Number(n),1,1000000)?' · '+Number(n):'');
  }
  const cents=raw=>/^\d+(?:\.\d{1,2})?$/.test(raw)?Math.round(Number(raw)*100):NaN;
  function estimate(side,n,value){
    const target=cents(value),buy=side==='buy';
    if(!int(target,1,100000000)||!int(Number(n),1,1000000))return buy?'Buy when the ask reaches your price or lower.':'Sell when the bid reaches your price or higher.';
    return (buy?'Ask ≤ ':'Bid ≥ ')+fmt(target)+(buy?' · Pay up to ':' · Receive at least ')+fmt(Number(n)*target);
  }
  function bind(host,{getState,place,cancel}){
    const drafts=Object.create(null);
    sessions.set(host,drafts);
    const find=selector=>host.querySelector(selector);
    function feedback(selector,message,error=false){
      const el=find(selector);
      if(!el)return;
      el.textContent=message;
      el.classList.toggle('sqo-error',error);
    }
    function remember(e){
      const editor=e.target.closest?.('#sqo-editor');
      if(!editor||!host.contains(editor))return;
      drafts[editor.dataset.sqoAsset]={open:editor.open,price:editor.querySelector('#sqo-target').value};
    }
    function onInput(e){
      if(e.target.id==='sqo-target')remember(e);
      if(e.target.id==='hub-quantity'||e.target.id==='sqo-target'||e.target.dataset.size){
        const button=find('#sqo-place');
        if(button){
          const side=find('#sqo-editor').dataset.sqoSide,n=find('#hub-quantity')?.value;
          button.textContent=orderLabel(side,n);
          find('#sqo-estimate').textContent=estimate(side,n,find('#sqo-target').value);
        }
        feedback('#sqo-feedback','');
      }
    }
    function onClick(e){
      const el=e.target;
      if(el.dataset.size){onInput(e);return;}
      if(el.dataset.sqoCancel){
        const editor=!!el.closest('#sqo-editor'),error=cancel(Number(el.dataset.sqoCancel));
        feedback(editor?'#sqo-feedback':'#sqo-book .sqo-feedback',error||'Canceled.',!!error);
        find(editor?'#sqo-editor summary':'#sqo-book summary')?.focus();
        return;
      }
      if(el.id!=='sqo-place'&&el.id!=='sqo-alert')return;
      const editor=el.closest('#sqo-editor');
      if(!editor||!host.contains(editor))return;
      const field=editor.querySelector('#sqo-target');
      const {sqoAsset:assetId,sqoSide:side,sqoMonth}=editor.dataset;
      const raw=field.value.trim();
      const priceCents=cents(raw);
      const trigger=el.id==='sqo-alert',kind=trigger?(priceCents>getState().prices[assetId]?'above':'below'):side;
      const quantity=trigger?0:Number(find('#hub-quantity')?.value);
      const error=place({assetId,kind,quantity,priceCents,expectedTick:Number(sqoMonth)});
      feedback('#sqo-feedback',error||(trigger?'Alert set.':'Limit order placed.'),!!error);
      if(!error){
        drafts[assetId]={open:true,price:''};
        const input=find('#sqo-target');if(input)input.value='';
        const total=find('#sqo-estimate');
        if(total)total.textContent=estimate(side,quantity,'');
      }
    }
    host.addEventListener('toggle',remember,true);
    host.addEventListener('input',onInput);
    host.addEventListener('click',onClick);
    return ()=>{sessions.delete(host);host.removeEventListener('toggle',remember,true);host.removeEventListener('input',onInput);host.removeEventListener('click',onClick);};
  }
  return Object.freeze({create,bind,summary,ticket,fills});
})();
