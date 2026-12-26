import {useEffect,useState,useCallback} from 'react';
import type {Progress,Stage} from '../lab/progress';
export type Member={user_id:string;school_id:string;role:'admin'|'teacher'|'learner';alias:string;learner_id:string|null;school_name:string;active:number};
export type Learner={id:string;alias:string;grade:number};
export type Evidence={seed:number;answers:number[]};
type Event={id:string;lessonId:string;stage:Stage;seed?:number;answers?:number[]};
export type Row=Progress[string]&{learnerId:string;lessonId:string};
export async function api<T>(path:string,body?:unknown):Promise<T>{const res=await fetch('/api/school/'+path,{credentials:'same-origin',cache:'no-store',...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});if(!res.headers.get('content-type')?.includes('application/json'))throw Error('School service requires online sign-in.');const data=await res.json();if(!res.ok)throw Error(data.error||'School service unavailable');return data}
export function useSchool(){
 const [member,setMember]=useState<Member|null>(null),[learners,setLearners]=useState<Learner[]>([]),[status,setStatus]=useState('Checking school access…'),[ready,setReady]=useState(false);
 const refresh=useCallback(async()=>{try{const s=await api<{member:Member|null}>('session');setMember(s.member);setReady(true);if(s.member){const l=await api<{learners:Learner[]}>('learners');setLearners(l.learners);setStatus('Connected')}else{setLearners([]);setStatus('No school membership')}}catch(e){setStatus(String((e as Error).message));}},[]);
 useEffect(()=>{void refresh();window.addEventListener('online',refresh);window.addEventListener('focus',refresh);return()=>{window.removeEventListener('online',refresh);window.removeEventListener('focus',refresh)}},[refresh]);
 return {member,learners,status,ready,refresh};
}
const read=(key:string):Event[]=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}};
const write=(key:string,events:Event[])=>localStorage.setItem(key,JSON.stringify(events));
const busy=new Set<string>();
export function useSchoolProgress(requested:string|null){
 const school=useSchool(),{member,learners}=school;
 const selected=learners.find(l=>l.id===(member?.role==='learner'?member.learner_id:requested));
 const key=member&&selected?'mezzo-school-outbox:'+member.user_id+':'+member.school_id+':'+selected.id:'';
 const [snapshot,setSnapshot]=useState<{key:string;progress:Progress}>({key:'',progress:{}}),[sync,setSync]=useState('');
 const flush=useCallback(async()=>{if(!key||!selected||busy.has(key))return;busy.add(key);try{
 const queue=read(key);let rows:Row[];if(queue.length){const batch=queue.slice(0,25);const response=await api<{accepted:string[];progress:Row[]}>('events',{learnerId:selected.id,events:batch,actorId:member?.user_id,schoolId:member?.school_id});write(key,read(key).filter(e=>!response.accepted.includes(e.id)));rows=response.progress;}else rows=(await api<{progress:Row[]}>('progress?learner='+encodeURIComponent(selected.id))).progress;
 setSnapshot({key,progress:Object.fromEntries(rows.map(r=>[r.lessonId,r]))});setSync(read(key).length?'Pending records will retry automatically':'All laboratory records synced');
 }catch(e){setSync('Not synced — '+read(key).length+' queued. '+(e as Error).message)}finally{busy.delete(key)}},[key,selected?.id]);
 useEffect(()=>{if(!key)return;void flush();const t=window.setInterval(flush,15000);window.addEventListener('online',flush);window.addEventListener('focus',flush);return()=>{clearInterval(t);window.removeEventListener('online',flush);window.removeEventListener('focus',flush)}},[key,flush]);
 function mark(lessonId:string,stage:Stage,evidence?:Evidence){if(!key)return;try{write(key,[...read(key),{id:crypto.randomUUID(),lessonId,stage,...evidence}]);setSync('Saved to device; syncing…');void flush()}catch{setSync('Could not save progress locally. Free browser storage and retry.');}}
 return {...school,selected,requiresSchool:!!requested||member?.role==='learner',progress:snapshot.key===key?snapshot.progress:{},sync,mark};
}
