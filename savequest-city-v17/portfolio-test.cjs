const fs = require('fs'), vm = require('vm'), assert = require('assert/strict'), path = require('path');
const context = { console }; vm.createContext(context);
const {courseRoute,stepLabel}=require('./test-harness.cjs');
vm.runInContext(fs.readFileSync(path.join(__dirname,'course-state.js'),'utf8'),context);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'portfolio-course.js'), 'utf8') + '\nthis.Model=SaveQuestPortfolioModel; this.create=createPortfolioCourse;', context);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'portfolio-art.js'), 'utf8') + '\nthis.art=renderPortfolioLessonArt;', context);
const M = context.Model;
assert.equal(M.diversifiedValue(),90); assert.equal(M.rebalanceTransfer(),25);
assert.equal(M.shares(100,150).deposit,40); assert.equal(M.shares(100,150).fund,60);
for(const middle of ['cash','deposit']) for(const long of ['cash','deposit','fund']) {
  const rows=[{amount:60,destination:'cash'},{amount:80,destination:middle},{amount:60,destination:long}];
  assert(M.validateAllocation(rows,true).valid);
  assert.equal(M.validateAllocation(rows,false).valid,long!=='fund');
}
const plan = (near='cash',middle='deposit',long='fund',amounts=[60,80,60]) => [near,middle,long].map((destination,i)=>({destination,amount:amounts[i]}));
assert.equal(M.validateAllocation(plan('fund'),true).code,'near-term');
assert.equal(M.validateAllocation(plan('cash','fund'),true).code,'six-month');
assert.equal(M.validateAllocation(plan(),false).code,'risk');
assert.equal(M.validateAllocation(plan('fund','fund','fund',[100,80,60]),false).code,'over-budget');
assert.equal(M.validateAllocation(plan('cash','deposit','cash',[60,80,50]),false).code,'task-amounts');
for(const value of [-1,NaN,Infinity,'']) assert.equal(M.validateAllocation(plan('cash','deposit','cash',[60,80,value])).code,'amount');
function fixture(reject=false) {
  const els={}, events=[], completed=[];
  for(const name of ['dialog','body','next','back','meta','step','progress','art','title','feedback','close','plan-total']) els[name]={textContent:'',innerHTML:'',hidden:false,disabled:false,style:{},dataset:{},open:false,scrollTop:0,classList:{toggle(){}},listeners:{},addEventListener(e,fn){this.listeners[e]=fn;}};
  els.dialog.showModal=function(){this.open=true;};
  els.dialog.close=function(){if(this.open){this.open=false;events.push('close');this.listeners.close();}};
  const course=context.create({querySelector(id){return els[id.replace('#sq5-','')];}},{onComplete(ref){events.push('complete'+ref.index);completed.push(ref.index);return !reject;},onClose(){events.push('onClose');},onOpenTool(){events.push('tool');}});
  const click=selector=>els.body.listeners.click({target:{closest(q){return q===selector?{}:null;}}});
  return {els,events,completed,course,next(){els.next.listeners.click();},answer(index){els.body.listeners.click({target:{closest(q){return q==='[data-portfolio-answer]'?{dataset:{portfolioAnswer:String(index)}}:null;}}});},check(){click('[data-portfolio-check]');},edit(kind,index,value){const selector='[data-portfolio-'+kind+']',dataset={};dataset[kind==='amount'?'portfolioAmount':'portfolioDestination']=String(index);els.body.listeners.change({target:{matches(q){return q===selector;},dataset,value,checked:value}});}};
}
const answers={'0:2':1,'0:4':0,'1:2':0,'2:1':1,'2:3':0};
const f=fixture();let screens=0;
for(let lesson=0;lesson<3;lesson++) {
  const ref={id:'portfolio',index:lesson,key:'portfolio:'+lesson}; f.course.open(ref);
  for(const step of courseRoute(f.els.dialog)) {
    screens++;assert.equal(f.els.art.hidden,step!==0);assert.equal(Boolean(f.els.art.innerHTML),step===0);assert.equal(f.els.step.textContent,stepLabel(f.els.dialog,step));
    const answer=answers[lesson+':'+step];
    if(answer!==undefined){assert(f.els.next.disabled);f.next();assert.equal(f.els.step.textContent,stepLabel(f.els.dialog,step));f.answer((answer+1)%3);assert(f.els.next.disabled);assert(f.els.feedback.textContent.length>20);f.answer(answer);assert(!f.els.next.disabled);assert.equal(f.els.feedback.dataset.tone,'good');}
    if(lesson===1&&step===3) {
      assert(f.els.next.disabled);f.check();assert(f.els.next.disabled);
      f.edit('destination',0,'cash');f.edit('destination',1,'cash');f.edit('destination',2,'cash');
      f.check();assert(!f.els.next.disabled);assert(f.els.feedback.textContent.includes('valid choice'));
      f.edit('amount',2,'61');assert(f.els.next.disabled);f.check();assert(f.els.feedback.textContent.includes('more money'));f.edit('amount',2,'60');f.check();assert(!f.els.next.disabled);
    }
    if(step===2) {f.course.close();assert.equal(f.course.getResumeStep(ref),courseRoute(f.els.dialog).indexOf(2)+1);f.course.open(ref);assert.equal(f.els.step.textContent,stepLabel(f.els.dialog,2));}
    f.next();
  }
  assert(!f.els.dialog.open);assert.equal(f.course.getResumeStep(ref),null);
  const count=f.completed.length; f.course.open(ref);assert.equal(f.els.step.textContent,'COMPLETED · TAKEAWAY');assert(!f.els.body.innerHTML.includes('data-portfolio-answer'));assert(!f.els.body.innerHTML.includes('data-portfolio-check'));f.next();assert.equal(f.completed.length,count);
  f.course.open(ref,false);assert.equal(f.els.step.textContent,stepLabel(f.els.dialog,0),'explicit host rewind permits replay');f.course.close();
}
assert.equal(screens,[0,1,2].reduce((n,index)=>n+f.course.getRoute({id:'portfolio',index}).length,0)); assert.deepEqual(f.completed,[0,1,2]);
const final=f.events.indexOf('complete2');assert.deepEqual(f.events.slice(final,final+4),['complete2','close','onClose','tool']);assert.equal(f.events.filter(x=>x==='tool').length,1);
const review=fixture();review.course.open({id:'portfolio',index:2},true);review.next();assert.equal(review.completed.length,0);assert(!review.events.includes('tool'));
const denied=fixture(true);denied.course.open({id:'portfolio',index:0});for(const step of courseRoute(denied.els.dialog)){const a=answers['0:'+step];if(a!==undefined)denied.answer(a);denied.next();}assert(denied.els.dialog.open);assert(!denied.events.includes('tool'));
const allIds=[];
for(let i=0;i<3;i++) for(const status of ['current','completed']) {
  const svg=context.art(i,status);assert(svg.includes('viewBox="0 0 960 540"'));assert(!svg.includes('<image'));assert(!/<text/.test(svg));
  allIds.push(...[...svg.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
  const ids=new Set([...svg.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));for(const match of svg.matchAll(/url\(#([^\)]+)\)/g)) assert(ids.has(match[1]));
}
assert.equal(new Set(allIds).size,allIds.length);
console.log('PASS: '+screens+' route screens; every quiz; all 6 valid allocations; fund-only risk acknowledgment; source-priority errors; budget conservation; edit invalidation; resume; read-only reviews; reward/tool order; rejected completion; unique SVG IDs and no answer labels.');
if(process.argv.includes('--preview')) (async()=>{
  const sharp=require('/Users/dmbekh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
  const images=[];for(let i=0;i<3;i++) images.push({input:await sharp(Buffer.from(context.art(i,'current'))).png().toBuffer(),top:i*540,left:0});
  await sharp({create:{width:960,height:1620,channels:4,background:'#FFF8EA'}}).composite(images).png().toFile(path.join(__dirname,'portfolio-preview.png'));console.log('Rendered portfolio-preview.png.');
})().catch(err=>{console.error(err);process.exitCode=1;});
