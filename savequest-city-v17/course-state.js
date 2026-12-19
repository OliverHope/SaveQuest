/* Compact unfinished practice sessions. The host owns completion and rewards. */
const SaveQuestCourseRoutes = Object.freeze({
  money: [[0,2,4,5],[0,2,3,4,5],[0,1,2,3,4,5]],
  bank: [[0,2,3,4,5],[0,2,3,4,5],[0,1,3,4,5]],
  debt: [[0,2,3,4,5],[0,2,3,4,5],[0,1,3,4,5]],
  business: [[0,3,4,5],[0,2,3,4,5],[0,2,3,4,5]],
  portfolio: [[0,2,3,4,5],[0,2,3,5],[0,1,3,4,5]],
  flags: [[0,2,4,5]], pause: [[0,2,3,4,5]], security: [[0,2,4,5]]
});

function createSaveQuestCourseStore(raw, onChange = () => {}) {
  const keys = Object.keys(SaveQuestCourseRoutes).flatMap(id => SaveQuestCourseRoutes[id].map((_,i) => id+':'+i));
  const allowed = new Set(keys), integer = (n,min,max) => Number.isSafeInteger(n)&&n>=min&&n<=max;
  const clone = value => JSON.parse(JSON.stringify(value));
  const numeric = value => value === '' || value === null || !Number.isFinite(Number(value)) || Math.abs(Number(value))>1000000 ? null : Number(value);
  const mask = values => Array.from({length:7},(_,i)=>values&&values[i] ? 1<<i : 0).reduce((a,b)=>a|b,0);
  const unpackMask = (bits,count) => Array.from({length:count},(_,i)=>!!(bits&(1<<i)));
  const base = key => {
    const id=key.split(':')[0],s={step:0,answers:{},ready:{},feedback:{},completing:false};
    if(id==='money')Object.assign(s,{allocation:{transport:30,personal:30,reserve:10,goal:30},transferred:false});
    if(id==='bank')Object.assign(s,{termsSeen:Array(7).fill(false),termsOpen:Array(7).fill(false)});
    if(id==='business')Object.assign(s,{simPrice:50,simSeen:false});
    if(id==='portfolio')Object.assign(s,{plan:[60,80,60].map(amount=>({amount,destination:''})),risk:false});
    if(['flags','pause','security'].includes(id))Object.assign(s,{selected:{},helpSeen:false});
    return s;
  };
  function encode(key,session) {
    if(!allowed.has(key)||!session||!integer(session.step,0,5))return null;
    const id=key.split(':')[0],entry={s:session.step,a:{},c:0},x={};
    for(let i=0;i<6;i++){
      if(integer(session.answers&&session.answers[i],0,5))entry.a[i]=session.answers[i];
      if(session.feedback&&typeof session.feedback[i]==='string'&&session.feedback[i])entry.c|=1<<i;
    }
    if(id==='money'){x.l=['transport','personal','reserve','goal'].map(k=>numeric((session.allocation||{})[k]));x.t=session.transferred===true?1:0;}
    if(id==='bank'){x.v=mask(session.termsSeen);x.o=mask(session.termsOpen);}
    if(id==='business'){x.p=session.simPrice===45?45:50;x.v=session.simSeen===true?1:0;}
    if(id==='portfolio'){const destinations=['','cash','deposit','fund'];x.p=Array.from({length:3},(_,i)=>{const row=(session.plan||[])[i]||{};return [numeric(row.amount),Math.max(0,destinations.indexOf(row.destination))];});x.r=session.risk===true?1:0;}
    if(['flags','pause','security'].includes(id)){x.m=mask(session.selected)&15;x.h=session.helpSeen===true?1:0;}
    entry.x=x;return entry;
  }
  function decode(key,e) {
    const session=base(key),id=key.split(':')[0],x=e.x||{};
    session.step=e.s;session.answers={...e.a};session.checked=Object.fromEntries(Array.from({length:6},(_,i)=>[i,!!(e.c&(1<<i))]));
    if(id==='money'){['transport','personal','reserve','goal'].forEach((k,i)=>session.allocation[k]=x.l[i]===null?NaN:x.l[i]);session.transferred=!!x.t;}
    if(id==='bank'){session.termsSeen=unpackMask(x.v,7);session.termsOpen=unpackMask(x.o,7);}
    if(id==='business'){session.simPrice=x.p;session.simSeen=!!x.v;}
    if(id==='portfolio'){session.plan=x.p.map(([amount,destination])=>({amount:amount===null?'':amount,destination:['','cash','deposit','fund'][destination]}));session.risk=!!x.r;}
    if(['flags','pause','security'].includes(id)){session.selected=Object.fromEntries(unpackMask(x.m,4).map((selected,i)=>[i,selected]));session.helpSeen=!!x.h;}
    return session;
  }
  function validEntry(key,e) {
    if(!e||!integer(e.s,0,5)||!e.a||Array.isArray(e.a)||!integer(e.c,0,63)||!e.x)return false;
    if(Object.keys(e).some(k=>!['s','a','c','x'].includes(k))||Object.keys(e.a).some(k=>!/^\d$/.test(k)||!integer(Number(k),0,5)||!integer(e.a[k],0,5)))return false;
    const id=key.split(':')[0],x=e.x;
    const finite=v=>v===null||(typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=1000000);
    if(id==='money'&&(!Array.isArray(x.l)||x.l.length!==4||!x.l.every(finite)||!integer(x.t,0,1)||Object.keys(x).some(k=>!['l','t'].includes(k))))return false;
    if(id==='bank'&&(!integer(x.v,0,127)||!integer(x.o,0,127)||Object.keys(x).some(k=>!['v','o'].includes(k))))return false;
    if(id==='business'&&(![45,50].includes(x.p)||!integer(x.v,0,1)||Object.keys(x).some(k=>!['p','v'].includes(k))))return false;
    if(id==='portfolio'&&(!Array.isArray(x.p)||x.p.length!==3||x.p.some(r=>!Array.isArray(r)||r.length!==2||!finite(r[0])||!integer(r[1],0,3))||!integer(x.r,0,1)||Object.keys(x).some(k=>!['p','r'].includes(k))))return false;
    if(['flags','pause','security'].includes(id)&&(!integer(x.m,0,15)||!integer(x.h,0,1)||Object.keys(x).some(k=>!['m','h'].includes(k))))return false;
    return true;
  }
  function validate(value) {
    if(value==null)return {v:1,s:{}};
    if(!value||value.v!==1||!value.s||Array.isArray(value.s)||Object.keys(value).some(k=>!['v','s'].includes(k)))return null;
    const entries=Object.entries(value.s);if(entries.length>18||entries.some(([key,e])=>!allowed.has(key)||!validEntry(key,e)))return null;
    try {const copy=clone(value);return JSON.stringify(copy).length<=4096?copy:null;}catch(_){return null;}
  }
  let state=validate(raw)||{v:1,s:{}};
  return {
    get(key){return allowed.has(key)&&Object.hasOwn(state.s,key)?decode(key,state.s[key]):null;},
    set(key,session){const entry=encode(key,session);if(!entry||!validEntry(key,entry))return false;const next={v:1,s:{...state.s,[key]:entry}};if(JSON.stringify(next).length>4096)return false;if(JSON.stringify(state.s[key])===JSON.stringify(entry))return false;state=next;onChange();return true;},
    delete(key){if(!Object.hasOwn(state.s,key))return false;const entries={...state.s};delete entries[key];state={v:1,s:entries};onChange();return true;},
    getState(){return clone(state);},
    restore(value){const next=validate(value);if(!next)return false;const changed=JSON.stringify(next)!==JSON.stringify(state);state=next;return changed;},
    touch(key){return this.get(key);}
  };
}

/* Local cache keeps old standalone consumers usable; persistent reads never use stale aliases. */
function createSaveQuestCourseCache(store,moduleId) {
  const local=new Map(),canonical=key=>String(key).includes(':')?String(key):moduleId+':'+key;
  return {
    get(key){return store?store.get(canonical(key)):local.get(String(key));},
    set(key,value){local.set(String(key),value);return this;},
    save(key,value){local.set(String(key),value);if(store)store.set(canonical(key),value);},
    delete(key){local.delete(String(key));if(store)store.delete(canonical(key));}
  };
}

const SaveQuestCourseRuntime=Object.freeze({
  route(value){const routes=SaveQuestCourseRoutes[value.id];return routes&&routes[value.index]?[...routes[value.index]]:[0,1,2,3,4,5];},
  position(value,step){const route=this.route(value);return Math.max(0,route.indexOf(step))+1;},
  move(value,step,direction){const route=this.route(value),index=route.indexOf(step);return route[Math.max(0,Math.min(route.length-1,index+direction))];},
  mark(dialog,value,step){const route=this.route(value);dialog.dataset.courseStep=String(step);dialog.dataset.courseRoute=route.join(',');dialog.dataset.coursePosition=String(this.position(value,step));dialog.dataset.courseCount=String(route.length);},
  fields(body,feedbackId,invalid){if(!body||typeof body.querySelectorAll!=='function')return;body.querySelectorAll('input,select').forEach(field=>{field.setAttribute('aria-describedby',feedbackId);field.setAttribute('aria-invalid',String(!!invalid));});},
  present(root,dialog,prefix,session,review,resetScroll){
    const title=root.querySelector('#'+prefix+'-title'),body=root.querySelector('#'+prefix+'-body'),feedbackId=prefix+'-feedback';
    if(title&&typeof title.setAttribute==='function'){title.setAttribute('tabindex','-1');title.setAttribute('autofocus','');}
    this.fields(body,feedbackId,!review&&!!session.feedback[session.step]&&!session.ready[session.step]);
    if(dialog.open&&resetScroll){dialog.scrollTop=0;if(typeof title.focus==='function')title.focus({preventScroll:true});}
  },
  restore(session,value,quizzes,correct){
    const checked=session.checked||Object.fromEntries(Object.entries(session.feedback||{}).map(([step,text])=>[step,!!text]));session.ready={};session.feedback={};delete session.checked;
    for(const [step,index]of Object.entries(session.answers||{})){
      const quiz=quizzes[value.index+':'+step]||quizzes[value.id+':'+step];
      if(!quiz)continue;
      if(!quiz.answers[index]){delete session.answers[step];continue;}
      session.ready[step]=correct(quiz,index);session.feedback[step]=(quiz.feedback&&quiz.feedback[index]||'')+(quiz.solution?' '+quiz.solution:'');
    }
    const route=this.route(value);if(!route.includes(session.step))session.step=route.find(step=>step>=session.step)||0;
    return checked;
  },
  guard(session,value,canContinue){const step=session.step,route=this.route(value);for(const candidate of route){if(candidate>=step)break;session.step=candidate;if(!canContinue())return;}session.step=step;}
});
