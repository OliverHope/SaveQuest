/* Personal challenges and counterfactuals. No quote changes, synthetic rewards or clock controls. */
const SaveQuestInvestor=(()=>{
  'use strict';
  const rounded=Math.round,ids=['student','car','crash','income','index'];
  const catalog=[
    ['Student Life',3,'Have 400 credits available for tuition and earn 4 in interest, coupons or dividends.','short','Compare deposits','bank'],
    ['First Car',12,'Grow your starting balance by 8% in investment gains. Lesson credits don’t count.','long','Check savings rates','bank'],
    ['Market Crash',3,'Invest at least 60% in funds, stocks or bonds. Keep losses under 8% in a stress test: stocks −20%, bonds −5%.','balanced','Explore a mixed fund','portfolio'],
    ['Early Retirement',6,'Collect cash income equal to 3% of your starting balance from interest, coupons or dividends.','sovereign','Check bond payments','debt'],
    ['Beat the Market',12,'Beat the Global Market ETF over a year. Its distributions stay in cash. Lesson rewards and goal purchases are excluded.','broad','Inspect the benchmark','portfolio']
  ].map(([name,months,goal,asset,action,lesson],i)=>({id:ids[i],name,months,goal,asset,action,lesson}));
  const rule=id=>catalog.find(q=>q.id===id);
  const number=n=>Number.isSafeInteger(n)&&Math.abs(n)<=1e12;
  const nonnegative=n=>number(n)&&n>=0;
  const empty=()=>({won:[],quest:null,monthly:[],anchor:null,etf:[]});
  function restore(raw,s){
    if(raw===undefined)return empty();
    if(!raw||!Array.isArray(raw.won)||raw.won.length>5||!raw.won.every(id=>ids.includes(id))||new Set(raw.won).size!==raw.won.length)return null;
    const validRow=(r,n)=>Array.isArray(r)&&r.length===n&&r.every(number);
    if(!Array.isArray(raw.monthly)||raw.monthly.length>12||!raw.monthly.every(number)||raw.anchor!==null&&!validRow(raw.anchor,2))return null;
    if(!Array.isArray(raw.etf)||raw.etf.length>7||!raw.etf.every((p,i)=>validRow(p,2)&&p[0]>0&&p[0]<=s.tick&&p[1]>=0&&(!i||raw.etf[i-1][0]<p[0])))return null;
    const o={won:[...raw.won],quest:null,monthly:[...raw.monthly],anchor:raw.anchor&&[...raw.anchor],etf:raw.etf.map(p=>[...p])};
    const q=raw.quest;
    if(q!==null){
      const def=rule(q?.id);
      if(!def||![q.start,q.base,q.income,q.etfPrice,q.distributions].every(nonnegative)||!number(q.pnl)||!q.etfPrice||!q.base||q.start>s.tick)return null;
      if(q.result!==null&&(!validRow(q.result,3)||![0,1].includes(q.result[0])||s.tick<q.start+def.months))return null;
      if(!q.result&&s.tick>q.start+def.months)return null;
      o.quest={id:q.id,start:q.start,base:q.base,pnl:q.pnl,income:q.income,etfPrice:q.etfPrice,distributions:q.distributions,result:q.result&&[...q.result]};
    }
    return o;
  }
  function begin(s,id,m){
    if(!rule(id))return 'Choose a challenge.';
    if(s.lab.quest&&!s.lab.quest.result)return 'Finish or leave your current challenge first.';
    if(!m.totalCents)return 'You need a positive account balance.';
    s.lab.quest={id,start:s.tick,base:m.totalCents,pnl:m.returnCents,income:m.paidIncomeCents,etfPrice:s.prices.broad,distributions:0,result:null};
  }
  function leave(s){
    if(!s.lab.quest)return 'No active challenge.';
    s.lab.quest=null;
  }
  function assess(s,m){
    const q=s.lab.quest;
    if(q.result)return q.result;
    const income=m.paidIncomeCents-q.income,profit=m.returnCents-q.pnl;
    if(q.id==='student')return [+(m.availableCashCents>=40000&&income>=400),m.availableCashCents,income];
    if(q.id==='crash'){
      const debt=['corporate','highyield','sovereign'].reduce((sum,id)=>sum+(m.exposure[id]||0),0);
      const pct=m.totalCents?m.investedCents/m.totalCents:0;
      const loss=m.totalCents?(.2*(m.investedCents-debt)+.05*debt)/m.totalCents:0;
      return [+(pct>=.6&&loss<.08),rounded(pct*10000),rounded(loss*10000)];
    }
    if(q.id==='income')return [+(income>=Math.ceil(q.base*3/100)),income,Math.ceil(q.base*3/100)];
    if(q.id==='car')return [+(profit>=Math.ceil(q.base*8/100)),profit,Math.ceil(q.base*8/100)];
    const benchmark=Math.floor(q.base/q.etfPrice)*(s.prices.broad+q.distributions-q.etfPrice);
    return [+(profit>benchmark),profit,benchmark];
  }
  function distribute(s,amount){
    if(!amount)return;
    const lab=s.lab;
    lab.etf.push([s.tick,amount]);if(lab.etf.length>7)lab.etf.shift();
    if(lab.quest?.id==='index'&&!lab.quest.result)lab.quest.distributions+=amount;
  }
  function mark(s,m,open=false){
    const lab=s.lab;
    if(!open&&lab.anchor){
      const [base,result]=lab.anchor;
      if(base>0){
        lab.monthly.push(rounded((m.returnCents-result)*1000000/base));
        if(lab.monthly.length>12)lab.monthly.shift();
      }
    }
    lab.anchor=[m.totalCents,m.returnCents];
    const q=lab.quest;
    if(!open&&q&&!q.result&&s.tick>=q.start+rule(q.id).months){
      q.result=assess(s,m);
      if(q.result[0]&&!lab.won.includes(q.id))lab.won.push(q.id);
    }
  }
  function stats(s){
    const series=s.lab.monthly.map(n=>n/1e6),n=series.length;
    let value=1,peak=1,dd=0;
    for(const r of series){value*=Math.max(0,1+r);peak=Math.max(peak,value);dd=Math.max(dd,1-value/peak);}
    const mean=n?series.reduce((a,b)=>a+b)/n:0;
    const vol=n>1?Math.sqrt(series.reduce((a,r)=>a+(r-mean)**2,0)/(n-1)):null;
    return {n,dd:n?dd:null,vol};
  }

  // Only replay intact lots. Later sales or missing prices make an exact comparison ambiguous.
  function purchases(s){
    const result=[],sold=new Set(),assets=globalThis.SaveQuestHubModel.catalog;
    for(let i=s.history.length-1;i>=0;i--){
      const row=s.history[i],id=row.assetId;
      if(row.kind==='sell')sold.add(id);
      if(row.kind!=='buy'||sold.has(id)||!(s.holdings[id]?.quantity>=row.quantity)||!row.quantity)continue;
      const asset=assets.find(a=>a.id===id);
      if(!['stocks','funds'].includes(asset?.category))continue;
      const rows=s.priceHistory[id].filter(p=>p[0]>=row.tick);
      if(rows.length!==s.tick-row.tick+1)continue;
      const repeat=s.history.slice(0,i).filter(e=>e.kind==='buy'&&e.assetId===id&&e.tick===row.tick&&e.amountCents===row.amountCents&&e.quantity===row.quantity).length;
      const key=[id,row.tick,row.amountCents,row.quantity,repeat].join('-');
      result.push({key,asset,row,rows,index:i,eligible:!!row.etfAsk&&id!=='broad'&&s.priceHistory.broad.some(p=>p[0]===row.tick)});
    }
    return result;
  }
  function replay(s,lot,n,etf=false){
    const {row,rows,asset,index}=lot;
    n=Math.max(0,Math.min(row.quantity,Math.floor(n)));
    const remaining=row.amountCents-n*row.amountCents/row.quantity;
    const units=etf&&lot.eligible?Math.floor(remaining/row.etfAsk):0;
    const cash=remaining-units*(row.etfAsk||0);
    const div=s.history.slice(index+1).filter(e=>e.assetId===asset.id&&e.kind==='dividend'&&e.quantity>0);
    const series=rows.map(([t,price])=>{
      const per=div.filter(e=>e.tick>row.tick&&e.tick<=t).reduce((a,e)=>a+e.amountCents/e.quantity,0);
      const fund=units?s.priceHistory.broad.find(p=>p[0]===t)?.[1]:0;
      const distributed=s.lab.etf.filter(([tick])=>tick>row.tick&&tick<=t).reduce((a,p)=>a+p[1],0);
      return [t,rounded(row.quantity*(price+per)),rounded(n*(price+per)+cash+units*(fund+distributed))];
    });
    const [,actual,alternative]=series.at(-1);
    return {series,actual,alternative,units,cash,delta:alternative-actual};
  }
  return {catalog,rule,empty,restore,begin,leave,distribute,mark,assess,stats,purchases,replay};
})();
globalThis.SaveQuestInvestor=SaveQuestInvestor;
