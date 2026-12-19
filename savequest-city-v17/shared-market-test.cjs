'use strict';
// Exercise the real session bridge, HTTP handler and disk, without a listening socket.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const os=require('node:os'),vm=require('node:vm'),crypto=require('node:crypto');
const {Readable}=require('node:stream');
const {createStore,createHandler}=require('./multiplayer/server.cjs');
require('./practice.js');require('./reports.js');require('./orders.js');require('./investor.js');require('./hub-model.js');
const M=globalThis.SaveQuestHubModel,minute=60000,clone=x=>JSON.parse(JSON.stringify(x));
const ok=result=>{assert.equal(result.error,null,result.error);return result.state;};
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'savequest-shared-tape-'));
const bridge=fs.readFileSync(path.join(__dirname,'hosting-bridge.js'),'utf8');
let time=Date.UTC(2026,11,18,14),handle;
function boot(){handle=createHandler({store:createStore({dataDir:directory,now:()=>time}),files:new Map()});}
async function fetch(url,options={}){
  const request=Readable.from(options.body?[Buffer.from(options.body)]:[]);
  Object.assign(request,{url,method:options.method||'GET',socket:{},headers:{host:'demo.local',origin:'http://demo.local','content-type':'application/json',authorization:options.headers?.Authorization}});
  const response={setHeader(){},writeHead(status){this.status=status;},end(raw){this.value=JSON.parse(raw);}};
  await handle(request,response);
  return {status:response.status,ok:response.status>=200&&response.status<300,json:async()=>clone(response.value)};
}
async function client(skew=0,disk=new Map()){
  class ClientClock extends Date {static now(){return time+skew;}}
  const win=vm.createContext({fetch,Date:ClientClock,localStorage:{getItem:key=>disk.get(key)||null,setItem:(key,value)=>disk.set(key,value)}});
  win.window=win;vm.runInContext(bridge,win);
  const api=win.SaveQuestOnline,session=await api.ready;
  assert.equal(api.now(),time,'clock skew corrected at bootstrap');
  const snapshot=()=>clone(win.openai.widgetState.privateContent);
  return {api,disk,id:session.profile.id,revision:session.revision,snapshot,hub:()=>snapshot().hubSimulation,save:hub=>win.openai.setWidgetState({privateContent:{...snapshot(),hubSimulation:hub}})};
}
function assertTape(left,right){
  for(const field of ['tick','seed','prices','previousPrices','priceHistory','fundBases','fundReferences','bondIssues','news','activeEvents'])assert.deepEqual(left[field],right[field],field);
  for(const field of ['index','interestBps','inflationBps','growthBps','sentiment','volatility'])assert.equal(left.macro[field],right.macro[field],field);
}
function outsideFlow(hub){return ok(M.setPrototypeToolsAccess(hub,true));}
function buy(hub,assetId,quantity){
  return ok(M.transact(hub,{kind:'buy',assetId,quantity,expectedTick:hub.tick,expectedPriceCents:M.orderQuote(hub,assetId).askCents,quoted:true}));
}
function rank(board,player){return board.participants.find(p=>p.id===player.id);}
function assertResult(board,player,world){
  const actual=rank(board,player),expected=M.metrics(world);
  assert.equal(actual.cashCredits,expected.cashCents/100);assert.equal(actual.investmentReturnPct,expected.returnPct);
}
async function run(){
  boot();
  assert.deepEqual((await (await fetch('/api/leaderboard')).json()).participants,[]);
  time+=40000;
  const start=time,[a,b]=await Promise.all([client(-4*3600000),client(11*3600000)]);
  assert.equal(a.api.marketStart(),start);assert.equal(b.api.marketStart(),start);
  assert.equal(a.hub().tick,0);assertTape(a.hub(),b.hub());
  const equity=buy(outsideFlow(a.hub()),'pixel',4);
  const deposit=ok(M.openDeposit(outsideFlow(b.hub()),{offerId:'short',amount:250}));
  await Promise.all([a.save(M.compactHistory(equity)),b.save(deposit)]);
  assertTape(a.hub(),b.hub());
  assert.equal(a.hub().deposits.length,0);assert.deepEqual(b.hub().holdings,{});
  time+=5*minute+24512;
  const c=await client(7*3600000),third=c.hub();
  assert.equal(c.api.marketStart(),start);assert.equal(third.tick,5);
  assert.equal(third.ui.remainingMs,35488);assert.equal(third.ui.wallTimestamp,time);
  const valuedA=ok(M.advanceMonths(equity,5)),valuedB=ok(M.advanceMonths(deposit,5));
  assertTape(third,valuedA);assertTape(third,valuedB);assert(third.news.length>0);
  assert.equal(third.cashCents,100000);assert.equal(M.metrics(third).returnPct,0);
  assert.equal(third.macro.cpi,1);assert.equal(third.benchmarks.depositOpenedTick,5);
  assert.equal(third.benchmarks.depositRateBps,third.macro.interestBps);
  assert.equal(M.metrics(third).benchmarks.fundCents,100000);
  assert.deepEqual(third.portfolioHistory,[[5,100000]]);assert.equal(third.reviewBase.tick,5);
  assert.equal(third.history.length,0);assert.equal(third.deposits.length,0);assert.deepEqual(third.holdings,{});
  const board=await c.api.getLeaderboard();assert.equal(board.marketTick,5);assert.equal(board.participants.length,3);
  assertResult(board,a,valuedA);assertResult(board,b,valuedB);assertResult(board,c,third);
  assert.equal(valuedB.income.interestCents,500);assert.equal(rank(board,b).cashCredits,1005);
  assert(!JSON.stringify(board).includes('hubSimulation'));assert(!JSON.stringify(board).includes('prices'));
  const expired=ok(M.advance(third));
  await assert.rejects(c.save(expired),error=>error.status===409,'no future quotes');
  const tampered=clone(third);tampered.seed+=1;assert(M.isValid(tampered));
  await assert.rejects(c.save(tampered),error=>error.status===409,'the client cannot pick a different market path');
  const basket=buy(outsideFlow(third),'balanced',3);
  time+=third.ui.remainingMs;
  // The order was confirmed at the end of one month and reached us at the start of the next.
  await c.save(basket);const repriced=await a.api.getLeaderboard();assert.equal(repriced.marketTick,6);
  assertResult(repriced,c,ok(M.advance(basket)));
  const reloadedA=await client(0,a.disk);assert.equal(reloadedA.revision,1,'projections do not rewrite player revisions');
  assertTape(reloadedA.hub(),ok(M.advance(valuedA)));assert.equal(reloadedA.hub().holdings.pixel.quantity,4);
  await assert.rejects(a.save(equity),error=>error.status===409,'an old tab cannot rewind the market');
  time+=79*minute+700;
  const d=await client(0),later=d.hub();assert.equal(later.tick,85);
  const at85=ok(M.advanceMonths(basket,80));assertTape(later,at85);
  assertResult(await d.api.getLeaderboard(),c,at85);
  const clock=JSON.parse(fs.readFileSync(path.join(directory,'market-clock.json'),'utf8'));
  assert.equal(clock.epoch,start);assert.equal(clock.checkpoint.tick,85);assert.deepEqual(clock.checkpoint.holdings,{});
  boot();time+=2*minute;
  const returned=await client(-30000,c.disk),expected=ok(M.advanceMonths(basket,82));
  assert.equal(returned.api.marketStart(),start);assert.equal(returned.revision,1);
  assertTape(returned.hub(),expected);assert.deepEqual(returned.hub().holdings,expected.holdings);
  assert.equal(returned.hub().ui.remainingMs,59300);
  await returned.save(returned.hub());
  assertResult(await returned.api.getLeaderboard(),returned,expected);
  const {makeHarness}=require('./test-harness.cjs');
  const app=makeHarness(returned.snapshot(),{online:returned.api,now:time+10*3600000});
  app.enter('money');
  assertTape(app.snap().hubSimulation,expected);
  time+=59300;app.advanceTime(500);
  const idle=ok(M.advance(expected));
  assertTape(app.snap().hubSimulation,idle);
  await returned.save(app.snap().hubSimulation);
  assertResult(await d.api.getLeaderboard(),returned,idle);

  // A v15 deployment has several old private clocks and no shared epoch yet.
  const previousDir=path.join(directory,'v15');
  const oldStore=createStore({dataDir:previousDir,now:()=>time});
  const oldA=await oldStore.session(),oldB=await oldStore.session();
  const file=token=>path.join(previousDir,crypto.createHash('sha256').update(token).digest('hex')+'.json');
  for(const [old,hub] of [[oldA,valuedA],[oldB,deposit]]){
    const raw=JSON.parse(fs.readFileSync(file(old.token),'utf8'));delete raw.shared;
    raw.state.hubSimulation=hub;raw.state.mainDone=3;raw.state.active='bank:0';
    fs.writeFileSync(file(old.token),JSON.stringify(raw));
  }
  fs.unlinkSync(path.join(previousDir,'market-clock.json'));
  const migrated=createStore({dataDir:previousDir,now:()=>time});
  const before=fs.readFileSync(file(oldB.token),'utf8');
  const existing=await migrated.session(oldA.token),shorter=await migrated.session(oldB.token);
  assertTape(existing.state.hubSimulation,shorter.state.hubSimulation);
  assert.equal(existing.state.mainDone,3);assert.equal(existing.state.hubSimulation.holdings.pixel.costCents,equity.holdings.pixel.costCents);
  assert.equal(shorter.state.hubSimulation.cashCents,deposit.cashCents);assert.equal(shorter.state.hubSimulation.deposits[0].maturityTick,8);
  assert.equal(fs.readFileSync(file(oldB.token),'utf8'),before,'migration is projected until the owner saves');
  await migrated.saveState(oldB.token,shorter.revision,shorter.state);
  time+=3*minute;
  assert.equal((await migrated.session(oldB.token)).state.hubSimulation.cashCents,100500);
  // A v16 checkpoint can predate the most recent saved trade. After an upgrade,
  // both that account and a dormant player must still be able to save against the tape.
  const v16=path.join(directory,'v16'),previous=createStore({dataDir:v16,now:()=>time,initialSeed:207551});
  const first=await previous.session(),second=await previous.session(),clockPath=path.join(v16,'market-clock.json');
  const oldClock=JSON.parse(fs.readFileSync(clockPath,'utf8'));delete oldClock.legacyUntil;
  for(const world of [oldClock.opening,oldClock.checkpoint]){delete world.orders;delete world.lab;}
  fs.writeFileSync(clockPath,JSON.stringify(oldClock));
  const filename=path.join(v16,crypto.createHash('sha256').update(first.token).digest('hex')+'.json');
  const prior=JSON.parse(fs.readFileSync(filename,'utf8'));
  const historical=ok(M.advanceMonths(buy(outsideFlow(first.state.hubSimulation),'pixel',3),13,13));
  delete historical.orders;delete historical.lab;
  prior.state.hubSimulation=historical;fs.writeFileSync(filename,JSON.stringify(prior));
  time+=15*minute;
  const upgraded=createStore({dataDir:v16,now:()=>time}),after=await upgraded.session(first.token);
  const resumed=await upgraded.session(second.token);
  assertTape(after.state.hubSimulation,ok(M.advanceMonths(historical,2)));
  assertTape(after.state.hubSimulation,resumed.state.hubSimulation);
  await upgraded.saveState(first.token,after.revision,after.state);
  time+=minute;
  const reOpen=createStore({dataDir:v16,now:()=>time}),dormant=await reOpen.session(second.token);
  assertTape(dormant.state.hubSimulation,ok(M.advanceMonths(historical,3)));
  await reOpen.saveState(second.token,dormant.revision,dormant.state);
  console.log('PASS shared market: concurrent and late joins, server-clock correction, private baselines, invested and offline accounts, price guards, persistence and v15 alignment and v16 tape upgrade.');
}
run().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>fs.rmSync(directory,{recursive:true,force:true}));
