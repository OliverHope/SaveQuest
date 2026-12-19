/* Financial leaderboard values through the actual app, without browser/network. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {makeHarness}=require('./test-harness.cjs');
const copy=value=>JSON.parse(JSON.stringify(value));
const fixture=()=>({version:'module-buildings-city-v7',uiVersion:'city-financial-hub-v15',mainDone:15,sideDone:{flags:0,pause:0,security:0},active:'flags:0',selected:'portfolio',window:2,view:'city',prototypeAccess:false,prototypeDone:[]});
const query=(h,selector)=>{const node=h.doc.querySelector(selector);assert(node,selector);return node;};
const click=(h,selector)=>query(h,selector).click();
const open=h=>{h.click('sqb-profile-open');h.click('sqb-profile-leaderboard');};
const row=h=>h.$('sqb-leaderboard-rows').children[0];
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
(async()=>{
  const h=makeHarness(fixture());click(h,'.sqb-bottom-nav [data-action="market"]');assert.equal(h.snap().hubSimulation.startingCents,100000);assert.equal(h.snap().hubSimulation.cashCents,100000);
  open(h);assert.deepEqual(h.$('sqb-leaderboard-table').querySelectorAll('th').map(n=>n.textContent),['#','Player','Return','Cash']);assert.equal(row(h).children.length,4);assert.equal(row(h).children[2].textContent,'0.00%');assert.equal(row(h).children[2].className,'');assert.equal(row(h).children[3].textContent,'1,000');assert.equal(h.$('sqb-leaderboard-status').hidden,true);
  for(const sentence of ['Skills first, then completed lessons.','Your local progress. Shared ranking is available in the hosted version.'])assert(!h.doc.textContent.includes(sentence));
  h.click('sqb-leaderboard-close');click(h,'[data-hub-tab="market"]');click(h,'[data-hub-asset="pixel"]');h.$('hub-quantity').value='2';h.$('hub-quantity').dispatchEvent({type:'input'});h.click('hub-preview');h.click('hub-confirm');click(h,'[data-hub-action="close-detail"]');click(h,'[data-hub-filter="deposits"]');click(h,'[data-hub-asset="short"]');h.$('hub-deposit-amount').value='50';h.$('hub-deposit-amount').dispatchEvent({type:'input'});h.click('hub-open-deposit');h.click('hub-confirm-deposit');click(h,'[data-hub-action="close-detail"]');
  open(h);assert.equal(row(h).children[2].textContent,'−0.01%','initial mark includes the cost of crossing half the spread, not the principal');assert.equal(row(h).children[3].textContent,'849.9','cash excludes invested and deposited principal');h.advanceTime(60000);assert.equal(row(h).children[2].textContent,'+0.21%');assert.equal(row(h).children[2].className,'sqb-gain');assert.equal(row(h).children[3].textContent,'849.9');h.advanceTime(4*60000);assert.equal(row(h).children[2].textContent,'−0.78%');assert.equal(row(h).children[2].className,'sqb-loss');assert.equal(row(h).children[3].textContent,'900.9');assert.equal(h.snap().hubSimulation.cashCents,90090);
  const saved=copy(h.snap()),again=makeHarness(saved,{now:5*60000});open(again);assert.equal(row(again).children[2].textContent,'−0.78%');assert.equal(row(again).children[3].textContent,'900.9');
  console.log('PASS financial Leaderboard: 1,000 starting credits; honest cash/return, principal transfers neutral, green gain/red loss, live automatic-month updates, reload and removed captions.');
  const online={getProfile:async()=>({id:'mine',name:'Ira',avatar:'owl'}),getLeaderboard:async()=>({participants:[{id:'p',name:'Max',avatar:'bear',rank:1,investmentReturnPct:2.5,cashCredits:975.5},{id:'mine',name:'Ira',avatar:'owl',rank:2,investmentReturnPct:-1.25,cashCredits:880}]})};
  const shared=makeHarness(fixture(),{online});await flush();open(shared);await flush();const rows=shared.$('sqb-leaderboard-rows').children;assert.equal(rows.length,2);assert.equal(rows[0].children[2].textContent,'+2.50%');assert.equal(rows[0].children[2].className,'sqb-gain');assert.equal(rows[0].children[3].textContent,'975.5');assert.equal(rows[1].children[2].textContent,'−1.25%');assert.equal(rows[1].children[2].className,'sqb-loss');assert.equal(shared.$('sqb-leaderboard-status').hidden,true);assert.equal(shared.$('sqb-leaderboard-table').querySelector('[aria-sort]').getAttribute('aria-sort'),'descending');
  const styles=fs.readFileSync(__dirname+'/app.css','utf8');assert(styles.includes('.sqb-gain{color:var(--sqb-green)}'));assert(styles.includes('.sqb-loss{color:var(--sqb-red)}'));assert(styles.includes('width:62px'),'mobile cash/return columns retain space');
  for(const app of [h,again,shared])app.emitWindow('pagehide');
  console.log('PASS shared financial fields: actual API return/cash, accessible sorted header, neutral cash, color plus explicit signs and no ordinary status clutter.');
})().catch(error=>{console.error(error);process.exitCode=1;});
