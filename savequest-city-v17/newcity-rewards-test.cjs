/* Offline view-adapter checks. The SVG preview is a CPU rendering, not a browser screenshot. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {E,parse}=require('./test-harness.cjs');
const main=['money','bank','debt','business','portfolio'],side=['flags','pause','security'];
const context=vm.createContext({console});vm.runInContext(fs.readFileSync(__dirname+'/fallback.js','utf8'),context);
const html=vm.runInContext('renderSaveQuestBoardFallback()',context),doc=new E('div');parse(html,doc);
const rewardGroups=doc.querySelectorAll('[data-city-reward]');assert.equal(rewardGroups.length,5);
assert.deepEqual(rewardGroups.map(e=>e.dataset.cityReward).sort(),[...main].sort());
const ids=doc.querySelectorAll('[id]').map(e=>e.id);assert.equal(ids.length,new Set(ids).size,'all SVG IDs are unique');
assert.equal(doc.querySelectorAll('[data-city-target]').length,8);assert.equal(doc.querySelectorAll('button[data-module]').length,8);assert.equal(doc.querySelectorAll('[data-lesson-lock]').length,18);
const distinct=[];for(const g of rewardGroups){assert.equal(g.getAttribute('style'),'display:none');assert.equal(g.getAttribute('aria-hidden'),'true');assert.equal(g.getAttribute('pointer-events'),'none');assert.equal(g.getAttribute('focusable'),'false');assert.equal(g.querySelectorAll('button,input,a,[tabindex],[data-city-target],[data-lesson-lock]').length,0);assert.equal(g.querySelectorAll('text').length,0,'no lesson answers or amounts appear in rewards');distinct.push(g.children.length);}assert(new Set(distinct).size>=3,'landmarks receive distinct decorative arrangements');
// A small Three adapter stub executes the actual scene code without WebGL or a browser.
class V{constructor(x=0,y=0,z=0){this.set(x,y,z);}set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}setScalar(n){return this.set(n,n,n);}copy(o){return this.set(o.x,o.y,o.z);}project(){this.x/=80;this.y/=80;return this;}applyMatrix4(){return this;}}
class O{constructor(){this.position=new V();this.rotation=new V();this.scale=new V(1,1,1);this.children=[];this.userData={};this.visible=true;this.matrix={clone:()=>({})};}add(...items){items.forEach(o=>{this.children.push(o);o.parent=this;});}traverse(fn){fn(this);this.children.forEach(o=>o.traverse(fn));}updateMatrix(){}updateMatrixWorld(){}}
class Geo{dispose(){this.disposed=true;}}
let serial=0;class Color{constructor(v){this.value=v;}set(v){this.value=v;}}
class Material{constructor(options){Object.assign(this,options);this.color=new Color(options.color);this.emissive=new Color(options.emissive||'#000');this.uuid='m'+serial++;}dispose(){}}
class Mesh extends O{constructor(g,m){super();this.geometry=g;this.material=m;this.isMesh=true;}}
class Instanced extends Mesh{constructor(g,m,n){super(g,m);this.count=n;this.instanceMatrix={};}setMatrixAt(){}computeBoundingSphere(){}}
class Light extends O{constructor(){super();this.target=new O();this.shadow={camera:{},mapSize:{set(){}},};}}
class Camera extends O{constructor(){super();this.matrixWorldInverse={};}lookAt(){}updateProjectionMatrix(){}}
class Renderer{constructor(){this.domElement=new E('canvas');this.domElement.getBoundingClientRect=()=>({left:0,top:0,width:900,height:600});this.domElement.remove=()=>{};this.shadowMap={};}setPixelRatio(){}setSize(){}render(){}dispose(){}}
const THREE={Scene:O,Group:O,Object3D:O,Mesh,InstancedMesh:Instanced,Vector3:V,Vector2:V,Color,MeshStandardMaterial:Material,BoxGeometry:Geo,IcosahedronGeometry:Geo,CylinderGeometry:Geo,TorusGeometry:Geo,SphereGeometry:Geo,HemisphereLight:Light,DirectionalLight:Light,OrthographicCamera:Camera,WebGLRenderer:Renderer,Raycaster:class{setFromCamera(){}intersectObjects(){return [];}},MathUtils:{clamp:(n,a,b)=>Math.max(a,Math.min(b,n))}};
const dom=new E('main'),host=new E('div');dom.append(host);host.getBoundingClientRect=()=>({width:900,height:600});
const document={createElement(tag){const e=new E(tag);e.remove=()=>{};return e;},createTextNode(text){const e=new E('#text');e.textContent=text;return e;}};
const motion={matches:true,addEventListener(){},removeEventListener(){}};
const sceneContext=vm.createContext({console,document,window:{devicePixelRatio:1,matchMedia:()=>motion},getComputedStyle:()=>({position:'relative'}),ResizeObserver:class{observe(){}disconnect(){}},requestAnimationFrame:()=>1,cancelAnimationFrame(){}});
const sceneSource=fs.readFileSync(__dirname+'/scene.js','utf8');vm.runInContext(sceneSource.replace('setState: updateState,','__records:buildings,__pickables:pickables,setState: updateState,'),sceneContext);
const selected=[],city=sceneContext.buildSaveQuestCity(THREE,host,id=>selected.push(id));
assert.equal(city.__records.size,8);for(const[id,r]of city.__records){assert.equal(r.windows.length,side.includes(id)?1:3);if(main.includes(id)){assert(r.rewardGroup);assert.equal(r.rewardGroup.visible,false);assert(r.rewardGroup.children.length>8);r.rewardGroup.traverse(o=>assert.equal(o.userData.cityReward,id));}else assert.equal(r.rewardGroup,undefined);}
assert(city.__pickables.length>0);assert(city.__pickables.every(o=>!o.userData.cityReward&&!o.userData.lessonLock));
city.setState({prototypeToolsAccess:true,prototypeAccess:true,completedModules:[]});for(const id of main)assert.equal(city.__records.get(id).rewardGroup.visible,false,'prototype access is not completion');
for(const id of main){city.setState({completedModules:[id]});for(const key of main)assert.equal(city.__records.get(key).rewardGroup.visible,key===id);}
city.setState({completedModules:[...main,...side]});for(const id of main)assert.equal(city.__records.get(id).rewardGroup.visible,true);city.setState({completedModules:[]});for(const id of main)assert.equal(city.__records.get(id).rewardGroup.visible,false,'host rewind removes the visual upgrade');
const lockStates=Object.fromEntries([...main,...side].map(id=>[id,Array(side.includes(id)?1:3).fill('locked')]));city.setState({completedModules:[],lessonStates:lockStates});for(const r of city.__records.values())r.windows.forEach(w=>assert.equal(w.lock.visible,true));
// Compare the real SVG adapter with the real Three adapter for every window.
const {makeHarness}=require('./test-harness.cjs');
for(const done of [0,4,9,15]){
  const active=done===15?'flags:0':main[Math.floor(done/3)]+':'+done%3;
  const app=makeHarness({version:'module-buildings-city-v7',uiVersion:'city-financial-hub-v12',mainDone:done,sideDone:{flags:0,pause:0,security:0},active,selected:active.split(':')[0],window:done%3,view:'city'});
  app.enter('money');
  for(const view of ['building','city']){
    if(view==='city')app.doc.querySelector('.sqb-bottom-nav [data-action="city"]').click();
    const snapshot=app.snap(),lessonStates=Object.fromEntries([...main,...side].map(id=>[id,app.$('sqb-board-fallback').querySelectorAll('[data-lesson-window]').filter(node=>node.dataset.lessonWindow.startsWith(id+':')).map(node=>node.dataset.windowState)]));
    city.setState({selectedModule:view==='building'?snapshot.selected:null,currentModule:active.split(':')[0],currentLessonIndex:Number(active.split(':')[1]),completedModules:main.filter((id,index)=>done>=(index+1)*3),lessonStates});
    for(const [id,record]of city.__records){
      record.windows.forEach((window,index)=>{
        const svg=app.$('sqb-board-fallback').querySelector('[data-lesson-window="'+id+':'+index+'"]');assert(svg,'SVG window '+id+':'+index);
        assert.equal(window.material.color.value,svg.querySelector('.sq-city-lesson-glass').getAttribute('fill'),'SVG/Three window color parity '+id+':'+index+' '+view);
        assert.equal(window.lock.visible,svg.dataset.windowState==='locked');
      });
      const marker=app.$('sqb-board-fallback').querySelector('[data-module="'+id+'"]');
      assert.equal(record.marker.getAttribute('aria-pressed'),marker.getAttribute('aria-pressed'));assert.equal(record.marker.getAttribute('aria-current'),marker.getAttribute('aria-current'));
      assert.match(marker.getAttribute('aria-label'),/lesson windows/);
    }
  }
}
city.__records.get('money').marker.dispatchEvent({type:'click',stopPropagation(){}});assert.deepEqual(selected,['money'],'landmark selection remains unchanged');city.dispose();
console.log('PASS city rewards: 5 actual-completion upgrades; rewind; no reward hit targets; 18 SVG/Three window color/lock states and accessible markers agree across progression and selection; unique SVG IDs.');
if(process.argv.includes('--preview'))(async()=>{const sharp=require('/Users/dmbekh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');const svg=html.slice(0,html.indexOf('</svg>')+6),after=svg.replace(/(data-city-reward="[^"]+"[^>]*style=")display:none/g,'$1display:inline');const images=await Promise.all([svg,after].map(s=>sharp(Buffer.from(s)).resize(840,600).png().toBuffer()));await sharp({create:{width:1680,height:600,channels:4,background:'#edf0e3'}}).composite(images.map((input,index)=>({input,left:index*840,top:0}))).png().toFile('/tmp/savequest-city-rewards-before-after.png');console.log('CPU SVG preview: /tmp/savequest-city-rewards-before-after.png (before left, completed right).');})().catch(error=>{console.error(error);process.exitCode=1;});
