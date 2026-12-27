import {type ParkingDesign,type VehicleEvent} from './simulation';
// The assessed 40 × 25 m plot is unchanged. Outside it, the school drives meet
// a connected neighbourhood road. Departures travel to the visible junction.
export const gateHalfWidth=4.5;
export const departureRunout=8;
export const communityRoadEnd=61;
export function communityVehiclePosition(e:VehicleEvent,t:number,d:ParkingDesign){
 if(!e.slot)return null;
 if(e.leaveEnd!==undefined&&t>=e.leaveEnd){
  const k=(t-e.leaveEnd)/departureRunout;if(k>1)return null;
  return {x:22+(communityRoadEnd-22)*k,z:0,rotation:90};
 }
 if(t>=e.arrival&&t<e.start)return {x:-22-Math.min(39,(e.start-t)*(d.gate?1.7:1.05)),z:0,rotation:90};
 if(t<e.arrival)return null;
 const slot=e.slot;
 // Cubic turns align the moving car to the visual path and bring it to the exact assigned bay.
 const turnRadius=Math.min(2.2,d.aisle*.40),parkedAngle=slot.angle+(slot.row===0?180:0),angle=parkedAngle*Math.PI/180;
 const curve=(x0:number,z0:number,x1:number,z1:number,x2:number,z2:number,x3:number,z3:number,k:number,reverse=false)=>{const a=1-k,x=a*a*a*x0+3*a*a*k*x1+3*a*k*k*x2+k*k*k*x3,z=a*a*a*z0+3*a*a*k*z1+3*a*k*k*z2+k*k*k*z3,dx=3*a*a*(x1-x0)+6*a*k*(x2-x1)+3*k*k*(x3-x2),dz=3*a*a*(z1-z0)+6*a*k*(z2-z1)+3*k*k*(z3-z2);return {x,z,rotation:Math.atan2(reverse?-dx:dx,reverse?-dz:dz)*180/Math.PI}};
 if(e.leaveStart!==undefined&&e.leaveEnd!==undefined&&t>=e.leaveStart){const k=(t-e.leaveStart)/(e.leaveEnd-e.leaveStart),start=slot.x-turnRadius;if(k<.40){const u=k/.40;
  return curve(slot.x,slot.z,slot.x-Math.sin(angle)*turnRadius,slot.z-Math.cos(angle)*turnRadius,start+turnRadius*.55,0,start,0,u,true)}
 return {x:start+(22-start)*(k-.40)/.60,z:0,rotation:90}}
 if(t>=e.end)return {x:slot.x,z:slot.z,rotation:parkedAngle};
 const k=(t-e.start)/(e.end-e.start),start=slot.x-turnRadius;
 if(k<.62)return {x:-22+(start+22)*k/.62,z:0,rotation:90};
 return curve(start,0,start+turnRadius*.6,0,slot.x-Math.sin(angle)*turnRadius,slot.z-Math.cos(angle)*turnRadius,slot.x,slot.z,(k-.62)/.38);
}
export const isGateCorridor=(x:number,z:number)=>Math.abs(x)>=20&&Math.abs(z)<gateHalfWidth;

export function communityVehicleLights(e:VehicleEvent,t:number){const p=(t-e.start)/Math.max(.001,e.end-e.start),q=e.leaveStart!==undefined&&e.leaveEnd!==undefined?(t-e.leaveStart)/(e.leaveEnd-e.leaveStart):-1;return {braking:t>=e.arrival&&t<e.start||p>=.6&&p<1,signalling:(p>=.50&&p<1||q>=0&&q<.48)&&Math.floor(t*3)%2===0}}
