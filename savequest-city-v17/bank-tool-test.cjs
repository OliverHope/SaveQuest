'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const context = {};
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname,'bank-tool.js'),'utf8'),context);
const model = context.SaveQuestDepositModel;
const json = value => JSON.parse(JSON.stringify(value));
const same = (actual,expected) => assert.deepEqual(json(actual),json(expected));
const unlocked = () => model.unlock(model.initialState()).state;
const verify = state => {
  assert(model.conserved(state));
  assert(Number.isSafeInteger(state.walletCents) && state.walletCents >= 0);
  assert(Number.isSafeInteger(state.earnedInterestCents) && state.earnedInterestCents >= 0);
  assert(state.history.length <= 30);
  same(model.restore(state),state);
};

const locked = model.initialState();
assert(model.openDeposit(locked,'short',100).error);
same(locked,model.initialState());
let state = unlocked();
assert.equal(state.history.filter(event => event.kind === 'learning-unlock').length,1);
same(model.unlock(state).state,state);
assert.equal(model.unlock(state).changed,false);
for (const amount of ['',0,-1,0.5,NaN,Infinity,'201','abc']) {
  const result = model.openDeposit(state,'short',amount);
  assert(result.error);
  same(result.state,state);
}
assert(model.openDeposit(state,'missing',100).error);
same(model.preview(10000,'short'),{principalCents:10000,interestAtMaturityCents:200,maturityCents:10200,pendingInterestCents:0,closeNowCents:10000});
assert.equal(model.preview(10000,'long',3).pendingInterestCents,300);
assert.equal(model.preview(10000,'long',3).closeNowCents,10000);

state = model.openDeposit(state,'short',100).state;
verify(state);
assert.equal(state.walletCents,10000);
assert.equal(state.history.at(-1).kind,'deposit-transfer');
assert(model.openDeposit(state,'long',100).error);
const firstDepositId = state.activeDeposit.id;
state = model.advanceMonth(state).state;
state = model.advanceMonth(state).state;
assert.equal(model.preview(10000,'short',2).pendingInterestCents,133);
assert.equal(state.walletCents,10000);
const matured = model.advanceMonth(state);
state = matured.state;
assert.equal(state.activeDeposit,null);
assert.equal(state.walletCents,20200);
assert.equal(state.earnedInterestCents,200);
assert.equal(matured.settlement.interestCents,200);
same(state.history.slice(-2).map(event => event.kind),['maturity-return','interest-income']);
verify(state);
same(model.closeDeposit(state,firstDepositId).state,state);
same(model.advanceMonth(state).state,state);

state = model.openDeposit(state,'long',200).state;
const secondDepositId = state.activeDeposit.id;
for (let month=0;month<3;month++) state = model.advanceMonth(state).state;
assert.equal(model.preview(20000,'long',3).pendingInterestCents,600);
state = model.closeDeposit(state,secondDepositId).state;
assert.equal(state.walletCents,20200);
assert.equal(state.earnedInterestCents,200);
assert.equal(state.history.at(-1).kind,'early-close');
same(model.closeDeposit(state,secondDepositId).state,state);
verify(state);

state = model.openDeposit(state,'long',100).state;
for (let month=0;month<12;month++) {
  state = model.advanceMonth(state).state;
  verify(state);
}
assert.equal(state.walletCents,21400);
assert.equal(state.earnedInterestCents,1400);

for (let cycle=0;cycle<60;cycle++) {
  state = model.openDeposit(state,cycle%2 ? 'short' : 'long',cycle%3+1).state;
  const id = state.activeDeposit.id;
  state = model.advanceMonth(state).state;
  if (cycle%4 === 0) state = model.closeDeposit(state,id).state;
  while (state.activeDeposit) state = model.advanceMonth(state).state;
  verify(state);
}
assert.equal(state.history.length,30);
assert.equal(state.unlockRecorded,true);
assert.equal(model.unlock(state).changed,false);
for (const change of [{walletCents:-1},{walletCents:Infinity},{earnedInterestCents:NaN},{month:-1},{unlockRecorded:false},{nextEventId:1}]) {
  same(model.restore({...json(state),...change}),model.initialState());
}
const badEvent = json(state);
badEvent.history.at(-1).amountCents += 1;
same(model.restore(badEvent),model.initialState());
const active = model.openDeposit(state,'short',1).state;
const staleMaturity = json(active);
staleMaturity.month = staleMaturity.activeDeposit.openedMonth+3;
same(model.restore(staleMaturity),model.initialState());
const unknownPayload = {...json(active),html:'<img src=x onerror=alert(1)>'};
assert.equal(model.restore(unknownPayload).html,undefined);
console.log('PASS: deposit transfer, monthly accrual, both maturities, early closure, duplicate payout guards, canonical restore, 30-entry history and balance conservation.');
