import {useCallback,useEffect,useRef,useState} from 'react';
import {type Member,type Learner} from '../school/client';
import {apply,fresh,type ProjectAction,type ProjectEvent,type ProjectState} from './journal';
import type {Mission} from './simulation';
type Cache={revision:number;state:ProjectState;pending:ProjectEvent[]};
type Cloud={member:Member;learner:Learner};
const empty=(mission:Mission):Cache=>({revision:0,state:fresh(mission),pending:[]});
const read=(key:string,mission:Mission):Cache=>{try{const v=JSON.parse(localStorage.getItem(key)||'null');if(v&&Number.isInteger(v.revision)&&Array.isArray(v.pending)&&v.state)return v}catch{}return empty(mission)};
export function useProjectSync(mission:Mission,cloud:Cloud|undefined,guest:ProjectState){
 const key=cloud?'mezzo-project-sync-v5:'+cloud.member.user_id+':'+cloud.member.school_id+':'+cloud.learner.id+':'+mission:'';
 const [cache,setCache]=useState<Cache>(()=>key?read(key,mission):{revision:0,state:guest,pending:[]});
 const ref=useRef(cache),busy=useRef(false),mounted=useRef(true),conflict=useRef(false);
 const [status,setStatus]=useState(key?'Connecting to school records…':'Guest practice · local only'),[ready,setReady]=useState(!key),[hasConflict,setHasConflict]=useState(false);
 const persist=useCallback((v:Cache)=>{ref.current=v;if(mounted.current)setCache(v);try{if(key)localStorage.setItem(key,JSON.stringify(v));else localStorage.setItem('mezzo-problem-project-v1:'+mission,JSON.stringify(v.state));return true}catch{if(mounted.current)setStatus('Storage unavailable: unsaved changes may be lost.');return false}},[key,mission]);
 const fetchRemote=useCallback(async()=>{const r=await fetch('/api/school/projects?learner='+encodeURIComponent(cloud!.learner.id)+'&mission='+mission,{credentials:'same-origin',cache:'no-store'});if(r.status===401||r.status===403||r.status===404)throw Object.assign(Error('School access unavailable'),{denied:true});if(!r.ok)throw Error('School records unavailable');return await r.json() as {revision:number;state:ProjectState}},[key,mission]);
 const flush=useCallback(async()=>{
 if(!key||busy.current||conflict.current)return;busy.current=true;
 try{
 let current=ref.current;
 if(!current.pending.length){const remote=await fetchRemote();if(ref.current.pending.length===0)persist({...remote,pending:[]});if(mounted.current){setReady(true);setStatus('Synced to school');}return}
 while(ref.current.pending.length&&mounted.current){
 current=ref.current;const event=current.pending[0];
 const res=await fetch('/api/school/projects',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({actorId:cloud!.member.user_id,schoolId:cloud!.member.school_id,learnerId:cloud!.learner.id,mission,revision:current.revision,event})});
 if(res.status===401||res.status===403||res.status===404)throw Object.assign(Error('School access unavailable'),{denied:true});
 if(res.status===409||res.status===422){conflict.current=true;setHasConflict(true);setStatus('Sync paused: a conflicting school version or invalid action. Choose whether to load the school copy.');return}
 const r=await res.json();if(!res.ok||r.accepted!==event.id)throw Error(r.error||'Project sync refused');
 persist({revision:r.revision,state:r.state,pending:ref.current.pending.filter(e=>e.id!==event.id)});
 }
 if(mounted.current){setReady(true);setStatus('Synced to school');}
 }catch(e){if(mounted.current){if((e as any)?.denied){setReady(false);setStatus('School access unavailable. Reconnect with an authorised account.');return}setReady(true);setStatus(ref.current.pending.length?'Offline or unavailable · '+ref.current.pending.length+' action(s) queued.':'School records unavailable · retry when connected.');}}finally{busy.current=false}
 },[key,mission,persist,fetchRemote]);
 useEffect(()=>{mounted.current=true;if(key){void flush();const t=window.setInterval(flush,8000);window.addEventListener('online',flush);window.addEventListener('focus',flush);return()=>{mounted.current=false;clearInterval(t);window.removeEventListener('online',flush);window.removeEventListener('focus',flush)}}return()=>{mounted.current=false}},[key,flush]);
 let p=cache.state;for(const event of cache.pending){const next=apply(p,mission,event.action);if(next)p=next;else break}
 function dispatch(action:ProjectAction){if(!ready||conflict.current)return false;let state=ref.current.state;for(const e of ref.current.pending){const next=apply(state,mission,e.action);if(!next)return false;state=next}const next=apply(state,mission,action);if(!next)return false;if(!key){persist({revision:0,state:next,pending:[]});return true}
 const events=[...ref.current.pending,{id:crypto.randomUUID(),action}];if(events.length>512){setStatus('Too many unsynced changes. Reconnect before continuing.');return false}
 persist({...ref.current,pending:events});setStatus('Saved locally · syncing…');void flush();return true;
 }
 async function loadSchool(){if(!key||busy.current)return;busy.current=true;try{const r=await fetchRemote();persist({...r,pending:[]});conflict.current=false;setHasConflict(false);setReady(true);setStatus('Loaded school copy')}catch{setStatus('Could not load school copy. Pending changes retained.')}finally{busy.current=false}}
 return {p,dispatch,status,ready,hasConflict,loadSchool,flush};
}
