import {useEffect,useRef,useState} from 'react';
import {residents,type ResidentId} from './livingWorld';
import type {Mission} from './simulation';
// Local speech engines usually emit word boundaries, not phonemes. Approximate
// mouth aperture from the current word; text remains available without voice.
export function wordMouth(text:string,index:number){const word=text.slice(Math.max(0,index)).match(/^\s*([A-Za-z]+)/)?.[1]?.toLowerCase()??'';return !word.length?0.28:Math.min(.95,.32+.52*(word.match(/[aeiou]/g)?.length??0)/Math.max(1,word.length)+.08*Number(/[ao]/.test(word)))}
export function useResidentDialogue(mission:Mission){
 const [selected,setSelected]=useState<ResidentId|undefined>(),[answer,setAnswer]=useState<number|null>(null),[speaking,setSpeaking]=useState(false),[status,setStatus]=useState(''),[mouth,setMouth]=useState(0);
 const voice=useRef<SpeechSynthesisUtterance|null>(null),person=residents[mission].find(v=>v.id===selected);
 function stop(){if(voice.current){voice.current.onend=null;voice.current.onerror=null;voice.current.onboundary=null;window.speechSynthesis?.cancel();voice.current=null}setSpeaking(false);setMouth(0)}
 function open(id:ResidentId){stop();setSelected(id);setAnswer(null);setStatus('')}
 function close(){stop();setSelected(undefined);setAnswer(null);setStatus('')}
 function ask(index:number){const info=person?.questions[index];if(!info)return;stop();setAnswer(index);setStatus('');try{const synth=window.speechSynthesis,voices=synth?.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().startsWith('en')).sort((a,b)=>Number(b.lang==='en-GH')-Number(a.lang==='en-GH'));if(!voices?.length){setStatus('Offline voice unavailable. Read the response.');return}const u=new SpeechSynthesisUtterance(info.reply);u.voice=voices[0];u.lang=voices[0].lang;u.rate=.92;u.pitch=person?.id==='supervisor'?.9:1.05;voice.current=u;setSpeaking(true);setMouth(.57);u.onboundary=e=>{if(voice.current===u)setMouth(wordMouth(info.reply,e.charIndex))};u.onend=()=>{if(voice.current===u){voice.current=null;setSpeaking(false);setMouth(0)}};u.onerror=()=>{if(voice.current===u){voice.current=null;setSpeaking(false);setMouth(0);setStatus('Offline speech unavailable. Read the response.')}};synth.speak(u)}catch{setSpeaking(false);setMouth(0);setStatus('Offline speech unavailable. Read the response.')}}
 useEffect(()=>()=>{if(voice.current){voice.current.onend=null;voice.current.onerror=null;voice.current.onboundary=null;window.speechSynthesis?.cancel()}},[mission]);
 return {person,selected,answer,speaking,mouth,status,open,close,stop,ask,reply:answer===null?'':person?.questions[answer]?.reply??''}
}
