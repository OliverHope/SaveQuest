/* Small, pure practice records. They describe decisions, never create money. */
const SaveQuestPractice = (() => {
  'use strict';
  const ids=['money','bank','debt','business','portfolio'];
  const assets={money:['goals'],bank:['short','standard','long'],debt:['sovereign','corporate','highyield'],business:['pixel','nova','cloudline','terra','green','fresh','med','citybank','route','chip'],portfolio:['broad','tech','energy','defensive','balanced']};
  const names={money:'Plan accessible goal money',bank:'Match a deposit to a date',debt:'Compare borrower risk',business:'Make a company decision',portfolio:'Balance a goal and a fund'};
  const questions={
    money:{prompt:'You reserve 20 credits for a goal. What changes immediately?',answers:['Available spending money falls by 20; total value stays the same.','Total value falls by 20.','You earn 20 extra credits.'],correct:0,why:'A reserve labels cash for a purpose. It is still your money.'},
    bank:{prompt:'You need the money in month 3. A deposit matures in month 6. What must you consider?',answers:['Its annual rate guarantees the full return in month 3.','The promised maturity return will not be available on your date.','A longer term always fits a short goal.'],correct:1,why:'Match the payment date to your goal. Early closure returns principal without interest in this city.'},
    debt:{prompt:'A borrower offers a higher coupon. What does that tell you?',answers:['Repayment is guaranteed.','You still need to compare the borrower’s ability to pay and the risks.','The bond cannot lose value before maturity.'],correct:1,why:'A coupon is a promise. Borrower risk and the date you need cash still matter.'},
    business:{prompt:'A company earns a profit. Is a dividend guaranteed?',answers:['Yes, every shareholder automatically receives the profit.','Yes, if its share price rose.','No. The company can retain earnings and change its payout.'],correct:2,why:'Company profit, share price and dividend payments are different things.'},
    portfolio:{prompt:'Can two different funds depend on the same companies?',answers:['Yes. Check their underlying holdings for overlap.','No. Different fund names guarantee different investments.','No. A fund removes every risk.'],correct:0,why:'Count the underlying exposure, including the companies held through funds.'}
  };
  const initial=()=>({v:1,m:{}});
  const completed=(s,id)=>ids.includes(id)&&Array.isArray(s.completedModules)&&s.completedModules.includes(id);
  const maxMask=id=>id==='business'?(1<<20)-1:(1<<assets[id].length)-1;
  const enough=(id,row)=>id==='debt'?((row[0]&1?1:0)+(row[0]&2?1:0)+(row[0]&4?1:0)>=2):!!(row[0]&((1<<assets[id].length)-1));
  function restore(raw,modules=[]){
    const result=initial();
    if(raw===undefined||raw===null)return result;
    if(!raw||raw.v!==1||!raw.m||typeof raw.m!=='object'||Array.isArray(raw.m)||Object.keys(raw.m).length>5)return result;
    for(const [id,row]of Object.entries(raw.m)){
      if(!ids.includes(id)||!Array.isArray(row)||row.length!==4||!row.every(Number.isSafeInteger)||row[0]<0||row[0]>maxMask(id)||row[1]<0||row[1]>assets[id].length||row[2]<0||row[2]>5||row[3]<-1||row[3]>2||row[2]&&(!enough(id,row)||!row[1])||!row[2]&&row[3]!==-1)return initial();
      if(modules.includes(id))result.m[id]=[...row];
    }
    return result;
  }
  const rowFor=(s,id)=>restore(s.practice,s.completedModules).m[id]||[0,0,0,-1];
  const isProved=(id,row)=>!!row[2]&&row[3]===questions[id].correct;
  const goal=s=>(s.goals||[]).filter(g=>!g.spent).sort((a,b)=>a.deadlineTick-b.deadlineTick||a.id-b.id)[0]||null;
  const byId=(ctx,id)=>ctx.catalog.find(a=>a.id===id);
  function selected(s,id,input={}){const row=rowFor(s,id),candidate=assets[id].indexOf(input.assetId);return candidate>=0?candidate:row[1]-1;}
  function alternatives(s,id,index,ctx){
    const row=rowFor(s,id);if(!completed(s,id)||!enough(id,row)||index<0||!(row[0]&(1<<index)))return [];
    const g=goal(s),m=ctx.metrics(s),a=byId(ctx,assets[id][index]),price=a&&(ctx.orderQuote?.(s,a.id)?.askCents??s.prices[a.id])||0,result=[];
    const add=(reason,label)=>result.push({reason,label});
    if(id==='money'){if(m.availableCashCents<=0)add('liquidity','Wait: no unreserved cash is available.');return result;}
    if(id==='bank'){
      if(m.availableCashCents<1||(s.deposits||[]).length>=10)add('liquidity','Keep the money accessible until cash or a deposit slot is available.');
      if(g&&s.tick+a.termTicks>g.deadlineTick)add('deadline','Skip this term: it ends after '+g.name+' needs the money.');
      if(!g||g.targetCents>=s.cashCents)add('goal-first',g?'Keep cash accessible for '+g.name+'.':'Set a goal and its date before choosing a deposit.');
    }else{
      if(m.availableCashCents<=price)add('liquidity',m.availableCashCents===price?'Wait: buying one unit would leave no unreserved cash.':'Wait: one unit costs more than the available cash.');
      if(a&&/Medium|High/.test(a.risk))add('risk','Decline this risk after reviewing the instrument.');
      if(g&&g.targetCents>s.cashCents-price||id==='portfolio'&&(!g||g.reservedCents<=0))add('goal-first',g?'Keep money accessible for '+g.name+'.':'Set a goal and reserve its cash before investing.');
      if(id==='debt'&&g&&s.bondIssues[a.id].maturityTick>g.deadlineTick)add('deadline','Skip this bond: repayment is after '+g.name+' needs the money.');
    }
    return result;
  }
  const proof=(id,row)=>!row[2]?'':row[2]===1?({money:'Reserved cash for a named goal.',bank:'Opened a deposit whose maturity fits a named goal.',debt:'Compared two borrowers and bought one unit while leaving cash accessible.',business:'Reviewed a company and bought one unit while leaving cash accessible.',portfolio:'Bought a reviewed fund while keeping a named goal’s reserve in cash.'})[id]:({2:'Reviewed the choice and deferred because available cash or capacity was insufficient.',3:'Reviewed the choice and declined a maturity later than the goal date.',4:'Reviewed the choice and declined its market or borrower risk.',5:'Reviewed the choice and kept the goal’s cash accessible.'})[row[2]];
  function task(s,moduleId,ctx){
    const id=moduleId===undefined?ids.find(k=>completed(s,k)&&!isProved(k,rowFor(s,k))):moduleId;
    if(!completed(s,id))return null;
    const row=rowFor(s,id),g=goal(s),index=row[1]-1,phase=isProved(id,row)?'proved':row[2]?'question':'task';
    const instructions={money:'Choose a named savings goal and increase the cash kept aside for it. Reserving money must leave total value unchanged.',bank:'Read a deposit’s conditions. Open an amount whose maturity fits your named goal’s date, while keeping reserved cash accessible.',debt:'Compare the conditions of two borrowers. Buy one bond unit while leaving some unreserved cash, or record a reason to decline.',business:'Read a company’s business and payout conditions. You can also check relevant news if available. Buy one share while leaving some unreserved cash, or record a reason to decline.',portfolio:'Read what a fund holds. Keep cash reserved for a named goal and buy one fund unit while leaving some unreserved cash, or record a reason to wait.'};
    let prerequisite='';
    if(id==='money'&&!g)prerequisite='Create a goal with its own name and date. If all cash is unavailable, inspect goals and choose the waiting option.';
    if(id==='bank'&&!g)prerequisite='A named goal and deadline are needed to judge a fitting deposit. You can decide to plan the goal first.';
    if(id==='portfolio'&&(!g||!g.reservedCents))prerequisite='Keep some cash aside for a named goal before buying the fund. You can decide to protect the goal first.';
    const readLabel=id==='debt'?'Conditions of two different borrowers reviewed':id==='business'?'Company and payout conditions reviewed':id==='money'?'Named goal available':'Relevant conditions reviewed';
    const q=questions[id];
    return {moduleId:id,title:names[id],task:instructions[id],phase,progress:[{label:readLabel,done:id==='money'?!!g:enough(id,row)},{label:'A real action or considered decision recorded',done:!!row[2]}],prerequisite:phase==='task'?prerequisite:'',assetId:index>=0?assets[id][index]:null,alternatives:phase==='task'?alternatives(s,id,index,ctx):[],question:phase==='question'?{prompt:q.prompt,answers:[...q.answers]}:null,feedback:row[3]<0?'':isProved(id,row)?'Skill demonstrated. '+q.why:'Try once more. '+q.why,proof:proof(id,row)};
  }
  function change(s,id,fn){
    if(!completed(s,id))return {practice:restore(s.practice,s.completedModules),error:'Complete the actual module before its practice assignment.'};
    const p=restore(s.practice,s.completedModules),row=p.m[id]||[0,0,0,-1];
    const error=fn(row);if(error)return {practice:p,error};p.m[id]=row;return {practice:p,error:null};
  }
  function read(s,input={},ctx){return change(s,input.moduleId,row=>{
    const id=input.moduleId,index=assets[id].indexOf(input.assetId);
    if(index<0||!['terms','company','news'].includes(input.kind)||input.kind==='company'&&id!=='business'||input.kind==='news'&&id!=='business')return 'Choose the conditions of a relevant simulated instrument.';
    if(input.kind==='news'&&!(s.news||[]).some(n=>(ctx.events[n.eventId].sectors||[]).includes(input.assetId)))return 'There is no current headline for this company to review.';
    if(isProved(id,row))return;
    row[0]|=1<<(index+(input.kind==='news'?10:0));row[1]=index+1;
  });}
  function record(s,input={},ctx){return change(s,input.moduleId,row=>{
    if(row[2])return 'The decision is already recorded. Answer the short question next.';
    const index=selected(s,input.moduleId,input),option=alternatives(s,input.moduleId,index,ctx).find(a=>a.reason===input.reason);
    if(input.decision!=='defer'||!option)return 'Review the required conditions and choose a reason supported by the current goal, cash or risk.';
    row[1]=index+1;row[2]=({liquidity:2,deadline:3,risk:4,'goal-first':5})[input.reason];row[3]=-1;
  });}
  function check(s,input={}){return change(s,input.moduleId,row=>{
    if(!row[2])return 'Complete the practical action or record a considered decision before the question.';
    if(!Number.isInteger(input.answer)||input.answer<0||input.answer>2)return 'Choose one of the three answers.';
    if(!isProved(input.moduleId,row))row[3]=input.answer;
  });}
  function observe(p,before,after,event={},ctx){
    const next=restore(p,after.completedModules);
    for(const id of ids){
      if(!completed(before,id)||!completed(after,id))continue;
      const row=next.m[id]||[0,0,0,-1];if(row[2])continue;
      const g=goal(before);let matches=false,index=-1;
      if(id==='money'&&event.type==='reserve'){
        const old=before.goals.find(x=>x.id===event.id&&!x.spent),current=after.goals.find(x=>x.id===event.id&&!x.spent);
        if(old&&current&&current.reservedCents>old.reservedCents){row[0]|=1;index=0;matches=true;}
      }
      if(id==='bank'&&event.type==='deposit'){
        const d=after.deposits.find(x=>!before.deposits.some(old=>old.id===x.id));index=d?assets.bank.indexOf(d.offerId):-1;
        matches=!!d&&!!g&&d.maturityTick<=g.deadlineTick&&!!(row[0]&(1<<index));
      }
      if(['debt','business','portfolio'].includes(id)&&event.type==='trade'&&event.kind==='buy'){
        index=assets[id].indexOf(event.assetId);
        matches=index>=0&&event.quantity===1&&ctx.metrics(after).availableCashCents>0&&enough(id,row)&&!!(row[0]&(1<<index));
        if(id==='portfolio')matches=matches&&!!g&&g.reservedCents>0&&after.cashCents>=g.reservedCents;
      }
      if(matches){row[1]=index+1;row[2]=1;row[3]=-1;next.m[id]=row;}
    }
    return next;
  }
  function summary(s){return ids.map(id=>{const row=rowFor(s,id),status=!completed(s,id)?'locked':isProved(id,row)?'proved':row[0]||row[2]?'practising':'learned';return {moduleId:id,title:names[id],name:names[id],status,demonstrated:status==='proved',label:({locked:'Lesson not completed',learned:'Lesson completed · practice next',practising:'Practice in progress',proved:'Demonstrated in practice'})[status],proof:status==='proved'?proof(id,row):''};});}
  function restart(p,modules){const next=restore(p,modules);for(const id of Object.keys(next.m))if(!isProved(id,next.m[id]))delete next.m[id];return next;}
  return Object.freeze({initial,restore,task,read,record,check,observe,summary,restart});
})();
globalThis.SaveQuestPractice=SaveQuestPractice;
