/* Offline full-app acceptance of prototype financial tools. No browser or network. */
'use strict';
const assert=require('node:assert/strict');
const {makeHarness,courseRoute,stepLabel}=require('./test-harness.cjs');
const copy=value=>JSON.parse(JSON.stringify(value));
const fixture=patch=>({version:'module-buildings-city-v7',uiVersion:'city-financial-hub-v7',mainDone:0,prototypeAccess:false,prototypeDone:[],sideDone:{flags:0,pause:0,security:0},active:'money:0',selected:'money',window:0,view:'market',...patch});
const reports=[];
function check(name,run){run();reports.push(name);console.log('PASS '+name);}
function query(h,selector){const element=h.doc.querySelector(selector);assert(element,'Missing interface control '+selector);return element;}
function reveal(element){for(let node=element;node;node=node.parentNode)if(node.tagName==='details')node.open=true;return element;}
function click(h,selector){reveal(query(h,selector)).click();}
function nav(h,name){click(h,'[data-action="'+name+'"]');}
function tab(h,name){if(h.$('hub-secondary-dialog').open)click(h,'[data-hub-action="close-secondary"]');click(h,'[data-hub-tab="'+(name==='market'?'market':'money')+'"]');if(name==='goals')click(h,'[data-hub-action="open-goals"]');}
function start(patch={}){const h=makeHarness(fixture(patch));nav(h,'market');return h;}
function state(h){return copy(h.snap().hubSimulation);}
function model(h){return h.context.SaveQuestHubModel;}
function finances(h){const result=state(h);delete result.ui;delete result.prototypeToolsAccess;return result;}
function input(h,id,value){if(['hub-quantity','hub-side','hub-deposit-amount'].includes(id)){if(h.$('hub-new-order'))h.click('hub-new-order');else if(h.$('hub-edit-order'))h.click('hub-edit-order');}const element=h.$(id);assert(element,'Missing input '+id);element.value=String(value);element.dispatchEvent({type:'input'});return element;}
function toggle(h,on){const button=h.$('hub-prototype-tools');assert(button);assert.equal(button.dataset.hubAction,'toggle-prototype-tools');if(state(h).prototypeToolsAccess!==on)button.click();assert.equal(state(h).prototypeToolsAccess,on);assert.equal(button.getAttribute('aria-pressed'),String(on));return button;}
function detail(h,id){tab(h,'market');click(h,'[data-hub-asset="'+id+'"]');assert.equal(h.$('hub-asset-dialog').open,true);}
function close(h){h.$('hub-asset-dialog').close();}
function trade(h,id,quantity=1,side='buy'){detail(h,id);input(h,'hub-quantity',quantity);input(h,'hub-side',side);h.click('hub-preview');assert(h.$('hub-confirm'),'current trade can be reviewed');h.click('hub-confirm');close(h);}
function noFakeLearning(h){const s=h.snap(),world=state(h);assert.equal(s.mainDone,0);assert.deepEqual(s.prototypeDone,[]);assert.deepEqual(s.sideDone,{flags:0,pause:0,security:0});assert.equal(h.text('sqb-total-progress'),'0 / 18');assert.deepEqual(world.completedModules,[]);assert.deepEqual(world.awardedModules,[]);assert.equal(world.rewardsCents,0);assert.deepEqual(h.saved.modelContent.unlockedTools,[]);}

check('fresh 1,000-credit Hub opens financial tools without completing lessons or minting cash',()=>{
  const h=start(),before=finances(h),button=h.$('hub-prototype-tools');
  assert.equal(state(h).cashCents,100000);assert.equal(state(h).prototypeToolsAccess,false);assert.equal(button.textContent,'Unlock all tools · prototype');assert(button.closest('.hub-header'));assert.equal(h.doc.querySelectorAll('#hub-prototype-tools').length,1);
  button.focus();toggle(h,true);assert.equal(h.doc.activeElement,button);assert.equal(button.textContent,'Restore lesson-based access');assert.deepEqual(finances(h),before);noFakeLearning(h);
  toggle(h,false);assert.deepEqual(finances(h),before);noFakeLearning(h);
});

check('Profile lesson access remains separate from financial tool access',()=>{
  const h=start(),before=finances(h);h.click('sqb-profile-open');reveal(h.$('sqb-prototype-toggle')).click();h.click('sqb-profile-close');
  assert.equal(h.snap().prototypeAccess,true);assert.equal(state(h).prototypeToolsAccess,false);assert.deepEqual(finances(h),before);noFakeLearning(h);
  detail(h,'pixel');assert.equal(h.$('hub-preview'),null);assert.match(h.$('hub-detail').textContent,/Complete|lessons remain/);close(h);tab(h,'money');assert.equal(h.$('hub-add-goal'),null);assert.equal(h.$('hub-panel').querySelector('[data-hub-action="open-goals"]'),null);
});

check('all 21 implemented instruments transact from independent zero-progress fixtures',()=>{
  const catalog=Array.from(model(start()).catalog).filter(asset=>!asset.future);assert.equal(catalog.length,21);
  for(const asset of catalog){
    const h=start();toggle(h,true);detail(h,asset.id);
    const quote=model(h).orderQuote(state(h),asset.id),spread=quote?quote.askCents-quote.bidCents:0;
    if(asset.category==='deposits'){
      input(h,'hub-deposit-amount','50');h.click('hub-open-deposit');h.click('hub-confirm-deposit');assert.equal(state(h).deposits.length,1,asset.id);assert.equal(state(h).deposits[0].offerId,asset.id);assert.equal(state(h).deposits[0].principalCents,5000);assert.equal(state(h).cashCents,95000);
    }else{
      h.click('hub-preview');assert(h.$('hub-confirm'),asset.id+' is tradable');h.click('hub-confirm');assert.equal(state(h).holdings[asset.id].quantity,1,asset.id);assert.equal(state(h).cashCents,100000-quote.askCents);close(h);trade(h,asset.id,1,'sell');assert.equal(state(h).holdings[asset.id],undefined);assert.equal(state(h).cashCents,100000-spread);
    }
    assert.equal(model(h).metrics(state(h)).totalCents,100000-spread,asset.id+' charges exactly one spread on a round trip');assert.equal(model(h).metrics(state(h)).returnCents,spread?-spread:0);noFakeLearning(h);
  }
});

check('prototype goals reserve existing cash and purchase without an investment loss',()=>{
  const h=start();toggle(h,true);tab(h,'goals');input(h,'hub-goal-name','Headphones');input(h,'hub-goal-target','80');input(h,'hub-goal-deadline','5');h.click('hub-add-goal');
  const id=state(h).goals[0].id;input(h,'hub-reserve-'+id,'60');click(h,'[data-hub-action="reserve-goal"][data-goal="'+id+'"]');assert.equal(state(h).cashCents,100000);assert.equal(state(h).goals[0].reservedCents,6000);assert.equal(model(h).metrics(state(h)).availableCashCents,94000);
  click(h,'[data-hub-action="spend-goal"][data-goal="'+id+'"]');click(h,'[data-hub-action="confirm-spend"]');assert.equal(state(h).goals[0].spent,true);assert.equal(state(h).cashCents,92000);assert.equal(state(h).withdrawalsCents,8000);assert.equal(model(h).metrics(state(h)).returnCents,0);noFakeLearning(h);
});

check('access persists through reload and host echoes without resetting active time',()=>{
  const h=start();toggle(h,true);h.advanceTime(23000);nav(h,'market');const snapshot=copy(h.snap()),before=finances(h);
  h.restore(copy(snapshot));assert.equal(state(h).prototypeToolsAccess,true);assert.deepEqual(finances(h),before);assert.equal(h.$('hub-prototype-tools').getAttribute('aria-pressed'),'true');
  const restored=makeHarness(snapshot);nav(restored,'market');assert.equal(state(restored).prototypeToolsAccess,true);assert.deepEqual(finances(restored),before);restored.advanceTime(36500);assert.equal(state(restored).tick,0);restored.advanceTime(500);assert.equal(state(restored).tick,1);
  toggle(restored,false);const off=copy(restored.snap()),again=makeHarness(off);nav(again,'market');again.restore(copy(off));assert.equal(state(again).prototypeToolsAccess,false);assert.equal(again.$('hub-prototype-tools').getAttribute('aria-pressed'),'false');noFakeLearning(again);
});

check('disabling restores locks while preserving positions, deposits and goals',()=>{
  const h=start();toggle(h,true);trade(h,'pixel');detail(h,'short');input(h,'hub-deposit-amount','50');h.click('hub-open-deposit');h.click('hub-confirm-deposit');close(h);tab(h,'goals');input(h,'hub-goal-name','Trip');input(h,'hub-goal-target','30');h.click('hub-add-goal');const before=finances(h);
  toggle(h,false);assert.deepEqual(finances(h),before);assert.equal(h.$('hub-secondary-dialog').open,false);tab(h,'goals');assert.equal(!!h.$('hub-add-goal'),false);detail(h,'pixel');assert.equal(h.$('hub-preview'),null);close(h);
  const locked=state(h),denied=model(h).transact(locked,{kind:'sell',assetId:'pixel',quantity:1,expectedTick:locked.tick,expectedPriceCents:locked.prices.pixel});assert(denied.error);assert.deepEqual(copy(denied.state),copy(model(h).restore(locked)));
  toggle(h,true);trade(h,'pixel',1,'sell');assert.equal(state(h).holdings.pixel,undefined);assert.equal(state(h).cashCents,94990);assert.equal(state(h).deposits.length,1);assert.equal(state(h).goals.length,1);noFakeLearning(h);
});

check('current quotes and revocation still guard confirmation',()=>{
  const h=start();toggle(h,true);detail(h,'pixel');input(h,'hub-quantity','2');h.click('hub-preview');h.$('hub-confirm').focus();h.advanceTime(60000);assert.equal(h.doc.activeElement,h.$('hub-confirm'));
  h.click('hub-confirm');assert.equal(state(h).cashCents,100000);assert.equal(state(h).holdings.pixel,undefined);assert.match(h.$('hub-detail-notice').textContent,/quote|changed|review|confirm/i);h.click('hub-confirm');assert.equal(state(h).holdings.pixel.quantity,2);assert.equal(state(h).cashCents,89770);
  input(h,'hub-quantity','1');h.click('hub-preview');const oldConfirmation=h.$('hub-confirm'),before=finances(h);toggle(h,false);assert.equal(h.$('hub-asset-dialog').open,false);oldConfirmation.click();assert.deepEqual(finances(h),before);assert.equal(state(h).holdings.pixel.quantity,2);
});

check('future instruments remain unsupported and no time controls return',()=>{
  const h=start();toggle(h,true);tab(h,'market');
  for(const asset of Array.from(model(h).catalog).filter(asset=>asset.future)){
    assert.equal(h.doc.querySelector('[data-hub-asset="'+asset.id+'"]'),null);const before=state(h),result=model(h).transact(before,{kind:'buy',assetId:asset.id,quantity:1,expectedTick:before.tick,expectedPriceCents:0});assert(result.error,asset.id+' remains unsupported');assert.deepEqual(copy(result.state),copy(model(h).restore(before)));
  }
  for(const id of ['hub-pause','hub-countdown','hub-tick','hub-event-countdown','hub-next-tick'])assert.equal(h.$(id),null,id);assert.equal(h.doc.querySelectorAll('[data-hub-speed]').length,0);assert.equal(h.doc.querySelector('[data-hub-action="next-tick"]'),null);
  h.advanceTime(59500);assert.equal(state(h).tick,0);h.advanceTime(500);assert.equal(state(h).tick,1);noFakeLearning(h);
});

function finishLastDebtLesson(h){
  nav(h,'city');h.enter('debt');h.$('sqb-window-selectors').children[2].click();h.click('sqb-lesson-action');assert.equal(h.$('sq3-dialog').open,true);
  for(const step of courseRoute(h.$('sq3-dialog'))){assert.equal(h.text('sq3-step'),stepLabel(h.$('sq3-dialog'),step));if(step===1)click(h,'[data-debt-answer="1"]');if(step===3)click(h,'[data-debt-answer="0"]');assert.equal(h.$('sq3-next').disabled,false);h.click('sq3-next');}
}
check('real module completion still awards 20 once with prototype financial access',()=>{
  const h=start({mainDone:8,active:'debt:2',selected:'debt',window:2});toggle(h,true);assert.equal(state(h).cashCents,100000);assert.equal(state(h).rewardsCents,0);finishLastDebtLesson(h);
  assert.equal(h.snap().mainDone,9);assert.equal(state(h).prototypeToolsAccess,true);assert.equal(state(h).cashCents,102000);assert.equal(state(h).rewardsCents,2000);assert.equal(model(h).metrics(state(h)).returnCents,0);
  nav(h,'city');h.enter('debt');h.$('sqb-window-selectors').children[2].click();h.click('sqb-lesson-action');assert.equal(h.text('sq3-step'),'COMPLETED · TAKEAWAY');h.click('sq3-next');assert.equal(state(h).cashCents,102000);
  const rewind={...copy(h.snap()),mainDone:8,active:'debt:2',selected:'debt',window:2,view:'building'};h.restore(rewind);finishLastDebtLesson(h);assert.equal(state(h).cashCents,102000);assert.equal(state(h).rewardsCents,2000);assert.equal(state(h).history.filter(item=>item.kind==='reward'&&item.assetId==='debt').length,1);
});

console.log('Prototype financial tools: '+reports.length+' groups passed.');
