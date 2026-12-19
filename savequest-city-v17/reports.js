// The same filings are public to every account, even on a late join. They are
// a function of issuer and fiscal quarter, independent of wallet and price RNG.
globalThis.SaveQuestReports=(()=>{
  'use strict';
  // First filing month, quarterly sales per share in cents, net margin,
  // debt/equity, sector cycle and sensitivity to an earnings surprise.
  const issuers={
    pixel:    ['Pixel Studio',  5, 335,.160, .32,1,.57],
    nova:     ['Nova AI',       6, 252,.180, .21,1,.72],
    fresh:    ['FreshMart',     6,1060,.042, .58,2,.29],
    route:    ['Route Logistics',6,450,.095, .85,3,.41],
    terra:    ['Terra Energy',  7, 980,.130, .67,4,.37],
    chip:     ['ChipWorks',     7, 390,.205, .46,1,.63],
    med:      ['MedCore',       7, 584,.170, .40,2,.33],
    cloudline:['Cloudline Air', 8,1270,.055,1.64,3,.46],
    citybank: ['CityBank',      8, 460,.200,2.1, 5,.36],
    green:    ['GreenGrid',     8, 398,.105,1.25,4,.49]
  };
  const ids=Object.keys(issuers);
  const known=id=>Object.hasOwn(issuers,id);
  const quarter=(tick,id)=>Math.max(-1,Math.floor((tick-issuers[id][1])/3));
  const next=(tick,id)=>issuers[id][1]+(quarter(tick,id)+1)*3;
  const money=cents=>(cents/100).toFixed(2);
  function change(ratio){
    const n=Number((ratio*100).toFixed(1));
    const style=n>0?' hub-positive':n<0?' hub-negative':'';
    return '<span class="hub-number-change'+style+'">'+(n>0?'+':n<0?'−':'')+Math.abs(n).toFixed(1)+'%</span>';
  }
  // Independent, repeatable demand and cost shocks. The forecast only knows
  // the sector cycle, normal margins and seasonal demand when it is published.
  function shock(company,q,stream){
    let n=(Math.imul(q+81,0x9e3779b9)^Math.imul(company+13,0x85ebca6b)^stream)>>>0;
    n=Math.imul(n^(n>>>16),0x7feb352d);
    n=Math.imul(n^(n>>>15),0x846ca68b);
    return ((n^(n>>>16))>>>0)/2147483648-1;
  }
  function filing(id,q){
    const [,first,sales,margin,leverage,sector,beta]=issuers[id],i=ids.indexOf(id);
    const cycle=.085*Math.sin(q*.44+sector)+.04*Math.sin(q*1.57+i);
    const projectedSales=sales*(1+cycle);
    const revenue=Math.round(projectedSales*(1+.09*beta*shock(i,q,1)));
    const realizedMargin=margin*(1+.18*beta*shock(i,q,2));
    let estimate=Math.round(projectedSales*margin),actual=Math.round(revenue*realizedMargin);
    // The opening Pixel story already specifies +20% profit vs +30% expected.
    // Keep shares outstanding constant, and do not charge its price move twice.
    if(id==='pixel'&&q>=-4&&q<=0){
      estimate=[42,44,47,51,65][q+4];
      actual=[43,45,48,50,60][q+4];
    }
    // Historical baseline quarters predate the first live release.
    return {tick:q<0?null:first+3*q,quarter:'Q'+(1+((q%4)+4)%4),estimate,actual,revenue,
      surprise:(actual-estimate)/estimate,debtEquity:leverage*(1+cycle/2)*(margin/realizedMargin)};
  }
  function impact(s,id){
    if(!known(id)||s.tick<6)return 0;
    const [,first,,,,,beta]=issuers[id],age=s.tick-first;
    if(age<0||age%3!==0)return 0;
    return Math.max(-.08,Math.min(.08,beta*filing(id,age/3).surprise));
  }
  const dividendRate=id=>['fresh','med','terra'].includes(id) ? .006 : .0025;
  function dividendCents(s,id,gross){
    if(!known(id)||s.tick<=0||s.tick%3||id==='nova'||(id==='pixel'&&s.tick<=5))return 0;
    if(id==='citybank'&&s.activeEvents?.some(e=>e.eventId==='dividend'))return 0;
    return Math.round(gross*dividendRate(id));
  }
  function snapshot(s,id){
    if(!known(id))return null;
    const q=quarter(s.tick,id),rows=Array.from({length:4},(_,i)=>filing(id,q-i));
    const eps=rows.reduce((n,r)=>n+r.actual,0),price=s.prices[id];
    const last=rows[0],prior=filing(id,q-4);
    // Current payout policy annualized at the quote, not claimed past income.
    const payTick=s.tick+3-s.tick%3;
    const projected=dividendCents({tick:payTick},id,price);
    return {rows,eps,pe:price/eps,dividendYield:projected*4/price,
      growth:last.revenue/prior.revenue-1,debtEquity:last.debtEquity,
      nextTick:next(s.tick,id),estimate:filing(id,q+1).estimate};
  }
  function panel(s,id){
    const d=snapshot(s,id);
    if(!d)return '';
    const metrics=[['EPS · 12 mo',money(d.eps)],['Revenue YoY',change(d.growth)],
      ['Est. dividend yield',(d.dividendYield*100).toFixed(2)+'%'],['Debt / equity',d.debtEquity.toFixed(2)+'×']];
    const body=d.rows.map(r=>'<tr><th scope="row">'+r.quarter+'</th><td>'+money(r.estimate)+
      '</td><td>'+money(r.actual)+'</td><td>'+change(r.surprise)+'</td></tr>').join('');
    return '<details class="hub-disclosure hub-financials" id="hub-report-'+id+'">'+
      '<summary>Financials <span>P/E '+d.pe.toFixed(1)+'×</span></summary>'+
      '<dl>'+metrics.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'+
      '<table><caption>Earnings per share · latest first</caption>'+
      '<thead><tr><th scope="col">Qtr</th><th scope="col">Forecast</th><th scope="col">Actual</th><th scope="col">Surprise</th></tr></thead>'+
      '<tbody>'+body+'</tbody></table>'+
      '<p>Next report · Month '+d.nextTick+' · EPS forecast <b>'+money(d.estimate)+'</b></p></details>';
  }
  const priority=(s,id)=>s.holdings?.[id]?2:s.watch?.includes(id)?1:0;
  function calendar(s){
    const followed=ids.filter(id=>priority(s,id));
    const ordered=group=>group.slice().sort((a,b)=>next(s.tick,a)-next(s.tick,b)||priority(s,b)-priority(s,a));
    const pick=[...ordered(followed),...ordered(ids.filter(id=>!priority(s,id)))].slice(0,3);
    return ordered(pick).map(id=>[next(s.tick,id),issuers[id][0]+' earnings',
      'EPS est. '+money(filing(id,quarter(s.tick,id)+1).estimate)]);
  }
  function news(s){
    if(s.tick<5)return '';
    // The original M5 feature already has an instrument link and a full story.
    if(s.tick===5&&s.news?.some(n=>n.tick===5&&n.eventId==='pixel-report'))return '';
    const names=ids.filter(id=>s.tick>=issuers[id][1]&&(s.tick-issuers[id][1])%3===0);
    names.sort((a,b)=>priority(s,b)-priority(s,a));
    const links=names.map(id=>{
      const report=filing(id,quarter(s.tick,id));
      return '<button type="button" class="hub-report-link cursor-interaction" data-hub-asset="'+id+
        '" data-hub-report="'+id+'"><span><b>'+issuers[id][0]+'</b> <span>EPS '+money(report.actual)+
        ' vs '+money(report.estimate)+' forecast</span></span>'+change(report.surprise)+'</button>';
    }).join('');
    return links?'<section class="hub-earnings-news" aria-label="Quarterly earnings"><h4>EPS vs forecast · Month '+
      s.tick+'</h4>'+links+'</section>':'';
  }
  return Object.freeze({impact,dividendCents,snapshot,panel,calendar,news});
})();
