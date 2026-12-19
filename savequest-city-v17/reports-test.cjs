'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
require('./reports.js');
require('./hub-model.js');
const R=globalThis.SaveQuestReports,M=globalThis.SaveQuestHubModel;
const stocks=M.catalog.filter(a=>a.category==='stocks');
const fresh=M.initialState();
const at=tick=>M.advanceMonths(fresh,tick).state;
assert.equal(R.panel(fresh,'broad'),'');
assert.equal(R.panel(fresh,'__proto__'),'');
assert.equal(R.news(fresh),'');
const first=R.snapshot(fresh,'pixel');
assert.equal(first.nextTick,5);
assert.equal(first.estimate,65);
assert.equal(first.rows[0].actual,50);
assert.equal(R.calendar(fresh)[0][0],5);
assert.match(R.calendar(fresh)[0][2],/0\.65/);
const fifth=at(5);
assert.equal(R.snapshot(fifth,'pixel').rows[0].actual,60);
assert.equal(R.news(fifth),'','avoid duplicating the Pixel feature');
assert.equal(R.impact(fifth,'pixel'),0,'do not charge a second price shock');
assert.match(R.news({...fifth,news:[]}),/EPS 0\.60 vs 0\.65 forecast/);
assert.equal(R.snapshot(fresh,'nova').dividendYield,0);
assert.equal(R.dividendCents({tick:6,activeEvents:[{eventId:'dividend'}]},'citybank',4000),0);
assert.equal(R.dividendCents({tick:6},'citybank',4000),10);
assert.equal(R.dividendCents({tick:7},'citybank',4000),0);
assert.equal(R.dividendCents({tick:6},'fresh',3000),18);

// Hold the simulated economy and all random draws fixed, then remove only
// the earnings channel to check its effect on actual quotes and fund NAV.
const reference=vm.createContext({});
vm.runInContext(fs.readFileSync(__dirname+'/hub-model.js','utf8'),reference);
const neutral=reference.SaveQuestHubModel.advanceMonths(fifth,1).state;
const sixth=at(6);
assert.equal(neutral.seed,sixth.seed);
assert(sixth.prices.nova<neutral.prices.nova);
assert(sixth.prices.fresh>neutral.prices.fresh);
assert(sixth.prices.tech<neutral.prices.tech);
assert.equal(sixth.prices.terra,neutral.prices.terra);
assert.match(R.news(sixth),/data-hub-asset="nova".*0\.47 vs 0\.50 forecast.*−6\.0%/);
assert.equal(R.impact(sixth,'pixel'),0);
assert(R.calendar({...fresh,watch:['green']}).some(([month,name])=>month===8&&name.startsWith('GreenGrid')));
const late=M.joinMarket(sixth);
for(const a of stocks)assert.equal(R.panel(late,a.id),R.panel(sixth,a.id));

// Forecast shown ahead of each filing must be exactly the one used for
// surprise and the next quarter must not rewrite earlier observations.
for(const a of stocks){
  const id=a.id;
  for(let tick=0;tick<48;tick++){
    const state={...fresh,tick},before=R.snapshot(state,id);
    const after=R.snapshot({...state,tick:before.nextTick},id);
    assert(before.nextTick>tick);
    assert.equal(after.rows[0].estimate,before.estimate);
    assert.deepEqual(after.rows.slice(1),before.rows.slice(0,3));
    assert.equal(after.nextTick,before.nextTick+3);
    assert.equal(before.pe,fresh.prices[id]/before.rows.reduce((sum,r)=>sum+r.actual,0));
    const effect=R.impact(state,id);
    if(effect){
      assert.equal(before.rows[0].tick,tick);
      assert.equal(Math.sign(effect),Math.sign(before.rows[0].surprise));
      assert(Math.abs(effect)<=.08);
    }
    assert.doesNotMatch(R.panel(state,id),/NaN|undefined|Infinity/);
  }
}
assert.deepEqual(fresh,M.initialState(),'viewing reports cannot change the account');
console.log('PASS company reports: 10 issuers, forecast continuity, trailing EPS, dividend policy, common reports, price shocks and fund transmission.');
