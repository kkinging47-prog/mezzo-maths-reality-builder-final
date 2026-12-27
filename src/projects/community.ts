import {vehiclePosition,type ParkingDesign,type VehicleEvent} from './simulation';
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
 return vehiclePosition(e,t,d);
}
export const isGateCorridor=(x:number,z:number)=>Math.abs(x)>=20&&Math.abs(z)<gateHalfWidth;
