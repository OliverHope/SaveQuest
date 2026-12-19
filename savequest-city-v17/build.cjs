'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const destination='/Users/dmbekh/.codex/visualizations/2026/11/11/01a1cbbf-d643-7511-a217-edcc8bc72ad8/savequest-investment-city-v17.html';
const files=['practice.js','brand.js','avatars.js','course-state.js','rooms.js','safety-art.js','safety-course.js','money-art.js','money-course.js','bank-art.js','bank-course.js','reports.js','orders.js','investor.js','hub-model.js','hub-charts.js','hub.js','debt-art.js','debt-course.js','equity-art.js','equity-course.js','portfolio-art.js','portfolio-course.js','fallback.js','scene.js','icons.js','app.js'];
const sources=files.map(name=>{
  const source=fs.readFileSync(path.join(__dirname,name),'utf8');
  new vm.Script(source,{filename:name});
  return source;
});
const script=sources.join('\n\n');
new vm.Script(script,{filename:'savequest-v17-inline.js'});
const html=fs.readFileSync(path.join(__dirname,'shell.html'),'utf8')+'\n<style>\n'+fs.readFileSync(path.join(__dirname,'app.css'),'utf8')+'\n'+['hub.css','reports.css','orders.css','investor.css'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n')+'\n</style>\n'+'\n<script>\n'+script+'\n</script>\n';
if(Buffer.byteLength(html)>1024*1024)throw new Error('Visualization exceeds 1 MiB');
if(/<!doctype|<\/?(?:html|head|body)(?:\s|>)/i.test(html))throw new Error('Expected an inline fragment without a document wrapper');
fs.writeFileSync(destination,html);
if(fs.readFileSync(destination,'utf8')!==html)throw new Error('Built visualization readback differs from source');
console.log(JSON.stringify({path:destination,bytes:Buffer.byteLength(html),sources:files.length}));
