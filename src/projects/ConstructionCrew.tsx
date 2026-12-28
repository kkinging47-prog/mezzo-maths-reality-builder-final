import {useMemo,useRef} from 'react';
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Person} from './people';
import {crewBudget,crewPose,type WorkAction} from './constructionSequence';
import {useVisualQuality} from '../vr/visualQuality';
import type {Mission} from './simulation';
const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8});
const cache=new Map<WorkAction,T.BufferGeometry>();
// Compact, original tool geometry. One merged draw per worker, near the hands.
export function toolGeometry(action:WorkAction){
 const old=cache.get(action);if(old)return old;
 const parts:T.BufferGeometry[]=[];
 const box=(s:[number,number,number],p:[number,number,number],c:string,r=0)=>{const g=new T.BoxGeometry(...s);g.rotateX(r);g.translate(...p);g.deleteAttribute('uv');const color=new T.Color(c),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3)a.set([color.r,color.g,color.b],i);g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g)};
 if(action==='carry'){box([.62,.30,.42],[0,0,0],'#a77949');for(const x of [-.23,.23])box([.08,.32,.44],[x,0,0],'#e3bb74')}
 if(action==='dig'||action==='paint'){box([.045,.84,.045],[0,-.20,0],'#b28a5c',-.5);box(action==='dig'?[.28,.27,.06]:[.36,.07,.18],[0,-.60,.21],action==='dig'?'#65777b':'#f4f1d4',-.5)}
 if(action==='hammer'){box([.055,.38,.055],[0,-.04,0],'#b68547');box([.28,.10,.12],[0,.16,0],'#637079')}
 if(action==='inspect'){box([.29,.035,.38],[0,0,0],'#825b34');box([.25,.009,.31],[0,.024,0],'#f8f4dc')}
 if(action==='signal')box([.045,.32,.045],[0,0,0],'#ef8c2f');
 const g=mergeGeometries(parts)!;parts.forEach(p=>p.dispose());g.computeBoundingBox();cache.set(action,g);return g;
}
function CrewMember({mission,step,progress,i}:{mission:Mission;step:number;progress:number;i:number}){
 const q=crewPose(mission,step,progress,i),g=useMemo(()=>toolGeometry(q.action),[q.action]),anchor=useRef<T.Mesh>(null);
 // Nearby props are positioned in the worker's local coordinate space rather than across traffic or decks.
 return <group position={[q.x,mission==='bridge'?2.35:.08,q.z]} rotation={[0,q.rotation,0]}>
 <Person outfit="supervisor" i={i} x={0} z={0} worker ambient phase={q.time} detail={false} handAnchor={anchor} activity={()=>({moving:q.moving,time:q.time,speed:.75,motion:q.motion,effort:q.effort,work:q.action})}/>
 <mesh ref={anchor} geometry={g} material={mat} position={[q.action==='carry'||q.action==='inspect'?0:.32,q.action==='hammer'?1.15:q.action==='carry'||q.action==='inspect'?1.05:.83,.47]} rotation={[q.action==='hammer'?Math.sin(q.time*4.8)*.6:0,0,0]} dispose={null}/>
 </group>
}
export function ConstructionCrew({mission,step,progress}:{mission:Mission;step:number;progress:number}){const n=crewBudget(useVisualQuality());return <>{Array.from({length:n},(_,i)=><CrewMember key={i} mission={mission} step={step} progress={progress} i={i}/>)}</>}
