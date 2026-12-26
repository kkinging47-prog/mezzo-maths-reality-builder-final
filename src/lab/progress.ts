import { lessons } from './curriculum';
export type Stage='guided'|'challenge'|'assessment';
export type RecordEntry={guided:boolean;challenge:boolean;assessment:boolean;attempts:number;best:number;last:string};
export type Progress=Record<string,RecordEntry>;
export type Learner={id:string;alias:string;progress:Progress};
export type Store={active:string;learners:Learner[]};
const KEY='mezzo-lab-learners-v2',legacy='mezzo-lab-progress-v1';
const allowed=new Set([...lessons.map(l=>l.lessonId),'geometry','fractions','vectors','transformations','mensuration','trigonometry','algebra','probability','functions','modelling']);
export const empty=():RecordEntry=>({guided:false,challenge:false,assessment:false,attempts:0,best:0,last:''});
function cleanProgress(raw:unknown):Progress {
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
 return Object.fromEntries(Object.entries(raw).filter(([k,v])=>allowed.has(k)&&v&&typeof v==='object').map(([k,v])=>[k,{guided:v.guided===true,challenge:v.challenge===true,assessment:v.assessment===true,attempts:Number.isSafeInteger(v.attempts)?Math.max(0,Math.min(100000,v.attempts)):0,best:v.assessment===true?3:Number.isInteger(v.best)?Math.max(0,Math.min(3,v.best)):0,last:typeof v.last==='string'&&/^\d{4}-\d\d-\d\dT/.test(v.last)?v.last.slice(0,30):''}]));
}
function cleanLearner(raw:any):Learner|null {if(!raw||typeof raw.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(raw.id)||typeof raw.alias!=='string'||!raw.alias.trim())return null;return {id:raw.id,alias:raw.alias.trim().slice(0,40),progress:cleanProgress(raw.progress)}}
export function sanitizeStore(raw:any):Store|null {if(!raw||!Array.isArray(raw.learners)||raw.learners.length>100)return null;const learners=raw.learners.map(cleanLearner).filter(Boolean) as Learner[];const unique=learners.filter((l,i)=>learners.findIndex(a=>a.id===l.id)===i);if(!unique.length)return null;return {active:unique.some(l=>l.id===raw.active)?raw.active:unique[0].id,learners:unique}}
export function readStore():Store {try{const saved=sanitizeStore(JSON.parse(localStorage.getItem(KEY)||'null'));if(saved)return saved;const id=globalThis.crypto?.randomUUID?.()??'learner-'+Date.now();const initial={active:id,learners:[{id,alias:'Learner 1',progress:cleanProgress(JSON.parse(localStorage.getItem(legacy)||'{}'))}]};writeStore(initial);return initial}catch{return {active:'local',learners:[{id:'local',alias:'Learner 1',progress:{}}]}}}
export function writeStore(s:Store){try{localStorage.setItem(KEY,JSON.stringify(s));return true}catch{return false}}
export const activeLearner=(s:Store)=>s.learners.find(l=>l.id===s.active)??s.learners[0];
export function record(s:Store,id:string,stage:Stage,score?:number):Store{if(!allowed.has(id))return s;return {...s,learners:s.learners.map(l=>{if(l.id!==s.active)return l;const old=l.progress[id]??empty();const value={...old,last:new Date().toISOString()};if(stage==='assessment'){value.attempts++;value.best=Math.max(old.best,score??0);value.assessment=old.assessment||score===3}else value[stage]=true;return {...l,progress:{...l.progress,[id]:value}}})}}
export function mergeStore(s:Store,incoming:Store):Store {const learners=[...s.learners];for(const l of incoming.learners){const index=learners.findIndex(p=>p.id===l.id);if(index<0){if(learners.length<100)learners.push(l);continue}const old=learners[index];const progress={...old.progress};for(const [id,next] of Object.entries(l.progress)){const p=progress[id]??empty();progress[id]={guided:p.guided||next.guided,challenge:p.challenge||next.challenge,assessment:p.assessment||next.assessment,best:Math.max(p.best,next.best),attempts:Math.max(p.attempts,next.attempts),last:p.last>next.last?p.last:next.last}}learners[index]={...old,progress}}return {...s,learners}}
export function addLearner(s:Store,alias:string):Store {const name=alias.trim().slice(0,40);if(!name||s.learners.length>=100)return s;const id=globalThis.crypto?.randomUUID?.()??'learner-'+Date.now()+'-'+Math.random().toString(36).slice(2);return {active:id,learners:[...s.learners,{id,alias:name,progress:{}}]}}
