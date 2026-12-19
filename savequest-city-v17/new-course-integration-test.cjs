/* Offline full-app integration: Modules 3–5, lesson order, rewards and tool opening. */
'use strict';
const assert = require('node:assert/strict');
const {makeHarness,courseRoute,stepLabel} = require('./test-harness.cjs');
const fixture = patch => ({version:'module-buildings-city-v7',uiVersion:'city-financial-hub-v15',mainDone:6,sideDone:{flags:0,pause:0,security:0},active:'debt:0',selected:'debt',window:0,view:'city',...patch});
const modules = {debt:{prefix:'sq3',answer:'debt',rights:{'0:2':[1],'0:3':[2],'0:4':[0,1],'1:3':[0],'1:4':[1],'2:1':[1],'2:3':[0]},tool:/bond/i},business:{prefix:'sq4',answer:'equity',rights:{'0:0':[0],'0:3':[1],'0:4':[1],'1:2':[1],'1:4':[1],'2:2':[1],'2:3':[0],'2:4':[0,1]},tool:/share|compan/i},portfolio:{prefix:'sq5',answer:'portfolio',rights:{'0:2':[1],'0:4':[0],'1:2':[0],'2:1':[1],'2:3':[0]},tool:/portfolio/i}};
const reports=[];
function check(label, run){run();reports.push(label);console.log('PASS '+label);}
const hub=h=>h.snap().hubSimulation;
const learningSnapshot=h=>{const s=JSON.parse(JSON.stringify(h.snap()));delete s.lessonSessions;return JSON.stringify(s);};
const openDialogs=h=>h.doc.querySelectorAll('dialog').filter(dialog=>dialog.open);
function openLesson(h,id,index){
  h.enter(id); const selectors=h.$('sqb-window-selectors').children;
  assert.equal(selectors[index].disabled,false,'lesson '+id+':'+index+' is available');selectors[index].click();
  h.click('sqb-lesson-action');assert.equal(h.$(modules[id].prefix+'-dialog').open,true);
  assert.equal(h.$('sqb-lesson-dialog'),null,'generic dialog was removed');
}
function answer(h,id,index,good){const c=modules[id],p=c.prefix;
  const button=h.$(p+'-body').querySelector('[data-'+c.answer+'-answer="'+index+'"]');assert(button,'answer exists');
  const before=learningSnapshot(h);button.click();
  assert.equal(h.$(p+'-next').disabled,!good);assert.equal(h.$(p+'-feedback').dataset.tone,good?'good':'retry');assert(h.text(p+'-feedback').length>20);
  assert.equal(learningSnapshot(h),before,'answers cannot mutate completed learning or money');
}
function setPlan(h,rows,risk=false){
  const body=h.$('sq5-body');
  rows.forEach((row,index)=>{for(const [field,value] of [['amount',row[0]],['destination',row[1]]]){const input=body.querySelector('[data-portfolio-'+field+'="'+index+'"]');input.value=String(value);input.dispatchEvent({type:'change'});}});
  const acknowledgement=body.querySelector('[data-portfolio-risk]');acknowledgement.checked=risk;acknowledgement.dispatchEvent({type:'change'});
  body.querySelector('[data-portfolio-check]').click();
}
function assertShutter(button,index){const svg=button.querySelector('svg');assert(svg);assert.equal(svg.getAttribute('viewBox'),'0 0 64 64');assert.equal(button.querySelectorAll('svg').length,1);assert.equal(button.disabled,true);assert.match(button.getAttribute('aria-label'),new RegExp('Lesson '+(index+1)+'.*locked','i'));assert.equal(button.querySelector('[data-window-status]').dataset.windowStatus,'locked');assert.equal(svg.querySelectorAll('text,image').length,0,'locked icon cannot expose lesson contents');const lock=svg.querySelector('rect');assert(lock);assert.equal(lock.getAttribute('width'),'26');assert.equal(lock.getAttribute('height'),'23');}
const h=makeHarness(fixture());h.enter('debt');
check('future lesson windows and whole future buildings stay locked',()=>{
  assert.equal(h.snap().mainDone,6);h.progress(6);
  assert.equal(h.$('sqb-window-selectors').children[0].disabled,false);
  for(const index of [1,2]){const button=h.$('sqb-window-selectors').children[index];assert.equal(button.disabled,true);assertShutter(button,index);button.click();assert.equal(h.snap().window,0);}
  h.enter('business');for(const button of h.$('sqb-window-selectors').children)assert.equal(button.disabled,true);assert.equal(h.$('sqb-lesson-action').hidden,true);
  h.enter('portfolio');assert.equal(h.$('sqb-lesson-action').hidden,true);h.enter('debt');
});
check('incomplete course resumes after side quest pause without advancing the main route',()=>{
  openLesson(h,'debt',0);h.click('sq3-next');assert.equal(h.text('sq3-step'),stepLabel(h.$('sq3-dialog'),2));h.click('sq3-close');
  h.enter('flags');h.click('sqb-lesson-action');assert.equal(h.snap().active,'flags:0');assert.equal(h.snap().mainDone,6);h.click('sqs-close');
  h.enter('debt');assert.match(h.text('sqb-lesson-action'),/Continue lesson/);h.click('sqb-lesson-action');assert.equal(h.snap().active,'debt:0');assert.equal(h.text('sq3-step'),stepLabel(h.$('sq3-dialog'),2));h.click('sq3-back');assert.equal(h.text('sq3-step'),stepLabel(h.$('sq3-dialog'),0));h.click('sq3-close');h.progress(6);
});
const seen=Object.fromEntries(Object.keys(modules).map(id=>[id,[new Set(),new Set(),new Set()]]));
for(const [id,config] of Object.entries(modules))for(let lesson=0;lesson<3;lesson++) {
  check(id+' lesson '+(lesson+1)+': all route screens and all answer branches',()=>{
    const before=h.snap().mainDone,cashBefore=hub(h).cashCents,rewardBefore=hub(h).rewardsCents;openLesson(h,id,lesson);
    for(const step of courseRoute(h.$(config.prefix+'-dialog'))) {
      const p=config.prefix;assert.equal(h.text(p+'-step'),stepLabel(h.$(p+'-dialog'),step));seen[id][lesson].add(step);
      assert.equal(h.$(p+'-dialog').open,true);assert.match(h.text(p+'-meta'),new RegExp('Lesson '+(lesson+1),'i'));
      const art=h.$(p+'-art').querySelector('svg');assert.equal(h.$(p+'-art').hidden,step!==0);if(step===0){assert(art);assert.equal(art.getAttribute('viewBox'),'0 0 960 540');}else assert.equal(art,null);
      const rights=config.rights[lesson+':'+step],answers=h.$(p+'-body').querySelectorAll('[data-'+config.answer+'-answer]');
      if(rights) {
        assert(answers.length>0);assert.equal(h.$(p+'-next').disabled,true);
        for(let option=0;option<answers.length;option++)if(!rights.includes(option))answer(h,id,option,false);
        for(const option of rights)answer(h,id,option,true);
      } else if(id==='business'&&lesson===1&&step===3) {
        assert.equal(h.$(p+'-next').disabled,true);const input=h.$('sq4-price');assert(input);input.value='45';input.dispatchEvent({type:'change'});
        assert.equal(h.$(p+'-next').disabled,false);assert.match(h.text(p+'-body'),/90/);assert.match(h.text(p+'-body'),/−10/);assert.match(h.text(p+'-body'),/No sale has occurred/);
      } else if(id==='portfolio'&&lesson===1&&step===3) {
        assert.equal(h.$(p+'-next').disabled,true);
        setPlan(h,[[100,'cash'],[80,'deposit'],[60,'fund']],true);assert.equal(h.$(p+'-next').disabled,true);assert.match(h.text(p+'-feedback'),/more money/);
        setPlan(h,[[60,'fund'],[80,'deposit'],[60,'fund']],true);assert.equal(h.$(p+'-next').disabled,true);assert.match(h.text(p+'-feedback'),/one week/);
        setPlan(h,[[60,'cash'],[80,'fund'],[60,'cash']]);assert.equal(h.$(p+'-next').disabled,true);assert.match(h.text(p+'-feedback'),/six months/);
        setPlan(h,[[60,'cash'],[80,'deposit'],[60,'fund']],false);assert.equal(h.$(p+'-next').disabled,true);assert.match(h.text(p+'-feedback'),/Confirm/);
        setPlan(h,[[60,'cash'],[80,'deposit'],[60,'fund']],true);assert.equal(h.$(p+'-next').disabled,false);
        setPlan(h,[[60,'cash'],[80,'cash'],[60,'cash']],false);assert.equal(h.$(p+'-next').disabled,false,'using no fund is valid');
        setPlan(h,[[60,'cash'],[80,'deposit'],[60,'deposit']],false);assert.equal(h.$(p+'-next').disabled,false,'all long-term tools optional');
      }
      assert.equal(h.snap().mainDone,before,'screen and practice cannot award completion');
      assert.equal(hub(h).cashCents,cashBefore,'lesson practice cannot spend city funds');assert.equal(hub(h).rewardsCents,rewardBefore,'practice is not a module reward');
      assert.equal(h.$(p+'-next').disabled,false);h.click(p+'-next');
    }
    assert.equal(h.snap().mainDone,before+1);h.progress(before+1);assert.equal(h.$(config.prefix+'-dialog').open,false);
    if(lesson===2){
      assert.equal(h.$('sqb-market-view').hidden,false,'completed module opens the unified Financial Hub');
      assert.equal(openDialogs(h).length,1,'one instrument desk is open');assert.equal(h.$('hub-asset-dialog').open,true);assert.match(h.$('hub-asset-dialog').textContent,id==='debt'?/Government Bond/:id==='business'?/Pixel Studio/:/Global Market ETF/);
      assert(h.$('hub-preview'),'newly unlocked instrument has a real trade form');h.click('hub-preview');assert(h.$('hub-confirm'),'current-price transaction is available for confirmation');h.$('hub-asset-dialog').close();
      assert.equal(hub(h).cashCents,cashBefore+2000,'exactly 20 learning credits for a new completed main module');assert.equal(hub(h).rewardsCents,rewardBefore+2000);assert.equal(hub(h).history.filter(e=>e.kind==='reward'&&e.assetId===id).length,1);assert.equal(h.context.SaveQuestHubModel.metrics(hub(h)).returnCents,0,'learning credits are outside investment return');
    } else {assert.equal(openDialogs(h).length,0,'earlier lessons do not open financial tools');assert.equal(hub(h).cashCents,cashBefore);assert.equal(hub(h).rewardsCents,rewardBefore);}
  });
  if(lesson===2)check(id+' completion unlocks only the next main building',()=>{
    h.enter(id);assert.equal(h.$('sqb-open-market-tool').hidden,false);const nextId=id==='debt'?'business':id==='business'?'portfolio':null;
    if(nextId){h.enter(nextId);assert.equal(h.$('sqb-window-selectors').children[0].disabled,false);assert.equal(h.$('sqb-window-selectors').children[1].disabled,true);assert.equal(h.snap().active,nextId+':0');}
  });
}
check('every new lesson route screen was visited, ending at 15 of 18',()=>{
  for(const [id,sets]of Object.entries(seen))for(let index=0;index<3;index++)assert.equal(sets[index].size,require('node:vm').runInContext('SaveQuestCourseRoutes',h.context)[id][index].length);assert.equal(h.snap().mainDone,15);h.progress(15);assert.equal(h.snap().active,'flags:0');
  assert.deepEqual(h.saved.modelContent.unlockedTools,['Savings goal','Deposits','Bonds','Shares','Funds & allocation view']);assert.equal(hub(h).cashCents,106000);assert.equal(hub(h).rewardsCents,6000);assert(!('bankSimulation'in h.snap()));assert(!('marketSimulation'in h.snap()));
});
check('all nine completed lessons are read-only and cannot reward or reopen a tool',()=>{
  for(const [id,config]of Object.entries(modules))for(let lesson=0;lesson<3;lesson++){
    openLesson(h,id,lesson);const before=JSON.stringify(h.snap());const p=config.prefix;
    assert.equal(h.text(p+'-step'),'COMPLETED · TAKEAWAY');assert.equal(h.$(p+'-back').hidden,true);
    assert.equal(h.$(p+'-body').querySelectorAll('[data-'+config.answer+'-answer]').length,0);
    assert.equal(h.$(p+'-body').querySelectorAll('input').length,0);h.click(p+'-next');assert.equal(openDialogs(h).length,0);
    assert.equal(JSON.stringify(h.snap()),before);assert.equal(h.snap().mainDone,15);h.progress(15);
  }
});
check('restored future cursors normalize to the first actual lesson; shutters persist',()=>{
  const restored=makeHarness(fixture({active:'portfolio:2',selected:'debt',window:2,view:'building'}));restored.enter('debt');assert.equal(restored.snap().active,'debt:0');assert.equal(restored.snap().window,0);
  assertShutter(restored.$('sqb-window-selectors').children[2],2);assert.equal(restored.$('sqb-window-selectors').children[2].disabled,true);
  restored.restore(fixture({active:'business:2',selected:'debt',window:2,view:'building'}));assert.equal(restored.$('sqb-window-selectors').children[0].getAttribute('aria-pressed'),'true');assert.equal(restored.snap().window,0);
  restored.enter('portfolio');assert.equal(restored.$('sqb-lesson-action').hidden,true);for(const index of [0,1,2])assertShutter(restored.$('sqb-window-selectors').children[index],index);
});
check('a host restore changing the active lesson closes an incomplete course',()=>{
  const restored=makeHarness(fixture());openLesson(restored,'debt',0);restored.click('sq3-next');
  restored.restore(fixture({mainDone:7,active:'debt:1',selected:'debt',window:1,view:'building'}));assert.equal(restored.$('sq3-dialog').open,false);assert.equal(restored.$('sqb-window-selectors').children[1].getAttribute('aria-pressed'),'true');
  restored.click('sqb-lesson-action');assert.equal(restored.text('sq3-step'),stepLabel(restored.$('sq3-dialog'),0));assert.match(restored.text('sq3-meta'),/Lesson 2/i);
});
check('side quest completion preserves the main cursor and grants no financial cash',()=>{
  const side=makeHarness(fixture());side.enter('flags');const cashBefore=hub(side).cashCents,rewardBefore=hub(side).rewardsCents;side.click('sqb-lesson-action');assert.equal(side.$('sqs-dialog').open,true,'optional lesson opens in one click');
  for(const step of courseRoute(side.$('sqs-dialog'))){
    if(step===2){for(const i of [0,1,2])side.$('sqs-body').querySelector('[data-safety-answer="'+i+'"]').click();side.$('sqs-body').querySelector('[data-safety-check]').click();}
    if(step===4)side.$('sqs-body').querySelector('[data-safety-answer="1"]').click();
    assert.equal(side.$('sqs-next').disabled,false);side.click('sqs-next');
  }
  assert.equal(side.snap().mainDone,6);assert.equal(side.snap().sideDone.flags,1);side.progress(7);assert.equal(hub(side).cashCents,cashBefore);assert.equal(hub(side).rewardsCents,rewardBefore);
  side.enter('debt');assert.equal(side.$('sqb-lesson-action').hidden,false);assert.equal(side.snap().active,'debt:0');side.click('sqb-lesson-action');assert.equal(side.text('sq3-step'),stepLabel(side.$('sq3-dialog'),0));
});
check('completed local sessions respect an explicit host rewind for every new module',()=>{
  for(const [index,id] of ['debt','business','portfolio'].entries()){
    h.restore(fixture({mainDone:6+index*3,active:id+':0',selected:id,window:0,view:'building'}));
    h.click('sqb-lesson-action');assert.equal(h.text(modules[id].prefix+'-step'),stepLabel(h.$(modules[id].prefix+'-dialog'),0),id+' must replay after an explicit host rewind');h.click(modules[id].prefix+'-close');
  }
});
console.log('PASS '+reports.length+' integration groups; all route screens, all answer branches, ordering, host restore, side quests, reviews and real tool unlocks.');
