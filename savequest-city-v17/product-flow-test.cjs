/* Product acceptance through the real app and deterministic DOM; no browser/network. */
'use strict';
const assert=require('node:assert/strict');
const {makeHarness,courseRoute,stepLabel}=require('./test-harness.cjs');
const copy=value=>JSON.parse(JSON.stringify(value));
const fixture=patch=>({version:'module-buildings-city-v7',uiVersion:'city-financial-hub-v7',mainDone:0,prototypeAccess:false,prototypeDone:[],sideDone:{flags:0,pause:0,security:0},active:'money:0',selected:'money',window:0,view:'market',...patch});
const reports=[];
function check(name,run){run();reports.push(name);console.log('PASS '+name);}
function query(h,selector){const element=h.doc.querySelector(selector);assert(element,'Missing control '+selector);return element;}
function action(h,name){const button=query(h,'[data-hub-action="'+name+'"]');for(let p=button;p;p=p.parentNode)if(p.tagName==='details')p.open=true;button.click();}
function nav(h,name){query(h,'[data-action="'+name+'"]').click();}
function tab(h,name){if(h.$('hub-secondary-dialog').open)action(h,'close-secondary');if(h.$('hub-asset-dialog').open)action(h,'close-detail');query(h,'[data-hub-tab="'+name+'"]').click();}
function start(patch={}){const h=makeHarness(fixture(patch));nav(h,'market');return h;}
function state(h){return copy(h.snap().hubSimulation);}
function input(h,id,value){if(['hub-quantity','hub-side','hub-deposit-amount'].includes(id)){if(h.$('hub-new-order'))h.click('hub-new-order');else if(h.$('hub-edit-order'))h.click('hub-edit-order');}const element=h.$(id);assert(element,id);element.value=String(value);element.dispatchEvent({type:'input'});return element;}
function tools(h){h.click('hub-prototype-tools');assert.equal(state(h).prototypeToolsAccess,true);}
function detail(h,id){tab(h,'market');query(h,'[data-hub-asset="'+id+'"]').click();assert.equal(h.$('hub-asset-dialog').open,true);}
function goal(h,{target=880,reserve=20}={}){tab(h,'money');action(h,'open-goals');input(h,'hub-goal-name','Headphones');input(h,'hub-goal-target',target);input(h,'hub-goal-deadline',5);h.click('hub-add-goal');const id=state(h).goals[0].id;input(h,'hub-reserve-'+id,reserve);query(h,'[data-hub-action="reserve-goal"][data-goal="'+id+'"]').click();action(h,'close-secondary');return id;}
function ledgerRows(element){return Object.fromEntries(element.querySelectorAll('.hub-ledger').flatMap(ledger=>ledger.children.map(row=>[row.children[0].textContent,row.children[1].textContent])));}

check('two primary sections lead with a real 1,000-credit balance and no artificial progress',()=>{
  const h=start(),buttons=h.doc.querySelectorAll('[data-hub-tab]');assert.deepEqual(buttons.map(b=>b.dataset.hubTab),['money','market']);assert.deepEqual(buttons.map(b=>b.textContent),['My money','Market']);assert.equal(buttons.filter(b=>b.getAttribute('aria-pressed')==='true').length,1);assert.equal(h.$('hub-more'),null);
  const s=h.snap(),world=state(h);assert.equal(s.mainDone,0);assert.deepEqual(s.prototypeDone,[]);assert.equal(s.prototypeAccess,false);assert.equal(world.prototypeToolsAccess,false);assert.equal(world.cashCents,100000);assert.equal(world.rewardsCents,0);assert.deepEqual(world.completedModules,[]);assert.deepEqual(world.awardedModules,[]);assert.equal(h.$('hub-panel').querySelector('.hub-return'),null);assert.equal(h.$('hub-panel').querySelector('.hub-chart'),null);
  for(const id of ['hub-next-tick','hub-pause','hub-tick','hub-countdown','hub-event-countdown'])assert.equal(h.$(id),null);assert.equal(h.doc.querySelectorAll('[data-hub-speed]').length,0);
});

check('goal and history dialogs are labelled, retain drafts on ticks and restore current opener focus',()=>{
  const h=start();tools(h);let opener=query(h,'[data-hub-action="open-goals"]');opener.focus();opener.click();const d=h.$('hub-secondary-dialog');assert.equal(d.tagName,'dialog');assert.equal(d.open,true);assert.equal(d.getAttribute('aria-labelledby'),'hub-secondary-title');assert.equal(h.$('hub-secondary-title').textContent,'Goals');assert.equal(query(h,'[data-hub-action="close-secondary"]').getAttribute('aria-label'),'Close section');
  input(h,'hub-goal-name','Keep this draft').focus();h.advanceTime(60000);assert.equal(h.doc.activeElement,h.$('hub-goal-name'));assert.equal(h.$('hub-goal-name').value,'Keep this draft');action(h,'close-secondary');assert.equal(d.open,false);assert.equal(h.doc.activeElement,query(h,'[data-hub-action="open-goals"]'));assert.notEqual(h.doc.activeElement,opener,'tick has replaced the opener, so focus must use its current instance');
  opener=query(h,'[data-hub-action="open-history"]');opener.focus();opener.click();assert.equal(d.open,true);assert.equal(h.$('hub-secondary-title').textContent,'History');h.advanceTime(60000);action(h,'close-secondary');assert.equal(h.doc.activeElement,query(h,'[data-hub-action="open-history"]'));
});

check('a trade starts with Buy; Sell appears only for owned units and Details stays collapsed',()=>{
  const h=start();tools(h);detail(h,'pixel');assert(h.$('hub-buy'));assert.equal(h.$('hub-sell'),null);assert.equal(h.$('hub-side').getAttribute('type'),'hidden');assert.equal(h.$('hub-buy').getAttribute('aria-pressed'),'true');
  const details=h.$('hub-detail').querySelectorAll('details');assert(details.length>0);assert(details.every(d=>!d.open));assert.match(h.$('hub-live-summary').textContent,/Cost 50\.05\. Cash after 949\.95\./);assert.equal(h.$('hub-live-goal-impact').textContent,'');
  h.click('hub-preview');h.click('hub-confirm');assert.equal(state(h).holdings.pixel.quantity,1);assert.equal(h.$('hub-detail').dataset.hubStage,'done');assert(h.$('hub-receipt'));assert.equal(h.$('hub-sell'),null);h.click('hub-new-order');assert.equal(h.$('hub-sell').textContent,'Sell');h.click('hub-sell');assert.equal(h.$('hub-side').value,'sell');assert.equal(h.$('hub-sell').getAttribute('aria-pressed'),'true');assert.match(h.$('hub-live-summary').textContent,/Proceeds 49\.95\. Cash after 999\.90\./);h.click('hub-preview');h.click('hub-confirm');assert.equal(state(h).holdings.pixel,undefined);assert.equal(h.$('hub-sell'),null);assert.equal(state(h).cashCents,99990);assert.equal(state(h).realizedCents,-10);
});

check('live goal impact uses available cash plus its own reserve exactly once, with a numeric receipt',()=>{
  const h=start();tools(h);goal(h);detail(h,'nova');input(h,'hub-quantity',2);
  assert.equal(h.$('hub-live-summary').textContent,'Cost 140.14. Cash after 859.86.');assert.equal(h.$('hub-live-goal-impact').textContent,'After this purchase: 859.86 of 880 available for Headphones. 20.14 short.');assert.equal(state(h).cashCents,100000,'live information does not execute a trade');
  h.click('hub-preview');const rows=ledgerRows(h.$('hub-trade-preview'));assert.equal(rows.Quantity,'2');assert.equal(rows['Price per unit'],'70.07');assert.equal(rows['Total cost'],'140.14');assert.equal(rows['Cash after this trade'],'859.86');assert.equal(rows['Available after goal reserves'],'839.86');h.click('hub-confirm');assert.equal(state(h).cashCents,85986);assert.equal(state(h).holdings.nova.quantity,2);assert.equal(state(h).goals[0].reservedCents,2000);assert.equal(h.$('hub-receipt').querySelector('p').textContent,'Bought 2 Nova AI for 140.14. Cash after order 859.86.');assert.equal(h.context.SaveQuestHubModel.metrics(state(h)).returnCents,-14);
  action(h,'close-detail');tab(h,'money');const money=h.$('hub-panel');assert.match(money.textContent,/Headphones/);assert.match(money.textContent,/Holdings/);const holding=query(h,'#hub-panel [data-hub-asset="nova"]');assert.match(holding.textContent,/Nova AI2 units/);assert.match(holding.textContent,/140/);assert.equal(h.$('hub-money-details').open,false);assert.equal(h.$('hub-available-cash').textContent,'839.86');assert.equal(h.context.SaveQuestHubModel.metrics(state(h)).totalCents,99986);
});

check('deposit planning shows the same goal shortfall and actual opening and closure receipts',()=>{
  const h=start();tools(h);goal(h);detail(h,'short');input(h,'hub-deposit-amount',140);assert.equal(h.$('hub-live-summary').textContent,'Deposit 140. Cash after 860.');assert.equal(h.$('hub-live-goal-impact').textContent,'After this deposit: 860 of 880 available for Headphones. 20 short. Deposits excluded from available cash.');assert.equal(state(h).deposits.length,0);h.click('hub-open-deposit');h.click('hub-confirm-deposit');assert.equal(state(h).cashCents,86000);assert.equal(state(h).deposits[0].principalCents,14000);assert.equal(h.$('hub-receipt').querySelector('p').textContent,'140 deposited in Short Deposit. 142.80 returns in month 3. Cash after deposit 860.');
  action(h,'close-deposit');action(h,'confirm-close-deposit');assert.equal(state(h).cashCents,100000);assert.equal(state(h).deposits.length,0);assert.equal(state(h).income.interestCents,0);assert.match(h.$('hub-operation-receipt').textContent,/140 principal returned\. Interest 0\. Cash 1,000\./);
});

const courses={money:{prefix:'sqm',before:2,next:'bank',asset:null,answers:{1:1,4:0}},bank:{prefix:'sqk',before:5,next:'debt',asset:'short',answers:{1:1,3:1,4:1,5:0},answer:'bank'},debt:{prefix:'sq3',before:8,next:'business',asset:'sovereign',answers:{1:1,3:0},answer:'debt'},business:{prefix:'sq4',before:11,next:'portfolio',asset:'pixel',answers:{2:1,3:0,4:0},answer:'equity'},portfolio:{prefix:'sq5',before:14,next:'flags',asset:'broad',answers:{1:1,3:0},answer:'portfolio'}};
function finishLastLesson(h,id){
  const c=courses[id],p=c.prefix;nav(h,'city');h.enter(id);h.$('sqb-window-selectors').children[2].click();h.click('sqb-lesson-action');assert.equal(h.$(p+'-dialog').open,true);
  for(const step of courseRoute(h.$(p+'-dialog'))){
    assert.equal(h.text(p+'-step'),stepLabel(h.$(p+'-dialog'),step));
    if(c.answers[step]!==undefined)query(h,'#'+p+'-body [data-'+(c.answer?c.answer+'-':'')+'answer="'+c.answers[step]+'"]').click();
    if(id==='money'&&step===2){for(const [key,value]of [['personal',20],['goal',40]]){const el=query(h,'[data-allocation="'+key+'"]');el.value=String(value);el.dispatchEvent({type:'input'});}query(h,'[data-check-plan]').click();}
    if(id==='money'&&step===3)query(h,'[data-transfer]').click();
    if(id==='money'&&step===5)assert.match(h.text(p+'-next'),/goal/i);
    assert.equal(h.$(p+'-next').disabled,false);h.click(p+'-next');
  }
}
check('L08 every completed module shows its building upgrade once inside its actual practice landing',()=>{
  for(const [id,c]of Object.entries(courses)){
    const h=start({mainDone:c.before,active:id+':2',selected:id,window:2});finishLastLesson(h,id);assert.equal(h.snap().mainDone,c.before+1);assert.equal(h.snap().active,c.next+':0');assert.equal(h.snap().view,'market');assert.equal(h.$(c.prefix+'-dialog').open,false);assert.equal(h.doc.querySelectorAll('dialog').filter(d=>d.open).length,1);
    const cue=query(h,'.hub-learning-cue');assert.equal(h.doc.querySelectorAll('.hub-learning-cue').length,1);assert.equal(cue.dataset.module,id);assert.match(cue.textContent,/\+20 credits.*Building upgraded/);assert(cue.querySelector('svg'));assert.equal(cue.closest('dialog').open,true);assert.equal(JSON.stringify(h.snap()).includes('Building upgraded'),false,'landing cue is not persisted');h.advanceTime(60000);assert.equal(query(h,'.hub-learning-cue'),cue,'automatic month preserves the same status node');
    if(id==='money'){assert.equal(h.$('hub-secondary-dialog').open,true);assert.equal(h.$('hub-secondary-title').textContent,'Goals');assert(h.$('hub-add-goal'));input(h,'hub-goal-name','Headphones');h.click('hub-add-goal');assert.equal(h.doc.querySelector('.hub-learning-cue'),null,'creating a goal clears its learning cue');action(h,'close-secondary');}
    else{assert.equal(h.$('hub-asset-dialog').open,true);assert.match(h.$('hub-detail-title').textContent,new RegExp(c.asset==='short'?'Short Deposit':c.asset==='sovereign'?'Government Bond':c.asset==='pixel'?'Pixel Studio':'Global Market ETF'));assert(h.$(id==='bank'?'hub-open-deposit':'hub-preview'));h.click(id==='bank'?'hub-open-deposit':'hub-preview');assert.equal(h.doc.querySelector('.hub-learning-cue'),null,'successful Review clears the landing cue');h.click('hub-edit-order');assert.equal(h.doc.querySelector('.hub-learning-cue'),null,'Edit order does not replay the reward cue');action(h,'close-detail');}
    assert.equal(state(h).cashCents,102000);assert.equal(state(h).rewardsCents,2000);assert.equal(state(h).prototypeToolsAccess,false);assert.equal(h.context.SaveQuestHubModel.metrics(state(h)).returnCents,0);nav(h,'city');h.enter(id);h.click(id==='bank'?'sqb-open-deposit':'sqb-open-market-tool');assert.equal(h.doc.querySelector('.hub-learning-cue'),null,'ordinary practice entry does not replay completion');if(h.$('hub-secondary-dialog').open)action(h,'close-secondary');else action(h,'close-detail');nav(h,'current');assert.equal(h.snap().selected,c.next);assert.equal(h.snap().window,0);assert.equal(h.snap().active,c.next+':0');
  }
});

check('city rewards follow real completion, ignore prototype access and disappear after a rewind',()=>{
  const h=start();tools(h);nav(h,'city');h.click('sqb-profile-open');h.$('sqb-prototype-settings').open=true;h.click('sqb-prototype-toggle');h.click('sqb-profile-close');assert.equal(h.snap().mainDone,0);const rewards=h.doc.querySelectorAll('[data-city-reward]');assert.equal(rewards.length,5);assert(rewards.every(node=>node.style.display==='none'));
  const real=start({mainDone:2,active:'money:2',selected:'money',window:2});finishLastLesson(real,'money');nav(real,'city');assert.equal(query(real,'[data-city-reward="money"]').style.display,'');assert.equal(query(real,'[data-city-reward="bank"]').style.display,'none');
  const rewind={...copy(real.snap()),mainDone:2,prototypeDone:[],active:'money:2',selected:'money',window:2,view:'city'};real.restore(rewind);assert.equal(query(real,'[data-city-reward="money"]').style.display,'none');assert.equal(state(real).cashCents,102000);finishLastLesson(real,'money');assert.equal(state(real).cashCents,102000);assert.equal(state(real).rewardsCents,2000);assert.equal(state(real).history.filter(e=>e.kind==='reward'&&e.assetId==='money').length,1);const repeated=query(real,'.hub-learning-cue');assert.match(repeated.textContent,/building.*upgrade/i);assert.doesNotMatch(repeated.textContent,/\+20/,'a host rewind must not promise a repeated reward');
});

check('bond settlement feedback separates default recovery, normal principal and investment price change',()=>{
  for(const id of ['highyield','sovereign']){
    const h=start();tools(h);detail(h,id);h.click('hub-preview');h.click('hub-confirm');action(h,'close-detail');tab(h,'money');h.advanceTime(11*60000);const before=state(h),beforeMetrics=h.context.SaveQuestHubModel.metrics(before);assert.equal(before.tick,11);h.advanceTime(60000);const after=state(h);assert.equal(after.tick,12);assert.equal(after.holdings[id],undefined);
    if(id==='highyield'){
      assert.equal(beforeMetrics.totalCents,101239);assert.equal(after.cashCents,95030);assert.equal(after.realizedCents,-6020);assert.equal(after.income.couponCents,before.income.couponCents);assert.equal(h.$('hub-month-result').querySelector('p').textContent,'40 returned from bond settlement. Investment value fell 62.09.');
    }else{
      assert.equal(beforeMetrics.totalCents,100538);assert.equal(after.cashCents,100597);assert.equal(after.realizedCents,-3);assert.equal(after.income.couponCents-before.income.couponCents,150);assert.equal(h.$('hub-month-result').querySelector('p').textContent,'100 returned from bond settlement. 1.50 income paid. Investment value fell 0.91.');assert.doesNotMatch(h.$('hub-month-result').querySelector('p').textContent,/default|fell 10[01]\.69/);
    }
  }
});

check('bond settlement receipts remain complete when ten maturities truncate transaction history',()=>{
  const h=start();tools(h);detail(h,'highyield');h.click('hub-preview');h.click('hub-confirm');action(h,'close-detail');h.advanceTime(9*60000);
  for(let index=0;index<10;index++){detail(h,'short');input(h,'hub-deposit-amount',1);h.click('hub-open-deposit');h.click('hub-confirm-deposit');}
  assert.equal(state(h).deposits.length,10);h.advanceTime(2*60000);assert.equal(h.context.SaveQuestHubModel.metrics(state(h)).totalCents,101239);h.advanceTime(60000);const s=state(h);assert.equal(s.tick,12);assert.equal(s.cashCents,95050);assert.equal(s.deposits.length,0);assert.equal(s.holdings.highyield,undefined);assert.equal(s.realizedCents,-6020);assert.equal(s.income.interestCents,20);assert.equal(s.history.length,20);assert.equal(s.history.some(entry=>entry.kind==='default'),false,'bounded history intentionally no longer contains the bond settlement');assert.equal(h.$('hub-month-result').querySelector('p').textContent,'10 deposit principal returned. 40 returned from bond settlement. 0.20 income paid. Investment value fell 62.09.');
});

console.log('Product flow: '+reports.length+' groups passed.');
