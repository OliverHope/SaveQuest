'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const {isDeepStrictEqual}=require('node:util');
const APP_DIR=path.resolve(__dirname,'..');
const SOURCES=['practice.js','brand.js','avatars.js','course-state.js','rooms.js','safety-art.js','safety-course.js','money-art.js','money-course.js','bank-art.js','bank-course.js','reports.js','orders.js','investor.js','hub-model.js','hub-charts.js','hub.js','debt-art.js','debt-course.js','equity-art.js','equity-course.js','portfolio-art.js','portfolio-course.js','fallback.js','scene.js','icons.js','app.js'];
const AVATARS=Object.freeze(['fox','cat','owl','bear','rabbit','frog','tiger','penguin']);
const MODULES=['money','bank','debt','business','portfolio'],SIDES=['flags','pause','security'],LESSONS=MODULES.flatMap(id=>[0,1,2].map(index=>id+':'+index));
const MAX_SNAPSHOT=16384,MAX_BODY=65536,clone=value=>JSON.parse(JSON.stringify(value));
const integer=(n,min,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const problem=(status,message)=>Object.assign(new Error(message),{status});
const identityContext=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(APP_DIR,'avatars.js'),'utf8'),identityContext,{filename:'avatars.js'});

// Always compare complete quote histories in memory. Persist a common date axis
// only if the expanded, validated record would exceed the snapshot limit.
function storageSnapshot(state,M){
  if(!state||Buffer.byteLength(JSON.stringify(state))<=MAX_SNAPSHOT)return state;
  const compact={...state,hubSimulation:M.compactHistory(state.hubSimulation)};
  if(Buffer.byteLength(JSON.stringify(compact))>MAX_SNAPSHOT)throw problem(413,'Validated progress exceeds the 16 KiB limit.');
  return compact;
}
function createValidator(appDir=APP_DIR){
  const context=vm.createContext({});
  for(const name of ['practice.js','course-state.js','reports.js','orders.js','investor.js','hub-model.js'])vm.runInContext(fs.readFileSync(path.join(appDir,name),'utf8'),context,{filename:name});
  const M=context.SaveQuestHubModel,createStore=context.createSaveQuestCourseStore;
  function snapshot(raw){
    if(!raw||typeof raw!=='object'||Array.isArray(raw))throw problem(400,'A complete SaveQuest snapshot is required.');
    if(Buffer.byteLength(JSON.stringify(raw))>MAX_SNAPSHOT)throw problem(413,'Saved progress exceeds the 16 KiB limit.');
    const keys=['version','uiVersion','profile','mainDone','prototypeAccess','prototypeDone','sideDone','active','selected','window','view','lessonSessions','hubSimulation'];
    if(Object.keys(raw).some(key=>!keys.includes(key))||raw.version!=='module-buildings-city-v7'||typeof raw.uiVersion!=='string'||!/^city-financial-hub-v\d+$/.test(raw.uiVersion)||!integer(raw.mainDone,0,15)||typeof raw.prototypeAccess!=='boolean'||!Array.isArray(raw.prototypeDone)||raw.prototypeDone.length>15||raw.prototypeDone.some(key=>!LESSONS.includes(key)||LESSONS.indexOf(key)<raw.mainDone)||new Set(raw.prototypeDone).size!==raw.prototypeDone.length)throw problem(400,'Saved lesson progress is invalid.');
    if(!raw.sideDone||Object.keys(raw.sideDone).some(id=>!SIDES.includes(id))||SIDES.some(id=>!integer(raw.sideDone[id],0,1)))throw problem(400,'Saved optional lesson progress is invalid.');
    if(raw.active!==null&&!LESSONS.concat(SIDES.map(id=>id+':0')).includes(raw.active)||!MODULES.concat(SIDES).includes(raw.selected)||!integer(raw.window,0,SIDES.includes(raw.selected)?0:2)||!['city','building','market'].includes(raw.view))throw problem(400,'Saved navigation is invalid.');
    const sessions=raw.lessonSessions==null?{v:1,s:{}}:raw.lessonSessions,cleanSessions=clone(createStore(sessions).getState());
    if(!isDeepStrictEqual(cleanSessions,sessions))throw problem(400,'Saved unfinished lessons are invalid.');
    if(!M.isValid(raw.hubSimulation))throw problem(400,'Saved finances could not be verified.');
    const hub=clone(M.restore(raw.hubSimulation)),ui=raw.hubSimulation.ui;
    if(ui!==undefined){
      if(!ui||typeof ui!=='object'||Array.isArray(ui)||Object.keys(ui).some(key=>!['remainingMs','tab','wallTimestamp'].includes(key))||!integer(ui.remainingMs,1,60000)||!['money','market'].includes(ui.tab)||ui.wallTimestamp!==undefined&&!integer(ui.wallTimestamp,0))throw problem(400,'Saved market clock is invalid.');
      hub.ui={remainingMs:ui.remainingMs,tab:ui.tab,...(ui.wallTimestamp===undefined?{}:{wallTimestamp:ui.wallTimestamp})};
    }
    const result={version:raw.version,uiVersion:raw.uiVersion,...(raw.profile===undefined?{}:{profile:validProfile(raw.profile)}),mainDone:raw.mainDone,prototypeAccess:raw.prototypeAccess,prototypeDone:[...raw.prototypeDone],sideDone:Object.fromEntries(SIDES.map(id=>[id,raw.sideDone[id]])),active:raw.active,selected:raw.selected,window:raw.window,view:raw.view,lessonSessions:cleanSessions,hubSimulation:hub};
    storageSnapshot(result,M);
    return result;
  }
  function summary(state){
    const saved=state?state.hubSimulation:M.initialState(),upgrade=typeof M.upgradeStartingCapital==='function'?M.upgradeStartingCapital(saved):null;
    const world=upgrade&&!upgrade.error?upgrade.state:saved,metrics=M.metrics(world),finite=value=>Number.isFinite(value)?value:0;
    if(!state)return {demonstratedSkills:0,lessonsCompleted:0,cashCredits:finite(metrics.cashCents/100),investmentReturnPct:finite(metrics.returnPct)};
    const done=new Set([...LESSONS.slice(0,state.mainDone),...state.prototypeDone]),actual=new Set(MODULES.filter(id=>[0,1,2].every(index=>done.has(id+':'+index))));
    return {demonstratedSkills:M.profileSkillSummary(world).filter(skill=>skill.demonstrated&&actual.has(skill.moduleId)).length,lessonsCompleted:done.size+SIDES.reduce((sum,id)=>sum+state.sideDone[id],0),cashCredits:finite(metrics.cashCents/100),investmentReturnPct:finite(metrics.returnPct)};
  }
  return {snapshot,summary,model:M};
}
function validProfile(input){
  const identity=identityContext.SaveQuestAvatars.validate(input);
  if(!identity)throw problem(400,'Use a display name of 2–24 characters and choose an avatar.');
  return {name:identity.name,avatar:identity.avatar};
}
const MONTH=60000;
const MARKET_FIELDS=['seed','prices','previousPrices','fundBases','fundReferences','priceHistory','bondIssues','activeEvents','news'];
function marketKey(world){
  // CPI measures buying power *since this player joined*. Everything else is public market data.
  return JSON.stringify([world.tick,world.macro.index,...MARKET_FIELDS.map(key=>world[key])]);
}
function advanceTo(M,world,tick,legacyUntil=-1){
  if(tick===world.tick)return world;
  const result=M.advanceMonths(world,tick-world.tick,legacyUntil);
  if(result.error)throw problem(503,'Market prices could not be updated. Your saved positions are unchanged.');
  return result.state;
}
function newPlayer(profile,hubSimulation){
  return {version:'module-buildings-city-v7',uiVersion:'city-financial-hub-v15',profile:{...profile},mainDone:0,prototypeAccess:false,prototypeDone:[],sideDone:{flags:0,pause:0,security:0},active:'money:0',selected:'money',window:0,view:'city',lessonSessions:{v:1,s:{}},hubSimulation};
}
// Old saves had unrelated month numbers. Shift dates, not the terms of a deposit
// or goal. Existing positions keep their cost basis and are marked at the opening quotes.
function alignLegacy(M,saved,opening){
  const world=clone(saved),delta=opening.tick-world.tick;
  if(delta<0)throw problem(503,'The saved market is ahead of this deployment.');
  world.tick=opening.tick;
  for(const key of MARKET_FIELDS)world[key]=clone(opening[key]);
  world.macro={...opening.macro,cpi:world.macro.cpi};
  for(const d of world.deposits){d.openedTick+=delta;d.maturityTick+=delta;}
  for(const g of world.goals)g.deadlineTick+=delta;
  for(const h of world.history)h.tick+=delta;
  world.portfolioHistory=world.portfolioHistory.map(([tick,value])=>[tick+delta,value]);
  world.benchmarks.depositOpenedTick+=delta;
  world.reviewBase.tick+=delta;
  world.lastReview=null;
  if(!M.isValid(world))throw problem(503,'This earlier portfolio needs a compatible market.');
  return M.restore(world);
}
function createStore({dataDir=process.env.DATA_DIR||path.join(__dirname,'data'),validator=createValidator(),maxSessions=1000,now=Date.now,initialSeed}={}){
  fs.mkdirSync(dataDir,{recursive:true,mode:0o700});
  const records=new Map(),queues=new Map(),hash=token=>crypto.createHash('sha256').update(token).digest('hex');
  const tokenOk=token=>typeof token==='string'&&/^[A-Za-z0-9_-]{43}$/.test(token),file=key=>path.join(dataDir,key+'.json');
  const publicProfile=record=>({id:record.id,name:record.profile.name,avatar:record.profile.avatar});
  for(const name of fs.readdirSync(dataDir).filter(name=>/^[a-f0-9]{64}\.json$/.test(name))){
    try{
      const bytes=fs.readFileSync(path.join(dataDir,name));if(bytes.length>MAX_BODY)continue;
      const raw=JSON.parse(bytes);if(raw.version!==1||!/^p_[A-Za-z0-9_-]{12}$/.test(raw.id)||!integer(raw.revision,0)||typeof raw.updatedAt!=='string'||typeof raw.published!=='boolean')continue;
      records.set(name.slice(0,-5),{version:1,id:raw.id,profile:validProfile(raw.profile),revision:raw.revision,updatedAt:raw.updatedAt,published:raw.published,shared:raw.shared===true,state:raw.state===null?null:validator.snapshot(raw.state)});
    }catch{/* Invalid files are never exposed or used as replacement balances. */}
  }
  const M=validator.model,clockFile=path.join(dataDir,'market-clock.json');
  const timeMs=()=>{const value=now();return typeof value==='string'?Date.parse(value):Number(value);};
  const iso=()=>new Date(timeMs()).toISOString();
  const projections=new WeakMap(),summaries=new WeakMap();
  let epoch=null,opening=null,tape=null,previousKey=null,currentKey=null,checkpointTick=0,pendingSessions=0,legacyUntil=-1;
  if(fs.existsSync(clockFile)){
    const clock=JSON.parse(fs.readFileSync(clockFile,'utf8'));
    if(clock.version!==1||!Number.isSafeInteger(clock.epoch)||!M.isValid(clock.opening)||!M.isValid(clock.checkpoint)||clock.checkpoint.tick<clock.opening.tick)throw Error('The saved market clock is invalid. Restore market-clock.json before restarting.');
    epoch=clock.epoch;opening=M.restore(clock.opening);tape=M.restore(clock.checkpoint);checkpointTick=tape.tick;currentKey=marketKey(tape);
    if(clock.legacyUntil===undefined){
      // A v16 player may have saved after the last public checkpoint. Preserve every
      // published quote up to that month, including for players who return much later.
      legacyUntil=checkpointTick;
      for(const row of records.values())if(row.shared&&row.state)legacyUntil=Math.max(legacyUntil,row.state.hubSimulation.tick);
      checkpoint();
    }else if(integer(clock.legacyUntil,-1))legacyUntil=clock.legacyUntil;
    else throw Error('Invalid shared market upgrade month.');
  }else if([...records.values()].some(record=>record.shared))throw Error('Missing market-clock.json. Restore the matching clock for this data directory.');
  function checkpoint(){
    const temporary=clockFile+'.'+crypto.randomBytes(6).toString('hex')+'.tmp';
    try{
      fs.writeFileSync(temporary,JSON.stringify({version:1,epoch,opening,checkpoint:tape,legacyUntil}),{mode:0o600,flag:'wx'});
      fs.renameSync(temporary,clockFile);checkpointTick=tape.tick;
    }finally{fs.rmSync(temporary,{force:true});}
  }
  // The first participant, not a health probe or process start, opens the market.
  // A checkpoint contains a public reference world only, never a player's history.
  function market(writeCheckpoint=false){
    const serverNow=timeMs();
    if(epoch===null){
      let firstTick=0;
      for(const row of records.values())firstTick=Math.max(firstTick,row.state?.hubSimulation.tick||0);
      if(firstTick>Math.floor(serverNow/MONTH))throw problem(503,'The saved market date is invalid.');
      const start=M.initialState();
      start.seed=initialSeed??crypto.randomInt(1,0x100000000);
      if(!integer(start.seed,1,0xffffffff))throw Error('Invalid opening market seed.');
      opening=tape=advanceTo(M,start,firstTick);epoch=serverNow-firstTick*MONTH;currentKey=marketKey(tape);
      try{checkpoint();}catch(error){epoch=null;throw error;}
    }
    const elapsed=serverNow-epoch,tick=Math.floor(elapsed/MONTH);
    if(tick<tape.tick)throw problem(503,'Server time moved backwards. Please try again.');
    if(tape.tick<tick){
      const previous=advanceTo(M,tape,tick-1,legacyUntil),next=advanceTo(M,previous,tick,legacyUntil);
      previousKey=marketKey(previous);tape=next;currentKey=marketKey(tape);
    }
    if(writeCheckpoint&&tick-checkpointTick>=60)checkpoint();
    return {serverNow,marketStart:epoch,marketTick:tick,remainingMs:MONTH-elapsed%MONTH};
  }
  function projected(record,clock){
    const saved=record.state?.hubSimulation;
    if(!saved)return M.joinMarket(tape);
    let world=projections.get(record);
    if(!world)world=record.shared?saved:alignLegacy(M,saved,opening);
    world=advanceTo(M,world,clock.marketTick,legacyUntil);
    projections.set(record,world);
    return world;
  }
  function sessionData(token,record){
    let clock=market(true),world=projected(record,clock);
    // Include time spent catching up a long-dormant account in the returned clock.
    clock=market(true);
    if(clock.marketTick!==world.tick)world=projected(record,clock);
    const state=record.state?clone(record.state):newPlayer(record.profile,null);
    state.hubSimulation={...clone(world),ui:{remainingMs:clock.remainingMs,wallTimestamp:clock.serverNow,tab:state.hubSimulation?.ui?.tab||'money'}};
    return {token,revision:record.revision,profile:publicProfile(record),state,...clock};
  }
  function rankedSummary(record,clock){
    const world=record.state?.hubSimulation;
    const exposed=world&&(world.deposits.length||world.orders?.pending.length||Object.keys(world.holdings).length);
    const cached=summaries.get(record);
    if(cached&&(!exposed||cached.tick===clock.marketTick))return cached.summary;
    // Closed positions, uninvested cash and completed lessons cannot change while away.
    const state=exposed?{...record.state,hubSimulation:projected(record,clock)}:record.state;
    const summary=validator.summary(state);
    summaries.set(record,{tick:clock.marketTick,summary});
    return summary;
  }
  async function persist(key,record){
    const target=file(key),temporary=target+'.'+crypto.randomBytes(6).toString('hex')+'.tmp';
    const disk={...record,state:storageSnapshot(record.state,M)};
    try{await fs.promises.writeFile(temporary,JSON.stringify(disk),{mode:0o600,flag:'wx'});await fs.promises.rename(temporary,target);}finally{await fs.promises.rm(temporary,{force:true}).catch(()=>{});}
  }
  const lookup=token=>{if(!tokenOk(token)||!records.has(hash(token)))throw problem(401,'This anonymous session was not found.');return [hash(token),records.get(hash(token))];};
  async function session(token){
    if(token){const[,record]=lookup(token);return sessionData(token,record);}
    if(records.size+pendingSessions>=maxSessions)throw problem(503,'This demo has reached its participant limit.');
    const created=crypto.randomBytes(32).toString('base64url'),key=hash(created),id='p_'+crypto.randomBytes(9).toString('base64url');
    const clock=market(true),profile={name:'Player '+id.slice(-4),avatar:'fox'};
    const record={version:1,id,profile,revision:0,updatedAt:new Date(clock.serverNow).toISOString(),published:true,shared:true,state:newPlayer(profile,clone(M.joinMarket(tape)))};
    pendingSessions++;
    try{await persist(key,record);records.set(key,record);}finally{pendingSessions--;}
    return sessionData(created,record);
  }
  async function mutate(token,revision,change){
    const[key]=lookup(token),previous=queues.get(key)||Promise.resolve();
    const operation=previous.catch(()=>{}).then(async()=>{
      const current=records.get(key);if(!integer(revision,0)||revision!==current.revision)throw problem(409,'This session changed in another tab. Reload before saving again.');
      const next=clone(current);change(next);next.revision++;next.updatedAt=iso();next.published=true;
      await persist(key,next);records.set(key,next);return {revision:next.revision,profile:publicProfile(next),state:clone(next.state),serverNow:timeMs()};
    });
    queues.set(key,operation);
    try{return await operation;}finally{if(queues.get(key)===operation)queues.delete(key);}
  }
  const saveProfile=(token,revision,input)=>{const profile=validProfile(input);return mutate(token,revision,record=>{record.profile=profile;if(record.state)record.state.profile={...profile};});};
  const saveState=(token,revision,input)=>{
    const state=validator.snapshot(input);
    return mutate(token,revision,record=>{
      const clock=market(true),world=state.hubSimulation;
      // Permit a request already in flight at a month boundary. Older quotes and
      // client-provided future prices never enter the live ranking.
      const expected=world.tick===clock.marketTick?currentKey:world.tick===clock.marketTick-1?previousKey:null;
      if(!expected||world.tick<(record.state?.hubSimulation.tick||0)||marketKey(world)!==expected)throw problem(409,'The shared market has changed. Reload to use the current prices.');
      record.state={...state,profile:{...record.profile}};record.shared=true;
    });
  };
  function leaderboard(){
    const clock=records.size?market():{serverNow:timeMs(),marketStart:epoch,marketTick:0};
    const participants=[...records.values()].filter(record=>record.published).map(record=>({...publicProfile(record),...rankedSummary(record,clock)})).sort((a,b)=>b.investmentReturnPct-a.investmentReturnPct||b.cashCredits-a.cashCredits||a.id.localeCompare(b.id));
    participants.forEach((row,index)=>row.rank=index&&row.investmentReturnPct===participants[index-1].investmentReturnPct?participants[index-1].rank:index+1);
    return {demo:true,updatedAt:new Date(clock.serverNow).toISOString(),...clock,participants};
  }
  return {session,saveProfile,saveState,leaderboard,profile(token){const[,record]=lookup(token);return {revision:record.revision,profile:publicProfile(record)};}};
}
async function readJson(request){
  if((request.headers['content-type']||'').split(';')[0].trim()!=='application/json')throw problem(415,'Send JSON with Content-Type application/json.');
  const chunks=[];let size=0;
  for await(const chunk of request){const bytes=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);size+=bytes.length;if(size>MAX_BODY)throw problem(413,'Request exceeds 64 KiB.');chunks.push(bytes);}
  try{const parsed=JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}');if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))return parsed;}catch{}
  throw problem(400,'Invalid JSON request.');
}
function responseJson(response,status,value){response.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});response.end(JSON.stringify(value));}
function standaloneFiles(appDir=APP_DIR){
  const bundle=SOURCES.map(name=>{const source=fs.readFileSync(path.join(appDir,name),'utf8');new vm.Script(source,{filename:name});return source;}).join('\n\n');new vm.Script(bundle,{filename:'app.bundle.js'});
  const document='<!doctype html><html lang="en" style="color-scheme:light dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>SaveQuest · Shared demo</title><link rel="stylesheet" href="/app.css"><link rel="stylesheet" href="/hub.css"></head><body style="margin:0;font:16px/1.5 system-ui,sans-serif"><p id="savequest-host-status" style="padding:16px" role="status">Loading your saved SaveQuest session…</p>'+fs.readFileSync(path.join(appDir,'shell.html'),'utf8')+'<script src="/hosting-bridge.js"></script><script src="/boot.js"></script></body></html>';
  const boot="SaveQuestOnline.ready.then(()=>{document.getElementById('savequest-host-status').remove();const script=document.createElement('script');script.src='/app.bundle.js';document.body.appendChild(script);}).catch(error=>{document.getElementById('savequest-host-status').textContent='SaveQuest could not load your shared session. '+error.message;});";
  return new Map([['/',{type:'text/html',body:document}],['/app.bundle.js',{type:'text/javascript',body:bundle}],['/hosting-bridge.js',{type:'text/javascript',body:fs.readFileSync(path.join(appDir,'hosting-bridge.js'),'utf8')}],['/boot.js',{type:'text/javascript',body:boot}],...['app.css','hub.css'].map(name=>['/'+name,{type:'text/css',body:(name==='hub.css'?['hub.css','reports.css','orders.css','investor.css']:[name]).map(f=>fs.readFileSync(path.join(appDir,f),'utf8')).join('\n')}])]);
}
function createHandler({store=createStore(),appDir=APP_DIR,publicOrigin=process.env.PUBLIC_ORIGIN||null,files=standaloneFiles(appDir)}={}){
  return async function handle(request,response){
    response.setHeader('X-Content-Type-Options','nosniff');response.setHeader('Cache-Control','no-store');response.setHeader('Referrer-Policy','no-referrer');response.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
    try{
      const url=new URL(request.url,'http://localhost'),method=request.method;
      if(method==='GET'&&files.has(url.pathname)){const file=files.get(url.pathname);response.writeHead(200,{'Content-Type':file.type+'; charset=utf-8'});response.end(file.body);return;}
      if(method==='GET'&&url.pathname==='/api/leaderboard'){responseJson(response,200,store.leaderboard());return;}
      const token=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.authorization||'')?.[1];
      if(request.headers.authorization&&!token)throw problem(401,'The anonymous session token is invalid.');
      if(method==='GET'&&url.pathname==='/api/profile'){responseJson(response,200,store.profile(token));return;}
      if(method!=='POST'||!['/api/session','/api/profile','/api/state'].includes(url.pathname))throw problem(404,'Page or endpoint not found.');
      const expected=publicOrigin||((request.socket&&request.socket.encrypted?'https':'http')+'://'+request.headers.host);
      if(request.headers.origin!==expected)throw problem(403,'Writes must come from this SaveQuest origin.');
      const body=await readJson(request);
      if(url.pathname==='/api/session'){if(Object.keys(body).length)throw problem(400,'Session bootstrap does not accept progress or identity fields.');responseJson(response,token?200:201,await store.session(token));return;}
      if(!token)throw problem(401,'An anonymous session token is required.');
      if(url.pathname==='/api/profile'){if(Object.keys(body).some(key=>!['revision','name','avatar'].includes(key)))throw problem(400,'Unexpected profile field.');responseJson(response,200,await store.saveProfile(token,body.revision,body));return;}
      if(Object.keys(body).some(key=>!['revision','state'].includes(key)))throw problem(400,'Unexpected state field.');responseJson(response,200,await store.saveState(token,body.revision,body.state));
    }catch(error){const status=error.status||500;if(!response.destroyed)responseJson(response,status,{error:status===500?'The shared demo could not save this request.':error.message});}
  };
}
function createServer(options={}){return http.createServer(createHandler(options));}
if(require.main===module){const port=Number(process.env.PORT||4100),host=process.env.HOST||'127.0.0.1';if(!integer(port,1,65535))throw Error('PORT must be between 1 and 65535.');const server=createServer();server.on('error',error=>{console.error(error.message);process.exitCode=1;});server.listen(port,host,()=>console.log('SaveQuest shared demo listening on '+host+':'+port));}
module.exports={createServer,createHandler,createStore,createValidator,standaloneFiles,validProfile,AVATARS,SOURCES,MAX_SNAPSHOT,MAX_BODY};
