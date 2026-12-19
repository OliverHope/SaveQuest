/* Offline acceptance tests for the v7 prototype-access switch. No app implementation is mocked. */
'use strict';
const assert=require('node:assert/strict');
const {makeHarness,courseRoute,stepLabel}=require('./test-harness.cjs');
const VERSION='module-buildings-city-v7',UI='city-financial-hub-v15';
const fixture=patch=>({version:VERSION,uiVersion:UI,mainDone:0,sideDone:{flags:0,pause:0,security:0},prototypeAccess:false,prototypeDone:[],active:'money:0',selected:'money',window:0,view:'city',...patch});
const plain=x=>JSON.parse(JSON.stringify(x));
const finance=h=>{const state=plain(h.snap().hubSimulation);delete state.ui;return JSON.stringify(state);};
const dialogs=h=>h.doc.querySelectorAll('dialog').filter(d=>d.open);
const progress=(h,n)=>assert.equal(h.text('sqb-total-progress'),n+' / 18');
const reports=[];
function reveal(element){for(let node=element;node;node=node.parentNode)if(node.tagName==='details'&&!node.open){node.open=true;node.setAttribute('open','');node.dispatchEvent({type:'toggle',bubbles:false});}return element;}
function clickId(h,id){if(id==='sqb-prototype-toggle'&&!h.$('sqb-profile-dialog').open)h.click('sqb-profile-open');reveal(h.$(id)).click();if(id==='sqb-prototype-toggle'&&h.$('sqb-profile-dialog').open)h.click('sqb-profile-close');}
function check(label,run){run();reports.push(label);console.log('PASS '+label);}
function snapshot(h){if(!h.saved)h.enter('money');return plain(h.snap());}
function assertNoEarnedCash(h,rewardCents=0){const s=h.snap().hubSimulation;assert.equal(s.cashCents,100000+rewardCents);assert.equal(s.rewardsCents,rewardCents);assert.equal(s.income.interestCents+s.income.couponCents+s.income.dividendCents,0);assert.equal(h.context.SaveQuestHubModel.metrics(s).returnCents,0);assert(!('bankSimulation'in h.snap()));assert(!('marketSimulation'in h.snap()));}
const prefixes={money:'sqm',bank:'sqk',debt:'sq3',business:'sq4',portfolio:'sq5'};
function select(h,id,index){h.enter(id);const controls=h.$('sqb-window-selectors').children;assert(controls[index],id+' lesson exists');assert.equal(controls[index].disabled,false,id+':'+index+' is available');controls[index].click();}
function open(h,id,index){select(h,id,index);h.click('sqb-lesson-action');assert.equal(dialogs(h).length,1,'only one lesson may be open');if(prefixes[id])assert.equal(h.$(prefixes[id]+'-dialog').open,true);return dialogs(h)[0];}
function closeAll(h){for(const dialog of dialogs(h))dialog.close();}
const equityRights={'0:0':0,'0:3':1,'0:4':1,'1:2':1,'1:4':1,'2:2':1,'2:3':0,'2:4':0};
function finishEquity(h,index){
  open(h,'business',index);
  for(const step of courseRoute(h.$('sq4-dialog'))){
    assert.equal(h.text('sq4-step'),stepLabel(h.$('sq4-dialog'),step));
    const answer=equityRights[index+':'+step];
    if(answer!==undefined){const button=h.$('sq4-body').querySelector('[data-equity-answer="'+answer+'"]');assert(button);button.click();}
    if(index===1&&step===3){h.$('sq4-price').value='45';h.$('sq4-price').dispatchEvent({type:'change'});}
    assert.equal(h.$('sq4-next').disabled,false);h.click('sq4-next');
  }
  assert.equal(h.$('sq4-dialog').open,false);
}
const h=makeHarness();snapshot(h);
check('Russian switch opens access without progress, cash or financial-tool rewards',()=>{
  const toggle=h.$('sqb-prototype-toggle');assert(toggle,'prototype switch exists');
  assert.equal(toggle.textContent.trim(),'Unlock all lessons · prototype');assert.equal(h.doc.querySelector('.sqb-header #sqb-prototype-toggle'),null);assert.equal(toggle.closest('#sqb-profile-dialog'),h.$('sqb-profile-dialog'));assert.equal(toggle.closest('details').querySelector('summary').textContent,'Prototype settings');h.click('sqb-profile-open');assert.equal(h.$('sqb-profile-checklists').children.length,0);assert.equal(h.$('sqb-profile-checklist-title').hidden,true);h.click('sqb-profile-close');
  const before=finance(h);clickId(h,'sqb-prototype-toggle');
  assert.equal(h.snap().prototypeAccess,true);assert.equal(h.snap().mainDone,0);assert.deepEqual(plain(h.snap().prototypeDone),[]);assert.deepEqual(plain(h.snap().sideDone),{flags:0,pause:0,security:0});assert.equal(finance(h),before);progress(h,0);assert.deepEqual(plain(h.saved.modelContent.unlockedTools),[]);assertNoEarnedCash(h);
});
check('all 18 lessons become selectable, with one optional lesson per safety building',()=>{
  for(const id of ['money','bank','debt','business','portfolio','flags','pause','security']){
    h.enter(id);const controls=h.$('sqb-window-selectors').children;assert.equal(controls.length,['flags','pause','security'].includes(id)?1:3);
    for(const control of controls)assert.equal(control.disabled,false,id+' access is open');
    if(['bank','debt','business','portfolio'].includes(id)){assert.equal(h.$('sqb-open-deposit').hidden,true);assert.equal(h.$('sqb-open-market-tool').hidden,true,'access is not a tool unlock');}
  }
  assert.equal(h.snap().mainDone,0);progress(h,0);assertNoEarnedCash(h);
});
check('future lesson starts through its real controller and closes when access is revoked',()=>{
  const before=finance(h);open(h,'business',1);assert.equal(h.snap().active,'business:1');assert.equal(h.text('sq4-step'),stepLabel(h.$('sq4-dialog'),0));h.click('sq4-next');assert.equal(h.text('sq4-step'),stepLabel(h.$('sq4-dialog'),2));
  clickId(h,'sqb-prototype-toggle');assert.equal(h.snap().prototypeAccess,false);assert.equal(h.snap().active,'money:0');assert.equal(dialogs(h).length,0);assert.equal(finance(h),before);assert.equal(h.snap().mainDone,0);progress(h,0);
  h.enter('business');for(const control of h.$('sqb-window-selectors').children)assert.equal(control.disabled,true);assert.equal(h.$('sqb-lesson-action').hidden,true);h.click('sqb-lesson-action');assert.equal(dialogs(h).length,0);
});
check('access preference persists across reload and is independent of financial balances',()=>{
  clickId(h,'sqb-prototype-toggle');const saved=plain(h.snap()),restored=makeHarness(saved);snapshot(restored);assert.equal(restored.snap().prototypeAccess,true);assert.equal(restored.snap().mainDone,0);assert.equal(finance(restored),finance(h));
  restored.enter('portfolio');assert.equal(restored.$('sqb-window-selectors').children[2].disabled,false);clickId(restored,'sqb-prototype-toggle');assert.equal(restored.snap().prototypeAccess,false);assert.equal(restored.snap().mainDone,0);assertNoEarnedCash(restored);
});
const o=makeHarness(fixture({mainDone:9,active:'business:0',selected:'business'}));snapshot(o);
check('completing a future lesson records its canonical key without advancing the prefix',()=>{
  const before=finance(o);clickId(o,'sqb-prototype-toggle');finishEquity(o,2);
  assert.equal(o.snap().mainDone,9);assert.deepEqual(plain(o.snap().prototypeDone),['business:2']);progress(o,10);assert.equal(finance(o),before);assert.equal(o.saved.modelContent.unlockedTools.includes('Shares'),false);assert.equal(dialogs(o).length,0,'one completed lesson must not open the shares tool');
  o.enter('business');assert.equal(o.$('sqb-open-market-tool').hidden,true);assert.equal(o.$('sqb-window-selectors').children.filter(button=>/completed/i.test(button.getAttribute('aria-label'))).length,1);
});
check('an out-of-order completion survives reload and offers a read-only summary',()=>{
  const saved=plain(o.snap()),restored=makeHarness(saved);snapshot(restored);assert.deepEqual(plain(restored.snap().prototypeDone),['business:2']);progress(restored,10);
  open(restored,'business',2);assert.equal(restored.text('sq4-step'),'COMPLETED · TAKEAWAY');assert.equal(restored.$('sq4-body').querySelectorAll('[data-equity-answer]').length,0);const before=finance(restored),done=restored.snap().mainDone;restored.click('sq4-next');assert.equal(restored.snap().mainDone,done);assert.deepEqual(plain(restored.snap().prototypeDone),['business:2']);assert.equal(finance(restored),before);assert.equal(dialogs(restored).length,0);
});
check('finishing an earlier lesson advances only to the first gap',()=>{
  finishEquity(o,0);assert.equal(o.snap().mainDone,10);assert.deepEqual(plain(o.snap().prototypeDone),['business:2']);progress(o,11);assert.equal(o.saved.modelContent.unlockedTools.includes('Shares'),false);assertNoEarnedCash(o);
});
check('strict mode preserves future reviews while closing an incomplete future session',()=>{
  open(o,'portfolio',1);o.click('sq5-next');assert.equal(o.text('sq5-step'),stepLabel(o.$('sq5-dialog'),2));assert.equal(o.snap().active,'portfolio:1');clickId(o,'sqb-prototype-toggle');assert.equal(o.snap().prototypeAccess,false);assert.equal(dialogs(o).length,0);assert.equal(o.snap().active,'business:1');
  o.enter('portfolio');assert.equal(o.$('sqb-lesson-action').hidden,true);o.click('sqb-lesson-action');assert.equal(dialogs(o).length,0);
  open(o,'business',2);assert.equal(o.text('sq4-step'),'COMPLETED · TAKEAWAY');const before=plain(o.snap());o.click('sq4-next');assert.deepEqual(plain(o.snap()),before);assertNoEarnedCash(o);
});
check('closing the gap collapses completed future keys and awards its one 20-credit learning reward',()=>{
  finishEquity(o,1);assert.equal(o.snap().mainDone,12);assert.deepEqual(plain(o.snap().prototypeDone),[]);progress(o,12);assert(o.saved.modelContent.unlockedTools.includes('Shares'));assert.equal(o.saved.modelContent.unlockedTools.includes('Funds & allocation view'),false);assertNoEarnedCash(o,2000);const reward=h.context.SaveQuestHubModel.metrics(o.snap().hubSimulation);assert.equal(reward.returnCents,0);assert.equal(o.snap().hubSimulation.history.filter(e=>e.kind==='reward'&&e.assetId==='business').length,1);closeAll(o);
  o.enter('business');assert.equal(o.$('sqb-open-market-tool').hidden,false);o.enter('portfolio');assert.equal(o.$('sqb-window-selectors').children[0].disabled,false);assert.equal(o.$('sqb-window-selectors').children[1].disabled,true);
});
check('host restore can revoke prototype access and close a future course without progress',()=>{
  clickId(o,'sqb-prototype-toggle');open(o,'portfolio',2);const saved=plain(o.snap());o.restore({...saved,prototypeAccess:false,active:'portfolio:2'});assert.equal(dialogs(o).length,0);o.enter('portfolio');assert.equal(o.snap().active,'portfolio:0');assert.equal(o.$('sqb-window-selectors').children[2].disabled,true);progress(o,12);assertNoEarnedCash(o,2000);
});
check('restored completion keys are canonical, unique and exclude invalid or prefix entries',()=>{
  const restored=makeHarness(fixture({mainDone:2,prototypeAccess:true,prototypeDone:['money:0','business:1','business:1','business:02','not-a-module:0','debt:9'],active:'money:2'}));snapshot(restored);const keys=plain(restored.snap().prototypeDone);assert.equal(keys.filter(k=>k==='business:1').length,1);assert.equal(keys.includes('money:0'),false);assert.equal(new Set(keys).size,keys.length);for(const key of keys)assert.match(key,/^(money|bank|debt|business|portfolio):[0-2]$/);assertNoEarnedCash(restored);
});
check('v5 migration preserves main completion and resets the replaced safety curriculum',()=>{
  const migrated=makeHarness({version:'module-buildings-city-v5',uiVersion:'city-five-modules-v5',mainDone:12,sideDone:{flags:2,pause:1,security:2},active:'portfolio:0',selected:'portfolio',window:0,view:'building'});snapshot(migrated);assert.equal(migrated.snap().version,VERSION);assert.equal(migrated.snap().uiVersion,'city-financial-hub-v15');assert.equal(migrated.snap().mainDone,12);assert.deepEqual(plain(migrated.snap().sideDone),{flags:0,pause:0,security:0});assert.equal(migrated.snap().prototypeAccess,false);assert.deepEqual(plain(migrated.snap().prototypeDone),[]);progress(migrated,12);assertNoEarnedCash(migrated);
});
check('profile button opens the profile and completed safety lessons retain read-only summaries',()=>{
  const side=makeHarness(fixture({sideDone:{flags:1,pause:1,security:1}}));snapshot(side);const profile=side.$('sqb-profile-open');assert(profile,'profile button exists');profile.click();assert.equal(dialogs(side).length,1);assert.match(dialogs(side)[0].textContent,/profile|checklist/i);closeAll(side);
  for(const id of ['flags','pause','security']){const before=finance(side),done=side.snap().mainDone;const dialog=open(side,id,0);assert.equal(side.text('sqs-step'),'COMPLETED · SAVED CHECKLIST');assert.equal(side.$('sqs-next').textContent,'Back to the building');assert.equal(dialog.querySelectorAll('[data-safety-answer]').length,0);assert.equal(dialog.querySelectorAll('input').length,0);dialog.close();assert.equal(side.snap().mainDone,done);assert.equal(finance(side),before);assert.equal(side.snap().sideDone[id],1);}progress(side,3);
});
check('a genuinely completed future building unlocks its own working tool without completing earlier buildings',()=>{
  const future=makeHarness(fixture({prototypeAccess:true}));snapshot(future);
  finishEquity(future,1);finishEquity(future,0);finishEquity(future,2);
  assert.equal(future.snap().mainDone,0);assert.deepEqual(new Set(plain(future.snap().prototypeDone)),new Set(['business:0','business:1','business:2']));progress(future,3);assert.deepEqual(plain(future.saved.modelContent.unlockedTools),['Shares']);assertNoEarnedCash(future,2000);
  closeAll(future);future.enter('business');assert.equal(future.$('sqb-open-market-tool').hidden,false);future.click('sqb-open-market-tool');assert.equal(future.$('hub-asset-dialog').open,true);assert.match(future.$('hub-asset-dialog').textContent,/Pixel Studio/);future.$('hub-quantity').value='1';future.$('hub-quantity').dispatchEvent({type:'change'});future.click('hub-preview');assert.equal(future.snap().hubSimulation.cashCents,102000);future.click('hub-confirm');assert.equal(future.snap().hubSimulation.cashCents,96995);assert.equal(future.snap().hubSimulation.holdings.pixel.costCents,5005);assert.equal(future.snap().hubSimulation.rewardsCents,2000);assert.equal(future.context.SaveQuestHubModel.metrics(future.snap().hubSimulation).returnCents,-5);assert.equal(future.snap().mainDone,0);assert.deepEqual(plain(future.saved.modelContent.unlockedTools),['Shares']);closeAll(future);
});
check('an identical host-state echo keeps an active lesson open in strict and prototype access',()=>{
  for(const prototypeAccess of [false,true]){
    const echo=makeHarness(fixture({mainDone:6,active:'debt:0',selected:'debt',prototypeAccess}));
    const dialog=open(echo,'debt',0);echo.click('sq3-next');assert.equal(echo.text('sq3-step'),stepLabel(echo.$('sq3-dialog'),2));
    echo.restore(plain(echo.snap()));assert.equal(dialog.open,true);assert.equal(echo.text('sq3-step'),stepLabel(echo.$('sq3-dialog'),2));dialog.close();
  }
});
console.log('PASS '+reports.length+' prototype access groups: 18 lessons; no artificial progress/cash/tools; real out-of-order completion; contiguous collapse; persist/reload; strict revocation; one active dialog; v5 migration; profile and safety summaries.');
