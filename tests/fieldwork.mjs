import {build} from 'esbuild';
import assert from 'node:assert/strict';
const b=await build({entryPoints:['src/projects/fieldwork.ts'],bundle:true,format:'esm',write:false});
const x=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
assert.deepEqual(x.instruments.parking.map(x.reading),[40,25]);
assert.deepEqual(x.instruments.bridge.map(x.reading),[12,2]);
for(const mission of ['bridge','parking']){
 assert.equal(x.guides[mission].length,2);
 for(const g of x.guides[mission])assert.equal(g.lines.length,7);
 for(let index=0;index<2;index++){
  let s={index,step:0};assert.equal(x.capture(s),s);assert.equal(x.aim(s,'end'),s);
  s=x.aim(s,'start');assert.equal(s.step,1);assert.equal(x.aim(s,'start'),s);assert.equal(x.capture(s),s);
  s=x.aim(s,'end');assert.equal(s.step,2);s=x.capture(s);assert.equal(s.step,3);assert.equal(x.capture(s),s);
 }
}
for(let count of [1,2,30,40])for(let i=0;i<count;i++){assert.equal(x.reveal(0,i,count),0);assert.equal(x.reveal(1,i,count),1);let prev=0;for(let k=0;k<=100;k++){const val=x.eased(x.reveal(k/100,i,count));assert(val>=prev&&val<=1);prev=val}}
console.log('PASS field instruments: exact model measurements, ordered target lock, capture gating, guide dialogue coverage and bounded monotonic construction animation.');
