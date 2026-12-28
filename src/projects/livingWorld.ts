// Deterministic presentation-only activity. Nothing here changes the journal, traffic or structural capacity.
import type {Mission} from './simulation';
const clamp=(v:number)=>Math.min(1,Math.max(0,Number.isFinite(v)?v:0));
const smooth=(v:number)=>{v=clamp(v);return v*v*(3-2*v)};
export type ResidentId='trader'|'teacher'|'supervisor';
export type Question={prompt:string;reply:string};
export type Resident={id:ResidentId;name:string;role:string;x:number;y:number;z:number;rotation:number;questions:Question[]};
export const residents:Record<Mission,Resident[]>={
 parking:[
 {id:'trader',name:'Ama',role:'Market trader',x:-8,y:.1,z:21.7,rotation:Math.PI,questions:[{prompt:'Why is the parking problem important?',reply:'When cars block the entrance, parents cannot reach the shops and children have to squeeze between vehicles. A clear exit and a separate footpath will help everyone.'},{prompt:'How can we estimate busy times?',reply:'Count the vehicles arriving in each five-minute interval. Compare the busiest interval with the number of bays and how quickly cars leave.'}]},
 {id:'teacher',name:'Ms. Adjei',role:'School teacher',x:-25.7,y:.12,z:7.2,rotation:Math.PI/2,questions:[{prompt:'What do children need?',reply:'A continuous walkway and a safe crossing, separated from the cars. A large parking capacity alone will not solve the problem.'},{prompt:'How should we test the design?',reply:'Watch the arrival and departure queues. Count how many vehicles are served, and check that the walkway and aisle remain usable.'}]},
 {id:'supervisor',name:'Kwame',role:'Construction supervisor',x:-13,y:.1,z:9.3,rotation:Math.PI,questions:[{prompt:'What do we measure before building?',reply:'Measure the plot length and width, then calculate the area. Allow room for the bays, driving aisle and pedestrian walkway before ordering materials.'},{prompt:'How do we keep costs down?',reply:'Calculate the actual quantities for the design before buying materials. Compare alternatives rather than removing essential safety features.'}]}
 ],
 bridge:[
 {id:'trader',name:'Ama',role:'Market trader',x:-15,y:2.35,z:10.15,rotation:Math.PI,questions:[{prompt:'Why does the community need a crossing?',reply:'Goods and customers are delayed by the river. A crossing that fits its intended users helps us reach the market in both communities.'},{prompt:'What happens when it rains?',reply:'Water can rise rapidly. Keep the bridge deck above the recorded flood level and allow space for water to flow below it.'}]},
 {id:'teacher',name:'Ms. Adjei',role:'School teacher',x:18,y:2.35,z:10.8,rotation:Math.PI,questions:[{prompt:'What do pupils need?',reply:'A stable walkway and protection at the edges. If vehicles also use the crossing, pedestrians need space separated from those vehicles.'},{prompt:'How can students test the bridge?',reply:'Compare different model loads. Observe the deck moving under weight and check whether the users can cross successfully.'}]},
 {id:'supervisor',name:'Kwame',role:'Construction supervisor',x:-18,y:2.35,z:-7.4,rotation:Math.PI/2,questions:[{prompt:'How do we choose bridge materials?',reply:'Use the mission measurements, span and expected load to compare the model design options. Record the material quantities and costs.'},{prompt:'Why does the deck bend?',reply:'Load produces bending. Supports and reinforcement can change the model capacity, so test your proposed structure with the intended load. This is a learning model, not a real engineering approval.'}]}
 ]};
export function residentCamera(m:Mission,id:ResidentId){const r=residents[m].find(v=>v.id===id)!;const s=m==='parking'?.35:.52,dx=Math.sin(r.rotation),dz=Math.cos(r.rotation);return {position:[(r.x+dx*2.8)*s,(r.y+1.65)*s,(r.z+dz*2.8)*s] as [number,number,number],target:[r.x*s,(r.y+1.45)*s,r.z*s] as [number,number,number]}}
export type CargoKind='aggregate'|'marking'|'kerb'|'gate'|'timber'|'steel'|'ramp';
export function logisticsPose(m:Mission,step:number,p:number,i:number){
 const t=clamp(p),u=clamp(t+i*.08*Math.sin(Math.PI*t)),k=step-1,side=i%2===0?-1:1;
 const start=m==='parking'?[-17+i*1.2,10.0+i*.65]:[side*23,-8.3-i*.65],end=m==='parking'?[-9+i*1.2,10.0+i*.65]:[side*16,-8.3-i*.65];
 const phase=u<.16?'collect':u<.56?'deliver':u<.72?'place':'return',f=phase==='collect'?0:phase==='deliver'?smooth((u-.16)/.40):phase==='place'?1:1-smooth((u-.72)/.28);
 const x=start[0]+(end[0]-start[0])*f,z=start[1]+(end[1]-start[1])*f,carrying=phase==='deliver'||phase==='place',moving=phase==='deliver'||phase==='return';
 const heading=Math.atan2(end[0]-start[0],end[1]-start[1]);const angle=heading+(phase==='return'?Math.PI+smooth((u-.94)/.06)*Math.PI:phase==='place'?smooth((u-.64)/.08)*Math.PI:0);
 const motion=phase==='deliver'?Math.sin(Math.PI*clamp((u-.16)/.40))**.5:phase==='return'?Math.sin(Math.PI*clamp((u-.72)/.28))**.5:0;
 // One cargo item moves continuously from source to both hands and back to ground.
 const grip=u<.16?smooth((u-.025)/.12):u<.56?1:u<.72?1-smooth((u-.565)/.10):0;
 const crouch=u<.16?Math.sin(Math.PI*clamp(u/.16)):u<.72&&u>.56?Math.sin(Math.PI*clamp((u-.56)/.16)):0;
 const kinds:CargoKind[]=m==='parking'?['aggregate','marking','kerb','gate']:['aggregate','timber','steel','ramp'];
 return {x,z,rotation:angle,phase,carrying,moving,motion,grip,crouch,bend:phase==='collect'?Math.sin(Math.PI*u/.16):phase==='place'?Math.sin(Math.PI*(u-.56)/.16):0,kind:kinds[Math.max(0,Math.min(3,k))],start,end,delivered:u>=.72};
}
// An exchange of a reusable produce basket: approach, receive, step away,
 // return the empty basket, and leave. Both actors share the same clock.
export function marketTransfer(t:number){const u=((t%30)+30)%30;return {toBuyer:smooth((u-6.2)/1.6)*(1-smooth((u-21.4)/1.6)),reach:smooth((u-5.5)/.8)*(1-smooth((u-7.8)/1.1))+smooth((u-20.4)/.8)*(1-smooth((u-23)/.7))}}
export function marketPose(t:number){const u=((t%30)+30)%30,transfer=marketTransfer(t),approach=smooth(u/4)*(1-smooth((u-10)/4))+smooth((u-16)/4)*(1-smooth((u-25)/4)),motion=u<4?Math.sin(Math.PI*u/4):u>=10&&u<14?Math.sin(Math.PI*(u-10)/4):u>=16&&u<20?Math.sin(Math.PI*(u-16)/4):u>=25&&u<29?Math.sin(Math.PI*(u-25)/4):0;return {rotation:Math.PI*(smooth((u-9.4)/.6)+smooth((u-14)/2)+smooth((u-24.4)/.6)+smooth((u-29)/1)),motion,approach,trade:u>=5&&u<9.4||u>=20.4&&u<24.4,item:transfer.toBuyer>=.5?'buyer':'seller',moving:u<4||u>=10&&u<14||u>=16&&u<20||u>=25&&u<29,returning:u>=10&&u<16||u>=25,gesture:Math.sin(u*3)}}
export function pupilPose(t:number,i:number){const u=((t+i*3)%18+18)%18,f=u<7?smooth(u/7):u<10?1:1-smooth((u-10)/8);return {offset:f*3.1,rotation:Math.PI/2+Math.PI*smooth((u-9)/1)+Math.PI*smooth((u-17)/1),motion:u<7?Math.sin(Math.PI*u/7):u>=10?Math.sin(Math.PI*(u-10)/8):0,moving:u<7||u>=10,returning:u>=10,chat:u>=7&&u<10}}
export function livingBudget(q:'performance'|'balanced'|'ultra'){return q==='performance'?{pupils:1,markets:1,logistics:1,plants:12}:q==='balanced'?{pupils:2,markets:1,logistics:2,plants:30}:{pupils:3,markets:2,logistics:2,plants:54}}
