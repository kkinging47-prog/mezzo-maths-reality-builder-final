import {createContext,useContext} from 'react';
export type VisualQuality='performance'|'balanced'|'ultra';
export const QualityContext=createContext<VisualQuality>('balanced');
export const useVisualQuality=()=>useContext(QualityContext);
export function visualQuality(scale:number):VisualQuality{return scale<.65?'performance':scale<.95?'balanced':'ultra'}

// Hysteresis prevents the dual-eye renderer from oscillating between quality levels.
export function qualityDecision(fps:number,scale:number,max:number,bad:number,good:number){
 if(fps<42){bad++;good=0}else if(fps>57){good++;bad=0}else{good=0;bad=0}
 if(bad>=2&&scale>.45)return {scale:Math.max(.45,Math.round((scale-.12)*100)/100),bad:0,good:0};
 if(good>=4&&scale<max)return {scale:Math.min(max,Math.round((scale+.08)*100)/100),bad:0,good:0};
 return {scale,bad,good}
}
