/* Real model operations, compact practice evidence and transfer questions. No browser. */
'use strict';
const assert=require('node:assert/strict');
require('./practice.js');require('./reports.js');require('./orders.js');require('./investor.js');require('./hub-model.js');
const M=globalThis.SaveQuestHubModel,P=globalThis.SaveQuestPractice;
const clone=value=>JSON.parse(JSON.stringify(value));
const ok=result=>{assert.equal(result.error,null,result.error);return result.state;};
const fresh=()=>{const s=M.initialState(true,200);s.completedModules=['money','bank','debt','business','portfolio'];s.awardedModules=[...s.completedModules];return M.restore(s);};
const read=(s,moduleId,assetId,kind='terms')=>ok(M.practiceRead(s,{moduleId,assetId,kind}));
const answer=(s,moduleId,index)=>ok(M.practiceCheck(s,{moduleId,answer:index}));
const trade=(s,id,quantity=1)=>ok(M.transact(s,{kind:'buy',assetId:id,quantity,expectedTick:s.tick,expectedPriceCents:s.prices[id]}));
const money=s=>{const c=clone(s);delete c.practice;return c;};
const demonstrated=s=>M.profileSkillSummary(s).filter(row=>row.demonstrated).map(row=>row.moduleId);
function decline(s,moduleId,assetId,reason){return ok(M.practiceRecord(s,{moduleId,assetId,decision:'defer',reason}));}

let s=M.initialState();assert.equal(M.practiceTask(s),null);assert.deepEqual(demonstrated(s),[]);
s=ok(M.setPrototypeToolsAccess(s,true));
assert(M.practiceRead(s,{moduleId:'money',assetId:'goals',kind:'terms'}).error);
s=ok(M.addGoal(s,{name:'Prototype goal',target:40,deadlineTicks:6}));s=ok(M.reserveGoal(s,s.goals[0].id,10));
assert.deepEqual(s.practice,P.initial(),'prototype operations are not actual-module practice');assert.deepEqual(demonstrated(s),[]);
s=ok(M.awardModule(s,'money'));assert.equal(M.practiceTask(s).moduleId,'money');assert.equal(M.practiceTask(s).phase,'task');
assert.equal(M.profileSkillSummary(s)[0].status,'learned','course completion alone is not demonstrated skill');
assert(M.practiceCheck(s,{moduleId:'money',answer:0}).error,'answer alone cannot supply action evidence');
s=read(s,'money','goals');assert.equal(M.practiceTask(s,'money').question,null,'inspection alone does not supply action evidence');
assert(M.practiceRecord(s,{moduleId:'money',assetId:'goals',decision:'defer',reason:'liquidity'}).error,'a decline reason must match real facts');

s=fresh();const untouched=clone(s);s=ok(M.addGoal(s,{name:'Trip',target:40,deadlineTicks:6}));
const goalId=s.goals[0].id;s=ok(M.reserveGoal(s,goalId,20));
assert.equal(M.practiceTask(s,'money').phase,'question');assert.equal(M.metrics(s).totalCents,20000);
const beforeAnswer=clone(s);s=answer(s,'money',1);assert.deepEqual(money(s),money(beforeAnswer));assert.equal(M.profileSkillSummary(s)[0].status,'practising');
s=answer(s,'money',0);assert.deepEqual(demonstrated(s),['money']);assert.equal(M.practiceTask(s,'money').phase,'proved');
const proved=clone(s);s=answer(s,'money',1);assert.deepEqual(s,proved,'a later stray answer cannot revoke an already demonstrated skill');
assert.deepEqual(untouched,fresh(),'every action preserved its input');

s=read(s,'bank','short');const beforeDeposit=clone(s);s=ok(M.openDeposit(s,{offerId:'short',amount:10}));
assert.equal(M.practiceTask(s,'bank').phase,'question');assert.equal(M.metrics(s).totalCents,20000);
assert.equal(s.cashCents,beforeDeposit.cashCents-1000);assert.equal(s.goals[0].reservedCents,2000);
s=answer(s,'bank',1);
s=read(s,'debt','sovereign');const oneRead=clone(s);s=trade(s,'sovereign');
assert.equal(M.practiceTask(s,'debt').phase,'task','one borrower is not a comparison');
// Rewind also rewinds evidence and financial positions. Then compare two borrowers.
s=M.restore(oneRead);s=read(s,'debt','highyield');s=trade(s,'sovereign');assert.equal(M.practiceTask(s,'debt').phase,'question');s=answer(s,'debt',1);
s=read(s,'business','fresh','company');s=trade(s,'fresh');assert.equal(M.practiceTask(s,'business').phase,'question');s=answer(s,'business',2);
s=read(s,'portfolio','broad');s=trade(s,'broad');assert.equal(M.practiceTask(s,'portfolio').phase,'question');s=answer(s,'portfolio',0);
assert.deepEqual(demonstrated(s),['money','bank','debt','business','portfolio']);
assert.equal(s.rewardsCents,0,'practice does not award money');assert.equal(M.metrics(s).returnCents,0);
assert.equal(s.cashCents,3500);assert.equal(s.goals[0].reservedCents,2000);
assert(Buffer.byteLength(JSON.stringify(s.practice))<700);assert(Buffer.byteLength(JSON.stringify(s))<16384);
assert.deepEqual(M.restore(clone(s)),s,'demonstrated records survive validated restore');
const old=clone(s);delete old.practice;assert.deepEqual(M.restore(old).practice,P.initial(),'v12 saves start with no invented skill proof');
for(const bad of [{v:2,m:{}},{v:1,m:{money:[1,1,0,0]}},{v:1,m:{unknown:[1,1,1,0]}},{v:1,m:{bank:[8,1,1,1]}},{v:1,m:{business:[1,1,1,99]}}]){
  const restored=M.restore({...s,practice:bad});assert.deepEqual(money(restored),money(s),'bad practice data cannot erase valid money');assert.deepEqual(restored.practice,P.initial());
}
const snapshot=clone(s);snapshot.practice.m.money[0]=0;assert.equal(s.practice.m.money[0],1,'snapshots do not alias live evidence');
assert.equal(M.practiceTask(M.restore(oneRead),'debt').phase,'task','rewind cannot borrow later evidence');

let recovery=fresh();recovery=ok(M.addGoal(recovery,{name:'Reserve first',target:20,deadlineTicks:6}));recovery=ok(M.reserveGoal(recovery,recovery.goals[0].id,20));recovery=answer(recovery,'money',0);recovery=read(recovery,'bank','short');recovery=ok(M.reserveGoal(recovery,recovery.goals[0].id,0));recovery=trade(recovery,'pixel',4);
recovery.prices.pixel=500;recovery.priceHistory.pixel.at(-1)[1]=500;
for(const a of M.catalog.filter(a=>a.weights)){recovery.prices[a.id]=Math.round(recovery.fundBases[a.id]*Object.entries(a.weights).reduce((sum,[id,w])=>sum+w*recovery.prices[id]/recovery.fundReferences[id],0));recovery.priceHistory[a.id].at(-1)[1]=recovery.prices[a.id];}
assert(M.isValid(recovery));recovery=ok(M.restart(recovery));assert.deepEqual(demonstrated(recovery),['money'],'restart keeps demonstrated learning');assert.equal(recovery.practice.m.bank,undefined,'restart clears unfinished evidence from the old attempt');assert.equal(recovery.cashCents,90000);assert.equal(recovery.rewardsCents,0);

// A fitting date, inspected instrument, one unit and accessible cash are real gates.
let b=fresh();b=ok(M.addGoal(b,{name:'Soon',target:20,deadlineTicks:1}));b=read(b,'bank','long');b=ok(M.openDeposit(b,{offerId:'long',amount:5}));assert.equal(M.practiceTask(b,'bank').phase,'task','wrong maturity does not pass');
b=decline(b,'bank','long','deadline');assert.equal(M.practiceTask(b,'bank').phase,'question');assert.match(M.practiceTask(b,'bank').proof,/declined a maturity/);b=answer(b,'bank',1);assert.deepEqual(demonstrated(b),['bank']);
let d=fresh();d=read(d,'debt','sovereign');d=read(d,'debt','highyield');const dCash=money(d);d=decline(d,'debt','highyield','risk');assert.deepEqual(money(d),dCash);d=answer(d,'debt',1);assert.match(M.profileSkillSummary(d).find(x=>x.moduleId==='debt').proof,/declined/);
let business=fresh();business=read(business,'business','pixel','company');assert(M.practiceRead(business,{moduleId:'business',assetId:'pixel',kind:'news'}).error,'unpublished news cannot be claimed read');business=decline(business,'business','pixel','risk');business=answer(business,'business',2);assert.deepEqual(demonstrated(business),['business']);
let portfolio=fresh();portfolio=read(portfolio,'portfolio','broad');portfolio=trade(portfolio,'broad');assert.equal(M.practiceTask(portfolio,'portfolio').phase,'task','a fund purchase without a goal reserve is not the task');portfolio=decline(portfolio,'portfolio','broad','goal-first');portfolio=answer(portfolio,'portfolio',0);assert.match(M.profileSkillSummary(portfolio)[4].proof,/goal/);

// No free cash never forces an investment or leaves the practice unfinishable.
let locked=fresh();locked=ok(M.addGoal(locked,{name:'Keep accessible',target:200,deadlineTicks:2}));locked=ok(M.reserveGoal(locked,locked.goals[0].id,200));
for(const [id,asset]of [['money','goals'],['bank','short'],['business','pixel'],['portfolio','broad']]){
  locked=read(locked,id,asset,id==='business'?'company':'terms');
  if(M.practiceTask(locked,id).phase==='task')locked=decline(locked,id,asset,'liquidity');
  locked=answer(locked,id,({money:0,bank:1,business:2,portfolio:0})[id]);
}
locked=read(locked,'debt','sovereign');locked=read(locked,'debt','corporate');locked=decline(locked,'debt','corporate','liquidity');locked=answer(locked,'debt',1);
assert.deepEqual(demonstrated(locked),['money','bank','debt','business','portfolio']);assert.equal(locked.cashCents,20000);assert.equal(locked.rewardsCents,0);

let exact=fresh();exact=ok(M.addGoal(exact,{name:'Protected cash',target:100,deadlineTicks:6}));exact=ok(M.reserveGoal(exact,exact.goals[0].id,100));exact=read(exact,'debt','sovereign');exact=read(exact,'debt','corporate');
assert.equal(M.metrics(exact).availableCashCents,exact.prices.sovereign);assert(M.practiceTask(exact,'debt').alternatives.some(x=>x.reason==='liquidity'));
const exactBefore=clone(exact);exact=trade(exact,'sovereign');assert.equal(M.practiceTask(exact,'debt').phase,'task','spending the last unreserved cent does not pass the cash-buffer task');
exact=decline(M.restore(exactBefore),'debt','sovereign','liquidity');assert.equal(M.practiceTask(exact,'debt').phase,'question','exact cash can choose a supported deferral without a forced investment');

// Practice does not affect the financial path.
let economy=fresh();economy=ok(M.addGoal(economy,{name:'Headphones',target:80,deadlineTicks:5}));economy=ok(M.openDeposit(economy,{offerId:'short',amount:50}));economy=trade(economy,'pixel',2);
for(const total of [20220,20714,21074,21034,19230]){economy=ok(M.advance(economy));assert.equal(M.metrics(economy).totalCents,total);}
assert.equal(economy.cashCents,10100);assert.equal(economy.income.interestCents,100);assert.equal(economy.rewardsCents,0);
assert(Buffer.byteLength(JSON.stringify(economy.practice))<700);
console.log('PASS practice: five actual-module missions; real action before new question; validated declines and cash-lock alternatives; prototype never mastery; no new money; bounded metadata; restore/rewind and exact 192.30-credit economy.');
