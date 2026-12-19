/* Module 1: scenario balances are isolated from the city economy. */
const SaveQuestMoneyModel = Object.freeze({
  validateAllocation(a) {
    const values = ['transport','personal','reserve','goal'].map(k => a[k]);
    if(values.some(v => !Number.isFinite(v) || v < 0 || !Number.isInteger(v))) return 'Use a whole number of 0 or more in each row.';
    if(values.reduce((s,v)=>s+v,0)>100) return 'Your plan uses more than 100. Adjust a row to fit the money available.';
    if(a.transport<30) return 'Transport needs at least 30 in this scenario. Make room for it first.';
    if(a.reserve<10) return 'Keep at least 10 for unexpected costs in this scenario.';
    if(a.goal<40) return 'Four contributions below 40 will not reach the goal. Find room for at least 40 this week.';
    return null;
  },
  purchaseChoice(index) {
    return [
      {spend:60,save:30,left:0,text:'You get the game now and save 10 less than planned. You can make up that 10 later or move your goal date.'},
      {spend:20,save:40,left:30,text:'The game and your planned contribution both fit. You still have 30 available. This works if you also want the cheaper game.'},
      {spend:0,save:40,left:50,text:'Your contribution stays at 40 and 50 remains available. You can return to the purchase later.'}
    ][index] || null;
  },
  transfer(done) { return done ? {wallet:60,jar:120,total:180} : {wallet:100,jar:80,total:180}; },
  revisedPlan(index) {return index===0||index===1;}
});

function createMoneyCourse(root, options = {}) {
  const $ = id => root.querySelector('#'+id);
  const dialog=$('sqm-dialog'),body=$('sqm-body'),next=$('sqm-next'),back=$('sqm-back');
  const sessions=createSaveQuestCourseCache(options.sessionStore,'money');let ref=null,session=null,review=false;
  const notes=[
    ['Count what you started with, what came in and what you spent.','Small purchases add up. Decide whether their total works for you.','Separate regular income from one-off gifts.'],
    ['Check what will remain after a purchase.','Enjoyment can be part of a budget.','If a purchase changes your savings plan, adjust the amount or date deliberately.'],
    ['Name the goal, its cost and what you already have.','Connect a regular contribution with a realistic date.','Recalculate the plan when your circumstances change.']
  ];
  const row=(name,value,cls='')=>'<div class="sqm-ledger-row '+cls+'"><span>'+name+'</span><strong>'+value+'</strong></div>';
  const ledger=rows=>'<div class="sqm-ledger">'+rows.map(r=>row(...r)).join('')+'</div>';
  const para=s=>'<p class="sqm-copy">'+s+'</p>';
  const choices=(items,kind)=>'<div class="sqm-options">'+items.map((s,i)=>'<button type="button" class="sqm-option" data-'+kind+'="'+i+'" aria-pressed="'+(session.answers[session.step]===i)+'"><span class="sqm-option-letter">'+String.fromCharCode(65+i)+'</span><span>'+s+'</span></button>').join('')+'</div>';
  const quizzes={
    '0:2':{title:'What is left at the end of the week?',lead:'You started with 20. Then these transactions happened.',rows:[['Allowance','+100'],['Gift','+50'],['Transport','−30'],['Snack','−10'],['Game add-on','−20']],answers:['90','110','150'],correct:[1],feedback:['You counted the money received and what you spent. Add the 20 you had at the start.','20 + 100 + 50 − 30 − 10 − 20 = 110. Money received was 150, spending was 60, and you already had 20.','150 is the new money coming in. Add the starting 20 and subtract the purchases to find the balance.']},
    '0:4':{title:'What new money can you plan for?',lead:'Your allowance is 100 every week. The gift of 50 was a one-off; another gift is not expected next week.',answers:['100','150','110'],correct:[0],feedback:['Plan to receive 100 next week. You can include your existing balance separately.','That includes the gift again. There is no reason to expect it next week.','110 is your current balance. This question asks about money that will arrive next week.']},
    '1:2':{title:'Can you do both?',lead:'You have 90. The game costs 60 and you planned to save 40.',rows:[['Available','90'],['Game','60'],['Planned savings','40']],answers:['Yes, there is enough.','No, I am short by 10.','No, I am short by 40.'],correct:[1],feedback:['Each amount fits on its own. Together they cost 100, which is 10 more than your budget.','60 + 40 = 100, but you have 90. After buying the game you would have 30, which is 10 short of your planned contribution.','After buying the game, you still have 30. You need 10 more to save 40.']},
    '1:4':{title:'Try it with a ticket.',lead:'You have 70. You want to save 30 and buy a ticket for 45. Will your savings plan still fit?',answers:['Yes.','No, I am short by 5.','No, I am short by 30.'],correct:[1],feedback:['70 − 45 = 25. To save 30 you need another 5. Try again.','70 − 45 = 25. You are 5 short of the planned 30. You can reconsider the purchase, the contribution or the goal date.','70 − 45 = 25. You only need another 5 to save 30. Try again.']},
    '2:1':{title:'What is the smallest equal weekly contribution?',lead:'The headphones cost 240. You already have 80, so you need 160 more over four contributions.',answers:['20 per week','40 per week','60 per week'],correct:[1],feedback:['Four contributions of 20 add 80. Including your existing savings, you would have 160 — still 80 short.','160 ÷ 4 = 40 per week. Four contributions add 160 to your existing 80, reaching 240.','60 would also be enough, but the smallest equal contribution is 40. You do not need to save the existing 80 again.']},
    '2:4':{title:'Your weekly contribution changes.',lead:'Now you can save at most 30 per week. With 80 already saved, four contributions give you 200 — 40 below the original target. Which change works?',answers:['Keep the 240 target; allow six weeks.','Keep four weeks; choose headphones for 200.','Keep the 240 target, four weeks and 30 per week.'],correct:[0,1],feedback:['This works: 80 + 6 × 30 = 260. Your final contribution can be just the amount still needed.','This works: 80 + 4 × 30 = 200. The new target fits the original date.','This still gives you 200 rather than 240. Change the target, date or contribution so the plan can work.']}
  };
  function originalContent(){
    const li=ref.index,s=session.step,q=quizzes[li+':'+s];
    if(q)return {title:q.title,html:para(q.lead)+(q.rows?ledger(q.rows):'')+choices(q.answers,'answer')+(li===2&&s===4?para('Changing a goal or its date is a normal part of planning. The plan needs to fit the money available.'):'')};
    if(s===5)return {title:li===2?'You have a plan.':'Take this with you.',html:'<ul class="sqm-takeaways">'+notes[li].map(n=>'<li>'+n+'</li>').join('')+'</ul>'+(li===2?'<div class="sqm-unlock"><i data-lucide="lock-keyhole-open" aria-hidden="true"></i><div><strong>Savings goal</strong><span>'+(review?'Unlocked in your city.':'Complete this lesson to unlock it in your city.')+'</span></div></div>':'')};
    if(li===0){
      if(s===0)return {title:'A few small purchases. What is left?',html:para('At the start of the week, you had money. Then came the bus, a snack and an in-game purchase.')+para('Let’s put the week back together.')};
      if(s===1)return {title:'Three parts of the picture.',html:ledger([['Starting balance','What you already had'],['Money received','Money you receive'],['Spending','What you pay for']])+ '<div class="sqm-equation">Left = starting balance + money received − spending</div>'+para('Your old balance is part of the money you have. It is not new income.')};
      return {title:'Small purchases have a total, too.',html:ledger([['Snack','10','sqm-row-highlight'],['Game add-on','20','sqm-row-highlight'],['Together','30','sqm-row-total']])+para('These purchases can be useful or simply enjoyable. Tracking them helps you see their total and decide whether it works for you.')};
    }
    if(li===1){
      if(s===0)return {title:'A new game. And the headphones you want.',html:ledger([['Available','90'],['The new game','60'],['Your planned savings','40']])+para('You want the game now and you want to keep saving. Can both happen this week?')};
      if(s===1)return {title:'A pause before you buy.',html:'<ol class="sqm-questions"><li>Why do I want this now?</li><li>What will I have left?</li><li>What changes in my other plans?</li></ol>'+para('You can buy it or wait. The useful part is knowing what your choice changes.')};
      const c=SaveQuestMoneyModel.purchaseChoice(session.answers[s]);
      return {title:'Choose a version of your week.',html:para('There is no single correct choice. Try a decision and see its effect on your 90.')+choices(['Buy the game for 60','Choose another game for 20','Wait before buying'],'purchase')+(c?ledger([['On the purchase',c.spend],['Into savings',c.save],['Still available',c.left,'sqm-row-total']])+para(c.text):'')};
    }
    if(s===0)return {title:'Turn “I want headphones” into a plan.',html:ledger([['Headphones','240'],['Already saved','80'],['Time to buy','4 weeks'],['Contributions','4'],['Money received each week','100']])};
    if(s===2)return {title:'Make the week fit.',html:para('You have 100. Transport needs at least 30. Keep at least 10 for unexpected costs, and save at least 40 to keep your goal date.')+'<div class="sqm-allocation">'+[['transport','Transport'],['personal','Personal purchases'],['reserve','Unexpected costs'],['goal','Your goal']].map(([key,label])=>'<label class="sqm-allocation-row"><span>'+label+'</span><input type="number" min="0" max="100" step="1" inputmode="numeric" data-allocation="'+key+'" value="'+session.allocation[key]+'" aria-label="'+label+' in practice units"></label>').join('')+'<div class="sqm-ledger-row sqm-row-total"><span>Allocated / available</span><strong id="sqm-allocated">'+allocated()+' / 100</strong></div></div><button type="button" class="sqm-check" data-check-plan>Check my plan</button>'+para('The reserve of 10 is a condition of this exercise. Another budget can need a different amount. Put known purchases in the plan; keep the reserve for costs you could not predict.')};
    const t=SaveQuestMoneyModel.transfer(session.transferred);
    return {title:'Move money. Keep the same total.',html:para('The week has just started. No purchases have been paid for. Move 40 from the wallet into the jar.')+'<div class="sqm-transfer"><div class="sqm-money-place"><i data-lucide="wallet" aria-hidden="true"></i><span>Wallet</span><strong>'+t.wallet+'</strong></div><button type="button" class="sqm-transfer-token" data-transfer draggable="'+(!session.transferred)+'" '+(session.transferred?'disabled':'')+' aria-label="Move 40 practice units from wallet to jar">'+(session.transferred?'Moved':'Move 40')+'<span aria-hidden="true">→</span></button><div class="sqm-money-place sqm-jar" data-drop-jar><i data-lucide="piggy-bank" aria-hidden="true"></i><span>Goal jar</span><strong>'+t.jar+'</strong></div></div><div class="sqm-equation">Total: '+t.total+'</div>'+para(session.transferred?'The total is still 180. Moving 40 into savings was a transfer, not spending. The 60 in your wallet is still yours, too.':'Click Move 40, or drag it to the jar. Your city balance will stay the same.')};
  }
  function allocated(){return Object.values(session.allocation).reduce((a,b)=>a+(Number.isFinite(b)?b:0),0);}
  function feedback(text,good){const el=$('sqm-feedback');el.textContent=text;el.dataset.tone=good?'good':'retry';SaveQuestCourseRuntime.fields(body,'sqm-feedback',!!text&&!good);}
  function render(resetScroll=true,persist=true){
    SaveQuestCourseRuntime.mark(dialog,ref,session.step);
    const c=content();$('sqm-title').textContent=c.title;$('sqm-meta').textContent='My Money · Lesson '+(ref.index+1);$('sqm-step').textContent=review?'COMPLETED · TAKEAWAY':SaveQuestCourseRuntime.position(ref,session.step)+' / '+SaveQuestCourseRuntime.route(ref).length;
    $('sqm-progress').style.width=(SaveQuestCourseRuntime.position(ref,session.step)/SaveQuestCourseRuntime.route(ref).length*100)+'%';const art=$('sqm-art');art.hidden=review||session.step!==0;art.innerHTML=art.hidden?'':renderMoneyLessonArt(ref.index,'current');
    body.innerHTML=(!review&&session.step!==5?'<p class="sqm-scenario">Practice scenario</p>':'')+c.html;feedback(session.feedback[session.step]||'',!!session.ready[session.step]);
    back.hidden=review||session.step===0;next.disabled=!review&&!canContinue();next.textContent=review?'Back to the building':session.step===5?(ref.index===2?'Set my savings goal':'Complete lesson'):ref.index===0&&session.step===0?'View transactions':ref.index===1&&session.step===0?'Work it out':'Continue';
    if(!review&&persist)sessions.save(ref.key,session);
    if(globalThis.lucide)lucide.createIcons({attrs:{width:18,height:18}});
    SaveQuestCourseRuntime.present(root,dialog,'sqm',session,review,resetScroll);
  }
  function content(){
    const page=originalContent(),li=ref.index,s=session.step;
    if(s===5){
      if(li===0)return {title:'Your balance is 110.',html:ledger([['Starting money','20'],['Money received','150'],['Spending','60'],['Left','110','sqm-row-total']])+para('Start with what you already had. Add money received, then subtract spending.')};
      if(li===1){const chosen=SaveQuestMoneyModel.purchaseChoice(session.answers[3]);return {title:'Keep the choice and its consequence together.',html:(chosen?ledger([['Your purchase',chosen.spend],['Into savings',chosen.save],['Still available',chosen.left,'sqm-row-total']])+para(chosen.text):para('A game for 60 and savings of 40 need 100. With 90, the plan is 10 short.'))+para('Change the purchase, contribution or date deliberately. Enjoyment can stay in the plan.')};}
      return {title:'A target, a date and a contribution.',html:ledger([['Headphones','240'],['Already saved','80'],['Four equal contributions','4 × 40 = 160'],['Goal reached','240','sqm-row-total']])+para('If you can save only 30, change the target or allow more time. Moving money into the jar does not change the total you own.')+(review?'':para('Next: use your city money to set your own goal.'))};
    }
    if(s===0&&li===0)page.html+=para('Your balance is what you already had, plus money received, minus spending. Starting money is not new income.');
    if(s===0&&li===1)page.html+=para('Before buying, ask what you want, what will remain, and which other plans will change.');
    if(li===0&&s===2&&session.ready[2])page.html+=para('The snack and game add-on total 10 + 20 = 30. Tracking small purchases makes their combined cost visible.');
    return page;
  }
  function restoreSession(){
    if(review)return;
    const checked=SaveQuestCourseRuntime.restore(session,ref,quizzes,(q,index)=>q.correct.includes(index));
    if(ref.index===1&&SaveQuestMoneyModel.purchaseChoice(session.answers[3])){session.ready[3]=true;session.feedback[3]='Your choice has a consequence, not a score.';}
    if(ref.index===2){
      if(checked[2]){const error=SaveQuestMoneyModel.validateAllocation(session.allocation);session.ready[2]=!error;session.feedback[2]=error||'This plan fits: transport, a reserve and your goal are covered.';}
      if(session.transferred){session.ready[3]=true;session.feedback[3]='40 moved once. Wallet 60 + jar 120 = 180.';}
    }
    SaveQuestCourseRuntime.guard(session,ref,canContinue);
  }
  function canContinue(){const s=session.step;return !quizzes[ref.index+':'+s]&&!(ref.index===1&&s===3)&&!(ref.index===2&&(s===2||s===3))||!!session.ready[s];}
  function answer(index){const s=session.step,q=quizzes[ref.index+':'+s];if(!q||review)return;session.answers[s]=index;session.ready[s]=q.correct.includes(index);session.feedback[s]=q.feedback[index];render(false);}
  function transfer(){if(review||ref.index!==2||session.step!==3||session.transferred)return;session.transferred=true;session.ready[3]=true;session.feedback[3]='40 moved once. Wallet 60 + jar 120 = 180.';render(false);}
  body.addEventListener('click',event=>{
    const answerButton=event.target.closest('[data-answer]');if(answerButton){answer(Number(answerButton.dataset.answer));return;}
    const purchase=event.target.closest('[data-purchase]');if(purchase&&!review){const index=Number(purchase.dataset.purchase);session.answers[session.step]=index;session.ready[session.step]=!!SaveQuestMoneyModel.purchaseChoice(index);session.feedback[session.step]='Your choice has a consequence, not a score.';render(false);return;}
    if(event.target.closest('[data-check-plan]')&&!review){const error=SaveQuestMoneyModel.validateAllocation(session.allocation);session.ready[2]=!error;session.feedback[2]=error||'This plan fits: transport, a reserve and your goal are covered.';feedback(session.feedback[2],!error);next.disabled=!!error;sessions.save(ref.key,session);return;}
    if(event.target.closest('[data-transfer]'))transfer();
  });
  body.addEventListener('input',event=>{const el=event.target,key=el.dataset.allocation;if(!['transport','personal','reserve','goal'].includes(key)||review)return;session.allocation[key]=el.valueAsNumber;session.ready[2]=false;session.feedback[2]='';$('sqm-allocated').textContent=allocated()+' / 100';feedback('',false);next.disabled=true;sessions.save(ref.key,session);});
  body.addEventListener('dragstart',event=>{if(!event.target.closest('[data-transfer]')||session.transferred)return;event.dataTransfer.setData('text/plain','savequest-practice-transfer-40');event.dataTransfer.effectAllowed='move';});
  body.addEventListener('dragover',event=>{if(event.target.closest('[data-drop-jar]'))event.preventDefault();});
  body.addEventListener('drop',event=>{if(event.target.closest('[data-drop-jar]')){event.preventDefault();if(event.dataTransfer.getData('text/plain')==='savequest-practice-transfer-40')transfer();}});
  back.addEventListener('click',()=>{if(!review&&session.step>0){session.step=SaveQuestCourseRuntime.move(ref,session.step,-1);render();}});
  next.addEventListener('click',()=>{
    if(review){dialog.close();return;}
    if(!canContinue())return;
    if(session.step<5){session.step=SaveQuestCourseRuntime.move(ref,session.step,1);render();return;}
    const completedRef={...ref};
    if(options.onComplete(completedRef)){
      sessions.delete(completedRef.key);dialog.close();
      if(completedRef.index===2&&options.onOpenTool)options.onOpenTool();
    }
  });
  $('sqm-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{if(options.onClose)options.onClose();});
  return {getResumeStep(value){const saved=sessions.get(value.key);return saved?SaveQuestCourseRuntime.position(value,saved.step):null;},
    getRoute(value){return SaveQuestCourseRuntime.route(value);},open(value,completed=false){ref={...value};review=completed;if(review)session={step:5,answers:{},ready:{},feedback:{}};else{session=sessions.get(ref.key);if(!session){session={step:0,answers:{},ready:{},feedback:{},allocation:{transport:30,personal:30,reserve:10,goal:30},transferred:false};sessions.set(ref.key,session);}}restoreSession();render(true,false);dialog.showModal();},close(){dialog.close();}};
}
