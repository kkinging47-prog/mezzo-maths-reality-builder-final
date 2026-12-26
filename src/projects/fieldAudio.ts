import {useEffect,useRef,useState} from 'react';
import type {Mission} from './simulation';
// Local synthesis only: no audio downloads, remote voices, music, or external services.
function noise(ctx:AudioContext){const b=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);const a=b.getChannelData(0);let prev=0;for(let i=0;i<a.length;i++){prev=.82*prev+.18*(Math.random()*2-1);a[i]=prev}const s=ctx.createBufferSource();s.buffer=b;s.loop=true;return s}
export function useFieldAudio(mission:Mission,running:boolean,flood:boolean,building:boolean,speaking=false){
 const [enabled,setEnabled]=useState(false),[error,setError]=useState(''),[volume,setVolume]=useState(.55);const state=useRef<{ctx:AudioContext;master:GainNode;air:GainNode;water:GainNode;engine:GainNode;timer:number;bed:HTMLAudioElement}|null>(null);
 const flags=useRef({running,flood,building,speaking,volume});flags.current={running,flood,building,speaking,volume};
 function stop(){const s=state.current;state.current=null;if(s){clearInterval(s.timer);s.bed.pause();s.bed.removeAttribute('src');s.bed.load();void s.ctx.close().catch(()=>{})}setEnabled(false)}
 function start(){if(state.current){stop();return}try{
 const ctx=new AudioContext();const master=ctx.createGain();master.gain.value=.25*volume;const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-14;limiter.ratio.value=6;master.connect(limiter).connect(ctx.destination);
 const bed=new Audio('/projects/realism/'+mission+'-ambient.mp3');bed.loop=true;bed.preload='auto';const bedSource=ctx.createMediaElementSource(bed),bedGain=ctx.createGain();bedGain.gain.value=.8;bedSource.connect(bedGain).connect(master);void bed.play().catch(()=>{setError('Recorded-style ambience unavailable; local site effects still work.')});
 const layer=(frequency:number,type:BiquadFilterType,amount:number)=>{const src=noise(ctx),filter=ctx.createBiquadFilter(),gain=ctx.createGain();filter.type=type;filter.frequency.value=frequency;gain.gain.value=amount;src.connect(filter).connect(gain).connect(master);src.start();return gain};
 const air=layer(1000,'lowpass',.13),water=layer(620,'bandpass',mission==='bridge'?.8:0),engine=ctx.createGain();engine.gain.value=0;engine.connect(master);const motor=ctx.createOscillator();motor.type='triangle';motor.frequency.value=53;motor.connect(engine);motor.start();
 const tone=(freq:number,length:number,vol:number,end=freq,type:OscillatorType='sine')=>{const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+length);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(vol,t+.025);g.gain.exponentialRampToValueAtTime(.001,t+length);o.connect(g).connect(master);o.start(t);o.stop(t+length+.02)};
 let tick=0;const timer=window.setInterval(()=>{if(ctx.state!=='running')return;const f=flags.current,t=ctx.currentTime;master.gain.setTargetAtTime(.5*f.volume*(f.speaking?.28:1),t,.18);bedGain.gain.setTargetAtTime(f.flood?.7:1,t,.3);air.gain.setTargetAtTime(f.flood?.45:.13,t,.25);water.gain.setTargetAtTime(mission==='bridge'?(f.flood?1.4:.8):0,t,.3);engine.gain.setTargetAtTime(mission==='parking'?(f.running?.10:.035):0,t,.3);motor.frequency.setTargetAtTime(48+Math.sin(tick*.7)*12,t,.2);
 if(f.building){tone(mission==='bridge'?145:85,.12,.16,55,'triangle');tone(360,.07,.05,170)}
 else if(tick%9===0){tone(2100,.15,.045,3100);if(tick%18===0)tone(2900,.11,.03,2200)}
 else if(mission==='parking'&&f.running&&tick%17===0)tone(310,.22,.035,280,'triangle');tick++},320);
 state.current={ctx,master,air,water,engine,timer,bed};void ctx.resume().then(()=>{if(state.current?.ctx===ctx){setEnabled(true);setError('')}}).catch(()=>{stop();setError('Audio unavailable on this device.')});
 }catch{setError('Audio unavailable on this device.')}}
 useEffect(()=>{const visibility=()=>{const s=state.current;if(s){if(document.hidden){s.bed.pause();void s.ctx.suspend()}else{void s.ctx.resume().catch(()=>{});void s.bed.play().catch(()=>{})}}};document.addEventListener('visibilitychange',visibility);return()=>{document.removeEventListener('visibilitychange',visibility);const s=state.current;if(s){clearInterval(s.timer);s.bed.pause();s.bed.removeAttribute('src');s.bed.load();void s.ctx.close().catch(()=>{});state.current=null}}},[]);
 return {enabled,error,toggle:start,volume,setVolume};
}
