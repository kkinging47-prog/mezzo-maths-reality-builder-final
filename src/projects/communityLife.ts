// Deterministic ambient motion; independent of school assessment events.
export type Place={x:number;z:number;yaw:number;turn:number};
export const crossingX=0, streetZ=15.3, backStreetZ=34, radius=4, streetSide=36;
const half=streetSide-radius,vertical=backStreetZ-streetZ-2*radius,arc=radius*Math.PI/2;
export const loopLength=4*half+2*vertical+4*arc,trafficCycle=28,driveSeconds=18;
const wrap=(v:number,n:number)=>((v%n)+n)%n;
export function communityTrafficBudget(q:'performance'|'balanced'|'ultra'){return q==='performance'?{vehicles:[0,1,2],crossers:1,extras:0}:q==='balanced'?{vehicles:[0,1,2],crossers:2,extras:1}:{vehicles:[0,1,2,3],crossers:2,extras:3}}
type Segment={len:number;get:(s:number)=>Place};
const straight=(x:number,z:number,dx:number,dz:number,len:number):Segment=>({len,get:s=>({x:x+dx*s,z:z+dz*s,yaw:Math.atan2(dx,dz),turn:0})});
const corner=(x:number,z:number,a:number):Segment=>({len:arc,get:s=>{const t=a+s/radius;return {x:x+Math.cos(t)*radius,z:z+Math.sin(t)*radius,yaw:Math.atan2(-Math.sin(t),Math.cos(t)),turn:1}}});
const segments=[straight(0,streetZ,1,0,half),corner(half,streetZ+radius,-Math.PI/2),straight(streetSide,streetZ+radius,0,1,vertical),corner(half,backStreetZ-radius,0),straight(half,backStreetZ,-1,0,2*half),corner(-half,backStreetZ-radius,Math.PI/2),straight(-streetSide,backStreetZ-radius,0,-1,vertical),corner(-half,streetZ+radius,Math.PI),straight(-half,streetZ,1,0,half)];
export function loopPosition(distance:number):Place{let s=wrap(distance,loopLength);for(const p of segments){if(s<p.len)return p.get(s);s-=p.len}return segments[0].get(0)}
// 4 virtual slots always remain evenly separated, irrespective of visible quality tier.
// Advance exactly one slot each cycle; at red, all vehicles are clear of the zebra.
export function trafficClock(t:number){const p=wrap(t,trafficCycle),cycle=Math.floor(t/trafficCycle),ramp=2,area=driveSeconds-ramp;let distance:number,speed:number;
 if(p<ramp){distance=p*p/(2*ramp);speed=p/ramp}
 else if(p<driveSeconds-ramp){distance=p-ramp/2;speed=1}
 else if(p<driveSeconds){const left=driveSeconds-p;distance=area-left*left/(2*ramp);speed=left/ramp}
 else {distance=area;speed=0}
 return {phase:p,advance:(cycle+distance/area)*loopLength/4,speed:speed*loopLength/4/area,braking:p>driveSeconds-ramp&&p<trafficCycle,walk:p>=driveSeconds+1&&p<trafficCycle-1,amber:p>=driveSeconds-ramp&&p<driveSeconds,red:p>=driveSeconds}
}
export function trafficActor(t:number,id:number){const c=trafficClock(t),d=c.advance+(id+.5)*loopLength/4,v=loopPosition(d),ahead=loopPosition(d+3);return {...v,speed:c.speed,braking:c.braking,signalling:(v.turn||ahead.turn)>0&&c.speed>.01}}
export function crossingActor(t:number,id:number){const c=trafficClock(t),cycle=Math.floor(t/trafficCycle),start=12.45,end=19.35,opposite=(cycle+id)%2!==0;const progress=Math.max(0,Math.min(1,(c.phase-driveSeconds-1)/(trafficCycle-driveSeconds-2)));return {x:crossingX+(id===0?-.5:.5),z:opposite?end-(end-start)*progress:start+(end-start)*progress,yaw:opposite?Math.PI:0,moving:c.walk,progress}}
export function dropOffActor(t:number,id:number){const p=wrap(t-id*.4,24),start=4,end=10,back=14,done=20,u=p<start?0:p<end?(p-start)/(end-start):p<back?1:p<done?1-(p-back)/(done-back):0;return {x:-27.4+u*3.05,z:7.3+id*.68,yaw:p<back?Math.PI/2:-Math.PI/2,moving:p>=start&&p<end||p>=back&&p<done}}
export function dropOffTaxi(t:number){const p=wrap(t,24);return {x:-30+Math.min(1,p/4)*3-Math.max(0,(p-20)/4)*3,z:9.4,yaw:Math.PI/2,speed:p<4||p>=20?.75:0,braking:p>=3&&p<20,signalling:p>=2&&p<5||p>=19&&p<22}}
export const communityConversations={
 parking:[{role:'School security officer',text:'Good morning, madam. Please use the pedestrian crossing and leave the school entrance clear.'},{role:'Parent',text:'Good morning. Thank you. I will drop my child off in the lay-by, then use the marked path to the school.'},{role:'School security officer',text:'That helps everyone. When the crossing is clear, the traffic can move safely again.'}],
 bridge:[{role:'Market trader',text:'Good morning. I need to take my produce to the other community, but the water is rising.'},{role:'Resident',text:'We need a crossing that is wide enough and safe above the flood level.'},{role:'Market trader',text:'A well-designed footbridge would help us reach the school and market without a long detour.'}]
} as const;
