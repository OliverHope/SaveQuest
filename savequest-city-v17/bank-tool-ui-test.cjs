'use strict';
/* Isolated legacy controller coverage for v6 migration fixtures. The current
   production harness intentionally loads only the unified Financial Hub. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {E,parse}=require('./test-harness.cjs'),doc=new E('document');parse('<dialog id="sqd-dialog"></dialog>',doc);doc.createElement=tag=>new E(tag);
const context=vm.createContext({document:doc});vm.runInContext(fs.readFileSync(path.join(__dirname,'bank-tool.js'),'utf8'),context);
let unlocked=true,storedSnapshot=null;const tool=context.createBankDepositTool(doc,{isUnlocked:()=>unlocked,onChange(){storedSnapshot={bankSimulation:tool.getState()};}});
const h={$:id=>doc.querySelector('#'+id),text:id=>doc.querySelector('#'+id).textContent,snap:()=>storedSnapshot,restore(snapshot){if(snapshot.mainDone===3)unlocked=false;tool.restore(snapshot.bankSimulation);}};
const action=name=>h.$('sqd-dialog').querySelector('[data-sqd-action="'+name+'"]').click();
tool.open();
assert.equal(h.$('sqd-dialog').open,true);assert.equal(h.text('sqd-wallet'),'200');assert.equal(h.text('sqd-maturity'),'102');
action('open');assert.equal(h.text('sqd-wallet'),'100');assert.equal(h.snap().bankSimulation.activeDeposit.principalCents,10000);
action('advance');assert.equal(h.text('sqd-pending'),'0.67');assert.equal(h.text('sqd-close-now'),'100');
action('review-close');assert.equal(h.$('sqd-close-review').hidden,false);
action('cancel-close');assert.equal(h.$('sqd-close-review').hidden,true);
action('review-close');action('confirm-close');assert.equal(h.text('sqd-wallet'),'200');assert.equal(h.text('sqd-interest-paid'),'0');
action('confirm-close');assert.equal(h.text('sqd-wallet'),'200');
action('open');action('advance');action('advance');action('advance');
assert.equal(h.text('sqd-wallet'),'202');assert.equal(h.text('sqd-interest-paid'),'2');assert.equal(h.snap().bankSimulation.activeDeposit,null);
action('advance');assert.equal(h.text('sqd-wallet'),'202');
assert.equal(h.snap().bankSimulation.history.filter(event=>event.kind==='interest-income').length,1);
const saved=JSON.parse(JSON.stringify(h.snap())),notice=h.text('sqd-notice');
h.restore(saved);assert.equal(h.text('sqd-notice'),notice,'normalizing a saved-state echo must preserve the payout notice');
h.restore({...saved,mainDone:3,active:'bank:0'});assert.equal(h.$('sqd-dialog').open,false,'revoking deposit access closes its dialog');
console.log('PASS legacy deposit UI fixture: transfer, month accrual, close review/cancel, early refund, maturity payout, duplicate guards, host echo and revoked access.');
