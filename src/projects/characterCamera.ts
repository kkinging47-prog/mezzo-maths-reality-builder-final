import type {Mission} from './simulation';
export function guideCamera(mission:Mission,guide:number){const park=mission==='parking',s=park?.35:.52,x=park?-16+guide*3:-9.5+guide*1.7,z=park?9.5:2.5,y=park?.1:2.35;return {position:[(x+.40)*s,(y+1.50)*s,(z+2.65)*s] as [number,number,number],target:[x*s,(y+1.39)*s,z*s] as [number,number,number]}}
