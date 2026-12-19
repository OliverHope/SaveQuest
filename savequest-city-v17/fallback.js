// One read-only description drives both renderers, including late arrivals.
// The business district follows the tech fund rather than a player's own trades.
function saveQuestCityPulse(hub) {
  const phase=['growth','boom','inflation','rates','slowdown','recession','recovery'][hub.macro.index];
  const cycle=['Growth','Boom','High inflation','High rates','Slowdown','Recession','Recovery'][hub.macro.index];
  const pace=[1,1.22,.92,.82,.72,.56,.97][hub.macro.index];
  const activity=pace>1?'busy':pace>=.92?'steady':pace>.56?'quiet':'still';
  const techDelta=hub.prices.tech/hub.previousPrices.tech-1;
  const tech=techDelta>=.01?'up':techDelta<=-.01?'down':'flat';
  const works=activity==='busy'?2:activity==='steady'?1:0;
  const technology=tech==='up'?2:tech==='down'?0:1;
  const news=hub.activeEvents.at(-1);
  const announcements={
    rates:['bank','Rate up to '+hub.macro.interestBps/100+'%'],
    easing:['bank','Rate cut to '+hub.macro.interestBps/100+'%'],
    hold:['bank','Rates steady'],
    'pixel-report':['business','Pixel misses'],
    ai:['business','AI expansion'],
    fuel:['portfolio','Oil delays'],
    chips:['business','Chip backlog'],
    hype:['portfolio','Tech outlook cut'],
    recovery:['money','Spending rises'],
    dividend:['bank','CityBank payout'],
    bank:['debt','Late payments']
  };
  const [district,headline]=announcements[news?.eventId]||[];
  return {phase,cycle,activity,pace,works,tech,technology,district,headline};
}

/* An offline, deterministic city illustration. Module groups are the hit map. */
function renderSaveQuestBoardFallback() {
  const P=(x,y,z=0)=>[700+(x-y)*.94,541+(x+y)*.49-z];
  const pts=a=>a.map(v=>P(...v).map(n=>n.toFixed(1)).join(',')).join(' ');
  const poly=(a,fill,extra='')=>`<polygon points="${pts(a)}" fill="${fill}" ${extra}/>`;
  const plane=(x,y,w,d,z,fill,extra='')=>poly([[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],fill,extra);
  const line=(a,c,w=1,extra='')=>`<polyline points="${pts(a)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const box=(x,y,w,d,h,c,z=0)=>poly([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],c[1])+poly([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],c[2])+plane(x,y,w,d,z+h,c[0]);
  const shadow=(x,y,w,d,h=40)=>poly([[x,y,1],[x+w,y,1],[x+w+h*.39,y+d+h*.31,1],[x+h*.39,y+d+h*.31,1]],'#566d68','opacity=".115"');
  const window=(x,y,z,w,h,side='x',tint='#c4ddd9',accent=false)=>{
    const a=side==='x'?[[x,y,z],[x+w,y,z],[x+w,y,z+h],[x,y,z+h]]:[[x,y,z],[x,y+w,z],[x,y+w,z+h],[x,y,z+h]];
    return poly(a,tint,accent?'stroke="#fff4bc" stroke-width="2.3"':'stroke="#ffffff" stroke-opacity=".22" stroke-width=".6"')+(accent?line(side==='x'?[[x+w*.5,y,z],[x+w*.5,y,z+h]]:[[x,y+w*.5,z],[x,y+w*.5,z+h]],'#e4b85c',1):'');
  };
  const grid=(x,y,w,d,h,z=0,cols=4,rows=9,tint='#d8e6db')=>{
    let s='';const sy=h/(rows+1),sx=(w-10)/cols,sd=(d-10)/Math.max(2,cols-1);
    for(let r=1;r<=rows;r++){
      for(let i=0;i<cols;i++)s+=window(x+6+i*sx,y+d+.3,z+r*sy,Math.min(7,sx-4),Math.min(9,sy-5),'x',tint);
      for(let i=0;i<Math.max(2,cols-1);i++)s+=window(x+w+.3,y+6+i*sd,z+r*sy,Math.min(7,sd-4),Math.min(9,sy-5),'y',tint);
    }return s;
  };
  const lesson=(moduleId,index,x,y,z,side='x',w=15,h=15)=>{
    const a=side==='x'?[[x,y,z],[x+w,y,z],[x+w,y,z+h],[x,y,z+h]]:[[x,y,z],[x,y+w,z],[x,y+w,z+h],[x,y,z+h]];
    const p=P(x,y,z+h),dx=side==='x'?.94:-.94;
    const cover=poly(a,'#d9e2dc','stroke="#eef2e8" stroke-width="2.5"');
    const lock=`<g transform="matrix(${dx} .49 0 1 ${p[0]} ${p[1]})"><path d="M${w*.34} ${h*.48}V${h*.32}a${w*.16} ${h*.16} 0 0 1 ${w*.32} 0v${h*.16}" fill="none" stroke="#587268" stroke-width="1.7" stroke-linecap="round"/><rect x="${w*.23}" y="${h*.43}" width="${w*.54}" height="${h*.4}" rx="1" fill="#587268"/><path d="M${w*.5} ${h*.57}v${h*.12}" stroke="#eef2e8" stroke-width="1.2" stroke-linecap="round"/></g>`;
    return `<g data-lesson-window="${moduleId}:${index}" data-window-state="locked" aria-hidden="true" pointer-events="none">${poly(a,'#83b3b0','class="sq-city-lesson-glass" stroke="#fff4bc" stroke-width="2.3"')}</g>`+`<g data-lesson-lock="${moduleId}:${index}" style="display:none" aria-hidden="true" pointer-events="none">${cover}${lock}</g>`;
  };
  const cone=(x,y,z,r,h,c)=>{const a=Array.from({length:8},(_,i)=>[x+Math.cos(i*Math.PI/4)*r,y+Math.sin(i*Math.PI/4)*r,z]);return a.map((v,i)=>poly([v,a[(i+1)%8],[x,y,z+h]],i<4?c[0]:c[1])).join('');};
  const tree=(x,y,s=1)=>{const p=P(x,y,24*s),q=P(x+5*s,y+4*s,24*s);return box(x-1.6,y-1.6,3.2,3.2,23*s,['#ad926b','#987b56','#846c4d'])+`<circle cx="${p[0]}" cy="${p[1]}" r="${12*s}" fill="#92bd86"/><circle cx="${q[0]}" cy="${q[1]}" r="${9*s}" fill="#6e9f78"/><circle cx="${p[0]-4*s}" cy="${p[1]-4*s}" r="${7*s}" fill="#bad29b"/>`;};
  const fir=(x,y,s=1)=>box(x-1.5,y-1.5,3,3,19*s,['#9d8760','#92764d','#7b6848'])+cone(x,y,12*s,11*s,23*s,['#7ba882','#578d72'])+cone(x,y,25*s,8*s,18*s,['#93b791','#6e9d7c']);
  const lamp=(x,y)=>{const p=P(x,y,30);return box(x-1,y-1,2,2,29,['#8faaa0','#839b94','#738d85'])+`<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#fff2bd" stroke="#94a99a" stroke-width="1.5"/>`;};
  const person=(x,y,c)=>{const p=P(x,y,9),q=P(x,y,15);return line([[x-1.7,y,0],[x,y,6],[x+2,y,0]],'#657b73',1.8)+`<path d="M${p[0]-2} ${p[1]+3}v-7h4v7" fill="${c}"/><circle cx="${q[0]}" cy="${q[1]}" r="2.5" fill="#cc9b7c"/>`;};
  const car=(x,y,c,turn=false,bus=false)=>{const w=turn?12:bus?45:24,d=turn?bus?45:24:12;let s=shadow(x,y,w,d,7)+box(x,y,w,d,bus?10:6,[c,c,'#6f8c88'],2)+box(x+3,y+3,w-6,d-6,bus?4:5,['#d9ece7','#9cbebc','#739b9d'],bus?12:8);const wheels=turn?[[x+w,y+5],[x+w,y+d-5]]:[[x+5,y+d],[x+w-5,y+d]];s+=wheels.map(a=>{let p=P(a[0],a[1],3);return `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#526862"/>`;}).join('');if(bus)for(let i=0;i<5;i++)s+=turn?window(x+w+.2,y+5+i*7,8,4,5,'y','#cae9e9'):window(x+5+i*7,y+d+.2,8,4,5,'x','#cae9e9');return s;};
  const bench=(x,y)=>box(x,y,20,5,3,['#c7ab7b','#ad8d61','#8f7755'],7)+box(x,y,20,2,8,['#d4bb91','#b99b71','#a18460'],10)+box(x+2,y+1,2,4,8,['#8c9b8b','#7c8e80','#6a7f73'])+box(x+16,y+1,2,4,8,['#8c9b8b','#7c8e80','#6a7f73']);
  const palette={money:['#f5c2a0','#d99072','#ad624e'],bank:['#b8d9bc','#79b28f','#4b8c75'],debt:['#b7bce3','#818dc7','#5c6da9'],business:['#ffe1a0','#e3b85e','#b58c3f'],portfolio:['#b4e1ce','#71b9a2','#458f83'],flags:['#ffd0b6','#e59a7d','#bd735e'],pause:['#dfcdeb','#bca1d1','#967caf'],security:['#bcdde6','#82b2c7','#598ca8']};
  const modules=[
    {id:'money',label:'My Money',x:-240,y:-240,h:222},
    {id:'bank',label:'Bank &amp; Savings',x:-80,y:-240,h:244},
    {id:'debt',label:'Borrow &amp; Lend',x:80,y:-240,h:242},
    {id:'business',label:'Own a Business',x:240,y:-80,h:230},
    {id:'portfolio',label:'Build a Portfolio',x:240,y:240,h:236},
    {id:'flags',label:'Red Flags',x:-80,y:240,h:224},
    {id:'pause',label:'Pause &amp; Check',x:-240,y:80,h:227},
    {id:'security',label:'Protect Your Data',x:-240,y:-80,h:226}
  ];
  // Decorative completion upgrades share the 3D landmark characters. The host
  // alone reveals these groups from actual main-module completion.
  const reward=(m,x,y,h)=>{
    const main=['money','bank','debt','business','portfolio'];if(!main.includes(m.id))return '';
    const warm='#ffe6ac';
    const edge=(a,b,w,d,z)=>line([[a,b+d,z],[a+w,b+d,z],[a+w,b,z]],warm,2.4);
    const planter=(a,b,w=15,tint='#94b47e')=>box(a,b,w,9,5,['#e7d7b3','#c5b391','#a69b7a'],3)+box(a+1.5,b+1.5,w-3,6,3,[tint,'#85a273','#6d8b64'],8);
    let r='';
    if(m.id==='money')r+=edge(x-3,y-3,64,63,h+12)+edge(x+14,y+13,30,30,h+34)+plane(x-8,y+65,75,23,2,'#e7d9b8')+planter(x-3,y+69,18,'#acbd8a')+bench(x+36,y+72);
    else if(m.id==='bank')r+=edge(x-4,y-4,68,65,h-10)+edge(x+15,y+15,30,27,h+20)+plane(x-8,y+65,77,24,2,'#dedfc7')+planter(x-3,y+70,16)+planter(x+46,y+70,16)+lamp(x+23,y+78)+lamp(x+35,y+78);
    else if(m.id==='debt')r+=edge(x-2,y-2,31,57,h+27)+edge(x+36,y+5,31,57,h-15)+edge(x+23,y+53,20,15,159)+plane(x-8,y+69,80,23,2,'#dcdccd')+bench(x-1,y+75)+planter(x+44,y+74,18,'#9fb498')+lamp(x+31,y+81);
    else if(m.id==='business')r+=edge(x-2,y-2,68,65,79)+edge(x+6,y+3,53,51,146)+edge(x+15,y+9,38,36,201)+edge(x+22,y+16,25,23,235)+plane(x-6,y+67,74,24,2,'#e6d5aa')+bench(x-1,y+74)+planter(x+46,y+75,16,'#a5b67b')+box(x+28,y+75,7,7,3,['#e5bf7c','#cfaa68','#b39358'],2);
    else r+=edge(x-3,y-3,68,64,h+10)+edge(x-5,y+38,72,26,98)+plane(x-9,y+68,82,28,2,'#c7d9b2')+planter(x-3,y+74,18)+planter(x+49,y+74,18,'#b3c58f')+bench(x+23,y+78)+tree(x+5,y+78,.45);
    return `<g id="sq-city-reward-${m.id}" data-city-reward="${m.id}" class="sq-city-reward" style="display:none" aria-hidden="true" focusable="false" pointer-events="none">${r}</g>`;
  };
  const moduleTargets=[];
  const tower=m=>{
    const x=m.x-29,y=m.y-30,c=palette[m.id],h=m.h;let b=shadow(x,y,62,60,h),lessonIndex=0;
    const landmarkLesson=(...a)=>{const index=lessonIndex++;if(['flags','pause','security'].includes(m.id)&&index>0){const[x,y,z,side='x',w=15,h=15]=a;return window(x,y,z,w,h,side,'#b4c5bd');}return lesson(m.id,index,...a);};
    b+=box(x-7,y-7,76,73,4,['#ece9da','#d5d9c7','#bdc8b7']);
    if(m.id==='money'){
      b+=box(x,y,58,57,h,c,4)+grid(x,y,58,57,h-20,12,4,12,'#f8d7b4');
      for(let z=32;z<h;z+=36)b+=line([[x,y+57.5,z],[x+58,y+57.5,z],[x+58,y,z]],'#e9b18f',1.4);
      b+=box(x-3,y-3,64,63,8,['#fbd5b6','#df9e7d','#bb765c'],h+4)+box(x+9,y+8,40,40,16,c,h+12)+box(x+14,y+13,30,30,6,['#f6d5b6','#d99678','#b7745d'],h+28);
      b+=landmarkLesson(x+7,y+57.8,53)+landmarkLesson(x+34,y+57.8,125)+landmarkLesson(x+58.8,y+18,89,'y');
      b+=box(x+19,y+57.5,20,2,19,['#ffe0b9','#935b4b','#845444'],4);
    }else if(m.id==='bank'){
      b+=box(x,y,60,57,h-23,c,4)+grid(x,y,60,57,h-47,23,4,11,'#d7e9c9');
      for(let i=0;i<5;i++)b+=box(x+2+i*12,y+57,4,4,h-26,['#d1e4c5','#a0c7a6','#6fa288'],5);
      b+=box(x-4,y-4,68,65,9,['#d4e5c4','#9ec29c','#72a77f'],h-19)+box(x+5,y+5,50,47,18,c,h-10)+box(x+15,y+15,30,27,12,['#e2edca','#a7c7a2','#76a184'],h+8);
      b+=cone(x+30,y+29,h+20,17,14,['#d3dfac','#91b28a']);
      b+=landmarkLesson(x+7,y+61.5,50, 'x',14,19)+landmarkLesson(x+37,y+61.5,123,'x',14,19)+landmarkLesson(x+60.6,y+21,177,'y',14,19);
      b+=box(x+23,y+58,16,2,23,['#dbe9c7','#4e806d','#44705f'],4);
    }else if(m.id==='debt'){
      b+=box(x-5,y-3,70,65,17,c,4)+box(x,y,27,53,h,c,21)+box(x+38,y+7,27,53,h-42,c,21);
      b+=grid(x,y,27,53,h-17,27,2,12,'#ced8f0')+grid(x+38,y+7,27,53,h-59,27,2,10,'#c7d2ef');
      b+=box(x-2,y-2,31,57,6,['#d9d9f1','#9aa6d2','#7285bc'],h+21)+box(x+36,y+5,31,57,6,['#d9d9f1','#9aa6d2','#7285bc'],h-21);
      b+=box(x+23,y+53,20,15,13,['#dddff4','#9ba8d5','#7184b9'],146)+window(x+26,y+68.2,149,13,6,'x','#dae9ef');
      b+=landmarkLesson(x+5,y+53.7,66,'x',16,17)+landmarkLesson(x+43,y+60.6,121,'x',16,17)+landmarkLesson(x+65.7,y+19,73,'y',14,17);
      b+=line([[x+13,y+20,h+27],[x+13,y+20,h+44]],'#8f9ec6',1.8);
    }else if(m.id==='business'){
      const tiers=[[0,0,64,61,75,4],[8,5,49,47,67,79],[17,11,34,32,55,146],[24,18,21,19,30,201]];
      tiers.forEach(([a,b2,w,d,th,z])=>{b+=box(x+a,y+b2,w,d,th,c,z)+grid(x+a,y+b2,w,d,th-10,z+3,w>40?4:2,w>40?3:2,'#fff0c4')+box(x+a-2,y+b2-2,w+4,d+4,4,['#ffe7b0','#e6c277','#bf9d59'],z+th);});
      b+=landmarkLesson(x+7,y+61.6,36,'x',18,17)+landmarkLesson(x+20,y+52.6,111,'x',18,17)+landmarkLesson(x+51.6,y+19,165,'y',14,17);
      b+=line([[x+34,y+27,235],[x+34,y+27,252]],'#c5a35b',2)+cone(x+34,y+27,250,5,8,['#ffd978','#cda54b']);
    }else if(m.id==='portfolio'){
      b+=box(x,y,62,58,h,c,4)+grid(x,y,62,58,h-22,14,4,11,'#d4f0e2');
      for(let z=45;z<h;z+=48){b+=box(x-5,y+38,72,26,5,['#d7e7bd','#96bd92','#719b7c'],z)+box(x-5,y+48,72,14,6,['#a5c38c','#7fa36f','#5b8c66'],z+5);for(let i=0;i<6;i++)b+=cone(x+i*12,y+57,z+11,5,7,['#96bb7f','#71a078']);}
      b+=box(x-3,y-3,68,64,6,['#d8edd3','#a0cbb4','#70a58e'],h+4)+box(x+6,y+7,48,42,6,['#98c28c','#7ca878','#5f8c69'],h+10);
      b+=box(x+10,y+11,18,27,3,['#9dc6d0','#72a8b7','#568c9e'],h+17)+box(x+32,y+11,18,27,3,['#9dc6d0','#72a8b7','#568c9e'],h+17)+tree(x+51,y+47,.7);
      b+=landmarkLesson(x+7,y+58.8,69,'x',16,18)+landmarkLesson(x+36,y+58.8,165,'x',16,18)+landmarkLesson(x+62.8,y+18,116,'y',16,18);
    }else if(m.id==='flags'){
      b+=box(x+7,y+7,44,43,h-46,c,4)+grid(x+7,y+7,44,43,h-62,13,3,9,'#ffe0c4');
      b+=box(x-3,y-3,64,63,10,['#ffd2b6','#eba183','#c17a61'],h-42)+box(x+2,y+2,54,53,29,['#f9c9ad','#d98e72','#ae6959'],h-32);
      for(let i=0;i<4;i++)b+=window(x+7+i*12,y+55.5,h-25,7,16,'x','#f4e3ba');
      b+=box(x-7,y-7,72,71,7,['#ffe1bd','#e7ac8e','#be7e68'],h-3)+cone(x+29,y+28,h+4,37,29,['#e4a181','#c07d68']);
      b+=landmarkLesson(x+12,y+50.8,50,'x',15,18)+landmarkLesson(x+30,y+50.8,118,'x',15,18);
      b+=line([[x+29,y+28,h+29],[x+29,y+28,h+63]],'#a68066',2)+poly([[x+29,y+28,h+63],[x+54,y+28,h+55],[x+29,y+28,h+47]],'#f07263');
    }else if(m.id==='pause'){
      b+=box(x+3,y+3,53,52,h-34,c,4)+grid(x+3,y+3,53,52,h-55,13,4,10,'#e7dced');
      b+=box(x-3,y-3,65,64,7,['#eadcf0','#c8b1d6','#a18bb8'],h-30)+box(x+4,y+4,51,50,37,['#d9c6e8','#b59acc','#9176ad'],h-23);
      const p=P(x+30,y+54.6,h-4);b+=`<circle cx="${p[0]}" cy="${p[1]}" r="17" fill="#fff3d4" stroke="#977ba9" stroke-width="3"/><circle cx="${p[0]}" cy="${p[1]}" r="13" fill="none" stroke="#c6b198" stroke-width="1"/><path d="M${p[0]} ${p[1]-10}v10l7 4" fill="none" stroke="#8f789a" stroke-width="2.3" stroke-linecap="round"/>`;
      b+=cone(x+30,y+28,h+14,35,34,['#b89fce','#9279ad'])+line([[x+30,y+28,h+48],[x+30,y+28,h+61]],'#aa91b9',2);
      b+=landmarkLesson(x+10,y+55.8,56,'x',16,17)+landmarkLesson(x+33,y+55.8,128,'x',16,17);
    }else{
      b+=box(x,y,62,58,h,c,4)+grid(x,y,62,58,h-25,16,4,11,'#d2e8ec');
      for(const a of [0,54])b+=box(x+a,y+49,8,13,h+3,['#c8dfe6','#9dc3d2','#6e9eb9'],4);
      b+=box(x-4,y-4,70,66,8,['#d5e8eb','#9ac2d0','#6c9eb5'],h+4)+box(x+7,y+6,47,43,17,c,h+12)+box(x+15,y+14,31,27,6,['#d8e9e9','#a8cbd5','#78a8bc'],h+29);
      const p=P(x+31,y+58.9,42);b+=`<circle cx="${p[0]}" cy="${p[1]}" r="17" fill="#719dae" stroke="#c7e0e5" stroke-width="4"/><circle cx="${p[0]}" cy="${p[1]}" r="9" fill="none" stroke="#d5e7e8" stroke-width="2"/><path d="M${p[0]-8} ${p[1]}h16m-8-8v16" stroke="#d9eaeb" stroke-width="2"/>`;
      b+=landmarkLesson(x+8,y+58.8,102,'x',16,18)+landmarkLesson(x+36,y+58.8,172,'x',16,18);
    }
    const top=h+({money:34,bank:34,debt:44,business:22,portfolio:20,flags:63,pause:61,security:35}[m.id]);
    const hit=poly([[x-5,y-5,top],[x+69,y-5,top],[x+69,y-5,0],[x+69,y+67,0],[x-5,y+67,0],[x-5,y+67,top]],'transparent');
    moduleTargets.push({depth:m.x+m.y,html:`<g class="sq-city-target" data-city-target="${m.id}" aria-label="${m.label}"><title>${m.label}</title>${hit}</g>`});
    return `<g id="sq-tower-${m.id}" class="sq-module-geometry">${b}${reward(m,x,y,h)}</g>`;
  };
  const ordinary=(x,y,w,d,h,kind,index)=>{
    const palettes=[['#f5dfbd','#dcbf98','#b99d7c'],['#dcdfd9','#b7c6bb','#91a79b'],['#efd1c4','#d4a998','#b88e7f'],['#d7dfed','#b2c1d6','#8c9eb9'],['#e3dbed','#c1b2d0','#9e90b0'],['#f5e3ad','#ddc58c','#baa16a']];
    const c=palettes[index%palettes.length];let b=shadow(x,y,w,d,h)+box(x,y,w,d,h,c,3)+grid(x,y,w,d,h-8,6,w>32?3:2,Math.max(2,Math.floor(h/13)),'#e8eee1');
    b+=box(x-1.5,y-1.5,w+3,d+3,3,[c[0],c[1],c[2]],h+3);
    if(kind===1)b+=box(x+5,y+5,w-10,d-10,4,['#b4c6a5','#98ad8f','#81997c'],h+6)+box(x+w-12,y+5,7,7,6,['#dde4d8','#b5c4b8','#91a69b'],h+10);
    else if(kind===2)b+=poly([[x-2,y-2,h+6],[x+w+2,y-2,h+6],[x+w+2,y+d*.5,h+19],[x-2,y+d*.5,h+19]],'#cb9683')+poly([[x-2,y+d*.5,h+19],[x+w+2,y+d*.5,h+19],[x+w+2,y+d+2,h+6],[x-2,y+d+2,h+6]],'#ac7d70');
    else b+=box(x+5,y+5,w*.38,d*.33,5,['#d7ddd4','#b1beb3','#91a69c'],h+6);
    if(h<45)b+=box(x+2,y+d,Math.max(15,w-4),6,2,['#d5b993','#b39772','#947a59'],15)+window(x+4,y+d+.5,4,w-8,9,'x','#9bc4c1');
    return b;
  };
  // A small civic hall occupies an open lot; it is a utility, never a lesson.
  const civicHall=()=>{
    const x=-124,y=84,stone=['#eee8d3','#d6d7bf','#b5c5b0'];
    let b=shadow(x-4,y-4,48,40,94)+box(x-4,y-4,48,40,3,stone,2)+box(x-1,y-1,42,34,3,['#e2dfc8','#c5ceba','#a5bba8'],5);
    b+=box(x,y,40,9,24,['#a7c7ba','#74988b','#537e72'],8);
    for(let i=0;i<3;i++)b+=window(x+4+i*12,y+9.4,14,9,12,'x','#b7d9ce');
    b+=box(x-2,y-2,44,34,4,stone,32);
    for(const a of [1,37])b+=box(x+a,y+27,2,2,24,['#e4e6cf','#bccdb8','#92ae9b'],8);
    b+=box(x+4,y+34,32,5,3,['#f0e2bd','#d7ccaa','#b8b395'],3)+box(x+7,y+39,26,4,2,['#e6dcc0','#c9c2a6','#aba88e'],1);
    const pylons=[[4,24,['#ccdbce','#a6bcb0','#829e90']],[16,39,['#ead79f','#d4bd7b','#ad9653']],[28,17,['#b6cfc0','#8eaaa0','#6c8c7d']]];
    pylons.forEach(([a,h,c],i)=>{b+=`<g data-leaderboard-pylon="${i}">${box(x+a,y+10,8,11,h,c,38)+box(x+a-1,y+9,10,13,3,stone,38+h)+window(x+a+3,y+21.4,42,2,h-7,'x','#e0ebd8')}</g>`;});
    const p=P(x+20,y+15,87);
    b+=`<g data-leaderboard-trophy aria-hidden="true"><path d="M${p[0]-6} ${p[1]-7}h12v5a6 6 0 0 1-12 0Z" fill="#d5b568" stroke="#b39550" stroke-width="1.2"/><path d="M${p[0]-6} ${p[1]-5}h-4v3q0 5 6 5M${p[0]+6} ${p[1]-5}h4v3q0 5-6 5M${p[0]} ${p[1]+4}v5M${p[0]-5} ${p[1]+10}h10" fill="none" stroke="#c6a657" stroke-width="2" stroke-linecap="round"/></g>`;
    const hit=poly([[x-5,y-5,102],[x+45,y-5,102],[x+45,y-5,0],[x+45,y+45,0],[x-5,y+45,0],[x-5,y+45,102]],'transparent');
    moduleTargets.push({depth:x+y+40,html:`<g class="sq-city-utility-target" data-city-utility="leaderboard" aria-hidden="true">${hit}</g>`});
    return `<g id="sq-city-utility-leaderboard" class="sq-city-civic-hall">${b}</g>`;
  };
  let out=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 1000" class="savequest-board-fallback" role="group" aria-labelledby="sq-city-title sq-city-desc"><title id="sq-city-title">SaveQuest city</title><desc id="sq-city-desc">A lively miniature city with eight financial lesson towers and a Leaderboard civic hall, neighbourhood streets, small buildings, parks and traffic. Select a labelled tower to open its financial module, or Leaderboard to view the city standings. Gold marks the current lesson, green marks completed lessons, and locks mark future lessons.</desc><defs><radialGradient id="sq-ground"><stop stop-color="#e4ead6"/><stop offset=".74" stop-color="#e8ecdb"/><stop offset="1" stop-color="#edf0e3" stop-opacity="0"/></radialGradient><linearGradient id="sq-water" x2="1" y2="1"><stop stop-color="#c4e6dc"/><stop offset="1" stop-color="#85bfb7"/></linearGradient></defs><style>.sq-city-target,.sq-city-utility-target{cursor:pointer}.sq-city-car{animation:sq-city-traffic 8s ease-in-out infinite alternate;pointer-events:none}@keyframes sq-city-traffic{from{transform:translate(0,0)}to{transform:translate(var(--sq-car-dx),10.6px)}}@media(prefers-reduced-motion:reduce){.sq-city-car{animation:none}}</style><ellipse cx="700" cy="594" rx="700" ry="370" fill="url(#sq-ground)"/>`;
  // Through streets form a city grid, with open ends and no enclosing board rim.
  const roads=[-320,-160,0,160,320];
  for(const a of roads){out+=plane(a-19,-365,38,730,1,'#bdc9c2')+plane(-365,a-19,730,38,1,'#bdc9c2');out+=plane(a-14,-365,28,730,1.2,'#8eaaa5')+plane(-365,a-14,730,28,1.2,'#8eaaa5');}
  for(const a of roads){out+=line([[a,-360,1.4],[a,360,1.4]],'#d9e3d8',1.3,'stroke-dasharray="12 13"')+line([[-360,a,1.4],[360,a,1.4]],'#d9e3d8',1.3,'stroke-dasharray="12 13"');}
  for(const x of roads)for(const y of roads){out+=plane(x-14,y-14,28,28,1.6,'#8eaaa5');for(let i=0;i<4;i++)out+=plane(x-12+i*7,y+20,3.5,10,1.8,'#e5e9d8')+plane(x-30,y-12+i*7,10,3.5,1.8,'#e5e9d8');}
  const centers=[-240,-80,80,240];
  for(const x of centers)for(const y of centers)out+=plane(x-60,y-60,120,120,1.2,'#e4e6d5')+plane(x-55,y-55,110,110,1.4,(x+y)%320===0?'#d8e2c9':'#e9e6d6');
  const objects=[],add=(x,y,html)=>objects.push({depth:x+y,html});
  const small=[
    [217,-274,34,29,53,0],[263,-267,29,37,33,2],[218,-217,32,28,27,1],[265,-208,27,26,43,0],
    [-123,-117,29,30,46,0],[-75,-122,37,28,63,1],[-65,-67,27,32,42,0],
    [38,-119,31,29,35,2],[82,-119,35,32,58,1],[94,-67,25,27,31,2],
    [-122,36,31,32,38,1],[-76,34,35,29,52,0],[-73,83,32,33,42,0],
    [38,37,31,27,54,0],[86,38,32,32,32,2],[91,89,26,28,64,0],
    [207,35,34,33,39,2],[259,37,30,28,58,0],[208,87,36,31,31,1],[260,88,30,32,47,0],
    [-276,208,32,31,49,0],[-223,206,28,33,28,2],[-274,258,34,28,37,1],[-223,260,30,27,56,0],
    [40,212,31,34,35,2],[87,213,34,30,52,0],[44,263,29,29,26,1],[91,260,28,35,42,0]
  ];
  small.forEach((v,i)=>add(v[0]+v[2]/2,v[1]+v[3]/2,'<g class="sq-city-block">'+ordinary(...v,i)+'</g>'));
  // Two infill sites. The boom is clear of the completed roof even at full extension.
  function construction(x,y,kind){
    const trim=['#f4eddd','#d9d4c4','#b0c1b6'],glass=kind==='technology'?['#bde6df','#6fa9b0','#52888f']:['#c4d2cc','#94aca3','#788e88'];
    const yellow=['#ffe39e','#efae47','#ba7839'],steel='#956138';
    const floor=z=>box(x,y,35,19,21,glass,z)+grid(x,y,35,19,18,z,3,1,'#e4f2dc')+box(x-1,y-1,37,21,3,trim,z+21);
    const mast=x-9;
    let crane=box(mast,y+5,4,5,111,yellow,2)+box(mast-11,y+4,65,6,4,yellow,100)+box(mast-9,y+3,8,7,9,trim,91);
    crane+=line([[mast-11,y+7,104],[mast+2,y+7,114],[mast+54,y+7,104]],steel,1.8);
    crane+=box(mast+4,y+3,9,8,8,glass,92);
    const cable=line([[mast+51,y+7,101],[mast+51,y+7,92]],steel,1.6);
    const load=line([[mast+51,y+7,93],[mast+51,y+7,80]],steel,1.6)+line([[mast+45,y+7,72],[mast+51,y+7,80],[mast+57,y+7,72]],steel,1.4)+box(mast+45,y+5,13,5,3,yellow,70);
    const interiors=floor(26)+'<g class="sq-penthouse">'+floor(50)+'</g>';
    return '<g class="sq-city-building-site sq-city-'+kind+'" pointer-events="none" aria-hidden="true">'+shadow(x,y,35,19,45)+floor(2)+'<g class="sq-upper">'+interiors+crane+cable+'<g class="sq-hoist">'+load+'</g></g></g>';
  }
  add(-100,-56,construction(-117,-69,'works'));
  add(244,-230,construction(227,-240,'technology'));
  // Pocket parks, planted verges and active streets fill the neighbourhoods.
  for(const [x,y] of [[-291,-282],[-195,-285],[-127,-281],[-32,-285],[34,-282],[132,-283],[-291,-121],[-191,-119],[290,-119],[-293,30],[-194,33],[290,132],[-126,195],[-28,193],[192,199],[291,288],[196,291],[-292,292],[130,291]])add(x,y,tree(x,y,.76));
  for(const [x,y] of [[-354,-250],[-350,-80],[-351,90],[-351,255],[353,-254],[350,-79],[351,93],[350,255],[-245,350],[-70,350],[92,350],[252,349],[-250,-350],[-70,-351],[92,-351],[253,-351]])add(x,y,tree(x,y,.8));
  for(const [x,y] of [[-132,-47],[-30,-105],[29,-44],[131,-106],[-132,113],[-30,51],[30,113],[131,51],[190,127],[289,51],[-289,129],[-190,34],[130,207],[-29,287]])add(x,y,lamp(x,y));
  for(const [x,y] of [[-118,128],[34,-34],[105,128],[-274,285],[195,129]])add(x,y,bench(x,y));
  const vehicles=[[-148,-270,'#f4c778',true],[-20,-306,'#e2a38e',false],[171,-243,'#e7e6cc',true],[220,12,'#eaa586',false],[-282,148,'#b4cbdc',false],[-14,84,'#e6c384',true],[173,213,'#d7c0d9',true],[-100,308,'#e4ad85',false],[282,-148,'#d5dfc2',false],[-313,8,'#d7d2e4',true],[14,267,'#e1eadc',true],[64,-14,'#e8ba7c',false]];
  const movingCar=(v,i,bus=false)=>`<g class="sq-city-car" data-density="${bus||i%3===0?'base':i%3===1?'regular':'extra'}" style="--sq-car-dx:${v[3]?-20.4:20.4}px;animation-delay:${-i*.67}s;animation-duration:calc(${7+i%4}s * var(--sq-traffic-duration,1))">${car(...v,bus)}</g>`;
  vehicles.forEach((v,i)=>add(v[0],v[1],movingCar(v,i)));add(155,30,movingCar([155,30,'#d2c37c',true],12,true));add(-112,-169,movingCar([-112,-169,'#7fb4ac',false],13,true));
  for(const [x,y,c] of [[-181,-213,'#c87866'],[-35,-191,'#749e99'],[116,-183,'#b18fc0'],[195,-108,'#d59d5e'],[130,-36,'#cc8971'],[-191,-21,'#789ab1'],[-40,142,'#c99c5a'],[111,190,'#9b8ab7'],[195,270,'#d58c78'],[-270,192,'#76a28c'],[-191,119,'#d3b46e'],[30,32,'#d08d77'],[-41,28,'#6d9fa1'],[271,132,'#c78d74'],[-118,192,'#9c8bba'],[291,-190,'#a5aa70'],[-289,-190,'#a8a56e'],[32,-275,'#9f88b5'],[-120,34,'#e0ac72'],[128,279,'#669991']])add(x,y,person(x,y,c));
  // Small fountains and lawns are ordinary civic details, never extra modules.
  const fountain=(x,y)=>{const ring=(r,z)=>Array.from({length:8},(_,i)=>[x+Math.cos(i*Math.PI/4)*r,y+Math.sin(i*Math.PI/4)*r,z]);let f=poly(ring(17,2),'#c4cdb7')+poly(ring(16,6),'#f1ebd6')+poly(ring(12,6.2),'url(#sq-water)')+box(x-3,y-3,6,6,8,['#d5dfcc','#acbeb0','#92aca3'],6);const p=P(x,y,27),q=P(x,y,13);return f+`<path d="M${q[0]} ${q[1]}Q${p[0]-5} ${p[1]-7} ${p[0]} ${p[1]}Q${p[0]+7} ${p[1]+5} ${q[0]+6} ${q[1]+2}" fill="none" stroke="#edfaf0" stroke-width="2.5" stroke-linecap="round"/>`;};
  add(-34,105,fountain(-34,105));add(128,-35,fountain(128,-35));
  for(const [x,y] of [[-132,68],[-29,72],[130,90],[131,-74],[-129,-85],[192,69],[-190,271]])add(x,y,fir(x,y,.65));
  modules.forEach(m=>add(m.x,m.y,tower(m)));
  add(-104,100,civicHall());
  out+=objects.sort((a,b)=>a.depth-b.depth).map(o=>o.html).join('');
  out+=moduleTargets.sort((a,b)=>a.depth-b.depth).map(o=>o.html).join('');
  out+='</svg>';
  const markerPadlock='<svg class="sqb-marker-padlock" viewBox="0 0 16 16" width="13" height="13" fill="none" style="display:none" aria-hidden="true" focusable="false"><path d="M5 7V5a3 3 0 0 1 6 0v2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><rect x="3" y="6.5" width="10" height="8" rx="2" fill="currentColor"/></svg>';
  const sideQuestLabel='<span class="sqb-marker-extra"><svg viewBox="0 0 12 12" width="10" height="10" fill="currentColor" aria-hidden="true" focusable="false"><path d="M6 0 7.6 4.4 12 6 7.6 7.6 6 12 4.4 7.6 0 6 4.4 4.4Z"/></svg></span>';
  out+=modules.map(m=>{const p=P(m.x,m.y+63,3),side=['flags','pause','security'].includes(m.id);return `<button type="button" class="sqb-marker sqb-fallback-marker${side?' sqb-marker--side':''}" data-module="${m.id}" data-city-x="${p[0].toFixed(2)}" data-city-y="${p[1].toFixed(2)}">${side?sideQuestLabel:''}<span class="sqb-marker-name">${side?'':markerPadlock}${m.label}</span></button>`;}).join('');
  const utilityPoint=P(-104,142,3);
  out+=`<button type="button" class="sqb-marker sqb-fallback-marker sqb-marker--utility" data-city-utility="leaderboard" data-city-x="${utilityPoint[0].toFixed(2)}" data-city-y="${utilityPoint[1].toFixed(2)}" aria-label="Leaderboard" aria-haspopup="dialog"><span class="sqb-marker-name">Leaderboard</span></button>`;
  return out;
}
