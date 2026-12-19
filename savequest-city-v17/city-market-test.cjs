/* Exercise City and the actual Hub controller with an offline clock. */
'use strict';
const assert=require('node:assert/strict');
const {makeHarness}=require('./test-harness.cjs');
const fixture=patch=>({version:'module-buildings-city-v7',mainDone:0,active:'money:0',selected:'money',window:0,view:'city',...patch});
const city=h=>h.doc.querySelector('.sqb-bottom-nav [data-action="city"]').click();
const world=h=>h.snap().hubSimulation;
const delta=(a,b)=>{const change=Number(((a/b-1)*100).toFixed(2));return (change>0?'+':change<0?'−':'')+Math.abs(change).toFixed(2)+'%';};
const checkView=(h,view)=>assert.equal(h.snap().view,view);
const noPurchase=h=>{assert.equal(world(h).cashCents,100000);assert.deepEqual(world(h).holdings,{});assert.deepEqual(world(h).deposits,[]);};

{
  const h=makeHarness();
  assert.equal(h.saved,null,'initial market information is read-only');
  assert(!h.$('sqb-board-stage').contains(h.$('sqb-market-index')),'no ticker overlay on the playfield');
  const path=h.$('sqb-index-line').getAttribute('d');
  h.advanceTime(60000);
  const s=world(h),index=h.context.SaveQuestCharts.indexSeries(s);
  assert.equal(h.text('sqb-market-month'),'1');assert.notEqual(h.$('sqb-index-line').getAttribute('d'),path);
  assert.equal(h.text('sqb-index-change'),delta(index.at(-1)[1],index.at(-2)[1]));
  const stocks=h.context.SaveQuestHubModel.catalog.filter(a=>a.category==='stocks');
  const move=a=>Math.abs(s.prices[a.id]/s.previousPrices[a.id]-1);
  const top=stocks.sort((a,b)=>move(b)-move(a))[0];
  assert.equal(h.text('sqb-mover-name'),top.name);
  assert.equal(h.text('sqb-mover-change'),delta(s.prices[top.id],s.previousPrices[top.id]));
  h.click('sqb-market-mover');checkView(h,'market');
  assert.match(h.text('hub-detail-title'),new RegExp(top.name));
  assert.equal(h.$('hub-preview'),null);assert(h.$('hub-detail').querySelector('.hub-locked'));
  h.$('hub-detail').querySelector('[data-hub-action="go-module"]').click();
  assert.equal(h.$('sqb-lesson-market').hidden,true);assert.equal(h.$('sqb-lesson-action').hidden,true);
  h.progress(0);noPurchase(h);
  city(h);h.click('sqb-market-index');
  assert(h.$('hub-chart-market-index-surface'));assert.equal(h.doc.querySelector('[data-hub-filter="all"]').getAttribute('aria-pressed'),'true');
  assert.equal(h.doc.querySelector('dialog[open]'),null);
}
{
  const h=makeHarness();h.enter('money');
  const writes=h.saveCalls;
  h.click('sqb-preview-tool');
  const slider=h.$('sqb-reserve-percent');
  slider.value='25';slider.dispatchEvent({type:'input'});
  assert.match(h.text('sqb-reserve-result'),/250 credits.*750 available.*1,000 total/);
  assert.equal(h.saveCalls,writes,'the reserve illustration must never write to the portfolio');
  h.advanceTime(60000);assert.equal(h.doc.activeElement,slider);assert.equal(slider.value,'25');
  assert.deepEqual(world(h).goals,[]);noPurchase(h);h.progress(0);
  h.enter('flags');assert.equal(h.$('sqb-lesson-market').hidden,true);
  h.enter('money');assert.equal(h.$('sqb-reserve-sample').hidden,true);
}
{
  const h=makeHarness(fixture({prototypeAccess:true}));
  for(const id of ['bank','debt','business','portfolio']){
    for(let i=0;i<3;i++){
      h.enter(id);h.$('sqb-window-selectors').children[i].click();
      const code=h.$('sqb-lesson-market').dataset.asset;
      const asset=h.context.SaveQuestHubModel.catalog.find(a=>a.id===code);
      assert.equal(asset.moduleId,id);assert(h.text('sqb-lesson-market-example').length);
      assert.equal(h.$('sqb-open-market-tool').hidden,true);assert.equal(h.$('sqb-open-deposit').hidden,true);
      assert.equal(h.$('sqb-preview-tool').hidden,false);h.click('sqb-preview-tool');
      assert(h.text('hub-detail-title').includes(asset.name));
      assert.equal(h.$('hub-preview'),null);assert.equal(h.$('hub-open-deposit'),null);noPurchase(h);
      h.$('hub-detail').querySelector('[data-hub-action="go-module"]').click();
      checkView(h,'building');assert.equal(h.snap().window,i);assert.equal(h.$('sqb-lesson-market').dataset.asset,code);
      assert.equal(h.snap().active,'money:0');h.progress(0);
    }
  }
}
{
  const h=makeHarness(fixture({mainDone:15,active:'flags:0'}));
  const top=h.$('sqb-market-mover').dataset.asset;
  h.click('sqb-market-mover');checkView(h,'building');assert.equal(h.snap().selected,'business');assert.equal(h.snap().window,1);
  assert.equal(h.$('sqb-lesson-market').dataset.asset,top);
  h.advanceTime(3*60000);
  const s=world(h);
  assert.equal(h.$('sqb-lesson-market').dataset.asset,top,'the company stays selected on an automatic month');
  assert.equal(h.text('sqb-lesson-market-change'),delta(s.prices[top],s.previousPrices[top]));
  h.click('sqb-open-market-tool');checkView(h,'market');
  const link=h.$('hub-instrument-context').querySelector('[data-lesson="1"]');
  assert.equal(link.dataset.instrument,top);link.click();assert.equal(h.snap().window,1);
  h.click('sqb-open-market-tool');h.click('hub-preview');h.click('hub-confirm');
  assert.equal(world(h).holdings[top].quantity,1);
  h.$('hub-asset-dialog').querySelector('[data-hub-action="close-detail"]').click();
  city(h);h.click('sqb-news-open');
  const story=h.$('hub-news-content').querySelector('.hub-study-link');
  story.closest('details').open=true;story.click();
  assert.equal(h.$('hub-news-dialog').open,false);checkView(h,'building');
  assert.equal(h.snap().selected,story.dataset.module);assert.equal(h.snap().window,Number(story.dataset.lesson));
  assert.equal(h.$('sqb-lesson-market').dataset.asset,story.dataset.instrument);
  assert.equal(h.snap().active,'flags:0');h.progress(15);
}
console.log('PASS City market: shared index and mover, reserve preview, locked tools, exact two-way lesson links, monthly refresh, buy and global news.');
