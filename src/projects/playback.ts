export type PlaybackKind='assessment'|'replay';
export const playbackSpeeds=[.5,1,2,5] as const;
export function nextTime(time:number,duration:number,elapsedSeconds:number,speed:number){return Math.max(0,Math.min(duration,time+Math.max(0,elapsedSeconds)*speed))}
export function seekTime(value:number,duration:number){return Number.isFinite(value)?Math.max(0,Math.min(duration,value)):0}
export function replayAvailable(state:{built:boolean;tested:boolean;stage:number}){return state.built&&state.tested&&(state.stage===5||state.stage===6)}
