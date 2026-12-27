export type Mission='parking'|'bridge';
export type ParkingDesign={angle:45|60|90;bayWidth:number;aisle:number;walkway:number;gate:boolean;accessible:boolean};
export type BridgePurpose='pedestrian'|'car'|'truck'|'mixed';
export type BridgeStrength='standard'|'reinforced'|'heavy';
export type LoadCase='normal'|'peak'|'overload';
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
export function bridgeLoadScenario(d:BridgeDesign,level:LoadCase='normal'){
 const m=bridgeMetrics(d),purpose=d.purpose??'pedestrian',people=purpose==='pedestrian'||purpose==='mixed',cars=purpose==='car'||purpose==='mixed',trucks=purpose==='truck'||purpose==='mixed';
 const events:BridgeActor[]=[],count=level==='normal'?16:level==='peak'?24:40,spacing=level==='normal'?.65:level==='peak'?.48:.28;
 const add=(kind:BridgeActor['kind'],entry:number,load:number,z:number,speed:number)=>{events.push({id:events.length,kind,entry,exit:entry+d.length/speed,load,z,speed});};
 if(people)for(let i=0;i<count;i++)add('person',6+i*spacing,1,purpose==='mixed'?d.width/2-.65-(i%2)*.65:(i%2===0?-.33:.33),1.2);
 const roadZ=purpose==='mixed'?-.9:0;
 let next=6;
 if(trucks){next=people?6+(count-1)*spacing+.05:6;add('truck',next,level==='normal'?90:level==='peak'?115:200,roadZ,2.1);next+=d.length/2.1+11;}
 if(cars){add('car',next,level==='normal'?18:level==='peak'?28:65,roadZ,2.6);add('car',next+d.length/2.6+11,level==='normal'?18:level==='peak'?28:65,roadZ,2.6);}
 // Geometry determines access. Span weakness reduces the illustrative load rating.
 const accessible=d.length>=16&&d.width>=m.requiredWidth&&d.height>=2.5&&d.ramp&&d.rails&&!d.pier;
 const capacity=m.span>m.maxSpan?Math.floor(m.rating*m.maxSpan/m.span*.45):m.rating;
 let peak=0,collapseAt:number|null=null;
 for(const t of [...new Set(events.map(e=>e.entry+.45))].sort((a,b)=>a-b)){
  const load=events.filter(e=>e.entry<=t&&e.exit>t).reduce((sum,e)=>sum+e.load,0);peak=Math.max(peak,load);
  if(accessible&&collapseAt===null&&load>capacity)collapseAt=t;
 }
 const duration=Math.ceil(collapseAt!==null?collapseAt+7:Math.max(12,...events.map(e=>e.exit+6)));
 const crossed=accessible?events.filter(e=>e.exit<=(collapseAt??Infinity)):[];
 const blocked=accessible?'':d.length<16?'Deck does not reach both banks':d.width<m.requiredWidth?'Deck is too narrow for the selected users':d.height<2.5?'Bridge is too low for the flood':d.pier?'Channel obstruction prevents the flood test':'Complete the ramps and protective rails';
 return {events,capacity,peak,collapseAt,duration,accessible,blocked,crossed,level};
}
export type BridgeLoadScenario=ReturnType<typeof bridgeLoadScenario>;
export function bridgeLoadAt(s:BridgeLoadScenario,t:number){return s.accessible?s.events.filter(e=>e.entry<=Math.min(t,s.collapseAt??Infinity)&&e.exit>Math.min(t,s.collapseAt??Infinity)).reduce((n,e)=>n+e.load,0):0;}
export function bridgeWaterAt(t:number,duration:number){const u=Math.max(0,Math.min(1,(t/duration-.12)/.5));return normalWater+(floodWater-normalWater)*u*u*(3-2*u);}
export function bridgeDeckY(d:BridgeDesign,x:number){const a=Math.abs(x)-d.length/2;if(a<=0)return d.height+.11;if(d.ramp&&a<4)return bridgeBank+(d.height+.11-bridgeBank)*(1-a/4);return bridgeBank;}
export function bridgeActorPose(d:BridgeDesign,s:BridgeLoadScenario,e:BridgeActor,t:number){
 const half=d.length/2,fall=s.collapseAt!==null&&t>=s.collapseAt,ts=fall?s.collapseAt!:t,local=ts-e.entry;
 if(local< -6||local>(e.exit-e.entry)+6)return null;
 const length=e.kind==='truck'?6.5:e.kind==='car'?4.2:.5;
 let x=local<0?-half+local*e.speed:Math.min(half+6*e.speed,-half+local*e.speed);
 if(!s.accessible)x=Math.min(x,-half-4-length/2);
 if(fall&&x< -half)return null;
 if(fall&&x>half)return null;
 let y=bridgeDeckY(d,x),tilt=0;
 if(fall){const u=Math.min(1,(t-s.collapseAt!)/3);if(e.kind==='person'&&u>.32)return null;y-=Math.min(y-.08,u*u*(d.height+1));tilt=(x<0?-1:1)*u*.7;}
 else tilt=Math.atan2(bridgeDeckY(d,x+.2)-bridgeDeckY(d,x-.2),.4);
 return {x,y,z:e.z,tilt,moving:s.accessible&&!fall,fall};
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
