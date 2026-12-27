import {createContext,useContext} from 'react';
export type VisualQuality='performance'|'balanced'|'ultra';
export const QualityContext=createContext<VisualQuality>('balanced');
export const useVisualQuality=()=>useContext(QualityContext);
export function visualQuality(scale:number):VisualQuality{return scale<.65?'performance':scale<.95?'balanced':'ultra'}
