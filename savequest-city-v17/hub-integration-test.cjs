/* Offline full-app acceptance of the Financial Hub. Uses the shared deterministic clock. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const {makeHarness,courseRoute,stepLabel}=require('./test-harness.cjs');
const reports=[];
const check=(label,run)=>{run();reports.push(label);console.log('PASS '+label);};
const fixture=patch=>({version:'module-buildings-city-v7',uiVersion:'city-financial-hub-v7',mainDone:15,prototypeAccess:false,prototypeDone:[],sideDone:{flags:0,pause:0,security:0},active:'flags:0',selected:'portfolio',window:2,view:'market',...patch});
const copy=value=>JSON.parse(JSON.stringify(value));
function reveal(element){for(let node=element;node;node=node.parentNode)if(node.tagName==='details'&&!node.open){node.open=true;node.setAttribute('open','');node.dispatchEvent({type:'toggle',bubbles:false});}return element;}
function query(h,selector){const element=h.doc.querySelector(selector);assert(element,'Missing interface control '+selector);return element;}
function click(h,selector){reveal(query(h,selector)).click();}
function value(h,id,next){if(['hub-quantity','hub-side','hub-deposit-amount'].includes(id)){if(h.$('hub-new-order'))h.click('hub-new-order');else if(h.$('hub-edit-order'))h.click('hub-edit-order');}const element=h.$(id);assert(element,'Missing input '+id);reveal(element);element.value=String(next);element.dispatchEvent({type:'change'});return element;}
function nav(h,action){click(h,'[data-action="'+action+'"]');}
function tab(h,name){
  if(h.$('hub-news-dialog').open)click(h,'[data-hub-action="close-news"]');
  if(h.$('hub-secondary-dialog').open)click(h,'[data-hub-action="close-secondary"]');
  click(h,'[data-hub-tab="'+(name==='market'?'market':'money')+'"]');
  if(name==='news'){h.click('sqb-news-open');assert.equal(h.$('hub-news-dialog').open,true);}else if(['goals','history','review'].includes(name)){click(h,'[data-hub-action="open-'+name+'"]');assert.equal(h.$('hub-secondary-dialog').open,true);}
}
function hub(h){return h.snap().hubSimulation;}
function legacyFixture(delayed=false){
  const context=vm.createContext({console});
  for(const file of ['bank-tool.js','market-tool.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),context,{filename:file});
  const bank=vm.runInContext('SaveQuestDepositModel',context),market=vm.runInContext('SaveQuestMarketModel',context);
  let bankState=bank.unlock(bank.initialState()).state;
  bankState=bank.openDeposit(bankState,'short',20).state;
  let marketState=market.initialState();
  const operations=[[0,'b',1],[1,'b',1],[2,'b',1],[1,'n'],[1,'n']];if(delayed)operations.push([0,'n'],[0,'n'],[0,'n']);
  for(const [index,kind,quantity]of operations){
    const result=market.transact(marketState,index,kind,quantity,bankState.walletCents);assert.equal(result.error,null);marketState=result.state;
    if(result.deltaCents){const transfer=bank.exchange(bankState,result.deltaCents);assert.equal(transfer.error,null);bankState=transfer.state;}
  }
  bankState=bank.advanceMonth(bankState).state;
  assert.equal(bankState.walletCents,700);assert.equal(bankState.activeDeposit.principalCents,2000);assert.equal(market.portfolio(marketState,bankState).totalCents,delayed?19900:20700);
  return {version:'module-buildings-city-v6',uiVersion:'city-safety-v6',mainDone:15,prototypeAccess:true,prototypeDone:[],sideDone:{flags:1,pause:0,security:1},active:'pause:0',selected:'portfolio',window:2,view:'market',bankSimulation:copy(bankState),marketSimulation:copy(marketState)};
}
function model(h){return vm.runInContext('SaveQuestHubModel',h.context);}
function metrics(h){return model(h).metrics(hub(h));}
function start(patch={}){const h=makeHarness(fixture(patch));nav(h,'market');return h;}
function nextTick(h){h.advanceTime(60000);}
function detail(h,id){tab(h,'market');click(h,'[data-hub-asset="'+id+'"]');assert.equal(h.$('hub-asset-dialog').open,true);}
function closeDetail(h){if(h.$('hub-asset-dialog').open)h.$('hub-asset-dialog').close();}
function previewTrade(h,id,quantity,side='buy'){detail(h,id);value(h,'hub-quantity',quantity);value(h,'hub-side',side);h.click('hub-preview');assert(h.$('hub-confirm'));}
function buy(h,id,quantity){previewTrade(h,id,quantity);h.click('hub-confirm');assert.equal(hub(h).holdings[id].quantity,quantity);closeDetail(h);}
function openDeposit(h,id,amount){detail(h,id);value(h,'hub-deposit-amount',amount);h.click('hub-open-deposit');h.click('hub-confirm-deposit');closeDetail(h);}
check('opening Financial Hub uses one 1,000-credit wallet',()=>{
  const h=makeHarness();nav(h,'market');assert.equal(h.$('sqb-market-view').hidden,false);assert.equal(h.snap().version,'module-buildings-city-v7');
  assert.equal(h.$('hub-panel').querySelectorAll('svg').length,h.$('hub-challenges').querySelectorAll('svg').length);assert.equal(h.$('hub-panel').querySelector('.hub-chart'),null);assert.equal(h.$('hub-panel').querySelector('.hub-return'),null);assert.equal(h.$('hub-panel').querySelector('.hub-stats'),null);assert.equal(h.$('hub-panel').querySelector('.hub-watchlist'),null);assert.equal(h.$('hub-panel').querySelector('[data-tab="goals"]'),null);assert.equal(metrics(h).totalCents,100000);assert.equal(metrics(h).availableCashCents,100000);assert.equal(metrics(h).returnCents,0);assert.equal(hub(h).rewardsCents,0);
  assert(!('bankSimulation'in h.snap()));assert(!('marketSimulation'in h.snap()));
  assert.equal(h.doc.querySelectorAll('[data-sqd-action]').length,0);assert.equal(h.doc.querySelectorAll('[data-sqx-action]').length,0);
  assert.deepEqual(h.doc.querySelectorAll('[data-hub-tab]').map(button=>button.dataset.hubTab),['money','market']);
  tab(h,'market');assert.equal(h.$('hub-economy').open,false);for(const id of ['hub-next-tick','hub-pause','hub-tick','hub-countdown','hub-event-countdown'])assert.equal(h.$(id),null);assert.equal(h.doc.querySelectorAll('[data-hub-speed]').length,0);assert.match(h.$('sqb-market-view').textContent,/Bank|Deposit/i);assert.match(h.$('sqb-market-view').textContent,/Bonds/i);assert.match(h.$('sqb-market-view').textContent,/Stocks|Shares/i);
  assert.equal(h.doc.querySelector('[data-hub-tab="challenges"]'),null);assert.equal(h.doc.querySelector('[data-hub-filter="future"]'),null);for(const id of ['gold','currencies','crypto','advanced']){assert.equal(h.doc.querySelector('[data-hub-asset="'+id+'"]'),null);assert(model(h).transact(hub(h),{kind:'buy',assetId:id,quantity:1,expectedTick:0,expectedPriceCents:0}).error);}
  detail(h,'pixel');assert.match(h.$('hub-asset-dialog').textContent,/lessons? (remain|left)|[0-3] \/ 3/i);assert.match(h.$('hub-asset-dialog').textContent,/Pixel Studio/);assert.match(h.$('hub-asset-dialog').textContent,/business|Own a Business/i);
  if(h.$('hub-preview'))assert.equal(h.$('hub-preview').disabled,true,'locked instrument cannot prepare a trade');
  assert.equal(Object.keys(hub(h).holdings).length,0);assert.equal(metrics(h).totalCents,100000);closeDetail(h);
});
check('wall-clock minutes survive idle echoes and continue through city and hidden pages',()=>{
  const h=start();const writes=h.saveCalls;assert(h.timerCount>0);h.advanceTime(59000);assert.equal(hub(h).tick,0);assert.equal(h.saveCalls,writes,'countdown heartbeat never writes financial state');
  h.restore(copy(h.snap()));h.advanceTime(1000);assert.equal(hub(h).tick,1,'idle host echo must preserve the elapsed 59 seconds');
  h.advanceTime(17000);nav(h,'city');const tick=hub(h).tick;h.advanceTime(300000);assert.equal(hub(h).tick,tick+5,'time continues in the city');
  nav(h,'market');h.advanceTime(42000);assert.equal(hub(h).tick,tick+5);h.advanceTime(1000);assert.equal(hub(h).tick,tick+6,'navigation preserves the fractional minute');
  h.advanceTime(9000);h.setVisibility(true);h.advanceTime(600000);assert.equal(hub(h).tick,tick+16,'background time is part of the same world');h.setVisibility(false);h.advanceTime(51000);assert.equal(hub(h).tick,tick+17);
});
check('old speed and pause settings are ignored by the automatic sixty-second economy',()=>{
  const baseline=start(),state=copy(hub(baseline));state.ui={remainingMs:60000,paused:true,speed:5,tab:'challenges'};const h=start({hubSimulation:state});assert.equal(hub(h).ui.tab,'money');
  h.advanceTime(12000);assert.equal(hub(h).tick,0);h.advanceTime(47000);assert.equal(hub(h).tick,0);h.advanceTime(1000);assert.equal(hub(h).tick,1);assert.equal('speed'in hub(h).ui,false);assert.equal('paused'in hub(h).ui,false);
  h.emitWindow('pagehide');const stopped=hub(h).tick;h.advanceTime(180000);assert.equal(hub(h).tick,stopped);assert.equal(h.timerCount,0,'pagehide destroys the timer');
});
check('a quote changing while a trade is open requires a second, current-price confirmation',()=>{
  const h=start();previewTrade(h,'pixel',2);assert.equal(hub(h).cashCents,100000);assert.equal(hub(h).prices.pixel,5000);
  h.advanceTime(60000);assert.equal(hub(h).tick,1);assert.equal(hub(h).prices.pixel,5110);h.click('hub-confirm');
  assert.equal(hub(h).cashCents,100000);assert.equal(hub(h).holdings.pixel,undefined,'stale quote cannot execute');assert.match(h.$('hub-asset-dialog').textContent,/51\.15/);
  assert.match(h.$('hub-detail-notice').textContent,/quote|changed|review|confirm/i);h.click('hub-confirm');assert.equal(hub(h).holdings.pixel.quantity,2);assert.equal(hub(h).holdings.pixel.costCents,10230);assert.equal(hub(h).cashCents,89770);assert.equal(metrics(h).returnCents,-10);
  closeDetail(h);tab(h,'history');assert.match(h.$('hub-secondary-content').textContent,/Month 1/);assert.doesNotMatch(h.$('hub-secondary-content').textContent,/\btick\b/i);assert.match(h.$('sqb-market-view').textContent,/Pixel|pixel/);assert.match(h.$('sqb-market-view').textContent,/102\.30/);
});
check('cash, a three-month deposit and Pixel follow the five-month seeded scenario including the spread',()=>{
  const h=start();buy(h,'pixel',2);openDeposit(h,'short',50);assert.equal(hub(h).cashCents,84990);assert.equal(metrics(h).depositCents,5000);assert.equal(metrics(h).totalCents,99990);
  const expected=[100210,100704,101064,101024,99220];
  for(let index=0;index<5;index++){nextTick(h);assert.equal(metrics(h).totalCents,expected[index]);assert.equal(hub(h).tick,index+1);}
  assert.equal(hub(h).cashCents,90090);assert.equal(hub(h).income.interestCents,100);assert.equal(hub(h).deposits.length,0);assert.equal(metrics(h).paidIncomeCents,100);assert.equal(metrics(h).unrealizedCents,-880);assert.equal(metrics(h).returnCents,-780);assert.equal(metrics(h).returnPct,-0.78);
  tab(h,'news');assert.match(h.$('hub-news-content').textContent,/breaks a record/i);
  tab(h,'review');for(const pattern of [/Result/i,/What changed/i,/Next decision/i,/Compare alternatives/i])assert.match(h.$('sqb-market-view').textContent,pattern);
  assert.match(h.$('sqb-market-view').textContent,/7\.80/);assert.match(h.$('sqb-market-view').textContent,/learning credits/i);
  const s=hub(h),basis=Object.values(s.holdings).reduce((sum,holding)=>sum+holding.costCents,0),deposit=s.deposits.reduce((sum,d)=>sum+d.principalCents,0);
  assert.equal(s.cashCents+deposit+basis,s.startingCents+s.rewardsCents-s.withdrawalsCents+s.realizedCents+metrics(h).paidIncomeCents,'all instruments conserve the shared accounting identity');
  nextTick(h);assert.equal(model(h).review(hub(h)).toTick,5,'the completed five-tick review remains available after tick six');
});
check('goal reserves protect liquidity and a goal purchase is spending, not an investment loss',()=>{
  const h=start();tab(h,'goals');value(h,'hub-goal-name','Emergency Fund');value(h,'hub-goal-target',80);value(h,'hub-goal-deadline',5);h.click('hub-add-goal');
  assert.equal(hub(h).goals.length,1);const id=hub(h).goals[0].id;value(h,'hub-reserve-'+id,80);click(h,'[data-hub-action="reserve-goal"][data-goal="'+id+'"]');
  assert.equal(metrics(h).reservedCents,8000);assert.equal(metrics(h).availableCashCents,92000);assert.equal(metrics(h).totalCents,100000);
  detail(h,'short');value(h,'hub-deposit-amount',950);h.click('hub-open-deposit');assert.equal(hub(h).deposits.length,0);assert.equal(hub(h).cashCents,100000);assert.match(h.$('hub-field-error').textContent,/available|reserve|cash/i);closeDetail(h);
  tab(h,'goals');click(h,'[data-hub-action="spend-goal"][data-goal="'+id+'"]');assert.equal(h.$('hub-asset-dialog').open,true);assert.equal(hub(h).goals[0].spent,false);click(h,'[data-hub-action="confirm-spend"]');
  assert.equal(hub(h).goals[0].spent,true);assert.equal(hub(h).goals[0].reservedCents,0);assert.equal(hub(h).cashCents,92000);assert.equal(hub(h).withdrawalsCents,8000);assert.equal(metrics(h).returnCents,0);assert.equal(metrics(h).paidIncomeCents,0);closeDetail(h);
});
check('early deposit closure returns principal once and pays no interest',()=>{
  const h=start();openDeposit(h,'standard',50);assert.equal(hub(h).cashCents,95000);const id=hub(h).deposits[0].id;nextTick(h);tab(h,'portfolio');
  click(h,'[data-hub-action="close-deposit"][data-deposit="'+id+'"]');assert.equal(h.$('hub-asset-dialog').open,true);assert.equal(hub(h).deposits.length,1);click(h,'[data-hub-action="confirm-close-deposit"]');
  assert.equal(hub(h).deposits.length,0);assert.equal(hub(h).cashCents,100000);assert.equal(hub(h).income.interestCents,0);assert.equal(metrics(h).returnCents,0);closeDetail(h);
  assert.equal(h.doc.querySelectorAll('[data-hub-action="close-deposit"]').length,0);
});
check('v6 migration preserves cash, all three holding types, cost basis, income and deposit terms',()=>{
  const legacy=legacyFixture(),h=makeHarness(legacy);nav(h,'market');const s=hub(h),m=metrics(h);
  assert.equal(h.snap().version,'module-buildings-city-v7');assert.equal(h.snap().mainDone,15);assert.equal(h.snap().prototypeAccess,true);assert.deepEqual(h.snap().sideDone,{flags:1,pause:0,security:1});
  assert.equal(s.cashCents,80700);assert.equal(s.rewardsCents,0);assert.equal(m.totalCents,100700);assert.equal(m.paidIncomeCents,200);assert.equal(m.unrealizedCents,500);assert.equal(m.returnCents,700);
  for(const[id,quantity,cost]of [['corporate',1,10000],['pixel',1,5000],['broad',1,2500]]){assert.equal(s.holdings[id].quantity,quantity);assert.equal(s.holdings[id].costCents,cost);}
  assert.equal(s.prices.pixel,5500);assert.equal(s.prices.broad,2500);assert.equal(s.tick,1);assert.equal(s.deposits[0].principalCents,2000);assert.equal(s.deposits[0].rateBps,800);assert.equal(s.deposits[0].openedTick,0);assert.equal(s.deposits[0].maturityTick,3);
  assert.deepEqual([...s.awardedModules].sort(),['bank','business','debt','money','portfolio']);
  nextTick(h);nextTick(h);assert.equal(hub(h).income.interestCents,40,'the original full three-month term earns 0.40, not interest on remaining months only');assert.equal(hub(h).holdings.broad.dividendsCents,8);assert.equal(hub(h).cashCents,82748);
  const snapshot=copy(h.snap()),restored=makeHarness(snapshot);nav(restored,'market');
  const comparable=world=>{const result=copy(world);delete result.ui;return result;};assert.deepEqual(comparable(hub(restored)),comparable(hub(h)),'v7 reload retains the same live world');
});
check('an already delayed v6 bond remains a repayment claim with its original coupon',()=>{
  const h=makeHarness(legacyFixture(true));nav(h,'market');const s=hub(h);assert.equal(s.prices.corporate,9200);assert.equal(s.holdings.corporate.quantity,1);assert(s.bondIssues.corporate.delayedUntil>s.tick);assert.equal(s.cashCents,80700);
  detail(h,'corporate');assert.match(h.$('hub-asset-dialog').textContent,/Original coupon 8 per bond at maturity/);closeDetail(h);
  nextTick(h);assert.equal(hub(h).holdings.corporate,undefined);assert.equal(hub(h).income.couponCents,800,'the legacy promise was a full annual coupon of 8');assert.equal(hub(h).cashCents,91500,'principal 100 and coupon 8 are returned exactly once');nextTick(h);assert.equal(hub(h).income.couponCents,800);
});
function finishLastDebtLesson(h){
  nav(h,'city');h.enter('debt');h.$('sqb-window-selectors').children[2].click();h.click('sqb-lesson-action');assert.equal(h.$('sq3-dialog').open,true);
  for(const step of courseRoute(h.$('sq3-dialog'))){assert.equal(h.text('sq3-step'),stepLabel(h.$('sq3-dialog'),step));if(step===1)click(h,'[data-debt-answer="1"]');if(step===3)click(h,'[data-debt-answer="0"]');assert.equal(h.$('sq3-next').disabled,false);h.click('sq3-next');}
}
check('actual module completion awards 20 once, separately from investment income',()=>{
  const h=start({mainDone:8,active:'debt:2',selected:'debt',window:2});assert.equal(metrics(h).totalCents,100000);assert.equal(hub(h).rewardsCents,0);
  h.click('sqb-prototype-toggle');assert.equal(hub(h).cashCents,100000);h.click('sqb-prototype-toggle');assert.equal(hub(h).cashCents,100000,'prototype access itself does not mint cash');
  finishLastDebtLesson(h);assert.equal(h.snap().mainDone,9);assert.equal(h.snap().view,'market');assert.equal(hub(h).cashCents,102000);assert.equal(hub(h).rewardsCents,2000);assert.equal(metrics(h).totalCents,102000);assert.equal(metrics(h).returnCents,0);assert.equal(metrics(h).paidIncomeCents,0);
  nav(h,'city');h.enter('debt');h.$('sqb-window-selectors').children[2].click();h.click('sqb-lesson-action');assert.equal(h.text('sq3-step'),'COMPLETED · TAKEAWAY');h.click('sq3-next');assert.equal(hub(h).cashCents,102000);assert.equal(hub(h).rewardsCents,2000);
  const rewind={...copy(h.snap()),mainDone:8,active:'debt:2',selected:'debt',window:2,view:'building'};h.restore(rewind);finishLastDebtLesson(h);assert.equal(hub(h).cashCents,102000);assert.equal(hub(h).rewardsCents,2000,'persisted award ledger prevents a second reward after lesson rewind');
  nav(h,'market');tab(h,'history');assert.match(h.$('sqb-market-view').textContent,/Learning|reward/i);assert.equal(hub(h).history.filter(item=>item.kind==='reward'&&item.assetId==='debt').length,1);
});
check('an active quarter hour retains eight recent economic and industry headlines',()=>{
  const h=start();h.advanceTime(15*60000);assert.equal(hub(h).tick,15);assert.deepEqual(hub(h).news.map(story=>story.tick),[5,6,7,9,11,12,13,15]);assert.equal(hub(h).portfolioHistory.at(-1)[0],15);assert.equal(metrics(h).totalCents,100000,'uninvested cash does not earn investment income');assert(metrics(h).realValueCents<100000,'inflation affects cash buying power');
});


check('partial sales separate proceeds, realized gains and the remaining unrealized gain',()=>{
  const h=start();buy(h,'pixel',2);nextTick(h);nextTick(h);previewTrade(h,'pixel',1,'sell');h.click('hub-confirm');closeDetail(h);
  assert.equal(hub(h).cashCents,95342);assert.equal(hub(h).holdings.pixel.quantity,1);assert.equal(hub(h).holdings.pixel.costCents,5005);assert.equal(metrics(h).realizedCents,347);assert.equal(metrics(h).unrealizedCents,352);assert.equal(metrics(h).returnCents,699);assert.equal(hub(h).rewardsCents,0);
  detail(h,'pixel');value(h,'hub-quantity',2);value(h,'hub-side','sell');const before=copy(hub(h));h.click('hub-preview');assert.equal(h.$('hub-confirm'),null);assert.match(h.$('hub-field-error').textContent,/You own 1 units|Choose that amount or less/i);assert.equal(hub(h).cashCents,before.cashCents);assert.equal(hub(h).holdings.pixel.quantity,1);closeDetail(h);
});
check('fund look-through combines direct holdings, fund overlap and a real watchlist',()=>{
  const h=start();buy(h,'nova',1);buy(h,'tech',1);assert.equal(metrics(h).totalCents,99992);assert.equal(metrics(h).exposure.nova,8000,'70 direct plus 10 inside the fund');
  tab(h,'portfolio');const exposure=h.$('hub-money-details');assert(exposure,'fund look-through remains available');assert.equal(exposure.open,false,'secondary exposure detail starts collapsed');reveal(exposure);assert.match(exposure.textContent,/Nova AI80 · 8\.0%/);
  detail(h,'tech');click(h,'[data-hub-action="watch"]');assert(hub(h).watch.includes('tech'));click(h,'[data-hub-action="watch"]');assert(!hub(h).watch.includes('tech'));closeDetail(h);
  tab(h,'market');assert.equal(h.doc.querySelector('[data-hub-asset="gold"]'),null,'future curriculum has no exposed asset or invented lesson');assert(model(h).transact(hub(h),{kind:'buy',assetId:'gold',quantity:1,expectedTick:hub(h).tick,expectedPriceCents:0}).error);
});
check('a severe market loss offers a review and an optional 900-credit recovery attempt',()=>{
  const baseline=start(),M=model(baseline);let state=M.migrate({completedModules:['money','bank','debt','business','portfolio']}).state;
  state=M.transact(state,{kind:'buy',assetId:'pixel',quantity:20,expectedTick:0,expectedPriceCents:5000}).state;
  state=copy(state);state.prices.pixel=1000;
  for(const asset of M.catalog.filter(asset=>asset.weights))state.prices[asset.id]=Math.max(1,Math.round(state.fundBases[asset.id]*Object.entries(asset.weights).reduce((sum,[id,weight])=>sum+weight*state.prices[id]/state.fundReferences[id],0)));
  for(const id of Object.keys(state.priceHistory))state.priceHistory[id]=[[0,state.prices[id]]];state.portfolioHistory=[[0,20000]];
  assert.equal(M.metrics(M.restore(state)).totalCents,20000,'the loss fixture is a valid, conserved saved world');
  const h=start({hubSimulation:state});assert.equal(metrics(h).canRestart,true);tab(h,'portfolio');click(h,'[data-hub-action="restart"]');assert.equal(h.$('hub-asset-dialog').open,true);assert.match(h.$('hub-asset-dialog').textContent,/900/);
  click(h,'[data-hub-action="close-detail"]');assert.equal(metrics(h).totalCents,20000,'continue recovery preserves the original state');
  tab(h,'review');assert.match(h.$('sqb-market-view').textContent,/Next decision/);click(h,'[data-hub-action="restart"]');click(h,'[data-hub-action="confirm-restart"]');
  assert.equal(hub(h).cashCents,90000);assert.equal(metrics(h).totalCents,90000);assert.equal(metrics(h).returnCents,0);assert.equal(Object.keys(hub(h).holdings).length,0);assert.equal(hub(h).deposits.length,0);assert.equal(hub(h).goals.length,0);assert.equal(hub(h).attempt,2);assert.equal(hub(h).attempts[0].totalCents,20000);assert.equal(h.snap().mainDone,15);assert.equal(hub(h).completedModules.length,5);
});
check('an invalid host echo cannot reset or credit an existing financial world',()=>{
  const h=start();buy(h,'pixel',2);const before=copy(hub(h));const invalid=copy(h.snap());invalid.hubSimulation.cashCents+=10000;
  h.restore(invalid);nav(h,'market');assert.equal(hub(h).cashCents,before.cashCents);assert.equal(hub(h).holdings.pixel.quantity,before.holdings.pixel.quantity);assert.equal(metrics(h).totalCents,99990);assert.equal(hub(h).rewardsCents,0);
});
console.log('PASS '+reports.length+' Financial Hub integration groups.');
