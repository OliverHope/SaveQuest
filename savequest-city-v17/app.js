(function () {
  const root = document.getElementById('sq-boardgame');
  const $ = id => root.querySelector('#' + id);
  const lesson = (title, short, desc, question, answers, right) => ({ title, short, desc, question, answers, right: right || 0 });
  const modules = [
    {id:'money',name:'My Money',short:'My Money',icon:'house',color:'#b76f50',soft:'#f2ded0',kind:'main',unlock:'Savings goal',desc:'See where your money goes, choose your priorities and build a plan.',lessons:[
      lesson('Where does my money go?','Spending','Separate income, everyday spending and small purchases to see what is left.','What helps you understand what is left?',['Track income and spending','Look only at your latest purchase'],0),
      lesson('Buy now or save for something bigger?','Priorities','Compare what you want now with the things you want to save for. A plan can include both.','Before an unplanned purchase, what can you do?',['Ignore your savings goal','Compare it with your priorities'],1),
      lesson('My first savings goal','Your goal','Connect a target amount, a date and regular contributions. Leave room for unexpected expenses.','Which goal is easier to plan?',['Save some money someday','Save a chosen amount by a chosen date'],1)
    ]},
    {id:'bank',name:'Bank & Savings',short:'Bank & Savings',icon:'landmark',color:'#4f896c',soft:'#dcead9',kind:'main',unlock:'Deposits',desc:'Learn how deposits work and compare the conditions behind the interest rate.',lessons:[
      lesson('What does a bank do with my money?','The deposit','Read a deposit offer, keep near-term spending available and see what early closing changes.','What affects deposit interest?',['Amount, rate and time','Only the name of the bank'],0),
      lesson('What is behind the rate?','The rate','Work out interest for part of a year and choose an offer that fits your purchase date.','Which comparison is more useful?',['Rate, term and withdrawal rules','Only the biggest advertised rate'],0),
      lesson('What did I really earn?','Buying power','Explore annual compounding and compare a growing balance with the cost of the same purchases.','Does a bigger balance always buy more?',['Yes, every increase is a real gain','No, prices may have changed too'],1)
    ]},
    {id:'debt',name:'Borrow & Lend',short:'Borrow & Lend',icon:'hand-coins',color:'#6c78a9',soft:'#e0e3f2',kind:'main',unlock:'Bonds',desc:'Understand borrowing, lending and what happens when a borrower cannot repay.',lessons:[
      lesson('Buy now, pay later','Borrowing','Loans and instalments create future payments. Compare the total cost and the effect on a budget.','What should a payment plan include?',['Only the first payment','All payments and the total cost'],1),
      lesson('What if I am the lender?','Bonds','A bond is a loan to a company or government with its own payment and maturity conditions.','What are you doing when you buy a bond?',['Lending under stated conditions','Buying a guaranteed share of profit'],0),
      lesson('What if the debt is not repaid?','The risk','A borrower can fail to repay, and a bond price can change before maturity.','Is a promised payment the same as a guarantee?',['No, the borrower and terms still matter','Yes, a promise removes the risk'],0)
    ]},
    {id:'business',name:'Own a Business',short:'Own a Business',icon:'building-2',color:'#c49341',soft:'#f1e4c4',kind:'main',unlock:'Shares',desc:'Explore owning a small part of a company and living with an uncertain result.',lessons:[
      lesson('What does owning part of a company mean?','Ownership','A share represents ownership in a business. Its role differs from lending through a bond.','What does a share represent?',['An ownership stake','A fixed repayment promise'],0),
      lesson('Why does the price change?','Prices','Business results, news and expectations can change what buyers will pay. Gains are not guaranteed.','Can a share price fall?',['No, a real business can only grow','Yes, results and expectations change'],1),
      lesson('A plan or a chase for hype?','Your plan','Compare a decision with your goal, time horizon and the losses you could accept.','Is past popularity enough to choose?',['Yes, a popular company is a safe answer','No, compare the choice with your plan'],1)
    ]},
    {id:'portfolio',name:'Build a Portfolio',short:'Build a Portfolio',icon:'chart-pie',color:'#4e9290',soft:'#d7e9e4',kind:'main',unlock:'Funds & allocation view',desc:'Bring your tools together and judge the result of the whole portfolio.',lessons:[
      lesson('One company or a whole collection?','Funds','Funds combine different assets. Explore diversification, how a fund works and its costs.','What is useful to check in a fund?',['Its holdings, risks and costs','Only its name and colour'],0),
      lesson('Every tool has a job','Allocation','Match available money, deposits, bonds and shares to different goals.','Should every goal use the same tool?',['Not necessarily: goals and timing differ','Yes, one tool suits every goal'],0),
      lesson('What changed, and what next?','Review','Review the full portfolio and decide whether your plan needs an adjustment. A lucky return is not proof of a good decision.','Does one lucky gain prove the plan was good?',['Yes, the result tells the whole story','No, review the reasoning and the risks'],1)
    ]},
    {id:'flags',name:'Red Flags',short:'Red Flags',icon:'flag',color:'#bf705b',soft:'#f0dcd2',kind:'side',unlock:'Safety checklist',desc:'Pause suspicious offers and check the organisation and its terms independently.',lessons:[
      lesson('Red flags in an offer','Red flags','Spot risk-free promises, time pressure and missing terms. Then check independently.','',[],0)
    ]},
    {id:'pause',name:'Pause & Check',short:'Pause & Check',icon:'clock-3',color:'#9680ae',soft:'#e9e0ef',kind:'side',unlock:'Action plan',desc:'Recognise fear, urgency and isolation. End the conversation and get trusted help.',lessons:[
      lesson('Do not be rushed','Take a pause','Check an urgent bank call and a friend’s request. Learn what to do if it already happened.','',[],0)
    ]},
    {id:'security',name:'Protect Your Data',short:'Protect Your Data',icon:'shield-check',color:'#6f8596',soft:'#dfe7ed',kind:'side',unlock:'Data checklist',desc:'Share only what a task needs and keep account access under your control.',lessons:[
      lesson('Data under lock','Protect access','Choose only the data an email subscription needs and respond to an unexpected login request.','',[],0)
    ]}
  ];
  const byId = Object.assign(Object.create(null),Object.fromEntries(modules.map(m => [m.id, m])));
  const mainModules = modules.filter(m => m.kind === 'main');
  const mainRoute = mainModules.flatMap(m => m.lessons.map((_,i) => ({id:m.id,index:i,key:m.id+':'+i})));
  const version = 'module-buildings-city-v7';
  const uiVersion = 'city-financial-hub-v15';
  const stored = window.openai && window.openai.widgetState && window.openai.widgetState.privateContent;
  const legacy = stored && stored.version === 'module-buildings-city-v2';
  const previous = stored && stored.version === 'module-buildings-city-v4';
  const lastVersion = stored && ['module-buildings-city-v5','module-buildings-city-v6'].includes(stored.version);
  const compatible = stored && (stored.version === version || lastVersion || previous || legacy);
  const avatars=globalThis.SaveQuestAvatars,online=globalThis.SaveQuestOnline;
  let profile=avatars.validate(compatible&&stored.profile)||{name:'Player',avatar:'fox'};
  let profileDraft={...profile},profileDirty=false,profileSaving=false,profileRequest=0;
  let leaderboardRequest=0,leaderboardTimer=null,leaderboardOpener=null;
  let unsubscribeOnline=null,syncConflict=false;
  const state = {prototypeAccess:!!(stored&&['module-buildings-city-v6',version].includes(stored.version)&&stored.prototypeAccess===true),prototypeDone:[],mainDone:compatible&&Number.isInteger(stored.mainDone)?Math.max(0,Math.min(legacy?3:previous?6:15,stored.mainDone)):0,sideDone:{flags:0,pause:0,security:0},active:compatible?stored.active:'money:0',selected:compatible&&byId[stored.selected]?stored.selected:'money',window:compatible&&Number.isInteger(stored.window)?stored.window:0,view:compatible&&!legacy&&['city','building','market'].includes(stored.view)?stored.view:'city'};
  if(compatible&&['module-buildings-city-v6',version].includes(stored.version)&&stored.sideDone)Object.keys(state.sideDone).forEach(id=>{state.sideDone[id]=Number.isInteger(stored.sideDone[id])?Math.max(0,Math.min(1,stored.sideDone[id])):0;});
  if(stored&&['module-buildings-city-v6',version].includes(stored.version)&&Array.isArray(stored.prototypeDone))state.prototypeDone=[...new Set(stored.prototypeDone.filter(key=>typeof key==='string'&&mainRoute.some(ref=>ref.key===key)))];
  const totalLessons=modules.reduce((n,m)=>n+m.lessons.length,0);
  let engine = null, completionNotice = '', completionModule = null, completionCuePending = false;
  const mainNext = () => mainRoute[state.mainDone] || null;
  function parseKey(key){if(typeof key!=='string')return null;const p=key.split(':'),m=byId[p[0]],i=Number(p[1]);return p.length===2&&/^[0-9]+$/.test(p[1])&&m&&Number.isInteger(i)&&i>=0&&i<m.lessons.length?{id:m.id,index:i,key:m.id+':'+i}:null;}
  const mainIndex = ref => mainRoute.findIndex(r=>r.key===ref.key);
  const completedIn = m => m.kind==='side'?state.sideDone[m.id]:m.lessons.filter((_,index)=>isDone({id:m.id,index,key:m.id+':'+index})).length;
  const isDone = ref => byId[ref.id].kind==='side'?ref.index<state.sideDone[ref.id]:mainIndex(ref)<state.mainDone||state.prototypeDone.includes(ref.key);
  function fallbackActive(){if(mainNext())return mainNext().key;for(const m of modules.filter(x=>x.kind==='side'))if(state.sideDone[m.id]<m.lessons.length)return m.id+':'+state.sideDone[m.id];return null;}
  function normalise(){while(mainNext()&&state.prototypeDone.includes(mainNext().key))state.mainDone++;state.prototypeDone=state.prototypeDone.filter(key=>mainRoute.findIndex(ref=>ref.key===key)>=state.mainDone);const a=parseKey(state.active);if(!a||isDone(a)||(byId[a.id].kind==='main'&&!state.prototypeAccess&&(!mainNext()||a.key!==mainNext().key))||(byId[a.id].kind==='side'&&a.index!==state.sideDone[a.id]))state.active=fallbackActive();else state.active=a.key;state.window=Math.max(0,Math.min(byId[state.selected].lessons.length-1,state.window));const selectedRef={id:state.selected,index:state.window,key:state.selected+':'+state.window};if(statusOf(selectedRef)==='locked'){const m=byId[state.selected],active=parseKey(state.active),available=m.lessons.map((_,index)=>({id:m.id,index,key:m.id+':'+index})).filter(ref=>statusOf(ref)!=='locked');if(available.length)state.window=active&&active.id===m.id?active.index:available[available.length-1].index;}}
  normalise();
  function statusOf(ref){if(isDone(ref))return 'completed';if(ref.key===state.active)return 'current';if(mainNext()&&ref.key===mainNext().key)return 'paused';if(byId[ref.id].kind==='side'&&ref.index===state.sideDone[ref.id])return 'side';if(state.prototypeAccess)return 'available';return 'locked';}
  const totalDone = () => state.mainDone+state.prototypeDone.length+Object.values(state.sideDone).reduce((a,b)=>a+b,0);
  const icon = name => '<i data-lucide="'+name+'" aria-hidden="true"></i>';
  const instruments=new Map(SaveQuestHubModel.catalog.filter(a=>!a.future).map(a=>[a.id,a]));
  const shares=[...instruments.values()].filter(a=>a.category==='stocks');
  const credits=c=>(c/100).toLocaleString('en-US',{minimumFractionDigits:c%100?2:0,maximumFractionDigits:2});
  const toolNames={money:'savings goals',bank:'deposits',debt:'bonds',business:'shares',portfolio:'funds'};
  const rate=bps=>Number((bps/100).toFixed(2))+'%';
  const priceLesson={id:'business',index:1,key:'business:1'};
  // Keep the instrument that sent the player here while this window is open.
  // A new monthly price must not silently switch a lesson to another company.
  let lessonAsset=null;
  let reserveFunds=null;
  function showPercent(element,value){
    const change=Number.isFinite(value)?Number(value.toFixed(2)):null;
    element.className=change>0?'sqb-gain':change<0?'sqb-loss':'';
    element.textContent=change===null?'—':(change>0?'+':change<0?'−':'')+Math.abs(change).toFixed(2)+'%';
  }
  function lastMonth(series){
    const last=series.at(-1),prior=series.at(-2);
    return prior&&last[0]-prior[0]===1?(last[1]/prior[1]-1)*100:null;
  }
  function mover(hub){
    let best=null;
    for(const asset of shares){
      const change=lastMonth(hub.priceHistory[asset.id]);
      if(change!==null&&(!best||Math.abs(change)>Math.abs(best.change)))best={asset,change};
    }
    return best;
  }
  let cityPulse=null;
  function renderCityMarket(hub){
    cityPulse=saveQuestCityPulse(hub);
    $('sqb-city-cycle').textContent=cityPulse.cycle;
    const stage=$('sqb-board-stage');
    stage.dataset.phase=cityPulse.phase;
    stage.dataset.activity=cityPulse.activity;
    stage.dataset.tech=cityPulse.tech;
    stage.dataset.works=cityPulse.works;
    stage.dataset.technology=cityPulse.technology;
    stage.dataset.headline=cityPulse.district||'';
    stage.style.setProperty('--sq-traffic-duration',String(1/cityPulse.pace));
    const description=hub.macro.name+'. Technology '+(cityPulse.tech==='up'?'rising':cityPulse.tech==='down'?'falling':'stable')+'.';
    $('sqb-webgl-host').setAttribute('aria-label','Interactive three-dimensional learning city. '+description);
    $('sqb-market-month').parentNode.setAttribute('aria-label','Month '+hub.tick+'. '+description);
    const task=$('sqb-challenges'),quest=hub.lab?.quest;
    task.dataset.status=quest?(quest.result?(quest.result[0]?'won':'ended'):'running'):'idle';
    task.setAttribute('aria-label',quest?'Challenges · '+SaveQuestInvestor.rule(quest.id).name:'Challenges');
    const series=SaveQuestCharts.indexSeries(hub),points=series.filter(p=>p[0]>=hub.tick-12);
    $('sqb-market-month').textContent=String(hub.tick);
    $('sqb-market-rate').textContent=rate(hub.macro.interestBps);
    $('sqb-market-inflation').textContent=rate(hub.macro.inflationBps);
    showPercent($('sqb-index-change'),lastMonth(series));
    const values=points.map(p=>p[1]),low=Math.min(...values),high=Math.max(...values);
    const line=points.length<2?'':points.map(([month,level],i)=>{
      const x=2+70*(month-points[0][0])/(points.at(-1)[0]-points[0][0]);
      const y=high>low?21-18*(level-low)/(high-low):12;
      return (i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);
    }).join(' ');
    $('sqb-index-line').setAttribute('d',line);
    $('sqb-market-index').setAttribute('aria-label','Open market. Month '+hub.tick+'. SaveQuest Index '+$('sqb-index-change').textContent+' over the last month.');
    const top=mover(hub),button=$('sqb-market-mover');
    button.hidden=!top;
    if(!top)return;
    const {asset,change}=top,lesson=statusOf(priceLesson)!=='locked';
    if(button.dataset.asset!==asset.id){
      button.dataset.asset=asset.id;
      $('sqb-mover-logo').innerHTML=SaveQuestBrand.icon(asset.id);
      $('sqb-mover-name').textContent=asset.name;
    }
    showPercent($('sqb-mover-change'),change);
    $('sqb-mover-action').textContent=lesson?'Prices lesson':'View quote';
    button.setAttribute('aria-label','Biggest stock move this month. '+asset.name+' '+$('sqb-mover-change').textContent+'. '+(lesson?'Open the lesson on price changes.':'View quote in Financial Hub.'));
  }
  function lessonStates(){return Object.fromEntries(modules.map(m=>[m.id,m.lessons.map((_,index)=>statusOf({id:m.id,index,key:m.id+':'+index}))]));}
  function lockReason(m,index){if(m.kind==='main'&&mainModules.indexOf(m)>0&&mainNext()&&mainIndex({key:m.id+':'+index})>mainIndex(mainNext())&&mainModules.indexOf(m)>mainModules.findIndex(item=>item.id===mainNext().id))return 'Complete '+mainModules[mainModules.indexOf(m)-1].name+' to open this building.';return 'Complete lesson '+index+' in '+m.name+' to open this window.';}
  function icons(){if(globalThis.lucide)lucide.createIcons({attrs:{width:16,height:16}});}
  function save(){
    const hub=financialHub.getState(),totals=SaveQuestHubModel.metrics(hub);
    const snapshot={version,uiVersion,profile:{...profile},mainDone:state.mainDone,prototypeAccess:state.prototypeAccess,prototypeDone:[...state.prototypeDone],sideDone:{...state.sideDone},active:state.active,selected:state.selected,window:state.window,view:state.view,lessonSessions:lessonStore.getState(),hubSimulation:hub};
    if(!window.openai?.setWidgetState)return;
    const widget={
      modelContent:{profile:{...profile},prototypeAccess:state.prototypeAccess,completedLessons:totalDone(),currentLesson:state.active,selectedModule:state.selected,selectedWindow:state.window+1,view:state.view,unlockedTools:mainModules.filter(m=>completedIn(m)===3).map(m=>m.unlock),financialHub:{prototypeToolsAccess:hub.prototypeToolsAccess===true,tick:hub.tick,totalCredits:totals.totalCents/100,availableCredits:totals.availableCashCents/100,investmentResultCredits:totals.returnCents/100,learningCredits:hub.rewardsCents/100,holdings:Object.entries(hub.holdings).map(([id,h])=>({id,quantity:h.quantity})),goals:hub.goals.length}},privateContent:snapshot
    };
    const encoder=new TextEncoder();
    const bytes=()=>encoder.encode(JSON.stringify(widget)).length;
    if(bytes()>=16000){
      snapshot.hubSimulation=SaveQuestHubModel.compactHistory(hub);
      if(bytes()>=16384)widget.modelContent=null;
    }
    return window.openai.setWidgetState(widget).catch(()=>{});
  }
  function openBuilding(id,index,assetId){
    if(id==='leaderboard'){openLeaderboard();return;}
    const m=byId[id];if(!m)return;
    const target=Number.isInteger(index)?parseKey(id+':'+index):null,active=parseKey(state.active);
    state.selected=id;
    state.window=target&&statusOf(target)!=='locked'?index:active&&active.id===id?active.index:Math.min(completedIn(m),m.lessons.length-1);
    const asset=instruments.get(assetId);lessonAsset=asset&&asset.moduleId===id?asset:null;
    $('sqb-reserve-sample').hidden=true;
    state.view='building';render();save();
  }
  function fromMarket(id,index,assetId){
    if(!byId[id])return;
    financialHub.closeOverlays();
    if(index===undefined&&state.selected===id&&assetId&&lessonAsset?.id===assetId)index=state.window;
    openBuilding(id,index,assetId);
    $('sqb-building-title').focus();
  }
  function current(){const a=parseKey(state.active);if(a)openBuilding(a.id);else{state.view='market';render();save();}}
  function selectWindow(index){const target=Math.max(0,Math.min(byId[state.selected].lessons.length-1,index));if(statusOf({id:state.selected,index:target,key:state.selected+':'+target})==='locked')return;if(target!==state.window)lessonAsset=null;state.window=target;render();save();}
  const examples={
    bank:['short','standard','long'],
    debt:['sovereign','corporate','highyield'],
    business:['pixel','pixel','pixel'],
    portfolio:['broad','balanced','broad']
  };
  function exampleFor(hub,id,index,asset){
    const m=SaveQuestHubModel.metrics(hub),cash=m.availableCashCents;
    if(id==='money'){
      const goal=hub.goals.filter(g=>!g.spent).sort((a,b)=>a.deadlineTick-b.deadlineTick)[0];
      if(index===0)return {title:credits(cash)+' credits available',body:m.reservedCents?credits(m.reservedCents)+' more are set aside for goals.':'How much could you set aside and still cover your expenses?'};
      if(index===1)return {title:'A 50-credit purchase',body:cash>=5000?'You’d have '+credits(cash-5000)+' credits left without touching your reserves.':'You’d need '+credits(5000-cash)+' more credits to leave your reserves intact.'};
      return goal?{title:goal.name,body:credits(goal.reservedCents)+' of '+credits(goal.targetCents)+' credits set aside · due in month '+goal.deadlineTick+'.'}:
        {title:'Your first goal',body:'You have '+credits(cash)+' credits available. How much will you set aside?'};
    }
    if(id==='bank'){
      const offer=SaveQuestCharts.depositForecast(hub,asset,'100');
      const title=asset.termTicks+' months at '+rate(offer.rateBps)+' a year';
      if(index===2)return {title,body:'Annual inflation is '+rate(hub.macro.inflationBps)+'. Will the interest keep up?'};
      return {title,body:'100 credits would earn '+credits(offer.interestCents)+' in interest by month '+offer.maturityTick+'.'+(index===0?' Close early and you earn nothing.':'')};
    }
    const {name:title,id:code}=asset,quote=SaveQuestHubModel.orderQuote(hub,code);
    if(id==='debt'){
      const issue=hub.bondIssues[code];
      if(issue.delayedUntil)return {title,body:'Repayment is overdue. The next payment review is in month '+issue.delayedUntil+'.'};
      if(index===0)return {title,body:'The issuer owes '+credits(asset.faceCents)+' credits per bond in month '+issue.maturityTick+', plus interest.'};
      if(index===1)return {title,body:'You’d pay '+credits(quote.askCents)+' credits for a bond with a face value of '+credits(asset.faceCents)+'.'};
      const {yieldPct}=SaveQuestHubModel.quoteContext(hub,code);
      return {title,body:asset.risk+' risk'+(yieldPct===null?'':' · '+yieldPct.toFixed(2)+'% indicative annual yield if the issuer pays in full and on time.')};
    }
    if(id==='business'){
      if(index===0)return {title,body:'One share costs '+credits(quote.askCents)+' credits to buy. You could sell it now for '+credits(quote.bidCents)+'.'};
      if(index===1){
        const context=SaveQuestHubModel.quoteContext(hub,code),change=lastMonth(hub.priceHistory[code]);
        const market=lastMonth(SaveQuestCharts.indexSeries(hub));
        const gap=change===null||market===null?null:Number((change-market).toFixed(2));
        const body=gap===null?'Compare the stock with the SaveQuest Index.':gap===0?'Matched the index this month.':
          Math.abs(gap).toFixed(2)+' percentage points '+(gap>0?'above':'below')+' the index this month.';
        return {title,change,body:body+(context.eventId?' '+context.driver:'')};
      }
      const held=hub.holdings[code]?.quantity;
      return {title,body:'A 10% drop would cost '+credits(Math.round(quote.midCents*(held||1)*.1))+' credits '+(held?'on your position.':'per share.')};
    }
    if(index===2&&code==='broad'&&!m.benchmarks.unavailable&&!m.benchmarks.fundShortfallCents){
      return {title:'Your return',change:m.returnPct,body:'Total value '+credits(m.totalCents)+' credits. The same cash flows in '+title+' would be worth '+credits(m.benchmarks.fundCents)+'.'};
    }
    const count=Object.keys(asset.weights).length;
    if(index===1){
      const positions=Object.entries(asset.weights).map(([k,w])=>({type:instruments.get(k).category,value:w*hub.prices[k]/hub.fundReferences[k]}));
      const sum=rows=>rows.reduce((total,row)=>total+row.value,0);
      const stocks=Math.round(100*sum(positions.filter(p=>p.type==='stocks'))/sum(positions));
      return {title,body:stocks+'% stocks · '+(100-stocks)+'% bonds. You have '+credits(cash)+' credits available.'};
    }
    return {title,body:'One unit costs '+credits(quote.askCents)+' credits and spreads your money across '+count+' holdings.'};
  }
  function renderReserveSample(){
    if(!reserveFunds)return;
    const slider=$('sqb-reserve-percent'),amount=Math.round(reserveFunds.availableCashCents*Number(slider.value)/100);
    const label=slider.value+'% ('+credits(amount)+' credits)';
    slider.setAttribute('aria-valuetext',label);
    $('sqb-reserve-result').textContent=label+' set aside · '+credits(reserveFunds.availableCashCents-amount)+' available · '+credits(reserveFunds.totalCents)+' total';
  }
  function renderLessonMarket(hub){
    const {selected:id,window:index}=state,m=byId[id],panel=$('sqb-lesson-market');
    const locked=statusOf({id,index,key:id+':'+index})==='locked';
    const deposit=$('sqb-open-deposit'),tool=$('sqb-open-market-tool'),preview=$('sqb-preview-tool');
    panel.hidden=locked||m.kind!=='main';
    const complete=completedIn(m)===m.lessons.length,canUse=complete||hub.prototypeToolsAccess;
    deposit.hidden=panel.hidden||!canUse||id!=='bank';
    tool.hidden=panel.hidden||!canUse||id==='bank';
    preview.hidden=panel.hidden||canUse;
    const sample=$('sqb-reserve-sample');
    if(preview.hidden||id!=='money')sample.hidden=true;
    if(panel.hidden)return;
    if(lessonAsset?.moduleId!==id){
      lessonAsset=id==='business'&&index===1?mover(hub)?.asset:instruments.get(examples[id]?.[index]);
      if(id==='business'&&!lessonAsset)lessonAsset=instruments.get('pixel');
    }
    const {title,body,change}=exampleFor(hub,id,index,lessonAsset);
    const code=lessonAsset?.id||'goals';
    if(panel.dataset.asset!==code){
      panel.dataset.asset=code;
      $('sqb-lesson-mark').innerHTML=lessonAsset?SaveQuestBrand.icon(code):SaveQuestLessonIcon('money',2,'current');
    }
    $('sqb-lesson-market-title').textContent=title;
    $('sqb-lesson-market-example').textContent=body;
    const delta=$('sqb-lesson-market-change');delta.hidden=!Number.isFinite(change);
    if(!delta.hidden)showPercent(delta,change);
    if(id==='money'&&!canUse){
      reserveFunds=SaveQuestHubModel.metrics(hub);
      preview.textContent=sample.hidden?'Try a reserve':'Close example';
      preview.setAttribute('aria-expanded',String(!sample.hidden));
      preview.setAttribute('aria-controls',sample.id);
      if(!sample.hidden)renderReserveSample();
    }else{
      preview.removeAttribute('aria-expanded');preview.removeAttribute('aria-controls');
      preview.textContent=id==='bank'?'See forecast':'View quote';
    }
    const practice=complete&&SaveQuestHubModel.practiceTask(hub,id);
    const action=practice?.phase==='question'?'Finish practice':({money:'Open goals',bank:'View deposit',debt:'View bond',business:'View stock',portfolio:'View fund'})[id];
    (id==='bank'?deposit:tool).textContent=action;
    const remaining=m.lessons.length-completedIn(m);
    $('sqb-module-unlock-note').textContent=canUse?'':remaining+' lesson'+(remaining===1?'':'s')+' to unlock '+toolNames[id]+'.';
  }
  function renderBuilding(){
    const m=byId[state.selected],ref={id:m.id,index:state.window,key:m.id+':'+state.window},l=m.lessons[state.window],status=statusOf(ref);
    root.style.setProperty('--sqb-module',m.color);
    root.style.setProperty('--sqb-module-soft','light-dark('+m.soft+', #394638)');
    $('sqb-building-title').textContent=m.name;
    $('sqb-building-description').textContent=m.desc;
    $('sqb-building-kind').innerHTML=m.kind==='side'?icon('sparkles')+' Optional lesson':'';
    $('sqb-building-kind').hidden=m.kind!=='side';
    const selectors=$('sqb-window-selectors');selectors.replaceChildren();
    selectors.classList.toggle('sqb-one-window',m.lessons.length===1);
    m.lessons.forEach((item,index)=>{
      const s=statusOf({id:m.id,index,key:m.id+':'+index}),button=document.createElement('button');
      button.type='button';button.disabled=s==='locked';
      button.className='sqb-window-button cursor-interaction'+(s==='locked'?' sqb-window-locked':'');
      button.setAttribute('aria-pressed',String(index===state.window));
      button.setAttribute('aria-label','Lesson '+(index+1)+': '+item.title+'. '+(s==='paused'?'Available main lesson':s==='side'?'Optional lesson':s));
      button.innerHTML='<span class="sqb-window-thumbnail" data-window-status="'+s+'">'+SaveQuestLessonIcon(m.id,index,s)+(s==='completed'?'<span class="sqb-window-complete" aria-hidden="true">'+icon('check')+'</span>':'')+'</span><strong>'+item.short+'</strong>';
      button.addEventListener('click',()=>selectWindow(index));selectors.appendChild(button);
    });
    $('sqb-selected-lesson').classList.toggle('sqb-is-locked',status==='locked');
    $('sqb-lesson-title').textContent=status==='locked'?'This module opens later':l.title;
    $('sqb-lesson-description').textContent=status==='locked'?lockReason(m,state.window):l.desc;
    const action=$('sqb-lesson-action'),resume=courses[m.id]?courses[m.id].getResumeStep(ref):null;
    action.hidden=status==='locked';action.disabled=false;
    action.querySelector('span').textContent=status==='completed'?'Review lesson':status==='side'?'Start optional lesson':resume?'Continue lesson':'Start lesson';
    $('sqb-available-lesson').hidden=status!=='locked';
    renderLessonMarket(financialHub.getState());
  }
  function renderMarket(){if(financialHub.refresh)financialHub.refresh();}

  function positionFallbackLabels(){
    const host=$('sqb-board-fallback');if(!host.getBoundingClientRect)return;
    const rect=host.getBoundingClientRect(),scale=Math.min(rect.width/1400,rect.height/1000);if(!scale)return;
    const labels=Array.from(host.querySelectorAll('.sqb-fallback-marker')).map(button=>({button,x:(rect.width-1400*scale)/2+Number(button.dataset.cityX)*scale,y:(rect.height-1000*scale)/2+Number(button.dataset.cityY)*scale,w:button.offsetWidth||90,h:button.offsetHeight||27}));
    for(let pass=0;pass<24;pass++)for(let i=0;i<labels.length;i++){
      const a=labels[i];for(let j=i+1;j<labels.length;j++){
        const b=labels[j],dx=a.x-b.x,dy=a.y-b.y,ox=(a.w+b.w)/2+5-Math.abs(dx),oy=(a.h+b.h)/2+5-Math.abs(dy);
        if(ox>0&&oy>0){if(oy<ox){const sign=dy?Math.sign(dy):1;a.y+=sign*oy*.52;b.y-=sign*oy*.52;}else{const sign=dx?Math.sign(dx):1;a.x+=sign*ox*.52;b.x-=sign*ox*.52;}}
      }
      a.x=Math.max(a.w/2+6,Math.min(rect.width-a.w/2-6,a.x));a.y=Math.max(a.h/2+8,Math.min(rect.height-a.h/2-32,a.y));
    }
    labels.forEach(({button,x,y})=>{button.style.left=x.toFixed(1)+'px';button.style.top=y.toFixed(1)+'px';});
  }
  function updateFallback(){
    const a=parseKey(state.active),states=lessonStates(),host=$('sqb-board-fallback');
    host.querySelectorAll('[data-module]').forEach(button=>{
      const m=byId[button.dataset.module],current=!!a&&a.id===m.id,selected=state.view==='building'&&state.selected===m.id,done=completedIn(m)===m.lessons.length,locked=m.kind==='main'&&states[m.id].every(s=>s==='locked');
      button.classList.toggle('sqb-marker--current',current);button.classList.toggle('sqb-marker--selected',selected);button.classList.toggle('sqb-marker--completed',done);button.classList.toggle('sqb-marker--locked',locked);
      button.setAttribute('aria-pressed',String(selected));if(current)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');
      const headline=cityPulse?.district===m.id?cityPulse.headline:'';
      if(headline)button.dataset.headline=headline;else button.removeAttribute('data-headline');
      button.setAttribute('aria-label',m.name+(m.kind==='side'?', optional lesson':'')+(done?', completed':locked?', locked building':current?', current module':'')+', '+m.lessons.length+' lesson windows'+(headline?'. '+headline:''));
    });
    host.querySelectorAll('[data-lesson-window]').forEach(node=>{
      const ref=parseKey(node.dataset.lessonWindow);if(!ref)return;const s=statusOf(ref),selected=state.view==='building'&&state.selected===ref.id;
      node.dataset.windowState=s;const glass=node.querySelector('.sq-city-lesson-glass');
      if(glass)glass.setAttribute('fill',s==='completed'?'#b9d1a9':s==='current'?'#ffe4a0':selected&&s!=='locked'?'#b9cbc0':'#83b3b0');
    });
    host.querySelectorAll('[data-lesson-lock]').forEach(node=>{const ref=parseKey(node.dataset.lessonLock);node.style.display=ref&&statusOf(ref)==='locked'?'':'none';});
    host.querySelectorAll('[data-city-reward]').forEach(node=>{
      const m=byId[node.dataset.cityReward],complete=m&&m.kind==='main'&&completedIn(m)===m.lessons.length;
      node.style.display=complete?'':'none';
      $('sq-tower-'+m.id).classList.toggle('sq-complete',complete);
    });
    positionFallbackLabels();
  }
  function updateScene(){
    if(!engine)return;const a=parseKey(state.active);
    engine.setState({economy:cityPulse,selectedModule:state.view==='building'?state.selected:null,currentModule:a?a.id:null,currentLessonIndex:a?a.index:0,completedModules:modules.filter(m=>completedIn(m)===m.lessons.length).map(m=>m.id),lessonStates:lessonStates()});
    if(engine.setVisible)engine.setVisible(state.view==='city');
  }
  function rewardArt(){
    if(!completionModule)return icon('circle-check');
    const m=byId[completionModule];
    return '<svg viewBox="0 0 64 64" fill="none" style="--sqb-module:'+m.color+';--sqb-module-soft:light-dark('+m.soft+',#394638)"><path d="M13 57V18L37 10L50 19V57" fill="var(--sqb-module)"/><path d="M13 18L37 10L50 19L27 27Z" fill="var(--sqb-module-soft)"/><path d="M27 27V57" stroke="var(--sqb-paper)" stroke-opacity=".5"/><path d="M19 30V35M19 42V47M34 30V35M42 26V31M34 42V47M42 38V43" stroke="var(--sqb-paper)" stroke-width="4"/><path d="M9 57H55" stroke="var(--sqb-accent)" stroke-width="3"/><path d="M52 56V47" stroke="var(--sqb-accent)" stroke-width="3"/><circle cx="52" cy="43" r="7" fill="var(--sqb-accent)"/><path d="M35 10V4M31 7H39" stroke="var(--sqb-gold)" stroke-width="2"/></svg>';
  }
  function render(){
    normalise();
    $('sqb-prototype-toggle').setAttribute('aria-pressed',String(state.prototypeAccess));
    $('sqb-prototype-toggle').querySelector('span').textContent=state.prototypeAccess?'Restore lesson order':'Unlock all lessons · prototype';
    $('sqb-completion-notice').hidden=!completionNotice;$('sqb-completion-message').textContent=completionNotice;
    if(completionModule){$('sqb-completion-notice').style.setProperty('--sqb-module',byId[completionModule].color);$('sqb-completion-notice').style.setProperty('--sqb-module-soft','light-dark('+byId[completionModule].soft+', #394638)');}
    $('sqb-completion-art').innerHTML=rewardArt();
    $('sqb-city-view').hidden=state.view!=='city';$('sqb-building-view').hidden=state.view!=='building';$('sqb-market-view').hidden=state.view!=='market';
    $('sqb-total-progress').textContent=totalDone()+' / '+totalLessons;
    const a=parseKey(state.active),m=a?byId[a.id]:byId.portfolio;
    $('sqb-footer-name').textContent=a?m.lessons[a.index].title:'Your city, unlocked';
    $('sqb-footer-subtitle').textContent=a?m.name+(m.kind==='main'?' · Unlock '+toolNames[m.id]:''):'Explore your financial tools';
    $('sqb-footer-icon').innerHTML=icon(m.icon);$('sqb-continue-label').textContent=a?'Continue lesson':'Explore my money';
    root.querySelectorAll('.sqb-bottom-nav [data-action]').forEach(button=>{
      const active=button.dataset.action===(state.view==='building'?'city':state.view);
      button.classList.toggle('sqb-nav-active',active);if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
    });
    if(state.view==='city')renderCityMarket(financialHub.getState());
    if(state.view==='building')renderBuilding();if(state.view==='market')renderMarket();
    financialHub.setActive(state.view==='market');renderProfileAvatar();if($('sqb-profile-dialog').open)renderProfile();updateScene();updateFallback();icons();
  }
  function activate(ref){state.active=ref.key;state.selected=ref.id;state.window=ref.index;render();save();}
  const lessonStore=createSaveQuestCourseStore(compatible?stored.lessonSessions:null,save);
  const moneyCourse=createMoneyCourse(root,{sessionStore:lessonStore,onComplete:completeLessonRef,onOpenTool:()=>openTool('money'),onClose:()=>{if(state.view==='building')renderBuilding();icons();}});
  const financialHub=createFinancialHub(root,{
    initialState:compatible&&stored.version===version?stored.hubSimulation:null,
    legacyBank:compatible?stored.bankSimulation:null,legacyMarket:compatible?stored.marketSimulation:null,
    completedModules:mainModules.filter(m=>completedIn(m)===3).map(m=>m.id),
    getModuleProgress:id=>byId[id]?completedIn(byId[id]):0,
    onGoToModule:fromMarket,onOpenHub:()=>{closeRootDialogs();state.view='market';render();save();},onChange:()=>{
      if(state.view==='city'){renderCityMarket(financialHub.getState());updateScene();updateFallback();}
      if(state.view==='building')renderLessonMarket(financialHub.getState());
      save();if($('sqb-profile-dialog').open)renderProfile();if($('sqb-leaderboard-dialog').open&&!online)refreshLeaderboard();
    }
  });
  $('sqb-challenges').addEventListener('click',()=>{
    state.view='market';render();financialHub.openChallenges();save();
  });
  function openTool(id,assetId,preview=false){
    if(byId[id]?.kind!=='main')return false;
    if(!preview&&completedIn(byId[id])!==byId[id].lessons.length&&!financialHub.getState().prototypeToolsAccess)return false;
    state.view='market';render();financialHub.openModule(id,completionCuePending&&completionModule===id?{moduleId:id,text:completionNotice,art:rewardArt()}:null,assetId);completionCuePending=false;save();return true;
  }
  const bankCourse=createBankCourse(root,{sessionStore:lessonStore,onComplete:completeLessonRef,onOpenDeposit:()=>openTool('bank'),onClose:()=>{if(state.view==='building')renderBuilding();icons();}});
  const courseOptions=id=>({sessionStore:lessonStore,onComplete:completeLessonRef,onOpenTool:()=>openTool(id),onClose:()=>{if(state.view==='building')renderBuilding();icons();}});
  const debtCourse=createDebtCourse(root,courseOptions('debt'));
  const equityCourse=createEquityCourse(root,courseOptions('business'));
  const portfolioCourse=createPortfolioCourse(root,courseOptions('portfolio'));
  const safetyCourse=createSafetyCourse(root,{sessionStore:lessonStore,onComplete:completeLessonRef,onClose:()=>{if(state.view==='building')renderBuilding();if($('sqb-profile-dialog').open)renderProfile();icons();}});
  const courses={flags:safetyCourse,pause:safetyCourse,security:safetyCourse,money:moneyCourse,bank:bankCourse,debt:debtCourse,business:equityCourse,portfolio:portfolioCourse};
  function renderProfileAvatar(){
    const header=$('sqb-header-avatar');
    if(header.dataset.avatar!==profile.avatar){header.innerHTML=avatars.icon(profile.avatar);header.dataset.avatar=profile.avatar;}
    $('sqb-profile-open').setAttribute('aria-label','Profile: '+profile.name);
  }
  function renderAvatarChoices(){
    const options=$('sqb-avatar-options');options.replaceChildren();
    for(const id of avatars.ids){
      const button=document.createElement('button'),label=document.createElement('span');
      button.type='button';button.disabled=profileSaving;button.className='sqb-avatar-choice cursor-interaction';button.dataset.avatarChoice=id;
      button.setAttribute('aria-pressed',String(profileDraft.avatar===id));button.setAttribute('aria-label',avatars.name(id)+' avatar');
      button.innerHTML=avatars.icon(id);label.textContent=avatars.name(id);button.appendChild(label);
      button.addEventListener('click',()=>{profileDraft.avatar=id;profileDirty=true;$('sqb-profile-avatar-preview').innerHTML=avatars.icon(id);options.querySelectorAll('button').forEach(item=>item.setAttribute('aria-pressed',String(item.dataset.avatarChoice===id)));$('sqb-profile-feedback').textContent='';});
      options.appendChild(button);
    }
    $('sqb-profile-avatar-preview').innerHTML=avatars.icon(profileDraft.avatar);
  }
  function prepareProfile(){
    profileDraft={...profile};profileDirty=false;$('sqb-profile-name').value=profile.name;
    $('sqb-profile-feedback').textContent='';$('sqb-profile-feedback').setAttribute('role','status');renderAvatarChoices();
  }
  function closeRootDialogs(){
    new Set(Object.values(courses)).forEach(course=>course.close());
    $('sqb-profile-dialog').close();$('sqb-leaderboard-dialog').close();
  }
  function leaderboardRows(participants,selfId){
    const body=$('sqb-leaderboard-rows');body.replaceChildren();
    for(const entry of participants.slice(0,100)){
      const identity=avatars.validate(entry);if(!identity)continue;
      const row=document.createElement('tr');if(entry.id===selfId){row.className='sqb-leaderboard-you';row.setAttribute('aria-current','true');}
      const rank=document.createElement('td'),player=document.createElement('td'),wrap=document.createElement('span'),name=document.createElement('span'),performance=document.createElement('td'),cash=document.createElement('td');
      rank.textContent=Number.isInteger(entry.rank)&&entry.rank>0?String(entry.rank):'—';
      wrap.className='sqb-leaderboard-player';wrap.innerHTML=avatars.icon(identity.avatar);name.textContent=identity.name+(entry.id===selfId?' · You':'');wrap.appendChild(name);player.appendChild(wrap);
      const result=typeof entry.investmentReturnPct==='number'&&Number.isFinite(entry.investmentReturnPct)?Number(entry.investmentReturnPct.toFixed(2)):null;
      showPercent(performance,result);performance.dataset.leaderboardReturn=String(result);
      const balance=typeof entry.cashCredits==='number'&&Number.isFinite(entry.cashCredits)&&entry.cashCredits>=0?entry.cashCredits:null;
      cash.textContent=balance===null?'—':balance.toLocaleString('en-US',{maximumFractionDigits:2});cash.dataset.leaderboardCash=String(balance);
      for(const cell of [rank,player,performance,cash])row.appendChild(cell);body.appendChild(row);
    }
  }
  async function refreshLeaderboard(){
    const request=++leaderboardRequest,button=$('sqb-leaderboard-refresh'),status=$('sqb-leaderboard-status');
    if(!online||typeof online.getLeaderboard!=='function'){
      const totals=SaveQuestHubModel.metrics(financialHub.getState());
      leaderboardRows([{...profile,id:'local',investmentReturnPct:totals.returnPct,cashCredits:totals.cashCents/100}], 'local');
      status.textContent='';status.hidden=true;button.hidden=true;return;
    }
    button.hidden=false;button.disabled=true;
    if(!$('sqb-leaderboard-rows').children.length){status.textContent='Loading players…';status.hidden=false;}
    try{
      const [data,self]=await Promise.all([online.getLeaderboard(),online.getProfile()]);
      if(request!==leaderboardRequest||!$('sqb-leaderboard-dialog').open)return;
      if(!data||!Array.isArray(data.participants))throw new Error('Ranking unavailable.');
      leaderboardRows(data.participants,self&&self.id);status.textContent='';status.hidden=true;
    }catch(error){if(request===leaderboardRequest&&$('sqb-leaderboard-dialog').open){status.textContent='Ranking could not be refreshed. Try again.';status.hidden=false;}}
    finally{if(request===leaderboardRequest)button.disabled=false;}
  }
  function openLeaderboard(){
    const opener=document.activeElement;closeRootDialogs();if(financialHub.closeOverlays)financialHub.closeOverlays();
    leaderboardOpener=opener;$('sqb-leaderboard-dialog').showModal();refreshLeaderboard();
    if(online&&typeof online.getLeaderboard==='function')leaderboardTimer=setInterval(()=>{if($('sqb-leaderboard-dialog').open)refreshLeaderboard();},10000);
    $('sqb-leaderboard-close').focus();
  }
  $('sqb-profile-name').addEventListener('input',()=>{profileDraft.name=$('sqb-profile-name').value;profileDirty=true;$('sqb-profile-feedback').textContent='';});
  $('sqb-profile-form').addEventListener('submit',async event=>{
    event.preventDefault();if(profileSaving)return;profileDraft.name=$('sqb-profile-name').value;
    const candidate=avatars.validate(profileDraft),feedback=$('sqb-profile-feedback');
    if(!candidate){feedback.setAttribute('role','alert');feedback.textContent='Use a display name of 2–24 characters and choose an avatar.';$('sqb-profile-name').focus();return;}
    const request=++profileRequest;profileSaving=true;$('sqb-profile-save').disabled=true;$('sqb-profile-name').disabled=true;$('sqb-avatar-options').querySelectorAll('button').forEach(button=>button.disabled=true);feedback.setAttribute('role','status');feedback.textContent='';
    try{
      const result=online&&typeof online.saveProfile==='function'?await online.saveProfile(candidate):candidate;
      if(request!==profileRequest)return;const accepted=avatars.validate(result);if(!accepted)throw new Error('Invalid profile.');
      profile=accepted;profileDraft={...profile};profileDirty=false;renderProfileAvatar();save();
      if($('sqb-profile-dialog').open){$('sqb-profile-name').value=profile.name;feedback.textContent='Profile saved.';}
    }catch(error){if(request===profileRequest){feedback.setAttribute('role','alert');feedback.textContent='Your profile was not saved. Try again.';}}
    finally{if(request===profileRequest){profileSaving=false;$('sqb-profile-save').disabled=false;$('sqb-profile-name').disabled=false;$('sqb-avatar-options').querySelectorAll('button').forEach(button=>button.disabled=false);}}
  });
  $('sqb-leaderboard-close').addEventListener('click',()=>$('sqb-leaderboard-dialog').close());
  $('sqb-leaderboard-refresh').addEventListener('click',refreshLeaderboard);
  $('sqb-profile-leaderboard').addEventListener('click',openLeaderboard);
  $('sqb-leaderboard-dialog').addEventListener('close',()=>{leaderboardRequest++;if(leaderboardTimer!==null){clearInterval(leaderboardTimer);leaderboardTimer=null;}$('sqb-leaderboard-refresh').disabled=false;const opener=leaderboardOpener;leaderboardOpener=null;if(opener&&opener.focus&&!(opener.closest('dialog')&&!opener.closest('dialog').open))opener.focus();else $('sqb-profile-open').focus();});
  $('sqb-news-open').addEventListener('click',()=>{closeRootDialogs();financialHub.openNews();});
  $('sqb-sync-retry').addEventListener('click',()=>{
    if(syncConflict){if(window.location&&typeof window.location.reload==='function')window.location.reload();return;}
    const button=$('sqb-sync-retry');button.disabled=true;Promise.resolve(save()).finally(()=>button.disabled=false);
  });
  function renderProfile(){
    $('sqb-profile-progress').textContent=totalDone()+' / '+totalLessons+' lessons completed';
    const skills=$('sqb-profile-skills');skills.replaceChildren();
    const rows=typeof SaveQuestHubModel.profileSkillSummary==='function'?SaveQuestHubModel.profileSkillSummary(financialHub.getState()):[];
    for(const skill of rows.filter(row=>row.demonstrated===true&&byId[row.moduleId]&&completedIn(byId[row.moduleId])===3)){
      const item=document.createElement('li'),copy=document.createElement('span'),title=document.createElement('strong');
      item.dataset.skillModule=skill.moduleId;item.dataset.skillStatus='demonstrated';item.innerHTML=icon('check');
      title.textContent=skill.title;copy.appendChild(title);
      if(skill.proof){const proof=document.createElement('small');proof.textContent=skill.proof;copy.appendChild(proof);}
      item.appendChild(copy);skills.appendChild(item);
    }
    $('sqb-profile-skills-empty').hidden=skills.children.length>0;

    const list=$('sqb-profile-checklists');list.replaceChildren();
    for(const id of ['flags','pause','security']){
      const m=byId[id],ref={id,index:0,key:id+':0'},done=isDone(ref),button=document.createElement('button');
      if(!done)continue;
      button.type='button';button.className='sqm-option';
      button.textContent=m.name;
      button.addEventListener('click',()=>{if(!isDone(ref))return;$('sqb-profile-dialog').close();safetyCourse.open(ref,true);});list.appendChild(button);
    }
    $('sqb-profile-checklist-title').hidden=list.children.length===0;
  }
  $('sqb-profile-open').addEventListener('click',()=>{closeRootDialogs();if(financialHub.closeOverlays)financialHub.closeOverlays();prepareProfile();renderProfile();$('sqb-profile-dialog').showModal();});
  $('sqb-profile-close').addEventListener('click',()=>$('sqb-profile-dialog').close());
  $('sqb-prototype-toggle').addEventListener('click',()=>{
    new Set(Object.values(courses)).forEach(course=>course.close());
    state.prototypeAccess=!state.prototypeAccess;normalise();completionNotice='';completionModule=null;completionCuePending=false;render();save();
  });
  $('sqb-market-index').addEventListener('click',()=>{
    state.view='market';render();financialHub.openMarket();save();
    root.querySelector('[data-hub-tab="market"]').focus();
  });
  $('sqb-market-mover').addEventListener('click',()=>{
    const asset=$('sqb-market-mover').dataset.asset;
    if(statusOf(priceLesson)==='locked')openTool('business',asset,true);
    else fromMarket('business',priceLesson.index,asset);
  });
  $('sqb-open-deposit').addEventListener('click',()=>openTool('bank',lessonAsset?.id));
  $('sqb-open-market-tool').addEventListener('click',()=>openTool(state.selected,lessonAsset?.id));
  $('sqb-preview-tool').addEventListener('click',()=>{
    if($('sqb-lesson-market').hidden||$('sqb-preview-tool').hidden)return;
    if(state.selected==='money'){
      const sample=$('sqb-reserve-sample');sample.hidden=!sample.hidden;
      renderLessonMarket(financialHub.getState());
      if(!sample.hidden)$('sqb-reserve-percent').focus();
      return;
    }
    openTool(state.selected,lessonAsset?.id,true);
  });
  $('sqb-reserve-percent').addEventListener('input',renderReserveSample);
  function showLesson(ref){
    if(!ref||!['current','completed'].includes(statusOf(ref)))return;
    completionNotice='';completionModule=null;completionCuePending=false;$('sqb-completion-notice').hidden=true;
    courses[ref.id].open(ref,isDone(ref));
  }
  function completeLessonRef(ref){
    if(!ref||ref.key!==state.active||isDone(ref))return false;
    const m=byId[ref.id];
    if(m.kind==='main'){
      if(!mainNext()||mainNext().key!==ref.key){if(!state.prototypeAccess)return false;state.prototypeDone.push(ref.key);}
      else state.mainDone++;
    }else{if(state.sideDone[m.id]!==ref.index)return false;state.sideDone[m.id]++;}
    normalise();
    const nextInModule=m.lessons.map((_,index)=>({id:m.id,index,key:m.id+':'+index})).find(item=>!isDone(item));
    state.active=state.prototypeAccess&&nextInModule?nextInModule.key:fallbackActive();
    const a=parseKey(state.active);
    completionModule=m.kind==='main'&&completedIn(m)===m.lessons.length?m.id:null;completionCuePending=!!completionModule;
    completionNotice=m.kind==='side'?'Checklist saved in your profile':completionModule?m.name+' complete. Your building has a new upgrade.':'Lesson complete. The next window is open.';
    lessonAsset=null;
    if(a){state.selected=a.id;state.window=a.index;state.view='building';}else state.view='market';
    if(m.kind==='main'&&completedIn(m)===3){const before=financialHub.getState().rewardsCents;financialHub.awardModule(m.id);if(financialHub.getState().rewardsCents>before)completionNotice=m.name+' complete. +20 credits · Building upgraded.';}render();save();return true;
  }
  $('sqb-lesson-action').addEventListener('click',()=>{
    const ref={id:state.selected,index:state.window,key:state.selected+':'+state.window},status=statusOf(ref);
    if(status==='locked')return;
    if(['available','paused','side'].includes(status)){activate(ref);showLesson(ref);return;}
    showLesson(ref);
  });
  $('sqb-dismiss-completion').addEventListener('click',()=>{completionNotice='';completionModule=null;completionCuePending=false;$('sqb-completion-notice').hidden=true;});
  root.querySelectorAll('[data-action]').forEach(button=>button.addEventListener('click',()=>{const action=button.dataset.action;if(action==='current')current();else{state.view=action==='market'?'market':'city';if(state.view==='city'){const a=parseKey(state.active);state.selected=a?a.id:'portfolio';}render();save();}}));
  $('sqb-board-fallback').addEventListener('click',event=>{const node=event.target.closest('[data-module]')||event.target.closest('[data-city-target]')||event.target.closest('[data-city-utility]');if(node)openBuilding(node.dataset.module||node.dataset.cityTarget||node.dataset.cityUtility);});
  $('sqb-board-fallback').innerHTML=renderSaveQuestBoardFallback();
  const fallbackObserver=typeof ResizeObserver==='function'?new ResizeObserver(positionFallbackLabels):null;if(fallbackObserver)fallbackObserver.observe($('sqb-board-stage')||$('sqb-board-fallback'));
  $('sqb-webgl-host').addEventListener('webglcontextlost',()=>{$('sqb-board-fallback').hidden=false;$('sqb-webgl-host').style.visibility='hidden';},true);
  $('sqb-webgl-host').addEventListener('webglcontextrestored',()=>{$('sqb-board-fallback').hidden=true;$('sqb-webgl-host').style.visibility='';},true);
  window.addEventListener('pagehide',event=>{if(event.persisted)return;profileRequest++;leaderboardRequest++;if(leaderboardTimer!==null)clearInterval(leaderboardTimer);if(unsubscribeOnline)unsubscribeOnline();if(engine)engine.dispose();financialHub.destroy();if(fallbackObserver)fallbackObserver.disconnect();});
  window.addEventListener('openai:set_globals',event=>{const s=event.detail&&event.detail.globals&&event.detail.globals.widgetState,r=s&&s.privateContent;if(!r||r.version!==version)return;const previousProgress=JSON.stringify([state.mainDone,state.prototypeDone,state.sideDone,state.active]),previousContext=JSON.stringify([state.view,state.selected,state.window]);state.mainDone=Number.isInteger(r.mainDone)?Math.max(0,Math.min(15,r.mainDone)):state.mainDone;Object.keys(state.sideDone).forEach(id=>{if(r.sideDone&&Number.isInteger(r.sideDone[id]))state.sideDone[id]=Math.max(0,Math.min(1,r.sideDone[id]));});const previousPrototypeAccess=state.prototypeAccess;state.prototypeAccess=r.prototypeAccess===true;state.prototypeDone=Array.isArray(r.prototypeDone)?[...new Set(r.prototypeDone.filter(key=>typeof key==='string'&&mainRoute.some(ref=>ref.key===key)))]:[];if(byId[r.selected])state.selected=r.selected;if(Number.isInteger(r.window))state.window=r.window;if(['city','building','market'].includes(r.view))state.view=r.view;const previousActive=state.active;state.active=r.active;normalise();if(previousActive!==state.active||previousContext!==JSON.stringify([state.view,state.selected,state.window])||(previousPrototypeAccess&&!state.prototypeAccess)){new Set(Object.values(courses)).forEach(course=>course.close());}if(Object.prototype.hasOwnProperty.call(r,'lessonSessions')){const before=JSON.stringify(lessonStore.getState());lessonStore.restore(r.lessonSessions);if(before!==JSON.stringify(lessonStore.getState()))new Set(Object.values(courses)).forEach(course=>course.close());}if(previousProgress!==JSON.stringify([state.mainDone,state.prototypeDone,state.sideDone,state.active])){completionNotice='';completionModule=null;completionCuePending=false;}const restoredProfile=avatars.validate(r.profile);if(restoredProfile&&!profileSaving){profile=restoredProfile;if($('sqb-profile-dialog').open&&!profileDirty)prepareProfile();}financialHub.restore(r.hubSimulation);render();});
  render();
  if(online&&typeof online.subscribe==='function')unsubscribeOnline=online.subscribe(event=>{
    if(event.type==='state'){$('sqb-sync-notice').hidden=true;syncConflict=false;}
    else if(event.type==='error'&&event.source!=='profile'){
      syncConflict=event.status===409;$('sqb-sync-message').textContent=syncConflict?'Your progress or market prices have changed. Reload before saving again.':'Changes are not saved online. Retry when you reconnect.';
      $('sqb-sync-retry').textContent=syncConflict?'Reload page':'Retry save';$('sqb-sync-notice').hidden=false;
    }
  });
  if(online&&typeof online.getProfile==='function')online.getProfile().then(raw=>{const accepted=avatars.validate(raw);if(!accepted||profileSaving)return;profile=accepted;renderProfileAvatar();if($('sqb-profile-dialog').open&&!profileDirty)prepareProfile();}).catch(()=>{});
  import('https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js').then(THREE=>{engine=buildSaveQuestCity(THREE,$('sqb-webgl-host'),openBuilding);$('sqb-webgl-host').classList.add('sqb-ready');$('sqb-board-fallback').hidden=true;updateScene();}).catch(error=>{root.dataset.renderer='illustrated';$('sqb-webgl-host').hidden=true;});
})();
