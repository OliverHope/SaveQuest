/* SaveQuest Financial Hub: one economy, contextual decisions, a continuous market clock. */
function createFinancialHub(root, options = {}) {
  const M=globalThis.SaveQuestHubModel;if(!M)throw new Error('Financial Hub model is missing.');
  const host=root.querySelector('#sqb-market-view')||root,doc=typeof document==='object'?document:null;
  const catalog=M.catalog,byId=Object.fromEntries(catalog.map(a=>[a.id,a]));
  const moduleNames={money:'My Money',bank:'Bank & Savings',debt:'Borrow & Lend',business:'Own a Business',portfolio:'Build a Portfolio'};
  const online=typeof window==='object'&&window.SaveQuestOnline;
  const sharedClock=online&&typeof online.now==='function';
  const now=typeof options.now==='function'?options.now:sharedClock?()=>online.now():()=>Date.now();
  const migration=options.initialState?null:M.migrate({bank:options.legacyBank,market:options.legacyMarket,completedModules:options.completedModules||[]});
  const invalidInitial=!!options.initialState&&typeof M.isValid==='function'&&!M.isValid(options.initialState);
  let state=options.initialState?M.restore(options.initialState):migration.state;
  const upgradedCapital=typeof M.upgradeStartingCapital==='function'?M.upgradeStartingCapital(state):null;
  if(upgradedCapital&&upgradedCapital.state)state=upgradedCapital.state;
  let active=false,disposed=false,timer=null,lastNow=now(),elapsedMs=0,invalidHold=invalidInitial,clockSyncing=false,newsHost=null,newsOpen=false,newsOpener=null;
  let tab='money',filter='all',notice=invalidInitial?'This saved simulation is invalid. No replacement has been saved.':upgradedCapital&&upgradedCapital.error||migration&&migration.error||'';
  let detailId=null,openedIssue=null,pending=null,preview=null,stage='input',assetReceipt='',assetNotice='',assetError='',landingCue=null;
  const renderedCueHosts=new Map();
  let secondary=null,secondaryOpener=null,assetOpener=null,secondaryReceipt='',goalError='',reserveErrors={},pageReceipt='',latestMonthFeedback=null;
  const draft={quantity:'1',side:'buy',depositAmount:'100',goalName:'',goalTarget:'80',goalDeadline:'5',reserves:{}};
  const uiFrom=raw=>{const ui=raw&&raw.ui;if(!ui)return;tab=ui.tab==='market'?'market':'money';if(Number.isFinite(ui.remainingMs)&&ui.remainingMs>0&&ui.remainingMs<=60000)elapsedMs=60000-ui.remainingMs;if(Number.isSafeInteger(ui.wallTimestamp)&&ui.wallTimestamp>=0&&ui.wallTimestamp<=now())lastNow=ui.wallTimestamp;};uiFrom(options.initialState);
  const esc=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const $=id=>root.querySelector('#'+id),fmt=c=>(Number(c||0)/100).toLocaleString('en-US',{minimumFractionDigits:Number(c||0)%100?2:0,maximumFractionDigits:2});
  const signed=c=>(c>0?'+':c<0?'−':'')+fmt(Math.abs(c||0)),percent=v=>Number(v||0).toFixed(1)+'%';
  const changeNumber=(value,text)=>'<span class="hub-number-change'+(value>0?' hub-positive':value<0?' hub-negative':'')+'">'+text+'</span>';
  const moneyChange=value=>changeNumber(value,signed(value));
  const percentChange=value=>{const rounded=Number(Number(value||0).toFixed(1));return changeNumber(rounded,(rounded>0?'+':rounded<0?'−':'')+Math.abs(rounded).toFixed(1)+'%');};
  const metric=()=>M.metrics(state),price=a=>state.prices[a.id]==null?a.priceCents||0:state.prices[a.id];
  const activeGoal=s=>s.goals.filter(g=>!g.spent).sort((a,b)=>a.deadlineTick-b.deadlineTick)[0];
  const progress=id=>typeof options.getModuleProgress==='function'?Math.max(0,Math.min(3,Number(options.getModuleProgress(id))||0)):(state.completedModules||[]).includes(id)?3:0;
  const hasAccess=id=>state.prototypeToolsAccess===true||progress(id)===3,unlocked=a=>!!a&&!a.future&&hasAccess(a.moduleId);
  const button=(action,label,cls='hub-secondary',extra='')=>'<button type="button" class="'+cls+'" data-hub-action="'+action+'" '+extra+'>'+label+'</button>';
  const para=text=>'<p class="hub-copy">'+text+'</p>',heading=(title,extra='')=>'<div class="hub-section-heading"><h3>'+title+'</h3>'+extra+'</div>';
  const ledger=rows=>'<dl class="hub-ledger">'+rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>';
  const changed=()=>{if(typeof options.onChange==='function')options.onChange();};
  const focus=id=>{const el=$(id);if(el&&typeof el.focus==='function')try{el.focus({preventScroll:true});}catch(_){};};
  const liveDepositRate=a=>Math.max(0,(a.rateBps||0)+(state.macro.interestBps||800)-800);
  const orders=globalThis.SaveQuestOrders,reports=globalThis.SaveQuestReports,lab=globalThis.SaveQuestInvestor;
  const C=globalThis.SaveQuestCharts,brand=globalThis.SaveQuestBrand,chartPreferences={},depositComparisons={};
  let chartPointer=null;
  const companyMark=id=>brand&&typeof brand.icon==='function'?'<span class="hub-company-mark" aria-hidden="true">'+brand.icon(id)+'</span>':'';
  const chartPreference=key=>chartPreferences[key]||(chartPreferences[key]={window:'all',selectedMonth:null,compare:false});
  function affectedAssets(item){const ids=eventInfo(item).sectors||[];return catalog.filter(a=>!a.future&&(ids.includes(a.id)||ids.includes(a.sector)));}
  function relatedStories(a){return state.news.filter(n=>{const ids=eventInfo(n).sectors||[];return ids.includes(a.id)||ids.includes(a.sector)||a.weights&&Object.keys(a.weights).some(id=>ids.includes(id));});}
  function chartConfig(key){const a=key==='market-index'?null:byId[key.slice(6)],pref=chartPreference(key),index=C.indexSeries(state,catalog);return {id:'hub-chart-'+key,key,title:a?'Price history':'SaveQuest Index',assetName:a?a.name:'SaveQuest Index',valueKind:a?'credits':'index',series:a?C.assetSeries(state,a.id):index,indexSeries:index,window:pref.window,selectedMonth:pref.selectedMonth,compare:!!a&&pref.compare,allowCompare:!!a,subtitle:(a?(a.category==='bonds'?'Prices span successive bond issues. Price change excludes coupons, repayments and default losses. Orders use the current quote.':'Mid prices · orders use the live bid or ask.'):'Fictional 10-company basket · month 0 = 100')+((a?C.assetSeries(state,a.id):index).some(p=>p[0]<0)?' Months before 0 are simulated.':''),trades:a?state.history.filter(e=>e.assetId===a.id&&['buy','sell'].includes(e.kind)):[],news:(a?relatedStories(a):state.news).map(n=>({tick:n.tick,title:eventInfo(n).title}))};}
  function priceChart(key){return C?'<div id="hub-chart-slot-'+key+'">'+C.render(chartConfig(key))+'</div>':'';}
  function renderChart(key,focusId){const el=$('hub-chart-slot-'+key);if(!C||!el)return;el.innerHTML=C.render(chartConfig(key));markInteractive();if(focusId)focus(focusId);}
  function selectChartMonth(key,month){if(!C)return;chartPreference(key).selectedMonth=month;const config=chartConfig(key),v=C.view(config),id=config.id;if(!v.selected)return;const output=$(id+'-selected'),range=$(id+'-cursor'),line=$(id+'-crosshair'),point=$(id+'-point');if(output&&output.dataset.month===String(v.selected[0])&&output.dataset.value===String(v.selected[1])&&output.textContent===v.readout)return;if(output){output.innerHTML=v.readoutHtml;output.setAttribute('data-month',String(v.selected[0]));output.setAttribute('data-value',String(v.selected[1]));}if(range){range.value=String(v.index);range.setAttribute('aria-valuetext',v.readout);}if(line){line.setAttribute('x1',v.selectedX);line.setAttribute('x2',v.selectedX);}if(point){point.setAttribute('cx',v.selectedX);point.setAttribute('cy',v.selectedY);}}
  function forecastHtml(a){const p=C&&C.depositForecast(state,a,draft.depositAmount);return '<section id="hub-deposit-forecast" class="hub-deposit-forecast" aria-label="Predicted deposit return"><h4>Predicted at maturity</h4>'+(p?'<div class="hub-forecast-timeline"><span>Month '+p.openedTick+'<strong>'+fmt(p.principalCents)+'</strong></span><i aria-hidden="true"></i><span>Month '+p.maturityTick+'<strong>'+fmt(p.returnCents)+'</strong></span></div>'+ledger([['Interest at maturity','<span id="hub-deposit-interest">'+fmt(p.interestCents)+'</span>'],['Amount returned','<span id="hub-deposit-return">'+fmt(p.returnCents)+'</span>']])+'<p class="hub-secondary-text">Fixed '+(p.rateBps/100).toFixed(1)+'% annual rate if opened now and held for '+p.termTicks+' months. Early closure returns '+fmt(p.principalCents)+' principal with no interest.</p>':'<p class="hub-secondary-text">Enter a positive amount to see the predicted return and maturity date.</p><span id="hub-deposit-interest" hidden></span><span id="hub-deposit-return" hidden></span>')+'</section>';}
  function comparisonPreference(scope,a){const offers=catalog.filter(x=>x.category==='deposits');return depositComparisons[scope]||(depositComparisons[scope]={first:a?a.id:offers[0].id,second:offers.find(x=>x.id!==(a&&a.id||offers[0].id)).id,amount:'100'});}
  function depositComparisonResults(scope){const pref=comparisonPreference(scope),result=C&&C.compareDeposits(state,[byId[pref.first],byId[pref.second]],pref.amount);if(!result)return '';if(result.error)return '<p class="hub-field-error">'+esc(result.error)+'</p>';return '<p class="hub-secondary-text">Same principal: '+fmt(result.principalCents)+' credits. Predictions if opened in month '+state.tick+'.</p><div class="hub-deposit-comparison-grid">'+result.offers.map(p=>'<article data-deposit-comparison="'+p.offerId+'" data-rate-bps="'+p.rateBps+'" data-term-months="'+p.termTicks+'" data-interest-cents="'+p.interestCents+'" data-return-cents="'+p.returnCents+'" data-maturity-month="'+p.maturityTick+'"><h4 class="hub-branded-heading">'+companyMark(p.offerId)+esc(p.name)+'</h4>'+ledger([['Annual rate',(p.rateBps/100).toFixed(1)+'%'],['Term',p.termTicks+' months'],['Maturity','Month '+p.maturityTick],['Interest',fmt(p.interestCents)],['Amount returned',fmt(p.returnCents)],['Early closure',fmt(p.earlyReturnCents)+' principal · interest 0']])+'</article>').join('')+'</div><p class="hub-secondary-text">Fixed rate at opening. No top-ups or partial withdrawals. Comparing offers does not open a deposit.</p>';}
  function depositComparison(scope,a){if(!C)return '';const pref=comparisonPreference(scope,a),id='hub-deposit-compare-'+scope,offers=catalog.filter(x=>x.category==='deposits'),select=(slot,label)=>'<label class="hub-field" for="'+id+'-'+slot+'">'+label+'<select id="'+id+'-'+slot+'" data-hub-deposit-compare="'+scope+'" data-compare-field="'+slot+'">'+offers.map(o=>'<option value="'+o.id+'" '+(pref[slot]===o.id?'selected':'')+'>'+esc(o.name)+'</option>').join('')+'</select></label>';return '<details id="'+id+'" class="hub-disclosure hub-deposit-compare"><summary>Compare two deposits</summary><div class="hub-form-inline">'+select('first','First offer')+select('second','Second offer')+'</div><label class="hub-field" for="'+id+'-amount">Same amount · credits<input id="'+id+'-amount" type="number" min="0.01" step="0.01" inputmode="decimal" value="'+esc(pref.amount)+'" data-hub-deposit-compare="'+scope+'" data-compare-field="amount"></label><div id="'+id+'-results">'+depositComparisonResults(scope)+'</div></details>';}
  function missionFor(moduleId){if(typeof M.practiceTask!=='function')return null;if(moduleId)return progress(moduleId)===3?M.practiceTask(state,moduleId):null;for(const id of Object.keys(moduleNames)){if(progress(id)!==3)continue;const task=M.practiceTask(state,id);if(task&&task.phase!=='proved')return task;}return null;}
  function practiceHtml(moduleId,scope){
    const task=missionFor(moduleId);if(!task)return '';const id='hub-practice-'+scope;
    const introduction=task.phase==='task'?'<p>'+esc(task.task)+'</p>'+(task.prerequisite?'<p class="hub-copy">'+esc(task.prerequisite)+'</p>':'')+'<ul class="hub-practice-progress">'+task.progress.map(p=>'<li data-practice-done="'+p.done+'">'+(p.done?'Done · ':'Next · ')+esc(p.label)+'</li>').join('')+'</ul>':'';
    const proof=task.proof?'<p class="hub-secondary-text">'+esc(task.proof)+'</p>':'';
    const contextualChoice=scope==='goals'&&task.assetId==='goals'||scope==='asset-'+task.assetId;
    const choices=task.phase==='task'&&contextualChoice&&task.alternatives.length?'<div class="hub-practice-choices">'+task.alternatives.map(a=>button('practice-defer',esc(a.label),'hub-secondary','data-practice-module="'+task.moduleId+'" data-practice-asset="'+esc(task.assetId)+'" data-reason="'+a.reason+'"')).join('')+'</div>':'';
    const question=task.question?'<div class="hub-practice-question" id="'+id+'-question"><p>'+esc(task.question.prompt)+'</p><div class="hub-practice-choices">'+task.question.answers.map((answer,i)=>button('practice-answer',esc(answer),'hub-secondary','data-practice-module="'+task.moduleId+'" data-answer="'+i+'"')).join('')+'</div></div>':'';
    return '<section id="'+id+'" class="hub-practice" data-hub-practice="'+task.moduleId+'" data-practice-phase="'+task.phase+'" '+(scope==='money'&&(detailId||secondary)?'hidden':'')+' aria-labelledby="'+id+'-title"><p class="hub-secondary-text">Practice</p><h4 id="'+id+'-title">'+esc(task.title)+'</h4>'+introduction+proof+(scope==='money'&&task.phase==='task'?button('practice-open','Open practice','hub-secondary','data-practice-module="'+task.moduleId+'"'):'')+choices+question+'<p id="'+id+'-feedback" class="hub-practice-feedback" tabindex="-1" role="status">'+esc(task.feedback)+'</p></section>';
  }
  function practiceResult(result){if(!result||result.error||JSON.stringify(result.state.practice)===JSON.stringify(state.practice))return false;state=result.state;changed();return true;}
  function readPractice(moduleId,assetId,kind){return progress(moduleId)===3&&typeof M.practiceRead==='function'&&practiceResult(M.practiceRead(state,{moduleId,assetId,kind}));}
  function syncPractice(){const el=$('hub-practice-money');if(el)el.hidden=!!(detailId||secondary||pending||newsOpen);}
  function investmentActivity(m=metric()){return Object.keys(state.holdings).length>0||state.deposits.length>0||m.paidIncomeCents>0||m.realizedCents!==0||m.unrealizedCents!==0||state.history.some(e=>e.kind==='buy'||e.kind==='deposit-open')||(state.achievements||[]).includes('first-investment');}
  function lockedCard(asset){
    const id=asset.moduleId,left=Math.max(0,3-progress(id));
    const fastStart=sharedClock?button('toggle-prototype-tools','Unlock all tools · prototype','hub-link'):'';
    return '<div class="hub-locked"><p>'+esc(moduleNames[id]||id)+' unlocks this tool. '+left+(left===1?' lesson remains.':' lessons remain.')+'</p>'+
      button('go-module','Continue '+esc(moduleNames[id]||id),'hub-primary','data-module="'+esc(id)+'"')+fastStart+'</div>';
  }
  function assetRow(a,owned=false){
    owned=owned===true;const live=price(a),series=state.priceHistory[a.id]||[],prior=series.length>1?series[series.length-2][1]:live,delta=prior?(live-prior)/prior*100:0;
    const value=a.category==='deposits'?(liveDepositRate(a)/100).toFixed(1)+'% per year':fmt(owned?state.holdings[a.id].quantity*live:live);
    const sub=a.category==='deposits'?a.termTicks+'-month term':'<span>'+(owned?'position value · ':'per unit · ')+'</span>'+percentChange(delta)+'<span> last month</span>';
    return '<button type="button" class="hub-asset-row" data-hub-asset="'+a.id+'">'+companyMark(a.id)+'<span class="hub-asset-name"><b>'+esc(a.name)+'</b><small>'+esc(owned?state.holdings[a.id].quantity+' units':a.sector||a.category)+(!unlocked(a)?' · Lessons required':'')+'</small></span><span class="hub-quote"><b>'+value+'</b><small>'+sub+'</small></span></button>';
  }
  function chart(points,label='Total value history',flows=false){
    const data=(Array.isArray(points)&&points.length?points:[[state.tick,metric().totalCents]]).map(p=>[...p]);
    if(flows){if(data.at(-1)[0]===state.tick)data[data.length-1]=[state.tick,metric().totalCents];else data.push([state.tick,metric().totalCents]);}
    const first=data[0],last=data.at(-1),values=data.map(p=>p[1]);let low=Math.min(...values),high=Math.max(...values);if(low===high){const room=Math.max(100,high*.03);low-=room;high+=room;}
    const w=680,h=150,pad=14,x=t=>pad+(last[0]===first[0]?0:(t-first[0])/(last[0]-first[0])*(w-pad*2)),y=v=>h-pad-(v-low)/(high-low)*(h-pad*2);
    const coords=data.map(p=>[x(p[0]),y(p[1])]);if(coords.length===1)coords.push([w-pad,coords[0][1]]);
    const line=coords.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
    const flowText=flows?' Since this attempt began, learning credits added '+fmt(state.rewardsCents)+'; goal purchases '+fmt(state.withdrawalsCents)+'. These cash flows change total value and are excluded from investment return.':'';
    const description=label+'. Month '+first[0]+': '+fmt(first[1])+'. Month '+last[0]+': '+fmt(last[1])+'. Change '+signed(last[1]-first[1])+'.'+flowText;
    const markers=flows?state.history.filter(e=>['reward','goal-spend'].includes(e.kind)&&e.tick>=first[0]&&e.tick<=last[0]).map(e=>{const p=data.reduce((best,p)=>Math.abs(p[0]-e.tick)<Math.abs(best[0]-e.tick)?p:best,data[0]);return '<circle class="hub-flow-marker" cx="'+x(e.tick).toFixed(1)+'" cy="'+y(p[1]).toFixed(1)+'" r="5"><title>Month '+e.tick+': '+(e.kind==='reward'?'Learning credits +':'Goal purchase −')+fmt(e.amountCents)+'</title></circle>';}).join(''):'';
    return '<figure class="hub-chart-figure"><svg class="hub-chart" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(description)+'"><path d="'+line+'" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'+markers+'</svg><figcaption '+(flows?'id="hub-value-chart-caption"':'')+'><span>Month '+first[0]+' · '+fmt(first[1])+'</span><span>Month '+last[0]+' · '+fmt(last[1])+'</span></figcaption>'+(flows?'<p id="hub-chart-flows" class="hub-chart-flows">Since this attempt began: learning credits +'+fmt(state.rewardsCents)+' · Goal purchases −'+fmt(state.withdrawalsCents)+'. Total value includes these cash flows; investment return excludes them. Dots mark recent cash flows.</p>':'')+'</figure>';
  }
  function goalCard(g,compact=false){
    const available=metric().availableCashCents+g.reservedCents,ready=available>=g.targetCents,ratio=Math.min(100,g.reservedCents/g.targetCents*100),title=(compact?'hub-goal-summary-title-':'hub-goal-title-')+g.id;
    const stateText=g.spent?'Purchased':ready?'You can afford this now':fmt(Math.max(0,g.targetCents-available))+' more needed in accessible cash';
    let html='<article class="hub-goal" data-goal-id="'+g.id+'" data-goal-affordable="'+ready+'" aria-labelledby="'+title+'"><div class="hub-goal-head"><h4 id="'+title+'" tabindex="-1">'+esc(g.name)+'</h4><span class="hub-goal-target">'+fmt(g.targetCents)+'</span></div><p class="hub-goal-readiness">'+stateText+'</p><p class="hub-goal-reserved">Reserved '+fmt(g.reservedCents)+' of '+fmt(g.targetCents)+'</p><div class="hub-goal-progress" role="progressbar" aria-label="Reserved for '+esc(g.name)+'" aria-valuenow="'+Math.round(ratio)+'" aria-valuemin="0" aria-valuemax="100"><span style="width:'+ratio+'%"></span></div><p class="hub-goal-deadline">'+(g.spent?'Goal completed':'Needed by month '+g.deadlineTick+(g.deadlineTick<state.tick?' · overdue':''))+'</p>';
    if(compact)html+='<div class="hub-actions">'+button('open-goals','Manage goal','hub-link')+'</div>';
    else if(!g.spent&&hasAccess('money')){const error=reserveErrors[g.id]||'',value=Object.hasOwn(draft.reserves,g.id)?draft.reserves[g.id]:String(g.reservedCents/100);html+='<fieldset class="hub-goal-controls" aria-labelledby="'+title+'"><legend class="hub-sr-only">Manage '+esc(g.name)+'</legend><label class="hub-field" for="hub-reserve-'+g.id+'">Total to keep aside<input id="hub-reserve-'+g.id+'" data-hub-reserve="'+g.id+'" type="number" min="0" max="'+g.targetCents/100+'" step="0.01" inputmode="decimal" value="'+esc(value)+'" aria-label="Total to keep aside for '+esc(g.name)+'" aria-describedby="hub-reserve-error-'+g.id+'" aria-invalid="'+!!error+'"></label><p id="hub-reserve-error-'+g.id+'" class="hub-field-error">'+esc(error)+'</p><div class="hub-actions">'+button('reserve-goal','Save amount','hub-secondary','data-goal="'+g.id+'" aria-label="Save amount for '+esc(g.name)+'"')+button('spend-goal','Review purchase','hub-primary','data-goal="'+g.id+'" aria-label="Review purchase of '+esc(g.name)+'" '+(!ready?'disabled':''))+'</div></fieldset>';}
    return html+'</article>';
  }
  const shock={asset:null,pct:-10};
  const precisePercent=value=>{
    const v=Number(value.toFixed(2));
    return changeNumber(v,(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(2)+'%');
  };
  function performance(m){
    const b=m.benchmarks,diff=b.unavailable?0:m.totalCents-b.fundCents;
    const comparison=!b.unavailable&&!b.fundShortfallCents?
      '<span>'+moneyChange(diff)+' credits vs Global Market ETF</span>':'';
    return '<div id="hub-performance" class="hub-performance"><span>Return '+moneyChange(m.returnCents)+' · '+precisePercent(m.returnPct)+'</span>'+comparison+'</div>';
  }
  function stressResult(m=metric()){
    const id=shock.asset,amount=m.exposure[id];
    if(!amount)return '';
    const delta=Math.round(amount*shock.pct/100),direct=(state.holdings[id]?.quantity||0)*state.prices[id];
    return '<p>Exposure to '+esc(byId[id].name)+' · '+fmt(amount)+'</p>'+
      '<p class="hub-secondary-text">'+fmt(direct)+' directly · '+fmt(Math.max(0,amount-direct))+' through funds</p>'+
      '<div class="hub-shock-result"><span>Portfolio change <strong>'+moneyChange(delta)+'</strong></span><span>New value <strong>'+fmt(m.totalCents+delta)+'</strong></span></div>';
  }
  function stressTest(m,exposure){
    if(!exposure.length)return '';
    if(!m.exposure[shock.asset])shock.asset=exposure[0][0];
    const opts=exposure.map(([id])=>'<option value="'+id+'" '+(id===shock.asset?'selected':'')+'>'+esc(byId[id].name)+'</option>').join('');
    return '<details id="hub-stress" class="hub-disclosure hub-stress"><summary>Stress test</summary>'+
      '<div class="hub-stress-inputs"><label for="hub-underlying">Underlying asset<select id="hub-underlying">'+opts+'</select></label>'+
      '<label for="hub-shock">Price move <b id="hub-shock-pct">'+signed(shock.pct*100)+'%</b><input type="range" min="-30" max="30" step="5" id="hub-shock" value="'+shock.pct+'" aria-valuetext="'+shock.pct+'%"></label></div>'+
      '<div id="hub-impact" role="status">'+stressResult(m)+'</div>'+
      '<p class="hub-secondary-text">Only this asset moves. Fund holdings follow it. Your account stays unchanged.</p>'+
      lessonLink('portfolio',1,'Portfolio allocation','broad')+'</details>';
  }
  function updateShock(el){
    if(el.id==='hub-underlying'&&metric().exposure[el.value])shock.asset=el.value;
    if(el.id==='hub-shock'){
      const v=Number(el.value);
      if(!Number.isFinite(v))return;
      shock.pct=Math.min(30,Math.max(-30,v));
      $('hub-shock-pct').textContent=signed(shock.pct*100)+'%';
      el.setAttribute('aria-valuetext',shock.pct+'%');
    }
    $('hub-impact').innerHTML=stressResult();
  }
  // One running goal per player. Each challenge starts at the current market month.
  const challengePaths={
    student:'M2 9l10-5 10 5-10 5L2 9Zm4 2v5q6 5 12 0v-5m4-2v7',
    car:'M3 16v-4l2-1 2-6h10l2 6 2 1v6h-3v-2H6v2H3v-2Zm2-5h14M7 13h1m8 0h1',
    crash:'M12 3 4 6v5q0 6 8 10 8-4 8-10V6l-8-3Zm-4 8 3 3 5-6',
    income:'M3 17h18M3 21h18M5 17v-6m5 6v-6m4 6v-6m5 6v-6M2 8l10-5 10 5H2Z',
    index:'M3 20V4m0 16h18M6 15l4-5 4 3 6-8m-5 0h5v5',
    flag:'M5 21V4m0 1q3-3 7-1t7 0v10q-3 2-7 0t-7 0'
  };
  const pictogram=id=>'<svg width="23" height="23" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+challengePaths[id]+'"/></svg>';
  const brief={student:'Cover tuition and earn income',car:'Grow your car budget by 8%',crash:'Protect a portfolio in a sell-off',income:'Earn 3% in cash payments',index:'Outperform the global ETF'};
  let pick=null,leaving=false;
  const replayDraft={key:null,n:0,etf:false};
  function challengeLabel(q,def){
    if(q.result)return q.result[0]?'Completed':'Try again';
    const left=def.months+q.start-state.tick;
    return left+(left===1?' month left':' months left');
  }
  function decisionBar(){
    if(!lab)return '';
    const q=state.lab.quest,def=q&&lab.rule(q.id),wins=state.lab.won.length;
    return '<div class="sqi-shortcuts">'+button('open-challenges',pictogram(q?q.id:'flag')+
      '<span>'+(q?def.name:'Challenges')+'<small>'+(q?challengeLabel(q,def):wins+' / 5')+'</small></span>',
      'sqi-task-link','id="hub-challenges" aria-haspopup="dialog"')+
      (lab.purchases(state).length?button('open-whatif','What if? <span aria-hidden="true">↗</span>','hub-link','id="hub-whatif" aria-haspopup="dialog"'):'')+'</div>';
  }
  function challengeMetrics(def,x,y){
    if(def.id==='student')return [['Available for tuition',fmt(x)+' / 400'],['Cash income',fmt(y)+' / 4']];
    if(def.id==='crash')return [['Invested',fmt(x)+'% · min 60%'],['Loss in a sell-off',fmt(y)+'% · below 8%']];
    if(def.id==='index')return [['Portfolio gain',moneyChange(x)],['ETF gain',moneyChange(y)]];
    return [[def.id==='income'?'Cash income':'Investment gain',moneyChange(x)],['Target',fmt(y)]];
  }
  function challenges(){
    const q=state.lab.quest,won=state.lab.won;
    if(!q&&!pick)return '<div id="sqi-list">'+lab.catalog.map(d=>button('choose-quest',
      '<span class="sqi-symbol">'+pictogram(d.id)+'</span><span><b>'+d.name+'</b><small>'+brief[d.id]+'</small></span>'+
      '<span class="sqi-period">'+(won.includes(d.id)?'✓ Done':d.months+' mo')+' <span aria-hidden="true">›</span></span>',
      'sqi-choice','id="sqi-choice-'+d.id+'" data-quest="'+d.id+'"')).join('')+'</div>';
    const def=lab.rule(q?q.id:pick),ready=hasAccess(def.lesson);
    let html='<div class="sqi-quest"><div class="sqi-heading"><span class="sqi-symbol">'+pictogram(def.id)+'</span><h4>'+def.name+'</h4></div>';
    if(!q){
      const m=metric();
      html+='<p>'+def.goal+'</p>'+ledger([['Starting balance',fmt(m.totalCents)],['Deadline','Month '+(state.tick+def.months)+' · '+def.months+' min']]);
      if(def.id==='student')html+=para('This checks your available balance. Tuition is not deducted.');
      if(def.id==='crash')html+=para('Only this test uses the price drop. Market prices stay unchanged.');
      if(!ready)html+=para('You can explore this asset now. Complete '+moduleNames[def.lesson]+' to trade it.');
      return html+'<div class="hub-actions">'+button('start-quest','Start challenge','hub-primary','id="sqi-start" data-quest="'+def.id+'"')+
        button('back-quests','All challenges','hub-link')+'</div></div>';
    }
    const [met,x,y]=lab.assess(state,metric()),end=q.start+def.months;
    html+='<p>'+def.goal+'</p><div class="sqi-time"><strong id="sqi-outcome" role="status">'+
      (q.result?(met?'Challenge complete':'Target missed'):challengeLabel(q,def))+'</strong><span>Months '+q.start+'–'+end+'</span></div>'+
      '<div class="sqi-duration" aria-hidden="true"><div style="width:'+Math.min(100,(state.tick-q.start)/def.months*100)+'%"></div></div>'+
      ledger(challengeMetrics(def,x,y));
    if(q.result){
      html+=para('Final values at month '+end+'.')+'<div class="hub-actions">'+
        button('finish-quest','All challenges','hub-primary','id="sqi-finish"')+
        (lab.purchases(state).length?button('open-whatif','What if?','hub-link'):'')+'</div>';
    }else if(leaving){
      html+=para('End this attempt? Your portfolio will stay as it is.')+'<div class="hub-actions">'+
        button('finish-quest','End challenge','hub-secondary','id="sqi-finish"')+button('stay-quest','Keep playing','hub-link')+'</div>';
    }else{
      html+='<div class="hub-actions">'+button('quest-asset',def.action,'hub-primary','id="sqi-next" data-target="'+def.asset+'"')+
        button('close-secondary','My money','hub-link')+'</div>'+
        (ready?'':'<div class="hub-actions">'+lessonLink(def.lesson,0,moduleNames[def.lesson],def.asset)+button('toggle-prototype-tools','Unlock all tools · prototype','hub-link')+'</div>')+
        button('leave-quest','Leave challenge','hub-link sqi-leave');
    }
    return html+'</div>';
  }

  function replayLot(){
    const lots=lab.purchases(state),item=replayDraft.key===null?lots[0]:lots.find(l=>l.key===replayDraft.key);
    if(item&&item.key!==replayDraft.key){
      replayDraft.key=item.key;replayDraft.n=Math.floor(item.row.quantity/2);replayDraft.etf=false;
    }
    return {lots,item};
  }
  function comparisonChart(data){
    if(data.length===1)return '<p class="sqi-sub">The chart starts after the next market close.</p>';
    const values=data.flatMap(p=>p.slice(1)),low=Math.min(...values),range=Math.max(...values)-low||1;
    const path=k=>data.map((p,i)=>(i?'L':'M')+(3+474*i/(data.length-1)).toFixed(2)+' '+(121-112*(p[k]-low)/range).toFixed(2)).join(' ');
    return '<figure class="sqi-plot"><svg aria-hidden="true" viewBox="0 0 480 130" preserveAspectRatio="none" fill="none">'+
      '<path class="sqi-grid" d="M3 9H477M3 65H477M3 121H477"/>'+
      '<path class="sqi-real" d="'+path(1)+'"/><path class="sqi-sim" d="'+path(2)+'"/></svg>'+
      '<figcaption><span>Month '+data[0][0]+'</span><span>Month '+state.tick+'</span></figcaption></figure>';
  }
  function replayResult(item){
    const r=lab.replay(state,item,replayDraft.n,replayDraft.etf);
    const total=metric().totalCents;
    const full=r.series.map(([tick,actual,alt])=>'<tr><th scope="row">'+tick+'</th><td>'+fmt(actual)+'</td><td>'+fmt(alt)+'</td></tr>').join('');
    return '<div class="sqi-comparison"><div><small>Actual purchase</small><b>'+fmt(r.actual)+'</b></div><div><small>Alternative</small><b>'+fmt(r.alternative)+'</b></div></div>'+
      comparisonChart(r.series)+
      '<div class="sqi-time"><span>Difference today</span><strong>'+moneyChange(r.delta)+'</strong></div>'+
      '<p class="sqi-sub">'+replayDraft.n+' of '+item.row.quantity+' units'+(r.units?' · '+r.units+' ETF units':'')+' · '+fmt(r.cash)+' in cash</p>'+
      '<p class="sqi-sub">Total portfolio: '+fmt(total)+' → <b>'+fmt(total+r.delta)+'</b> credits, keeping all other decisions the same.</p>'+
      '<details id="sqi-months" class="hub-disclosure"><summary>Monthly values</summary><table><thead><tr><th>Month</th><th>Actual</th><th>Alternative</th></tr></thead><tbody>'+full+'</tbody></table></details>';
  }
  function whatif(){
    const {lots,item}=replayLot();
    if(!item&&lots.length)return para('This purchase has left the available history.')+button('open-whatif','Choose another purchase','hub-link');
    if(!item)return para('Choose a recent stock or fund purchase you still hold. Sold lots and purchases outside the chart history are excluded.');
    const menu=lots.map((o,i)=>'<option value="'+o.key+'" '+(o===item?'selected':'')+'>'+(lots.length-i)+'. '+o.asset.name+' · '+o.row.quantity+' units · M'+o.row.tick+'</option>').join('');
    const q=item.row.quantity;
    return '<div class="sqi-replay">'+(lots.length>1?'<label>Purchase<select id="sqi-lot">'+menu+'</select></label>':'<h4>'+item.asset.name+'</h4>')+
      '<p class="sqi-sub">Month '+item.row.tick+' · '+q+' × '+fmt(item.row.amountCents/q)+' = '+fmt(item.row.amountCents)+' credits</p>'+
      '<label class="sqi-range"><span>Buy fewer units <b id="sqi-count">'+replayDraft.n+' / '+q+'</b></span><input id="sqi-size" type="range" min="0" max="'+q+'" value="'+replayDraft.n+'" step="1" aria-label="Alternative quantity"></label>'+
      (item.eligible?'<label>Put the rest in<select id="sqi-rest"><option value="cash" '+(!replayDraft.etf?'selected':'')+'>Cash</option><option value="broad" '+(replayDraft.etf?'selected':'')+'>Global Market ETF</option></select></label>':'')+
      '<div id="sqi-result" aria-live="polite">'+replayResult(item)+'</div><p class="sqi-sub">Uses recorded prices and payouts. Your account stays unchanged.</p></div>';
  }
  function adjustReplay(el){
    if(secondary!=='whatif')return;
    if(el.id==='sqi-lot'){replayDraft.key=null;const lot=lab.purchases(state).find(l=>l.key===el.value);
      if(lot){replayDraft.key=lot.key;replayDraft.n=Math.floor(lot.row.quantity/2);replayDraft.etf=false;}renderSecondary();return;}
    const {item}=replayLot();
    if(!item)return;
    if(el.id==='sqi-size')replayDraft.n=Math.max(0,Math.min(item.row.quantity,Math.round(Number(el.value)||0)));
    if(el.id==='sqi-rest')replayDraft.etf=el.value==='broad';
    $('sqi-count').textContent=replayDraft.n+' / '+item.row.quantity;
    const expanded=$('sqi-months').open;
    $('sqi-result').innerHTML=replayResult(item);
    $('sqi-months').open=expanded;
  }

  function analysisPanel(m){
    if(!lab)return '';
    const stats=lab.stats(state),sectors=new Map();
    for(const [id,value] of Object.entries(m.exposure)){
      const name=byId[id].category==='bonds'?'Bonds':M.quoteContext(state,id).sector;
      sectors.set(name,(sectors.get(name)||0)+value);
    }
    if(m.cashCents)sectors.set('Cash',m.cashCents);
    if(m.depositCents)sectors.set('Deposits',m.depositCents);
    const rows=[...sectors].sort((a,b)=>b[1]-a[1]).map(([label,value])=>{
      const pct=value*100/Math.max(1,m.totalCents);
      return '<div><span>'+esc(label)+'</span><span class="sqi-share"><span style="width:'+Math.min(100,pct)+'%"></span></span><b>'+percent(pct)+'</b></div>';
    }).join('');
    return '<section id="sqi-risk">'+(stats.n?heading('Risk · last '+stats.n+(stats.n===1?' month':' months'))+ledger([
      ['Max drawdown',stats.dd?precisePercent(-stats.dd*100):'0%'],
      ['Monthly volatility',stats.vol===null?'From month 2':(stats.vol*100).toFixed(2)+'%']]):'')+
      (rows?heading('Allocation by sector')+'<div class="sqi-sectors">'+rows+'</div>':'')+'</section>';
  }
  function money(){
    const m=metric(),activity=investmentActivity(m),goal=activeGoal(state),held=catalog.filter(a=>state.holdings[a.id]),watched=catalog.filter(a=>!a.future&&(state.watch||[]).includes(a.id)&&!held.includes(a)),exposure=Object.entries(m.exposure||{}).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
    let cta='';if(!hasAccess('money'))cta=button('go-module','Continue My Money','hub-primary','data-module="money"');else if(!goal)cta=button('open-goals','Create a goal','hub-primary');
    const details=activity?'<details id="hub-money-details" class="hub-disclosure"><summary>Details</summary><h4>Investment return '+moneyChange(m.returnCents)+' · '+precisePercent(m.returnPct)+'</h4>'+chart(state.portfolioHistory,'Total value history',true)+ledger([['Cash',fmt(m.cashCents)],['Reserved for goals',fmt(m.reservedCents)],['Deposits',fmt(m.depositCents)],['Investments',fmt(m.investedCents)],['Realized price result',moneyChange(m.realizedCents)],['Unrealized price change',moneyChange(m.unrealizedCents)],['Income paid',fmt(m.paidIncomeCents)],['Buying power at starting prices',fmt(m.realValueCents)]])+para(esc(m.riskExplanation))+analysisPanel(m)+(exposure.length?heading('Underlying exposure')+ledger(exposure.map(([id,value])=>[esc(byId[id]?byId[id].name:id),fmt(value)+' · '+percent(m.totalCents?value/m.totalCents*100:0)])):'')+'</details>':'';
    return '<section class="hub-hero"><div><span class="hub-hero-label">Total value</span><strong id="hub-total-value" class="hub-balance">'+fmt(m.totalCents)+' <small>credits</small></strong></div><div class="hub-available"><span>Available to spend</span><strong id="hub-available-cash">'+fmt(m.availableCashCents)+'</strong>'+(m.reservedCents?'<small>'+fmt(m.reservedCents)+' reserved for goals</small>':'')+'</div></section>'+(activity?performance(m):'')+decisionBar()+(pageReceipt?'<p id="hub-operation-receipt" class="hub-receipt-line" tabindex="-1" role="status">'+esc(pageReceipt)+'</p>':'')+((cta||!activity)?'<div class="hub-home-cta">'+cta+(!activity?button('tab','Explore market','hub-secondary','data-tab="market" data-category="all"'):'')+'</div>':'')+practiceHtml(null,'money')+(goal?heading('Goal')+goalCard(goal,true):'')+
      (held.length?heading('Holdings')+'<div class="hub-asset-list">'+held.map(a=>assetRow(a,true)).join('')+'</div>':'')+(state.deposits.length?heading('Deposits')+state.deposits.map(d=>'<article class="hub-deposit-row">'+companyMark(d.offerId)+'<div><h4>'+esc(byId[d.offerId].name)+'</h4><p>'+fmt(d.principalCents)+' · '+(d.rateBps/100).toFixed(1)+'% per year · returns in month '+d.maturityTick+'</p></div>'+button('close-deposit','Close early','hub-link','data-deposit="'+d.id+'" aria-label="Close '+esc(byId[d.offerId].name)+' '+fmt(d.principalCents)+' early"')+'</article>').join(''):'')+(orders?.summary(state)||'')+(watched.length?heading('Watchlist')+'<div class="hub-asset-list">'+watched.map(assetRow).join('')+'</div>':'')+(latestMonthFeedback?'<section id="hub-month-result" class="hub-month-result" aria-label="Latest monthly result"><h3>Month '+latestMonthFeedback.tick+'</h3><p>'+esc(latestMonthFeedback.text)+'</p></section>':'')+stressTest(m,exposure)+details+'<div class="hub-context-actions">'+button('open-history','History','hub-link')+(activity||state.tick>=5?button('open-review','Review','hub-link'):'')+'</div>'+(m.canRestart?'<div class="hub-actions">'+button('open-review','Review your loss','hub-secondary')+button('restart','Review restart','hub-secondary')+'</div>':'');
  }
  function changeAt(id,tick=state.tick){
    const series=state.priceHistory[id]||[],at=series.findIndex(p=>p[0]===tick);
    if(at<1||series[at-1][0]!==tick-1)return null;
    return (series[at][1]/series[at-1][1]-1)*100;
  }
  function lessonLink(id,index,label,asset=''){
    if(typeof options.onGoToModule!=='function')return '';
    return button('go-module',esc(label)+' <span aria-hidden="true">→</span>','hub-link hub-study-link',
      'data-module="'+id+'" data-lesson="'+index+'" data-instrument="'+esc(asset)+'"');
  }
  function calendar(){
    const items=[[M.nextPolicyTick(state),'Policy rate review','']];
    const q=state.lab?.quest;
    if(q&&!q.result)items.push([q.start+lab.rule(q.id).months,lab.rule(q.id).name+' deadline','']);
    if(reports)items.push(...reports.calendar(state));
    if(Object.keys(state.holdings).some(id=>byId[id].category==='funds'||byId[id].category==='stocks'))items.push([M.nextPolicyTick(state),'Dividend review','']);
    for(const d of state.deposits){
      const amount=d.principalCents+Math.round(d.principalCents*d.rateBps*(d.maturityTick-d.openedTick)/120000);
      items.push([d.maturityTick,byId[d.offerId].name+' matures',fmt(amount)]);
    }
    for(const id of Object.keys(state.bondIssues)){
      const h=state.holdings[id];if(!h)continue;
      const issue=state.bondIssues[id],a=byId[id],q=M.quoteContext(state,id);
      if(issue.delayedUntil){items.push([issue.delayedUntil,a.name,'Delayed payment review']);continue;}
      if(q.nextPaymentMonths>0&&q.paymentCents!=null)items.push([state.tick+q.nextPaymentMonths,a.name+' coupon',fmt((q.paymentCents-(q.nextPaymentMonths===q.monthsLeft?a.faceCents:0))*h.quantity)]);
      items.push([issue.maturityTick,a.name+' principal',fmt(a.faceCents*h.quantity)]);
    }
    for(const goal of state.goals)if(!goal.spent&&goal.deadlineTick>=state.tick)items.push([goal.deadlineTick,goal.name+' due',fmt(goal.targetCents)]);
    return '<ol class="hub-schedule">'+items.sort((a,b)=>a[0]-b[0]).map(([tick,name,amount])=>
      '<li><span>Month '+tick+'</span><span>'+esc(name)+'</span><strong>'+esc(amount)+'</strong></li>').join('')+'</ol>';
  }
  function market(){
    const categories=[['all','All assets'],['deposits','Deposits'],['bonds','Bonds'],['stocks','Stocks'],['funds','Funds']],x=state.macro;
    const stocks=catalog.filter(a=>a.category==='stocks'),changes=stocks.map(a=>changeAt(a.id)).filter(v=>v!=null);
    const up=changes.filter(v=>v>0).length,down=changes.filter(v=>v<0).length;
    const breadth=changes.length?'<span class="hub-breadth"><span class="hub-positive">'+up+' up</span> · <span class="hub-negative">'+down+' down</span>'+(changes.length>up+down?' · '+(changes.length-up-down)+' flat':'')+'</span>':'';
    const economy='<details id="hub-economy" class="hub-disclosure hub-macro">'+
      '<summary><span>'+esc(x.name)+'</span><span>Policy rate <b>'+percent(x.interestBps/100)+'</b></span><span>Inflation <b>'+percent(x.inflationBps/100)+'</b></span>'+breadth+'<span class="hub-calendar-label">Calendar</span></summary>'+
      ledger([['Annual growth',percent(x.growthBps/100)],['Policy rate less inflation',percentChange((x.interestBps-x.inflationBps)/100)]])+
      calendar()+(Object.keys(state.bondIssues).some(id=>state.holdings[id])?para('Scheduled bond payments depend on the issuer.'):'')+
      lessonLink('bank',2,'Buying power','short')+'</details>';
    const controls='<div class="hub-filter" role="group" aria-label="Asset category">'+categories.map(([id,label])=>
      '<button type="button" data-hub-filter="'+id+'" aria-pressed="'+(filter===id)+'">'+label+'</button>').join('')+'</div>';
    return economy+priceChart('market-index')+controls+(filter==='deposits'?depositComparison('market'):'')+
      '<div class="hub-asset-list">'+catalog.filter(a=>!a.future&&(filter==='all'||a.category===filter)).map(assetRow).join('')+'</div>';
  }
  function goals(){const can=hasAccess('money');return practiceHtml('money','goals')+(!can?lockedCard({moduleId:'money'}):'')+state.goals.map(g=>goalCard(g)).join('')+(can?'<details id="hub-new-goal" class="hub-disclosure" '+(!state.goals.length?'open':'')+'><summary>New goal</summary><form id="hub-goal-form" novalidate><div class="hub-form"><label class="hub-field" for="hub-goal-name">Goal name<input id="hub-goal-name" name="name" type="text" maxlength="48" required placeholder="New headphones" value="'+esc(draft.goalName)+'" aria-describedby="hub-goal-error" aria-invalid="'+!!goalError+'"></label><div class="hub-form-inline"><label class="hub-field" for="hub-goal-target">Target · credits<input id="hub-goal-target" name="target" type="number" min="0.01" step="0.01" inputmode="decimal" value="'+esc(draft.goalTarget)+'" aria-describedby="hub-goal-error" aria-invalid="'+!!goalError+'"></label><label class="hub-field" for="hub-goal-deadline">Needed in · months<input id="hub-goal-deadline" name="deadline" type="number" min="1" max="10000" step="1" value="'+esc(draft.goalDeadline)+'" aria-describedby="hub-goal-error" aria-invalid="'+!!goalError+'"></label></div><p id="hub-goal-error" class="hub-field-error">'+esc(goalError)+'</p><button type="submit" id="hub-add-goal" class="hub-primary" data-hub-action="add-goal">Create goal</button></div></form></details>':'');}
  const eventInfo=item=>M.events&&M.events[item.eventId]||{title:'Economic update',description:'The simulated economy has changed.',sectors:[]};
  function newsCard(item,scope='news'){
    scope=typeof scope==='string'?scope:'news';
    const e=eventInfo(item),sectors=e.sectors||[],assets=affectedAssets(item),m=metric();
    const exposed=Object.entries(m.exposure||{}).filter(([id,v])=>v>0&&byId[id]&&(sectors.includes(id)||sectors.includes(byId[id].sector)));
    const value=exposed.reduce((n,[,v])=>n+v,0);
    const lesson=['rates','hold','easing'].includes(item.eventId)?['debt',1,'How bond prices move','sovereign']:
      ['business',1,'How expectations move prices',assets.find(a=>a.category==='stocks')?.id||'pixel'];
    const buttons=assets.map(a=>{
      const move=changeAt(a.id,item.tick);
      return '<button type="button" class="hub-news-asset" data-hub-asset="'+a.id+'" data-news-tick="'+item.tick+'">'+companyMark(a.id)+'<span>'+esc(a.name)+(move===null?'':' '+percentChange(move))+'</span></button>';
    }).join('');
    return '<article class="hub-news-card" id="hub-news-story-'+scope+'-'+item.tick+'" tabindex="-1">'+
      '<p class="hub-secondary-text">Month '+item.tick+(value?' · '+percent(value/m.totalCents*100)+' of your portfolio exposed now':'')+'</p>'+
      '<h4>'+esc(e.title)+'</h4>'+para(esc(e.description))+'<div class="hub-news-assets" aria-label="Affected assets and price changes in month '+item.tick+'">'+buttons+'</div>'+
      '<details id="hub-news-context-'+scope+'-'+item.tick+'" class="hub-disclosure"><summary>Your connection</summary>'+
      (exposed.length?ledger(exposed.map(([id,v])=>[esc(byId[id].name),fmt(v)])):para('You currently hold none of these assets directly or through a fund.'))+
      (e.secondary?para(esc(e.secondary)):'')+lessonLink(...lesson)+'</details></article>';
  }
  function news(){return (reports?.news(state)||'')+(latestMonthFeedback?'<section class="hub-month-result"><h4>Month '+latestMonthFeedback.tick+' · your result</h4><p>'+esc(latestMonthFeedback.text)+'</p></section>':'')+(state.news.length?[...state.news].reverse().map(n=>newsCard(n,'news')).join(''):'<p class="hub-copy">The first market headline arrives in month 1.</p>')+para('Changes cover the full month. Exposure includes fund holdings at current prices.');}
  function review(){const r=M.review(state),p=r.snapshot,bench=p.benchmarks,shortfalls=['cash','deposit','fund'].filter(k=>bench[k+'ShortfallCents']>0);return '<p id="hub-review-period" class="hub-secondary-text" data-from-month="'+r.fromTick+'" data-to-month="'+r.toTick+'">Months '+r.fromTick+'–'+r.toTick+' · values at month '+r.toTick+'</p>'+[['Result',r.whatHappened],['What changed',r.whatWorked],['Next decision',r.next]].map(([title,text])=>'<section class="hub-review-part"><h4>'+title+'</h4>'+para(esc(text))+'</section>').join('')+'<details id="hub-review-comparisons" class="hub-disclosure"><summary>Compare alternatives</summary>'+(bench.unavailable?para('Comparison unavailable at this time scale.'):ledger([['Your total value at month '+r.toTick,'<span id="hub-review-total">'+fmt(p.totalCents)+'</span>'],['All cash','<span id="hub-review-cash">'+fmt(bench.cashCents)+'</span>'],['Rolling short deposits','<span id="hub-review-deposits">'+fmt(bench.depositCents)+'</span>'],['Broad fund','<span id="hub-review-fund">'+fmt(bench.fundCents)+'</span>']])+para(esc(r.whatIf))+(shortfalls.length?para('Unfunded purchases: '+shortfalls.map(k=>k+' '+fmt(bench[k+'ShortfallCents'])).join('; ')+'.'):''))+'</details><div class="hub-actions">'+button('go-module','Continue '+esc(moduleNames[r.nextModuleId]||'My Money'),'hub-primary','data-module="'+esc(r.nextModuleId)+'"')+button('close-secondary','Back to my money','hub-secondary')+'</div>'+(metric().canRestart?'<div class="hub-actions">'+button('restart','Review restart','hub-secondary')+'</div>':'');}
  function history(){const names={buy:'Asset purchase',sell:'Asset sale','deposit-open':'Deposit opened','deposit-close':'Deposit closed early','deposit-maturity':'Deposit matured',interest:'Interest paid',coupon:'Coupon paid',dividend:'Dividend paid',principal:'Bond repaid','payment-delay':'Payment delayed',default:'Bond default',reward:'Learning credits','goal-spend':'Goal purchase',restart:'New attempt',migration:'Previous balance imported'};const rows=state.history.filter(e=>!(e.kind==='principal'&&e.amountCents===0&&e.quantity===0));return '<p class="hub-secondary-text">Latest 20 transactions</p>'+(rows.length?[...rows].reverse().map(e=>{const a=byId[e.assetId],out=['buy','deposit-open','goal-spend'].includes(e.kind),income=['interest','coupon','dividend','reward'].includes(e.kind);let detail='Month '+e.tick+(a?' · '+esc(a.name):'')+(e.quantity?' · '+e.quantity+' '+(e.quantity===1?'unit':'units'):'');let value=(out?'−':income?'+':'')+fmt(e.amountCents);if(e.kind==='default'){if(e.costCents!==undefined)detail+=' · Paid '+fmt(e.costCents)+'; capital result '+signed(e.amountCents-e.costCents);else detail+=' · '+fmt(e.quantity*(a&&a.faceCents||10000)-e.amountCents)+' of face value unpaid';value=fmt(e.amountCents)+' recovered';}if(e.kind==='payment-delay'){detail+=' · No principal received';value='No payment';}return '<article class="hub-history-row">'+(a?companyMark(a.id):'')+'<div><h4>'+esc(names[e.kind]||'Account update')+'</h4><p>'+detail+'</p></div><strong>'+value+'</strong></article>';}).join(''):para('No transactions yet.'));}
  const panels={money,market};
  host.innerHTML='<div class="hub"><header class="hub-header"><div><h2>Financial Hub</h2><p id="hub-clock-note" class="hub-clock-note">Month '+state.tick+' · 1 min per month</p></div><details id="hub-demo" class="hub-demo"><summary>Demo <span id="hub-demo-state">'+(state.prototypeToolsAccess?'on':'off')+'</span></summary><div>'+button('toggle-prototype-tools',state.prototypeToolsAccess?'Restore lesson-based access':'Unlock all tools · prototype','hub-secondary','id="hub-prototype-tools" aria-pressed="'+state.prototypeToolsAccess+'"')+'</div></details></header><nav class="hub-tabs" aria-label="Financial Hub sections">'+[['money','My money'],['market','Market']].map(([id,label])=>'<button type="button" data-hub-tab="'+id+'" aria-pressed="'+(tab===id)+'">'+label+'</button>').join('')+'</nav><p id="hub-notice" class="hub-system-notice" role="status"></p><div id="hub-panel"></div><dialog id="hub-secondary-dialog" class="hub-dialog" aria-labelledby="hub-secondary-title"><div class="hub-dialog-top"><h3 id="hub-secondary-title"></h3>'+button('close-secondary','×','hub-icon-button','aria-label="Close section"')+'</div><div id="hub-secondary-learning-cue" class="hub-learning-cue-host"></div><p id="hub-secondary-notice" class="hub-receipt-line" role="status"></p><div id="hub-secondary-content"></div></dialog><dialog id="hub-asset-dialog" class="hub-dialog" aria-labelledby="hub-detail-title"><div class="hub-dialog-top hub-asset-top">'+button('close-detail','×','hub-icon-button','aria-label="Close asset details"')+'</div><div id="hub-asset-learning-cue" class="hub-learning-cue-host"></div><p id="hub-detail-notice" class="hub-action-notice" role="status"></p><div id="hub-detail"></div></dialog></div>';
  if(doc&&typeof doc.createElement==='function'){newsHost=doc.createElement('div');newsHost.className='hub hub-news-host';newsHost.innerHTML='<dialog id="hub-news-dialog" class="hub-dialog" aria-labelledby="hub-news-title"><div class="hub-dialog-top"><h3 id="hub-news-title" tabindex="-1">News</h3>'+button('close-news','×','hub-icon-button','aria-label="Close news"')+'</div><div id="hub-news-content"></div></dialog>';root.appendChild(newsHost);}
  function renderNews(preserveFocus=true){const saved=preserveFocus?captureFocus():null;try{const content=$('hub-news-content');if(content)content.innerHTML=news();markInteractive();}finally{if(preserveFocus)restoreFocus(saved);}}
  function closeNews(){const dialog=$('hub-news-dialog'),opener=newsOpener;if(dialog&&dialog.open)dialog.close();newsOpen=false;newsOpener=null;syncPractice();restoreFocus(opener);}
  function openNews(){if(disposed||!$('hub-news-dialog'))return false;pulse();const opener=captureFocus();closeDetail();closeSecondary();newsOpener=opener;newsOpen=true;renderNews();syncPractice();const dialog=$('hub-news-dialog');if(!dialog.open)dialog.showModal();focus('hub-news-title');return true;}
  function closeOverlays(){closeNews();closeDetail();closeSecondary();}
  function goalImpact(after,kind='buy'){const g=activeGoal(after);if(!g)return '';const available=M.metrics(after).availableCashCents+g.reservedCents,short=Math.max(0,g.targetCents-available);return 'After this '+(kind==='sell'?'sale':kind==='deposit'?'deposit':'purchase')+': '+fmt(Math.min(available,g.targetCents))+' of '+fmt(g.targetCents)+' available for '+g.name+'. '+(short?fmt(short)+' short.':'Goal covered.')+(after.deposits.length?' Deposits excluded from available cash.':'');}
  function previewSignature(){return JSON.stringify([state.tick,state.cashCents,state.goals.map(g=>[g.id,g.reservedCents,g.spent]),state.holdings,state.deposits]);}
  const executionPrice=(a,side=draft.side)=>{
    const q=M.orderQuote(state,a.id);
    return side==='sell'?q.bidCents:q.askCents;
  };
  function orderFor(a){
    return {kind:draft.side,assetId:a.id,quantity:Number(draft.quantity),quoted:true,
      expectedTick:state.tick,expectedPriceCents:executionPrice(a)};
  }
  function tradeResult(){return M.transact(state,orderFor(byId[detailId]));}
  function fieldError(text){assetError=text||'';const el=$('hub-quantity')||$('hub-deposit-amount'),error=$('hub-field-error');if(el)el.setAttribute('aria-invalid',String(!!text));if(error)error.textContent=assetError;}
  function updateLiveTrade(){const a=byId[detailId],summary=$('hub-live-summary'),impact=$('hub-live-goal-impact');if(!a||!summary)return;const result=tradeResult();let error=result.error;if(error&&draft.side==='sell'&&Number(draft.quantity)>(state.holdings[a.id]?.quantity||0))error='You own '+(state.holdings[a.id]?.quantity||0)+' units. Choose that amount or less.';fieldError(error);summary.textContent=error?'':(draft.side==='buy'?'Cost ':'Proceeds ')+fmt(Number(draft.quantity)*executionPrice(a))+'. Cash after '+fmt(result.state.cashCents)+'.';if(impact)impact.textContent=error?'':goalImpact(result.state,draft.side);}
  function depositResult(){return M.openDeposit(state,{offerId:detailId,amount:draft.depositAmount});}
  function updateLiveDeposit(){const a=byId[detailId],summary=$('hub-live-summary'),impact=$('hub-live-goal-impact');if(!a||!summary)return;const result=depositResult(),amount=Number(draft.depositAmount),income=Number.isFinite(amount)&&amount>0?Math.round(amount*100*liveDepositRate(a)/10000*a.termTicks/12):0;fieldError(result.error);summary.textContent=result.error?'':'Deposit '+fmt(Math.round(amount*100))+'. Cash after '+fmt(result.state.cashCents)+'.';if(impact)impact.textContent=result.error?'':goalImpact(result.state,'deposit');if($('hub-deposit-interest'))$('hub-deposit-interest').textContent=fmt(income);if($('hub-deposit-return'))$('hub-deposit-return').textContent=fmt(Math.round((amount||0)*100)+income);const forecast=$('hub-deposit-forecast');if(forecast)forecast.outerHTML=forecastHtml(a);}
  function buildPreview(){pulse();if(stage==='expired')return false;const a=byId[detailId];if(!a||!unlocked(a)){assetNotice='Complete '+(moduleNames[a&&a.moduleId]||'the required module')+' to use this tool.';stage='input';preview=null;renderDetail();return false;}const result=a.category==='deposits'?depositResult():tradeResult();if(result.error){stage='input';assetError=result.error;assetNotice='';preview=null;renderDetail();focus(a.category==='deposits'?'hub-deposit-amount':'hub-quantity');return false;}const after=M.metrics(result.state);if(a.category==='deposits'){const d=result.state.deposits.at(-1),income=Math.round(d.principalCents*d.rateBps*a.termTicks/120000);preview={kind:'deposit',order:{offerId:a.id,amount:draft.depositAmount},tick:state.tick,signature:previewSignature(),principalCents:d.principalCents,rateBps:d.rateBps,maturityTick:d.maturityTick,incomeCents:income,returnCents:d.principalCents+income,cashAfter:after.cashCents,goalImpact:goalImpact(result.state,'deposit')};}else{const quantity=Number(draft.quantity),position=result.state.holdings[a.id];preview={kind:'trade',order:orderFor(a),tick:state.tick,signature:previewSignature(),totalCents:quantity*executionPrice(a),spreadCents:quantity*Math.abs(executionPrice(a)-price(a)),realized:after.realizedCents-state.realizedCents,exposure:after.exposure,totalAfter:after.totalCents,cashAfter:after.cashCents,availableAfter:after.availableCashCents,weight:after.totalCents?(position?position.quantity*price(a):0)/after.totalCents*100:0,goalImpact:goalImpact(result.state,draft.side)};}stage='review';assetError='';landingCue=null;return true;}
  function orderRisk(p){
    const largest=Object.entries(p.exposure).sort((a,b)=>b[1]-a[1])[0];
    if(!largest||!p.totalAfter)return '';
    const share=100*largest[1]/p.totalAfter;
    return '<p class="'+(share>40?'hub-risk':'hub-secondary-text')+'">Largest exposure after this trade · '+esc(byId[largest[0]].name)+' '+percent(share)+', including funds.</p>';
  }
  function previewHtml(){if(!preview)return '';const p=preview,a=byId[detailId],deposit=p.kind==='deposit';return '<section id="hub-trade-preview" aria-label="'+(deposit?'Deposit':'Trade')+' confirmation"><h4>'+ (deposit?'Review deposit':p.order.kind==='buy'?'Review purchase':'Review sale')+'</h4><p class="hub-secondary-text">Terms at month '+p.tick+'</p>'+ledger(deposit?[['Amount',fmt(p.principalCents)],['Fixed annual rate',(p.rateBps/100).toFixed(1)+'%'],['Maturity','Month '+p.maturityTick],['Interest at maturity',fmt(p.incomeCents)],['Amount returned',fmt(p.returnCents)],['Cash after deposit',fmt(p.cashAfter)]]:[['Quantity',String(p.order.quantity)],['Price per unit',fmt(p.order.expectedPriceCents)],['Spread cost vs mid · included',fmt(p.spreadCents)],...(p.order.kind==='sell'?[['Realized result',moneyChange(p.realized)]]:[]),['Total '+(p.order.kind==='buy'?'cost':'proceeds'),fmt(p.totalCents)],['Cash after this trade',fmt(p.cashAfter)],['Available after goal reserves',fmt(p.availableAfter)],['This asset’s share of total value',percent(p.weight)]])+(p.goalImpact?para(esc(p.goalImpact)):'')+(deposit?para('Early closure returns principal with no interest.'):orderRisk(p))+'<div class="hub-actions">'+button('edit-order','Edit order','hub-secondary','id="hub-edit-order"')+button(deposit?'confirm-deposit':'confirm-trade',deposit?'Confirm deposit':'Confirm '+p.order.kind,'hub-primary','id="'+(deposit?'hub-confirm-deposit':'hub-confirm')+'"')+'</div></section>';}
  function captureFocus(){const el=doc&&doc.activeElement;if(!el||!root.contains(el))return null;const attributes={};for(const name of ['data-hub-action','data-hub-asset','data-hub-tab','data-hub-filter','data-hub-reserve','data-goal','data-deposit','data-quest','data-practice-module','data-practice-asset','data-size','data-answer','data-reason','aria-label']){const value=el.getAttribute&&el.getAttribute(name);if(value!==null&&value!==undefined)attributes[name]=value;}const label=el.closest&&el.closest('label'),saved={element:el,id:el.id||'',tag:String(el.tagName||'').toLowerCase(),attributes,label:label?label.textContent.trim():'',start:null,end:null};try{if(typeof el.selectionStart==='number'&&typeof el.selectionEnd==='number'){saved.start=el.selectionStart;saved.end=el.selectionEnd;}}catch(_){}return saved;}
  function restoreFocus(saved){if(!saved)return;let target=saved.id?$(saved.id):null;const candidates=saved.tag?Array.from(root.querySelectorAll(saved.tag)):[];if(!target)target=candidates.find(el=>{const entries=Object.entries(saved.attributes);if(entries.length)return entries.every(([name,value])=>el.getAttribute(name)===value);const label=el.closest&&el.closest('label');return saved.label&&label&&label.textContent.trim()===saved.label;});if(!target&&candidates.includes(saved.element))target=saved.element;if(!target||target.disabled||host.hidden&&host.contains(target)||typeof target.focus!=='function')return;if(!doc||doc.activeElement!==target)try{target.focus({preventScroll:true});}catch(_){return;}if(saved.start!==null&&typeof target.setSelectionRange==='function')try{target.setSelectionRange(saved.start,saved.end);}catch(_){};}
  function renderDetail(preserveFocus=true){const saved=preserveFocus?captureFocus():null;try{renderDetailContent();renderNotice();}finally{if(preserveFocus)restoreFocus(saved);}}
  function instrumentContext(a){
    const c=M.quoteContext(state,a.id),issue=state.bondIssues[a.id],isDeposit=a.category==='deposits';
    let facts='',topic;
    if(issue){
      facts=(c.yieldPct==null?'': '<span>Yield to maturity <b>'+c.yieldPct.toFixed(2)+'%</b></span>')+
        (issue.delayedUntil?'<span>Payment pending</span>':'<span>Due in month '+(state.tick+c.nextPaymentMonths)+' <b>'+fmt(c.paymentCents)+' per bond</b></span>');
      topic=[a.id==='sovereign'?1:2,a.id==='sovereign'?'Bond prices':'Issuer risk'];
    }else if(isDeposit){
      facts='<span>Inflation <b>'+percent(state.macro.inflationBps/100)+'</b></span><span>Rate less inflation '+precisePercent(c.yieldPct-state.macro.inflationBps/100)+'</span>';
      topic=[2,'Buying power'];
    }else{
      const move=changeAt(a.id);
      if(move!==null)facts='<span>1 month '+precisePercent(move)+'</span>';
      if(state.tick>0&&c.sectorChangePct!=null)facts+='<span>'+esc(c.sector)+' '+precisePercent(c.sectorChangePct)+'</span>';
      topic=a.weights?[0,'Inside a fund']:[1,'Share prices'];
    }
    const link=unlocked(a)?lessonLink(a.moduleId,topic[0],topic[1],a.id):'';
    return '<div id="hub-instrument-context" class="hub-insight"><div class="hub-facts">'+facts+link+'</div>'+
      (c.driver?'<p>'+esc(c.driver)+'</p>':'')+'</div>';
  }
  function ticket(a,h,description){
    const q=M.orderQuote(state,a.id),buy=draft.side==='buy';
    const side=(kind,label)=>button('trade-side',label,'hub-secondary','id="hub-'+kind+'" data-side="'+kind+'" aria-pressed="'+(draft.side===kind)+'"');
    const capacity=buy?metric().availableCashCents/q.askCents:h.quantity;
    return '<div class="hub-trade-sides" role="group" aria-label="Trade action">'+side('buy','Buy')+(h.quantity?side('sell','Sell'):'')+
      '<span class="hub-spread" id="hub-spread"><span class="'+(!buy?'is-fill':'')+'">Bid <b>'+fmt(q.bidCents)+'</b></span><span class="'+(buy?'is-fill':'')+'">Ask <b>'+fmt(q.askCents)+'</b></span></span></div>'+
      '<input id="hub-side" type="hidden" value="'+draft.side+'"><div class="hub-order-size">'+
      '<label class="hub-field" for="hub-quantity">Whole units<input id="hub-quantity" type="number" min="1" step="1" inputmode="numeric" value="'+esc(draft.quantity)+'" aria-describedby="'+description+' hub-spread" aria-invalid="false"></label>'+
      [25,50,100].map(v=>button('size',v===100?'Max':v+'%','hub-secondary','data-size="'+v+'" aria-label="'+(buy?v+'% of available cash':v+'% of units held')+'" '+(Math.floor(capacity*v/100)?'':'disabled'))).join('')+'</div>';
  }
  function chooseSize(pct){
    const a=byId[detailId],input=$('hub-quantity');
    if(!a||!input||![25,50,100].includes(pct))return;
    const capacity=draft.side==='buy'?metric().availableCashCents/executionPrice(a):state.holdings[a.id]?.quantity||0;
    const units=Math.min(1000000,Math.floor(capacity*pct/100));
    if(!units)return;
    input.value=draft.quantity=String(units);assetNotice='';updateLiveTrade();renderNotice();
  }
  function renderDetailContent(){
    const target=$('hub-detail');if(!target)return;target.setAttribute('data-hub-stage',pending?'review':stage);
    if(pending){if(pending.kind==='spend'){const g=state.goals.find(g=>g.id===pending.id);target.innerHTML='<h3 id="hub-detail-title">Buy '+esc(g?g.name:'this goal')+'?</h3>'+(g?ledger([['Purchase',fmt(g.targetCents)],['Cash after purchase',fmt(state.cashCents-g.targetCents)]]):'')+para('This is a virtual purchase. It reduces your total value and is excluded from investment return.')+'<div class="hub-actions">'+button('confirm-spend','Confirm purchase','hub-primary')+button('close-detail','Keep saving','hub-secondary')+'</div>';return;}if(pending.kind==='close-deposit'){const d=state.deposits.find(x=>x.id===pending.id);target.innerHTML='<h3 id="hub-detail-title">Close '+esc(d?byId[d.offerId].name:'this deposit')+' early?</h3>'+(d?ledger([['Principal returned now',fmt(d.principalCents)],['Interest paid now','0'],['Cash after closure',fmt(state.cashCents+d.principalCents)],['Original maturity','Month '+d.maturityTick]]):'')+'<div class="hub-actions">'+button('confirm-close-deposit','Close deposit','hub-primary')+button('close-detail','Keep deposit','hub-secondary')+'</div>';return;}target.innerHTML='<h3 id="hub-detail-title">Begin another attempt?</h3>'+para('Start again with 900 credits. Learning progress and previous-attempt summaries remain.')+ledger([['Current total value',fmt(metric().totalCents)],['New starting money','900']])+'<div class="hub-actions">'+button('confirm-restart','Restart with 900 credits','hub-primary')+button('close-detail','Keep this attempt','hub-secondary')+'</div>';return;}
    const a=byId[detailId];if(!a)return;let html='<h3 id="hub-detail-title" class="hub-branded-heading">'+companyMark(a.id)+esc(a.name)+'</h3>';
    if(stage==='expired'){
      target.innerHTML=html+para('This bond matured. The order has expired.')+button('new-issue','View new issue','hub-primary','id="hub-current-issue"');
      return;
    }
    if(stage==='done'){target.innerHTML=html+'<section id="hub-receipt" class="hub-receipt" tabindex="-1" role="status" data-receipt-asset="'+a.id+'"><h4>Done</h4><p>'+esc(assetReceipt)+'</p></section><div class="hub-actions">'+button('new-order',a.category==='deposits'?'New deposit':'New order','hub-primary','id="hub-new-order"')+'</div>'+practiceHtml(a.moduleId,'asset-'+a.id);return;}
    if(stage==='review'&&preview){target.innerHTML=html+previewHtml();return;}
    const h=state.holdings[a.id]||{quantity:0,costCents:0},issue=state.bondIssues[a.id],isDeposit=a.category==='deposits';
    if(!h.quantity)draft.side='buy';
    html+='<p class="hub-detail-price">'+(isDeposit?(liveDepositRate(a)/100).toFixed(1)+'% <small>per year · '+a.termTicks+'-month term</small>':fmt(price(a))+' <small>mid price</small>')+'</p><p id="hub-key-conditions" class="hub-key-conditions">'+(isDeposit?'Fixed at opening. Early closure loses all interest.':esc(a.risk)+' risk'+(a.category==='bonds'?' · matures in month '+issue.maturityTick+(issue.delayedUntil?' · payment delayed':''):''))+'</p>';
    html+=instrumentContext(a);
    if(a.category==='stocks')html+='<section id="hub-company-overview" class="hub-company-overview"><p>'+esc(brand&&brand.description?brand.description(a.id):a.description)+'</p><p class="hub-secondary-text">Dividends are not guaranteed.</p></section>';
    html+='<div class="hub-trade-layout"><div class="hub-trade-chart">'+(isDeposit?forecastHtml(a):priceChart('asset-'+a.id))+(reports?.panel(state,a.id)||'')+'</div><div class="hub-ticket">';
    if(h.quantity&&!isDeposit)html+='<p id="hub-purchase-basis" class="hub-secondary-text">Average purchase cost '+fmt(h.costCents/h.quantity)+' credits per unit · '+h.quantity+' units owned · '+moneyChange(h.quantity*price(a)-h.costCents)+' unrealized</p>';
    if(unlocked(a)){
      const description='hub-owned hub-live-summary hub-live-goal-impact hub-field-error';html+='<p id="hub-owned" class="hub-owned">Available to spend '+fmt(metric().availableCashCents)+'.</p>';
      if(isDeposit)html+='<label class="hub-field" for="hub-deposit-amount">Amount · credits<input id="hub-deposit-amount" type="number" min="0.01" step="0.01" inputmode="decimal" value="'+esc(draft.depositAmount)+'" aria-describedby="'+description+'" aria-invalid="false"></label>';
      else html+=ticket(a,h,description);
      html+='<p id="hub-field-error" class="hub-field-error"></p><p id="hub-live-summary" class="hub-live-summary" role="status"></p><p id="hub-live-goal-impact" class="hub-copy"></p>'+button(isDeposit?'open-deposit':'preview',isDeposit?'Review deposit':'Review '+draft.side,'hub-primary','id="'+(isDeposit?'hub-open-deposit':'hub-preview')+'"');
    }else html+=lockedCard(a);
    html+=(orders?.ticket(state,a,{side:draft.side,quantity:draft.quantity,unlocked:unlocked(a),host})||'')+'</div></div>'+practiceHtml(a.moduleId,'asset-'+a.id);
    const description=issue&&issue.legacyCouponCents?'This imported bond pays its original '+fmt(issue.legacyCouponCents)+'-credit coupon per unit once, together with principal at maturity. There are no interim coupons. Issuer payment can be delayed.':a.description;let terms=para(esc(description).replace(/\bticks\b/g,'months').replace(/\btick\b/g,'month'));
    if(isDeposit)terms+=ledger([['Rate','Fixed when opened'],['Interest payment','Once at maturity'],['Top-ups and partial withdrawals','Not available'],['Early closure','Principal returned; no interest'],['Taxes and fees','Zero']]);
    else{terms+=ledger([['Units owned',String(h.quantity)],['Current position value',fmt(h.quantity*price(a))],['Purchase cost',fmt(h.costCents)],['Unrealized price change',moneyChange(h.quantity*price(a)-h.costCents)]]);if(a.category==='bonds')terms+=ledger([['Face value',fmt(a.faceCents)],['Annual coupon',((issue.couponBps??a.couponBps)/100).toFixed(2)+'% of face value'],['Payment schedule',issue.legacyCouponCents?'Original coupon '+fmt(issue.legacyCouponCents)+' per bond at maturity':'Every 3 months'],['Early sale','At the bid price'],['Yield to maturity','Annualized at mid price, assuming full payment'],['Issuer risk','Payment can be delayed or reduced']]);terms+=para('You buy at the ask and sell at the bid. The portfolio uses the midpoint. The gap is the spread.');if(a.weights){const total=Object.entries(a.weights).reduce((sum,[id,w])=>sum+w*state.prices[id]/state.fundReferences[id],0);terms+=heading('Inside the fund')+ledger(Object.entries(a.weights).map(([id,w])=>[esc(byId[id].name),percent(w*state.prices[id]/state.fundReferences[id]/total*100)]));}terms+='<div class="hub-actions">'+button('watch',(state.watch||[]).includes(a.id)?'Remove from watchlist':'Add to watchlist','hub-secondary')+'</div>';}
    html+=(isDeposit?depositComparison('asset-'+a.id,a):'')+'<details id="hub-asset-conditions" class="hub-disclosure"><summary>Conditions and details</summary>'+terms+'</details>';const related=relatedStories(a).slice(-2);if(related.length)html+='<details id="hub-related-news" class="hub-disclosure"><summary>Related news</summary>'+related.reverse().map(n=>newsCard(n,'related-'+a.id)).join('')+'</details>';target.innerHTML=html;if(isDeposit)updateLiveDeposit();else updateLiveTrade();
  }
  function renderSecondary(preserveFocus=true){const saved=preserveFocus?captureFocus():null;try{if(!secondary)return;$('hub-secondary-title').textContent={goals:'Goals',history:'History',news:'News',review:'Review',challenges:'Financial Challenges',whatif:'What if?'}[secondary];$('hub-secondary-content').innerHTML={goals,history,news,review,challenges,whatif}[secondary]();renderNotice();markInteractive();}finally{if(preserveFocus)restoreFocus(saved);}}
  function closeSecondary(){landingCue=null;renderLearningCue();const d=$('hub-secondary-dialog'),opener=secondaryOpener;if(d&&d.open)d.close();secondary=null;secondaryOpener=null;syncPractice();restoreFocus(opener);}
  function openSecondary(kind,cue=null){if(kind==='news')return openNews();const opener=captureFocus();closeNews();closeDetail();secondaryOpener=opener;secondary=kind;secondaryReceipt='';landingCue=cue;if(kind==='goals')readPractice('money','goals','terms');renderSecondary();syncPractice();const d=$('hub-secondary-dialog');if(!d.open)d.showModal();}
  function showDetail(id,cue=null){const opener=newsOpen?newsOpener:secondary?secondaryOpener:captureFocus();closeNews();closeSecondary();assetOpener=opener;detailId=id;openedIssue=state.bondIssues[id]?.issue;landingCue=cue;pending=null;preview=null;stage='input';assetReceipt='';assetNotice='';assetError='';pageReceipt='';draft.quantity='1';draft.side='buy';if(byId[id]&&byId[id].category==='stocks')readPractice('business',id,'company');renderDetail();syncPractice();markInteractive();const d=$('hub-asset-dialog');if(!d.open)d.showModal();}
  function showPending(value){const opener=secondary?secondaryOpener:captureFocus();closeNews();closeSecondary();assetOpener=opener;pending=value;detailId=null;preview=null;assetNotice='';assetError='';renderDetail();markInteractive();const d=$('hub-asset-dialog');if(!d.open)d.showModal();}
  function closeDetail(){landingCue=null;renderLearningCue();const d=$('hub-asset-dialog'),opener=assetOpener;if(d&&d.open)d.close();detailId=null;pending=null;preview=null;assetOpener=null;assetNotice='';assetError='';assetReceipt='';stage='input';syncPractice();restoreFocus(opener);}
  function markInteractive(){for(const selector of ['button','input','select','summary'])host.querySelectorAll(selector).forEach(el=>el.classList.add('cursor-interaction'));}
  function renderLearningCue(){const asset=byId[detailId],placements=[['hub-secondary-learning-cue',secondary==='goals'&&landingCue&&landingCue.moduleId==='money'],['hub-asset-learning-cue',!pending&&stage==='input'&&asset&&landingCue&&asset.moduleId===landingCue.moduleId]];for(const [id,show]of placements){const el=$(id),cue=show?landingCue:null;if(!el||renderedCueHosts.get(id)===cue)continue;el.innerHTML=cue?'<section class="hub-learning-cue" data-module="'+esc(cue.moduleId)+'" role="status">'+(cue.art?'<span class="hub-learning-cue-art" aria-hidden="true">'+cue.art+'</span>':'')+'<p>'+esc(cue.text)+'</p></section>':'';renderedCueHosts.set(id,cue);}}
  function renderNotice(){renderLearningCue();syncPractice();$('hub-notice').textContent=notice;$('hub-detail-notice').textContent=assetNotice;$('hub-secondary-notice').textContent=secondaryReceipt;}
  function render(){const saved=captureFocus(),disclosures=new Map(Array.from(root.querySelectorAll('.hub-disclosure')).map(el=>[el.id,el.open]));try{$('hub-prototype-tools').textContent=state.prototypeToolsAccess?'Restore lesson-based access':'Unlock all tools · prototype';$('hub-prototype-tools').setAttribute('aria-pressed',String(state.prototypeToolsAccess));$('hub-demo-state').textContent=state.prototypeToolsAccess?'on':'off';$('hub-clock-note').textContent='Month '+state.tick+' · 1 min per month'+(sharedClock?' · Shared market':'');host.querySelectorAll('[data-hub-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.hubTab===tab)));$('hub-panel').innerHTML=panels[tab]();renderNotice();if($('hub-asset-dialog').open)renderDetail(false);if($('hub-secondary-dialog').open)renderSecondary(false);if(newsOpen)renderNews(false);for(const el of root.querySelectorAll('.hub-disclosure'))if(disclosures.has(el.id))el.open=disclosures.get(el.id);markInteractive();}finally{restoreFocus(saved);}}
  function saveResult(result){if(!result||result.error)return false;state=result.state;render();changed();return true;}
  function completeOrder(){pulse();if(!preview)return;const a=byId[detailId],isDeposit=preview.kind==='deposit';if(!unlocked(a)){preview=null;stage='input';assetNotice='Complete '+moduleNames[a.moduleId]+' to use this tool.';renderDetail();return;}const stale=preview.signature!==previewSignature()||preview.tick!==state.tick||!isDeposit&&preview.order.expectedPriceCents!==executionPrice(a,preview.order.kind);if(stale){if(buildPreview()){assetNotice='The quote or available cash changed. Review the updated terms, then confirm again.';renderDetail();focus(isDeposit?'hub-confirm-deposit':'hub-confirm');}return;}const p=preview,result=isDeposit?M.openDeposit(state,p.order):M.transact(state,p.order);if(result.error){assetNotice='';assetError=result.error;stage='input';preview=null;renderDetail();focus(isDeposit?'hub-deposit-amount':'hub-quantity');return;}state=result.state;assetReceipt=isDeposit?fmt(p.principalCents)+' deposited in '+a.name+'. '+fmt(p.returnCents)+' returns in month '+p.maturityTick+'. Cash after deposit '+fmt(state.cashCents)+'.':(p.order.kind==='buy'?'Bought ':'Sold ')+p.order.quantity+' '+a.name+' for '+fmt(p.totalCents)+'. Cash after order '+fmt(state.cashCents)+'.';if(isDeposit)tab='money';if(!state.holdings[a.id])draft.side='buy';preview=null;stage='done';assetNotice='';render();changed();focus('hub-receipt');}
  function createGoal(){if(!hasAccess('money')){secondaryReceipt='Complete My Money to create goals.';renderSecondary();return;}const result=M.addGoal(state,{name:draft.goalName,target:draft.goalTarget,deadlineTicks:Number(draft.goalDeadline)});if(result.error){goalError=result.error.replace(/\btick\b/g,'month');renderSecondary();focus('hub-goal-name');return;}const g=result.state.goals.at(-1);state=result.state;draft.goalName='';goalError='';landingCue=null;secondaryReceipt='Goal created: '+g.name+' · '+fmt(g.targetCents)+'.';render();const d=$('hub-new-goal');if(d)d.open=false;changed();focus('hub-goal-title-'+g.id);}
  function reserveGoal(id){if(!hasAccess('money')){secondaryReceipt='Complete My Money to manage goal reserves.';renderSecondary();return;}const g=state.goals.find(g=>g.id===id),amount=Object.hasOwn(draft.reserves,id)?draft.reserves[id]:String(g.reservedCents/100),result=M.reserveGoal(state,id,amount);if(result.error){reserveErrors[id]=result.error;renderSecondary();focus('hub-reserve-'+id);return;}state=result.state;delete reserveErrors[id];secondaryReceipt=fmt(state.goals.find(g=>g.id===id).reservedCents)+' reserved for '+g.name+'. Available to spend '+fmt(metric().availableCashCents)+'.';render();changed();}
  function nextTick(){const before=state,beforeMetrics=metric(),result=M.advance(state);if(result.error){notice=result.error;invalidHold=true;renderNotice();return false;}state=result.state;const after=metric(),income=after.paidIncomeCents-beforeMetrics.paidIncomeCents,returned=before.deposits.filter(d=>!state.deposits.some(a=>a.id===d.id)).reduce((sum,d)=>sum+d.principalCents,0),fills=orders?.fills(state)||{cashDelta:0,count:0},settled=state.cashCents-before.cashCents-income-returned-fills.cashDelta,change=after.returnCents-beforeMetrics.returnCents-income,notes=[];if(fills.count)notes.push(fills.count===1?'Limit order filled':fills.count+' limit orders filled');if(returned)notes.push(fmt(returned)+' deposit principal returned');if(settled)notes.push(fmt(settled)+' returned from bond settlement');if(income)notes.push(fmt(income)+' income paid');if(change)notes.push('Investment value '+(change<0?'fell ':'rose ')+fmt(Math.abs(change)));latestMonthFeedback=notes.length?{tick:state.tick,text:notes.join('. ')+'.'}:null;return true;}
  function pulse(renderNow=true,notify=true){
    if(disposed||clockSyncing)return false;const current=now();if(!Number.isFinite(current))return false;const delta=Math.max(0,current-lastNow);lastNow=Math.max(lastNow,current);if(invalidHold)return false;elapsedMs+=delta;let advanced=false;clockSyncing=true;
    try{
      // Replay long absences once, then keep the last month separate for the receipt.
      if(elapsedMs>=180000 && M.advanceMonths){
        const months=Math.min(1000000,Math.floor(elapsedMs/60000)-1),result=M.advanceMonths(state,months);
        if(result.error){invalidHold=true;notice=result.error;renderNotice();return false;}
        state=result.state;elapsedMs-=months*60000;advanced=true;
      }
      while(elapsedMs>=60000){elapsedMs-=60000;if(!nextTick()){elapsedMs=0;break;}advanced=true;}
      if(advanced&&detailId&&openedIssue&&openedIssue!==state.bondIssues[detailId]?.issue&&stage!=='done'){
        stage='expired';preview=null;assetNotice='';landingCue=null;
      }
      if(advanced&&renderNow)render();if(advanced&&notify)changed();}finally{clockSyncing=false;}return advanced;
  }
  function stopTimer(){if(timer!==null&&typeof clearInterval==='function'){clearInterval(timer);timer=null;}}
  function startTimer(){stopTimer();if(!disposed&&!invalidHold&&typeof setInterval==='function')timer=setInterval(pulse,500);}
  function setActive(value){if(disposed)return;pulse();value=!!value;if(active===value)return;active=value;if(!active){closeDetail();closeSecondary();}}
  function onVisibility(){pulse();}
  function onPageShow(){if(!disposed){pulse();startTimer();}}
  function onPageHide(){if(disposed)return;if(!pulse())changed();stopTimer();}
  function onClick(event){pulse();const target=event.target,a=target.closest('[data-hub-asset]');if(a){const id=a.dataset.hubAsset;if(a.dataset.newsTick&&byId[id]&&byId[id].category==='stocks')readPractice('business',id,'news');if(newsOpen&&typeof options.onOpenHub==='function')options.onOpenHub();showDetail(id);if(a.dataset.hubReport){const panel=$('hub-report-'+id);if(panel){panel.open=true;panel.querySelector('summary')?.focus();}}return;}const summary=target.closest('summary');if(summary&&summary.parentElement&&summary.parentElement.id==='hub-asset-conditions'){event.preventDefault();const details=summary.parentElement;details.open=!details.open;if(details.open&&byId[detailId]){const asset=byId[detailId];if(readPractice(asset.moduleId,asset.id,'terms')){const scope='asset-'+asset.id,mission=$('hub-practice-'+scope);if(mission)mission.outerHTML=practiceHtml(asset.moduleId,scope);markInteractive();}}return;}const story=target.closest('[data-hub-chart-news]');if(story){openNews();focus('hub-news-story-news-'+story.dataset.newsTick);return;}const t=target.closest('[data-hub-tab]');if(t){landingCue=null;tab=t.dataset.hubTab==='market'?'market':'money';render();changed();return;}const category=target.closest('[data-hub-filter]');if(category){filter=category.dataset.hubFilter;render();return;}const b=target.closest('[data-hub-action]');if(!b)return;const action=b.dataset.hubAction;
    if(action==='open-challenges'){pick=null;leaving=false;openSecondary('challenges');return;}
    if(action==='open-whatif'){replayDraft.key=null;openSecondary('whatif');return;}
    if(action==='choose-quest'&&lab.rule(b.dataset.quest)){pick=b.dataset.quest;renderSecondary(false);focus('sqi-start');return;}
    if(action==='back-quests'){pick=null;renderSecondary(false);focus('sqi-choice-student');return;}
    if(action==='start-quest'){
      const result=M.startQuest(state,b.dataset.quest);
      if(result.error){secondaryReceipt=result.error;renderNotice();return;}
      pick=null;leaving=false;saveResult(result);focus('sqi-next');return;
    }
    if(action==='leave-quest'||action==='stay-quest'){leaving=action==='leave-quest';renderSecondary(false);focus(leaving?'sqi-finish':'sqi-next');return;}
    if(action==='finish-quest'){pick=null;leaving=false;saveResult(M.leaveQuest(state));focus('sqi-choice-student');return;}
    if(action==='quest-asset'&&byId[b.dataset.target]){showDetail(b.dataset.target);return;}
    if(action==='close-news'){closeNews();return;}
    if(action==='chart-news'){openNews();focus('hub-news-story-news-'+b.dataset.newsTick);return;}
    if(action==='practice-open'){const id=b.dataset.practiceModule;if(progress(id)!==3)return;if(id==='money')openSecondary('goals');else{const asset=catalog.find(a=>a.moduleId===id&&!a.future);if(asset)showDetail(asset.id);}return;}
    if(action==='practice-defer'||action==='practice-answer'){const id=b.dataset.practiceModule;if(progress(id)!==3)return;const result=action==='practice-defer'&&typeof M.practiceRecord==='function'?M.practiceRecord(state,{moduleId:id,assetId:b.dataset.practiceAsset,decision:'defer',reason:b.dataset.reason}):action==='practice-answer'&&typeof M.practiceCheck==='function'?M.practiceCheck(state,{moduleId:id,answer:Number(b.dataset.answer)}):null;if(practiceResult(result)){const task=M.practiceTask(state,id),home=!detailId&&secondary!=='goals',completed=action==='practice-answer'&&task&&task.phase==='proved';if(home&&completed)pageReceipt=task.feedback;render();const scope=detailId?'asset-'+detailId:secondary==='goals'?'goals':'money';focus(home&&completed?'hub-operation-receipt':'hub-practice-'+scope+'-feedback');}return;}
    if(action==='toggle-prototype-tools'){const inside=!!b.closest('dialog'),on=!state.prototypeToolsAccess,result=M.setPrototypeToolsAccess(state,on);if(!result.error){if(!on){closeDetail();closeSecondary();}saveResult(result);$('hub-demo').open=false;if(inside&&on)focus(secondary==='challenges'?'sqi-next':byId[detailId]?.category==='deposits'?'hub-deposit-amount':detailId?'hub-quantity':'hub-goal-name');}}
    else if(action==='close-detail')closeDetail();else if(action==='close-secondary')closeSecondary();else if(['open-goals','open-history','open-news','open-review'].includes(action))openSecondary(action.slice(5));
    else if(action==='tab'){landingCue=null;tab=b.dataset.tab==='market'?'market':'money';if(b.dataset.category)filter=b.dataset.category;render();changed();}
    else if(action==='go-module'){
      const id=b.dataset.module,lesson=b.dataset.lesson,asset=b.dataset.instrument||detailId;
      closeOverlays();setActive(false);
      if(typeof options.onGoToModule==='function')options.onGoToModule(id,lesson===undefined?undefined:Number(lesson),asset);
    }
    else if(action==='size')chooseSize(Number(b.dataset.size));
    else if(action==='trade-side'){if(b.dataset.side==='sell'&&!(state.holdings[detailId]&&state.holdings[detailId].quantity))return;draft.side=b.dataset.side;assetNotice='';assetError='';renderDetail();focus('hub-quantity');}
    else if(action==='preview'||action==='open-deposit'){if(buildPreview()){assetNotice='';renderDetail();focus(preview.kind==='deposit'?'hub-confirm-deposit':'hub-confirm');}}
    else if(action==='edit-order'){stage='input';preview=null;assetNotice='';renderDetail();focus(byId[detailId].category==='deposits'?'hub-deposit-amount':'hub-quantity');}
    else if(action==='confirm-trade'||action==='confirm-deposit')completeOrder();
    else if(action==='new-order'||action==='new-issue'){openedIssue=state.bondIssues[detailId]?.issue;stage='input';preview=null;assetReceipt='';assetNotice='';assetError='';draft.quantity='1';draft.side='buy';renderDetail();focus(byId[detailId].category==='deposits'?'hub-deposit-amount':'hub-quantity');}
    else if(action==='watch'){const a=byId[detailId],was=state.watch.includes(a.id),result=M.setWatch(state,a.id);if(!result.error){assetNotice=a.name+(was?' removed from':' added to')+' watchlist.';saveResult(result);}}
    else if(action==='add-goal'){event.preventDefault();createGoal();}
    else if(action==='reserve-goal')reserveGoal(Number(b.dataset.goal));
    else if(action==='spend-goal'){if(!hasAccess('money')){secondaryReceipt='Complete My Money to buy a goal.';renderSecondary();return;}showPending({kind:'spend',id:Number(b.dataset.goal)});}
    else if(action==='confirm-spend'){const p=pending,g=p&&state.goals.find(g=>g.id===p.id);if(!hasAccess('money')){assetNotice='Complete My Money before buying a goal.';renderNotice();return;}if(g){const result=M.spendGoal(state,g.id);if(result.error){assetNotice=result.error;renderNotice();return;}state=result.state;pageReceipt=g.name+': '+fmt(g.targetCents)+' spent. Cash '+fmt(state.cashCents)+'.';closeDetail();tab='money';render();changed();}}
    else if(action==='close-deposit')showPending({kind:'close-deposit',id:Number(b.dataset.deposit)});
    else if(action==='confirm-close-deposit'){const p=pending,d=p&&state.deposits.find(d=>d.id===p.id);if(d){const result=M.closeDeposit(state,d.id);if(result.error){assetNotice=result.error;renderNotice();return;}state=result.state;pageReceipt=byId[d.offerId].name+': '+fmt(d.principalCents)+' principal returned. Interest 0. Cash '+fmt(state.cashCents)+'.';closeDetail();tab='money';render();changed();}}
    else if(action==='restart')showPending({kind:'restart'});
    else if(action==='confirm-restart'){const result=M.restart(state,!!sharedClock);if(result.error){assetNotice=result.error;renderNotice();return;}state=result.state;if(!sharedClock){elapsedMs=0;lastNow=now();}latestMonthFeedback=null;pageReceipt='New attempt: '+fmt(state.startingCents)+' credits.';closeDetail();tab='money';render();changed();}
  }
  function onInput(event){const el=event.target;if(['sqi-size','sqi-rest','sqi-lot'].includes(el.id)){adjustReplay(el);return;}if(el.id==='hub-underlying'||el.id==='hub-shock'){updateShock(el);return;}if(el.dataset.hubChartCursor){const key=el.dataset.hubChartCursor,v=C.view(chartConfig(key)),point=v.points[Number(el.value)];if(point)selectChartMonth(key,point[0]);return;}if(el.dataset.hubChartWindow){const key=el.dataset.hubChartWindow;chartPreference(key).window=el.value;renderChart(key,el.id);return;}if(el.dataset.hubChartCompare){const key=el.dataset.hubChartCompare;chartPreference(key).compare=el.checked;renderChart(key,el.id);return;}if(el.dataset.hubDepositCompare){const scope=el.dataset.hubDepositCompare;comparisonPreference(scope)[el.dataset.compareField]=el.value;const result=$('hub-deposit-compare-'+scope+'-results');if(result)result.innerHTML=depositComparisonResults(scope);return;}if(el.id==='hub-quantity'){draft.quantity=el.value;assetNotice='';updateLiveTrade();renderNotice();}else if(el.id==='hub-side'){draft.side=el.value;updateLiveTrade();}else if(el.id==='hub-deposit-amount'){draft.depositAmount=el.value;assetNotice='';updateLiveDeposit();renderNotice();}else if(el.id==='hub-goal-name')draft.goalName=el.value;else if(el.id==='hub-goal-target')draft.goalTarget=el.value;else if(el.id==='hub-goal-deadline')draft.goalDeadline=el.value;else if(el.matches('[data-hub-reserve]'))draft.reserves[el.dataset.hubReserve]=el.value;}
  function pointerChart(event){if(!C||!Number.isFinite(event.clientX))return;const surface=event.target.closest('[data-hub-chart-surface]');if(!surface||event.target.closest('[data-hub-chart-news]'))return;const key=surface.dataset.hubChartSurface;if(event.type==='pointermove'&&chartPointer!==key)return;const rect=surface.getBoundingClientRect&&surface.getBoundingClientRect();if(!rect||rect.width<=0)return;const month=C.selectAtRatio(C.view(chartConfig(key)).points,(event.clientX-rect.left)/rect.width);if(month!==null)selectChartMonth(key,month);if(event.type==='pointerdown'){chartPointer=key;if(surface.setPointerCapture&&event.pointerId!==undefined)try{surface.setPointerCapture(event.pointerId);}catch(_){}}}
  function endChartPointer(){chartPointer=null;}
  function onSubmit(event){if(event.target.id==='hub-goal-form'){event.preventDefault();createGoal();}}
  const onDialogCancel=event=>{event.preventDefault();if(event.target===$('hub-news-dialog'))closeNews();else if(event.target===$('hub-secondary-dialog'))closeSecondary();else closeDetail();};
  host.addEventListener('click',onClick);host.addEventListener('input',onInput);host.addEventListener('change',onInput);host.addEventListener('submit',onSubmit);host.addEventListener('pointerdown',pointerChart);host.addEventListener('pointermove',pointerChart);host.addEventListener('pointerup',endChartPointer);host.addEventListener('pointercancel',endChartPointer);$('hub-asset-dialog').addEventListener('cancel',onDialogCancel);$('hub-secondary-dialog').addEventListener('cancel',onDialogCancel);
  function requestOrder(method,data){
    pulse();const result=method(state,data);if(result.error)return result.error;
    saveResult(result);return null;
  }
  const releaseOrders=orders?.bind(host,{getState:()=>state,place:input=>requestOrder(M.placeOrder,input),cancel:id=>requestOrder(M.cancelOrder,id)});
  if(newsHost){newsHost.addEventListener('click',onClick);$('hub-news-dialog').addEventListener('cancel',onDialogCancel);}
  if(doc&&typeof doc.addEventListener==='function')doc.addEventListener('visibilitychange',onVisibility);if(typeof window==='object'&&typeof window.addEventListener==='function'){window.addEventListener('pagehide',onPageHide);window.addEventListener('pageshow',onPageShow);}pulse(false,false);render();startTimer();
  return {getState(){pulse(false,false);return {...M.restore(state),ui:{remainingMs:Math.max(1,60000-elapsedMs),tab,wallTimestamp:lastNow}};},restore(raw){if(typeof M.isValid==='function'&&!M.isValid(raw)){notice='This saved simulation is invalid. Your current money and positions have been kept.';renderNotice();return false;}pulse(false,false);const capital=typeof M.upgradeStartingCapital==='function'?M.upgradeStartingCapital(M.restore(raw)):null,restored=capital&&capital.state||M.restore(raw);if(JSON.stringify(restored)===JSON.stringify(M.restore(state)))return;const stamp=raw&&raw.ui&&raw.ui.wallTimestamp;if(Number.isSafeInteger(stamp)&&stamp<=lastNow&&restored.tick<state.tick)return;state=restored;invalidHold=false;elapsedMs=0;lastNow=now();uiFrom(raw);closeOverlays();latestMonthFeedback=null;pageReceipt='';secondaryReceipt='';notice='Your saved simulation is restored. One real minute advances one month, including time away.';pulse(false,false);render();startTimer();},setActive,openNews,closeNews,closeOverlays,openChallenges(){pulse();tab='money';pick=null;leaving=false;render();openSecondary('challenges');},refresh(){pulse(false,false);render();},openMarket(){closeOverlays();setActive(true);tab='market';filter='all';render();return true;},openModule(id,learningCue=null,assetId=null){const cue=learningCue&&learningCue.moduleId===id&&typeof learningCue.text==='string'&&learningCue.text.trim()?{moduleId:id,text:learningCue.text,art:typeof learningCue.art==='string'?learningCue.art:''}:null;setActive(true);if(id==='money'){tab='money';render();openSecondary('goals',cue);return true;}tab='market';filter=id==='bank'?'deposits':id==='debt'?'bonds':id==='portfolio'?'funds':'stocks';render();const chosen=byId[assetId],item=chosen&&chosen.moduleId===id&&!chosen.future?chosen:id==='portfolio'?byId.broad:catalog.find(a=>a.moduleId===id&&!a.future);if(item)showDetail(item.id,cue);return !!item;},awardModule(id){if(progress(id)!==3)return false;const result=M.awardModule(state,id);if(result.error)return false;const different=JSON.stringify(result.state)!==JSON.stringify(state);state=result.state;if(different){pageReceipt='Module complete: 20 learning credits added. Investment return is unchanged.';render();changed();}return different;},destroy(){releaseOrders?.();disposed=true;active=false;stopTimer();for(const [type,fn]of [['click',onClick],['input',onInput],['change',onInput],['submit',onSubmit],['pointerdown',pointerChart],['pointermove',pointerChart],['pointerup',endChartPointer],['pointercancel',endChartPointer]])host.removeEventListener(type,fn);$('hub-asset-dialog').removeEventListener('cancel',onDialogCancel);$('hub-secondary-dialog').removeEventListener('cancel',onDialogCancel);if(newsHost){newsHost.removeEventListener('click',onClick);$('hub-news-dialog').removeEventListener('cancel',onDialogCancel);}if(doc&&typeof doc.removeEventListener==='function')doc.removeEventListener('visibilitychange',onVisibility);if(typeof window==='object'&&typeof window.removeEventListener==='function'){window.removeEventListener('pagehide',onPageHide);window.removeEventListener('pageshow',onPageShow);}closeOverlays();}};
}
globalThis.createFinancialHub=createFinancialHub;
