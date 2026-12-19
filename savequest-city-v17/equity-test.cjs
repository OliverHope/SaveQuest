const fs = require('fs');
const vm = require('vm');
const assert = require('assert/strict');
const path = require('path');
const context = { console };
vm.createContext(context);
const {courseRoute,stepLabel}=require('./test-harness.cjs');
vm.runInContext(fs.readFileSync(path.join(__dirname,'course-state.js'),'utf8'),context);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'equity-course.js'), 'utf8') + '\nthis.Model=SaveQuestEquityModel; this.create=createEquityCourse;', context);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'equity-art.js'), 'utf8') + '\nthis.art=renderEquityLessonArt;', context);
const M=context.Model;
assert.equal(M.ownershipPercent(2,100),2);
assert.equal(M.totalReturn(2,50,55,2),14);
assert.equal(M.marketValue(2,45),90);
assert.equal(M.unrealizedChange(2,50,45),-10);
assert.equal(M.totalReturn(2,50,42),-16);
assert.equal(M.availableBudget(200,120,40),40);
assert(M.allowedDecision('pause') && M.allowedDecision('consider') && !M.allowedDecision('all'));
function fixture(reject=false) {
  const els={}, events=[], completed=[];
  for(const name of ['dialog','body','next','back','meta','step','progress','art','title','feedback','close']) {
    els[name]={textContent:'',innerHTML:'',hidden:false,disabled:false,style:{},dataset:{},open:false,scrollTop:0,classList:{toggle(){}},listeners:{},addEventListener(e,fn){this.listeners[e]=fn;}};
  }
  els.dialog.showModal=function(){this.open=true;};
  els.dialog.close=function(){if(this.open){this.open=false;events.push('close');this.listeners.close();}};
  const root={querySelector(id){return els[id.replace('#sq4-','')];}};
  const course=context.create(root,{onComplete(ref){events.push('complete'+ref.index);completed.push(ref.index);return !reject;},onClose(){events.push('onClose');},onOpenTool(){events.push('tool');}});
  return {els,events,completed,course,next(){els.next.listeners.click();},answer(index){els.body.listeners.click({target:{closest(){return {dataset:{equityAnswer:String(index)}};}}});},price(value){els.body.listeners.change({target:{id:'sq4-price',value:String(value)}});}};
}
const quizAnswers={ '0:0':0,'0:3':1,'0:4':1,'1:2':1,'1:4':1,'2:2':1,'2:3':0,'2:4':0 };
const f=fixture();
let screens=0;
for(let lesson=0;lesson<3;lesson++) {
  f.course.open({id:'business',index:lesson,key:'business:'+lesson});
  for(const step of courseRoute(f.els.dialog)) {
    screens++;assert.equal(f.els.art.hidden,step!==0);assert.equal(Boolean(f.els.art.innerHTML),step===0);
    assert.equal(f.els.step.textContent,stepLabel(f.els.dialog,step));
    assert(f.els.body.innerHTML.length>100);
    const answer=quizAnswers[lesson+':'+step];
    if(answer!==undefined) {
      assert(f.els.next.disabled);
      f.next(); assert.equal(f.els.step.textContent,stepLabel(f.els.dialog,step));
      const count=lesson===0&&step===4?2:3;
      for(let wrong=0;wrong<count;wrong++) {
        if(wrong===answer || (lesson===2&&step===4&&wrong===1)) continue;
        f.answer(wrong);assert(f.els.next.disabled);
        assert(f.els.feedback.textContent.length>80);
      }
      if(lesson===2&&step===4){f.answer(1);assert(!f.els.next.disabled);}
      f.answer(answer); assert(!f.els.next.disabled);
      assert.equal(f.els.feedback.dataset.tone,'good');
    }
    if(lesson===1&&step===3) {
      assert(f.els.next.disabled);assert(f.els.body.innerHTML.includes('No sale has occurred'));
      f.price(45);assert(!f.els.next.disabled);assert(f.els.body.innerHTML.includes('−10'));
    }
    if(step===2) {
      f.course.close();assert.equal(f.course.getResumeStep({id:'business',index:lesson,key:'business:'+lesson}),courseRoute(f.els.dialog).indexOf(2)+1);
      f.course.open({id:'business',index:lesson,key:'business:'+lesson});
      assert.equal(f.els.step.textContent,stepLabel(f.els.dialog,2));
    }
    f.next();
  }
  assert(!f.els.dialog.open);
  assert.equal(f.course.getResumeStep({key:'business:'+lesson}),null);
  const count=f.completed.length;
  f.course.open({id:'business',index:lesson,key:'business:'+lesson});
  assert.equal(f.els.step.textContent,'COMPLETED · TAKEAWAY');
  assert(!f.els.body.innerHTML.includes('data-equity-answer'));
  f.next();assert.equal(f.completed.length,count);
}
assert.equal(screens,[0,1,2].reduce((n,index)=>n+f.course.getRoute({id:'business',index}).length,0));
assert.deepEqual(f.completed,[0,1,2]);
const complete=f.events.indexOf('complete2');
assert.deepEqual(f.events.slice(complete,complete+4),['complete2','close','onClose','tool']);
assert.equal(f.events.filter(x=>x==='tool').length,1);
f.course.open({id:'business',index:0,key:'business:0'},false);assert.equal(f.els.step.textContent,stepLabel(f.els.dialog,0));f.course.close();
const review=fixture();review.course.open({id:'business',index:2},true);review.next();assert.equal(review.completed.length,0);assert(!review.events.includes('tool'));
const denied=fixture(true);denied.course.open({id:'business',index:0});for(const step of courseRoute(denied.els.dialog)){const a=quizAnswers['0:'+step];if(a!==undefined)denied.answer(a);denied.next();}assert(denied.els.dialog.open);assert(!denied.events.includes('tool'));
for(let i=0;i<3;i++) {
  const one=context.art(i,'current'),two=context.art(i,'completed');
  assert(one.includes('viewBox="0 0 960 540"'));
  const ids=s=>[...s.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set([...ids(one),...ids(two)]).size,ids(one).length+ids(two).length);
  assert(!one.includes('<image'));
}
console.log('PASS: '+screens+' route screens; every quiz and both valid final choices; arithmetic; resume; read-only review; rejected completion; one reward/tool callback; unique SVG IDs.');
if(process.argv.includes('--preview')) (async()=>{
  const sharp=require('/Users/dmbekh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
  const images=[];
  for(let i=0;i<3;i++) images.push({input:await sharp(Buffer.from(context.art(i,'current'))).png().toBuffer(),top:i*540,left:0});
  await sharp({create:{width:960,height:1620,channels:4,background:'#FFF8EA'}}).composite(images).png().toFile(path.join(__dirname,'equity-preview.png'));
  console.log('Rendered equity-preview.png with Sharp.');
})().catch(err=>{console.error(err);process.exitCode=1;});
