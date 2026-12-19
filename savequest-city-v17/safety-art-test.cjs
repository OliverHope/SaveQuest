/* CPU-only SVG checks and a three-scene review sheet. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const c=vm.createContext({});const source=fs.readFileSync(path.join(__dirname,'safety-art.js'),'utf8');vm.runInContext(source,c);
assert(Buffer.byteLength(source)<35000,'safety art source must stay under 35 KB');
const ids=new Set(),outputs=[];
for(const id of ['flags','pause','security']) for(const status of ['current','revealed','completed']) {
  const svg=c.renderSafetyLessonArt(id,status),local=new Set();assert(svg.startsWith('<svg'));assert(svg.includes('viewBox="0 0 960 540"'));assert(svg.includes('role="img"'));assert(svg.includes('aria-label='));assert(!/<image\b|<foreignObject\b|<input\b|(?:href|src)=["\']https?:|data:/i.test(svg));
  for(const match of svg.matchAll(/\bid="([^"]+)"/g)) {assert(!ids.has(match[1]),'IDs remain unique across calls');ids.add(match[1]);local.add(match[1]);}
  for(const match of svg.matchAll(/url\(#([^\)]+)\)/g)) assert(local.has(match[1]),'gradient/filter has a definition');
  const labels=[...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m=>m[1]);assert(labels.every(value=>value==='EXAMPLE'),'only fictional example labels');assert(!/password|PIN|[0-9]{4,}/.test(labels.join(' ')),'no access secrets or long example codes');
  assert(!/100|150|HTTPS|risk-free|guaranteed|password|email address|approve|decline/i.test(labels.join(' ')),'no lesson answers in labels');
  if(status==='current')outputs.push(svg);
}
assert.equal(new Set(outputs.map(s=>s.match(/aria-label="([^"]*)"/)[1])).size,3,'each scene has a distinct description');
console.log('PASS safety art: three distinct 960×540 local SVG scenes; unique IDs; valid references; no answer/data-input leaks; '+Buffer.byteLength(source)+' bytes.');
if(process.argv.includes('--preview')) (async()=>{
  const sharp=require('/Users/dmbekh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp'),parts=[];
  for(let i=0;i<outputs.length;i++)parts.push({input:await sharp(Buffer.from(outputs[i])).png().toBuffer(),top:i*540,left:0});
  await sharp({create:{width:960,height:1620,channels:4,background:'#FFF5DD'}}).composite(parts).png().toFile(path.join(__dirname,'safety-preview.png'));
  console.log('Rendered safety-preview.png with Sharp.');
})().catch(err=>{console.error(err);process.exitCode=1;});
