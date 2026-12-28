import {useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Person} from './people';
import {logisticsPose,livingBudget,type CargoKind} from './livingWorld';
import {useVisualQuality} from '../vr/visualQuality';
import type {Mission} from './simulation';
const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.84}),cache=new Map<CargoKind,T.BufferGeometry>();
export function cargoGeometry(kind:CargoKind){
 const cached=cache.get(kind);if(cached)return cached;const parts:T.BufferGeometry[]=[];
 const b=(x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);g.deleteAttribute('uv');const color=new T.Color(c),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3)a.set([color.r,color.g,color.b],i);g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g)};
 if(kind==='aggregate'||kind==='marking'){b(0,0,0,.53,.32,.42,kind==='aggregate'?'#c1ad83':'#d9dce0');b(0,.12,0,.59,.07,.46,'#87765d');for(const x of [-.22,.22])b(x,-.02,0,.07,.29,.44,'#978467')}
 else if(kind==='steel'){for(let i=0;i<3;i++)b(0,i*.09-.08,0,.82,.07,.17,'#6c8594');b(0,.01,0,.10,.28,.21,'#d0a642')}
 else if(kind==='timber'||kind==='ramp'){for(let i=0;i<3;i++)b(0,i*.08-.08,0,.78,.065,.28,kind==='timber'?'#ae8a54':'#aaa6a0');for(const x of [-.25,.25])b(x,0,0,.065,.27,.31,'#654f3a')}
 else if(kind==='kerb'){for(const x of [-.18,.18])b(x,0,0,.31,.20,.47,'#c1c0b0')}
 else{b(0,0,0,.53,.25,.38,'#e1b347');b(0,.15,0,.57,.06,.41,'#556e7b')}
 const g=mergeGeometries(parts)!;parts.forEach(p=>p.dispose());g.computeBoundingBox();cache.set(kind,g);return g
}
// A single physical cargo mesh, interpolated between a resting point and live skeletal hand anchor.
function Delivery({mission,step,progress,i}:{mission:Mission;step:number;progress:number;i:number}){
 const p=logisticsPose(mission,step,progress,i),y=mission==='bridge'?2.35:.08,geo=useMemo(()=>cargoGeometry(p.kind),[p.kind]),anchor=useRef<T.Mesh>(null),cargo=useRef<T.Mesh>(null),root=useRef<T.Group>(null);
 const hand=useMemo(()=>new T.Vector3(),[]),rest=useMemo(()=>new T.Vector3(),[]);
 const ground=p.phase==='collect'?p.start:p.end;
 useFrame(()=>{if(!anchor.current||!cargo.current||!root.current)return;anchor.current.getWorldPosition(hand);root.current.worldToLocal(hand);const heading=Math.atan2(p.end[0]-p.start[0],p.end[1]-p.start[1]);rest.set(ground[0]+Math.sin(heading)*.47,y+.19,ground[1]+Math.cos(heading)*.47);
 cargo.current.position.copy(rest.lerp(hand,p.grip));cargo.current.rotation.y=heading;});
 return <group ref={root}><group position={[p.x,y,p.z]} rotation={[0,p.rotation,0]}><Person x={0} z={0} i={9+i} worker outfit="supervisor" detail={false} ambient phase={progress*10} handAnchor={anchor} activity={()=>({moving:p.moving,speed:1.3,motion:p.motion,time:progress*10,work:'carry',effort:p.phase==='return'?0:1,crouch:p.crouch,reach:p.grip<1?.35:0})}/><mesh ref={anchor} visible={false} position={[0,1,.4]}/></group><mesh ref={cargo} position={[ground[0],y+.19,ground[1]+.35]} geometry={geo} material={mat} dispose={null}/></group>
}
export function Logistics({mission,step,progress}:{mission:Mission;step:number;progress:number}){const n=livingBudget(useVisualQuality()).logistics;return <>{Array.from({length:n},(_,i)=><Delivery key={i} mission={mission} step={step} progress={progress} i={i}/>)}</>}
