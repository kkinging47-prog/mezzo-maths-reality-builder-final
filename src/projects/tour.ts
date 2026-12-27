import type {Mission,Design,Progress} from './simulation';
import {isParking} from './simulation';
type V=[number,number,number];
export type TourPoint={name:string;position:V;target:V};
// Ground-level paths deliberately exclude roads, water and any unverified deck.
export function tourPoints(mission:Mission,p:Progress):TourPoint[]{
 const d=p.design;if(mission==='parking'||isParking(d)){return [...[-16,-8,0,8,16].map((x,i):TourPoint=>({name:['West school path','Pedestrian approach','School frontage','East pedestrian path','East gate observation'][i],position:[x*.35,.72,-13.65*.35],target:[x*.35+1.2,.65,-2]})),{name:'Exit sidewalk',position:[8.4,.82,-1.87],target:[13,.65,0]},{name:'Community street',position:[14.7,.82,-1.87],target:[19.5,.65,0]},{name:'Crossing observation',position:[-1.05,.83,4.28],target:[0,.55,5.45]},{name:'Market pavement',position:[3.7,.83,6.65],target:[3.3,.65,7.4]}]}
 const left:TourPoint[]=[{name:'Community A path',position:[-9,2.03,0],target:[-4,2,0]},{name:'Bank A observation',position:[-4.6,2.03,0],target:[0,1.2,0]}];
 const right:TourPoint[]=[{name:'Bank B observation',position:[4.6,2.03,0],target:[0,1.2,0]},{name:'Community B path',position:[9,2.03,0],target:[4.6,2,0]}];
 if(!p.built||!p.passed||!d.ramp||!d.rails)return [...left,...right];
 const end=d.length/2*.52,h=d.height*.52+.85;
 return [{name:'Ramp A approach',position:[-end-2.08,2.03,0],target:[-end,h,0]},{name:'Deck A',position:[-end+.18,h,0],target:[0,h,0]},{name:'Mid-span',position:[0,h,0],target:[end,h,0]},{name:'Deck B',position:[end-.18,h,0],target:[end+2,h,0]},{name:'Ramp B approach',position:[end+2.08,2.03,0],target:[end,h,0]}];
}
export function tourIndex(step:number,count:number){return Math.max(0,Math.min(count-1,Math.trunc(step)))}
