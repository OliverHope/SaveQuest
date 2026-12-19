'use strict';
const assert=require('node:assert/strict');
const {makeHarness}=require('./test-harness.cjs');
const minute=60000;
const click=(h,sel)=>{const el=h.doc.querySelector(sel);assert(el,sel);el.click();};
const action=(h,name)=>click(h,'[data-hub-action="'+name+'"]');
const tab=(h,name)=>click(h,'[data-hub-tab="'+name+'"]');
const world=h=>h.snap().hubSimulation;
function enabled(){
  const h=makeHarness();h.click('sqb-market-index');h.click('hub-prototype-tools');return h;
}
function asset(h,id){
  tab(h,'market');click(h,'.hub-asset-row[data-hub-asset="'+id+'"]');
}
function set(h,id,value){
  const input=h.$(id);input.value=String(value);input.dispatchEvent({type:'input'});
}
function buy(h,id,quantity){
  asset(h,id);set(h,'hub-quantity',quantity);h.click('hub-preview');h.click('hub-confirm');action(h,'close-detail');
}
{
  const h=enabled();asset(h,'pixel');
  assert.match(h.text('hub-spread'),/Bid 49\.95Ask 50\.05/);
  const original=h.saveCalls;
  click(h,'[data-size="25"]');assert.equal(h.$('hub-quantity').value,'4');
  click(h,'[data-size="100"]');assert.equal(h.$('hub-quantity').value,'19');
  assert.equal(h.saveCalls,original);
  set(h,'hub-quantity',2);h.click('hub-preview');
  assert.match(h.text('hub-trade-preview'),/Spread cost vs mid · included0\.10/);
  assert.match(h.text('hub-trade-preview'),/Largest exposure after this trade · Pixel Studio 10\.0%/);
  h.click('hub-confirm');action(h,'close-detail');
  buy(h,'tech',4);tab(h,'money');
  assert.match(h.text('hub-performance'),/−0\.14.*Global Market ETF/);
  const writes=h.saveCalls,unchanged=JSON.stringify(world(h));
  h.$('hub-stress').open=true;set(h,'hub-underlying','pixel');set(h,'hub-shock',-20);
  assert.match(h.text('hub-impact'),/Pixel Studio · 120.*100 directly · 20 through funds.*−24.*975\.86/);
  set(h,'hub-shock',10);assert.match(h.text('hub-impact'),/\+12.*1,011\.86/);
  assert.equal(JSON.stringify(world(h)),unchanged);assert.equal(h.saveCalls,writes);
  h.$('hub-shock').focus();h.advanceTime(minute);
  assert(h.$('hub-stress').open);assert.equal(h.doc.activeElement,h.$('hub-shock'));
  assert.equal(h.$('hub-shock').value,'10');assert.match(h.text('hub-impact'),/Pixel Studio/);
  assert.equal(world(h).holdings.pixel.quantity,2);
  h.emitWindow('pagehide');
}
{
  const h=enabled();buy(h,'sovereign',2);asset(h,'short');set(h,'hub-deposit-amount',100);
  h.click('hub-open-deposit');h.click('hub-confirm-deposit');action(h,'close-detail');tab(h,'market');
  h.$('hub-economy').open=true;assert.match(h.text('hub-economy'),/Policy rate review/);
  assert.match(h.text('hub-economy'),/Short Deposit matures102/);
  assert.match(h.text('hub-economy'),/City Government Bond coupon3/);
  h.advanceTime(3*minute);assert(h.$('hub-economy').open);
  assert.doesNotMatch(h.text('hub-economy'),/Short Deposit matures/);
  assert.match(h.text('hub-economy'),/Policy rate 9\.0%/);
  asset(h,'sovereign');assert.match(h.text('hub-instrument-context'),/Yield to maturity 7\.00%/);
  assert.match(h.text('hub-instrument-context'),/month 6 1\.50 per bond/);
  h.advanceTime(8*minute);
  assert.match(h.text('hub-instrument-context'),/month 12 101\.50 per bond/);
  assert.match(h.text('hub-economy'),/City Government Bond coupon3Month 12City Government Bond principal200/);
  h.click('hub-sell');h.click('hub-preview');const old=h.$('hub-confirm');
  h.advanceTime(minute);assert.equal(h.$('hub-detail').dataset.hubStage,'expired');assert.equal(h.$('hub-confirm'),null);
  const balance=world(h).cashCents;old.click();assert.equal(world(h).cashCents,balance);
  assert.equal(world(h).holdings.sovereign,undefined);
  h.click('hub-current-issue');assert.equal(h.$('hub-detail').dataset.hubStage,'input');
  assert.equal(h.$('hub-sell'),null);assert.equal(world(h).cashCents,balance);
  assert.match(h.text('hub-asset-conditions'),/4\.00% of face value/);
  h.emitWindow('pagehide');
}
{
  const h=makeHarness(null,{online:{now:()=>123000}});
  h.click('sqb-market-index');asset(h,'nova');assert(!h.$('hub-preview'));
  click(h,'#hub-detail [data-hub-action="toggle-prototype-tools"]');
  assert(h.$('hub-preview'));assert.equal(h.doc.activeElement,h.$('hub-quantity'));
  assert.equal(world(h).prototypeToolsAccess,true);assert.equal(world(h).cashCents,100000);
  assert.equal(h.snap().mainDone,0);assert.equal(h.snap().prototypeAccess,false);
  h.emitWindow('pagehide');
}
console.log('PASS trading decisions: live order sizes, spread, ETF overlap stress test, no scenario writes, personal calendar, maturity during sale, hosted entry without fabricated progress.');
