import {useMemo} from 'react';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Contact} from './realism';
import {equipmentPose} from './gameWorld';
import {useVisualQuality} from '../vr/visualQuality';
type V=[number,number,number];
type Machine='grader'|'marker'|'loader'|'utility'|'wheel'|'drum';
const cache=new Map<string,T.BufferGeometry>(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.69,metalness:.12});
export function machineGeometry(kind:Machine,detail:boolean){
 const key=kind+detail,old=cache.get(key);if(old)return old;
 const gs:T.BufferGeometry[]=[];
 const add=(g:T.BufferGeometry,p:V,c:string,rz=0)=>{g.rotateZ(rz);g.translate(...p);const q=g.index?g.toNonIndexed():g;if(q!==g)g.dispose();for(const a of Object.keys(q.attributes))if(a!=='position'&&a!=='normal')q.deleteAttribute(a);const col=new T.Color(c),arr=new Float32Array(q.attributes.position.count*3);for(let i=0;i<arr.length;i+=3)arr.set([col.r,col.g,col.b],i);q.setAttribute('color',new T.BufferAttribute(arr,3));gs.push(q)};
 const b=(p:V,s:V,c:string,soft=false)=>add(soft?new RoundedBoxGeometry(...s,1,Math.min(.10,...s.map(n=>n*.15))):new T.BoxGeometry(...s),p,c);
 const cyl=(p:V,r:number,h:number,c:string,rz=0)=>add(new T.CylinderGeometry(r,r,h,detail?16:10),p,c,rz);
 const yellow='#f2b328',dark='#43515a',glass='#4298bc',steel='#acb4b4';
 if(kind==='wheel'||kind==='drum'){
  const r=kind==='wheel'?.43:.47,w=kind==='wheel'?.27:1.65;
  cyl([0,0,0],r,w,kind==='wheel'?'#303b40':steel,Math.PI/2);
  for(const s of [-1,1]){cyl([s*(w/2+.016),0,0],r*.48,.05,yellow,Math.PI/2);cyl([s*(w/2+.048),0,0],r*.15,.025,dark,Math.PI/2)}
  if(detail||kind==='drum')for(let i=0;i<(detail?12:6);i++){const a=i*Math.PI*2/(detail?12:6);const g=new T.BoxGeometry(w*.97,.047,.072);g.rotateX(a);add(g,[0,Math.cos(a)*r,Math.sin(a)*r],kind==='wheel'?'#465056':'#8f9da3')}
 }else{
  const color=kind==='marker'?'#f3d64c':kind==='utility'?'#e7a239':yellow;
  b([0,.58,0],[1.7,.54,2.7],dark,true);b([0,.90,-.55],[1.65,.70,1.48],color,true);b([0,1.52,-.51],[1.32,1.05,1.13],color,true);
  b([0,1.69,.075],[1.12,.62,.045],glass);for(const s of [-1,1]){b([s*.674,1.69,-.48],[.035,.61,.86],glass);b([s*.72,1.22,-.51],[.10,.055,.20],steel);b([s*.84,.96,.58],[.18,.19,.16],'#fff2c3');b([s*.94,.58,-.25],[.28,.12,.5],steel)}
  b([0,2.08,-.50],[1.50,.17,1.28],color,true);cyl([.47,2.21,-.75],.095,.20,'#e87b21');cyl([-.54,1.28,-1.11],.07,.56,dark);
  for(let j=0;j<5;j++)b([0,.83+j*.075,-1.31],[1.1,.035,.035],dark);
  if(kind==='grader'){b([0,.72,.94],[1.40,.43,.76],color,true);b([0,.49,.70],[1.82,.21,.15],dark,true)}
  if(kind==='marker'){b([0,.98,.72],[1.44,.65,.94],'#f6f0dc',true);b([0,.39,1.36],[1.18,.17,.2],dark);for(const s of [-1,1])b([s*.49,.12,1.48],[.1,.31,.10],'#cfaa39')}
  if(kind==='loader'){for(const s of [-1,1]){b([s*.66,.79,1],[.15,.24,1.25],color,true);b([s*.61,.49,1.26],[.10,.14,.91],steel)}b([0,.28,1.67],[1.88,.49,.73],dark,true);b([0,.59,1.42],[1.83,.21,.21],color)}
  if(kind==='utility'){b([0,.94,.76],[1.67,.30,1.25],steel,true);for(const s of [-1,1])b([s*.73,1.18,.76],[.13,.36,1.15],color);b([0,1.16,1.32],[1.56,.38,.13],color)}
 }
 const g=mergeGeometries(gs)!;gs.forEach(x=>x.dispose());g.computeBoundingBox();cache.set(key,g);return g
}
export function SiteMachine({step,progress}:{step:number;progress:number}){
 const high=useVisualQuality()!=='performance',kind:Machine=step===1?'grader':step===2?'marker':step===3?'loader':'utility',q=equipmentPose(step,progress);
 const body=useMemo(()=>machineGeometry(kind,high),[kind,high]),wheel=useMemo(()=>machineGeometry('wheel',high),[high]),drum=useMemo(()=>machineGeometry('drum',high),[high]);
 return <group position={[step===4?-17+progress*4:q.x,.08,q.z]} rotation={[0,Math.PI/2,0]}><Contact x={0} z={0} w={2.2} l={3.5}/><mesh geometry={body} material={mat} dispose={null}/>
 {[-1,1].flatMap(s=>(step===1?[-.82]:[-.82,.88]).map(z=><mesh key={s+':'+z} position={[s*.78,.43,z]} rotation={[q.drum,0,0]} geometry={wheel} material={mat} dispose={null}/>))}
 {step===3&&<group position={[0,.62+Math.sin(progress*Math.PI)*.26,1.63]}>{[-.56,0,.56].map(x=><mesh key={x} position={[x,0,0]}><boxGeometry args={[.46,.18,.45]}/><meshStandardMaterial color="#ddc1a1"/></mesh>)}</group>}{step===2&&<mesh position={[0,.06,1.55]} scale={[.95,.02,.22]}><boxGeometry/><meshBasicMaterial color="#fff5d7"/></mesh>}{step===1&&<mesh position={[0,.47,1.04]} rotation={[q.drum,0,0]} geometry={drum} material={mat} dispose={null}/>}
 </group>
}
