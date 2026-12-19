/* Offline interaction smoke test. No browser, network, or external dependencies. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const decode=s=>String(s).replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
class E {
  constructor(tag='div',attrs={}) { this.tagName=tag.toLowerCase();this.attributes={...attrs};this.children=[];this.parentNode=null;this.listeners={};this._text='';this.hidden='hidden' in attrs;this.disabled='disabled' in attrs;this.open='open' in attrs;this.style={setProperty:(k,v)=>this.style[k]=v};this.dataset=new Proxy({}, {get:(_,key)=>this.attributes['data-'+String(key).replace(/[A-Z]/g,c=>'-'+c.toLowerCase())],set:(_,key,v)=>(this.attributes['data-'+String(key).replace(/[A-Z]/g,c=>'-'+c.toLowerCase())]=String(v),true)});const owner=this;this.classList={contains:c=>owner.className.split(/\s+/).includes(c),add:(...cs)=>owner.className=[...new Set(owner.className.split(/\s+/).filter(Boolean).concat(cs))].join(' '),remove:(...cs)=>owner.className=owner.className.split(/\s+/).filter(c=>!cs.includes(c)).join(' '),toggle(c,force){const has=this.contains(c),add=force===undefined?!has:!!force;add?this.add(c):this.remove(c);return add;}}; }
  get id(){return this.attributes.id||''} set id(v){this.attributes.id=v}
  get name(){return this.attributes.name||''} set name(v){this.attributes.name=String(v)}
  get type(){return this.attributes.type||''} set type(v){this.attributes.type=String(v)}
  get open(){return 'open' in this.attributes} set open(v){if(v)this.attributes.open='';else delete this.attributes.open}
  get checked(){return this._checked===undefined?'checked' in this.attributes:this._checked} set checked(v){this._checked=!!v}
  get className(){return this.attributes.class||''} set className(v){this.attributes.class=String(v)}
  setAttribute(k,v){this.attributes[k]=String(v)} getAttribute(k){return this.attributes[k]??null}
  removeAttribute(k){delete this.attributes[k]}
  get value(){if(this._value!==undefined)return this._value;if(this.tagName==='select'){const options=this.querySelectorAll('option');return (options.find(option=>option.getAttribute('selected')!==null)||options[0])?.value||'';}return this.attributes.value||''} set value(v){this._value=String(v)}
  get valueAsNumber(){return this.value.trim()===''?NaN:Number(this.value)}
  get textContent(){return this._text+this.children.map(c=>c.textContent).join('')} set textContent(v){this.children.forEach(c=>c.parentNode=null);this._text=String(v);this.children=[]}
  get innerHTML(){return this._html||''} set innerHTML(v){this.children.forEach(c=>c.parentNode=null);this._html=String(v);this._text='';this.children=[];parse(String(v),this)}
  get parentElement(){return this.parentNode&&this.parentNode.tagName!=='document'?this.parentNode:null}
  set outerHTML(value){const parent=this.parentNode;if(!parent)return;const index=parent.children.indexOf(this);if(index<0)return;const fragment=new E('fragment');parse(String(value),fragment);for(const child of fragment.children)child.parentNode=parent;parent.children.splice(index,1,...fragment.children);this.parentNode=null;}
  appendChild(c){c.parentNode=this;this.children.push(c);return c} replaceChildren(...cs){this.children.forEach(c=>c.parentNode=null);this.children=[];this._text='';cs.forEach(c=>this.appendChild(c))}
  append(...items){items.forEach(item=>{if(typeof item==='string'){const text=new E('#text');text.textContent=item;this.appendChild(text);}else this.appendChild(item);});}
  contains(node){for(let current=node;current;current=current.parentNode)if(current===this)return true;return false}
  focus(){let owner=this;while(owner.parentNode)owner=owner.parentNode;owner.activeElement=this;}
  matches(sel){if(sel.includes(','))return sel.split(',').some(part=>this.matches(part.trim()));if(sel==='*')return true;const tag=sel.match(/^[a-z][\w-]*/i);if(tag&&this.tagName!==tag[0].toLowerCase())return false;for(const m of sel.matchAll(/#([\w-]+)/g))if(this.id!==m[1])return false;for(const m of sel.matchAll(/\.([\w-]+)/g))if(!this.classList.contains(m[1]))return false;for(const m of sel.matchAll(/\[([\w-]+)(?:=["']?([^\]"']+)["']?)?\]/g)){if(!(m[1] in this.attributes))return false;if(m[2]!==undefined&&this.attributes[m[1]]!==m[2])return false;}return true}
  querySelectorAll(selector){if(selector.includes(','))return [...new Set(selector.split(',').flatMap(part=>this.querySelectorAll(part.trim())))];const parts=selector.trim().split(/\s+/),all=[];const walk=e=>{for(const child of e.children){if(child.matches(parts.at(-1))){let p=child.parentNode,ok=true;for(let i=parts.length-2;i>=0;i--){while(p&&!p.matches(parts[i]))p=p.parentNode;if(!p){ok=false;break}p=p.parentNode;}if(ok)all.push(child);}walk(child)}};walk(this);return all}
  querySelector(sel){return this.querySelectorAll(sel)[0]||null} closest(sel){for(let e=this;e;e=e.parentNode)if(e.matches(sel))return e;return null}
  addEventListener(type,handler,options){const target=options===true||options&&options.capture?(this.captureListeners??={}):this.listeners;(target[type]??=[]).push(handler)}
  removeEventListener(type,handler,options){const target=options===true||options&&options.capture?(this.captureListeners??={}):this.listeners;target[type]=(target[type]||[]).filter(fn=>fn!==handler)}
  dispatchEvent(event){event.target??=this;event.preventDefault??=()=>{event.defaultPrevented=true};event.stopPropagation??=()=>{event.cancelBubble=true};const path=[];for(let e=this;e;e=e.parentNode)path.push(e);for(const e of path.slice().reverse()){event.currentTarget=e;(e.captureListeners?.[event.type]||[]).forEach(fn=>fn(event));if(event.cancelBubble)return !event.defaultPrevented;}for(const e of path){event.currentTarget=e;(e.listeners[event.type]||[]).forEach(fn=>fn(event));if(event.cancelBubble||event.bubbles===false)break;}return !event.defaultPrevented}
  click(){if(this.disabled)return;const event={type:'click'};this.dispatchEvent(event);if(event.defaultPrevented)return;if(this.tagName==='button'&&(this.type||'submit')==='submit'){const form=this.closest('form');if(form)form.requestSubmit(this);}else if(this.tagName==='summary'&&this.parentNode?.tagName==='details'){this.parentNode.open=!this.parentNode.open;this.parentNode.dispatchEvent({type:'toggle',bubbles:false});}}
  requestSubmit(submitter){this.dispatchEvent({type:'submit',submitter});}
  showModal(){this.open=true}
  close(){if(!this.open)return;this.open=false;this.dispatchEvent({type:'close',bubbles:false})}
}
function parse(html,parent){const stack=[parent],voids=new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);for(const token of html.match(/<!--[\s\S]*?-->|<[^>]*>|[^<]+/g)||[]){if(token.startsWith('<!--')||token.startsWith('<!'))continue;if(token.startsWith('</')){const tag=token.slice(2,-1).trim().toLowerCase();for(let i=stack.length-1;i>0;i--)if(stack[i].tagName===tag){stack.length=i;break}continue}if(token.startsWith('<')){const m=token.match(/^<([\w:-]+)([\s\S]*?)\/?\s*>$/);if(!m)continue;const attrs={};for(const a of m[2].matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))attrs[a[1]]=decode(a[2]??a[3]??a[4]??'');const e=new E(m[1],attrs);stack.at(-1).appendChild(e);if(!voids.has(e.tagName)&&!token.endsWith('/>'))stack.push(e);}else stack.at(-1)._text+=decode(token);}}
const moduleIds=['money','bank','debt','business','portfolio','flags','pause','security'];
const harnesses=[];
function makeHarness(stored=null,config={}){
  const doc=new E('document');
  parse(fs.readFileSync(path.join(__dirname,'shell.html'),'utf8').split('<style>')[0],doc);
  doc.createElement=tag=>new E(tag);doc.getElementById=id=>doc.querySelector('#'+id);
  let saved=null,saveCalls=0;const globalListeners={};
  let now=Number(config.now)||0,timerId=1;const jobs=new Map();
  const schedule=(fn,delay,repeat)=>{const id=timerId++;jobs.set(id,{fn,at:now+Math.max(1,Number(delay)||1),delay:Math.max(1,Number(delay)||1),repeat});return id;};
  class ClockDate extends Date {constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
  const timers={setInterval:(fn,delay)=>schedule(fn,delay,true),clearInterval:id=>jobs.delete(id),setTimeout:(fn,delay)=>schedule(fn,delay,false),clearTimeout:id=>jobs.delete(id)};
  doc.visibilityState='visible';doc.hidden=false;

  const win={openai:{widgetState:stored?{privateContent:JSON.parse(JSON.stringify(stored))}:undefined,setWidgetState:s=>{saved=JSON.parse(JSON.stringify(s));saveCalls++;return Promise.resolve()}},addEventListener:(type,fn)=>(globalListeners[type]??=[]).push(fn)};
  win.removeEventListener=(type,fn)=>{globalListeners[type]=(globalListeners[type]||[]).filter(item=>item!==fn);};
  if(config.online)win.SaveQuestOnline=config.online;
  Object.assign(win,timers,{Date:ClockDate,performance:{now:()=>now},document:doc});
  const artCalls=[];
  const context=vm.createContext({document:doc,window:win,console,TextEncoder,__artCalls:artCalls,SaveQuestOnline:config.online,Date:ClockDate,performance:{now:()=>now},...timers});
  for(const file of ['practice.js','brand.js','avatars.js','course-state.js','rooms.js','safety-art.js','safety-course.js','money-art.js','money-course.js','bank-art.js','bank-course.js','reports.js','orders.js','investor.js','hub-model.js','hub-charts.js','hub.js','debt-art.js','debt-course.js','equity-art.js','equity-course.js','portfolio-art.js','portfolio-course.js','fallback.js','icons.js','app.js']){
    vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),context,{filename:file,importModuleDynamically:()=>Promise.reject(new Error('Offline test: WebGL import intentionally unavailable'))});
    if(file==='money-art.js')vm.runInContext(`
      const originalRoomArt=renderSaveQuestRoom,originalMoneyArt=renderMoneyLessonArt;
      renderSaveQuestRoom=(id,index,status)=>{__artCalls.push({id,index,status});return originalRoomArt(id,index,status);};
      renderMoneyLessonArt=(index,status)=>{__artCalls.push({id:'money',index,status});return originalMoneyArt(index,status);};
    `,context);
    if(file==='bank-art.js')vm.runInContext(`
      const originalBankArt=renderBankLessonArt;
      renderBankLessonArt=(index,status)=>{__artCalls.push({id:'bank',index,status});return originalBankArt(index,status);};
    `,context);
  }
  const h={doc,context,artCalls,$:id=>doc.getElementById(id),get saved(){return saved},get saveCalls(){return saveCalls}};
  h.advanceTime=ms=>{const target=now+ms;let count=0;while(true){let chosen=null;for(const [id,job]of jobs)if(job.at<=target&&(!chosen||job.at<chosen.job.at))chosen={id,job};if(!chosen)break;if(++count>100000)throw new Error('Fake timer loop limit');now=chosen.job.at;if(chosen.job.repeat)chosen.job.at+=chosen.job.delay;else jobs.delete(chosen.id);chosen.job.fn();}now=target;};
  h.setVisibility=hidden=>{doc.hidden=!!hidden;doc.visibilityState=hidden?'hidden':'visible';doc.dispatchEvent({type:'visibilitychange',bubbles:false});};
  h.emitWindow=(type,event={})=>(globalListeners[type]||[]).forEach(fn=>fn({type,...event}));
  Object.defineProperty(h,'timerCount',{get:()=>jobs.size});
  h.text=id=>h.$(id).textContent;h.click=id=>h.$(id).click();h.snap=()=>h.saved.privateContent;
  h.enter=id=>{const target=h.$('sqb-board-fallback').querySelector('[data-module="'+id+'"]');assert(target,'module hit target '+id);target.click();};
  h.progress=(n,message)=>assert.equal(h.text('sqb-total-progress'),n+' / 18',message);
  h.restore=snapshot=>(globalListeners['openai:set_globals']||[]).forEach(fn=>fn({detail:{globals:{widgetState:{privateContent:snapshot}}}}));
  harnesses.push(h);return h;
}

function courseRoute(dialog){const raw=dialog.dataset&&dialog.dataset.courseRoute;assert.equal(typeof raw,'string','controller exposes its actual route');const route=raw.split(',').map(Number);assert(route.length>=2&&route.every(Number.isInteger)&&new Set(route).size===route.length,'valid distinct logical course steps');return route;}
function stepLabel(dialog,logical){const route=courseRoute(dialog),index=route.indexOf(logical);assert(index>=0,'logical step is in the actual route');return (index+1)+' / '+route.length;}
module.exports={E,parse,makeHarness,courseRoute,stepLabel};
