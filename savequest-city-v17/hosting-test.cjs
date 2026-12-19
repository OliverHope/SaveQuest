/* Real server handler and disk persistence, fake HTTP transport. No socket or browser. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {Readable}=require('node:stream');
const {createStore:createDemoStore,createHandler,createValidator,standaloneFiles,validProfile,AVATARS,SOURCES}=require('./multiplayer/server.cjs');
require('./practice.js');require('./reports.js');require('./orders.js');require('./investor.js');require('./hub-model.js');
const M=globalThis.SaveQuestHubModel,clone=value=>JSON.parse(JSON.stringify(value)),ok=result=>{assert.equal(result.error,null,result.error);return result.state;};
// These cross-version fixtures intentionally use the same path as the standalone local economy.
const createStore=options=>createDemoStore({...options,initialSeed:M.initialState().seed});
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'savequest-hosting-')),validator=createValidator();
const fixture=(hub=M.initialState(),patch={})=>({version:'module-buildings-city-v7',uiVersion:'city-financial-hub-v15',profile:{name:'Player',avatar:'fox'},mainDone:0,prototypeAccess:false,prototypeDone:[],sideDone:{flags:0,pause:0,security:0},active:'money:0',selected:'money',window:0,view:'city',lessonSessions:{v:1,s:{}},hubSimulation:{...clone(hub),ui:{remainingMs:60000,tab:'money',wallTimestamp:0}},...patch});
function transport(handler){return async(method,url,body,token,headers={})=>{
  const raw=typeof body==='string'?body:JSON.stringify(body||{}),request=Readable.from(body===undefined?[]:[Buffer.from(raw)]);
  Object.assign(request,{method,url,socket:{encrypted:false},headers:{host:'savequest.test',origin:'http://savequest.test','content-type':'application/json',...(token?{authorization:'Bearer '+token}:{}),...headers}});
  let status=200,output='';const response={destroyed:false,headers:{},setHeader(k,v){this.headers[k.toLowerCase()]=v;},writeHead(s,h){status=s;for(const[k,v]of Object.entries(h||{}))this.setHeader(k,v);},end(data){output=data==null?'':String(data);}};
  await handler(request,response);let data;try{data=JSON.parse(output);}catch{data=output;}return {status,data,headers:response.headers};
};}
async function main(){
  const start=Date.UTC(2026,11,18);
  let time=start;
  const store=createStore({dataDir:folder,validator,now:()=>time}),files=standaloneFiles(),call=transport(createHandler({store,files}));
  assert.equal((await call('GET','/api/leaderboard')).data.participants.length,0,'no seed or fake players');
  const a=(await call('POST','/api/session',{})).data,b=(await call('POST','/api/session',{})).data;
  assert.notEqual(a.token,b.token);assert.match(a.token,/^[A-Za-z0-9_-]{43}$/);assert.notEqual(a.profile.id,b.profile.id);assert.equal((await call('GET','/api/leaderboard')).data.participants.length,2,'each real anonymous join appears with zero actual progress');
  let ar=await call('POST','/api/profile',{revision:0,name:'Лиса 🦊',avatar:'fox'},a.token);assert.equal(ar.status,200);assert.equal(ar.data.profile.name,'Лиса 🦊');
  let h=ok(M.migrate({completedModules:['money']}));h=ok(M.addGoal(h,{name:'Trip',target:40,deadlineTicks:6}));h=ok(M.reserveGoal(h,h.goals[0].id,10));h=ok(M.practiceCheck(h,{moduleId:'money',answer:0}));
  const skillState=fixture(h,{mainDone:3,active:'bank:0'}),saved=await call('POST','/api/state',{revision:ar.data.revision,state:skillState},a.token);assert.equal(saved.status,200);assert.equal(saved.data.state.profile.name,'Лиса 🦊','state saves preserve the canonical profile endpoint identity');
  const bSaved=await call('POST','/api/state',{revision:0,state:fixture(ok(M.migrate({completedModules:['money','bank','debt','business','portfolio']})),{mainDone:15,active:'flags:0'})},b.token);assert.equal(bSaved.status,200);
  const board=(await call('GET','/api/leaderboard')).data;assert.equal(board.demo,true);assert.equal(board.participants.length,2);const learned=board.participants.find(p=>p.id===a.profile.id);assert.equal(learned.demonstratedSkills,1);assert.equal(learned.lessonsCompleted,3);assert.equal(board.participants.find(p=>p.id===b.profile.id).demonstratedSkills,0);assert(board.participants.every(p=>p.investmentReturnPct===0&&p.rank===1),'education progress and cash do not break equal-return ranks');
  for(const row of board.participants){assert.deepEqual(Object.keys(row).sort(),['id','name','avatar','rank','demonstratedSkills','lessonsCompleted','cashCredits','investmentReturnPct'].sort());assert(Number.isFinite(row.cashCredits)&&Number.isFinite(row.investmentReturnPct));}
  assert(!JSON.stringify(board).includes(a.token));assert(!JSON.stringify(board).includes('hubSimulation'));
  const rewound=await call('POST','/api/state',{revision:saved.data.revision,state:{...skillState,mainDone:0,active:'money:0'}},a.token);assert.equal(rewound.status,200);assert.equal((await call('GET','/api/leaderboard')).data.participants.find(p=>p.id===a.profile.id).demonstratedSkills,0,'root rewind hides proof retained in the financial reward ledger');
  const concurrent=await Promise.all([call('POST','/api/profile',{revision:rewound.data.revision,name:'Тигр',avatar:'tiger'},a.token),call('POST','/api/profile',{revision:rewound.data.revision,name:'Сова',avatar:'owl'},a.token)]);assert.deepEqual(concurrent.map(r=>r.status).sort(),[200,409],'same-revision concurrent writes cannot overwrite one another');
  assert.equal((await call('POST','/api/state',{revision:999,state:skillState},a.token)).status,409);
  const restarted=createStore({dataDir:folder,validator,now:()=>time});assert.equal((await restarted.session(a.token)).state.mainDone,0);assert.equal(restarted.leaderboard().participants.length,2,'disk restart restores real participants');
  const disk=fs.readdirSync(folder);assert(disk.includes('market-clock.json'));assert(disk.every(name=>name==='market-clock.json'||/^[a-f0-9]{64}\.json$/.test(name)));assert(!disk.map(name=>fs.readFileSync(path.join(folder,name),'utf8')).join('').includes(a.token),'tokens are hashed for storage');
  assert.equal((await call('GET','/api/profile',undefined,b.token)).data.profile.id,b.profile.id);assert.equal((await call('GET','/api/state',undefined,b.token)).status,404,'there is no public snapshot endpoint');
  assert.equal((await call('POST','/api/profile',{revision:0,name:'Bad',avatar:'fox'},null)).status,401);assert.equal((await call('POST','/api/session',{},null,{authorization:'Bearer invalid'})).status,401);
  assert.equal((await call('POST','/api/session',{},null,{origin:'https://another.test'})).status,403);assert.equal((await call('POST','/api/session',{},null,{'content-type':'text/plain'})).status,415);assert.equal((await call('POST','/api/session','{bad')).status,400);assert.equal((await call('POST','/api/session',' '.repeat(65537))).status,413);
  const badMoney=clone(skillState);badMoney.hubSimulation.cashCents++;assert.equal((await call('POST','/api/state',{revision:0,state:badMoney},b.token)).status,400);
  const badLessons={...skillState,mainDone:99};assert.equal((await call('POST','/api/state',{revision:0,state:badLessons},b.token)).status,400);
  const tooLarge={...skillState,unknown:'x'.repeat(17000)};assert.equal((await call('POST','/api/state',{revision:0,state:tooLarge},b.token)).status,413);
  const unavailable=M.initialState();unavailable.benchmarks.unavailable=true;unavailable.lastReview=M.review(unavailable);const unavailableSaved=validator.snapshot(fixture(unavailable));assert.equal(unavailableSaved.hubSimulation.benchmarks.unavailable,true);assert.deepEqual(unavailableSaved.hubSimulation.lastReview.snapshot.benchmarks,{unavailable:true});const invalidUnavailable=fixture(unavailable);invalidUnavailable.hubSimulation.benchmarks.unavailable='true';assert.throws(()=>validator.snapshot(invalidUnavailable),'benchmark flags retain the current model’s strict boolean validation');

  // Financial leaderboard values are model-derived; cash is the wallet, never total value.
  const financialStore=createStore({dataDir:path.join(folder,'financial'),validator,now:()=>time}),financialCall=transport(createHandler({store:financialStore,files}));
  const publish=async(world,patch={})=>{const session=(await financialCall('POST','/api/session',{})).data;const result=await financialCall('POST','/api/state',{revision:0,state:fixture(world,patch)},session.token);assert.equal(result.status,200,result.data.error);return session;};
  const noState=await financialCall('POST','/api/session',{});const initialFinancial=(await financialCall('GET','/api/leaderboard')).data.participants[0];assert.equal(initialFinancial.id,noState.data.profile.id);assert.equal(initialFinancial.investmentReturnPct,0);assert.equal(initialFinancial.cashCredits,1000);
  let flows=ok(M.awardModule(M.initialState(),'money'));flows=ok(M.awardModule(flows,'bank'));flows=ok(M.openDeposit(flows,{offerId:'short',amount:100}));flows=ok(M.addGoal(flows,{name:'Purchase',target:40,deadlineTicks:6}));flows=ok(M.spendGoal(flows,flows.goals[0].id));
  const flowSession=await publish(flows,{mainDone:6,active:'debt:0'}),flowRow=(await financialCall('GET','/api/leaderboard')).data.participants.find(p=>p.id===flowSession.profile.id);assert.equal(flowRow.cashCredits,flows.cashCents/100);assert.equal(flowRow.investmentReturnPct,0,'deposit principal, learning awards and a goal purchase are not investment losses or profits');assert.notEqual(flowRow.cashCredits,M.metrics(flows).totalCents/100,'cash excludes deposit principal');
  await publish(M.initialState());
  let up=ok(M.setPrototypeToolsAccess(M.initialState(),true));up=ok(M.transact(up,{kind:'buy',assetId:'sovereign',quantity:9,expectedTick:0,expectedPriceCents:up.prices.sovereign}));
  const positive=await publish(up);
  let down=ok(M.setPrototypeToolsAccess(M.initialState(),true));down=ok(M.transact(down,{kind:'buy',assetId:'pixel',quantity:1,expectedTick:0,expectedPriceCents:down.prices.pixel}));const negative=await publish(down,{mainDone:15,active:'flags:0'});
  time+=60000;
  up=ok(M.advance(up));up=ok(M.transact(up,{kind:'sell',assetId:'sovereign',quantity:9,expectedTick:1,expectedPriceCents:up.prices.sovereign}));
  const sold=await financialCall('POST','/api/state',{revision:1,state:fixture(up)},positive.token);assert.equal(sold.status,200,sold.data.error);
  time+=4*60000;down=ok(M.advanceMonths(down,5));
  const financialBoard=(await financialCall('GET','/api/leaderboard')).data.participants,positiveRow=financialBoard.find(p=>p.id===positive.profile.id),negativeRow=financialBoard.find(p=>p.id===negative.profile.id);assert.equal(positiveRow.investmentReturnPct,M.metrics(up).returnPct);assert.equal(negativeRow.investmentReturnPct,M.metrics(down).returnPct);assert(positiveRow.investmentReturnPct>0&&negativeRow.investmentReturnPct<0);assert(positiveRow.rank<negativeRow.rank,'financial return orders the table, not more completed lessons');assert.equal(financialBoard[0].id,positive.profile.id,'a smaller cash wallet with real positive return ranks above cash-only zero return');
  const tied=financialBoard.filter(p=>p.investmentReturnPct===0);assert(tied.length>=2&&tied.every(p=>p.rank===tied[0].rank),'different wallet balances do not break a tied return rank');assert(tied[0].cashCredits>=tied.at(-1).cashCredits,'cash is only secondary display ordering');
  for(let i=0;i<3;i++)flows=ok(M.advance(flows));assert(M.metrics(flows).returnPct>0,'only subsequently paid interest creates a return');assert.equal(validator.summary(fixture(flows)).investmentReturnPct,M.metrics(flows).returnPct);
  const fakeMetrics=fixture(up);fakeMetrics.hubSimulation.investmentReturnPct=999999;fakeMetrics.hubSimulation.cashCredits=999999;const cleaned=validator.snapshot(fakeMetrics),actualSummary=validator.summary(cleaned);assert.equal(actualSummary.investmentReturnPct,M.metrics(up).returnPct);assert.equal(actualSummary.cashCredits,up.cashCents/100,'client-claimed DTO metrics are ignored');

  // Reading the board projects old capital through the same pure upgrade as the app.
  // Storage remains the original 200/180-credit snapshot until its owner saves.
  const legacyDir=path.join(folder,'legacy'),legacyCases=[];
  let oldUp=ok(M.setPrototypeToolsAccess(M.initialState(true,200),true));oldUp=ok(M.transact(oldUp,{kind:'buy',assetId:'sovereign',quantity:1,expectedTick:0,expectedPriceCents:oldUp.prices.sovereign}));oldUp=ok(M.advance(oldUp));
  let oldDown=ok(M.setPrototypeToolsAccess(M.initialState(true,200),true));oldDown=ok(M.transact(oldDown,{kind:'buy',assetId:'pixel',quantity:1,expectedTick:0,expectedPriceCents:oldDown.prices.pixel}));for(let i=0;i<5;i++)oldDown=ok(M.advance(oldDown));
  const recovery=M.initialState(true,180);recovery.attempt=2;recovery.achievements=['recovery'];recovery.attempts=[{attempt:1,tick:5,totalCents:1000,returnCents:-19000}];recovery.history=[{tick:0,kind:'restart',assetId:'portfolio',amountCents:18000,quantity:0}];
  for(const [world,target]of [[M.initialState(true,200),100000],[oldUp,100000],[oldDown,100000],[recovery,90000]]){
    const raw=fixture(world,{uiVersion:'city-financial-hub-v14'});raw.hubSimulation.ui={remainingMs:31876,tab:'market',wallTimestamp:123456};const before=clone(raw),projection=M.upgradeStartingCapital(raw.hubSimulation);assert.equal(projection.error,null);assert.equal(projection.changed,true);assert.equal(projection.state.startingCents,target);assert.equal(M.metrics(projection.state).returnCents,M.metrics(world).returnCents,'the capital adjustment is never profit');
    let legacyTime=start;
    const dir=path.join(legacyDir,String(legacyCases.length)),legacyStore=createStore({dataDir:dir,validator,now:()=>legacyTime}),legacyCall=transport(createHandler({store:legacyStore,files}));
    const session=(await legacyCall('POST','/api/session',{})).data;
    legacyTime+=world.tick*60000;
    const result=await legacyCall('POST','/api/state',{revision:0,state:raw},session.token);assert.equal(result.status,200,result.data.error);assert.deepEqual(raw,before,'projection and validation do not mutate their input');assert.deepEqual(result.data.state.hubSimulation,raw.hubSimulation,'the validator stores old balances and bounded clock losslessly');assert.equal(result.data.state.uiVersion,'city-financial-hub-v14');legacyCases.push({session,dir,legacyCall,legacyTime,saved:result.data,world,projection:projection.state});
  }
  const diskContents=()=>legacyCases.map(({dir})=>fs.readdirSync(dir).sort().map(name=>[name,fs.readFileSync(path.join(dir,name),'utf8')]));
  const diskBefore=diskContents();
  for(let read=0;read<2;read++){
    for(const entry of legacyCases){
      const rows=(await entry.legacyCall('GET','/api/leaderboard')).data.participants;
      const row=rows.find(p=>p.id===entry.session.profile.id),expected=M.metrics(entry.projection);assert.equal(row.cashCredits,expected.cashCents/100);assert.equal(row.investmentReturnPct,expected.returnPct);assert.equal(Math.sign(row.investmentReturnPct),Math.sign(M.metrics(entry.world).returnPct),'positive, zero and negative returns retain their actual sign');
      const restored=(await entry.legacyCall('POST','/api/session',{},entry.session.token)).data;assert.equal(restored.revision,entry.saved.revision,'leaderboard reads do not increment the stored revision');
      const aligned=clone(entry.saved.state);aligned.hubSimulation.ui={wallTimestamp:entry.legacyTime,remainingMs:60000,tab:'market'};
      assert.deepEqual(restored.state,aligned,'session uses shared clock and does not save the projected top-up');
    }
  }
  assert.deepEqual(diskContents(),diskBefore,'repeated leaderboard reads leave disk snapshots unchanged');
  assert.throws(()=>validProfile({name:'a',avatar:'fox'}));assert.throws(()=>validProfile({name:'A\u0000B',avatar:'fox'}));assert.throws(()=>validProfile({name:'<script>',avatar:'fox'}));assert.throws(()=>validProfile({name:'Valid',avatar:'upload'}));assert.equal(validProfile({name:'  東京  ',avatar:'cat'}).name,'東京');assert.equal(validProfile({name:'  Ａ   B  ',avatar:'cat'}).name,'A B');assert.equal(AVATARS.length,8);
  const doc=await call('GET','/');assert.equal(doc.status,200);assert(doc.data.includes('/hosting-bridge.js'));assert(doc.data.includes('/boot.js'));assert(!doc.data.includes('room.js'));assert(SOURCES.includes('practice.js')&&SOURCES.includes('brand.js')&&SOURCES.includes('avatars.js')&&SOURCES.includes('hub-charts.js'));assert(!SOURCES.includes('bank-tool.js'));assert((await call('GET','/app.bundle.js')).data.includes('createFinancialHub'));const buildList=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'build.cjs'),'utf8').match(/const files=(\[[^;]+\]);/)[1]);assert.deepEqual(SOURCES,Array.from(buildList),'standalone hosts the same current app sources as the inline build');

  // The actual bridge runs against the same handler through an in-process fetch.
  const clientFolder=path.join(folder,'bridge'),clientStore=createStore({dataDir:clientFolder,validator}),clientCall=transport(createHandler({store:clientStore,files})),storage=new Map(),events=[];
  let failNext=false;const revisions=[];
  const fetch=async(url,options={})=>{if(failNext&&url==='/api/state'){failNext=false;return {ok:false,status:503,json:async()=>({error:'Test storage outage'})};}if(options.method==='POST'&&url!=='/api/session')revisions.push(JSON.parse(options.body).revision);const r=await clientCall(options.method||'GET',url,options.body,options.headers?.Authorization?.slice(7));return {ok:r.status>=200&&r.status<300,status:r.status,json:async()=>clone(r.data)};};
  const context=vm.createContext({fetch,localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},console});context.window=context;
  vm.runInContext(fs.readFileSync(path.join(__dirname,'hosting-bridge.js'),'utf8'),context);const online=context.SaveQuestOnline;await online.ready;online.subscribe(event=>events.push(event));const profile=await online.getProfile();
  const first=fixture(),second=fixture(M.initialState(),{view:'market'});
  await Promise.all([online.saveProfile({name:'Bridge player',avatar:'penguin'}),context.openai.setWidgetState({privateContent:first}),context.openai.setWidgetState({privateContent:second})]);
  assert.deepEqual(revisions,[0,1,2],'profile and state writes use one ordered revision queue');assert.equal(context.openai.widgetState.privateContent.view,'market');assert.equal((await online.getLeaderboard()).participants[0].id,profile.id);assert.equal((await online.getProfile()).avatar,'penguin');
  const confirmed=clone(context.openai.widgetState);failNext=true;await assert.rejects(context.openai.setWidgetState({privateContent:first}),/Test storage outage/);assert.deepEqual(clone(context.openai.widgetState),confirmed,'failed writes never report or cache success');assert(events.some(event=>event.type==='error'&&event.source==='state'&&event.status===503));
  await context.openai.setWidgetState({privateContent:first});assert.equal(context.openai.widgetState.privateContent.view,'city','a failed request does not poison later queued saves');
  const reload=vm.createContext({fetch,localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},console});reload.window=reload;vm.runInContext(fs.readFileSync(path.join(__dirname,'hosting-bridge.js'),'utf8'),reload);await reload.SaveQuestOnline.ready;assert.equal((await reload.SaveQuestOnline.getProfile()).id,profile.id);assert.equal(reload.openai.widgetState.privateContent.view,'city','the same browser restores its server snapshot before app startup');

  // A genuine app snapshot catches interoperability gaps in the strict server validator.
  const {makeHarness}=require('./test-harness.cjs'),app=makeHarness();
  app.enter('money');app.click('sqb-lesson-action');app.click('sqm-next');app.$('sqm-body').querySelector('[data-answer="0"]').click();
  app.click('sqb-profile-open');app.$('sqb-profile-name').value='Тестовая Лиса';app.$('sqb-profile-name').dispatchEvent({type:'input'});app.doc.querySelector('[data-avatar-choice="tiger"]').click();app.$('sqb-profile-form').requestSubmit(app.$('sqb-profile-save'));
  for(let i=0;i<100&&app.text('sqb-profile-feedback')!=='Profile saved.';i++)await new Promise(resolve=>setImmediate(resolve));
  assert.equal(app.text('sqb-profile-feedback'),'Profile saved.');app.click('sqb-profile-close');app.doc.querySelector('.sqb-bottom-nav [data-action="city"]').click();app.advanceTime(60000);
  const actual=clone(app.snap());assert.equal(actual.view,'city');assert.equal(actual.hubSimulation.tick,1,'city time is retained by the real app snapshot');assert.equal(actual.profile.name,'Тестовая Лиса');assert.equal(actual.profile.avatar,'tiger');assert(actual.lessonSessions.s['money:0'],'unfinished lesson is included');
  const actualStore=createStore({dataDir:path.join(folder,'actual'),validator,now:()=>time}),actualCall=transport(createHandler({store:actualStore,files}));
  const actualSession=(await actualCall('POST','/api/session',{})).data,actualProfile=await actualCall('POST','/api/profile',{revision:0,...actual.profile},actualSession.token);assert.equal(actualProfile.status,200);
  time+=60000;
  const actualSaved=await actualCall('POST','/api/state',{revision:actualProfile.data.revision,state:actual},actualSession.token);assert.equal(actualSaved.status,200,actualSaved.data.error);assert.deepEqual(actualSaved.data.state,actual,'full current app state passes the real API without losing profile, clock or unfinished lesson');
  console.log('PASS hosting: current app bundle; real anonymous sessions; atomic disk restart; Unicode profiles/8 avatars; financial-return ranking; pure legacy-capital projection; private snapshots; origin/body/ledger validation; revision conflicts; ordered bridge saves, honest failures and reload.');
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>fs.rmSync(folder,{recursive:true,force:true}));
