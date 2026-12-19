/* Offline pure-DOM coverage of all Module 3 screens and answer branches. */
'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const {courseRoute,stepLabel}=require('./test-harness.cjs');
const shared = fs.readFileSync(path.join(__dirname, 'test-harness.cjs'), 'utf8').split("const moduleIds=")[0];
const tests = vm.createContext({ require, console, __dirname });
vm.runInContext(shared + '\nglobalThis.TestElement = E; globalThis.parseTestHtml = parse;', tests);
const root = new tests.TestElement('main');
tests.parseTestHtml('<dialog id="sq3-dialog">' + ['meta','step','progress','art','title','body','feedback','back','next','close'].map(id => '<div id="sq3-' + id + '"></div>').join('') + '</dialog>', root);
const events = [], completed = [];
let acceptCompletion = true;
const context = vm.createContext({ console, __root: root, __options: {
  onComplete(ref) { events.push('complete'); if (acceptCompletion) completed.push(ref.index); return acceptCompletion; },
  onOpenTool() { assert.equal(root.querySelector('#sq3-dialog').open, false); events.push('tool'); },
  onClose() { events.push('close'); }
} });
for (const file of ['course-state.js','debt-art.js','debt-course.js']) vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'), context, {filename:file});
const course = vm.runInContext('createDebtCourse(__root,__options)', context);
const $ = id => root.querySelector('#sq3-' + id);
const seen = [new Set(),new Set(),new Set()];
const rights = {'0:2':1,'0:3':2,'0:4':0,'1:3':0,'1:4':1,'2:1':1,'2:3':0};
function next(){assert.equal($('next').disabled,false);$('next').click();}
for(let lesson=0;lesson<3;lesson++) {
  const ref = {id:'debt',index:lesson,key:'debt:'+lesson}; course.open(ref);
  for(const step of courseRoute($('dialog'))) {
    assert.equal($('step').textContent,stepLabel($('dialog'),step)); seen[lesson].add(step);
    assert.equal($('art').hidden,step!==0);if(step===0){assert($('art').querySelector('svg'));assert.equal($('art').querySelector('svg').getAttribute('viewBox'),'0 0 960 540');}else assert.equal($('art').querySelector('svg'),null,'static art is removed on practice steps');
    const buttons = $('body').querySelectorAll('[data-debt-answer]');
    if(buttons.length) {
      assert.equal($('next').disabled,true);
      if(lesson===0&&step===4) {
        for(const button of buttons) {button.click();assert.equal($('next').disabled,false);assert.equal($('feedback').dataset.tone,'good');assert($('feedback').textContent.length>50);}
      } else {
        const right=rights[lesson+':'+step];
        for(let answer=0;answer<buttons.length;answer++) if(answer!==right) {
          $('body').querySelector('[data-debt-answer="'+answer+'"]').click();
          assert.equal($('next').disabled,true); assert.equal($('feedback').dataset.tone,'retry'); assert($('feedback').textContent.length>45);
        }
        $('body').querySelector('[data-debt-answer="'+right+'"]').click();
        assert.equal($('next').disabled,false);assert.equal($('feedback').dataset.tone,'good');
      }
      assert.equal(completed.length,lesson,'practice must not complete a lesson');
    }
    if(lesson===0&&step===3) {course.close();assert.equal(course.getResumeStep(ref),courseRoute($('dialog')).indexOf(3)+1);course.open(ref);assert.equal($('step').textContent,stepLabel($('dialog'),3));assert.equal($('next').disabled,false);}
    if(step===5&&lesson===2) {acceptCompletion=false;next();assert.equal($('dialog').open,true);assert.equal(completed.length,2);acceptCompletion=true;}
    next();
  }
  assert.equal($('dialog').open,false);assert.equal(course.getResumeStep(ref),null);assert.equal(completed.length,lesson+1);
  const savedEvents=events.length; course.open(ref);
  assert.equal($('step').textContent,'COMPLETED · TAKEAWAY');assert.equal($('body').querySelectorAll('[data-debt-answer]').length,0);assert.equal($('back').hidden,true);
  next();assert.equal(completed.length,lesson+1);assert.deepEqual(events.slice(savedEvents),['close']);
}
course.open({id:'debt',index:0,key:'debt:0'},false);assert.equal($('step').textContent,stepLabel($('dialog'),0),'explicit host rewind starts the lesson again');course.close();
assert.deepEqual(completed,[0,1,2]); assert.equal(events.filter(x=>x==='tool').length,1);assert.deepEqual(events.slice(-4),['close','tool','close','close']);
assert.deepEqual(seen.map(set=>set.size),[0,1,2].map(index=>course.getRoute({id:'debt',index}).length));
assert.equal(vm.runInContext('SaveQuestDebtModel.purchaseTotal([55,55])',context),110);
assert.equal(vm.runInContext('SaveQuestDebtModel.overpayment(100,[55,55])',context),10);
assert.equal(vm.runInContext('SaveQuestDebtModel.monthlyRemainder(100,60,55)',context),-15);
assert.equal(vm.runInContext('SaveQuestDebtModel.monthlyRemainder(100,60,35)',context),5);
assert.equal(vm.runInContext('SaveQuestDebtModel.bondIncome(100,100,8)',context),8);
assert.equal(vm.runInContext('SaveQuestDebtModel.bondIncome(100,0,0,92)',context),-8);
const first=vm.runInContext('renderDebtLessonArt(0,"current")',context), second=vm.runInContext('renderDebtLessonArt(0,"current")',context);
const ids = markup => Array.from(markup.matchAll(/\bid="([^"]+)"/g),match=>match[1]);
assert(ids(first).every(id=>!ids(second).includes(id)));
assert(!first.includes('>110<'));assert(!first.includes('>−15<'));
console.log('PASS Module 3: '+seen.reduce((sum,set)=>sum+set.size,0)+' route screens; every wrong/correct branch; both valid preferences; resume; completion rejection/retry; close-before-tool; read-only reviews; arithmetic; unique SVG IDs.');
if(process.argv.includes('--preview')) {
  const sharp=require('/Users/dmbekh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
  Promise.all([0,1,2].map(index=>sharp(Buffer.from(vm.runInContext('renderDebtLessonArt('+index+',"current")',context))).resize(480,270).png().toBuffer())).then(images=>sharp({create:{width:480,height:810,channels:4,background:'#FFF9ED'}}).composite(images.map((input,index)=>({input,left:0,top:index*270}))).png({palette:true,colours:96}).toFile(path.join(__dirname,'debt-preview.png'))).then(()=>console.log('PASS Sharp CPU rendered all three SVG scenes.')).catch(error=>{console.error(error);process.exitCode=1;});
}
