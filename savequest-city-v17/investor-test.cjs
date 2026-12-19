'use strict';
const assert=require('node:assert/strict');
const {makeHarness}=require('./test-harness.cjs');
require('./practice.js');require('./reports.js');require('./orders.js');require('./investor.js');require('./hub-model.js');
const M=globalThis.SaveQuestHubModel,I=globalThis.SaveQuestInvestor;
const ok=r=>{assert.equal(r.error,null);return r.state;};
const fresh=()=>ok(M.setPrototypeToolsAccess(M.initialState(),true));
const later=(s,n)=>ok(M.advanceMonths(s,n));
const trade=(s,id,n,side='buy')=>ok(M.transact(s,{assetId:id,kind:side,quantity:n,expectedTick:s.tick,quoted:true,expectedPriceCents:M.orderQuote(s,id)[side==='buy'?'askCents':'bidCents']}));
const begin=(id,s=fresh())=>ok(M.startQuest(s,id));
const action=(h,name)=>h.doc.querySelector('[data-hub-action="'+name+'"]').click();
const input=(h,id,value)=>{const el=h.$(id);el.value=String(value);el.dispatchEvent({type:'input'});};
{
  const h=makeHarness();h.click('sqb-challenges');assert.equal(h.doc.querySelectorAll('.sqi-choice').length,5);
  h.click('sqi-choice-student');h.click('sqi-start');
  assert.equal(h.snap().hubSimulation.lab.quest.start,0);
  h.doc.querySelector('#hub-secondary-content [data-hub-action="toggle-prototype-tools"]').click();
  h.click('sqi-next');input(h,'hub-deposit-amount',250);h.click('hub-open-deposit');h.click('hub-confirm-deposit');
  action(h,'close-detail');h.advanceTime(180000);h.click('hub-challenges');
  assert.match(h.text('sqi-outcome'),/Challenge complete/);
  const win=h.snap().hubSimulation;
  assert.equal(win.cashCents,100500);assert.deepEqual(win.lab.won,['student']);assert.equal(win.rewardsCents,0);
  h.click('sqi-finish');h.click('sqi-choice-crash');h.click('sqi-start');
  action(h,'leave-quest');action(h,'stay-quest');assert.equal(h.snap().hubSimulation.lab.quest.id,'crash');
  h.advanceTime(180000);assert.match(h.text('sqi-outcome'),/Target missed/);
  assert.deepEqual(h.snap().hubSimulation.lab.won,['student']);assert.equal(h.snap().mainDone,0);
}
{
  for(const [id,term] of [['car',12],['income',6]]){
    const s=begin(id),deposit=ok(M.openDeposit(s,{offerId:term===12?'long':'standard',amount:900}));
    assert(M.startQuest(deposit,'student').error);assert(!later(deposit,term-1).lab.quest.result);
    const final=later(deposit,term);assert.equal(final.lab.quest.result[0],1);
    assert.deepEqual(later(deposit,term+10).lab.quest,final.lab.quest);
    assert.deepEqual(M.restore(final),final);
    let passive=begin(id);for(const mod of ['money','bank','debt','business','portfolio'])passive=ok(M.awardModule(passive,mod));
    assert.equal(later(passive,term).lab.quest.result[0],0);
  }
  assert.equal(later(trade(begin('crash'),'sovereign',8),3).lab.quest.result[0],1);
  assert.equal(later(trade(begin('crash'),'pixel',17),3).lab.quest.result[0],0);
  const starting=later(fresh(),3),end=later(begin('index',starting),12),control=later(starting,12);
  assert.equal(end.lab.quest.result[2],Math.floor(starting.cashCents/starting.prices.broad)*(end.prices.broad-starting.prices.broad+end.lab.quest.distributions));
  assert(end.lab.quest.distributions>0);assert.deepEqual(M.metrics(end),M.metrics(control));
  const bad=structuredClone(end);bad.lab.quest.start=999;assert(!M.isValid(bad));
}

{
  const open=later(fresh(),3),purchase=trade(open,'pixel',18),world=later(purchase,2);
  const h=makeHarness({version:'module-buildings-city-v7',view:'market',hubSimulation:world});
  h.click('hub-whatif');const writes=h.saveCalls;
  assert.match(h.text('sqi-result'),/916\.39/);
  input(h,'sqi-size',0);assert.match(h.text('sqi-result'),/1,000/);
  input(h,'sqi-rest','broad');assert.match(h.text('sqi-result'),/961\.39/);
  assert.equal(writes,h.saveCalls);
  h.$('sqi-size').focus();h.advanceTime(60000);assert.equal(h.doc.activeElement,h.$('sqi-size'));
  assert.equal(h.$('sqi-rest').value,'broad');
  assert.equal(h.snap().hubSimulation.holdings.pixel.quantity,18);
  const reference=trade(open,'broad',39);
  for(const n of [2,3,6,9,12]){
    const s=later(purchase,n),actual=M.metrics(s).totalCents;
    const r=I.replay(s,I.purchases(s)[0],0,true);
    assert.equal(actual+r.delta,M.metrics(later(reference,n)).totalCents);
  }
  assert.equal(I.purchases(trade(world,'pixel',1,'sell')).length,0);
  assert.equal(I.purchases(later(purchase,21)).length,0);
  const stats=I.stats(world);assert(stats.dd>0);assert(stats.vol>0);
  const student=ok(M.awardModule(fresh(),'money'));
  const paid=ok(M.spendGoal(ok(M.addGoal(student,{name:'Bike',target:100,deadlineTicks:3})),1));
  assert.equal(I.stats(later(paid,3)).dd,0);
}
{
  const h=makeHarness();h.advanceTime(360000);h.click('sqb-news-open');
  const release=h.$('hub-news-content').querySelector('[data-hub-report="nova"]');
  assert.match(release.textContent,/0\.47 vs 0\.50 forecast/);
  release.click();
  assert.equal(h.$('hub-news-dialog').open,false);
  assert(h.$('hub-report-nova').open);
  assert.equal(h.doc.activeElement,h.$('hub-report-nova').querySelector('summary'));
  assert.equal(h.snap().hubSimulation.cashCents,100000);
}
console.log('PASS five challenge outcomes, offline deadlines, funding-neutral returns, order replay vs actual alternative ETF purchases and payouts, live UI and saved progress.');
