import {useEffect,useRef,useState} from 'react';
import type {Mission} from './simulation';
import {communityConversations} from './communityLife';
export function useCommunityVoice(mission:Mission){
 const lines=communityConversations[mission], [line,setLine]=useState(-1),[active,setActive]=useState(false),[status,setStatus]=useState('');
 const utterance=useRef<SpeechSynthesisUtterance|null>(null), generation=useRef(0);
 const stop=()=>{generation.current++;if(utterance.current){utterance.current.onend=null;utterance.current.onerror=null;window.speechSynthesis?.cancel();utterance.current=null}setActive(false);setLine(-1)};
 const read=(index:number,gen:number,voices:SpeechSynthesisVoice[])=>{if(gen!==generation.current)return;if(index>=lines.length){utterance.current=null;setActive(false);setLine(-1);setStatus('Conversation complete.');return}setLine(index);const u=new SpeechSynthesisUtterance(lines[index].text);const v=voices[index%2%voices.length];u.voice=v;u.lang=v.lang;u.rate=index===1?.96:.91;u.pitch=index===1?1.06:.92;u.volume=.85;utterance.current=u;u.onend=()=>{if(utterance.current===u){utterance.current=null;read(index+1,gen,voices)}};u.onerror=()=>{if(gen===generation.current){utterance.current=null;setActive(false);setStatus('Local speech unavailable. Read the conversation below.')}};window.speechSynthesis.speak(u)};
 function start(){stop();setStatus('');setLine(0);const synth=window.speechSynthesis;const voices=synth?.getVoices().filter(v=>v.localService&&v.lang.toLowerCase().startsWith('en')).sort((a,b)=>{const score=(v:SpeechSynthesisVoice)=>v.lang==='en-GH'?0:v.lang==='en-NG'?1:v.lang==='en-GB'?2:3;return score(a)-score(b)})??[];if(!voices.length){setStatus('No offline English voice installed. Read the dialogue or use Next line.');return}try{setActive(true);read(0,generation.current,voices)}catch{setActive(false);setStatus('Local speech unavailable. Read the dialogue below.')}} 
 function next(){stop();setLine((line+1)%lines.length);setStatus('Reading mode')}
 useEffect(()=>()=>{generation.current++;if(utterance.current){utterance.current.onend=null;utterance.current.onerror=null;window.speechSynthesis?.cancel();utterance.current=null}},[mission]);
 return {line,active,status,lines,start,stop,next}
}
