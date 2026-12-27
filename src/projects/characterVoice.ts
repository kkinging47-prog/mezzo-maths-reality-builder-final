import {useEffect,useMemo,useRef,useState} from 'react';
import type {Mission} from './simulation';
export function useCharacterVoice(mission:Mission,index:number,text:string){
 const [voices,setVoices]=useState<SpeechSynthesisVoice[]>([]),[speaking,setSpeaking]=useState(false),[status,setStatus]=useState(''),[selected,setSelected]=useState('');
 const [mouth,setMouth]=useState(0);const utterance=useRef<SpeechSynthesisUtterance|null>(null);
 const prefsKey='mezzo-v7-voice:'+mission+':'+index;
 const cancel=()=>{if(utterance.current){utterance.current.onend=null;utterance.current.onerror=null;window.speechSynthesis?.cancel();utterance.current=null}setSpeaking(false);setMouth(0)};
 useEffect(()=>{if(!window.speechSynthesis)return;const update=()=>setVoices(window.speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().startsWith('en')));update();window.speechSynthesis.addEventListener('voiceschanged',update);return()=>window.speechSynthesis.removeEventListener('voiceschanged',update)},[]);
 useEffect(()=>{cancel();setStatus('');try{setSelected(localStorage.getItem(prefsKey)||'')}catch{setSelected('')}return()=>{if(utterance.current){utterance.current.onend=null;utterance.current.onerror=null;window.speechSynthesis?.cancel();utterance.current=null}}},[prefsKey,text]);
 const sorted=useMemo(()=>[...voices].sort((a,b)=>{const score=(v:SpeechSynthesisVoice)=>v.lang==='en-GH'?0:v.lang==='en-NG'?1:v.lang==='en-GB'?2:3;return score(a)-score(b)||a.name.localeCompare(b.name)}),[voices]);
 const prefer=sorted.find(v=>v.voiceURI===selected)??sorted[index%Math.max(sorted.length,1)];
 function choose(v:string){setSelected(v);try{localStorage.setItem(prefsKey,v)}catch{}}
 function speak(){if(speaking){cancel();return}if(!prefer){setStatus('No local English voice found. You can enable an offline English voice in your phone’s speech settings or read the dialogue.');return}try{const u=new SpeechSynthesisUtterance(text);u.voice=prefer;u.lang=prefer.lang;u.rate=mission==='parking'?(index===0?.94:1):index===0?.97:.9;u.pitch=index===0?1.07:.91;u.volume=.9;u.onboundary=e=>{if(utterance.current===u){const word=text.slice(e.charIndex,e.charIndex+(e.charLength||4));setMouth(/[ao]/i.test(word)?.95:/[ei]/i.test(word)?.65:.35)}};u.onend=()=>{if(utterance.current===u){utterance.current=null;setSpeaking(false);setMouth(0)}};u.onerror=()=>{if(utterance.current===u){utterance.current=null;setSpeaking(false);setMouth(0);setStatus('The selected local voice could not play. Try another voice.')}};utterance.current=u;setMouth(.55);setSpeaking(true);setStatus('');window.speechSynthesis.speak(u)}catch{setStatus('Speech is unavailable on this device.');setSpeaking(false)}}
 return {mouth,voices:sorted,selected:prefer?.voiceURI??'',choose,speak,cancel,speaking,status};
}
