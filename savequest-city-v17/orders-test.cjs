'use strict';
const assert=require('node:assert/strict');
const {E,makeHarness}=require('./test-harness.cjs');
require('./practice.js');require('./orders.js');require('./hub-model.js');
const M=globalThis.SaveQuestHubModel,O=globalThis.SaveQuestOrders;
const ok=r=>{assert.equal(r.error,null);return r.state;};
const fresh=()=>ok(M.setPrototypeToolsAccess(M.initialState(),true));
const input=(s,kind,priceCents,quantity=0,assetId='pixel')=>({kind,quantity,priceCents,assetId,expectedTick:s.tick});
const place=(s,...args)=>ok(M.placeOrder(s,input(s,...args)));
const months=(s,n)=>ok(M.advanceMonths(s,n));
const trade=(s,assetId,kind,quantity)=>ok(M.transact(s,{assetId,kind,quantity,expectedTick:s.tick,quoted:true,
  expectedPriceCents:M.orderQuote(s,assetId)[kind==='buy'?'askCents':'bidCents']}));
{
  const open=fresh(),locked=M.initialState();
  assert(M.placeOrder(locked,input(locked,'buy',4800,1)).error);
  assert(M.placeOrder(open,input(open,'buy',5100,1)).error);
  assert(M.placeOrder(open,input(open,'buy',1,1,'corporate')).error);
  assert(M.placeOrder(open,input(open,'sell',5500,1)).error);
  assert(M.placeOrder(open,input(open,'buy',4995,1000)).error);
  assert(M.placeOrder(open,{...input(open,'above',5100),expectedTick:1}).error);
  const a=place(locked,'above',5100);
  assert.deepEqual(a.watch,['pixel']);assert(!M.setWatch(a,'pixel',false).state.orders.pending.length);
  const closed=ok(M.cancelOrder(a,a.orders.pending[0][0]));
  assert.equal(closed.orders.pending.length,0);assert.equal(months(closed,2).orders.log.length,1);
  const bought=place(open,'buy',4900,2);
  assert(M.placeOrder(bought,input(bought,'buy',4900,2)).error);
  const b=place(place(bought,'above',5010),'below',4900);
  const one=months(b,1);
  assert.deepEqual(one.orders.log,[[1,'pixel','above',0,5110,'alert']]);
  assert.equal(one.cashCents,open.cashCents);
  const five=months(M.restore(JSON.parse(JSON.stringify(one))),4);
  assert.deepEqual(five,months(b,5));assert.equal(five.orders.pending.length,0);
  assert.deepEqual(five.priceHistory,months(open,5).priceHistory);
  assert.deepEqual(five.orders.log.at(-1),[5,'pixel','below',0,4565,'alert']);
  assert.equal(five.holdings.pixel.costCents,2*M.orderQuote(five,'pixel').askCents);
  assert.deepEqual(O.fills(five),{count:1,cashDelta:-five.holdings.pixel.costCents});
  assert.equal(five.portfolioHistory.at(-1)[1],M.metrics(five).totalCents);
  assert.equal(months(five,1).holdings.pixel.quantity,2);
  const canceled=months(ok(M.setPrototypeToolsAccess(bought,false)),5);
  assert.equal(canceled.orders.log.at(-1)[5],'locked');assert.equal(canceled.cashCents,open.cashCents);
  const goal=ok(M.addGoal(bought,{name:'Rent',target:999,deadlineTicks:6}));
  const held=months(ok(M.reserveGoal(goal,goal.goals[0].id,999)),5);
  assert.equal(held.orders.log.at(-1)[5],'cash');assert.equal(held.cashCents,open.cashCents);
}
{
  let pair=trade(trade(fresh(),'pixel','buy',2),'broad','buy',3);
  pair=place(place(pair,'sell',5000,2),'sell',2502,2,'broad');
  const filled=months(pair,1);
  assert(!filled.holdings.pixel);assert.equal(filled.holdings.broad.quantity,1);
  assert.equal(filled.cashCents,pair.cashCents+2*M.orderQuote(filled,'pixel').bidCents+2*M.orderQuote(filled,'broad').bidCents);
  assert.deepEqual(O.fills(filled),{count:2,cashDelta:filled.cashCents-pair.cashCents});
  const doubleSale=months(trade(pair,'pixel','sell',2),1);
  assert.equal(doubleSale.orders.log[0][5],'units');
  let many=fresh();
  for(let n=0;n<6;n++)many=place(many,'above',5001+n);
  assert(M.placeOrder(many,input(many,'above',5010)).error);
  many=months(many,1);
  for(let n=0;n<6;n++)many=place(many,'above',10000+n);
  assert(Buffer.byteLength(JSON.stringify(many.orders))<800);
  const bad=structuredClone(many);bad.orders.pending[0][1]='unknown';
  assert(!M.isValid(bad));bad.orders=structuredClone(many.orders);bad.orders.pending[0][0]=bad.orders.pending[1][0];
  assert(!M.isValid(bad));bad.orders=undefined;assert.deepEqual(M.restore(bad).orders,{pending:[],log:[]});
}
{
  // Exercise live changes and catch-up without a browser or transport.
  const host=new E(),asset=M.catalog.find(a=>a.id==='pixel');
  let s=fresh(),quantity=1;
  const find=id=>host.querySelector('#'+id);
  function paint(){
    host.innerHTML='<input id="hub-quantity" value="'+quantity+'">'+O.ticket(s,asset,{host,side:'buy',quantity,unlocked:true})+O.summary(s);
  }
  function apply(result){if(!result.error){s=result.state;paint();}return result.error;}
  const cleanup=O.bind(host,{getState:()=>s,place:value=>apply(M.placeOrder(s,value)),cancel:id=>apply(M.cancelOrder(s,id))});
  paint();find('sqo-editor').querySelector('summary').click();
  find('sqo-target').value='48.125';find('sqo-place').click();assert.match(find('sqo-feedback').textContent,/decimals/);
  find('sqo-target').value='48.15';find('sqo-target').dispatchEvent({type:'input'});
  quantity=3;find('hub-quantity').value='3';find('hub-quantity').dispatchEvent({type:'input'});
  assert.match(find('sqo-place').textContent,/buy · 3/);
  assert.match(find('sqo-estimate').textContent,/Ask ≤ 48.15 · Pay up to 144.45/);
  s=months(s,1);paint();assert(find('sqo-editor').open);assert.equal(find('sqo-target').value,'48.15');
  find('sqo-place').click();assert.equal(s.orders.pending[0][3],3);assert.equal(s.orders.pending[0][4],4815);
  find('sqo-target').value='52';find('sqo-alert').click();
  assert.equal(s.orders.pending.length,2);assert.equal(s.orders.pending[1][2],'above');
  find('sqo-book').querySelector('[data-sqo-cancel]').click();assert.equal(s.orders.pending.length,1);
  s=months(s,1);paint();assert.match(find('sqo-book').textContent,/price alert/i);
  cleanup();find('sqo-target').value='45';find('sqo-place').click();assert(!s.orders.pending.length);
}
{
  const h=makeHarness(),click=selector=>h.doc.querySelector(selector).click();
  const target=value=>{h.$('sqo-target').value=value;h.$('sqo-target').dispatchEvent({type:'input'});};
  const world=()=>h.snap().hubSimulation;
  h.click('sqb-market-index');h.click('hub-prototype-tools');
  click('[data-hub-tab="market"]');click('.hub-asset-row[data-hub-asset="pixel"]');
  click('#sqo-editor summary');target('48');click('[data-size="25"]');
  assert.match(h.text('sqo-estimate'),/Pay up to 192.00/);h.click('sqo-place');
  assert.equal(world().orders.pending[0][3],4);assert.equal(world().cashCents,100000);
  target('51');h.click('sqo-alert');assert.deepEqual(world().watch,['pixel']);
  target('45.50');h.$('sqo-target').focus();
  h.advanceTime(60000);
  assert.equal(h.$('sqo-target'),h.doc.activeElement);assert.equal(h.$('sqo-target').value,'45.50');
  assert.match(h.text('sqo-editor'),/Price alert · 51.10/);assert.equal(world().orders.pending.length,1);
  h.advanceTime(4*60000);
  assert.match(h.text('sqo-editor'),/Bought 4 at 45.71/);
  assert.equal(world().holdings.pixel.quantity,4);assert.equal(world().cashCents,81716);
  assert.equal(world().history.at(-1).amountCents,18284);
  assert.equal(world().history.at(-1).kind,'buy');
  h.click('hub-sell');assert.match(h.text('sqo-place'),/Limit sell · 4/);
  target('52');h.click('sqo-place');assert.equal(world().orders.pending[0][2],'sell');
  click('[data-hub-action="close-detail"]');click('[data-hub-tab="money"]');
  assert.match(h.text('sqo-book'),/Price alert · 51.10/);assert.match(h.text('sqo-book'),/Bought 4 at 45.71/);
  assert.match(h.text('hub-month-result'),/Limit order filled/);assert.doesNotMatch(h.text('hub-month-result'),/bond settlement/);
  click('#sqo-book summary');click('#sqo-book [data-sqo-cancel]');
  assert.equal(world().orders.pending.length,0);assert.equal(world().holdings.pixel.quantity,4);
  h.emitWindow('pagehide');
}
console.log('PASS limit orders: quoted fills, monthly alerts, watchlist, linked cancellation, limits, reload, access, reserves, multiple fills and app integration.');
