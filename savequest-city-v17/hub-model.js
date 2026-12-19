/* SaveQuest's single financial world. All monetary accounting uses integer cents. */
const SaveQuestHubModel = (() => {
  'use strict';
  const practiceEngine=typeof SaveQuestPractice==='object'?SaveQuestPractice:null;
  const MAX=1000000000000, moduleIds=['money','bank','debt','business','portfolio'];
  const modules=Object.freeze({cash:'money',goals:'money',deposits:'bank',bonds:'debt',stocks:'business',funds:'portfolio',commodities:'commodities',currencies:'global',crypto:'digital',advanced:'advanced'});
  const stockRows=[['pixel','Pixel Studio','Gaming & Entertainment',5000,'High',420],['nova','Nova AI','Artificial Intelligence',7000,'High',580],['cloudline','Cloudline Air','Aviation',4000,'Medium–High',350],['terra','Terra Energy','Oil & Energy',6000,'Medium',290],['green','GreenGrid','Renewable Energy',3500,'Medium–High',400],['fresh','FreshMart','Consumer Goods',3000,'Low–Medium',180],['med','MedCore','Healthcare',6500,'Medium',240],['citybank','CityBank','Banking',4500,'Medium',280],['route','Route Logistics','Transportation',2500,'Medium',300],['chip','ChipWorks','Semiconductors',8000,'High',520]];
  const catalog=stockRows.map(([id,name,sector,priceCents,risk,volatility])=>({id,name,sector,priceCents,risk,volatility,category:'stocks',moduleId:'business',description:'An ownership stake in a fictional '+sector.toLowerCase()+' business. Price and dividends are not guaranteed.'}));
  catalog.push(...[['sovereign','City Government Bond',600,'Low'],['corporate','Route Delivery Bond',800,'Medium'],['highyield','Venture Works Bond',1400,'High']].map(([id,name,couponBps,risk])=>({id,name,category:'bonds',moduleId:'debt',sector:'Fixed income',risk,priceCents:10000,faceCents:10000,couponBps,termTicks:12,couponEveryTicks:3,description:'One-year issue with quarterly coupons. The price includes accrued interest. Repayment depends on the issuer. Each settled issue is replaced.'})));
  const fundRows=[['broad','Global Market ETF',Object.fromEntries(stockRows.map(r=>[r[0],.1])),'Medium'],['tech','Future Tech ETF',{nova:.4,chip:.4,pixel:.2},'High'],['energy','Energy ETF',{terra:.55,green:.45},'Medium–High'],['defensive','Defensive ETF',{fresh:.5,med:.5},'Low–Medium'],['balanced','Balanced Fund',{fresh:.2,med:.2,sovereign:.4,corporate:.2},'Medium']];
  catalog.push(...fundRows.map(([id,name,weights,risk])=>({id,name,category:'funds',moduleId:'portfolio',sector:'Multi-asset',risk,priceCents:2500,weights,annualCostBps:0,transactionCostCents:0,description:'The fund tracks its holdings and passes on their cash payments. The bid–ask spread is the trading cost. Diversification cannot prevent every loss.'})));
  catalog.push(...[['short','Short Deposit',800,3],['standard','Standard Deposit',1000,6],['long','Long Deposit',1200,12]].map(([id,name,rateBps,termTicks])=>({id,name,category:'deposits',moduleId:'bank',sector:'Cash savings',risk:'Very Low',priceCents:100,rateBps,termTicks,description:'Fixed rate at opening. Interest paid once at maturity; early closure returns principal only. No top-ups or partial withdrawal.'})));
  catalog.push(...[['gold','Gold ETF','commodities'],['currencies','Foreign Currencies','currencies'],['crypto','Digital Assets','crypto'],['advanced','Options & Futures','advanced']].map(([id,name,category])=>({id,name,category,moduleId:modules[category],priceCents:0,sector:'Future curriculum',risk:'Not simulated',future:true,description:'Future curriculum preview. This category is not tradable in the current prototype.'})));
  catalog.forEach(x=>{if(x.weights)Object.freeze(x.weights);Object.freeze(x);});Object.freeze(catalog);
  const byId=Object.assign(Object.create(null),Object.fromEntries(catalog.map(x=>[x.id,x]))),tradable=catalog.filter(x=>['stocks','bonds','funds'].includes(x.category)),baseAssets=tradable.filter(x=>x.category!=='funds');
  const eventRows=[
    ['pixel-report','Pixel Studio breaks a record but misses forecasts','Profit rose 20%. Investors had priced in 30% growth.','Expectations exceeded profit growth.',['pixel'],-1,2,'A company can earn more and still disappoint shareholders.',{pixel:-.15}],
    ['ai','Nova AI expands computing capacity','New contracts lift demand for chips and power.','New business spending.',['nova','chip','terra','green'],1,2,'Higher power costs may squeeze other businesses.',{nova:.025,chip:.022,terra:.008,green:.012}],
    ['fuel','Oil shipments face delays','Longer shipping routes push up fuel costs.','A supply disruption.',['terra','cloudline','route'],1,2,'Transport margins may shrink while energy producers benefit.',{terra:.025,cloudline:-.025,route:-.015}],
    ['rates','Central bank raises rates','New deposits pay more. Existing fixed payments are worth less at higher discount rates.','The central bank increased its policy rate.',['citybank','sovereign','corporate','highyield','short','standard','long','nova','chip'],-1,1,'Borrowers may pay more to refinance.',{citybank:.008,nova:-.018,chip:-.012}],
    ['easing','Central bank cuts rates','New deposit rates fall. Lower discount rates support existing bonds.','The central bank cut its policy rate.',['citybank','sovereign','corporate','highyield','short','standard','long','nova','chip'],1,1,'Credit risk can still outweigh the rate cut.',{citybank:-.008,nova:.018,chip:.012}],
    ['hold','Central bank keeps rates steady','The policy rate stays unchanged. Bond investors are watching the ability of borrowers to repay.','The central bank kept its policy rate unchanged.',['corporate','highyield'],0,1,'A change in credit risk can move prices even if policy rates stay flat.',{}],
    ['chips','ChipWorks faces an order backlog','Customers are bidding for a limited supply of chips.','Supply is slow to expand.',['chip','nova','pixel'],1,2,'More expensive hardware can hurt buyers.',{chip:.022,nova:-.01,pixel:-.008}],
    ['hype','Tech companies cut sales forecasts','A slower rollout of new products has pushed expected sales lower.','Forecasts were more optimistic than new evidence.',['nova','chip','pixel'],-1,2,'A popular theme can expose several holdings to the same shock.',{nova:-.025,chip:-.018,pixel:-.018}],
    ['recovery','Retail sales and travel bookings rise','Stronger household spending lifts demand for goods and transport.','Household and business spending improves.',['fresh','cloudline','route'],1,2,'A recovery does not benefit every company equally.',{fresh:.01,cloudline:.014,route:.014}],
    ['dividend','CityBank retains more profit','The bank is holding back cash to fund new loans.','The board revises its payout decision.',['citybank'],-1,2,'Company profit is not an automatic shareholder payment.',{citybank:-.012}],
    ['bank','Missed loan payments rise at CityBank','Investors demand higher yields on corporate debt as repayment risk rises.','Borrowers become less able to pay.',['citybank','corporate','highyield'],-1,2,'Equity and corporate credit risks may rise together.',{citybank:-.025,corporate:-.006,highyield:-.016}]
  ];
  const events=Object.freeze(Object.assign(Object.create(null),Object.fromEntries(eventRows.map(([id,title,description,cause,sectors,intensity,duration,secondary,impact])=>[id,Object.freeze({id,title,description,cause,sectors,intensity,duration,secondary,explanation:secondary,impact})]))));
  const cycles=[['Economic Growth',800,300,240,65,1],['Economic Boom',900,400,400,85,1.3],['High Inflation',1100,800,80,40,1.2],['High Interest Rates',1200,500,40,35,1.1],['Economic Slowdown',900,350,-120,35,1.1],['Recession',600,180,-300,20,1.5],['Recovery',700,250,180,60,1.1]];
  const integer=(n,min=0,max=MAX)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  const clone=x=>JSON.parse(JSON.stringify(x));
  const round=n=>Math.round(n);
  const credits=v=>{if(typeof v!=='number'&&typeof v!=='string')return null;if(typeof v==='string'&&!/^\d+(?:\.\d{1,2})?$/.test(v.trim()))return null;const n=Number(v);return Number.isFinite(n)&&n>0&&n<=MAX/100&&Math.abs(n*100-round(n*100))<1e-5?round(n*100):null;};
  const macroFor=(index,cpi=1)=>{const [name,interestBps,inflationBps,growthBps,sentiment,volatility]=cycles[index];return {index,name,interestBps,inflationBps,growthBps,sentiment,volatility,cpi};};
  const nav=(s,id)=>Math.max(1,round(s.fundBases[id]*Object.entries(byId[id].weights).reduce((n,[k,w])=>n+w*s.prices[k]/s.fundReferences[k],0)));
  const addHistory=(s,kind,assetId,amountCents=0,quantity=0,costCents=null)=>{s.history.push({tick:s.tick,kind,assetId,amountCents,quantity,...(costCents===null?{}:{costCents})});s.history=s.history.slice(-20);};
  const paid=s=>s.income.interestCents+s.income.couponCents+s.income.dividendCents;
  const principal=s=>s.deposits.reduce((n,d)=>n+d.principalCents,0);
  const basis=s=>Object.values(s.holdings).reduce((n,h)=>n+h.costCents,0);
  const reserve=s=>s.goals.reduce((n,g)=>n+g.reservedCents,0);
  const practiceContext=()=>({catalog,events,metrics,orderQuote});
  const PRICE_HISTORY_LIMIT=20;
  const orderDesk=globalThis.SaveQuestOrders?.create({catalog,metrics,orderQuote,transact});
  const reports=globalThis.SaveQuestReports;
  const lab=globalThis.SaveQuestInvestor;
  const startQuest=(raw,id)=>run(raw,s=>lab.begin(s,id,metrics(s)),false);
  const leaveQuest=raw=>run(raw,s=>lab.leave(s),false);
  const placeOrder=(raw,input)=>run(raw,s=>orderDesk?orderDesk.place(s,input):'Orders unavailable.');
  const cancelOrder=(raw,id)=>run(raw,s=>orderDesk?orderDesk.cancel(s,id):'Orders unavailable.');
  // Deterministic fictional market context, independent of the live RNG and every cash account.
  function seedPriceHistory(s,recorded){
    if(tradable.every(a=>Array.isArray(recorded[a.id])&&(recorded[a.id].length>=PRICE_HISTORY_LIMIT||recorded[a.id].some(p=>p[0]<0))))return recorded;
    const seeded={},bases={};
    for(const a of baseAssets){let hash=0;for(const c of a.id)hash=(hash*31+c.charCodeAt(0))>>>0;const anchor=s.fundReferences[a.id],amplitude=a.category==='bonds'?.009:.055;bases[a.id]=[];for(let t=-12;t<0;t++){const factor=1+t*.002+(Math.sin((t+hash%97)*.63)-Math.sin(hash%97*.63))*amplitude;bases[a.id].push([t,Math.max(1,round(anchor*factor))]);}}
    for(const a of tradable){const rows=recorded[a.id]||[],hasSeed=rows.some(p=>p[0]<0);if(hasSeed||rows.length>=PRICE_HISTORY_LIMIT){seeded[a.id]=rows.map(p=>[...p]).slice(-PRICE_HISTORY_LIMIT);continue;}const context=a.weights?Array.from({length:12},(_,i)=>[-12+i,Math.max(1,round(s.fundBases[a.id]*Object.entries(a.weights).reduce((sum,[id,w])=>sum+w*bases[id][i][1]/s.fundReferences[id],0)))]):bases[a.id];seeded[a.id]=[...context.map(p=>[...p]),...rows.map(p=>[...p])].slice(-PRICE_HISTORY_LIMIT);}
    return seeded;
  }
  function initialState(includeHistory=true,startingCredits=1000){
    const capital=credits(startingCredits);if(capital===null)throw new Error('Starting capital must be a positive credit amount.');
    const prices=Object.fromEntries(tradable.map(a=>[a.id,a.priceCents])),fundReferences=Object.fromEntries(baseAssets.map(a=>[a.id,a.priceCents]));
    const state={version:1,...(lab?{lab:{...lab.empty(),anchor:[capital,0]}}:{}),orders:{pending:[],log:[]},prototypeToolsAccess:false,tick:0,seed:207551,attempt:1,startingCents:capital,cashCents:capital,rewardsCents:0,withdrawalsCents:0,realizedCents:0,income:{interestCents:0,couponCents:0,dividendCents:0},completedModules:[],awardedModules:[],prices,previousPrices:{...prices},fundBases:Object.fromEntries(fundRows.map(r=>[r[0],2500])),fundReferences,holdings:{},deposits:[],bondIssues:Object.fromEntries(['sovereign','corporate','highyield'].map(id=>[id,{issue:1,openedTick:0,maturityTick:12,delayedUntil:0}])),nextId:1,goals:[],watch:[],history:[],news:[],activeEvents:[],portfolioHistory:[[0,capital]],priceHistory:Object.fromEntries(tradable.map(a=>[a.id,[[0,a.priceCents]]])),macro:macroFor(0),benchmarks:{cashCents:capital,depositPrincipalCents:capital,depositCashCents:0,depositOpenedTick:0,depositRateBps:800,fundQuantity:Math.floor(capital/2500),fundCashCents:capital%2500},reviewBase:{tick:0,totalCents:capital,cashCents:capital,depositCents:0,holdings:{},incomeCents:0,flowsCents:0},achievements:[],attempts:[],lastReview:null,practice:practiceEngine?practiceEngine.initial():{v:1,m:{}}};if(includeHistory)state.priceHistory=seedPriceHistory(state,state.priceHistory);return state;
  }
  // Copy only the common tape. CPI, account value, allocation and benchmarks start at entry.
  function joinMarket(raw,startingCredits=1000){
    const market=valid(raw);
    if(!market||credits(startingCredits)===null)return null;
    const s=initialState(false,startingCredits);
    for(const key of ['tick','seed','prices','previousPrices','fundReferences','fundBases','priceHistory','bondIssues','news','activeEvents'])s[key]=market[key];
    s.macro=macroFor(market.macro.index);
    const b=s.benchmarks;
    b.depositOpenedTick=s.tick;
    b.depositRateBps=s.macro.interestBps;
    b.fundQuantity=Math.floor(s.cashCents/s.prices.broad);
    b.fundCashCents=s.cashCents%s.prices.broad;
    s.portfolioHistory=[[s.tick,s.cashCents]];
    s.reviewBase=snapshot(s);
    return valid(s);
  }
  function metrics(s){
    const depositCents=principal(s),reservedCents=reserve(s),allocation={cash:s.cashCents,deposits:depositCents,bonds:0,stocks:0,funds:0},exposure={};
    let investedCents=0,unrealizedCents=0;
    for(const [id,h]of Object.entries(s.holdings)){const a=byId[id],value=h.quantity*s.prices[id];investedCents+=value;unrealizedCents+=value-h.costCents;allocation[a.category]+=value;if(a.weights){const totalFactor=Object.entries(a.weights).reduce((n,[k,w])=>n+w*s.prices[k]/s.fundReferences[k],0);for(const[k,w]of Object.entries(a.weights))exposure[k]=(exposure[k]||0)+round(value*(w*s.prices[k]/s.fundReferences[k])/totalFactor);}else exposure[id]=(exposure[id]||0)+value;}
    const totalCents=s.cashCents+depositCents+investedCents,returnCents=totalCents+s.withdrawalsCents-s.startingCents-s.rewardsCents,capital=s.startingCents+s.rewardsCents;
    const concentration=totalCents?Math.max(0,...Object.values(exposure))/totalCents:0,volatile=(allocation.stocks+allocation.funds)/Math.max(1,totalCents);
    const riskLabel=concentration>.65?'Very High Risk':concentration>.4||volatile>.75?'High Risk':volatile>.25?'Moderate Risk':'Low Risk';
    const biggest=Object.entries(exposure).sort((a,b)=>b[1]-a[1])[0];
    return {totalCents,cashCents:s.cashCents,availableCashCents:s.cashCents-reservedCents,reservedCents,investedCents,depositCents,returnCents,returnPct:capital?returnCents*100/capital:0,paidIncomeCents:paid(s),realizedCents:s.realizedCents,unrealizedCents,realValueCents:round(totalCents/s.macro.cpi),allocation,exposure,riskLabel,riskExplanation:biggest?round(biggest[1]/Math.max(1,totalCents)*100)+'% of your total value depends on '+byId[biggest[0]].name+', including overlap inside funds.':'Cash and deposits reduce market exposure, but inflation reduces buying power.',canRestart:totalCents<=Math.floor(s.startingCents*.2)&&totalCents+s.withdrawalsCents<=Math.floor(s.startingCents*.2),benchmarks:s.benchmarks.unavailable?{unavailable:true}:{cashCents:Math.max(0,s.benchmarks.cashCents),depositCents:Math.max(0,s.benchmarks.depositPrincipalCents+s.benchmarks.depositCashCents),fundCents:Math.max(0,s.benchmarks.fundQuantity*s.prices.broad+s.benchmarks.fundCashCents),cashShortfallCents:Math.max(0,-s.benchmarks.cashCents),depositShortfallCents:Math.max(0,-s.benchmarks.depositPrincipalCents-s.benchmarks.depositCashCents),fundShortfallCents:Math.max(0,-s.benchmarks.fundQuantity*s.prices.broad-s.benchmarks.fundCashCents)}};
  }
  // Large saves can share one timestamp axis without dropping any quotes.
  function compactHistory(world){
    const history=world.priceHistory,months=history[tradable[0].id].map(row=>row[0]),values={};
    for(const {id} of tradable){
      const rows=history[id];
      if(rows.length!==months.length||rows.some(([tick],i)=>tick!==months[i]))return world;
      values[id]=rows.map(row=>row[1]);
    }
    return {...world,priceHistory:{months,values}};
  }
  function valid(raw){
    if(!raw||raw.version!==1||!integer(raw.tick)||!integer(raw.seed,1,4294967295)||!integer(raw.attempt,1)||!integer(raw.startingCents,1)||!integer(raw.cashCents)||!integer(raw.rewardsCents)||!integer(raw.withdrawalsCents)||!integer(raw.realizedCents,-MAX,MAX)||!integer(raw.nextId,1))return null;
    const s=initialState(false);if(Object.hasOwn(raw,'prototypeToolsAccess')){if(typeof raw.prototypeToolsAccess!=='boolean')return null;s.prototypeToolsAccess=raw.prototypeToolsAccess;}
    for(const k of ['tick','seed','attempt','startingCents','cashCents','rewardsCents','withdrawalsCents','realizedCents','nextId'])s[k]=raw[k];
    if(!raw.income||!Object.keys(s.income).every(k=>integer(raw.income[k])))return null;s.income=Object.fromEntries(Object.keys(s.income).map(k=>[k,raw.income[k]]));
    for(const k of ['completedModules','awardedModules']){if(!Array.isArray(raw[k])||raw[k].length>5||raw[k].some(x=>!moduleIds.includes(x))||new Set(raw[k]).size!==raw[k].length)return null;s[k]=[...raw[k]];}
    if(s.awardedModules.some(id=>!s.completedModules.includes(id)))return null;
    s.practice=practiceEngine?practiceEngine.restore(raw.practice,s.completedModules):{v:1,m:{}};
    for(const name of ['prices','previousPrices','fundReferences','fundBases']){const allowed=name==='fundReferences'?baseAssets.map(a=>a.id):name==='fundBases'?fundRows.map(r=>r[0]):tradable.map(a=>a.id);if(!raw[name]||!allowed.every(id=>integer(raw[name][id],1,100000000)))return null;s[name]=Object.fromEntries(allowed.map(id=>[id,raw[name][id]]));}
    for(const id of fundRows.map(r=>r[0]))if(nav(s,id)!==s.prices[id])return null;
    if(!raw.holdings||typeof raw.holdings!=='object'||Array.isArray(raw.holdings)||Object.keys(raw.holdings).length>18)return null;s.holdings={};
    for(const[id,h]of Object.entries(raw.holdings)){if(!byId[id]||!['stocks','bonds','funds'].includes(byId[id].category)||!h||!integer(h.quantity,1,1000000)||!integer(h.costCents,h.quantity*10)||!integer(h.dividendsCents)||!integer(h.couponsCents))return null;s.holdings[id]={quantity:h.quantity,costCents:h.costCents,dividendsCents:h.dividendsCents,couponsCents:h.couponsCents};}
    if(!Array.isArray(raw.deposits)||raw.deposits.length>10)return null;s.deposits=[];const seen=new Set();
    for(const d of raw.deposits){if(!d||!integer(d.id,1,s.nextId-1)||seen.has(d.id)||!['short','standard','long'].includes(d.offerId)||!integer(d.principalCents,1)||!integer(d.rateBps,0,5000)||!integer(d.openedTick,0,s.tick)||d.maturityTick!==d.openedTick+byId[d.offerId].termTicks||d.maturityTick<=s.tick)return null;seen.add(d.id);s.deposits.push({id:d.id,offerId:d.offerId,principalCents:d.principalCents,rateBps:d.rateBps,openedTick:d.openedTick,maturityTick:d.maturityTick});}
    if(!raw.bondIssues)return null;s.bondIssues={};for(const id of ['sovereign','corporate','highyield']){const b=raw.bondIssues[id];if(!b||!integer(b.issue,1)||!integer(b.openedTick,0,s.tick)||b.maturityTick!==b.openedTick+12||!integer(b.delayedUntil,0,s.tick+2)||(!b.delayedUntil&&b.maturityTick<=s.tick)||(b.delayedUntil&&b.delayedUntil<=s.tick))return null;if(b.legacyCouponCents!==undefined&&(id!=='corporate'||b.legacyCouponCents!==800))return null;if(b.couponBps!==undefined&&(!integer(b.couponBps,1,10000)||b.legacyCouponCents))return null;s.bondIssues[id]={issue:b.issue,openedTick:b.openedTick,maturityTick:b.maturityTick,delayedUntil:b.delayedUntil,...(b.couponBps?{couponBps:b.couponBps}:{}),...(b.legacyCouponCents===800?{legacyCouponCents:800}:{})};}
    if(!Array.isArray(raw.goals)||raw.goals.length>5)return null;s.goals=[];for(const g of raw.goals){if(!g||!integer(g.id,1,s.nextId-1)||seen.has(g.id)||typeof g.name!=='string'||!g.name.trim()||g.name.length>48||!integer(g.targetCents,1)||!integer(g.deadlineTick,0)||!integer(g.reservedCents,0,g.targetCents)||typeof g.spent!=='boolean'||(g.spent&&g.reservedCents!==0))return null;seen.add(g.id);s.goals.push({id:g.id,name:g.name,targetCents:g.targetCents,deadlineTick:g.deadlineTick,reservedCents:g.reservedCents,spent:g.spent});}if(reserve(s)>s.cashCents)return null;
    if(!Array.isArray(raw.watch)||raw.watch.length>18||raw.watch.some(id=>!byId[id]||byId[id].future)||new Set(raw.watch).size!==raw.watch.length)return null;s.watch=[...raw.watch];
    if(!raw.macro||!integer(raw.macro.index,0,6)||!Number.isFinite(raw.macro.cpi)||raw.macro.cpi<1||raw.macro.cpi>1000000)return null;s.macro=macroFor(raw.macro.index,raw.macro.cpi);
    if(!raw.benchmarks)return null;s.benchmarks={};for(const k of ['cashCents','depositPrincipalCents','depositCashCents','fundCashCents']){if(!integer(raw.benchmarks[k],-MAX,MAX))return null;s.benchmarks[k]=raw.benchmarks[k];}if(raw.benchmarks.unavailable!==undefined&&typeof raw.benchmarks.unavailable!=='boolean')return null;if(raw.benchmarks.unavailable===true)s.benchmarks.unavailable=true;for(const[k,min,max]of [['fundQuantity',0,1000000000],['depositOpenedTick',0,s.tick],['depositRateBps',0,5000]]){if(!integer(raw.benchmarks[k],min,max))return null;s.benchmarks[k]=raw.benchmarks[k];}
    if(!Array.isArray(raw.history)||raw.history.length>20)return null;s.history=[];for(const h of raw.history){if(!h||!integer(h.tick,0,s.tick)||!['buy','sell','deposit-open','deposit-close','deposit-maturity','interest','coupon','dividend','principal','payment-delay','default','reward','goal-spend','restart','migration'].includes(h.kind)||typeof h.assetId!=='string'||h.assetId.length>30||!integer(h.amountCents,-MAX,MAX)||!integer(h.quantity,0,1000000)||h.costCents!==undefined&&!integer(h.costCents))return null;if(h.etfAsk!==undefined&&(!integer(h.etfAsk,1,100000000)||h.kind!=='buy'))return null;s.history.push({tick:h.tick,kind:h.kind,assetId:h.assetId,amountCents:h.amountCents,quantity:h.quantity,...(h.etfAsk?{etfAsk:h.etfAsk}:{}),...(h.costCents===undefined?{}:{costCents:h.costCents})});}
    for(const k of ['news','activeEvents']){if(!Array.isArray(raw[k])||raw[k].length>(k==='news'?8:3))return null;s[k]=[];for(const n of raw[k]){if(!n||!events[n.eventId]||!integer(n.tick,0,s.tick))return null;if(k==='activeEvents'&&!integer(n.untilTick,s.tick,s.tick+6))return null;s[k].push(k==='news'?{tick:n.tick,eventId:n.eventId}:{tick:n.tick,eventId:n.eventId,untilTick:n.untilTick});}}
    if(!Array.isArray(raw.portfolioHistory)||raw.portfolioHistory.length>30)return null;s.portfolioHistory=[];for(const row of raw.portfolioHistory){if(!Array.isArray(row)||row.length!==2||!integer(row[0],0,s.tick)||!integer(row[1]))return null;s.portfolioHistory.push([...row]);}
    if(!raw.priceHistory)return null;s.priceHistory={};for(const a of tradable){let rows=raw.priceHistory[a.id];
      if(raw.priceHistory.months!==undefined){
        const {months,values}=raw.priceHistory,series=values?.[a.id];
        if(!Array.isArray(months)||months.length>PRICE_HISTORY_LIMIT||!Array.isArray(series)||series.length!==months.length)return null;
        rows=months.map((tick,i)=>[tick,series[i]]);
      }
      if(!Array.isArray(rows)||rows.length>PRICE_HISTORY_LIMIT||!rows.length)return null;s.priceHistory[a.id]=[];let previous=-13;for(const row of rows){if(!Array.isArray(row)||row.length!==2||!integer(row[0],-12,s.tick)||row[0]<=previous||!integer(row[1],1,100000000))return null;s.priceHistory[a.id].push([...row]);previous=row[0];}if(rows[rows.length-1][1]!==s.prices[a.id])return null;}s.priceHistory=seedPriceHistory(s,s.priceHistory);
    if(!raw.reviewBase||!integer(raw.reviewBase.tick,0,s.tick)||!integer(raw.reviewBase.totalCents)||!integer(raw.reviewBase.cashCents)||!integer(raw.reviewBase.depositCents)||!integer(raw.reviewBase.incomeCents)||!integer(raw.reviewBase.flowsCents,-MAX,MAX)||!raw.reviewBase.holdings||Object.keys(raw.reviewBase.holdings).some(id=>!byId[id]||!integer(raw.reviewBase.holdings[id],0,1000000)))return null;s.reviewBase={tick:raw.reviewBase.tick,totalCents:raw.reviewBase.totalCents,cashCents:raw.reviewBase.cashCents,depositCents:raw.reviewBase.depositCents,incomeCents:raw.reviewBase.incomeCents,flowsCents:raw.reviewBase.flowsCents,holdings:{...raw.reviewBase.holdings}};
    if(!Array.isArray(raw.achievements)||raw.achievements.length>10||raw.achievements.some(x=>!['first-investment','reserve','diversified','passive-income','goal','recovery'].includes(x)))return null;s.achievements=[...new Set(raw.achievements)];
    if(!Array.isArray(raw.attempts)||raw.attempts.length>5)return null;s.attempts=[];for(const a of raw.attempts){if(!a||!integer(a.attempt,1)||!integer(a.tick)||!integer(a.totalCents)||!integer(a.returnCents,-MAX,MAX))return null;s.attempts.push({attempt:a.attempt,tick:a.tick,totalCents:a.totalCents,returnCents:a.returnCents});}
    if(raw.lastReview!==null){const r=raw.lastReview;if(!r||!integer(r.fromTick,0,s.tick)||!integer(r.toTick,r.fromTick,s.tick)||!['whatHappened','whatWorked','risk','whatIf','next'].every(k=>typeof r[k]==='string'&&r[k].length<=2000)||!moduleIds.includes(r.nextModuleId))return null;s.lastReview={fromTick:r.fromTick,toTick:r.toTick,whatHappened:r.whatHappened,whatWorked:r.whatWorked,risk:r.risk,whatIf:r.whatIf,next:r.next,nextModuleId:r.nextModuleId};if(r.snapshot!==undefined){const p=r.snapshot;if(!p||!integer(p.totalCents)||!integer(p.changeCents,-MAX,MAX)||!integer(p.incomeCents)||!integer(p.marketChangeCents,-MAX,MAX)||!p.benchmarks||p.benchmarks.unavailable!==undefined&&typeof p.benchmarks.unavailable!=='boolean'||p.benchmarks.unavailable!==true&&!['cashCents','depositCents','fundCents','cashShortfallCents','depositShortfallCents','fundShortfallCents'].every(k=>integer(p.benchmarks[k])))return null;s.lastReview.snapshot={totalCents:p.totalCents,changeCents:p.changeCents,incomeCents:p.incomeCents,marketChangeCents:p.marketChangeCents,benchmarks:p.benchmarks.unavailable===true?{unavailable:true}:Object.fromEntries(['cashCents','depositCents','fundCents','cashShortfallCents','depositShortfallCents','fundShortfallCents'].map(k=>[k,p.benchmarks[k]]))};}}
    if(lab){s.lab=lab.restore(raw.lab,s);if(!s.lab)return null;}
    if(orderDesk){s.orders=orderDesk.restore(raw.orders,s);if(!s.orders)return null;}
    if(s.cashCents+principal(s)+basis(s)!==s.startingCents+s.rewardsCents-s.withdrawalsCents+s.realizedCents+paid(s))return null;
    return s;
  }
  const restore=raw=>valid(raw)||initialState();
  const fail=(raw,error)=>({state:valid(raw)||initialState(),error});
  function updateChallenges(s){const m=metrics(s);const earn=id=>{if(!s.achievements.includes(id))s.achievements.push(id);};if(Object.keys(s.holdings).length||s.deposits.length)earn('first-investment');if(reserve(s)>=5000)earn('reserve');if(['stocks','bonds','funds','deposits'].filter(k=>m.allocation[k]>0).length>=3)earn('diversified');if(paid(s)>0)earn('passive-income');}
  function run(raw,fn,checkChallenges=true,event=null){const s=valid(raw);if(!s)return fail(raw,'The saved simulation is invalid.');const before=practiceEngine&&event?clone(s):null;const error=fn(s);if(error)return fail(raw,error);if(before)s.practice=practiceEngine.observe(s.practice,before,s,event,practiceContext());if(checkChallenges)updateChallenges(s);if(!valid(s))return fail(raw,'The simulation could not reconcile this operation.');return {state:s,error:null};}
  function benchmarkFits(b,s){return ['cashCents','depositPrincipalCents','depositCashCents','fundCashCents'].every(k=>integer(b[k],-MAX,MAX))&&integer(b.fundQuantity,0,1000000000)&&integer(b.depositPrincipalCents+b.depositCashCents,-MAX,MAX)&&integer(b.fundQuantity*s.prices.broad+b.fundCashCents,-MAX,MAX);}
  function benchmarkFlow(s,amount){const b=s.benchmarks;if(b.unavailable)return;const next={...b};next.cashCents+=amount;next.depositCashCents+=amount;if(next.depositCashCents<0){const need=-next.depositCashCents,used=Math.min(next.depositPrincipalCents,need);next.depositPrincipalCents-=used;next.depositCashCents+=used;}next.fundCashCents+=amount;if(next.fundCashCents<0){const q=Math.min(next.fundQuantity,Math.ceil(-next.fundCashCents/s.prices.broad));next.fundQuantity-=q;next.fundCashCents+=q*s.prices.broad;}const q=Math.max(0,Math.floor(next.fundCashCents/s.prices.broad));next.fundQuantity+=q;next.fundCashCents-=q*s.prices.broad;if(benchmarkFits(next,s))s.benchmarks=next;else b.unavailable=true;}
  // Two-sided quotes use a half-spread in basis points. The mark stays at mid.
  function orderQuote(s,assetId){
    const a=byId[assetId];
    if(!a||!Object.hasOwn(s.prices,assetId))return null;
    const midCents=s.prices[assetId];
    const halfBps=a.category==='funds'?4:a.category==='stocks'?(a.volatility>=400?10:6):assetId==='sovereign'?3:assetId==='corporate'?8:20;
    const half=Math.max(1,round(midCents*halfBps*s.macro.volatility/10000));
    return {bidCents:Math.max(1,midCents-half),askCents:midCents+half,midCents};
  }
  function transact(raw,o={}){return run(raw,s=>{const a=byId[o.assetId];if(!a||a.future||!['stocks','bonds','funds'].includes(a.category))return 'This instrument is a future preview or is not tradable.';if(!s.prototypeToolsAccess&&!s.completedModules.includes(a.moduleId))return 'Complete the '+a.moduleId+' module to unlock this instrument.';if(!['buy','sell'].includes(o.kind)||!integer(o.quantity,1,1000000))return 'Choose a positive whole quantity.';if(o.quoted!==undefined&&typeof o.quoted!=='boolean')return 'Invalid quote type.';
    const quote=orderQuote(s,a.id);
    const unitPrice=o.quoted?(o.kind==='buy'?quote.askCents:quote.bidCents):quote.midCents;
    if(o.expectedTick!==s.tick||o.expectedPriceCents!==unitPrice)return 'Quote changed. Review the new price before confirming.';if(a.category==='bonds'&&s.bondIssues[a.id].delayedUntil&&o.kind==='buy')return 'This issue is awaiting delayed payment. New purchases are closed.';const amount=o.quantity*unitPrice;if(!integer(amount,1))return 'This transaction exceeds the simulation limit.';const h=s.holdings[a.id]||{quantity:0,costCents:0,dividendsCents:0,couponsCents:0};if(o.kind==='buy'){if(amount>s.cashCents-reserve(s))return 'Not enough available cash. Money reserved for goals is unavailable for trading.';s.cashCents-=amount;h.quantity+=o.quantity;h.costCents+=amount;s.holdings[a.id]=h;}else{if(o.quantity>h.quantity)return 'You cannot sell more than you hold.';const cost=o.quantity===h.quantity?h.costCents:round(h.costCents*o.quantity/h.quantity);s.cashCents+=amount;s.realizedCents+=amount-cost;h.quantity-=o.quantity;h.costCents-=cost;if(!h.quantity)delete s.holdings[a.id];else s.holdings[a.id]=h;}addHistory(s,o.kind,a.id,amount,o.quantity);if(o.kind==='buy'&&a.category!=='bonds'&&a.id!=='broad')s.history.at(-1).etfAsk=orderQuote(s,'broad').askCents;},true,{type:'trade',assetId:o.assetId,kind:o.kind,quantity:o.quantity});}
  function openDeposit(raw,o={}){return run(raw,s=>{const a=byId[o.offerId],amount=credits(o.amount);if(!s.prototypeToolsAccess&&!s.completedModules.includes('bank'))return 'Complete Bank & Savings to open a deposit.';if(!a||a.category!=='deposits'||amount===null)return 'Choose a deposit and a positive amount with at most two decimals.';if(s.deposits.length>=10)return 'Close a deposit before opening another; at most ten can be active.';if(amount>s.cashCents-reserve(s))return 'Not enough available cash after goal reserves.';const d={id:s.nextId++,offerId:a.id,principalCents:amount,rateBps:Math.max(0,a.rateBps+s.macro.interestBps-800),openedTick:s.tick,maturityTick:s.tick+a.termTicks};s.cashCents-=amount;s.deposits.push(d);addHistory(s,'deposit-open',a.id,amount);},true,{type:'deposit'});}
  function closeDeposit(raw,id){return run(raw,s=>{const index=s.deposits.findIndex(d=>d.id===id);if(index<0)return 'This deposit is already closed.';const d=s.deposits[index];s.deposits.splice(index,1);s.cashCents+=d.principalCents;addHistory(s,'deposit-close',d.offerId,d.principalCents);});}
  function addGoal(raw,o={}){return run(raw,s=>{if(!s.prototypeToolsAccess&&!s.completedModules.includes('money'))return 'Complete My Money to create savings goals.';const target=credits(o.target);if(typeof o.name!=='string'||!o.name.trim()||o.name.trim().length>48||target===null||!integer(o.deadlineTicks,1,100000)||s.goals.length>=5)return 'Use a name up to 48 characters, a positive target and a future tick deadline. At most five goals are available.';s.goals.push({id:s.nextId++,name:o.name.trim(),targetCents:target,deadlineTick:s.tick+o.deadlineTicks,reservedCents:0,spent:false});});}
  function reserveGoal(raw,id,amount){return run(raw,s=>{const g=s.goals.find(g=>g.id===id),value=((typeof amount==='number'&&amount===0)||(typeof amount==='string'&&/^0(?:\.0{1,2})?$/.test(amount.trim())))?0:credits(amount);if(!g||g.spent||value===null||value>g.targetCents)return 'Choose an active goal and a reserve between zero and its target.';if(value>s.cashCents-reserve(s)+g.reservedCents)return 'Not enough cash to reserve this amount.';g.reservedCents=value;},true,{type:'reserve',id});}
  function spendGoal(raw,id){return run(raw,s=>{const g=s.goals.find(g=>g.id===id);if(!g||g.spent)return 'This goal is unavailable or already spent.';if(g.targetCents>s.cashCents-reserve(s)+g.reservedCents)return 'Not enough accessible cash for this purchase.';s.cashCents-=g.targetCents;s.withdrawalsCents+=g.targetCents;g.spent=true;g.reservedCents=0;benchmarkFlow(s,-g.targetCents);if(!s.achievements.includes('goal'))s.achievements.push('goal');addHistory(s,'goal-spend','goal',g.targetCents);});}
  function setWatch(raw,id,on){return run(raw,s=>{if(!byId[id]||byId[id].future||!tradable.some(a=>a.id===id))return 'Choose a currently simulated instrument.';const exists=s.watch.includes(id),wanted=typeof on==='boolean'?on:!exists;s.watch=s.watch.filter(x=>x!==id);if(wanted)s.watch.push(id);else orderDesk?.unwatch(s,id);});}
  function setPrototypeToolsAccess(raw,on){return run(raw,s=>{if(typeof on!=='boolean')return 'Prototype tool access must be enabled or disabled with a boolean.';s.prototypeToolsAccess=on;},false);}
  function awardModule(raw,id){return run(raw,s=>{if(!moduleIds.includes(id))return 'Only a completed main module can receive this learning reward.';if(!s.completedModules.includes(id))s.completedModules.push(id);if(s.awardedModules.includes(id))return;s.awardedModules.push(id);s.cashCents+=2000;s.rewardsCents+=2000;benchmarkFlow(s,2000);addHistory(s,'reward',id,2000);});}
  function random(s){let x=s.seed;x^=x<<13;x^=x>>>17;x^=x<<5;s.seed=x>>>0||1;return s.seed/4294967296;}
  function snapshot(s){const m=metrics(s);return {tick:s.tick,totalCents:m.totalCents,cashCents:s.cashCents,depositCents:m.depositCents,holdings:Object.fromEntries(Object.entries(s.holdings).map(([id,h])=>[id,h.quantity])),incomeCents:paid(s),flowsCents:s.rewardsCents-s.withdrawalsCents};}
  // Monetary policy and business news share one seeded stream. A portfolio never consumes a draw.
  const industries={
    Technology:['pixel','nova','chip'],
    Transport:['cloudline','route'],
    Energy:['terra','green'],
    Defensive:['fresh','med'],
    Financials:['citybank']
  };
  const stockIndustry=Object.fromEntries(Object.entries(industries).flatMap(([group,ids])=>ids.map(id=>[id,group])));
  const transitions=[[1,1,2,4],[0,2,2,3],[3,3,4,0],[4,4,5,0],[5,6,0,3],[6,6,4,0],[0,0,1,4]];
  const businessNews=['fuel','chips','hype','recovery','dividend','bank','ai','pixel-report'];
  function nextPolicyTick(s){return s.tick+3-s.tick%3;}
  function economicNews(s,legacy){
    s.activeEvents=s.activeEvents.filter(e=>e.untilTick>=s.tick);
    let id=null;
    if(s.tick%3===0){
      const prior=s.macro.interestBps,choices=transitions[s.macro.index];
      s.macro=macroFor(choices[Math.floor(random(s)*choices.length)],s.macro.cpi);
      id=s.macro.interestBps>prior?'rates':s.macro.interestBps<prior?'easing':'hold';
    }else if(s.tick%2===1){
      const options=businessNews.filter(eventId=>!s.news.slice(-3).some(e=>e.eventId===eventId));
      id=options[Math.floor(random(s)*options.length)];
      if(!legacy&&id==='pixel-report'&&s.tick!==5)id=options.find(id=>id!=='pixel-report');
    }
    s.macro.cpi=Math.min(1000000,s.macro.cpi*(1+s.macro.inflationBps/120000));
    if(!id)return;
    const story={tick:s.tick,eventId:id};
    s.news.push(story);if(s.news.length>8)s.news.shift();
    s.activeEvents.push({...story,untilTick:s.tick+events[id].duration-1});
    if(s.activeEvents.length>3)s.activeEvents.shift();
  }
  function stockPrices(s,legacy){
    const surprise=()=>2*random(s)-1,macro=s.macro,vol=macro.volatility;
    const economy=surprise()*.019*vol+macro.growthBps/120000+(macro.sentiment-50)/6500;
    const sectors={};
    for(const group in industries)sectors[group]=surprise()*.016*vol;
    const payouts={};
    for(const [id]of stockRows){
      const a=byId[id],beta=a.volatility/350;
      let move=beta*(economy+sectors[stockIndustry[id]])+surprise()*a.volatility/12000*vol;
      // Weak reversion keeps simulated quotes tradable in very long, accelerated sessions.
      move-=.012*Math.log(s.previousPrices[id]/a.priceCents);
      for(const event of s.activeEvents){
        const impact=events[event.eventId].impact[id]||0;
        move+=impact*(event.tick===s.tick?1:.18);
      }
      if(!legacy&&reports&&s.tick>=6)move+=reports.impact(s,id);
      const gross=Math.max(50,Math.min(1000000,round(s.previousPrices[id]*(1+move))));
      // A distribution comes out of the quote for every investor, including non-holders.
      const quarterly=s.tick%3===0&&id!=='nova'&&!(id==='pixel'&&s.tick<=5)&&!(id==='citybank'&&s.activeEvents.some(e=>e.eventId==='dividend'));
      const dividend=reports?reports.dividendCents(s,id,gross):quarterly?round(gross*(['fresh','med','terra'].includes(id) ? .006 : .0025)):0;
      s.prices[id]=gross-dividend;
      if(dividend){payouts[id]=dividend;payDividend(s,id,dividend);}
    }
    return payouts;
  }
  function payDividend(s,id,perUnit){
    const h=s.holdings[id];
    if(!h||!perUnit)return;
    const amount=h.quantity*perUnit;
    s.cashCents+=amount;s.income.dividendCents+=amount;h.dividendsCents+=amount;
    addHistory(s,'dividend',id,amount,h.quantity);
  }
  function yieldBps(s,id){
    const riskPremium=id==='sovereign'?0:id==='corporate'?200:800;
    const stress=Math.max(0,50-s.macro.sentiment)/65;
    const lendingShock=s.activeEvents.some(e=>e.eventId==='bank') ? .55 : 0;
    return s.macro.interestBps-200+4*round(riskPremium*(1+stress+lendingShock)/4);
  }
  function couponPerBond(s,id){
    const a=byId[id];
    return s.bondIssues[id].legacyCouponCents||round(a.faceCents*(s.bondIssues[id].couponBps||a.couponBps)/40000);
  }
  // Dirty price: PV of every remaining coupon and principal. Quarterly nominal compounding.
  function bondValue(s,id,yieldBps){
    const issue=s.bondIssues[id],months=(issue.delayedUntil||issue.maturityTick)-s.tick;
    const discount=1+yieldBps/40000,coupon=couponPerBond(s,id);
    let value=(byId[id].faceCents+coupon)/Math.pow(discount,months/3);
    if(!issue.legacyCouponCents&&!issue.delayedUntil)for(let t=months-3;t>0;t-=3)value+=coupon/Math.pow(discount,t/3);
    return value;
  }
  function quotedYieldPct(s,id){
    const y=yieldBps(s,id);
    if(round(bondValue(s,id,y))===s.prices[id])return y/100;
    // An imported issue can retain a pre-upgrade quote. Invert its remaining cash flows.
    let low=-39000,high=200000;
    if(bondValue(s,id,low)<s.prices[id]||bondValue(s,id,high)>s.prices[id])return null;
    for(let i=0;i<36;i++){
      const mid=(low+high)/2;
      if(bondValue(s,id,mid)>s.prices[id])low=mid;else high=mid;
    }
    return (low+high)/200;
  }
  function quoteContext(s,assetId){
    const a=byId[assetId];
    if(!a||a.future)return null;
    const context={driver:'',eventId:null,sector:a.sector,sectorChangePct:null,yieldPct:null,monthsLeft:null,nextPaymentMonths:null,paymentCents:null};
    const story=[...s.activeEvents].reverse().map(e=>events[e.eventId]).find(e=>e.sectors.includes(assetId)||a.weights&&e.sectors.some(id=>a.weights[id]));
    if(story)context.eventId=story.id;
    if(a.category==='deposits'){
      context.monthsLeft=context.nextPaymentMonths=a.termTicks;
      context.yieldPct=Math.max(0,a.rateBps+s.macro.interestBps-800)/100;
      context.driver='New offers follow the policy rate. Your existing deposits keep their opening rate.';
    }else if(a.category==='bonds'){
      const issue=s.bondIssues[assetId],delay=issue.delayedUntil;
      context.monthsLeft=(delay||issue.maturityTick)-s.tick;
      context.nextPaymentMonths=delay||issue.legacyCouponCents?context.monthsLeft:(context.monthsLeft-1)%3+1;
      context.paymentCents=couponPerBond(s,assetId)+(context.nextPaymentMonths===context.monthsLeft?a.faceCents:0);
      if(!delay)context.yieldPct=quotedYieldPct(s,assetId);
      context.driver=delay?'The issuer missed maturity. Payment is pending.':issue.openedTick===s.tick&&s.tick>0?'A new issue starts at face value with a coupon set at current rates.':s.tick===0?'Yield assumes all coupons and principal are paid on time.':s.tick%3===0&&!issue.legacyCouponCents&&issue.openedTick%3===0?'The coupon left the price this month. Future payments are discounted at current yields.':assetId==='sovereign'?'The price includes accrued interest. Higher yields reduce the value of remaining payments.':'The price reflects current rates, accrued interest and the risk of missed payments.';
    }else if(a.category==='stocks'){
      const group=stockIndustry[assetId],peers=industries[group];
      context.sector=group;
      context.sectorChangePct=peers.length<2?null:100*peers.reduce((sum,id)=>sum+(s.prices[id]/s.previousPrices[id]-1),0)/peers.length;
      context.driver=story?story.description:s.tick===0?'Prices reflect the market, sector demand and company news.':s.tick%3===0&&assetId!=='nova'&&!(assetId==='pixel'&&s.tick<=5)?'The share price adjusts when the company pays a dividend.':peers.length>1?'The sector change is the average monthly move of its companies.':'The share price reflects both market and company risk.';
    }else if(a.weights){
      const ids=Object.keys(a.weights);
      const contribution=id=>a.weights[id]*(s.prices[id]-s.previousPrices[id])/s.fundReferences[id];
      const leader=ids.sort((x,y)=>Math.abs(contribution(y))-Math.abs(contribution(x)))[0];
      const movement=contribution(leader);
      context.driver=movement?byId[leader].name+' had the largest '+(movement>0?'upward':'downward')+' impact on this month’s price.':'The price tracks the fund’s holdings. Cash distributions are paid separately.';
    }
    return context;
  }
  function bondPrices(s,payouts){
    // Draws are unconditional. Buying or selling an issue must never change its fate.
    const delay=random(s),loss=random(s),stress=Math.max(0,50-s.macro.sentiment)/100;
    for(const id of ['sovereign','corporate','highyield']){
      const issue=s.bondIssues[id],h=s.holdings[id];
      if(issue.delayedUntil&&s.tick>=issue.delayedUntil){
        payouts[id]=couponPerBond(s,id);
        settleBond(s,id,1);rollBond(s,id);
      }else if(s.tick===issue.maturityTick){
        if(id==='corporate'&&delay<.1+stress){
          issue.delayedUntil=s.tick+2;
          if(h)addHistory(s,'payment-delay',id,0,h.quantity);
        }else if(id==='highyield'&&loss<.08+stress){
          settleBond(s,id,.4);rollBond(s,id);
        }else{
          payouts[id]=couponPerBond(s,id);
          if(h)coupon(s,id);
          settleBond(s,id,1);rollBond(s,id);
        }
      }else if(!issue.delayedUntil&&!issue.legacyCouponCents&&(s.tick-issue.openedTick)%3===0){
        payouts[id]=couponPerBond(s,id);
        if(h)coupon(s,id);
      }
      const y=yieldBps(s,id);
      s.prices[id]=round(bondValue(s,id,y));
    }
  }
  function fundPrices(s,payouts){
    for(const[id,,weights]of fundRows){
      s.prices[id]=nav(s,id);
      if(s.tick%3!==0&&!payouts.corporate)continue;
      let perUnit=0;
      for(const underlying in weights)perUnit+=weights[underlying]*(payouts[underlying]||0)/s.fundReferences[underlying];
      const distribution=round(s.fundBases[id]*perUnit);
      payDividend(s,id,distribution);
      const b=s.benchmarks;
      if(id==='broad')lab?.distribute(s,distribution);
      if(id==='broad'&&!b.unavailable)b.fundCashCents+=distribution*b.fundQuantity;
    }
  }
  function advance(raw){return advanceMonths(raw,1);}
  // The server replays already observed v16 prices up to the common upgrade month.
  function advanceMonths(raw,months,legacyUntil=-1){
    if(!integer(months,0,1000000))return fail(raw,'Invalid number of months.');
    return run(raw,s=>{
      for(let i=0;i<months;i++){
        advanceOne(s,s.tick<legacyUntil);
        if(!integer(s.cashCents))return 'The simulation reached its cash limit.';
        // Preserve milestones observed mid-batch, including holdings paid off at maturity.
        updateChallenges(s);
      }
    },false);
  }
  function advanceOne(s,legacy){
    if(lab&&!s.lab.anchor)lab.mark(s,metrics(s),true);
    if(s.tick%5===0)s.reviewBase=snapshot(s);s.tick++;s.previousPrices={...s.prices};
    economicNews(s,legacy);
    const payouts=stockPrices(s,legacy);
    bondPrices(s,payouts);
    fundPrices(s,payouts);
    for(const d of [...s.deposits])if(d.maturityTick<=s.tick){const interest=round(d.principalCents*d.rateBps*(d.maturityTick-d.openedTick)/120000);s.cashCents+=d.principalCents+interest;s.income.interestCents+=interest;s.deposits=s.deposits.filter(x=>x.id!==d.id);addHistory(s,'deposit-maturity',d.offerId,d.principalCents);addHistory(s,'interest',d.offerId,interest);}
    const b=s.benchmarks;if(!b.unavailable){if(s.tick-b.depositOpenedTick>=3){const interest=round(b.depositPrincipalCents*b.depositRateBps/40000),combined=b.depositPrincipalCents+interest+b.depositCashCents;if(!integer(combined,-MAX,MAX))b.unavailable=true;else{b.depositPrincipalCents=Math.max(0,combined);b.depositCashCents=Math.min(0,combined);b.depositOpenedTick=s.tick;b.depositRateBps=Math.max(0,800+s.macro.interestBps-800);}}if(!benchmarkFits(b,s))b.unavailable=true;}
    for(const a of tradable){s.priceHistory[a.id].push([s.tick,s.prices[a.id]]);s.priceHistory[a.id]=s.priceHistory[a.id].slice(-PRICE_HISTORY_LIMIT);}
    if(s.orders?.pending.length)orderDesk?.settle(s);
    const valuation=metrics(s);
    if(lab)lab.mark(s,valuation);
    s.portfolioHistory.push([s.tick,valuation.totalCents]);s.portfolioHistory=s.portfolioHistory.slice(-30);if(s.tick%5===0)s.lastReview=buildReview(s);
  }
  function coupon(s,id){const h=s.holdings[id];if(!h)return;const amount=h.quantity*couponPerBond(s,id);s.cashCents+=amount;s.income.couponCents+=amount;h.couponsCents+=amount;addHistory(s,'coupon',id,amount,h.quantity);}
  function settleBond(s,id,recovery){const h=s.holdings[id];if(!h)return;if(recovery===1&&s.bondIssues[id].delayedUntil)coupon(s,id);const amount=round(h.quantity*10000*recovery);s.cashCents+=amount;s.realizedCents+=amount-h.costCents;addHistory(s,recovery===1?'principal':'default',id,amount,h.quantity,h.costCents);delete s.holdings[id];}
  function rollBond(s,id){const old=s.bondIssues[id];s.bondIssues[id]={issue:old.issue+1,openedTick:s.tick,maturityTick:s.tick+12,delayedUntil:0,couponBps:yieldBps(s,id)};s.prices[id]=10000;}
  function review(s){return s.lastReview&&s.lastReview.snapshot?clone(s.lastReview):buildReview(s);}
  function buildReview(s){
    const m=metrics(s),b=s.reviewBase,flows=s.rewardsCents-s.withdrawalsCents-b.flowsCents,change=m.totalCents-b.totalCents-flows,income=paid(s)-b.incomeCents,marketChange=change-income,goal=s.goals.filter(g=>!g.spent).sort((a,b)=>a.deadlineTick-b.deadlineTick)[0],available=goal?m.availableCashCents+goal.reservedCents:m.availableCashCents,short=goal?Math.max(0,goal.targetCents-available):0;
    const amount=n=>(Math.abs(n)/100).toFixed(2),source=marketChange===0?'Prices and bond settlements made no change to value.':('Prices and bond settlements '+(marketChange<0?'reduced':'added to')+' value by '+amount(marketChange)+' credits.');
    const next=goal?(short?'Keep '+amount(short)+' more credits accessible for '+goal.name+' before investing more.':goal.name+' can be bought with accessible cash. Decide whether to buy it or keep saving.'):m.availableCashCents<m.totalCents*.2?'Check how much cash your next goal will need before adding another investment.':'Choose a goal before deciding how much to invest.';
    return {fromTick:b.tick,toTick:s.tick,whatHappened:'Investment result '+(change<0?'−':'+')+amount(change)+' credits. Total value at month '+s.tick+': '+amount(m.totalCents)+' credits. Learning credits and goal purchases are excluded from the result.',whatWorked:source+' Income paid: '+amount(income)+' credits.',risk:m.riskExplanation,whatIf:m.benchmarks.unavailable?'Comparison unavailable at this time scale.':'The comparisons use the same starting money, learning credits and goal purchases. A shortfall is an unfunded purchase, not a loan.',next,nextModuleId:short||!goal?'money':'portfolio',snapshot:{totalCents:m.totalCents,changeCents:change,incomeCents:income,marketChangeCents:marketChange,benchmarks:{...m.benchmarks}}};
  }
  function restart(raw,shared=false){const old=valid(raw);if(!old)return fail(raw,'The saved simulation is invalid.');if(!metrics(old).canRestart)return fail(raw,'Restart requires investment losses to reduce wealth below 20% of this attempt’s starting capital. Goal purchases cannot trigger a free restart.');const s=shared?joinMarket(old,900):initialState(true,900);if(lab)s.lab.won=[...old.lab.won];s.prototypeToolsAccess=old.prototypeToolsAccess;s.attempt=old.attempt+1;s.completedModules=[...old.completedModules];s.awardedModules=[...old.awardedModules];s.practice=practiceEngine?practiceEngine.restart(old.practice,s.completedModules):{v:1,m:{}};s.achievements=[...new Set([...old.achievements,'recovery'])];s.attempts=[...old.attempts,{attempt:old.attempt,tick:old.tick,totalCents:metrics(old).totalCents,returnCents:metrics(old).returnCents}].slice(-5);if(!shared)s.seed=(old.seed^((s.attempt*2654435761)>>>0))>>>0||1;addHistory(s,'restart','portfolio',90000);return {state:s,error:null};}
  function migrate(o={}){
    const s=initialState(true,o.bank?200:1000);s.completedModules=moduleIds.filter(id=>Array.isArray(o.completedModules)&&o.completedModules.includes(id));s.awardedModules=[...s.completedModules];const bank=o.bank;
    if(!bank)return {state:s,error:null};
    if(!integer(bank.walletCents)||!integer(bank.earnedInterestCents||0)||!integer(bank.externalFlowCents||0,-MAX,MAX))return {state:s,error:'Legacy balances were invalid; the new Hub was not credited.'};
    if(lab)s.lab.anchor=null;s.cashCents=bank.walletCents;s.income.interestCents=bank.earnedInterestCents||0;
    if(bank.activeDeposit){const d=bank.activeDeposit,a=byId[d.offerId],elapsed=(bank.month||0)-d.openedMonth;if(!a||!['short','long'].includes(a.id)||!integer(d.principalCents,1)||!integer(elapsed,0,a.termTicks-1))return {state:initialState(),error:'Legacy deposit terms could not be verified.'};s.deposits=[{id:s.nextId++,offerId:a.id,principalCents:d.principalCents,rateBps:a.id==='short'?800:1200,openedTick:-elapsed,maturityTick:a.termTicks-elapsed}];}
    const legacy={assets:[{q:0,c:0,p:0,d:0,r:0,stage:0},{q:0,c:0,p:0,d:0,r:0,stage:0},{q:0,c:0,p:0,d:0,r:0,stage:0}],flow:0};const legacyPrices=[[10000,9200,9200,9200,0],[5000,4500,5500,4200],[2500,3000,2400,2700]];
    const raw=o.market; if(raw&&(!Array.isArray(raw.events)||raw.events.length>100))return {state:initialState(),error:'Legacy market history was invalid.'};
    for(const e of raw?raw.events:[]){if(!Array.isArray(e)||!['b','s','n'].includes(e[0])||!integer(e[1],0,2))return {state:initialState(),error:'Legacy trade was invalid.'};const[k,i,q]=e,a=legacy.assets[i];let delta=0;if(k==='n'){if(a.stage>=legacyPrices[i].length-1)return {state:initialState(),error:'Legacy event sequence was invalid.'};a.stage++;if(i===0&&a.stage===4){delta=a.q*10800;a.p+=a.q*800;a.r+=a.q*10000-a.c;a.q=0;a.c=0;}if(i===1&&a.stage===2){delta=a.q*200;a.d+=delta;}}else{if(!integer(q,1,100000)||(k==='s'&&q>a.q)||!legacyPrices[i][a.stage])return {state:initialState(),error:'Legacy quantity was invalid.'};const amount=q*legacyPrices[i][a.stage];if(k==='b'){a.q+=q;a.c+=amount;delta=-amount;}else{const cost=q===a.q?a.c:round(a.c*q/a.q);a.q-=q;a.c-=cost;a.r+=amount-cost;delta=amount;}}legacy.flow-=delta;}
    if(legacy.flow!==(bank.externalFlowCents||0))return {state:initialState(),error:'Legacy market transfers do not match the bank wallet.'};
    for(const[i,id]of ['corporate','pixel','broad'].entries()){const a=legacy.assets[i];if(a.q)s.holdings[id]={quantity:a.q,costCents:a.c,dividendsCents:a.d,couponsCents:a.p};s.realizedCents+=a.r;s.income.couponCents+=a.p;s.income.dividendCents+=a.d;s.prices[id]=legacyPrices[i][a.stage]||byId[id].priceCents;}
    s.fundReferences=Object.fromEntries(baseAssets.map(a=>[a.id,s.prices[a.id]]));s.fundBases.broad=s.prices.broad;for(const[id]of fundRows)s.prices[id]=nav(s,id);s.previousPrices={...s.prices};s.priceHistory=Object.fromEntries(tradable.map(a=>[a.id,[[0,s.prices[a.id]]]]));
    // Legacy deposits retain the full fixed rate and remaining term; negative opening ticks are normalized by carrying elapsed ticks forward.
    const elapsed=s.deposits.length?-s.deposits[0].openedTick:0;const delayedLegacy=legacy.assets[0].stage===3;s.tick=Math.max(elapsed,delayedLegacy?12:0);for(const d of s.deposits){d.openedTick=s.tick-elapsed;d.maturityTick=d.openedTick+byId[d.offerId].termTicks;}for(const b of Object.values(s.bondIssues)){b.openedTick=s.tick;b.maturityTick=s.tick+12;}if(legacy.assets[0].stage<4){s.bondIssues.corporate.legacyCouponCents=800;if(delayedLegacy)s.bondIssues.corporate={issue:1,openedTick:0,maturityTick:12,delayedUntil:s.tick+1,legacyCouponCents:800};}s.priceHistory=Object.fromEntries(tradable.map(a=>[a.id,[[s.tick,s.prices[a.id]]]]));
    const m=metrics(s);s.benchmarks={cashCents:m.totalCents,depositPrincipalCents:m.totalCents,depositCashCents:0,depositOpenedTick:s.tick,depositRateBps:800,fundQuantity:Math.floor(m.totalCents/s.prices.broad),fundCashCents:m.totalCents%s.prices.broad};s.portfolioHistory=[[s.tick,m.totalCents]];s.reviewBase=snapshot(s);addHistory(s,'migration','portfolio',m.totalCents);
    const checked=valid(s);return checked?{state:checked,error:null}:{state:initialState(),error:'Legacy accounting could not be reconciled; no extra money was created.'};
  }
  function upgradeStartingCapital(raw){
    const original=valid(raw);if(!original)return {state:null,error:'The saved simulation is invalid.',changed:false};
    const target=original.startingCents===20000?100000:original.startingCents===18000?90000:null;if(target===null)return {state:original,error:null,changed:false};
    const s=clone(original),delta=target-s.startingCents;s.startingCents=target;s.cashCents+=delta;if(s.lab?.anchor)s.lab.anchor[0]+=delta;
    s.portfolioHistory=s.portfolioHistory.map(([tick,value])=>[tick,value+delta]);s.reviewBase={...s.reviewBase,totalCents:s.reviewBase.totalCents+delta,cashCents:s.reviewBase.cashCents+delta};
    for(const key of ['cashCents','depositCashCents','fundCashCents'])s.benchmarks[key]+=delta;
    // Capital changes are neither income nor a transaction. The shifted baseline supports a fresh coherent review.
    s.lastReview=null;
    const checked=valid(s),total=metrics(s).totalCents;
    if(!checked||!integer(total)||!s.benchmarks.unavailable&&!benchmarkFits(s.benchmarks,s))return {state:original,error:'The starting capital upgrade exceeds the simulation limits. Existing balances have been preserved.',changed:false};
    return {state:checked,error:null,changed:true};
  }
  function practiceTask(raw,moduleId){const s=valid(raw);return s&&practiceEngine?practiceEngine.task(s,moduleId,practiceContext()):null;}
  function practiceChange(raw,kind,input){return run(raw,s=>{if(!practiceEngine)return 'Practice is unavailable in this build.';const result=practiceEngine[kind](s,input,practiceContext());if(result.error)return result.error;s.practice=result.practice;},false);}
  const practiceRead=(raw,input)=>practiceChange(raw,'read',input),practiceRecord=(raw,input)=>practiceChange(raw,'record',input),practiceCheck=(raw,input)=>practiceChange(raw,'check',input);
  function profileSkillSummary(raw){const s=valid(raw);return s&&practiceEngine?practiceEngine.summary(s):[];}
  return Object.freeze({catalog,modules,events,startQuest,leaveQuest,placeOrder,cancelOrder,compactHistory,isValid:raw=>!!valid(raw),initialState,restore,migrate,upgradeStartingCapital,metrics,advance,advanceMonths,joinMarket,nextPolicyTick,quoteContext,orderQuote,transact,openDeposit,closeDeposit,addGoal,reserveGoal,spendGoal,setWatch,setPrototypeToolsAccess,awardModule,restart,review,practiceTask,practiceRead,practiceRecord,practiceCheck,profileSkillSummary});
})();
globalThis.SaveQuestHubModel=SaveQuestHubModel;
