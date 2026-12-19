/* Offline pure-DOM safety lessons: prepared data only, no browser or network. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const {courseRoute,stepLabel}=require('./test-harness.cjs');
const {E,parse}=require('./test-harness.cjs');
const root=new E('main');
parse('<dialog id="sqs-dialog">'+['meta','step','progress','art','title','body','feedback','back','next','close'].map(id=>'<div id="sqs-'+id+'"></div>').join('')+'</dialog>',root);
const $=id=>root.querySelector('#sqs-'+id);
const completed=[],events=[],artCalls=[];
let acceptCompletion=true;
const context=vm.createContext({console,__root:root,__options:{onComplete(ref){events.push('attempt:'+ref.id);if(!acceptCompletion)return false;completed.push({...ref});events.push('completed:'+ref.id);return true;},onClose(){events.push('close');}},__artCalls:artCalls});
const artFile=path.join(__dirname,'safety-art.js');
assert(fs.existsSync(artFile),'the real safety artwork must exist');
vm.runInContext(fs.readFileSync(path.join(__dirname,'course-state.js'),'utf8'),context);
vm.runInContext(fs.readFileSync(artFile,'utf8'),context,{filename:'safety-art.js'});
vm.runInContext('const originalSafetyArt=renderSafetyLessonArt;renderSafetyLessonArt=(id,status)=>{__artCalls.push({id,status});return originalSafetyArt(id,status);};',context);
vm.runInContext(fs.readFileSync(path.join(__dirname,'safety-course.js'),'utf8'),context,{filename:'safety-course.js'});
const course=vm.runInContext('createSafetyCourse(__root,__options)',context);
const ref=id=>({id,index:0,key:id+':0'});
const seen={flags:new Set(),pause:new Set(),security:new Set()};
function next(){assert.equal($('next').disabled,false);$('next').click();}
function pick(index){const option=$('body').querySelector('[data-safety-answer="'+index+'"]');assert(option,'prepared answer '+index);option.click();}
function feedback(good){assert.equal($('next').disabled,!good);assert.equal($('feedback').dataset.tone,good?'good':'retry');assert($('feedback').textContent.length>40);assert(!/your fault|stupid|careless|you should have/i.test($('feedback').textContent),'non-accusing feedback');}
function answer(index,good){pick(index);feedback(good);}
for(const id of ['flags','pause','security']){
  course.open(ref(id));
  for(const step of courseRoute($('dialog'))){
    assert.equal($('step').textContent,stepLabel($('dialog'),step));seen[id].add(step);assert.equal($('dialog').open,true);
    assert.equal($('art').hidden,step!==0);if(step===0){assert($('art').querySelector('svg'));assert.equal(artCalls.at(-1).id,id);assert.equal(artCalls.at(-1).status,'current');}else assert.equal($('art').querySelector('svg'),null,'static art does not displace practice');
    assert.equal($('body').querySelectorAll('input').length,0,'no real personal data entry');assert.equal($('body').querySelectorAll('form').length,0);
    const before=completed.length;
    if(id==='flags'&&step===2){
      assert.equal($('next').disabled,true);assert.match($('body').textContent,/100/);assert.match($('body').textContent,/150/);assert.match($('body').textContent,/five/);
      $('body').querySelector('[data-safety-check]').click();feedback(false);assert.match($('feedback').textContent,/promises/);
      pick(0);assert.equal($('body').querySelector('[data-safety-answer="0"]').getAttribute('aria-pressed'),'true');
      pick(1);$('body').querySelector('[data-safety-check]').click();feedback(false);
      pick(2);assert.equal($('next').disabled,true,'selection alone is not a checked answer');
      pick(3);$('body').querySelector('[data-safety-check]').click();feedback(false);assert.match($('feedback').textContent,/Appearance/);
      pick(3);assert.equal($('body').querySelector('[data-safety-answer="3"]').getAttribute('aria-pressed'),'false');
      $('body').querySelector('[data-safety-check]').click();feedback(true);
      pick(0);assert.equal($('next').disabled,true,'editing a checked answer requires checking again');pick(0);$('body').querySelector('[data-safety-check]').click();feedback(true);
      course.close();assert.equal(course.getResumeStep(ref(id)),courseRoute($('dialog')).indexOf(2)+1);course.open(ref('pause'));assert.equal($('step').textContent,stepLabel($('dialog'),0));course.close();course.open(ref(id));assert.equal($('step').textContent,stepLabel($('dialog'),2));assert.equal($('next').disabled,false,'separate side lesson keeps checked answer');
    }
    if(id==='flags'&&step===4){assert.match($('body').textContent,/HTTPS/);answer(0,false);answer(1,true);}
    if(id==='pause'&&step===2){assert.match($('body').textContent,/protected account/);answer(0,false);answer(1,false);answer(2,true);}
    if(id==='pause'&&step===3){assert.match($('body').textContent,/80/);assert.match($('body').textContent,/Don’t call/);answer(0,false);answer(1,true);}
    if(id==='pause'&&step===4){
      assert.equal($('next').disabled,true);assert(!/refund/i.test($('body').textContent),'help starts closed');
      const button=$('body').querySelector('[data-safety-help]');assert(button);assert.equal(button.getAttribute('aria-expanded'),'false');button.click();feedback(true);
      assert.equal($('body').querySelector('[data-safety-help]').getAttribute('aria-expanded'),'true');
      for(const term of [/Stop following/,/bank or payment service immediately/,/trusted channel/,/refund is not guaranteed/,/password, change it from a trusted device/,/other accounts/,/official recovery/,/trusted adult/,/Keep the messages and transaction details/,/Do not publish secret/])assert.match($('body').textContent,term);
      $('back').click();assert.equal($('step').textContent,stepLabel($('dialog'),3));next();assert.equal($('step').textContent,stepLabel($('dialog'),4));assert.equal($('next').disabled,false,'opened help survives back navigation');
    }
    if(id==='security'&&step===2){assert.match($('body').textContent,/newsletter by email/);for(const index of [1,2,3])answer(index,false);answer(0,true);}
    if(id==='security'&&step===4){assert.match($('body').textContent,/did not try/);answer(0,false);answer(1,true);}
    assert.equal(completed.length,before,'practice never completes a lesson');
    if(step===5){assert.match($('next').textContent,/^Save my/);if(id==='security'){acceptCompletion=false;next();assert.equal($('dialog').open,true);assert.equal(completed.length,before);acceptCompletion=true;}}
    next();
  }
  assert.equal($('dialog').open,false);assert.equal(completed.at(-1).id,id);assert.equal(completed.at(-1).index,0);assert.equal(course.getResumeStep(ref(id)),null);
  const count=completed.length;course.open(ref(id));
  assert.equal($('step').textContent,'COMPLETED · SAVED CHECKLIST');assert.equal($('back').hidden,true);assert.equal($('body').querySelectorAll('[data-safety-answer]').length,0);assert.equal($('body').querySelectorAll('[data-safety-help]').length,0);assert.equal($('body').querySelectorAll('input').length,0);assert.equal($('art').hidden,true);
  next();assert.equal(completed.length,count,'saved checklist cannot reward again');assert.equal($('dialog').open,false);
}
assert.deepEqual(Object.values(seen).map(set=>set.size),['flags','pause','security'].map(id=>course.getRoute(ref(id)).length));assert.deepEqual(completed.map(item=>item.key),['flags:0','pause:0','security:0']);
for(const id of ['flags','pause','security']){course.open(ref(id),false);assert.equal($('step').textContent,stepLabel($('dialog'),0),'explicit host rewind starts again');course.close();course.open(ref(id),true);assert.equal($('step').textContent,'COMPLETED · SAVED CHECKLIST');next();}
course.open({id:'flags',index:1,key:'flags:1'});assert.equal($('dialog').open,false,'only one lesson exists in each side building');

console.log('PASS Safety: '+Object.values(seen).reduce((sum,set)=>sum+set.size,0)+' route screens; every wrong/correct branch; multiselect toggle/check/aria; required recovery steps; prepared data only; independent resume; rejected completion/retry; one reward per checklist; read-only reviews; explicit host rewind.');
console.log('PASS Real safety artwork integrated.');

// Full-app evidence: side lessons save one checklist each and never spend the shared wallet.
const {makeHarness}=require('./test-harness.cjs');
const city=makeHarness({version:'module-buildings-city-v7',uiVersion:'city-financial-hub-v7',mainDone:6,sideDone:{flags:0,pause:0,security:0},active:'flags:0',selected:'flags',window:0,view:'city',prototypeAccess:false,prototypeDone:[]});
city.enter('flags');const hubBefore=JSON.stringify(city.snap().hubSimulation);
const financialAndLearning=h=>{const s=JSON.parse(JSON.stringify(h.snap()));delete s.lessonSessions;return JSON.stringify(s);};
const correct={flags:{4:1},pause:{2:2,3:1},security:{2:0,4:1}};
for(const [lesson,id]of ['flags','pause','security'].entries()){
  city.enter(id);assert.equal(city.$('sqb-window-selectors').children.length,1,'one lesson per side building');
  city.click('sqb-lesson-action');assert.equal(city.$('sqs-dialog').open,true);
  for(const step of courseRoute(city.$('sqs-dialog'))){
    assert.equal(city.text('sqs-step'),stepLabel(city.$('sqs-dialog'),step));
    const before=financialAndLearning(city);
    if(id==='flags'&&step===2){for(const index of [0,1,2])city.$('sqs-body').querySelector('[data-safety-answer="'+index+'"]').click();city.$('sqs-body').querySelector('[data-safety-check]').click();}
    else if(id==='pause'&&step===4)city.$('sqs-body').querySelector('[data-safety-help]').click();
    else if(correct[id][step]!==undefined)city.$('sqs-body').querySelector('[data-safety-answer="'+correct[id][step]+'"]').click();
    assert.equal(financialAndLearning(city),before,'practice cannot change money or completed learning');
    assert.equal(city.$('sqs-next').disabled,false);city.click('sqs-next');
  }
  assert.equal(city.$('sqs-dialog').open,false);assert.equal(city.snap().sideDone[id],1);assert.equal(city.snap().mainDone,6);assert.equal(city.text('sqb-total-progress'),(7+lesson)+' / 18');
  assert.equal(JSON.stringify(city.snap().hubSimulation),hubBefore);
}
city.click('sqb-profile-open');assert.equal(city.$('sqb-profile-dialog').open,true);
for(let index=0;index<3;index++){
  const button=city.$('sqb-profile-checklists').children[index];assert.equal(button.disabled,false);button.click();
  assert.equal(city.$('sqs-dialog').open,true);assert.equal(city.$('sqb-profile-dialog').open,false);assert.equal(city.text('sqs-step'),'COMPLETED · SAVED CHECKLIST');
  const before=JSON.stringify(city.snap());city.click('sqs-next');assert.equal(JSON.stringify(city.snap()),before,'profile review cannot reward twice');
  if(index<2)city.click('sqb-profile-open');
}
assert.equal(JSON.stringify(city.snap().hubSimulation),hubBefore);
console.log('PASS Full-app safety: every route screen, one saved checklist per building, main route unchanged, Financial Hub economy unchanged, all profile reviews read-only.');
