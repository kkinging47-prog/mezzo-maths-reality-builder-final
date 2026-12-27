import {build} from 'esbuild';import * as T from 'three';import assert from 'node:assert/strict';import fs from 'node:fs';
const path='tests/.realism-test-generated.mjs';
try{
 await build({stdin:{contents:"export {townCamera,townColor,townDetailBudget,gardenSites,equipmentPose} from './src/projects/gameWorld';export {buildingGeometry} from './src/projects/townAssets';export {stylizedGeometry,geometry,decodeCharacter,characterSkeleton,poseCharacter,characterBoneCount,gaitFoot} from './src/projects/people';export {model,streetBody} from './src/projects/vehicles';export {createCharacterAtlas,atlasUV,characterMaterial} from './src/projects/characterMaterials';export {guideCamera} from './src/projects/characterCamera';export {tourPoints,tourIndex} from './src/projects/tour';export {newProgress,evaluateParking,startParking} from './src/projects/simulation';export {communityVehiclePosition,departureRunout,communityRoadEnd,isGateCorridor} from './src/projects/community';export {capturedWalk} from './src/projects/mocap';export {visualQuality} from './src/vr/visualQuality';export {riverFlow,siteActorBudget,siteMachinePose} from './src/projects/bridgeSiteLife';export {constructionTruckGeometry} from './src/projects/bridgeConstruction';export {evaluateBridge,bridgeLoadScenario,bridgeActorPose,bridgeWaterAt,bridgeBank,bridgeDeckY,bridgeLoadAt,bridgeOnDeck,customBridgePlan,defaultCustomBridgeLoad,bridgeDamageFrame,bridgeSectionPose,bridgeSoundCues} from './src/projects/simulation';export {trafficActor,trafficClock,loopPosition,loopLength,trafficCycle,crossingActor,communityTrafficBudget,dropOffActor,dropOffTaxi,communityConversations} from './src/projects/communityLife';",resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'esm',outfile:path,packages:'external',jsx:'automatic'});
 const x=await import('./.realism-test-generated.mjs');
 for(const kind of ['home','school','shop']){const spec={x:0,z:0,w:kind==='school'?22:7,h:3.4,d:6,color:'#dfc396',roof:'#397eb1',kind};const low=x.buildingGeometry(spec,false),high=x.buildingGeometry(spec,true);assert(high.attributes.position.count>low.attributes.position.count);assert(high.attributes.position.count<50000);assert(low.boundingBox.max.y>spec.h+.5);assert(high.attributes.color.count===high.attributes.position.count);assert(high.attributes.position.array.every(Number.isFinite));assert.equal(x.buildingGeometry(spec,true),high)}
 for(const detail of [false,true])for(let i=0;i<6;i++)for(const worker of [false,true]){const g=x.stylizedGeometry(i,worker,detail,i%2===0);assert(g.attributes.position.count<12000);assert(g.attributes.skinWeight.count===g.attributes.position.count);assert(g.attributes.position.array.every(Number.isFinite));const bs=x.characterSkeleton(),m=new T.SkinnedMesh(g,new T.MeshBasicMaterial());m.add(bs[0]);m.bind(new T.Skeleton(bs));x.poseCharacter(bs,.39,i,true,false,worker,false,0);m.updateMatrixWorld(true);m.skeleton.update();const v=new T.Vector3();for(let j=0;j<g.attributes.position.count;j+=31){v.fromBufferAttribute(g.attributes.position,j);m.applyBoneTransform(j,v);assert(v.toArray().every(Number.isFinite)&&v.length()<3)}m.skeleton.dispose();m.material.dispose()}
 console.log('PASS V19 original merged architecture, detail tiers, 24 game-character meshes, skeletal deformation and bounded geometry.');

 for(const mission of ['parking','bridge']){const c=x.townCamera(mission);assert(c.position[1]>25&&c.fov<45);assert(c.position.every(Number.isFinite));for(const [a,b] of x.gardenSites(mission)){if(mission==='bridge'){assert(Math.abs(a)>8&&Math.abs(b)>10)}else assert(Math.abs(a)>20||Math.abs(b)>15);}}
 for(const k of ['trees','flowers','sparks'])assert(x.townDetailBudget('performance')[k]<x.townDetailBudget('balanced')[k]&&x.townDetailBudget('balanced')[k]<x.townDetailBudget('ultra')[k]);
 for(let step=1;step<=4;step++){let last=-Infinity;for(let i=0;i<=100;i++){const p=x.equipmentPose(step,i/100);assert(p.x>=-16&&p.x<=16&&p.x>=last);assert(Number.isFinite(p.drum));assert(Math.abs(p.z)<=12.5);last=p.x}}
 assert.equal(x.townColor('#83a269'),'#78bc43');assert.equal(x.townColor('#ff0000'),'#ff0000');console.log('PASS V18 town camera, clear garden zones, tiered detail budgets and deterministic construction machinery paths.');

 for(let i=0;i<12;i++){for(const detail of [false,true])for(const worker of [false,true]){const g=x.geometry(i,worker,detail);const n=g.attributes.position.count;assert(n>500);assert.equal(g.attributes.skinIndex.count,n);assert.equal(g.attributes.skinWeight.count,n);for(const v of g.attributes.position.array)assert(Number.isFinite(v));for(let j=0;j<n;j++){assert(g.attributes.skinIndex.getX(j)<x.characterBoneCount);assert(Math.abs(g.attributes.skinWeight.getX(j)+g.attributes.skinWeight.getY(j)-1)<.00001)}assert.equal(g.attributes.color.count,n);assert(g.boundingSphere.radius<2)}const m=x.model(i);for(const g of Object.values(m)){assert(g.attributes.position.count>0);for(const v of g.attributes.normal.array)assert(Number.isFinite(v));}}
 const src=x.decodeCharacter();assert(src.positions.length/3>4000);assert(src.indices.length/3>8000);assert.deepEqual([...new Set(src.kinds)].sort(),[0,1,2,3,4]);assert(src.indices.every(i=>i<src.kinds.length));
 const high=x.geometry(1,false,true),low=x.geometry(1,false,false);const female=x.geometry(1,false,true,true);assert(female.attributes.position.count>high.attributes.position.count);assert(low.index.count<high.index.count*.75);assert(low.attributes.position.count<high.attributes.position.count);
 const bs=x.characterSkeleton(),sm=new T.SkinnedMesh(high);sm.add(bs[0]);sm.bind(new T.Skeleton(bs));const positions=high.attributes.position,v=new T.Vector3();let before=[],after=[];for(let j=0;j<positions.count;j++){v.fromBufferAttribute(positions,j);sm.applyBoneTransform(j,v);before.push(v.clone())}x.poseCharacter(bs,1.5,1,true,true,false,true,.9,.2);sm.updateMatrixWorld(true);sm.skeleton.update();for(let j=0;j<positions.count;j++){v.fromBufferAttribute(positions,j);sm.applyBoneTransform(j,v);assert([v.x,v.y,v.z].every(Number.isFinite));assert(v.y>-.21&&v.y<2.05);after.push(v.clone())}assert(after.some((v,j)=>v.distanceTo(before[j])>.08));assert(bs[3].rotation.x<-.04);assert(bs[18].position.y>x.characterSkeleton()[18].position.y);assert.equal(bs.length,26);assert(high.attributes.skinIndex.array.every(i=>i<26));
 assert(src.masks.some(v=>v>.8));assert(src.masks.length===src.kinds.length*5);assert(src.morphs.length===src.kinds.length*9);assert(src.morphs.some(v=>Math.abs(v)>.15));for(const j of [0,1,2,3,4])assert(src.masks.some((v,k)=>k%5===j&&v>.5));
 for(const tier of [256,512]){const a=x.createCharacterAtlas(tier);assert.equal(a.albedo.length,tier*tier*4);assert.equal(a.normal.length,a.albedo.length);assert(a.roughness.some(v=>v<130));assert(a.normal.some(v=>v<110));assert.equal(a.albedo[3],255)}const mat=x.characterMaterial(true),perf=x.characterMaterial(false);assert(mat.map&&mat.normalMap&&mat.roughnessMap);assert(perf.map&&!perf.normalMap&&!perf.roughnessMap);assert.equal(x.characterMaterial(true),mat);assert(high.attributes.uv.array.every(v=>v>=0&&v<=1));assert(high.attributes.uv.array.some(v=>v>.5));
 for(let j=0;j<120;j++){const f=x.gaitFoot(j*.015,0,1.2);assert(f.lift>=0&&f.lift<=.116);if(f.stance)assert.equal(f.lift,0);assert(Math.abs(f.z)<.38)}
 for(const mission of ['parking','bridge'])for(const guide of [0,1]){const c=x.guideCamera(mission,guide),scale=mission==='parking'?.35:.52,expected=(mission==='parking'?-16+guide*3:-9.5+guide*1.7)*scale;assert(Math.abs(c.target[0]-expected)<1e-6);assert(Math.hypot(...c.target.map((v,i)=>v-c.position[i]))<1.5)}
 for(const t of [0,.15,.4,.65,1.1,2.6,3.9]){x.poseCharacter(bs,t,0,true,true,false,true,.8,.14);sm.updateMatrixWorld(true);sm.skeleton.update();for(let j=0;j<positions.count;j++){v.fromBufferAttribute(positions,j);sm.applyBoneTransform(j,v);assert([v.x,v.y,v.z].every(Number.isFinite));assert(v.y>-.20&&v.y<2.05)}} assert(bs[22].rotation.y!==0);x.poseCharacter(bs,.09,0,false,false,false,false,0);assert(bs[14].position.y<x.characterSkeleton()[14].position.y);assert(bs[24].position.y>x.characterSkeleton()[24].position.y);
 console.log('PASS CC0 facial masks, mapped shared PBR atlas, performance material, 26-joint deformation, planted gait path, eyes/blink and scaled guide cameras.');
 const park=x.newProgress('parking'),bridge=x.newProgress('bridge');assert.equal(x.tourPoints('parking',park).length,9);assert(x.tourPoints('bridge',bridge).every(v=>Math.abs(v.position[0])>=4.6));const passed={...bridge,built:true,passed:true,design:{...bridge.design,ramp:true,rails:true}};assert(x.tourPoints('bridge',passed).some(v=>v.name==='Mid-span'));assert(!x.tourPoints('bridge',{...passed,passed:false}).some(v=>v.name==='Mid-span'));assert.equal(x.tourIndex(9,5),4);assert.equal(x.tourIndex(-1,5),0);assert.equal(x.visualQuality(.5),'performance');assert.equal(x.visualQuality(.75),'balanced');assert.equal(x.visualQuality(1),'ultra');
 const photo=src.diffuse;assert.equal(photo.length,src.kinds.length*3);assert(src.kinds.every((k,i)=>k>1||photo.slice(i*3,i*3+3).some(v=>v>0)));assert(new Set(photo).size>100);
 for(const speed of [.55,1.2]){const a=x.capturedWalk(0,speed),period=Math.max(.88,Math.min(1.4,1.18-(speed-.9)*.12));assert(a.every((v,i)=>Math.abs(v-x.capturedWalk(period,speed)[i])<1e-6));assert(x.capturedWalk(.4,speed).some((v,i)=>Math.abs(v-a[i])>.04))}
 const design={...x.startParking,aisle:6,gate:true,walkway:1.5,accessible:true},result=x.evaluateParking(design);for(const e of result.events.filter(e=>e.leaveEnd!==undefined)){const at=x.communityVehiclePosition(e,e.leaveEnd,design),before=x.communityVehiclePosition(e,e.leaveEnd-.0001,design),after=x.communityVehiclePosition(e,e.leaveEnd+x.departureRunout/2,design);assert(Math.abs(before.x-at.x)<.01);assert.equal(at.x,22);assert(x.isGateCorridor(at.x,at.z));assert(after.x>at.x&&after.z===0);assert.equal(x.communityVehiclePosition(e,e.leaveEnd+x.departureRunout,design).x,x.communityRoadEnd)}assert(!x.isGateCorridor(20.5,7));assert(x.isGateCorridor(20.5,0));console.log('PASS skin diffuse coverage, recorded walk loops, continuous car exit and community road route.');
 // Inspect four complete traffic cycles at 20 Hz. No vehicle enters the occupied crosswalk,
 // vehicles remain separated, turn and brake, and the pedestrians alternate banks without teleporting.
 for(const kind of ['taxi','trotro','bus','private']){const model=x.streetBody(kind);assert(model.attributes.position.count>20);assert(model.attributes.position.array.every(Number.isFinite));assert(model.attributes.color.count===model.attributes.position.count);assert.equal(x.streetBody(kind),model)}
 let turned=false,stopped=false,walked=false;for(let t=0;t<4*x.trafficCycle;t+=.05){const c=x.trafficClock(t),cars=[0,1,2,3].map(i=>x.trafficActor(t,i)),people=[0,1].map(i=>x.crossingActor(t,i));for(const car of cars){assert(Number.isFinite(car.yaw));assert(Math.abs(car.x)<=36.001&&car.z>=15.299&&car.z<=34.001);turned||=car.signalling;stopped||=car.braking&&car.speed===0;for(const p of people){if(p.moving){walked=true;assert(c.red);assert(Math.hypot(p.x-car.x,p.z-car.z)>5)}}}
 for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++)assert(Math.hypot(cars[i].x-cars[j].x,cars[i].z-cars[j].z)>6)}
 assert(turned&&stopped&&walked);for(let d=0;d<x.loopLength;d+=.1){const a=x.loopPosition(d),b=x.loopPosition(d+.1);assert(Math.hypot(a.x-b.x,a.z-b.z)<.101)}
 for(let t=0;t<48;t+=.1){const a=x.dropOffActor(t,0),b=x.dropOffActor(t,1),taxi=x.dropOffTaxi(t);assert(a.z!==b.z);assert(Math.hypot(a.x-taxi.x,a.z-taxi.z)>1.9); assert(Math.abs(a.x-b.x)<1)}
 for(const e of result.events.filter(e=>e.slot)){
 for(const boundary of [e.start+(e.end-e.start)*.62,e.end,...(e.leaveStart===undefined?[]:[e.leaveStart,e.leaveStart+(e.leaveEnd-e.leaveStart)*.4,e.leaveEnd])]){
   const a=x.communityVehiclePosition(e,boundary-.00001,design),b=x.communityVehiclePosition(e,boundary,design);
   if(a&&b){assert(Math.hypot(a.x-b.x,a.z-b.z)<.003);const angular=((b.rotation-a.rotation+540)%360)-180;assert(Math.abs(angular)<1)}
 }
}
 assert(x.communityTrafficBudget('performance').vehicles.length<x.communityTrafficBudget('ultra').vehicles.length);assert(x.communityTrafficBudget('performance').extras===0);assert(x.communityConversations.parking.length===3&&x.communityConversations.bridge.length===3);
 console.log('PASS community traffic circuit, safe signal-controlled crossing, separated vehicle spacing, drop-off choreography, dialogue and adaptive actor budgets.');
 const valid={...bridge.design,type:'truss',length:16,width:6,height:3,pier:false,rails:true,ramp:true,strength:'heavy'};
 for(const purpose of ['pedestrian','car','truck','mixed']){
 const d={...valid,purpose,width:purpose==='pedestrian'?2:purpose==='car'?3:purpose==='truck'?4:6,strength:purpose==='pedestrian'||purpose==='car'?'standard':'heavy'};
 const score=x.evaluateBridge(d),s=x.bridgeLoadScenario(d);assert(score.pass,purpose);assert.equal(s.collapseAt,null);assert.equal(s.crossed.length,s.events.length);
 const kinds=new Set(s.events.map(e=>e.kind));assert.deepEqual([...kinds].sort(),purpose==='mixed'?['car','person','truck']:purpose==='pedestrian'?['person']:[purpose]);
 for(const e of s.events){const approach=x.bridgeActorPose(d,s,e,e.entry-1),deck=x.bridgeActorPose(d,s,e,(e.entry+e.exit)/2),exit=x.bridgeActorPose(d,s,e,e.exit+1);assert(approach.x < -d.length/2);assert(Math.abs(deck.x)<.001);assert(deck.y<=d.height+.11&&deck.y>=d.height-.65);assert(Math.abs(deck.y-x.bridgeSectionPose(d,x.bridgeDamageFrame(d,s,(e.entry+e.exit)/2),0).y)<.001);assert(exit.x>d.length/2);assert(Number.isFinite(deck.tilt));}
 const narrow={...d,width:1.5},blocked=x.bridgeLoadScenario(narrow);assert(!blocked.accessible);assert.equal(blocked.crossed.length,0);for(const e of blocked.events){const pose=x.bridgeActorPose(narrow,blocked,e,e.entry+1);assert(pose.x< -narrow.length/2-4);}
 }
 const weak={...valid,purpose:'mixed',strength:'standard'},failure=x.bridgeLoadScenario(weak);assert(failure.collapseAt!==null);assert(x.bridgeLoadAt(failure,failure.collapseAt)>failure.capacity);assert(!x.evaluateBridge(weak).pass);
 const truck=failure.events.find(e=>e.kind==='truck');assert(truck);const truckBefore=x.bridgeActorPose(weak,failure,truck,failure.collapseAt-.05),truckAfter=x.bridgeActorPose(weak,failure,truck,failure.collapseAt+2);assert(truckBefore&&truckAfter);assert(truckBefore.x>=-weak.length/2&&truckAfter.y<truckBefore.y&&truckAfter.fall);
 const strong={...valid,purpose:'mixed'};assert.equal(x.bridgeLoadScenario(strong,'normal').collapseAt,null);assert.equal(x.bridgeLoadScenario(strong,'peak').collapseAt,null);assert(x.bridgeLoadScenario(strong,'overload').collapseAt!==null);assert.equal(x.bridgeLoadScenario(strong,'normal').peak,106);assert(x.bridgeLoadScenario(strong,'overload').peak> x.bridgeLoadScenario(strong,'normal').peak);
 // V16: load-dependent elastic motion, anchored banks, progressive fracture,
 // reproducible replay, actor surface contact and synchronized audio cue times.
 const normal=x.bridgeLoadScenario(strong,'normal'),peak=x.bridgeLoadScenario(strong,'peak'),over=x.bridgeLoadScenario(strong,'overload');
 const nt=normal.events.find(e=>e.kind==='truck').entry+2,pt=peak.events.find(e=>e.kind==='truck').entry+2;
 const nf=x.bridgeDamageFrame(strong,normal,nt),pf=x.bridgeDamageFrame(strong,peak,pt);
 assert(nf.sag>0&&pf.sag>nf.sag);assert.equal(x.bridgeDamageFrame(strong,normal,0).sag,0);assert.equal(x.bridgeDamageFrame(strong,normal,normal.duration).sag,0);
 assert(x.bridgeSectionPose(strong,pf,0).y<strong.height+.11);
 for(const side of [-1,1])assert.equal(x.bridgeSectionPose(strong,pf,side*strong.length/2).y,strong.height+.11);
 const c=over.collapseAt;assert(c!==null);
 const loaded=x.bridgeDamageFrame(strong,over,c),fracture=x.bridgeDamageFrame(strong,over,c+.7),falling=x.bridgeDamageFrame(strong,over,c+1.85),settled=x.bridgeDamageFrame(strong,over,c+6);
 assert.equal(loaded.fold,0);assert(fracture.fracture>0&&fracture.fold>0);assert(falling.fold>fracture.fold);assert.equal(settled.fold,1);assert.equal(settled.phase,'Collapsed — debris settling');
 const h=settled.hinge,lf=x.bridgeSectionPose(strong,settled,h,-1),rf=x.bridgeSectionPose(strong,settled,h,1);assert(rf.x-lf.x>.1);assert(lf.y<strong.height&&rf.y<strong.height);
 for(const side of [-1,1])assert.equal(x.bridgeSectionPose(strong,settled,side*strong.length/2).y,strong.height+.11);
 for(const type of ['beam','truss','arch'])for(const purpose of ['pedestrian','car','truck','mixed'])for(const strength of ['standard','reinforced','heavy']){
  const d={...valid,type,purpose,strength},s=x.bridgeLoadScenario(d,'overload');
  for(let t=0;t<=s.duration;t+=.43){const f=x.bridgeDamageFrame(d,s,t);assert(Number.isFinite(f.sag));assert(f.sag>=0&&f.sag<=.72);for(let j=-d.length/2;j<=d.length/2;j+=.5){const pose=x.bridgeSectionPose(d,f,j);assert(Object.values(pose).every(Number.isFinite));assert(pose.y>=.06&&pose.y<=d.height+.11+1e-6);if(!f.failed)assert.equal(pose.x,j);}
  for(const e of s.events){const v=x.bridgeActorPose(d,s,e,t,f);if(v)assert([v.x,v.y,v.tilt].every(Number.isFinite));}}
  const cues=x.bridgeSoundCues(s);assert(cues.every((v,i)=>v.at>=0&&v.at<=s.duration&&(i===0||cues[i-1].at<=v.at)));assert.deepEqual(cues,x.bridgeSoundCues(s));if(s.collapseAt===null)assert(cues.every(q=>q.kind==='creak'));else for(const kind of ['crack','snap','impact','splash'])assert(cues.some(q=>q.kind===kind&&q.at>=s.collapseAt));
 }
 // V17 simultaneous custom convoys: enough physical space, independent
 // truck load, exact sum, capacity failure, and no grade mutation.
 const customDesign={...strong,width:8,length:20};
 const safeInput={people:10,cars:2,trucks:1,truckLoad:80};
 const safeCustom=x.bridgeLoadScenario(customDesign,'custom',safeInput);
 assert(!safeCustom.customIssue&&safeCustom.accessible);
 assert.equal(safeCustom.peak,126);assert.equal(safeCustom.plannedLoad,126);assert.equal(safeCustom.collapseAt,null);
 assert.equal(x.bridgeOnDeck(safeCustom,safeCustom.togetherAt).length,13);
 assert.equal(x.bridgeLoadAt(safeCustom,safeCustom.togetherAt),126);
 assert.equal(safeCustom.crossed.length,13);
 const loadedInput={...safeInput,truckLoad:170},loadedCustom=x.bridgeLoadScenario(customDesign,'custom',loadedInput);
 assert.equal(loadedCustom.peak,216);assert(loadedCustom.collapseAt!==null);assert(x.bridgeLoadAt(loadedCustom,loadedCustom.collapseAt)>loadedCustom.capacity);
 assert(x.bridgeSoundCues(loadedCustom).some(q=>q.kind==='splash'));
 assert.equal(x.bridgeLoadScenario(customDesign,'custom',safeInput).collapseAt,null);
 assert.deepEqual(x.bridgeLoadScenario(customDesign,'custom',safeInput),safeCustom);
 assert.equal(x.bridgeLoadScenario(customDesign,'normal').peak,106);
 for(const bad of [{...safeInput,people:0,cars:0,trucks:0},{...safeInput,truckLoad:-10},{...safeInput,trucks:4},{...safeInput,people:4.2}])assert(x.bridgeLoadScenario(customDesign,'custom',bad).customIssue);
 assert(x.bridgeLoadScenario({...customDesign,purpose:'pedestrian'},'custom',safeInput).customIssue);
 assert(x.bridgeLoadScenario({...customDesign,width:6,length:16},'custom',{people:10,cars:6,trucks:3,truckLoad:90}).customIssue);
 let tested=0,fit=0;
 for(const length of [16,18,20])for(const width of [6,7,8])for(const people of [0,6,16,30,40])for(const cars of [0,1,2,3,4,5,6])for(const trucks of [0,1,2,3]){
  const d={...customDesign,length,width},input={people,cars,trucks,truckLoad:90},plan=x.customBridgePlan(d,input);tested++;
  if(plan.issue)continue;fit++;
  const s=x.bridgeLoadScenario(d,'custom',input);
  assert.equal(s.events.length,people+cars+trucks);assert.equal(s.peak,people+18*cars+90*trucks);
  const at=s.togetherAt,positions=s.events.map(e=>({x:-length/2+(at-e.entry)*e.speed,z:e.z,kind:e.kind,l:e.kind==='truck'?6.5:e.kind==='car'?4.2:.45,w:e.kind==='truck'?2.6:e.kind==='car'?1.95:.48}));
  assert(s.events.every(e=>e.entry<=at&&e.exit>at));assert(positions.every(p=>Math.abs(p.x)+p.l/2<=length/2+1e-6&&Math.abs(p.z)+p.w/2<=width/2+1e-6));
  for(let i=0;i<positions.length;i++)for(let j=i+1;j<positions.length;j++){const a=positions[i],b=positions[j];assert(Math.abs(a.x-b.x)>=(a.l+b.l)/2-1e-6||Math.abs(a.z-b.z)>=(a.w+b.w)/2-1e-6);}
 }
 assert(fit>0&&fit<tested);console.log('PASS V17 '+tested+' simultaneous custom-load configurations, '+fit+' physically fitting, footprint separation, exact summed load, adjustable truck weight, replay determinism and overload failure.');
 console.log('PASS V16 load-responsive elastic flex, fixed bank supports, progressive separated fracture, actor contact, deterministic replay and time-ordered Foley cues across 36 design combinations.');
 assert.equal(x.bridgeWaterAt(0,60),.5);assert.equal(x.bridgeWaterAt(60,60),2);assert(x.bridgeBank>2);assert(x.bridgeWaterAt(30,60)>x.bridgeWaterAt(15,60));assert.equal(x.bridgeDeckY(strong,20),x.bridgeBank);
 for(const kind of ['cargo','chassis','tipper']){const g=x.constructionTruckGeometry(kind);assert(g.attributes.position.count>20);assert(g.attributes.position.array.every(Number.isFinite));assert.equal(g.attributes.position.count,g.attributes.color.count)}
 for(const flood of [false,true])for(let i=0;i<80;i++){const a=x.riverFlow(0,i,flood),b=x.riverFlow(.25,i,flood);assert(a.x>=-6&&a.x<=6&&Math.abs(a.z)<=27);assert(Math.abs((((b.z-a.z)+54)%54)-(flood?3.1:1.65)*.25)<1e-6);assert(b.y>(flood?1.98:.45))}
 for(const step of [1,2,3,4])for(let p=0;p<=1;p+=.1){const pose=x.siteMachinePose(step,p);assert(Object.values(pose).every(Number.isFinite));assert(pose.truckX>=-33&&pose.truckX<=-25)}
 assert(x.siteActorBudget('performance').workers<x.siteActorBudget('ultra').workers);assert(x.siteActorBudget('performance').foam<x.siteActorBudget('ultra').foam);
 console.log('PASS bridge construction models, flowing current, actual pedestrian, car and truck crossing, load-triggered failure, reinforcement, blocked approaches, flood datum and assessment separation.');
 console.log('PASS 48 full-body skeletal character variants, 12 vehicle meshes, safe tour gating and three adaptive quality tiers.');
}finally{fs.rmSync(path,{force:true})}
