/* Independent shared-wallet regression checks. No browser or network. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const context=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(__dirname,'bank-tool.js'),'utf8'),context);
const M=context.SaveQuestDepositModel, copy=x=>JSON.parse(JSON.stringify(x));
const fresh=()=>M.unlock(M.initialState()).state;
const same=(a,b)=>assert.deepEqual(copy(a),copy(b));
const verify=s=>{assert(M.conserved(s));assert(Number.isSafeInteger(s.walletCents));assert(Number.isSafeInteger(s.externalFlowCents));assert(s.walletCents>=0&&s.walletCents<=1000000000);same(M.restore(copy(s)),s);};
let count=0;
function test(name,fn){fn();count++;console.log('PASS '+name);}
function exchange(state,delta){const r=M.exchange(state,delta);assert.equal(r.error,null);verify(r.state);return r.state;}
test('buy uses the shared wallet without changing interest or principal',()=>{
  const before=fresh(),state=exchange(before,-6000);assert.equal(before.walletCents,20000);assert.equal(state.walletCents,14000);assert.equal(state.externalFlowCents,6000);assert.equal(state.earnedInterestCents,0);assert.equal(state.activeDeposit,null);assert.equal(state.history.at(-1).kind,'investment-out');assert.equal(state.history.at(-1).amountCents,6000);
});
test('selling at a loss records the shortfall without inventing income',()=>{
  let s=exchange(fresh(),-10000);s=exchange(s,8000);assert.equal(s.walletCents,18000);assert.equal(s.externalFlowCents,2000);assert.equal(s.earnedInterestCents,0);assert.equal(s.history.at(-1).kind,'investment-in');
});
test('selling at a gain keeps proceeds separate from deposit interest',()=>{
  let s=exchange(fresh(),-10000);s=exchange(s,12000);assert.equal(s.walletCents,22000);assert.equal(s.externalFlowCents,-2000);assert.equal(s.earnedInterestCents,0);assert.equal(s.history.at(-1).amountCents,12000);
});
test('returned principal is not counted twice and a distribution is separate',()=>{
  let s=exchange(fresh(),-10000);s=exchange(s,500);assert.equal(s.walletCents,10500);assert.equal(s.externalFlowCents,9500);assert.equal(s.earnedInterestCents,0);s=exchange(s,10000);assert.equal(s.walletCents,20500);assert.equal(s.externalFlowCents,-500);assert.equal(s.earnedInterestCents,0);assert.equal(s.walletCents+s.externalFlowCents,20000);
});
test('market transfers coexist with deposit principal and a single maturity payout',()=>{
  let s=M.openDeposit(fresh(),'short',100).state;verify(s);const depositId=s.activeDeposit.id;s=exchange(s,-5000);assert.equal(s.walletCents,5000);assert.equal(s.activeDeposit.principalCents,10000);assert.equal(s.externalFlowCents,5000);
  for(let i=0;i<3;i++){s=M.advanceMonth(s).state;verify(s);}assert.equal(s.walletCents,15200);assert.equal(s.earnedInterestCents,200);assert.equal(s.activeDeposit,null);s=exchange(s,6000);assert.equal(s.walletCents,21200);assert.equal(s.externalFlowCents,-1000);assert.equal(s.earnedInterestCents,200);same(M.closeDeposit(s,depositId).state,s);assert.equal(s.history.filter(e=>e.kind==='interest-income').length,1);
});
test('early deposit closure returns only principal while market holdings remain',()=>{
  let s=M.openDeposit(fresh(),'long',100).state;s=exchange(s,-6000);s=M.advanceMonth(s).state;s=M.closeDeposit(s,s.activeDeposit.id).state;verify(s);assert.equal(s.walletCents,14000);assert.equal(s.externalFlowCents,6000);assert.equal(s.earnedInterestCents,0);
});
test('legacy saves default external flow to zero and new saves round-trip signed flows',()=>{
  const old=copy(fresh());delete old.externalFlowCents;const restored=M.restore(old);assert.equal(restored.externalFlowCents,0);verify(restored);for(const delta of [-10000,5000]){const s=exchange(fresh(),delta);same(M.restore(copy(s)),s);}const active=M.openDeposit(exchange(fresh(),2000),'short',100).state;verify(active);
});
test('invalid transfers preserve the original valid state and are rejected',()=>{
  const s=fresh();for(const delta of [0,0.5,-0.5,NaN,Infinity,-Infinity,'100',null,undefined,Number.MAX_SAFE_INTEGER,-Number.MAX_SAFE_INTEGER,1000000001,-1000000001,-20001]){const r=M.exchange(s,delta);assert(r.error,'must reject '+String(delta));same(r.state,s);}const locked=M.initialState();assert(M.exchange(locked,-100).error);same(locked,M.initialState());
});
test('wallet and signed external-flow bounds are enforced',()=>{
  let s=exchange(fresh(),-20000);assert.equal(s.walletCents,0);assert(M.exchange(s,-1).error);s=exchange(s,20000);assert.equal(s.walletCents,20000);s=exchange(s,999980000);assert.equal(s.walletCents,1000000000);assert(M.exchange(s,1).error);assert.equal(s.externalFlowCents,-999980000);const invalid=copy(s);invalid.externalFlowCents=-1000000001;same(M.restore(invalid),M.initialState());
});
test('a large market gain cannot open a deposit whose maturity would overflow',()=>{
  const s=exchange(fresh(),999980000),r=M.openDeposit(s,'short',10000000);assert(r.error,'must reject future wallet above MAX_CENTS');same(r.state,s);verify(r.state);
});
test('inflow during an active deposit reserves room for principal and interest',()=>{
  let s=M.openDeposit(fresh(),'short',100).state;verify(s);const forbidden=M.exchange(s,999990000);assert(forbidden.error,'must reserve 100 principal plus 2 interest');same(forbidden.state,s);
  s=exchange(s,999979800);assert.equal(s.walletCents,999989800);for(let i=0;i<3;i++){s=M.advanceMonth(s).state;verify(s);}assert.equal(s.walletCents,1000000000);assert.equal(s.earnedInterestCents,200);
});
test('bounded investment history remains restorable after truncation',()=>{
  let s=fresh();for(let i=0;i<50;i++){s=exchange(s,-1);s=exchange(s,1);}assert.equal(s.history.length,30);assert.equal(s.walletCents,20000);assert.equal(s.externalFlowCents,0);assert.equal(s.earnedInterestCents,0);verify(s);
});
test('tool exchange honors explicit notification and rejects locked calls',()=>{
  const {E,parse}=require('./test-harness.cjs'),doc=new E('document');parse('<dialog id="sqd-dialog"></dialog>',doc);doc.createElement=tag=>new E(tag);context.document=doc;
  let changes=0,unlocked=true;const tool=context.createBankDepositTool(doc,{isUnlocked:()=>unlocked,initialState:fresh(),onChange(){changes++;}});
  assert.equal(tool.exchange(-6000,false).error,null);assert.equal(tool.getState().walletCents,14000);assert.equal(changes,0);assert.equal(doc.querySelector('#sqd-wallet').textContent,'140');
  assert.equal(tool.exchange(7000,true).error,null);assert.equal(tool.getState().walletCents,21000);assert.equal(changes,1);const before=tool.getState();assert(tool.exchange(-22000,false).error);same(tool.getState(),before);assert.equal(changes,1);
  unlocked=false;assert(tool.exchange(-1,false).error);same(tool.getState(),before);assert.equal(changes,1);
  const migratedDoc=new E('document');parse('<dialog id="sqd-dialog"></dialog>',migratedDoc);migratedDoc.createElement=tag=>new E(tag);context.document=migratedDoc;
  const migrated=context.createBankDepositTool(migratedDoc,{isUnlocked:()=>true});assert.equal(migrated.getState().unlockRecorded,false);assert.equal(migrated.exchange(-10000,false).error,null);assert.equal(migrated.getState().walletCents,10000);assert.equal(migrated.getState().unlockRecorded,true);verify(migrated.getState());
});
console.log('PASS all '+count+' independent shared-wallet tests.');
