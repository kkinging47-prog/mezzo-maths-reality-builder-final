// Presentation-only choreography. The assessed dimensions, loads and progress remain authoritative.
import type {Mission} from './simulation';
export type WorkAction='carry'|'dig'|'hammer'|'signal'|'paint'|'inspect';
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const smooth=(x:number)=>{x=clamp(x);return x*x*(3-2*x)};
export const constructionPhases={
 parking:[['Deliver aggregate','Level and compact the surface','Finish the asphalt'],['Set out bay measurements','Paint the parking lines','Inspect the marked bays'],['Deliver kerbs','Lay the pedestrian walkway','Check the pathway'],['Prepare entrance equipment','Install the gate and signs','Inspect the entrance']],
 bridge:[['Deliver materials','Excavate and prepare foundations','Finish the supports'],['Prepare deck sections','Lift and place deck sections','Secure the deck'],['Prepare structural members','Fit reinforcement and railings','Check connections'],['Prepare access approaches','Finish ramps and approaches','Inspect the crossing']]
} as const;
export function constructionPhase(m:Mission,step:number,p:number){return constructionPhases[m][Math.max(0,Math.min(3,step-1))][Math.min(2,Math.floor(clamp(p)*3))]}
export function constructionDuration(m:Mission){return m==='parking'?7800:10800}
export function crewBudget(tier:'performance'|'balanced'|'ultra'){return tier==='performance'?2:tier==='balanced'?3:4}
export function crewPose(m:Mission,step:number,p:number,i:number){
 const u=clamp(p),side=i%2===0?-1:1;
 const action:WorkAction=u>.88?'inspect':m==='parking'?(step===1?'dig':step===2?'paint':step===3?(i%2?'hammer':'carry'):i%2?'signal':'hammer'):(step===1?(i%2?'dig':'carry'):step===2?(i%2?'signal':'carry'):step===3?'hammer':i%2?'inspect':'dig');
 // Approach, plant feet, work, then inspect; no translation during stationary tasks.
 const travel=1.35*smooth(u/.20)+.65*smooth((u-.76)/.12),moving=u<.20||u>.76&&u<.88;
 const motion=u<.20?Math.sin(Math.PI*u/.20):u>.76&&u<.88?Math.sin(Math.PI*(u-.76)/.12):0;
 const effort=smooth((u-.17)/.10)*(1-smooth((u-.73)/.10));
 const x=m==='parking'?(step===4?-17.4+i*1.25:-12+i*6)+travel:side*(14+i*.9)-side*travel*.33;
 const z=m==='parking'?(step===3?-9.2:step===4?5.6:step===2?8.8:3.1):i%2? -7.5:4.4;
 const rotation=m==='parking'?Math.PI/2:side>0?-Math.PI/2:Math.PI/2;
 return {x,z,rotation,action,moving,motion,effort:u>.88?smooth((u-.88)/.08):effort,time:u*constructionDuration(m)/1000+i*.53};
}
export function constructionCamera(m:Mission,step:number):{position:[number,number,number];target:[number,number,number]}{
 if(m==='parking')return step===4?{position:[-11,7,9],target:[-5,.25,1]}:{position:[11,11,13],target:[0,.1,step===3?-3:0]};
 return step===1?{position:[-13,9,13],target:[-5,1.5,0]}:step===2||step===3?{position:[10,11,15],target:[0,1.6,0]}:{position:[-13,9,10],target:[0,1.4,0]};
}

// Replay clock is display-only. No journal event is produced.
export function constructionReplayDuration(m:Mission){return constructionDuration(m)*4/1000+4}
export function constructionReplayFrame(m:Mission,seconds:number){const unit=constructionDuration(m)/1000,max=constructionReplayDuration(m),t=Number.isFinite(seconds)?Math.max(0,Math.min(max,seconds)):0;const complete=t>=unit*4;return {step:complete?4:Math.floor(t/unit)+1,progress:complete?1:Math.min(1,(t%unit)/unit),complete,time:t}}
export function completionCamera(m:Mission):{position:[number,number,number];target:[number,number,number]}{return m==='parking'?{position:[10,9,14],target:[0,.8,0]}:{position:[13,9,14],target:[0,1.8,0]}}
export type SceneWeather='day'|'evening'|'rain';
export function weatherPalette(mode:SceneWeather,flood=false){return flood||mode==='rain'?{sky:'#9facb7',ground:'#819795',light:'#d6e5f3',fill:.9,sun:.85}:mode==='evening'?{sky:'#eabd90',ground:'#aa7761',light:'#ffb178',fill:1.1,sun:1.65}:{sky:'#b8dfee',ground:'#91a36d',light:'#fff0d6',fill:1.65,sun:2.1}}
export function unloadingPose(progress:number,i:number){const t=clamp(progress),during=t>=.34&&t<=.78,u=clamp((t-.34)/.44),f=(u*3+i*.6180339)%1;return {visible:during&&u>.02&&u<.98,x:Math.sin(i*2.4)*.85,y:Math.max(.08,1.05*(1-f*f)),z:-3.1-f*1.2,scale:.09+(i%4)*.022,heap:smooth(u)}}
