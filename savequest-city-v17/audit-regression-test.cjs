/* Audit regressions through production DOM/model/CSS, without browser or network. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {makeHarness,courseRoute,stepLabel}=require('./test-harness.cjs');
const reports=[],copy=value=>JSON.parse(JSON.stringify(value));
function check(name,run){run();reports.push(name);console.log('PASS '+name);}
const fixture=patch=>({version:'module-buildings-city-v7',uiVersion:'city-financial-hub-v15',mainDone:0,sideDone:{flags:0,pause:0,security:0},active:'money:0',selected:'money',window:0,view:'city',prototypeAccess:false,prototypeDone:[],...patch});
function query(h,selector){const element=h.doc.querySelector(selector);assert(element,'Missing '+selector);return element;}
function click(h,selector){const element=query(h,selector);for(let p=element;p;p=p.parentNode)if(p.tagName==='details')p.open=true;element.click();return element;}
function nav(h,name){click(h,'.sqb-bottom-nav [data-action="'+name+'"]');}
function action(h,name){return click(h,'[data-hub-action="'+name+'"]');}
function tab(h,name){if(h.$('hub-secondary-dialog').open)action(h,'close-secondary');if(h.$('hub-asset-dialog').open)action(h,'close-detail');click(h,'[data-hub-tab="'+name+'"]');}
function input(h,id,value){const el=h.$(id);assert(el,id);el.value=String(value);el.dispatchEvent({type:'input'});return el;}
function world(h){return copy(h.snap().hubSimulation);}
function model(h){return vm.runInContext('SaveQuestHubModel',h.context);}
function detail(h,id){tab(h,'market');click(h,'[data-hub-asset="'+id+'"]');}
function enabled(){const h=makeHarness(fixture());nav(h,'market');click(h,'#hub-prototype-tools');return h;}
function goals(h){tab(h,'money');action(h,'open-goals');}
function addGoal(h,name='Headphones',target=80){goals(h);input(h,'hub-goal-name',name);input(h,'hub-goal-target',target);input(h,'hub-goal-deadline',5);h.$('hub-goal-form').requestSubmit(h.$('hub-add-goal'));return world(h).goals.at(-1).id;}
function uniqueIds(h){const nodes=h.doc.querySelectorAll('[id]'),ids=nodes.map(node=>node.id);assert.equal(ids.length,new Set(ids).size,'all retained document IDs remain unique');for(const element of h.doc.querySelectorAll('[for],[aria-labelledby],[aria-describedby]').filter(element=>{const dialog=element.closest('dialog');return !dialog||dialog.open;}))for(const attribute of ['for','aria-labelledby','aria-describedby'])for(const id of (element.getAttribute(attribute)||'').split(/\s+/).filter(Boolean))assert.equal(ids.filter(value=>value===id).length,1,attribute+' resolves exactly once: '+id);}

// Small scoped cascade evaluator. It handles the production selectors/properties
// under test, preserves media contexts and uses specificity plus source order.
const css=fs.readFileSync(__dirname+'/app.css','utf8')+'\n'+fs.readFileSync(__dirname+'/hub.css','utf8');
const rules=[];
function parseCss(text,media=[]){text=text.replace(/\/\*[\s\S]*?\*\//g,'');let at=0;while(at<text.length){const start=text.indexOf('{',at);if(start<0)break;const header=text.slice(at,start).trim();let depth=1,end=start+1;for(;end<text.length&&depth;end++){if(text[end]==='{')depth++;if(text[end]==='}')depth--;}const body=text.slice(start+1,end-1);if(header.startsWith('@media'))parseCss(body,media.concat(header.slice(6).trim()));else if(!header.startsWith('@')){const declarations={};for(const item of body.split(';')){const colon=item.indexOf(':');if(colon>0)declarations[item.slice(0,colon).trim()]=item.slice(colon+1).trim();}for(const selector of header.split(','))rules.push({selector:selector.trim(),declarations,media,index:rules.length});}at=end;}}
parseCss(css);
function specificity(selector){return [(selector.match(/#[\w-]+/g)||[]).length,(selector.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+(?:\([^)]*\))?/g)||[]).length,(selector.replace(/#[\w-]+|\.[\w-]+|\[[^\]]+\]|::?[\w-]+(?:\([^)]*\))?/g,'').match(/(?:^|[\s>+~])[a-z][\w-]*/gi)||[]).length];}
function compound(el,selector){if(!el)return false;if(/::|:hover|:focus-visible/.test(selector))return false;if(selector.includes(':disabled')&&!el.disabled)return false;if(selector.includes(':empty')&&(el.children.length||el.textContent))return false;selector=selector.replace(/:disabled|:empty/g,'');if(selector.includes(':not(')){const m=selector.match(/:not\(([^)]+)\)/);if(compound(el,m[1]))return false;selector=selector.replace(m[0],'');}return el.matches(selector);}
function matches(el,selector){const parts=selector.replace(/\s*>\s*/g,' > ').trim().split(/\s+/);let at=parts.length-1,node=el;if(!compound(node,parts[at--]))return false;while(at>=0){if(parts[at]==='>'){node=node.parentNode;at--;if(!compound(node,parts[at--]))return false;}else{const wanted=parts[at--];do{node=node.parentNode;}while(node&&!compound(node,wanted));if(!node)return false;}}return true;}
function active(rule,coarse){return rule.media.every(m=>m==='(pointer:coarse)'?coarse:m==='(prefers-reduced-motion:no-preference)'?false:/max-width:(\d+)px/.test(m)?800<=Number(m.match(/max-width:(\d+)px/)[1]):false);}
function declared(el,property,coarse=false){const candidates=rules.filter(r=>active(r,coarse)&&Object.hasOwn(r.declarations,property)&&matches(el,r.selector)).map(r=>({...r,specificity:specificity(r.selector),important:/!important/.test(r.declarations[property])}));candidates.sort((a,b)=>Number(a.important)-Number(b.important)||a.specificity[0]-b.specificity[0]||a.specificity[1]-b.specificity[1]||a.specificity[2]-b.specificity[2]||a.index-b.index);return candidates.at(-1)?.declarations[property].replace(/!important/g,'').trim();}
function inherited(el,property){for(let node=el;node;node=node.parentNode){const value=declared(node,property);if(value&&value!=='inherit')return value;}return undefined;}
function resolve(value,el,dark){let prior;do{prior=value;value=value.replace(/var\((--[\w-]+)(?:,[^()]*)?\)/g,(_,name)=>{const found=inherited(el,name);assert(found,'CSS token '+name);return found;});}while(value!==prior);return value.replace(/light-dark\((#[\da-f]+)\s*,\s*(#[\da-f]+)\)/gi,(_,light,night)=>dark?night:light);}
function luminance(hex){const rgb=hex.replace('#','').match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}

check('A01/A02 actual cascade preserves primary colors and AA text contrast in both themes',()=>{
  assert(!/<style\b/i.test(fs.readFileSync(__dirname+'/shell.html','utf8')),'shell has no hidden CSS override');
  const h=enabled();detail(h,'pixel');const button=h.$('hub-preview'),root=h.$('sq-boardgame');
  for(const dark of [false,true]){
    const foreground=resolve(inherited(button,'color'),button,dark),background=resolve(declared(button,'background'),button,dark);
    assert.equal(foreground,resolve(inherited(root,'--sqb-accent-ink'),root,dark),'primary foreground wins inherited button color');assert(contrast(foreground,background)>=4.5,'primary AA contrast');
    for(const ink of ['--sqb-ink','--sqb-muted'])for(const surface of ['--sqb-paper','--sqb-soft','--sqb-highlight'])assert(contrast(resolve(inherited(root,ink),root,dark),resolve(inherited(root,surface),root,dark))>=4.5,ink+' on '+surface+' '+(dark?'dark':'light'));
  }
});
check('A04 coarse pointer controls resolve to at least 44 pixels after the full cascade',()=>{
  const h=enabled();for(const element of [h.$('sqb-profile-open'),...h.doc.querySelectorAll('.sqb-bottom-nav button'),...h.doc.querySelectorAll('.sqb-fallback-marker'),...h.doc.querySelectorAll('.hub button')])assert(parseFloat(declared(element,'min-height',true))>=44,element.id||element.className||element.textContent);
});
check('A03/H11 control outlines and essential asset risk are visible before review',()=>{
  const h=enabled();detail(h,'highyield');assert.match(query(h,'.hub-key-conditions').textContent,/High risk.*matures in month 12/);assert.equal(query(h,'.hub-key-conditions').closest('details'),null);assert.equal(h.$('hub-detail').querySelector('details').open,false);
  const field=h.$('hub-quantity');for(const dark of [false,true]){const border=resolve(declared(field,'border'),field,dark).match(/#[\da-f]+/i)?.[0],background=resolve(declared(field,'background'),field,dark);assert(border);assert(contrast(border,background)>=3,'control boundary has 3:1 contrast');}
});
check('C01/C02/C03/C04/C08/C09/C14/A05 fresh city, current marker and two navigation buttons convey one route',()=>{
  const h=makeHarness();assert.equal(h.saved,null,'initial paint does not write state');assert.equal(h.$('sqb-city-view').hidden,false);assert.deepEqual(h.doc.querySelectorAll('.sqb-bottom-nav button').map(b=>b.dataset.action),['city','market']);
  assert.equal(h.$('sqb-window-selectors').getAttribute('role'),'group');for(const selector of h.$('sqb-window-selectors').children){assert.equal(selector.getAttribute('aria-selected'),null);assert(['true','false'].includes(selector.getAttribute('aria-pressed')));}const marker=query(h,'[data-module="money"]');assert.equal(marker.getAttribute('aria-current'),'step');assert.equal(marker.getAttribute('aria-pressed'),'false');assert.match(marker.getAttribute('aria-label'),/current/);
  h.enter('bank');assert.equal(h.$('sqb-lesson-action').hidden,true);assert.equal(h.$('sqb-available-lesson').hidden,false);h.click('sqb-available-lesson');assert.equal(h.snap().selected,'money');assert.equal(query(h,'[data-module="money"]').getAttribute('aria-pressed'),'true');
  h.enter('flags');h.click('sqb-lesson-action');assert.equal(h.$('sqs-dialog').open,true,'one optional action opens its course');assert.equal(h.snap().mainDone,0);assert.equal(world(h).rewardsCents,0);
});
check('L01 full-app reload retains checked answers and host navigation closes only changed state',()=>{
  const h=makeHarness();h.enter('money');h.click('sqb-lesson-action');h.click('sqm-next');query(h,'#sqm-body [data-answer="0"]').click();const saved=copy(h.snap()),before=world(h);assert.equal(saved.lessonSessions.s['money:0'].s,2);assert.equal(h.$('sqm-next').disabled,true);
  const restored=makeHarness(saved);restored.enter('money');restored.click('sqb-lesson-action');assert.equal(restored.text('sqm-step'),stepLabel(restored.$('sqm-dialog'),2));assert.equal(restored.$('sqm-next').disabled,true);assert.equal(query(restored,'#sqm-body [data-answer="0"]').getAttribute('aria-pressed'),'true');
  query(restored,'#sqm-body [data-answer="1"]').click();const checked=copy(restored.snap());restored.restore(checked);assert.equal(restored.$('sqm-dialog').open,true,'identical host echo preserves the current dialog');
  const good=makeHarness(checked);good.enter('money');good.click('sqb-lesson-action');assert.equal(good.$('sqm-next').disabled,false);assert.equal(good.snap().mainDone,0);assert.deepEqual(world(good),before);
  const host={...copy(good.snap()),view:'market'};good.restore(host);assert.equal(good.$('sqm-dialog').open,false);assert.equal(good.$('sqb-market-view').hidden,false);good.advanceTime(60000);assert.equal(world(good).tick,1);
});
check('H03/H06/H07/H08/H10/H12/A06 Input, Review and Done are exclusive and receipts stay with their asset',()=>{
  const h=enabled();detail(h,'pixel');assert.equal(h.$('hub-detail').dataset.hubStage,'input');input(h,'hub-quantity',2);h.click('hub-preview');assert.equal(h.$('hub-detail').dataset.hubStage,'review');assert.equal(h.$('hub-quantity'),null);assert.equal(h.$('hub-preview'),null);assert.equal(world(h).cashCents,100000);
  h.click('hub-edit-order');assert.equal(h.$('hub-detail').dataset.hubStage,'input');assert.equal(h.$('hub-quantity').value,'2');h.click('hub-preview');h.click('hub-confirm');assert.equal(h.$('hub-detail').dataset.hubStage,'done');assert.equal(h.$('hub-receipt').dataset.receiptAsset,'pixel');assert.match(h.$('hub-receipt').textContent,/2 Pixel Studio.*100/);for(const id of ['hub-quantity','hub-confirm','hub-preview','hub-live-summary'])assert.equal(h.$(id),null);
  detail(h,'nova');assert.equal(h.$('hub-detail').dataset.hubStage,'input');assert.equal(h.$('hub-receipt'),null);assert.doesNotMatch(h.$('hub-detail-notice').textContent,/Pixel|Bought/);input(h,'hub-quantity',99);h.click('hub-preview');assert.equal(h.$('hub-confirm'),null);assert.equal(h.$('hub-quantity').getAttribute('aria-invalid'),'true');assert(h.$('hub-quantity').getAttribute('aria-describedby').split(' ').includes('hub-field-error'));assert(h.$('hub-field-error').textContent);assert.equal(h.$('hub-detail-notice').textContent,'');
  detail(h,'short');input(h,'hub-deposit-amount',50);h.click('hub-open-deposit');assert.equal(world(h).deposits.length,0);assert.equal(h.$('hub-detail').dataset.hubStage,'review');h.click('hub-confirm-deposit');assert.equal(world(h).deposits.length,1);assert.equal(h.$('hub-detail').dataset.hubStage,'done');assert.equal(h.$('hub-receipt').dataset.receiptAsset,'short');tab(h,'money');assert.match(query(h,'.hub-deposit-row').textContent,/% per year/);
});
check('H04/H05/A07/A08/A09 native goal submit is singular, reserve is absolute and affordability is separate',()=>{
  const h=enabled(),id=addGoal(h);assert.equal(world(h).goals.length,1,'native submit makes one goal');const card=query(h,'.hub-goal[data-goal-id="'+id+'"]');assert.equal(card.dataset.goalAffordable,'true');assert.match(card.querySelector('.hub-goal-readiness').textContent,/afford/);assert.match(card.querySelector('.hub-goal-reserved').textContent,/Reserved 0 of 80/);assert.equal(h.$('hub-new-goal').open,false);assert.equal(h.$('hub-reserve-'+id).closest('fieldset').querySelector('legend').textContent,'Manage Headphones');
  for(const value of [20,30,10]){input(h,'hub-reserve-'+id,value);click(h,'[data-hub-action="reserve-goal"][data-goal="'+id+'"]');assert.equal(world(h).goals[0].reservedCents,value*100,'save replaces total reserved');}
  action(h,'close-secondary');tab(h,'money');assert.equal(h.$('hub-money-details'),null,'no investment detail before activity');assert(h.$('hub-panel').textContent.indexOf('Headphones')<h.$('hub-panel').textContent.indexOf('History'));
  click(h,'#hub-prototype-tools');goals(h);assert.equal(h.$('hub-reserve-'+id),null);assert.equal(h.doc.querySelector('[data-hub-action="reserve-goal"]'),null);assert.equal(h.doc.querySelector('[data-hub-action="spend-goal"]'),null);assert.match(h.$('hub-secondary-content').textContent,/My Money unlocks this tool.*3 lessons remain/);
});
check('H14/H15 Review dates and all comparison values use the completed snapshot',()=>{
  const h=enabled();detail(h,'pixel');input(h,'hub-quantity',2);h.click('hub-preview');h.click('hub-confirm');tab(h,'money');h.advanceTime(5*60000);action(h,'open-review');const r=model(h).review(world(h)),period=h.$('hub-review-period');assert.equal(period.dataset.fromMonth,String(r.fromTick));assert.equal(period.dataset.toMonth,'5');assert.equal(h.$('hub-secondary-content').querySelectorAll('.hub-review-part').length,3);assert.equal(h.$('hub-review-comparisons').open,false);
  const fmt=c=>(c/100).toLocaleString('en-US',{minimumFractionDigits:c%100?2:0,maximumFractionDigits:2});for(const [id,value]of [['hub-review-total',r.snapshot.totalCents],['hub-review-cash',r.snapshot.benchmarks.cashCents],['hub-review-deposits',r.snapshot.benchmarks.depositCents],['hub-review-fund',r.snapshot.benchmarks.fundCents]])assert.equal(h.text(id),fmt(value));
  const values=['hub-review-total','hub-review-cash','hub-review-deposits','hub-review-fund'].map(id=>h.text(id));h.advanceTime(60000);assert.equal(h.$('hub-review-period').dataset.toMonth,'5');assert.deepEqual(['hub-review-total','hub-review-cash','hub-review-deposits','hub-review-fund'].map(id=>h.text(id)),values,'completed comparison does not silently mix a newer month');
});
check('H02/H16/H17/A10 chart explains goal spending and unrelated bonds create no payment history',()=>{
  const h=enabled(),id=addGoal(h,'Headphones',80);action(h,'close-secondary');detail(h,'pixel');h.click('hub-preview');h.click('hub-confirm');goals(h);click(h,'[data-hub-action="spend-goal"][data-goal="'+id+'"]');action(h,'confirm-spend');assert.equal(model(h).metrics(world(h)).returnCents,-5,'the only loss is the spread, not the goal purchase');assert.equal(world(h).withdrawalsCents,8000);assert.equal(h.$('hub-money-details').open,false);assert.match(h.$('hub-chart-flows').textContent,/Goal purchases.*80/);assert.match(h.$('hub-chart-flows').textContent,/investment return excludes/);assert(h.$('hub-money-details').querySelector('.hub-flow-marker'));
  h.advanceTime(12*60000);assert.equal(world(h).history.some(e=>['principal','payment-delay','default'].includes(e.kind)),false,'issuer news is not a personal zero-principal payment');action(h,'open-history');assert.doesNotMatch(h.$('hub-secondary-content').textContent,/\bgoal-spend\b|\bprincipal\b.*0|\btick\b/i);
  for(const id of ['hub-next-tick','hub-pause','hub-tick','hub-countdown','hub-event-countdown'])assert.equal(h.$(id),null);assert.equal(h.doc.querySelectorAll('[data-hub-speed]').length,0);
});
check('A07/A08 labels remain unique across goal, asset and retained news dialogs',()=>{
  const h=enabled();addGoal(h);uniqueIds(h);const goalInput=h.$('hub-goal-name');assert.equal(goalInput.closest('dialog'),h.$('hub-secondary-dialog'));
  action(h,'close-secondary');h.advanceTime(5*60000);h.click('sqb-news-open');uniqueIds(h);action(h,'close-news');detail(h,'pixel');uniqueIds(h);action(h,'close-detail');goals(h);uniqueIds(h);
});
check('A11/A12 runtime omits legacy controllers, empty dialogs and hidden market graphs',()=>{
  const build=fs.readFileSync(__dirname+'/build.cjs','utf8'),shell=fs.readFileSync(__dirname+'/shell.html','utf8');for(const file of ['bank-tool.js','market-tool.js','bank-tool.css']){assert(!build.includes("'"+file+"'"),'legacy file excluded from active build');assert(fs.existsSync(__dirname+'/'+file),'legacy source retained for isolated migration fixtures');}for(const id of ['sqd-dialog','sqx-dialog','sqb-lesson-dialog'])assert(!shell.includes('id="'+id+'"'));
  const h=enabled();tab(h,'market');assert.equal(h.$('hub-panel').querySelectorAll('.hub-price-surface').length,1,'Market creates its requested visible index only');assert(h.$('hub-chart-market-index-surface'));for(const row of h.$('hub-panel').querySelectorAll('.hub-asset-row')){assert.equal(row.querySelectorAll('svg').length,1,'asset rows contain their requested logo without hidden mini charts');assert(row.querySelector('[data-company-icon]'));}assert.equal(vm.runInContext('typeof createBankDepositTool',h.context),'undefined');assert.equal(vm.runInContext('typeof createMarketTool',h.context),'undefined');
});
check('L01 combined widget payload stays under 16 KiB with 18 unfinished lessons and a broad financial world',()=>{
  const h=makeHarness(fixture({prototypeAccess:true})),specs={money:['sqm','answer'],bank:['sqk','bank-answer'],debt:['sq3','debt-answer'],business:['sq4','equity-answer'],portfolio:['sq5','portfolio-answer'],flags:['sqs','safety-answer'],pause:['sqs','safety-answer'],security:['sqs','safety-answer']};
  for(const [id,[prefix,answer]]of Object.entries(specs))for(let lesson=0;lesson<(['flags','pause','security'].includes(id)?1:3);lesson++){
    h.enter(id);h.$('sqb-window-selectors').children[lesson].click();h.click('sqb-lesson-action');const dialog=h.$(prefix+'-dialog');
    for(const step of courseRoute(dialog)){
      assert.equal(Number(dialog.dataset.courseStep),step);if(step===5)break;const body=h.$(prefix+'-body');
      for(const term of body.querySelectorAll('[data-bank-term]')){term.open=true;term.setAttribute('open','');term.dispatchEvent({type:'toggle'});}
      if(body.querySelector('[data-allocation]')){for(const [key,value]of [['personal',20],['goal',40]]){const el=body.querySelector('[data-allocation="'+key+'"]');el.value=String(value);el.dispatchEvent({type:'input'});}body.querySelector('[data-check-plan]').click();}
      if(body.querySelector('[data-transfer]'))body.querySelector('[data-transfer]').click();
      if(body.querySelector('[data-purchase]'))body.querySelector('[data-purchase]').click();
      if(body.querySelector('#sq4-price')){const el=body.querySelector('#sq4-price');el.value='45';el.dispatchEvent({type:'change'});}
      if(body.querySelector('[data-portfolio-check]')){for(const [index,destination]of ['cash','deposit','fund'].entries()){const el=body.querySelector('[data-portfolio-destination="'+index+'"]');el.value=destination;el.dispatchEvent({type:'change'});}const risk=body.querySelector('[data-portfolio-risk]');risk.checked=true;risk.dispatchEvent({type:'change'});body.querySelector('[data-portfolio-check]').click();}
      if(id==='flags'&&step===2){for(const i of [0,1,2])h.$(prefix+'-body').querySelector('[data-safety-answer="'+i+'"]').click();h.$(prefix+'-body').querySelector('[data-safety-check]').click();}
      else if(body.querySelector('[data-safety-help]'))body.querySelector('[data-safety-help]').click();
      else for(let option=0;h.$(prefix+'-next').disabled&&option<6;option++){const button=h.$(prefix+'-body').querySelector('[data-'+answer+'="'+option+'"]');if(button)button.click();}
      assert.equal(h.$(prefix+'-next').disabled,false,id+':'+lesson+' step '+step);h.click(prefix+'-next');
    }
    h.click(prefix+'-close');
  }
  assert.equal(Object.keys(h.snap().lessonSessions.s).length,18);assert.equal(h.snap().mainDone,0);assert.equal(world(h).rewardsCents,0);
  const M=model(h),ok=result=>{assert.equal(result.error,null,result.error);return result.state;};let s=ok(M.setPrototypeToolsAccess(M.initialState(),true));
  // All money is earned by repeated fixed-rate deposits; no fixture capital is injected.
  for(let i=0;i<1000;i++){if(i<985&&!s.deposits.length)s=ok(M.openDeposit(s,{offerId:'short',amount:s.cashCents/100}));s=ok(M.advance(s));}
  for(const asset of M.catalog.filter(a=>['stocks','bonds','funds'].includes(a.category))){const result=M.transact(s,{assetId:asset.id,kind:'buy',quantity:1,expectedTick:s.tick,expectedPriceCents:s.prices[asset.id]});if(!result.error)s=result.state;else assert.match(result.error,/delayed payment/);}
  for(let i=0;i<10;i++)s=ok(M.openDeposit(s,{offerId:'long',amount:.01}));for(let i=0;i<5;i++)s=ok(M.addGoal(s,{name:'界'.repeat(48),target:999999,deadlineTicks:10000}));assert.equal(Object.keys(s.holdings).length,18);assert.equal(s.deposits.length,10);assert.equal(s.goals.length,5);assert.equal(s.history.length,20);assert(s.lastReview);
  // Retain genuine awards and demonstrated decisions across an explicit lesson
  // rewind, alongside all unfinished lessons. The financial ledger is bounded
  // independently; it must not make rewound assignments visible in the UI.
  for(const id of ['money','bank','debt','business','portfolio'])s=ok(M.awardModule(s,id));s=ok(M.reserveGoal(s,s.goals[0].id,1));s=ok(M.practiceCheck(s,{moduleId:'money',answer:0}));
  for(const [id,assets]of [['bank',['short','standard','long']],['debt',['sovereign','corporate','highyield']],['business',M.catalog.filter(a=>a.category==='stocks').map(a=>a.id)],['portfolio',M.catalog.filter(a=>a.category==='funds').map(a=>a.id)]]){
    for(const assetId of assets){s=ok(M.practiceRead(s,{moduleId:id,assetId,kind:id==='business'?'company':'terms'}));if(id==='business'&&s.news.some(n=>(M.events[n.eventId].sectors||[]).includes(assetId)))s=ok(M.practiceRead(s,{moduleId:id,assetId,kind:'news'}));}
    s=ok(M.practiceRecord(s,{moduleId:id,assetId:assets.at(-1),decision:'defer',reason:id==='bank'?'liquidity':'risk'}));s=ok(M.practiceCheck(s,{moduleId:id,answer:{bank:1,debt:1,business:2,portfolio:0}[id]}));
  }
  assert.equal(M.profileSkillSummary(s).filter(row=>row.demonstrated).length,5);
  s=ok(M.startQuest(s,'index'));
  for(let i=0;i<12;i++){
    s=ok(M.placeOrder(s,{assetId:'defensive',kind:'above',priceCents:99999999-i,expectedTick:s.tick}));
    if(i<6)s=ok(M.cancelOrder(s,s.orders.pending[0][0]));
  }
  assert.equal(s.orders.pending.length,6);assert.equal(s.orders.log.length,6);
  const combined=makeHarness({...copy(h.snap()),profile:{name:'🦊'.repeat(24),avatar:'penguin'},hubSimulation:s});nav(combined,'market');const bytes=Buffer.byteLength(JSON.stringify(combined.saved));assert(bytes<16384,'complete widget payload '+bytes+' bytes');assert.equal(Object.keys(combined.snap().lessonSessions.s).length,18);assert.equal(M.profileSkillSummary(combined.snap().hubSimulation).filter(row=>row.demonstrated).length,5);console.log('  Combined payload: '+bytes+' bytes; 18 unfinished lessons, 5 demonstrated practice records, 18 positions, 10 deposits, 5 maximum-length goals, a maximum-length Unicode profile, one challenge, six alerts, full bounded histories and Review.');
  const saved=combined.snap();
  assert.equal(saved.hubSimulation.priceHistory.months.length,20);
  assert.deepEqual(copy(M.restore(saved.hubSimulation).priceHistory),copy(s.priceHistory));
  const restored=makeHarness(saved);nav(restored,'city');restored.advanceTime(60000);
  const next=ok(M.advance(s));
  assert.deepEqual(copy(M.restore(world(restored))),copy(next),'the entire ledger and every quote survive a large save and the next month');
  const incomplete=copy(saved.hubSimulation);incomplete.priceHistory.values.pixel.pop();
  assert.equal(M.isValid(incomplete),false);
});
console.log('PASS audit regressions: '+reports.length+' groups; CSS checks are static cascade/math, not browser rendering.');
