import {useEffect,useRef,useState} from 'react';
import {residents,type ResidentId} from './livingWorld';
import type {Mission} from './simulation';
export function useResidentDialogue(mission:Mission){
 const [selected,setSelected]=useState<ResidentId|undefined>(),[answer,setAnswer]=useState<number|null>(null),[speaking,setSpeaking]=useState(false),[status,setStatus]=useState('');
 const voice=useRef<SpeechSynthesisUtterance|null>(null),person=residents[mission].find(v=>v.id===selected);
 function stop(){if(voice.current){voice.current.onend=null;voice.current.onerror=null;window.speechSynthesis?.cancel();voice.current=null}setSpeaking(false)}
 function open(id:ResidentId){stop();setSelected(id);setAnswer(null);setStatus('')}
 function close(){stop();setSelected(undefined);setAnswer(null);setStatus('')}
 function ask(index:number){const info=person?.questions[index];if(!info)return;stop();setAnswer(index);setStatus('');try{const synth=window.speechSynthesis,voices=synth?.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().startsWith('en')).sort((a,b)=>Number(b.lang==='en-GH')-Number(a.lang==='en-GH'));if(!voices?.length){setStatus('Offline voice unavailable. Read the response.');return}const u=new SpeechSynthesisUtterance(info.reply);u.voice=voices[0];u.lang=voices[0].lang;u.rate=.92;u.pitch=person?.id==='supervisor'?.9:1.05;voice.current=u;setSpeaking(true);u.onend=()=>{if(voice.current===u){voice.current=null;setSpeaking(false)}};u.onerror=()=>{if(voice.current===u){voice.current=null;setSpeaking(false);setStatus('Offline speech unavailable. Read the response.')}};synth.speak(u)}catch{setSpeaking(false);setStatus('Offline speech unavailable. Read the response.')}}
 useEffect(()=>()=>{if(voice.current){voice.current.onend=null;voice.current.onerror=null;window.speechSynthesis?.cancel()}},[mission]);
 return {person,selected,answer,speaking,status,open,close,stop,ask,reply:answer===null?'':person?.questions[answer]?.reply??''}
}
