import {useMemo,useRef,useEffect} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {useVisualQuality} from '../vr/visualQuality';
import {Contact} from './realism';
type V=[number,number,number];
const bones:{name:string;parent:number;p:V}[]=[
{name:'pelvis',parent:-1,p:[0,.84,0]},{name:'spine',parent:0,p:[0,.15,0]},{name:'head',parent:1,p:[0,.42,0]},{name:'jaw',parent:2,p:[0,-.015,.085]},
{name:'leftArm',parent:1,p:[-.205,.32,0]},{name:'leftForearm',parent:4,p:[0,-.26,0]},{name:'rightArm',parent:1,p:[.205,.32,0]},{name:'rightForearm',parent:6,p:[0,-.26,0]},
{name:'leftLeg',parent:0,p:[-.10,-.02,0]},{name:'leftShin',parent:8,p:[0,-.37,0]},{name:'leftFoot',parent:9,p:[0,-.36,0]},
{name:'rightLeg',parent:0,p:[.10,-.02,0]},{name:'rightShin',parent:11,p:[0,-.37,0]},{name:'rightFoot',parent:12,p:[0,-.36,0]},
{name:'leftLid',parent:2,p:[-.062,.135,.143]},{name:'rightLid',parent:2,p:[.062,.135,.143]}];
function skeleton(){const bs=bones.map(x=>{const b=new T.Bone();b.name=x.name;b.position.set(...x.p);return b});bones.forEach((x,i)=>{if(x.parent>=0)bs[x.parent].add(bs[i])});bs[0].updateMatrixWorld(true);return bs}
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,metalness:0});
const cache=new Map<string,T.BufferGeometry>();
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
 ell(2,[0,.115,.01],[.137,.182,.133],skin);ell(3,[0,.058,.025],[.103,.075,.103],skin);
 // Eyes, brows, nose, lips and a jaw joint.
 for(const s of [-1,1]){ell(2,[s*.136,.11,0],[.031,.052,.026],skin);ell(2,[s*.056,.132,.123],[.033,.017,.014],'#e2d5c4');ell(2,[s*.056,.132,.136],[.013,.013,.008],'#33271f');ell(2,[s*.056,.132,.143],[.006,.007,.003],'#171416');ell(2,[s*.056,.161,.123],[.035,.006,.009],'#29221e');ell(s<0?14:15,[0,0,0],[.035,.017,.008],skin)}
 ell(2,[0,.104,.144],[.026,.044,.028],skin);ell(2,[0,.078,.153],[.032,.017,.023],skin);
 ell(2,[0,.041,.124],[.04,.008,.018],'#503027');ell(3,[0,-.018,.045],[.038,.012,.019],'#76483d');
 part(new T.SphereGeometry(1,16,8,0,Math.PI*2,0,Math.PI*.57),2,[0,.145,-.012],[.143,.152,.141],'#25211f');
 if(i%4===1&&!worker)ell(2,[0,.25,-.1],[.12,.11,.12],'#29211d');
 if(worker){part(new T.SphereGeometry(1,12,8,0,Math.PI*2,0,Math.PI/2),2,[0,.21,0],[.176,.11,.167],'#e6b837');ell(2,[0,.21,.066],[.178,.018,.19],'#e6b837');for(const h of [.08,.26])ell(1,[0,h,.125],[.19,.022,.015],'#f4edb0')}
 else {ell(1,[0,.31,.12],[.078,.02,.017],'#e4e0cc');if(detail)ell(1,[.09,.18,.123],[.052,.06,.008],shirt)}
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
