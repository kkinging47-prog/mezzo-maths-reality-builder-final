import {useMemo,useEffect} from 'react';
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {useVisualQuality} from '../vr/visualQuality';
import type {Mission} from './simulation';
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.83});
type V=[number,number,number];
export function streetGeometry(mission:Mission,detail:boolean){
 const out:T.BufferGeometry[]=[];
 const add=(g:T.BufferGeometry,p:V,c:string)=>{const q=g.index?g.toNonIndexed():g;if(q!==g)g.dispose();q.translate(...p);q.deleteAttribute('uv');const col=new T.Color(c),a=new Float32Array(q.attributes.position.count*3);for(let i=0;i<a.length;i+=3)a.set([col.r,col.g,col.b],i);q.setAttribute('color',new T.BufferAttribute(a,3));out.push(q)};
 const b=(p:V,s:V,c:string)=>add(new T.BoxGeometry(...s),p,c);
 const y=mission==='bridge'?2.35:.11;
 // Raised community verges only, separate from the assessment road and crossing.
 const sites:V[]=mission==='bridge'?[[-32,y,11],[32,y,11],[-25,y,-12],[25,y,-12]]:[[-43,y,-6.6],[43,y,-6.6],[-53,y,19.9],[53,y,19.9],[-18,y,38.5],[18,y,38.5]];
 for(const [x,Y,z] of sites){
  b([x,Y+.06,z],[3.7,.12,1.15],'#d8bb8e');
  for(let i=0;i<6;i++)b([x-1.5+i*.6,Y+.14,z],[.56,.035,1.06],i%2?'#e0c4a0':'#c9b7a0');
  for(const s of [-1,1]){b([x+s*.82,Y+.27,z],[.14,.42,.45],'#667976');b([x+s*.82,Y+.61,z-.18],[.08,.55,.10],'#667976')}
  for(let i=0;i<3;i++)b([x,Y+.47,z-.15+i*.15],[1.95,.09,.115],'#c98d4d');
  for(let i=0;i<2;i++)b([x,Y+.68+i*.17,z-.26],[1.95,.13,.09],'#c98d4d');
  b([x+1.53,Y+.41,z-.12],[.48,.7,.48],'#3d806b');b([x+1.53,Y+.77,z-.12],[.55,.1,.55],'#255b50');
  if(detail){for(const s of [-1,1]){add(new T.CylinderGeometry(.23,.30,.38,10),[x+s*1.58,Y+.20,z+.37],'#d8895d');add(new T.IcosahedronGeometry(.32,1),[x+s*1.58,Y+.55,z+.37],'#6dae45')}}
 }
 const g=mergeGeometries(out)!;out.forEach(x=>x.dispose());g.computeBoundingBox();return g
}
export function StreetDetails({mission}:{mission:Mission}){const detail=useVisualQuality()!=='performance',g=useMemo(()=>streetGeometry(mission,detail),[mission,detail]);useEffect(()=>()=>g.dispose(),[g]);return <mesh geometry={g} material={material} dispose={null}/>}
