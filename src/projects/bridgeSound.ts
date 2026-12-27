import type {BridgeCue} from './simulation';
// Locally synthesized Foley: filtered noise transients, irregular metallic
// resonances and low-frequency impacts. No music, asset downloads or services.
export function playBridgeCue(ctx:AudioContext,output:AudioNode,cue:BridgeCue,speed=1,pan=0){
 const t=ctx.currentTime,rate=Math.max(.65,Math.min(2,speed)),energy=Math.max(.12,Math.min(1,cue.energy)),bus=ctx.createGain(),panner=ctx.createStereoPanner();bus.gain.value=.72*energy;panner.pan.value=Math.max(-.8,Math.min(.8,pan));bus.connect(panner).connect(output);
 let latest=.1;
 const noise=(offset:number,length:number,band:number,volume:number,type:BiquadFilterType='bandpass',q=.7,endBand=band)=>{
  offset/=rate;length/=rate;latest=Math.max(latest,offset+length);const count=Math.ceil(length*ctx.sampleRate),b=ctx.createBuffer(1,count,ctx.sampleRate),a=b.getChannelData(0);let brown=0;
  // A textured broadband transient: correlated low-frequency noise plus crisp grit.
  for(let i=0;i<count;i++){const w=Math.random()*2-1;brown=.92*brown+.08*w;a[i]=.58*w+.75*brown;}
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=b;filter.type=type;filter.frequency.setValueAtTime(band,t+offset);filter.frequency.exponentialRampToValueAtTime(Math.max(45,endBand),t+offset+length);filter.Q.value=q;g.gain.setValueAtTime(.0001,t+offset);g.gain.linearRampToValueAtTime(volume,t+offset+Math.min(.018,length*.22));g.gain.exponentialRampToValueAtTime(.0001,t+offset+length);src.connect(filter).connect(g).connect(bus);src.start(t+offset);src.stop(t+offset+length+.008);
 };
 const resonance=(offset:number,length:number,freq:number,end:number,vol:number,type:OscillatorType='sine')=>{
  offset/=rate;length/=rate;latest=Math.max(latest,offset+length);const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t+offset);o.frequency.exponentialRampToValueAtTime(end,t+offset+length);g.gain.setValueAtTime(.0001,t+offset);g.gain.linearRampToValueAtTime(vol,t+offset+.009);g.gain.exponentialRampToValueAtTime(.0001,t+offset+length);o.connect(g).connect(bus);o.start(t+offset);o.stop(t+offset+length+.012);
 };
 if(cue.kind==='creak'){
  noise(0,.75,580,.23,'bandpass',2.5,220);noise(.1,.48,1850,.08,'bandpass',5,720);
  [83,142,267,439].forEach((f,i)=>resonance(i*.045,.48+i*.045,f,f*.72,.032/(i+1),'triangle'));
 }else if(cue.kind==='crack'){
  for(let i=0;i<4;i++)noise(i*.037,.11,1950+i*800,.23/(1+i*.24),'bandpass',.9,370);
  noise(0,.35,170,.29,'lowpass',.7,75);resonance(0,.22,108,42,.12);
 }else if(cue.kind==='snap'){
  noise(0,.19,2600,.38,'highpass',.72,650);noise(0,.45,420,.30,'lowpass',.8,105);
  [123,267,491,827,1363].forEach((f,i)=>resonance(i*.009,.31+i*.055,f,f*.67,.045/(1+i*.5),'triangle'));
 }else if(cue.kind==='impact'){
  noise(0,.7,155,.48,'lowpass',.72,70);noise(.025,.34,890,.25,'bandpass',.65,280);
  resonance(0,.55,76,31,.24);resonance(.035,.31,131,55,.075,'triangle');
  for(let i=0;i<4;i++)noise(.12+i*.06,.20,1100-i*160,.065,'bandpass',.8,220);
 }else {
  noise(0,.91,840,.34,'bandpass',.7,270);noise(0,.32,3300,.20,'highpass',.65,580);noise(.1,1.35,370,.22,'lowpass',.75,120);
  for(let i=0;i<6;i++)noise(.1+i*.12,.22,440+i*95,.035,'bandpass',1.8,130);
 }
 // Audio graph disconnects after the final envelope; no accumulated nodes.
 window.setTimeout(()=>{bus.disconnect();panner.disconnect();},(latest+.2)*1000);
}
