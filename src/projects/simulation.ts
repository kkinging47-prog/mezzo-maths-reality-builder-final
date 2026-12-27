export type Mission='parking'|'bridge';
export type ParkingDesign={angle:45|60|90;bayWidth:number;aisle:number;walkway:number;gate:boolean;accessible:boolean};
export type BridgePurpose='pedestrian'|'car'|'truck'|'mixed';
export type BridgeStrength='standard'|'reinforced'|'heavy';
export type LoadCase='normal'|'peak'|'overload'|'custom';
export type CustomBridgeLoad={people:number;cars:number;trucks:number;truckLoad:number};
export const customBridgeLimits={people:40,cars:6,trucks:3,truckLoad:240,minTruckLoad:20,truckStep:10} as const;
export type BridgeDesign={purpose?:BridgePurpose;strength?:BridgeStrength;type:'beam'|'truss'|'arch';width:number;length:number;height:number;pier:boolean;rails:boolean;ramp:boolean};
export type Design=ParkingDesign|BridgeDesign;
export type Task={prompt:string;choices:string[];correct:number;explain:string;lab:string};
export type TestCheck={label:string;pass:boolean;detail:string};
export const stages=['Investigate','Survey','Design','Budget','Construct','Test','Present'] as const;
export const parkingSite={length:40,width:25,demand:18,budget:50000,margin:3,carLength:5};
export const bridgeSite={river:12,setback:2,flood:2,demand:16,budget:65000};
export const startParking:ParkingDesign={angle:90,bayWidth:2.5,aisle:5,walkway:1,gate:false,accessible:false};
export const startBridge:BridgeDesign={purpose:'pedestrian',strength:'standard',type:'beam',width:1.5,length:14,height:2,pier:true,rails:false,ramp:false};
export const initial=(m:Mission):Design=>m==='parking'?{...startParking}:{...startBridge};
export function isParking(d:Design):d is ParkingDesign{return 'angle' in d}
export const money=(n:number)=>'GH¢'+n.toLocaleString('en-GH');
export const round=(n:number)=>Math.round(n*100)/100;
export function parkingMetrics(d:ParkingDesign){
 const theta=d.angle*Math.PI/180,s=Math.sin(theta),c=Math.cos(theta);
 const depth=parkingSite.carLength*s+d.bayWidth*c;const wideDepth=depth+(d.accessible?.8*c:0);
 const pitch=d.bayWidth/s;
 const skew=parkingSite.carLength*c;
 // Reserve 3 m at both ends of both rows; accessible pair is widened by 0.8 m each.
 const available=parkingSite.length-2*parkingSite.margin-skew;
 const per=Math.max(0,Math.floor((available+1e-8)/pitch));
 const widePer=Math.max(0,Math.floor((available-(d.accessible?1.6/s:0)+1e-8)/pitch));
 const fits=depth+wideDepth+d.aisle+d.walkway<=parkingSite.width+1e-8;
 const capacity=fits?per+widePer:0;
 const manoeuvre=d.aisle>=(d.angle===90?6:d.angle===60?5:4);
 const parkingArea=parkingSite.length*parkingSite.width;
 const cost=parkingArea*32+capacity*260+d.walkway*40*45+(d.gate?2600:0)+(d.accessible?900:0)+1600;
 return {depth,wideDepth,pitch,skew,per,widePer,fits,capacity,manoeuvre,cost,parkingArea,remaining:parkingSite.budget-cost};
}
export type Slot={x:number;z:number;angle:number;accessible:boolean;row:number;width:number};
export function parkingSlots(d:ParkingDesign):Slot[]{
 const m=parkingMetrics(d);if(!m.fits)return [];
 const slots:Slot[]=[];for(let row=0;row<2;row++){
 let x=-parkingSite.length/2+parkingSite.margin+m.skew/2;
 const n=row===0?m.widePer:m.per;
 for(let i=0;i<n;i++){const accessible=row===0&&d.accessible&&i<2;const pitch=m.pitch+(accessible?.8/(Math.sin(d.angle*Math.PI/180)):0);slots.push({x:x+pitch/2,z:(row===0?-1:1)*(d.aisle/2+(row===0?m.wideDepth:m.depth)/2),angle:(90-d.angle)*(row===0?1:-1),accessible,row,width:d.bayWidth+(accessible?.8:0)});x+=pitch}
 }return slots;
}
export const bridgeUses={pedestrian:{label:'Pedestrians only',width:2,load:16,budget:65000},car:{label:'Cars only',width:3,load:18,budget:130000},truck:{label:'Cargo trucks only',width:4,load:90,budget:220000},mixed:{label:'People, cars & trucks',width:6,load:106,budget:270000}} as const;
export const strengthOptions={standard:{label:'Standard',factor:1,cost:0,span:0},reinforced:{label:'Reinforced',factor:3,cost:18000,span:2},heavy:{label:'Heavy-duty',factor:6,cost:38000,span:4}} as const;
export const bridgeBank=2.35,normalWater=.5,floodWater=2;
export function bridgeMetrics(d:BridgeDesign){
 const profile={beam:{span:8,rating:10,base:9000},truss:{span:18,rating:24,base:18000},arch:{span:16,rating:22,base:19500}}[d.type];
 const use=bridgeUses[d.purpose??'pedestrian'],strength=strengthOptions[d.strength??'standard'];
 const deckArea=d.length*d.width,clearance=d.height-bridgeSite.flood,span=d.length/(d.pier?2:1),planks=Math.ceil(d.length/.5-1e-8);
 const cost=Math.round(deckArea*550+profile.base+12000+(d.pier?4000:0)+(d.rails?d.length*2*200:0)+(d.ramp?4500:0)+Math.max(0,d.height-1.5)*1600+strength.cost);
 return {deckArea,clearance,span,maxSpan:profile.span+strength.span,rating:profile.rating*strength.factor,planks,cost,remaining:use.budget-cost,budget:use.budget,requiredWidth:use.width,targetLoad:use.load};
}
export function evaluateParking(d:ParkingDesign){
 const m=parkingMetrics(d),checks:TestCheck[]=[
 {label:'Layout fits the surveyed plot',pass:m.fits,detail:round(m.depth+m.wideDepth+d.aisle+d.walkway)+' m used of 25 m'},
 {label:'Serve all arriving vehicles',pass:m.capacity>=parkingSite.demand,detail:m.capacity+' bays for '+parkingSite.demand+' cars'},
 {label:'Turning aisle',pass:m.manoeuvre&&d.bayWidth>=2.4,detail:'Scenario requires '+(d.angle===90?6:d.angle===60?5:4)+' m aisle and 2.4 m bay width'},
 {label:'Pedestrian separation',pass:d.walkway>=1.5,detail:d.walkway+' m path; model target 1.5 m'},
 {label:'Reserved wider bays',pass:d.accessible,detail:d.accessible?'Two wider spaces reserved':'No wider bays reserved'},
 {label:'Entry and exit control',pass:d.gate,detail:d.gate?'Entry counter and separate exit active':'Unmanaged shared entry'},
 {label:'School budget',pass:m.remaining>=0,detail:money(m.cost)+' of '+money(parkingSite.budget)}];
 // A discrete event model: arrivals every 2 s; one vehicle manoeuvres at a time;
 // each arrival is assigned a unique bay; blocked aisle/layout stops service.
 const slots=parkingSlots(d),events:VehicleEvent[]=[];let free=0;
 for(let i=0;i<parkingSite.demand;i++){const arrival=2*i;const slot=slots[i];const blocked=!m.manoeuvre||d.bayWidth<2.4||!slot;
 const start=Math.max(arrival,free),end=blocked?arrival:start+(d.gate?3:5);
 if(!blocked)free=end;events.push({id:i,arrival,start,end,slot:blocked?null:slot});}
 const parked=events.filter(e=>e.slot).length;
 // Six departures after the arrival period, one at a time on the same aisle.
 let departure=Math.max(36,free)+2;for(const e of events.filter(e=>e.slot).slice(0,6)){e.leaveStart=departure;e.leaveEnd=departure+3;departure+=3;}
 return {checks,pass:checks.every(c=>c.pass),events,parked,unserved:parkingSite.demand-parked,wait:round(events.filter(e=>e.slot).reduce((s,e)=>s+e.start-e.arrival,0)/Math.max(1,parked)),departed:events.filter(e=>e.leaveEnd!==undefined).length,duration:Math.max(36,...events.map(e=>e.leaveEnd??e.end))+1};
}
export type VehicleEvent={id:number;arrival:number;start:number;end:number;slot:Slot|null;leaveStart?:number;leaveEnd?:number};
export function vehiclePosition(e:VehicleEvent,t:number,d:ParkingDesign):{x:number;z:number;rotation:number}|null{
 if(t<e.arrival||!e.slot)return null;const slot=e.slot,sign=slot.row===0?-1:1;
 if(e.leaveEnd!==undefined&&t>=e.leaveEnd)return null;
 if(e.leaveStart!==undefined&&e.leaveEnd!==undefined&&t>=e.leaveStart){const k=(t-e.leaveStart)/(e.leaveEnd-e.leaveStart);return k<.33?{x:slot.x,z:slot.z*(1-k/.33),rotation:slot.angle+(90-slot.angle)*k/.33}:{x:slot.x+(22-slot.x)*(k-.33)/.67,z:0,rotation:90}}
 if(t>=e.end)return {x:slot.x,z:slot.z,rotation:slot.angle};
 if(t<e.start)return {x:-22-Math.min(8,(e.start-t)*1.2),z:0,rotation:90};
 const p=(t-e.start)/(e.end-e.start);
 if(p<.67)return{x:-22+(slot.x+22)*p/.67,z:0,rotation:90};
 const k=(p-.67)/.33;return {x:slot.x,z:sign*Math.abs(slot.z)*k,rotation:90+(slot.angle-90)*k};
}
export type BridgeActor={id:number;kind:'person'|'car'|'truck';entry:number;exit:number;load:number;z:number;speed:number};
// Custom convoys are laid out at a common time before generating the arrival
// events. Vehicle footprint lengths and separated walkway lanes prevent
// overlapping actors; if they cannot all fit at once, the student must revise.
export function defaultCustomBridgeLoad(d:BridgeDesign):CustomBridgeLoad{
 const purpose=d.purpose??'pedestrian';return {people:purpose==='pedestrian'||purpose==='mixed'?6:0,cars:purpose==='car'||purpose==='mixed'?1:0,trucks:purpose==='truck'||purpose==='mixed'?1:0,truckLoad:90};
}
export function customBridgePlan(d:BridgeDesign,input:CustomBridgeLoad){
 const {people,cars,trucks,truckLoad}=input,limits=customBridgeLimits,purpose=d.purpose??'pedestrian';
 const events:BridgeActor[]=[],togetherAt=6+d.length/1.2,half=d.length/2;
 const plannedLoad=people+cars*18+trucks*truckLoad;
 const fail=(issue:string)=>({events:[] as BridgeActor[],issue,togetherAt,plannedLoad});
 if(![people,cars,trucks,truckLoad].every(Number.isInteger)||people<0||people>limits.people||cars<0||cars>limits.cars||trucks<0||trucks>limits.trucks||truckLoad<limits.minTruckLoad||truckLoad>limits.truckLoad||truckLoad%limits.truckStep!==0)return fail('Choose whole numbers within the custom load limits.');
 if(!people&&!cars&&!trucks)return fail('Choose at least one pedestrian, car or cargo truck.');
 if((people&&purpose!=='mixed'&&purpose!=='pedestrian')||(cars&&purpose!=='mixed'&&purpose!=='car')||(trucks&&purpose!=='mixed'&&purpose!=='truck'))return fail('These users are not permitted by the selected bridge purpose. Choose mixed use or remove the incompatible users.');
 const add=(kind:BridgeActor['kind'],x:number,z:number,speed:number,load:number)=>{const entry=togetherAt-(x+half)/speed;events.push({id:events.length,kind,entry,exit:entry+d.length/speed,load,z,speed});};
 if(people){
  const walkWidth=purpose==='mixed'?1.65:d.width,tracks=Math.max(1,Math.floor(walkWidth/.74));
  for(let i=0;i<people;i++){const row=Math.floor(i/tracks),x=half-.75-row*.88;if(x< -half+.65)return fail('The selected pedestrians cannot all fit on the walkway at once. Reduce the number or redesign a wider/longer bridge.');const z=purpose==='mixed'?d.width/2-walkWidth+(i%tracks+.5)*walkWidth/tracks:-d.width/2+(i%tracks+.5)*d.width/tracks;add('person',x,z,1.2,1);}
 }
 if(cars||trucks){
  const roadWidth=d.width-(purpose==='mixed'?1.65:0),minLane=trucks?3.05:2.6;
  const lanes=Math.floor(roadWidth/minLane);if(lanes<1)return fail('The roadway is too narrow for the selected vehicles.');
  const laneWidth=roadWidth/lanes,fronts=Array.from({length:lanes},()=>half-.18);
  const vehicles=[...Array.from({length:trucks},()=>({kind:'truck' as const,length:6.5,load:truckLoad})),...Array.from({length:cars},()=>({kind:'car' as const,length:4.2,load:18}))];
  for(const v of vehicles){
   // Best available lane: place larger trucks first, then cars. All road
   // traffic moves together at the same illustrative speed, preserving gaps.
   const lane=fronts.reduce((best,front,i)=>front>fronts[best]?i:best,0);
   const x=fronts[lane]-v.length/2;
   if(x-v.length/2< -half+.18)return fail('The selected cars and trucks cannot all fit on the roadway at once. Reduce traffic or increase the bridge length/width.');
   add(v.kind,x,-d.width/2+(lane+.5)*laneWidth,1.65,v.load);
   fronts[lane]-=v.length+.65;
  }
 }
 return {events,issue:'',togetherAt,plannedLoad};
}
export function bridgeLoadScenario(d:BridgeDesign,level:LoadCase='normal',custom?:CustomBridgeLoad){
 const m=bridgeMetrics(d),purpose=d.purpose??'pedestrian',people=purpose==='pedestrian'||purpose==='mixed',cars=purpose==='car'||purpose==='mixed',trucks=purpose==='truck'||purpose==='mixed';
 const events:BridgeActor[]=[],count=level==='normal'?16:level==='peak'?24:40,spacing=level==='normal'?.65:level==='peak'?.48:.28;
 const add=(kind:BridgeActor['kind'],entry:number,load:number,z:number,speed:number)=>{events.push({id:events.length,kind,entry,exit:entry+d.length/speed,load,z,speed});};
 const customPlan=level==='custom'?customBridgePlan(d,custom??defaultCustomBridgeLoad(d)):null;
 if(customPlan)events.push(...customPlan.events);
 else {
 if(people)for(let i=0;i<count;i++)add('person',6+i*spacing,1,purpose==='mixed'?d.width/2-.65-(i%2)*.65:(i%2===0?-.33:.33),1.2);
 const roadZ=purpose==='mixed'?-.9:0;
 let next=6;
 if(trucks){next=people?6+(count-1)*spacing+.05:6;add('truck',next,level==='normal'?90:level==='peak'?115:200,roadZ,2.1);next+=d.length/2.1+11;}
 if(cars){add('car',next,level==='normal'?18:level==='peak'?28:65,roadZ,2.6);add('car',next+d.length/2.6+11,level==='normal'?18:level==='peak'?28:65,roadZ,2.6);}
 }
 // Geometry determines access. Span weakness reduces the illustrative load rating.
 const accessible=!customPlan?.issue&&d.length>=16&&d.width>=m.requiredWidth&&d.height>=2.5&&d.ramp&&d.rails&&!d.pier;
 const capacity=m.span>m.maxSpan?Math.floor(m.rating*m.maxSpan/m.span*.45):m.rating;
 let peak=0,collapseAt:number|null=null;
 for(const t of [...new Set(events.map(e=>e.entry+.45))].sort((a,b)=>a-b)){
  const load=events.filter(e=>e.entry<=t&&e.exit>t).reduce((sum,e)=>sum+e.load,0);peak=Math.max(peak,load);
  if(accessible&&collapseAt===null&&load>capacity)collapseAt=t;
 }
 const duration=Math.ceil(collapseAt!==null?collapseAt+7:Math.max(12,...events.map(e=>e.exit+6)));
 const crossed=accessible?events.filter(e=>e.exit<=(collapseAt??Infinity)):[];
 const blocked=accessible?'':customPlan?.issue?customPlan.issue:d.length<16?'Deck does not reach both banks':d.width<m.requiredWidth?'Deck is too narrow for the selected users':d.height<2.5?'Bridge is too low for the flood':d.pier?'Channel obstruction prevents the flood test':'Complete the ramps and protective rails';
 return {events,capacity,peak,collapseAt,duration,accessible,blocked,crossed,level,customIssue:customPlan?.issue??'',togetherAt:customPlan?.togetherAt??null,plannedLoad:customPlan?.plannedLoad??peak};
}
export type BridgeLoadScenario=ReturnType<typeof bridgeLoadScenario>;
export function bridgeOnDeck(s:BridgeLoadScenario,t:number){return s.accessible?s.events.filter(e=>e.entry<=Math.min(t,s.collapseAt??Infinity)&&e.exit>Math.min(t,s.collapseAt??Infinity)):[];}
export function bridgeLoadAt(s:BridgeLoadScenario,t:number){return bridgeOnDeck(s,t).reduce((n,e)=>n+e.load,0);}
export function bridgeWaterAt(t:number,duration:number){const u=Math.max(0,Math.min(1,(t/duration-.12)/.5));return normalWater+(floodWater-normalWater)*u*u*(3-2*u);}
export function bridgeDeckY(d:BridgeDesign,x:number){const a=Math.abs(x)-d.length/2;if(a<=0)return d.height+.11;if(d.ramp&&a<4)return bridgeBank+(d.height+.11-bridgeBank)*(1-a/4);return bridgeBank;}
// A deterministic classroom visual model, not a structural engineering solver.
// The original assessment threshold is unchanged. The same deformation drives
// all deck parts, vehicles, plan view and sound, so replay is reproducible.
const unit=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const u=unit(v);return u*u*(3-2*u);};
export function bridgeDamageFrame(d:BridgeDesign,s:BridgeLoadScenario,t:number){
 const half=d.length/2,failed=s.collapseAt!==null&&t>=s.collapseAt,at=failed?s.collapseAt!:t,age=failed?t-s.collapseAt!:0;
 let weight=0,center=0;
 if(s.accessible)for(const e of s.events){
  const f=smooth((at-e.entry)/.55)*smooth((e.exit-at)/.55);
  const w=e.load*f;weight+=w;center+=w*Math.max(-half,Math.min(half,-half+(at-e.entry)*e.speed));
 }
 const ratio=weight/Math.max(1,s.capacity),liveRatio=bridgeLoadAt(s,t)/Math.max(1,s.capacity);
 const cx=weight?center/weight:0;
 // A bounded visual flex, with greater flex on the weaker structure and more
 // focused deformation around the applied load. Zero at the bank supports.
 const stiffness=(d.strength==='heavy'?.7:d.strength==='reinforced'?.86:1)*(d.type==='beam'?1.2:d.type==='arch'?.88:1);
 const sag=Math.min(.72,Math.pow(Math.min(2,ratio),1.45)*.34*stiffness*d.length/16);
 const hinge=Math.max(-half+2,Math.min(half-2,Math.round(cx*2)/2));
 const fracture=failed?smooth((age-.35)/.65):0;
 const fold=failed?smooth((age-.55)/2.45):0;
 const phase=failed?(age<.35?'Overload — joints straining':age<1.05?'Fracture — members breaking':age<3.25?'Progressive collapse':'Collapsed — debris settling'):liveRatio>=.8?'High strain':liveRatio>0?'Elastic bending':'Unloaded';
 return {ratio,liveRatio,center:cx,hinge,sag,age,failed,fracture,fold,phase};
}
export type BridgeDamageFrame=ReturnType<typeof bridgeDamageFrame>;
function bridgeFlex(d:BridgeDesign,f:BridgeDamageFrame,x:number){
 const half=d.length/2;if(Math.abs(x)>=half)return 0;
 return f.sag*Math.sin(Math.PI*(x+half)/d.length)*(.72+.28*Math.exp(-Math.pow((x-f.center)/(d.length*.29),2)));
}
export function bridgeSectionPose(d:BridgeDesign,f:BridgeDamageFrame,x:number,side=x<=f.hinge?-1:1){
 const half=d.length/2;
 if(Math.abs(x)>half)return {x,y:bridgeDeckY(d,x),tilt:Math.atan2(bridgeDeckY(d,x+.05)-bridgeDeckY(d,x-.05),.1)};
 const y0=d.height+.11-bridgeFlex(d,f,x);
 const flexTilt=Math.atan2(bridgeFlex(d,f,x-.04)-bridgeFlex(d,f,x+.04),.08);
 if(!f.failed||f.fold===0)return {x,y:y0,tilt:flexTilt};
 const anchor=side<0?-half:half,dist=Math.abs(x-anchor),span=Math.abs(f.hinge-anchor);
 // Each broken half is hinged at its bank, with independent rotation and
 // progressively separating ends. Inner panels settle against the riverbed.
 const angle=f.fold*Math.min(1.05,Math.asin(Math.min(.94,(d.height+.18)/Math.max(1,span)))+.17);
 const xx=anchor+(x-anchor)*Math.cos(angle);
 const yy=Math.max(.06,y0-dist*Math.sin(angle));
 return {x:xx,y:yy,tilt:Math.max(-1.05,Math.min(1.05,flexTilt+side*angle))};
}
export type BridgeCue={at:number;kind:'creak'|'crack'|'snap'|'impact'|'splash';energy:number};
export function bridgeSoundCues(s:BridgeLoadScenario):BridgeCue[]{
 if(!s.accessible)return [];
 const cues:BridgeCue[]=[];let last=-10;
 for(const e of s.events){const at=e.entry+.18,ratio=bridgeLoadAt(s,at)/Math.max(1,s.capacity);if(at<= (s.collapseAt??Infinity)&&ratio>=.68&&at-last>=1.15){cues.push({at,kind:'creak',energy:Math.min(1,ratio)});last=at;}}
 if(s.collapseAt!==null)for(const [delay,kind,energy] of [[.04,'crack',.7],[.42,'snap',1],[.85,'crack',.87],[1.35,'snap',.8],[2.1,'impact',1],[2.45,'splash',1],[3.15,'impact',.5],[3.45,'splash',.55]] as const)cues.push({at:s.collapseAt+delay,kind,energy});
 return cues.sort((a,b)=>a.at-b.at);
}
export function bridgeActorPose(d:BridgeDesign,s:BridgeLoadScenario,e:BridgeActor,t:number,frame=bridgeDamageFrame(d,s,t)){
 const half=d.length/2,fall=frame.failed,ts=fall?s.collapseAt!:t,local=ts-e.entry;
 if(local< -6||local>(e.exit-e.entry)+6)return null;
 const length=e.kind==='truck'?6.5:e.kind==='car'?4.2:.5;
 let x=local<0?-half+local*e.speed:Math.min(half+6*e.speed,-half+local*e.speed);
 if(!s.accessible)x=Math.min(x,-half-4-length/2);
 if(fall&&x< -half)return null;
 if(fall&&x>half)return null;
 // People are removed once members fracture (no injury depiction). Vehicles
 // remain on the failing section and slide toward its broken end.
 if(fall&&e.kind==='person'&&frame.age>.8)return null;
 const side=x<=frame.hinge?-1:1;
 if(fall&&e.kind!=='person'){const u=frame.fold; x+= (frame.hinge-x)*u*.72;}
 const pose=bridgeSectionPose(d,frame,x,side);
 return {x:pose.x,y:pose.y,z:e.z,tilt:pose.tilt,moving:s.accessible&&!fall,fall};
}
export function evaluateBridge(d:BridgeDesign){
 const m=bridgeMetrics(d),scenario=bridgeLoadScenario(d);const checks:TestCheck[]=[
 {label:'Connect both banks',pass:d.length>=bridgeSite.river+2*bridgeSite.setback,detail:d.length+' m deck; 16 m minimum'},
 {label:'Span within model rating',pass:m.span<=m.maxSpan,detail:round(m.span)+' m per span; '+m.maxSpan+' m fictional rating'},
 {label:'Selected users and load',pass:scenario.capacity>=m.targetLoad&&d.width>=m.requiredWidth&&scenario.collapseAt===null,detail:scenario.capacity+' model units / '+m.targetLoad+' required; '+d.width+' m deck / '+m.requiredWidth+' m target'},
 {label:'Flood clearance',pass:m.clearance>=.5,detail:round(m.clearance)+' m above simulated flood level; target 0.5 m'},
 {label:'Unobstructed flood channel',pass:!d.pier,detail:d.pier?'Central pier obstructs this scenario’s flood channel':'No support in channel'},
 {label:'Protected, accessible crossing',pass:d.rails&&d.ramp,detail:(d.rails?'Rails installed':'Rails missing')+' · '+(d.ramp?'Approach ramps':'No ramps')},
 {label:'Community budget',pass:m.remaining>=0,detail:money(m.cost)+' of '+money(m.budget)}];
 const traversable=checks.slice(0,6).every(c=>c.pass);
 const crossings=Array.from({length:bridgeSite.demand},(_,i)=>({id:i,arrival:i*1.5,end:i*1.5+d.length/1.2}));
 return {checks,pass:checks.every(c=>c.pass),scenario,traversable,crossings,crossed:traversable?(d.purpose&&d.purpose!=='pedestrian'?scenario.crossed.length:bridgeSite.demand):0,duration:Math.ceil(crossings[crossings.length-1].end)+1};
}
function choice(prompt:string,choices:string[],correct:number,explain:string,lab:string):Task{return{prompt,choices,correct,explain,lab}}
function numeric(prompt:string,answer:number,wrong:number[],explain:string,lab:string,unit=''):Task{
 const vals=[answer,...wrong].map(round).filter((x,i,a)=>a.indexOf(x)===i);
 for(let i=1;vals.length<4;i++){const v=round(answer+i*3+1);if(!vals.includes(v))vals.push(v)}
 const shift=Math.abs(Math.round(answer*10))%4;const choices=[...vals.slice(shift),...vals.slice(0,shift)];
 return choice(prompt,choices.map(x=>x.toLocaleString('en-GH')+(unit?' '+unit:'')),choices.indexOf(round(answer)),explain,lab);
}
export function tasks(m:Mission,stage:number,d:Design):Task[]{
 if(isParking(d)){
 const x=parkingMetrics(d);
 switch(stage){
 case 0:return [choice('What is the root problem visible at the school entrance?',['Cars are a different colour','Unmarked bays and conflicting vehicle movements','There are too many classrooms','The sky is cloudy'],1,'Conflicting paths and no marked bays cause blocking.','topic=modelling'),choice('Which solution must also protect children walking to class?',['Use every metre for parking','Remove the footpath','Separate pedestrians from vehicle traffic','Allow cars to stop anywhere'],2,'Safe access is part of a successful plan.','topic=geometry')];
 case 1:return [numeric('Survey using the measured 40 m × 25 m plot. What is its area?',1000,[65,130,800],'40 × 25 = 1,000 square metres.','grade=5&lesson=g5-area','m²'),numeric('How much boundary fencing surrounds the rectangular plot?',130,[65,1000,80],'2 × (40 + 25) = 130 m.','grade=4&lesson=g4-perimeter','m')];
 case 2:return [numeric('How many parking spaces does your current plan provide?',x.capacity,[x.per,x.capacity+4,Math.max(0,x.capacity-2)],'Take the floor of each usable row length divided by bay pitch, then add both rows. If the layout overflows the plot, capacity is zero.','grade=4&lesson=g4-groups','bays'),numeric('A group of '+parkingSite.demand+' cars arrives. How many more bays are needed, if any?',Math.max(0,parkingSite.demand-x.capacity),[parkingSite.demand,x.capacity,Math.max(0,parkingSite.demand-x.capacity)+3],'Required additional bays = max(0, demand − capacity).','grade=3&lesson=g3-sharing','bays')];
 case 3:return [numeric('Paving costs GH¢32 per square metre. What is the paving bill?',32000,[3200,1000,40000],'1,000 × 32 = GH¢32,000.','grade=4&lesson=g4-money','GH¢'),numeric('What is the full cost of your proposed design?',x.cost,[x.cost-1600,x.cost+2600,50000],'Add paving, bay markings, path, controls, accessibility and signage.','grade=4&lesson=g4-money','GH¢')];
 case 6:return [numeric('After all '+parkingSite.demand+' cars have parked, how many bays are still available?',x.capacity-parkingSite.demand,[x.capacity,parkingSite.demand,Math.max(0,x.capacity-parkingSite.demand)+2],'Available spaces = capacity − vehicles parked.','grade=2&lesson=g2-difference','bays'),choice('Which evidence best supports your proposal?',['The cars look attractive','The design fits, meets demand, protects pedestrians and stays within budget','I used the most expensive option','All questions were easy'],1,'A successful proposal explains measurable outcomes.','topic=modelling')];
 }
 }else{
 const x=bridgeMetrics(d);
 switch(stage){
 case 0:return [choice('Why do the two communities need a bridge?',['The stream is decorative','They need reliable access to school and the market without crossing water','They need more trees','They want to remove the river'],1,'The crossing must keep people connected during rain.','topic=modelling'),choice('Which condition must be investigated before selecting a design?',['Only the paint colour','Just the cost of timber','River width, flood levels and expected users and loads','The size of the school bell'],2,'The physical site and users determine the design criteria.','topic=geometry')];
 case 1:return [numeric('The river is 12 m wide. Add 2 m of bank setback on each side. What minimum deck length is required?',16,[12,14,24],'12 + 2 + 2 = 16 m.','grade=2&lesson=g2-addition','m'),numeric('Water rises from 0.5 m to the 2 m flood mark. By how much does the depth rise?',1.5,[2.5,2,.5],'2 − 0.5 = 1.5 m.','grade=2&lesson=g2-difference','m')];
 case 2:return [numeric('Calculate the deck area of your proposed '+d.length+' m × '+d.width+' m bridge.',x.deckArea,[d.length+d.width,2*x.deckArea,x.deckArea+4],'Area = length × width.','grade=5&lesson=g5-area','m²'),numeric('What is the clearance above the modelled 2 m flood level?',x.clearance,[d.height,2,x.clearance+1],'Deck height − flood level.','topic=trigonometry','m')];
 case 3:return [numeric('Deck sections are 0.5 m long. How many sections are needed along the span?',x.planks,[d.length,x.planks+4,x.planks-2],'Round up length ÷ 0.5.','grade=3&lesson=g3-sharing','sections'),numeric('Find the total construction cost from the itemised estimate.',x.cost,[x.cost-12000,x.cost+4500,65000],'Add deck, structure, bank supports, selected features and elevation cost.','grade=4&lesson=g4-money','GH¢')];
 case 6:return [numeric('How many load units remain above the intended design load?',x.rating-x.targetLoad,[x.rating,x.targetLoad,x.rating-x.targetLoad+4],'Fictional rating minus the required load.','grade=2&lesson=g2-difference','units'),choice('What evidence makes this a better community proposal?',['It has the cheapest deck regardless of flood risk','It meets the modelled span, clearance, demand, access and budget checks','It uses more supports in the river','It is a photograph'],1,'A solution must satisfy multiple constraints, not simply cost.','topic=modelling')];
 }
 }
 return [];
}
export const budgetRows=(d:Design):[string,number][]=>isParking(d)?[['Paving: 1,000 m² × GH¢32',32000],['Bay markings: '+parkingMetrics(d).capacity+' × GH¢260',parkingMetrics(d).capacity*260],['Walkway: 40 m × '+d.walkway+' m × GH¢45',d.walkway*40*45],['Entry/exit control',d.gate?2600:0],['Accessible bay provision',d.accessible?900:0],['Signs and drainage allowance',1600]]:[['Deck: '+bridgeMetrics(d).deckArea+' m² × GH¢550',bridgeMetrics(d).deckArea*550],['Structure ('+d.type+')',{beam:9000,truss:18000,arch:19500}[d.type]],['Bank supports',12000],['Channel pier',d.pier?4000:0],['Rails: two sides × GH¢200/m',d.rails?d.length*400:0],['Approach ramps',d.ramp?4500:0],['Extra elevation',Math.max(0,d.height-1.5)*1600],['Reinforcement',strengthOptions[d.strength??'standard'].cost]];
export type Progress={stage:number;question:number;design:Design;built:boolean;tested:boolean;passed:boolean;complete:boolean;attempts:number;surveyed:boolean};
export const newProgress=(m:Mission):Progress=>({stage:0,question:0,design:initial(m),built:false,tested:false,passed:false,complete:false,attempts:0,surveyed:false});
export function advance(p:Progress,m:Mission,selected:number):Progress{
 const q=tasks(m,p.stage,p.design);if(p.stage===1&&!p.surveyed||!q[p.question]||q[p.question].correct!==selected)return p;
 if(p.question+1<q.length)return {...p,question:p.question+1};
 return p.stage===6?(p.passed?{...p,question:0,complete:true}:p):{...p,stage:p.stage+1,question:0};
}
export function revise(p:Progress):Progress{return {...p,stage:2,question:0,built:false,tested:false,passed:false,complete:false}}
export function construct(p:Progress):Progress{return p.stage===4?{...p,built:true,stage:5}:p}
export function finishTest(p:Progress):Progress{if(p.stage!==5||!p.built)return p;const passed=(isParking(p.design)?evaluateParking(p.design):evaluateBridge(p.design)).pass;return {...p,tested:true,passed,attempts:p.attempts+1}}
export function present(p:Progress):Progress{return p.stage===5&&p.tested&&p.passed?{...p,stage:6,question:0}:p}
