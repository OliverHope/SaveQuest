/* Quotes and cash flows on the shared, seeded economic timeline. No I/O. */
'use strict';
const assert=require('node:assert/strict');
require('./practice.js');require('./reports.js');require('./orders.js');require('./investor.js');require('./hub-model.js');
const M=globalThis.SaveQuestHubModel;
const ok=result=>{assert.equal(result.error,null);return result.state;};
const months=(s,n)=>ok(M.advanceMonths(s,n));
const fresh=()=>ok(M.setPrototypeToolsAccess(M.initialState(),true));
const order=(s,assetId,kind='buy',quantity=1)=>({
  kind,assetId,quantity,expectedTick:s.tick,quoted:true,
  expectedPriceCents:M.orderQuote(s,assetId)[kind==='buy'?'askCents':'bidCents']
});
const trade=(s,id,kind,quantity)=>ok(M.transact(s,order(s,id,kind,quantity)));
function assertTape(a,b){
  for(const key of ['tick','seed','prices','previousPrices','bondIssues','fundBases','fundReferences','news','activeEvents','priceHistory'])assert.deepEqual(a[key],b[key],key);
  assert.deepEqual({...a.macro,cpi:1},{...b.macro,cpi:1});
}
function reconciles(s){
  const m=M.metrics(s);
  assert.equal(m.returnCents,m.paidIncomeCents+m.realizedCents+m.unrealizedCents);
  assert.equal(m.totalCents,s.cashCents+m.depositCents+m.investedCents);
  assert.deepEqual(M.restore(s),s);
}
{
  const open=fresh(),q=M.orderQuote(open,'pixel');
  assert.equal(M.orderQuote(open,'gold'),null);assert.equal(M.orderQuote(open,'short'),null);
  assert(q.bidCents<q.midCents&&q.midCents<q.askCents);
  const position=trade(open,'pixel','buy',3),m=M.metrics(position);
  assert.equal(position.holdings.pixel.costCents,3*q.askCents);
  assert.equal(position.history.at(-1).amountCents,3*q.askCents);
  assert.equal(m.returnCents,3*(q.midCents-q.askCents));
  const flat=trade(trade(position,'pixel','sell',1),'pixel','sell',2);
  assert.equal(flat.cashCents,open.cashCents-3*(q.askCents-q.bidCents));assert.equal(flat.realizedCents,flat.cashCents-open.cashCents);
  assert.equal(flat.history.at(-1).amountCents,2*q.bidCents);
  const quote=order(open,'pixel');
  for(const expectedPriceCents of [q.bidCents,q.midCents,q.askCents+1])assert(M.transact(open,{...quote,expectedPriceCents}).error);
  assert(M.transact(months(open,1),quote).error);
  assert(M.transact(open,order(open,'pixel','buy',20)).error,'cash covering the mid alone cannot fund a purchase');
  assert(M.transact(open,{...quote,quoted:'yes'}).error);
  reconciles(position);reconciles(flat);
}
{
  const open=fresh(),before=ok(M.openDeposit(open,{offerId:'standard',amount:100}));
  const held=trade(before,'sovereign');
  assert.equal(M.nextPolicyTick(held),3);
  const justBefore=months(held,2),after=months(justBefore,1),context=M.quoteContext(after,'sovereign');
  assert.equal(after.deposits[0].rateBps,1000);assert.equal(M.quoteContext(after,'standard').yieldPct,11);
  assert.equal(after.macro.interestBps,900);assert.equal(after.macro.inflationBps,400);
  assert.equal(M.nextPolicyTick(after),6);assert.equal(context.yieldPct,7);
  assert.equal(context.eventId,'rates');assert.equal(context.nextPaymentMonths,3);assert.equal(context.monthsLeft,9);
  assert.equal(context.paymentCents,150);assert.equal(after.income.couponCents,150);
  assert.equal(after.prices.sovereign,Math.round(150/1.0175+150/1.0175**2+10150/1.0175**3));
  assert(after.prices.sovereign<10000);
  assert(after.prices.sovereign+150<justBefore.prices.sovereign,'the coupon was already reflected in the pre-payment price');
  const atTerm=months(after,3);
  assert.equal(atTerm.income.interestCents,500,'deposit payout uses the contracted rate');
  const last=months(atTerm,5),next=months(last,1);
  assert.equal(M.quoteContext(last,'sovereign').paymentCents,10150);
  assert.equal(M.quoteContext(last,'sovereign').nextPaymentMonths,1);
  assert.equal(next.holdings.sovereign,undefined);
  assert.equal(next.income.couponCents,600);
  assert.equal(next.prices.sovereign,10000);assert.equal(next.bondIssues.sovereign.issue,2);
  assert.equal(next.bondIssues.sovereign.couponBps,400);assert.equal(M.quoteContext(next,'sovereign').paymentCents,100);
  const legacy=structuredClone(after);delete legacy.bondIssues.sovereign.couponBps;assert.deepEqual(M.restore(legacy),legacy);
  const bad=structuredClone(next);bad.bondIssues.sovereign.couponBps=-1;assert(!M.isValid(bad));
  reconciles(next);
}
{
  const seeded=fresh(),fund=trade(trade(trade(seeded,'fresh'),'broad'),'balanced'),market=months(seeded,3),account=months(fund,3);
  assertTape(account,market);assert.deepEqual(account.income,{interestCents:0,couponCents:0,dividendCents:57});
  assert.equal(account.holdings.fresh.dividendsCents,18);assert.equal(account.holdings.broad.dividendsCents,8);
  assert.equal(account.holdings.balanced.dividendsCents,31);
  assert.equal(M.metrics(account).benchmarks.fundCents,40*(account.prices.broad+8));
  assert.equal(account.benchmarks.fundCashCents,320);
  assert.equal(account.history.filter(x=>x.kind==='dividend').length,3);
  const earnings=months(seeded,5);
  assert.equal(M.quoteContext(earnings,'pixel').eventId,'pixel-report');
  assert.equal(M.quoteContext(earnings,'tech').eventId,'pixel-report');
  assert.equal(M.quoteContext(earnings,'green').eventId,null);
  assert.equal(M.quoteContext(earnings,'pixel').sector,'Technology');
  assert.equal(M.quoteContext(earnings,'chip').sectorChangePct,M.quoteContext(earnings,'nova').sectorChangePct);
  assert(earnings.prices.pixel<earnings.previousPrices.pixel);
  const alternate=months({...seeded,seed:1},5);assert.notDeepEqual(earnings.news,alternate.news);
  assert.notEqual(earnings.prices.pixel,alternate.prices.pixel);
  reconciles(account);
}
{
  let trader=trade(trade(trade(fresh(),'corporate'),'highyield'),'broad');
  trader=ok(M.awardModule(trader,'business'));
  const check=months(trader,12);assertTape(check,months(fresh(),12));
  assert.equal(M.quoteContext(check,'corporate').yieldPct,null);
  assert.equal(M.quoteContext(check,'corporate').nextPaymentMonths,2);
  assert.equal(check.history.find(x=>x.kind==='default').amountCents,4000);
  assert.equal(check.holdings.highyield,undefined);
  const late=M.joinMarket(check);assertTape(check,late);
  assert.equal(late.startingCents,100000);assert.equal(late.cashCents,100000);assert.equal(late.macro.cpi,1);
  assert.equal(late.reviewBase.tick,12);assert.deepEqual(late.portfolioHistory,[[12,100000]]);
  assert.equal(late.benchmarks.depositOpenedTick,12);
  assert.equal(late.benchmarks.depositRateBps,check.macro.interestBps);
  assert.equal(M.metrics(late).benchmarks.fundCents,100000);assert.equal(M.metrics(late).returnPct,0);
  assert.deepEqual(late.completedModules,[]);assert.deepEqual(late.history,[]);assert.deepEqual(late.holdings,{});
  assertTape(months(late,4),months(check,4));
  const copy=structuredClone(check);
  let live=check;for(let i=0;i<240;i++)live=ok(M.advance(live));
  const batch=months(check,240);
  assert.deepEqual(live,batch);assert.deepEqual(check,copy);assertTape(batch,months(late,240));reconciles(batch);
  const failed=structuredClone(check);failed.startingCents=1000000;failed.realizedCents-=900000;
  const recovery=ok(M.restart(failed,true));assertTape(check,recovery);assert.equal(recovery.cashCents,90000);
  assert.equal(recovery.tick,12);assert.equal(M.metrics(recovery).returnPct,0);
  assert.deepEqual(recovery.completedModules,['business']);assertTape(months(recovery,2),months(check,2));
  assert.equal(M.joinMarket({}),null);assert(M.advanceMonths(check,-1).error);assert(M.advanceMonths(check,1.1).error);
  reconciles(recovery);
}
{
  const open=fresh();
  let active=trade(trade(trade(open,'balanced'),'fresh'),'corporate');
  active=ok(M.openDeposit(active,{offerId:'long',amount:120}));
  const dormant=months(active,1000),empty=months(open,1000);
  assertTape(dormant,empty);
  assert.equal(dormant.income.interestCents,1440);
  assert.equal(dormant.income.couponCents,800);
  assert(dormant.income.dividendCents>0);
  assert.equal(dormant.deposits.length,0);
  assert.equal(dormant.holdings.corporate,undefined);
  assert.deepEqual(months(months(active,327),673),dormant);
  assertTape(months(M.joinMarket(months(active,327)),673),empty);
  assert.equal(empty.cashCents,100000);
  reconciles(dormant);
}
console.log('PASS economy: two-sided execution, discounted cash flows, rate changes, ex-dividend pricing, fund payments, shared quotes across accounts, fresh entry, recovery and 1,000-month replay with automated payments.');
