/* One market ledger; all cash lives in the shared bank wallet. Integer hundredths only. */
const SaveQuestMarketModel = (() => {
  const LIMIT = 1000000000, EVENT_LIMIT = 100;
  const ids = ['bond','shares','fund'], tools = ['debt','business','portfolio'];
  const prices = [[10000,9200,9200,9200,0],[5000,4500,5500,4200],[2500,3000,2400,2700]];
  const integer = (n,min=0,max=LIMIT) => Number.isSafeInteger(n) && n>=min && n<=max;
  const initialState = () => ({version:1,events:[],goals:['none','none','none','none','none'],plan:null});
  const blank = () => ({stage:0,quantity:0,costCents:0,boughtCents:0,soldCents:0,principalCents:0,couponCents:0,dividendCents:0,realizedCents:0});
  function apply(world,event) {
    if (!Array.isArray(event) || !['b','s','n'].includes(event[0]) || !integer(event[1],0,2)) return 'Invalid market event.';
    const [kind,index,quantity] = event, a=world.assets[index], price=prices[index][a.stage];
    let delta=0;
    if(kind==='n') {
      if(event.length!==2 || a.stage>=prices[index].length-1) return 'This scenario has no further events.';
      a.stage++;
      if(index===0 && a.stage===4) {
        const principal=a.quantity*10000,coupon=a.quantity*800;
        a.principalCents+=principal;a.couponCents+=coupon;a.realizedCents+=principal-a.costCents;
        delta=principal+coupon;a.quantity=0;a.costCents=0;
      }
      if(index===1 && a.stage===2) { const payment=a.quantity*200;a.dividendCents+=payment;delta=payment; }
    } else {
      if(event.length!==3 || !integer(quantity,1,100000) || (index===0 && kind==='b' && a.stage>=3) || price<=0) return 'Choose a positive whole quantity while the issue is open.';
      const total=quantity*price;
      if(!integer(total,1)) return 'This transaction exceeds the simulation limit.';
      if(kind==='b') {a.quantity+=quantity;a.costCents+=total;a.boughtCents+=total;delta=-total;}
      else {
        if(quantity>a.quantity) return 'You cannot sell more than you hold.';
        const basis=quantity===a.quantity?a.costCents:Math.round(a.costCents*quantity/a.quantity);
        a.quantity-=quantity;a.costCents-=basis;a.soldCents+=total;a.realizedCents+=total-basis;delta=total;
      }
    }
    if(!['quantity','costCents','boughtCents','soldCents','principalCents','couponCents','dividendCents'].every(k=>integer(a[k])) || !integer(a.realizedCents,-LIMIT,LIMIT)) return 'This sandbox reached its accounting limit.';
    world.externalFlowCents-=delta;
    if(!integer(world.externalFlowCents,-LIMIT,LIMIT)) return 'This sandbox reached its accounting limit.';
    return {deltaCents:delta};
  }
  function validate(raw) {
    if(!raw || raw.version!==1 || !Array.isArray(raw.events) || raw.events.length>EVENT_LIMIT || !Array.isArray(raw.goals) || raw.goals.length!==5 || raw.goals.some(g=>!['none','near','six','long'].includes(g))) return null;
    if(raw.plan!==null && (!Array.isArray(raw.plan)||raw.plan.length!==5||raw.plan.some(n=>!integer(n,0,100))||raw.plan.reduce((a,b)=>a+b,0)!==100)) return null;
    const state={version:1,events:[],goals:[...raw.goals],plan:raw.plan===null?null:[...raw.plan]};
    const world={assets:[blank(),blank(),blank()],externalFlowCents:0};
    for(const e of raw.events) { const result=apply(world,e);if(typeof result==='string')return null;state.events.push([...e]); }
    return {state,world};
  }
  const restore = raw => {const result=validate(raw);return result?result.state:initialState();};
  const derive = raw => {const result=validate(raw)||validate(initialState());return result.world;};
  function transact(raw,index,kind,quantity,walletCents=LIMIT) {
    const valid=validate(raw);
    if(!valid || !integer(index,0,2) || !['b','s','n'].includes(kind))return {error:'The saved market history is invalid.'};
    if(valid.state.events.length>=EVENT_LIMIT)return {error:'This teaching scenario has reached its 100-action limit.'};
    const event=kind==='n'?[kind,index]:[kind,index,quantity], result=apply(valid.world,event);
    if(typeof result==='string')return {error:result};
    if(!integer(walletCents) || walletCents+result.deltaCents<0 || walletCents+result.deltaCents>LIMIT)return {error:'There is not enough available money, or the simulation limit was reached.'};
    valid.state.events.push(event);
    return {state:valid.state,world:valid.world,error:null,deltaCents:result.deltaCents};
  }
  function setGoal(raw,index,goal) {const state=restore(raw);if(!integer(index,0,4)||!['none','near','six','long'].includes(goal))return {error:'Choose an available goal.'};state.goals[index]=goal;return {state,error:null};}
  function setPlan(raw,plan) {const state=restore(raw);if(plan!==null&&(!Array.isArray(plan)||plan.length!==5||plan.some(n=>!integer(n,0,100))||plan.reduce((a,b)=>a+b,0)!==100))return {error:'Enter whole percentages from 0 to 100 that add up to 100.'};state.plan=plan===null?null:[...plan];return {state,error:null};}
  function portfolio(raw,bank) {
    const world=derive(raw), a=world.assets;
    const values=[bank.walletCents,bank.activeDeposit?bank.activeDeposit.principalCents:0,...a.map((asset,i)=>asset.quantity*prices[i][asset.stage])];
    const totalCents=values.reduce((sum,n)=>sum+n,0), paidIncomeCents=bank.earnedInterestCents+a.reduce((n,x)=>n+x.couponCents+x.dividendCents,0);
    return {values,totalCents,allocation:values.map(v=>totalCents?v/totalCents*100:0),paidIncomeCents,unrealizedCents:a.reduce((n,x,i)=>n+x.quantity*prices[i][x.stage]-x.costCents,0),realizedCents:a.reduce((n,x)=>n+x.realizedCents,0),startingFundsCents:20000,ownTopupsCents:0,learningCashCents:0};
  }
  return Object.freeze({ids,tools,prices,LIMIT,EVENT_LIMIT,initialState,validate,restore,derive,transact,setGoal,setPlan,portfolio});
})();

function createSaveQuestMarketTool(root, options={}) {
  const dialog=root.querySelector('#sqx-dialog');
  if(!dialog)throw new Error('Market dialog #sqx-dialog is missing.');
  const model=SaveQuestMarketModel, bank=options.bank;
  let state=model.restore(options.initialState), selected='debt', notice='', blocked=false;
  const money=n=>(n/100).toLocaleString('en-US',{minimumFractionDigits:n%100?2:0,maximumFractionDigits:2});
  const signed=n=>(n>0?'+':n<0?'−':'')+money(Math.abs(n));
  const unlocked=id=>typeof options.isUnlocked==='function'&&options.isUnlocked(id);
  const $=id=>dialog.querySelector('#'+id);
  const change=()=>{if(typeof options.onChange==='function')options.onChange();};
  const names=['Route bond','Pixel shares','Different Industries fund'];
  const assetLabels=['Available cash','Deposit principal','Route bond','Pixel shares','Fund units'];
  const goalLabels={none:'No goal linked',near:'Needed next week',six:'Goal in six months',long:'Long-term goal'};
  const sources=[
    [ ['Issue terms · fictional Route disclosure','Route delivers parcels around the city by bicycle. One bond costs 100 at issue; face value 100. Fixed annual coupon 8% of face value: 8 per bond, paid once at the end of one teaching year. No interim coupon, taxes or fees. Repayment depends on the issuer.'], ['Simulated market quote · year in progress','Comparable bonds offer higher coupons. The indicative selling price is now 92. A market price decline alone is not a missed payment.'], ['Issuer update · fictional Route disclosure','Route reports weaker cash flow and warns that payment may be delayed. The current indicative price remains 92. The coupon is not cash until it is paid.'], ['Maturity notice · fictional Route disclosure','The one-year maturity date arrives, but Route delays repayment. No principal or coupon is paid yet. The held bond remains a repayment claim, valued at the last indicative price of 92; this is not guaranteed cash. New purchases are closed. You may hold the claim or sell it at the current indicative quote.'], ['Recovery notice · fictional Route disclosure','In this scripted scenario, one step after the delay Route pays 100 principal and 8 coupon for each bond still held. Sold bonds receive no later payments. This recovery is a scenario outcome, not a promise about other issuers.'] ],
    [ ['Business profile · fictional Pixel report','Pixel Studio develops games. The current price is 50. You own part of the business, with no guaranteed selling price or dividend. Ordinary market purchases may be from another investor.'], ['Company report + simulated market quote','Profit is 24, up from 20 last year but below some participants’ expectation of 30. The scenario price changes to 45. Better business results do not fix market expectations or guarantee a higher price.'], ['Board dividend decision + simulated market quote','Pixel releases a new game. Participants revise expectations; the scenario price is 55. The board pays a one-time dividend of 2 for each share held at this event. New purchases after this event do not receive that past payment. Neither the price response nor future dividends is guaranteed.'], ['Company outlook + simulated market quote','The outlook becomes less certain and some participants lower expectations. The scenario price is 42. A similar real-world news item would not always produce the same price movement. No further dividend is paid.'] ],
    [ ['Fund factsheet · fictional teaching fund','Different Industries holds four sectors: food 25%, transport 25%, telecom 25% and games 25%. A unit starts at 25. Management costs 0 and transaction costs 0 in this simplified scenario; no taxes. It has no scheduled income distribution.'], ['Simulated fund valuation · event 1','The combined value of the underlying businesses rises; one unit is now 30. Diversification reduces dependence on one company but does not remove market risk.'], ['Simulated fund valuation · event 2','Several sectors fall together. The unit price is now 24. A fund can lose value; sector labels do not guarantee independent risks.'], ['Simulated fund valuation · event 3','Some underlying assets recover, bringing one unit to 27. This scripted result is not a forecast. Check composition, costs and risks before choosing a fund.'] ]
  ];
  const ledger=rows=>'<dl class="sqx-ledger">'+rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>';
  const button=(action,label,cls='sqd-secondary',extra='')=>'<button type="button" class="'+cls+'" data-sqx-action="'+action+'" '+extra+'>'+label+'</button>';
  function flowMatches(candidate) {return model.derive(candidate).externalFlowCents===(bank.getState().externalFlowCents||0);}
  function renderAsset(index) {
    const a=model.derive(state).assets[index],price=model.prices[index][a.stage],isBond=index===0,done=a.stage===model.prices[index].length-1,closed=isBond&&a.stage>=3;
    const source=sources[index][a.stage],income=isBond?a.couponCents:a.dividendCents;
    return '<section class="sqx-instrument"><div class="sqx-instrument-heading"><div><span class="sqx-eyebrow">'+(isBond?'CREDITOR':index===1?'CO-OWNER':'FUND UNIT HOLDER')+'</span><h4>'+names[index]+'</h4></div><div class="sqx-quote"><span>Current '+(isBond&&a.stage===4?'status':'unit price')+'</span><strong>'+(isBond&&a.stage===4?'Repaid':money(price))+'</strong></div></div>'+
      '<div class="sqx-source"><strong>'+source[0]+'</strong><p>'+source[1]+'</p></div>'+
      (isBond?ledger([['Issuer / issue','Route · one-year delivery company bond'],['Face value / coupon per held bond','100 / 8 at maturity'],['Repayment date','End of one teaching year; may be delayed'],['Risk','Issuer may fail to pay; early sale price can fall']]):index===2?'<div class="sqx-composition" aria-label="Fund composition: four equal sector shares">'+['Food','Transport','Telecom','Games'].map((s,i)=>'<span class="sqx-sector sqx-sector-'+i+'">'+s+'<b>25%</b></span>').join('')+'</div>'+para('Risks: market losses, correlated sector declines, and dependence on underlying assets. Diversification is not a guarantee of capital preservation.'):para('Check company reports, official disclosures and several sources. A lower price alone does not establish value. Dividends may be reduced or cancelled.'))+
      ledger([['Whole '+(isBond?'bonds':index===1?'shares':'units')+' held',String(a.quantity)],['Purchase cost of current holding',money(a.costCents)],['Current holding value',money(a.quantity*price)],['Unrealized price change',signed(a.quantity*price-a.costCents)],['Total purchase outflows',money(a.boughtCents)],['Sale proceeds actually received',money(a.soldCents)],...(isBond?[['Principal actually returned',money(a.principalCents)],['Coupons actually paid',money(income)]]:[['Dividends actually paid',money(income)]]),['Realized price result',signed(a.realizedCents)]])+
      para('Realized price result compares sale proceeds or principal returned with the corresponding purchase cost. Paid income is shown separately. Unrealized change is not a cash payment.')+
      '<div class="sqx-trade"><label for="sqx-quantity">'+(isBond?'Bonds':'Whole '+(index===1?'shares':'units'))+'<input id="sqx-quantity" type="number" min="1" max="100000" step="1" inputmode="numeric" value="1" aria-describedby="sqx-notice"></label><div>'+button('buy','Buy','sqb-primary',closed||blocked?'disabled':'')+button('sell','Sell','sqd-secondary',!a.quantity||blocked?'disabled':'')+'</div></div>'+
      '<div class="sqx-event-row"><span>Scripted event '+a.stage+' of '+(model.prices[index].length-1)+'</span>'+button('advance',done?'Scenario complete':isBond&&a.stage===3?'Resolve delayed payment':'Advance next event','sqd-secondary',done||blocked?'disabled':'')+'</div>'+
      para('Accelerated teaching events are independent of deposit months. Transactions earn no learning reward. You may hold, research, sell, or choose not to buy.')+'</section>';
  }
  function para(text){return '<p class="sqx-copy">'+text+'</p>';}
  function goals() {
    return '<section class="sqx-section"><h4>Give each part a purpose</h4>'+para('A label records your own goal. It does not make an instrument suitable or guarantee money will be available on that date.')+'<div class="sqx-goals">'+assetLabels.map((s,i)=>'<label for="sqx-goal-'+i+'">'+s+'<select id="sqx-goal-'+i+'" data-sqx-goal="'+i+'">'+Object.keys(goalLabels).map(g=>'<option value="'+g+'" '+(state.goals[i]===g?'selected':'')+'>'+goalLabels[g]+'</option>').join('')+'</select></label>').join('')+'</div></section>';
  }
  function renderPortfolio() {
    const p=model.portfolio(state,bank.getState());
    return '<section class="sqx-portfolio"><div class="sqx-total"><span>Cash + deposit principal + current market values</span><strong>'+money(p.totalCents)+'</strong><small>Accrued, unpaid deposit interest is excluded.</small></div><div class="sqx-allocation" aria-label="Current allocation">'+p.values.map((v,i)=>'<span class="sqx-allocation-'+i+'" style="width:'+p.allocation[i]+'%" title="'+assetLabels[i]+' '+p.allocation[i].toFixed(1)+'%"></span>').join('')+'</div>'+ledger(assetLabels.map((label,i)=>[label,money(p.values[i])+' · '+p.allocation[i].toFixed(1)+'%']))+ledger([['Starting simulation funds','200'],['Own top-ups','0'],['Learning cash rewards','0'],['Interest, coupons and dividends paid',money(p.paidIncomeCents)],['Unrealized market price change',signed(p.unrealizedCents)],['Realized market price result',signed(p.realizedCents)]])+para('Total value = starting funds + paid income + realized and unrealized price results. Transfers between instruments do not create income. Lesson examples and learning points are separate from this wallet.')+goals()+
      '<section class="sqx-section"><h4>Compare with your own plan</h4>'+para('No allocation is selected by default. Several plans can fit different goals; 50/50 is a lesson example, not a required strategy. Review dates, access to money, risks and costs before changing a plan.')+
      (state.plan?ledger(assetLabels.map((label,i)=>[label,'Plan '+state.plan[i]+'% · now '+p.allocation[i].toFixed(1)+'% · difference '+(p.allocation[i]-state.plan[i]>0?'+':'')+(p.allocation[i]-state.plan[i]).toFixed(1)+' pp'])):para('No target allocation saved.'))+
      '<fieldset class="sqx-plan"><legend>Optional target percentages · total must be 100</legend>'+assetLabels.map((s,i)=>'<label for="sqx-plan-'+i+'">'+s+'<input id="sqx-plan-'+i+'" type="number" min="0" max="100" step="1" value="'+(state.plan?state.plan[i]:'')+'" inputmode="numeric"></label>').join('')+'</fieldset><div class="sqx-plan-actions">'+button('save-plan','Save my plan')+button('clear-plan','Clear plan')+'</div></section>'+renderAsset(2)+'</section>';
  }
  function render() {
    const w=bank.getState();
    dialog.innerHTML='<div class="sqm-top"><span>YOUR CITY · VIRTUAL MARKET</span>'+button('dismiss','×','sqb-close sqd-close','aria-label="Close market tools"')+'</div><h3 id="sqx-title">'+(selected==='debt'?'Understand the issuer.':selected==='business'?'Own a piece of a business.':'See the whole picture.')+'</h3>'+para('Fictional businesses, events and practice units. Shared starting funds: 200. No real money is used; trades and unlocking tools add no rewards.')+'<nav class="sqx-tabs" aria-label="Market tool">'+['debt','business','portfolio'].map((id,i)=>'<button type="button" data-sqx-tool="'+id+'" aria-pressed="'+(selected===id)+'" '+(!unlocked(id)?'disabled':'')+'>'+['Bonds','Shares','Portfolio & fund'][i]+'</button>').join('')+'</nav><div class="sqx-cash"><span>Available shared wallet</span><strong>'+money(w.walletCents)+'</strong><small>Deposit principal '+money(w.activeDeposit?w.activeDeposit.principalCents:0)+' · all instruments use this wallet</small></div><p id="sqx-notice" class="sqx-notice" role="status" aria-live="polite" '+(!notice?'hidden':'')+'></p>'+(selected==='portfolio'?renderPortfolio():renderAsset(selected==='debt'?0:1));
    $('sqx-notice').textContent=notice;
    if(blocked)for(const e of dialog.querySelectorAll('input,select'))e.disabled=true;
  }
  function reconcile() {
    blocked=!flowMatches(state);
    if(blocked)notice='The market history does not match the shared wallet’s recorded transfers. Trading is paused. Restore a matching bank and market save together; no money has been created or moved.';
    return !blocked;
  }
  function commit(result,message) {
    if(result.error){notice=result.error;render();return false;}
    if(result.deltaCents) {const transfer=bank.exchange(result.deltaCents,false);if(transfer.error){notice=transfer.error;render();return false;}}
    state=result.state;notice=message;render();change();return true;
  }
  dialog.addEventListener('click',event=>{
    const target=event.target.closest('[data-sqx-action]'), tab=event.target.closest('[data-sqx-tool]');
    if(target&&dialog.contains(target)&&target.dataset.sqxAction==='dismiss'){dialog.close();return;}
    if(tab&&dialog.contains(tab)){if(unlocked(tab.dataset.sqxTool)){selected=tab.dataset.sqxTool;notice='';reconcile();render();}return;}
    if(!target||!dialog.contains(target)||!unlocked(selected))return;
    if(!reconcile()){render();return;}
    const action=target.dataset.sqxAction,index=selected==='debt'?0:selected==='business'?1:2;
    if(!unlocked(model.tools[index]))return;
    if(action==='buy'||action==='sell') {
      const raw=$('sqx-quantity').value.trim(),quantity=raw===''?NaN:Number(raw),kind=action==='buy'?'b':'s';
      const result=model.transact(state,index,kind,quantity,bank.getState().walletCents);
      commit(result,result.error?'':(action==='buy'?'Purchase recorded. Cash moved into your holding.':'Sale recorded at the current quote. Only shares or units still held receive later payments.'));
    } else if(action==='advance') {
      const result=model.transact(state,index,'n',undefined,bank.getState().walletCents);
      commit(result,result.error?'':sources[index][result.world.assets[index].stage][1]);
    } else if(action==='save-plan'&&selected==='portfolio') {
      const values=assetLabels.map((_,i)=>{const value=$('sqx-plan-'+i).value.trim();return value===''?NaN:Number(value);});
      commit(model.setPlan(state,values),'Your optional target allocation was saved. No trades were made.');
    } else if(action==='clear-plan'&&selected==='portfolio')commit(model.setPlan(state,null),'Target allocation cleared. Your holdings are unchanged.');
  });
  dialog.addEventListener('change',event=>{
    const input=event.target;
    if(!input.matches('[data-sqx-goal]')||selected!=='portfolio'||!unlocked('portfolio')||!reconcile())return;
    const result=model.setGoal(state,Number(input.dataset.sqxGoal),input.value);
    commit(result,'Goal label updated. Check access to money and risk against your timeline.');
  });
  reconcile();render();
  return {
    open(id) {if(!['debt','business','portfolio'].includes(id)||!unlocked(id))return false;selected=id;notice='';reconcile();render();if(!dialog.open)dialog.showModal();return !blocked;},
    close(){if(dialog.open)dialog.close();},
    getState(){return model.restore(state);},
    restore(raw){const valid=model.validate(raw),candidate=valid?valid.state:model.initialState();if(dialog.open&&!unlocked(selected))dialog.close();if(valid&&JSON.stringify(candidate)===JSON.stringify(state)&&flowMatches(state)){blocked=false;return true;}state=candidate;notice=valid?'':'The market save was invalid. No trades were restored.';const good=reconcile();render();return good&&!!valid;}
  };
}
globalThis.SaveQuestMarketModel=SaveQuestMarketModel;
globalThis.createSaveQuestMarketTool=createSaveQuestMarketTool;
