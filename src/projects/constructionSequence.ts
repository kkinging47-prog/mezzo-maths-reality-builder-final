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
 const u=clamp(p),side=i%2===0?-1:1,cycle=(u*(step===2?3:2)+i*.21)%1;
 const action:WorkAction=u>.88?'inspect':m==='parking'?(step===1?'dig':step===2?'paint':step===3?(i%2?'hammer':'carry'):i%2?'signal':'hammer'):(step===1?(i%2?'dig':'carry'):step===2?(i%2?'signal':'carry'):step===3?'hammer':i%2?'inspect':'dig');
 const moving=action==='carry',travel=moving?Math.sin(cycle*Math.PI*2)*1.2:0;
 const x=m==='parking'?(step===4?-17.4:-10+20*smooth(u))+i*1.45+travel:side*(14+i*.9)+travel;
 const z=m==='parking'?(step===3?-9.2:step===4?5.6:step===2?8.8:3.1):i%2? -7.5:4.4;
 return {x,z,rotation:m==='parking'?(step===3?Math.PI:0):side>0?-Math.PI/2:Math.PI/2,action,moving,time:u*constructionDuration(m)/1000+i*.53};
}
export function constructionCamera(m:Mission,step:number):{position:[number,number,number];target:[number,number,number]}{
 if(m==='parking')return step===4?{position:[-11,7,9],target:[-5,.25,1]}:{position:[11,11,13],target:[0,.1,step===3?-3:0]};
 return step===1?{position:[-13,9,13],target:[-5,1.5,0]}:step===2||step===3?{position:[10,11,15],target:[0,1.6,0]}:{position:[-13,9,10],target:[0,1.4,0]};
}
