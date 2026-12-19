'use strict';
// Use the production city controller and both adapters without a browser or GPU.
const assert=require('node:assert/strict');
const {makeHarness}=require('./test-harness.cjs');
const {setupThreeScene}=require('./leaderboard-city-test.cjs');
const h=makeHarness(),stage=h.$('sqb-board-stage'),host=h.$('sqb-board-fallback');
const M=h.context.SaveQuestHubModel;
const pulse=h.context.saveQuestCityPulse;
const marker=id=>host.querySelector('button[data-module="'+id+'"]');
const model=setupThreeScene(),city=model.city;
const building=id=>city.__records.get(id);
const site=type=>city.__scene.children.find(o=>o.name==='city-site-'+type);
const traffic=()=>city.__traffic.filter(item=>item.root.visible).length;
const signal=()=>host.querySelectorAll('.sqb-marker[data-headline]');
assert.equal(h.saved,null);
assert.equal(h.text('sqb-city-cycle'),'Growth');
assert.equal(signal().length,0);
assert.equal(host.querySelectorAll('.sq-city-building-site').length,2);
for(const block of host.querySelectorAll('.sq-city-building-site')){
  assert.equal(block.getAttribute('pointer-events'),'none');
  assert.equal(block.querySelectorAll('[data-module],[data-city-target],[data-lesson-window]').length,0);
}
assert.equal(h.$('sqb-challenges').getAttribute('aria-label'),'Challenges');
assert.equal(h.$('sqb-challenges').getAttribute('data-action'),null);
const fixture=M.initialState();
const phase=(index,delta)=>pulse({...fixture,macro:{...fixture.macro,index},prices:{...fixture.prices,tech:fixture.previousPrices.tech+delta}});
for(let i=0;i<7;i++)assert(Number.isFinite(phase(i,0).pace));
const boom=phase(1,100),bust=phase(5,-100);
const materialCount=model.allMaterial.length;
city.setState({economy:boom});
const exposure=model.renderer.toneMappingExposure,busy=traffic();
const scaffolds=[site('technology'),site('works')];
for(const block of scaffolds){
  assert(block.visible);
  assert(block.children.every(o=>o.visible));
  block.traverse(o=>assert(!city.__pickables.includes(o)));
}
city.setState({economy:bust});
assert(traffic()>0&&traffic()<busy);
assert(bust.pace<boom.pace);
assert(model.renderer.toneMappingExposure<exposure);
for(const block of scaffolds)assert.equal(block.children.filter(o=>o.visible).length,1);
city.setState({economy:phase(5,100)});
assert(site('technology').children.every(o=>o.visible));
assert.equal(site('works').children.filter(o=>o.visible).length,1);
// Both city renderers read the very same market month, even on a locked building.
for(let i=1;i<=5;i++){
  h.advanceTime(60000);
  const world=h.snap().hubSimulation,original=JSON.stringify(world),snapshot=pulse(world);
  assert.equal(world.tick,i);
  assert.equal(stage.dataset.phase,snapshot.phase);
  assert.equal(stage.dataset.tech,snapshot.tech);
  assert.equal(signal().length,snapshot.headline?1:0);
  city.setState({economy:snapshot});
  for(const [id,record] of city.__records)assert.equal(record.marker.dataset.headline,marker(id).dataset.headline);
  assert.equal(JSON.stringify(world),original);
  assert.equal(world.cashCents,100000);
  assert.equal(h.snap().mainDone,0);
  if(i===1){
    assert.match(marker('business').getAttribute('aria-label'),/locked.*AI expansion/);
    assert.equal(stage.dataset.tech,'up');
  }
  if(i===3){
    assert.equal(stage.dataset.phase,'boom');
    assert.match(marker('bank').getAttribute('aria-label'),/Rate up to 9%/);
  }
}
assert.equal(model.allMaterial.length,materialCount,'no new materials on month changes');
assert.equal(building('business').rewardGroup.visible,false);
assert.equal(marker('business').dataset.headline,'Pixel misses');
marker('business').click();
assert.equal(h.snap().selected,'business');
assert(h.$('sqb-lesson-action').hidden,'a market headline must never bypass a lock');
h.advanceTime(60000);
h.doc.querySelector('.sqb-bottom-nav [data-action="city"]').click();
assert.equal(stage.dataset.phase,pulse(h.snap().hubSimulation).phase);
assert.equal(marker('business').dataset.headline,undefined);
assert.equal(h.text('sqb-market-month'),'6');
city.dispose();h.emitWindow('pagehide');
assert(model.allMaterial.every(item=>item.disposed));
console.log('PASS living city: phase changes, market-driven window lighting and construction, traffic, SVG and Three headline parity, locked navigation and return to current month.');
