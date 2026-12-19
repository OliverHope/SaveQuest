/* Standalone icon coverage and native controls; no browser, network or library. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {E,parse,makeHarness}=require('./test-harness.cjs');
const source=fs.readFileSync(__dirname+'/icons.js','utf8');
const names=new Set();
for(const name of fs.readdirSync(__dirname).filter(name=>name.endsWith('.js')&&name!=='icons.js'||name==='shell.html')){
  const text=fs.readFileSync(__dirname+'/'+name,'utf8');
  for(const match of text.matchAll(/data-lucide=["']([a-z][a-z0-9-]*)["']/g))names.add(match[1]);
  for(const match of text.matchAll(/\bicon\(['"]([a-z][a-z0-9-]*)['"]\)/g))names.add(match[1]);
  for(const match of text.matchAll(/\bicon:\s*['"]([a-z][a-z0-9-]*)['"]/g))names.add(match[1]);
}
assert(names.has('x'));assert(names.has('wallet'));assert(names.has('shield-check'));assert(names.size>=19);
const doc=new E('document');parse('<main>'+[...names].map(name=>'<i data-lucide="'+name+'" aria-hidden="true"></i>').join('')+'</main>',doc);
const context=vm.createContext({document:doc});vm.runInContext(source,context);context.lucide.createIcons({attrs:{width:18,height:18}});
function visibleIcon(placeholder){const svg=placeholder.querySelector('svg');assert(svg,placeholder.getAttribute('data-lucide')+' has a rendered SVG');assert.equal(svg.getAttribute('viewBox'),'0 0 24 24');assert.equal(svg.getAttribute('stroke'),'currentColor');assert.equal(svg.getAttribute('aria-hidden'),'true');assert.equal(svg.getAttribute('focusable'),'false');assert(svg.querySelector('path,rect,circle,ellipse,polyline,polygon,line'));assert.equal(svg.querySelectorAll('[id],image,use,script,foreignObject').length,0);assert.equal(svg.getAttribute('id'),null);return svg;}
for(const placeholder of doc.querySelectorAll('[data-lucide]')){const svg=visibleIcon(placeholder);assert.equal(svg.getAttribute('width'),'18');assert.equal(svg.getAttribute('height'),'18');}
const first=doc.querySelector('svg');context.lucide.createIcons({attrs:{width:16,height:16}});assert.equal(doc.querySelector('svg'),first,'repeated root scans preserve existing icons');
const dynamic=new E('i',{'data-lucide':'x'});doc.children[0].appendChild(dynamic);context.lucide.createIcons();assert.equal(visibleIcon(dynamic).getAttribute('width'),'24','new content is rendered by the next existing icon call');
dynamic.setAttribute('data-lucide','check');context.lucide.createIcons({attrs:{width:16,height:16}});assert.equal(dynamic.getAttribute('data-sq-icon-rendered'),'check');assert.equal(visibleIcon(dynamic).getAttribute('width'),'16');
let calls=0;const supplied={createIcons(){calls++;}},host=vm.createContext({document:doc,lucide:supplied});vm.runInContext(source,host);assert.equal(host.lucide,supplied,'existing host Lucide is preserved');assert.equal(calls,0);
const noDocument=vm.createContext({});vm.runInContext(source,noDocument);noDocument.lucide.createIcons();
const fixture=mainDone=>({version:'module-buildings-city-v7',uiVersion:'city-financial-hub-v14',mainDone,sideDone:{flags:0,pause:0,security:0},active:mainDone?'bank:0':'money:0',selected:mainDone?'bank':'money',window:0,view:'city',prototypeAccess:false,prototypeDone:[]});
for(const [id,prefix,done]of [['money','sqm',0],['bank','sqk',3]]){
  const h=makeHarness(fixture(done));vm.runInContext(source,h.context);vm.runInContext('lucide.createIcons({attrs:{width:16,height:16}})',h.context);
  const close=h.$(prefix+'-close'),label=close.getAttribute('aria-label');visibleIcon(close.querySelector('[data-lucide="x"]'));assert.equal(close.textContent,'','icon-only close control is covered by the local SVG');
  h.enter(id);h.click('sqb-lesson-action');assert.equal(h.$(prefix+'-dialog').open,true);assert.equal(h.$(prefix+'-close'),close);assert.equal(close.getAttribute('aria-label'),label);visibleIcon(close.querySelector('[data-lucide="x"]'));h.click(prefix+'-close');assert.equal(h.$(prefix+'-dialog').open,false,'the original native close listener is preserved');
  const empty=h.doc.querySelectorAll('button').filter(button=>button.querySelector('[data-lucide]')&&!button.textContent.trim()&&!button.querySelector('svg'));assert.equal(empty.length,0,'standalone icon controls are not empty');h.emitWindow('pagehide');
}
assert.equal(/fetch\(|https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(source),false,'the fallback makes no external request');
console.log('PASS local icons: '+names.size+' current source icons, dynamic/idempotent rendering, existing host preserved, accessible native Money/Bank closes and no empty standalone icon controls.');
