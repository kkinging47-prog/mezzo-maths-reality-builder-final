import {bridgeMetrics,evaluateBridge,type BridgeDesign} from './simulation';
// Fictional classroom load units. They are deliberately not real mass ratings,
// engineering load combinations or traffic permission.
export const vehicleTrials=[{kind:'car',label:'Car',units:18,width:2.5,length:4.2},{kind:'cargo',label:'Loaded cargo truck',units:90,width:3.5,length:6.5}] as const;
export const trialSeconds=12,approachSeconds=5.5,departureSeconds=5.5;
export function bridgePedestrianDuration(d:BridgeDesign){return evaluateBridge(d).duration+approachSeconds+departureSeconds}
export function bridgeVisualDuration(d:BridgeDesign){return bridgePedestrianDuration(d)+2*trialSeconds}
export function bridgeTrial(d:BridgeDesign,index:number){const vehicle=vehicleTrials[index],rating=bridgeMetrics(d).rating,withinLoad=vehicle.units<=rating,withinWidth=d.width>=vehicle.width;return {...vehicle,rating,withinLoad,withinWidth,ratio:vehicle.units/rating,modelFit:withinLoad&&withinWidth&&evaluateBridge(d).traversable}}
export function bridgePhase(d:BridgeDesign,t:number){const base=bridgePedestrianDuration(d);if(t<base)return {kind:'pedestrians' as const,progress:Math.max(0,t/base),index:-1,elapsed:t};if(t>=base+2*trialSeconds)return {kind:'complete' as const,progress:1,index:1,elapsed:trialSeconds};const index=Math.min(1,Math.floor((t-base)/trialSeconds));return {kind:vehicleTrials[index].kind,progress:((t-base)%trialSeconds)/trialSeconds,index,elapsed:(t-base)%trialSeconds}}
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(v:number)=>{v=clamp(v);return v*v*(3-2*v)};
export function bridgeGroundHeight(d:BridgeDesign,x:number){const end=d.length/2;if(Math.abs(x)<=end)return d.height+.11;if(d.ramp&&Math.abs(x)<end+4)return .35+(d.height+.11-.35)*(1-(Math.abs(x)-end)/4);return .35}
// The assessed 16 crossings remain unchanged. Visual lead-in and walk-off are added.
export function bridgePedestrianPose(d:BridgeDesign,t:number,id:number,traversable:boolean){
 if(id<0||id>=16)return null;const end=d.length/2,local=t-approachSeconds-id*1.5,travel=d.length/1.2;
 if(!traversable){const p=clamp((local+approachSeconds)/approachSeconds);if(local< -approachSeconds||local>2.8)return null;return {x:-end-5.2-(id%4)*.72+p*.22,y:.35,z:-2.2+(id%3)*.73,moving:local<0,yaw:Math.PI/2}}
 if(local< -approachSeconds||local>travel+departureSeconds)return null;
 const x=local<0?-end+local:local<=travel?-end+local*1.2:end+Math.min(departureSeconds,local-travel);
 return {x,y:bridgeGroundHeight(d,x),z:(id%2===0?-.27:.27),moving:true,yaw:Math.PI/2}
}
// Physical model vehicle stays on the approach road. The translucent projected
// load indicator travels over the digital bridge, even when the load is too high.
export function bridgeTrialPose(d:BridgeDesign,t:number){const phase=bridgePhase(d,t);if(phase.index<0||phase.kind==='complete')return null;const trial=bridgeTrial(d,phase.index),stop=-(d.length/2+4+trial.length/2+1.1),p=phase.elapsed;
 const arrive=smooth(p/3.2),leave=smooth((p-9)/3),x=-34+(stop+34)*arrive-(stop+34)*leave;
 return {trial,index:phase.index,x,z:0,y:.38,braking:p>=2.6&&p<9,ghost:p>=3.2&&p<9,ghostX:-d.length/2+d.length*smooth((p-3.2)/5.8),elapsed:p}
}
export function riverFlow(t:number,i:number,flood:boolean){const speed=flood?3.1:1.65,seed=(i*2.399963229728653),lane=(i%7===0?5.25:i%7===1?-5.25:Math.sin(seed)*4.8),z=(((i*3.471+t*speed+27)%54)+54)%54-27;return {x:lane+Math.sin(z*.31+seed)*.18,z,y:(flood?1.98:.45)+.027+Math.sin(z*.74+t*2+i)*.012,length:(flood?1.45:.86)+((i*17)%11)*.075,width:.028+(i%4)*.024}}
export function siteActorBudget(tier:'performance'|'balanced'|'ultra'){return tier==='performance'?{workers:3,residents:4,foam:32,detail:false}:tier==='balanced'?{workers:5,residents:6,foam:54,detail:false}:{workers:7,residents:8,foam:80,detail:true}}
export function siteMachinePose(step:number,p:number){const u=clamp(p);return {truckX:-33+8*smooth(u*1.5),dump:step===1?Math.sin(Math.PI*u)*.55:0,excavatorYaw:Math.sin(u*Math.PI*2)*.42,boom:-.42+Math.sin(u*Math.PI*2)*.24,arm:.6+Math.cos(u*Math.PI*2)*.25,craneYaw:step===2?.4-u*.8:-.2,hook:step===2?4.5-3.0*smooth(u):3.4}}
