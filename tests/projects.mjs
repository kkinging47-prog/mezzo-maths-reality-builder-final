import {build} from 'esbuild';import assert from 'node:assert/strict';
const b=await build({entryPoints:['src/projects/simulation.ts'],bundle:true,format:'esm',write:false});const x=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const parking={...x.startParking,aisle:6,walkway:1.5,gate:true,accessible:true};
const bridge={...x.startBridge,type:'truss',length:16,width:2,height:2.5,pier:false,rails:true,ramp:true};
assert.equal(x.parkingMetrics(parking).parkingArea,1000);
assert.equal(x.parkingMetrics(parking).capacity,25);
assert.equal(x.parkingMetrics(parking).cost,46300);
assert.equal(x.evaluateParking(parking).parked,18);assert.equal(x.evaluateParking(parking).departed,6);assert(x.evaluateParking(parking).pass);
assert(!x.evaluateParking(x.startParking).pass);
assert(!x.evaluateParking({...parking,bayWidth:2.2}).pass);
assert(!x.evaluateParking({...parking,walkway:1}).pass);
assert(!x.evaluateParking({...parking,aisle:5}).pass);
assert.equal(x.bridgeMetrics(bridge).deckArea,32);
assert.equal(x.bridgeMetrics(bridge).clearance,.5);
assert.equal(x.bridgeMetrics(bridge).cost,60100);
assert(x.evaluateBridge(bridge).pass);assert.equal(x.evaluateBridge(bridge).crossed,16);
assert(!x.evaluateBridge(x.startBridge).pass);
assert.equal(x.evaluateBridge({...bridge,height:2}).crossed,0);
assert(!x.evaluateBridge({...bridge,pier:true}).pass);
assert(!x.evaluateBridge({...bridge,length:14}).pass);
assert(!x.evaluateBridge({...bridge,type:'beam'}).pass);
for(const [mission,design] of [['parking',parking],['bridge',bridge]]){
 let p=x.newProgress(mission);
 assert.strictEqual(x.construct(p),p);assert.strictEqual(x.present(p),p);
 for(let st=0;st<=3;st++){
  if(st===1){assert.strictEqual(x.advance(p,mission,x.tasks(mission,st,p.design)[0].correct),p);p={...p,surveyed:true}}
  if(st===2)p={...p,design};
  const q=x.tasks(mission,st,p.design);
  for(const t of q){assert.strictEqual(x.advance(p,mission,(t.correct+1)%4),p);p=x.advance(p,mission,t.correct)}
  assert.equal(p.stage,st+1)
 }
 p=x.construct(p);assert.equal(p.stage,5);assert.strictEqual(x.present(p),p);
 p=x.finishTest(p);assert(p.passed);assert.equal(p.attempts,1);p=x.present(p);assert.equal(p.stage,6);
 for(const t of x.tasks(mission,6,p.design))p=x.advance(p,mission,t.correct);
 assert(p.complete);p=x.revise(p);assert.equal(p.stage,2);assert(!p.built&&!p.tested&&!p.passed&&!p.complete)
}
let combinations=0,passes=0;
for(const angle of [45,60,90])for(const bayWidth of [2.2,2.4,2.5,2.8,3])for(const aisle of [4,5,6,7,8])for(const walkway of [1,1.5,2,2.5])for(const gate of [false,true])for(const accessible of [false,true]){
 const d={angle,bayWidth,aisle,walkway,gate,accessible},m=x.parkingMetrics(d),r=x.evaluateParking(d);combinations++;if(r.pass)passes++;
 assert.equal(x.parkingSlots(d).length,m.capacity);assert.equal(new Set(r.events.filter(e=>e.slot).map(e=>e.slot.x+':'+e.slot.z)).size,r.parked);
 assert.equal(r.parked+r.unserved,18);
 assert.equal(x.budgetRows(d).reduce((s,t)=>s+t[1],0),m.cost);
 assert.equal(r.events.filter(e=>e.slot&&x.vehiclePosition(e,r.duration,d)!==null).length,r.parked-r.departed);
 for(const t of [...x.tasks('parking',2,d),...x.tasks('parking',3,d)]){assert.equal(new Set(t.choices).size,4);assert(t.correct>=0&&t.correct<4)}
}
for(const type of ['beam','truss','arch'])for(const width of [1.5,2,2.5,3])for(const length of [12,14,16,18,20])for(const height of [1.5,2,2.5,3,3.5])for(const pier of [false,true])for(const rails of [false,true])for(const ramp of [false,true]){
 const d={type,width,length,height,pier,rails,ramp},m=x.bridgeMetrics(d),r=x.evaluateBridge(d);combinations++;if(r.pass)passes++;
 assert.equal(Math.round(x.budgetRows(d).reduce((s,t)=>s+t[1],0)),m.cost);
 assert.equal(r.crossed,r.traversable?16:0);
 for(const t of [...x.tasks('bridge',2,d),...x.tasks('bridge',3,d)]){assert.equal(new Set(t.choices).size,4);assert(t.correct>=0&&t.correct<4)}
}
assert(passes>0);console.log('PASS project simulation: '+combinations+' design combinations, '+passes+' feasible, both seven-stage workflows, correct-answer gating, revision, unique parking allocation, arrivals/departures, flood/span/load rules and itemised budgets.');
