import {useMemo,useRef,useEffect} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {useVisualQuality} from '../vr/visualQuality';
import {headData} from './humanHeadData';
import {Contact} from './realism';
type V=[number,number,number];
const bones:{name:string;parent:number;p:V}[]=[
{name:'pelvis',parent:-1,p:[0,.84,0]},{name:'spine',parent:0,p:[0,.15,0]},{name:'head',parent:1,p:[0,.42,0]},{name:'jaw',parent:2,p:[0,-.015,.085]},
{name:'leftArm',parent:1,p:[-.205,.32,0]},{name:'leftForearm',parent:4,p:[0,-.26,0]},{name:'rightArm',parent:1,p:[.205,.32,0]},{name:'rightForearm',parent:6,p:[0,-.26,0]},
{name:'leftLeg',parent:0,p:[-.10,-.02,0]},{name:'leftShin',parent:8,p:[0,-.37,0]},{name:'leftFoot',parent:9,p:[0,-.36,0]},
{name:'rightLeg',parent:0,p:[.10,-.02,0]},{name:'rightShin',parent:11,p:[0,-.37,0]},{name:'rightFoot',parent:12,p:[0,-.36,0]},
{name:'leftLid',parent:2,p:[-.052,.132,.135]},{name:'rightLid',parent:2,p:[.052,.132,.135]}];
function skeleton(){const bs=bones.map(x=>{const b=new T.Bone();b.name=x.name;b.position.set(...x.p);return b});bones.forEach((x,i)=>{if(x.parent>=0)bs[x.parent].add(bs[i])});bs[0].updateMatrixWorld(true);return bs}
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,metalness:0});
const cache=new Map<string,T.BufferGeometry>();
export function humanHead(){const bin=atob(headData),raw=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)raw[i]=bin.charCodeAt(i);const dv=new DataView(raw.buffer),n=dv.getUint16(0,true),m=dv.getUint16(2,true),pos=new Float32Array(n*3),uv=new Float32Array(n*2),indices=new Uint16Array(m);for(let i=0;i<n;i++){pos[i*3]=dv.getInt16(4+i*6,true)*.00016;pos[i*3+1]=(dv.getInt16(6+i*6,true)/1000-6.45)*.15;pos[i*3+2]=(dv.getInt16(8+i*6,true)/1000-.60)*.16;}for(let i=0;i<m;i++)indices[i]=dv.getUint16(4+n*6+i*2,true);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(indices,1));g.computeVertexNormals();return g}

// Each part is bound to a named joint. All coloured surfaces are batched into one skinned mesh.
export function geometry(i:number,worker:boolean,detail:boolean){const k=[i%12,worker,detail].join(':');const cached=cache.get(k);if(cached)return cached;
 const bs=skeleton(),pieces:T.BufferGeometry[]=[];
 const skin=['#734931','#865638','#9f6c4c','#62402f'][i%4],shirt=worker?'#df9a30':['#cf9d42','#316a88','#e4dac2','#a54b40'][i%4],pants=worker?'#3e4b4c':['#35404c','#665c4e','#363d42'][i%3];
 function part(g:T.BufferGeometry,b:number,p:V,s:V,c:string,rz=0){g.scale(...s);g.rotateZ(rz);g.translate(...p);g.applyMatrix4(bs[b].matrixWorld);const a=g.attributes.position,n=a.count,col=new Float32Array(n*3),idx=new Uint16Array(n*4),w=new Float32Array(n*4),color=new T.Color(c);for(let j=0;j<n;j++){col.set([color.r,color.g,color.b],j*3);idx[j*4]=b;w[j*4]=1}g.setAttribute('color',new T.BufferAttribute(col,3));g.setAttribute('skinIndex',new T.BufferAttribute(idx,4));g.setAttribute('skinWeight',new T.BufferAttribute(w,4));pieces.push(g)}
 const ell=(b:number,p:V,s:V,c:string)=>part(new T.SphereGeometry(1,detail?16:10,detail?12:8),b,p,s,c);
 const limb=(b:number,p:V,top:number,bottom:number,len:number,c:string)=>part(new T.CylinderGeometry(top,bottom,len,detail?12:8),b,p,[1,1,1],c);
 ell(0,[0,0,0],[.205,.15,.122],pants);
 ell(1,[0,.15,0],[.222,.275,.13],shirt);ell(1,[0,.32,0],[.221,.105,.123],shirt);
 limb(1,[0,.37,0],.065,.085,.14,skin);
 const head=humanHead();
 // Anatomical surface from the CC0 MakeHuman base, with restrained vertex shading and lower jaw weighting.
 part(head,2,[0,0,0],[1,1,1],skin);
 const hc=head.attributes.color,weights=head.attributes.skinWeight,indices=head.attributes.skinIndex,positions=head.attributes.position;
 for(let j=0;j<positions.count;j++){const px=positions.getX(j),py=positions.getY(j)-1.41,pz=positions.getZ(j);const mouthRegion=Math.abs(px)<.038&&py>.027&&py<.065&&pz>.115;if(mouthRegion){hc.setXYZ(j,hc.getX(j)*.68,hc.getY(j)*.55,hc.getZ(j)*.61)}if(py<.077&&py>-.025&&pz>.065){const w=Math.max(0,Math.min(.68,(.077-py)*12));indices.setXY(j,2,3);weights.setXY(j,1-w,w)}}
 for(const s of [-1,1]){ell(2,[s*.052,.132,.119],[.022,.015,.015],'#e2d5c4');ell(2,[s*.052,.132,.131],[.010,.010,.006],'#33271f');ell(2,[s*.052,.132,.137],[.005,.006,.003],'#171416');ell(2,[s*.052,.157,.12],[.026,.006,.009],'#29221e');ell(s<0?14:15,[0,0,0],[.029,.015,.008],skin)}
 part(new T.SphereGeometry(1,20,12,0,Math.PI*2,0,Math.PI*.57),2,[0,.21,-.023],[.14,.12,.145],'#25211f');
 if(i%4===1&&!worker)ell(2,[0,.25,-.1],[.12,.11,.12],'#29211d');
 if(worker){part(new T.SphereGeometry(1,12,8,0,Math.PI*2,0,Math.PI/2),2,[0,.25,0],[.176,.12,.167],'#e6b837');ell(2,[0,.25,.066],[.178,.018,.19],'#e6b837');for(const h of [.08,.26])ell(1,[0,h,.125],[.19,.022,.015],'#f4edb0')}
 else {ell(1,[0,.31,.12],[.078,.02,.017],'#e4e0cc');if(detail){for(const y of [.09,.17,.25])ell(1,[0,y,.13],[.008,.008,.007],'#d9c6a6');part(new T.BoxGeometry(.076,.075,.012),1,[.1,.18,.125],[1,1,1],shirt)}}
 part(new T.BoxGeometry(.36,.038,.25),0,[0,.028,0],[1,1,1],'#3d3029');part(new T.BoxGeometry(.053,.03,.012),0,[0,.028,.13],[1,1,1],'#b1a287');
 for(const [a,f,l,k,foot] of [[4,5,8,9,10],[6,7,11,12,13]]){
 ell(a,[0,-.025,0],[.085,.09,.082],shirt);limb(a,[0,-.115,0],.073,.058,.23,shirt);ell(a,[0,-.255,0],[.052,.057,.054],skin);
 limb(f,[0,-.11,0],.054,.037,.23,skin);ell(f,[0,-.24,.005],[.044,.075,.03],skin);
 limb(l,[0,-.16,0],.105,.069,.34,pants);ell(l,[0,-.36,0],[.071,.07,.072],pants);
 limb(k,[0,-.17,0],.068,.044,.34,pants);ell(foot,[0,-.032,.067],[.066,.06,.137],'#252b2d');ell(foot,[0,-.065,.067],[.07,.021,.14],'#161b1e');
 }
 const merged=mergeGeometries(pieces,false)!;pieces.forEach(p=>p.dispose());merged.computeBoundingSphere();cache.set(k,merged);return merged
}
export function Person({x,y=0,z,i=0,moving=false,talking=false,worker=false,rotation=0,speaking=false,mouth=0,detail,phase}:{x:number;y?:number;z:number;i?:number;moving?:boolean;talking?:boolean;worker?:boolean;rotation?:number;speaking?:boolean;mouth?:number;detail?:boolean;phase?:number}){
 const quality=useVisualQuality(),high=detail??quality!=='performance';
 const model=useMemo(()=>{const bs=skeleton();const mesh=new T.SkinnedMesh(geometry(i,worker,high),material);mesh.add(bs[0]);mesh.bind(new T.Skeleton(bs));mesh.frustumCulled=false;return {mesh,bs}},[i,worker,high]);
 useEffect(()=>()=>model.mesh.skeleton.dispose(),[model]);
 const r=useRef<T.Group>(null);
 useFrame(({clock,camera})=>{const t=phase===undefined?clock.elapsedTime:phase,cycle=t*7+i*.8,b=model.bs,stride=moving?.55:0;const wave=Math.sin(cycle);
 b[0].position.y=.84+(moving?Math.abs(wave)*.035:Math.sin(t*1.7+i)*.007);
 b[1].rotation.z=moving?wave*.035:Math.sin(t*1.3+i)*.015;
 for(const [leg,shin,foot,arm,fore,sign] of [[8,9,10,4,5,1],[11,12,13,6,7,-1]]){const swing=wave*sign;b[leg].rotation.x=stride*swing;b[shin].rotation.x=moving?Math.max(0,-swing)*.73:0;b[foot].rotation.x=-b[shin].rotation.x*.45;b[arm].rotation.x=worker?-.62+Math.sin(t*5+sign)*.46:moving?-stride*swing*.7:talking?-.35+Math.sin(t*2.6+sign)*.18:0;b[arm].rotation.z=sign*.13;b[fore].rotation.x=worker?-.6+Math.sin(t*5)*.28:talking?-.45: -.12}
 b[3].rotation.x=speaking?-.12-.34*mouth-.09*Math.sin(t*12):0;
 const blink=(t+i*1.73)%4.5<.12;for(const n of [14,15])b[n].scale.y=blink?1:.03;
 if(talking&&r.current){const world=r.current.getWorldPosition(new T.Vector3());const dir=camera.position.clone().sub(world);const yaw=Math.atan2(dir.x,dir.z)-r.current.rotation.y;b[2].rotation.y=T.MathUtils.clamp(Math.atan2(Math.sin(yaw),Math.cos(yaw)),-.65,.65)}else b[2].rotation.y=Math.sin(t*.65+i)*.08;
 });
 return <group ref={r} position={[x,y,z]} rotation={[0,moving?Math.PI/2:rotation,0]}><Contact x={0} z={0} y={.012} w={.43} l={.44}/><primitive object={model.mesh} dispose={null}/></group>
}
