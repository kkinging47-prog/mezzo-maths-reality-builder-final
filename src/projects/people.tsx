import {useMemo,useRef,useEffect} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {useVisualQuality} from '../vr/visualQuality';
import {characterData} from './characterData';
import {Contact} from './realism';
type V=[number,number,number];
const unit=.105,ground=8.22;
const point=(x:number,y:number,z:number):V=>[x*unit,(y+ground)*unit,(z-.15)*unit];
const joints:{name:string;parent:number;p:V}[]=[
 {name:'pelvis',parent:-1,p:point(0,.73,.14)},{name:'spine',parent:0,p:point(0,2.8,.26)},{name:'head',parent:1,p:point(0,5.89,.068)},{name:'jaw',parent:2,p:point(0,6.19,1.42)},
 {name:'leftArm',parent:1,p:point(-1.677,5.246,.146)},{name:'leftForearm',parent:4,p:point(-3.129,3.493,.132)},{name:'rightArm',parent:1,p:point(1.677,5.246,.146)},{name:'rightForearm',parent:6,p:point(3.129,3.493,.132)},
 {name:'leftLeg',parent:0,p:point(-1.104,.486,.123)},{name:'leftShin',parent:8,p:point(-1.581,-3.695,.32)},{name:'leftFoot',parent:9,p:point(-2.196,-7.448,-.009)},
 {name:'rightLeg',parent:0,p:point(1.104,.486,.123)},{name:'rightShin',parent:11,p:point(1.581,-3.695,.32)},{name:'rightFoot',parent:12,p:point(2.196,-7.448,-.009)},
 {name:'leftLid',parent:2,p:point(-.308,7.284,1.245)},{name:'rightLid',parent:2,p:point(.308,7.284,1.245)},
 {name:'leftHand',parent:5,p:point(-4.312,2.452,1.757)},{name:'rightHand',parent:7,p:point(4.312,2.452,1.757)},
 {name:'leftBrow',parent:2,p:point(-.32,7.53,1.37)},{name:'rightBrow',parent:2,p:point(.32,7.53,1.37)},
 {name:'leftSmile',parent:3,p:point(-.25,6.67,1.52)},{name:'rightSmile',parent:3,p:point(.25,6.67,1.52)},
];
export const characterBoneCount=joints.length;
const vector=(p:V)=>new T.Vector3(...p);
const offsets=joints.map(j=>vector(j.p).sub(j.parent<0?new T.Vector3():vector(joints[j.parent].p)));
function skeleton(){const bs=joints.map((x,i)=>{const b=new T.Bone();b.name=x.name;b.position.copy(offsets[i]);return b});joints.forEach((x,i)=>{if(x.parent>=0)bs[x.parent].add(bs[i])});bs[0].updateMatrixWorld(true);return bs}
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:0});
const cache=new Map<string,T.BufferGeometry>();
type Source={positions:Float32Array;kinds:Uint8Array;indices:Uint16Array};
export function decodeCharacter():Source {const bin=atob(characterData),raw=Uint8Array.from(bin,c=>c.charCodeAt(0)),dv=new DataView(raw.buffer),n=dv.getUint32(0,true),m=dv.getUint32(4,true),positions=new Float32Array(n*3),kinds=new Uint8Array(n),indices=new Uint16Array(m),prev=[0,0,0];for(let i=0;i<n;i++){for(let k=0;k<3;k++){prev[k]+=dv.getInt16(8+i*7+k*2,true);positions[i*3+k]=prev[k]/1000}kinds[i]=raw[8+i*7+6]}let last=0;for(let i=0;i<m;i++){last+=dv.getInt16(8+n*7+i*2,true);indices[i]=last}return {positions,kinds,indices}}
const fullSource=decodeCharacter();
// True low-detail surface: spatial re-clustering within each garment/skin group, rejecting degenerate/duplicate triangles.
function simplify(s:Source):Source{const map=new Map<string,number>(),p:number[]=[],k:number[]=[],counts:number[]=[],remap=new Uint16Array(s.kinds.length);for(let j=0;j<s.kinds.length;j++){const kind=s.kinds[j],size=kind===0?.12:kind===1?.20:.26,x=s.positions[j*3],y=s.positions[j*3+1],z=s.positions[j*3+2],key=[kind,Math.round(x/size),Math.round(y/size),Math.round(z/size)].join(':');let i=map.get(key);if(i===undefined){i=k.length;map.set(key,i);p.push(x,y,z);k.push(kind);counts.push(1)}else{p[i*3]+=x;p[i*3+1]+=y;p[i*3+2]+=z;counts[i]++}remap[j]=i}for(let j=0;j<k.length;j++)for(let a=0;a<3;a++)p[j*3+a]/=counts[j];const ids:number[]=[],seen=new Set<string>();for(let j=0;j<s.indices.length;j+=3){const t=[remap[s.indices[j]],remap[s.indices[j+1]],remap[s.indices[j+2]]];if(new Set(t).size<3)continue;const key=t.slice().sort((a,b)=>a-b).join(':');if(!seen.has(key)){seen.add(key);ids.push(...t)}}return {positions:new Float32Array(p),kinds:new Uint8Array(k),indices:new Uint16Array(ids)}}
const lowSource=simplify(fullSource);
const smooth=(a:number,b:number,x:number)=>{const t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function weighted(x:number,y:number,z:number,kind:number):[number,number,number,number]{const s=x<0,ax=Math.abs(x),arm=s?4:6,fore=s?5:7,hand=s?16:17,leg=s?8:11,shin=s?9:12,foot=s?10:13;
 if(kind===0){const mouth=Math.abs(ax-.25)<.19&&y>6.45&&y<6.88&&z>1.43?Math.max(0,1-Math.abs(ax-.25)/.19)*.43:0;if(mouth>0)return [2,s?20:21,1-mouth,mouth];const brow=y>7.42&&y<7.75&&ax>.12&&ax<.55&&z>1.15?.48:0;if(brow)return [2,s?18:19,1-brow,brow];const jaw=(1-smooth(6.43,6.95,y))*smooth(5.94,6.22,y)*smooth(.7,1.25,z)*.82;return [2,3,1-jaw,jaw]}
 if(kind===1){const t=smooth(4.18,4.50,ax);return [fore,hand,1-t,t]}
 if(kind===4){const t=1-smooth(-7.75,-7.1,y);return [shin,foot,1-t,t]}
 if(kind===3){const k=smooth(-4.4,-3.05,y),hip=smooth(-.60,.85,y);return hip>0?[leg,0,1-hip,hip]:[shin,leg,1-k,k]}
 if(ax>1.30&&y>1.5){if(ax>3.94){const t=smooth(4.18,4.50,ax);return [fore,hand,1-t,t]}if(ax>2.52){const t=smooth(2.65,3.60,ax);return [arm,fore,1-t,t]}const t=smooth(1.35,2.05,ax);return [1,arm,1-t,t]}
 const t=smooth(.9,2.5,y);return [0,1,1-t,t]
}
function attrs(g:T.BufferGeometry,weights:((j:number)=>[number,number,number,number]),color:((j:number)=>T.Color)){const n=g.attributes.position.count,c=new Float32Array(n*3),si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let j=0;j<n;j++){const [a,b,p,q]=weights(j),v=color(j);si.set([a,b,0,0],j*4);sw.set([p,q,0,0],j*4);c.set([v.r,v.g,v.b],j*3)}g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4));if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2))}
export function geometry(i:number,worker:boolean,detail:boolean,female=false){const key=[i%12,worker,detail,female].join(':');const old=cache.get(key);if(old)return old;const skin=['#754831','#986442','#b17c56','#543727'][i%4],shirt=worker?'#de9428':female?['#bd6e3c','#429586','#855c9d','#bd655d'][i%4]:['#ddb66a','#377d9e','#e8e4d5','#a35246'][i%4],pants=worker?'#465354':['#33485b','#625c4d','#3c4448'][i%3],hair=['#211c1a','#271e19','#171716','#30251e'][i%4];const gs:T.BufferGeometry[]=[],source=detail?fullSource:lowSource;
 // Real exterior surfaces from MakeHuman; covered mesh only, no hidden unclothed torso.
 const p=new Float32Array(source.positions.length);for(let j=0;j<source.kinds.length;j++){const x=source.positions[j*3],y=source.positions[j*3+1],z=source.positions[j*3+2],k=source.kinds[j];const v=point(x,y,z);const cloth=k===2||k===3;const taper=cloth?.003*Math.sin(y*9+x*5)*Math.sin(z*7-y*2):0;
 // Small fabric relief and individual fitted silhouette; shoes are solid exterior surface.
 const ease=cloth&&Math.abs(x)<1.6?(k===2?.009:.004):0;if(female&&cloth&&Math.abs(x)<1.7){v[0]*=1+.08*Math.exp(-((y-.1)**2)/3)-.06*Math.exp(-((y-3)**2)/2);if(k===2&&z>.35)v[2]+=.009*Math.exp(-((y-4.4)**2)/.65)}p.set([v[0]+(cloth?Math.sign(x)*(taper+ease):0),v[1],v[2]+(cloth?taper+Math.sign(z-.15)*ease:0)],j*3)}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(source.indices,1));g.computeVertexNormals();
 attrs(g,j=>weighted(source.positions[j*3],source.positions[j*3+1],source.positions[j*3+2],source.kinds[j]),j=>{const x=source.positions[j*3],y=source.positions[j*3+1],z=source.positions[j*3+2],k=source.kinds[j];let c=k<=1?skin:k===2?shirt:k===3?pants:'#222a2c';const ax=Math.abs(x);
 if(k===0){if(!worker&&(y>7.87||(y>7.10&&z<.34)))c=hair;else if(ax<.24&&y>6.50&&y<6.74&&z>1.47)c='#825347';else if(ax>.13&&ax<.57&&y>7.47&&y<7.60&&z>1.2)c='#352920'}
 if(k===2){if(y>5.64&&ax<.7)c=worker?'#f0bd51':shirt;if(worker&&ax<1.5&&((y>2.15&&y<2.47)||(y>4.05&&y<4.35)))c='#e8e5b1';if(!worker&&ax<.035&&z>.75&&y<5.55&&y>2.1)c=new T.Color(shirt).multiplyScalar(.79).getStyle();if(!worker&&x>.35&&x<.85&&y>3.6&&y<4.3&&z>.63)c=new T.Color(shirt).multiplyScalar(.88).getStyle();if(female&&ax<1.5&&y>1.15&&y<5.4&&Math.sin(x*10+y*5)*Math.cos(z*12-y*5)>.50)c='#e1bc75';if(ax>3.94)c=worker?'#d78920':shirt}
 if(k===3&&y>0.7&&y<1.05)c='#352d27';if(k===4&&y<-8.02)c='#151b1d';
 const variation=k===0?.97+.03*Math.sin(x*7+y*4+z*9)**2:.92+.08*Math.sin(x*17+y*21+z*13)**2;return new T.Color(c).multiplyScalar(variation)});
 gs.push(g);
 function part(geo:T.BufferGeometry,b:number,p:V,s:V,c:string){geo.scale(...s);geo.translate(...p);attrs(geo,()=>[b,b,1,0],()=>new T.Color(c));gs.push(geo)}
 const ell=(b:number,p:V,s:V,c:string)=>part(new T.SphereGeometry(1,detail?14:8,detail?10:6),b,p,s,c);
 for(const sign of [-1,1]){const eye=point(sign*.308,7.284,1.245);ell(2,eye,[.0144,.0144,.0150],'#d8c9b9');ell(2,[eye[0],eye[1],eye[2]+.013],[.0065,.0065,.0028],'#4b3323');ell(2,[eye[0],eye[1],eye[2]+.015],[.0035,.0035,.0015],'#171313');ell(sign<0?14:15,[eye[0],eye[1]+.001,eye[2]+.016],[.0145,.0145,.003],skin)}
 if(female&&!worker){ell(2,point(0,8.04,-.18),[.071,.054,.066],hair);ell(2,point(0,7.83,-.51),[.065,.060,.052],hair);for(const sign of [-1,1])ell(2,point(sign*.78,7.02,.55),[.009,.011,.008],'#c5a060')}
 if(worker){part(new T.SphereGeometry(1,detail?20:12,10,0,Math.PI*2,0,Math.PI/2),2,point(0,7.91,.24),[.105,.086,.120],'#e8b734');ell(2,point(0,7.91,.50),[.113,.012,.135],'#e6b42e')}
 // Shirt buttons and pocket seam, fitted over the front of the clothing mesh.
 if(detail&&!worker)for(const y of [3.1,3.8,4.5,5.1])ell(1,point(0,y,1.14),[.004,.004,.003],'#dfd4bd');
 const merged=mergeGeometries(gs,false)!;gs.forEach(p=>p.dispose());merged.computeBoundingSphere();cache.set(key,merged);return merged
}
const rest=(a:number,b:number)=>vector(joints[b].p).sub(vector(joints[a].p)).normalize();
const qx=new T.Vector3(1,0,0);
const armRest=[rest(4,5),rest(6,7)],foreRest=[rest(5,16),rest(7,17)],legRest=[rest(8,9),rest(11,12)],shinRest=[rest(9,10),rest(12,13)];
const align=(from:T.Vector3,to:T.Vector3)=>new T.Quaternion().setFromUnitVectors(from,to.clone().normalize());
export function poseCharacter(bs:T.Bone[],t:number,i:number,moving:boolean,talking:boolean,worker:boolean,speaking:boolean,mouth:number,look=0){
 const walk=t*6.6+i*.81,wave=Math.sin(walk),stride=moving?.38:0,breath=Math.sin(t*1.7+i),gesture=Math.sin(t*2.5+i);
 bs[0].position.copy(offsets[0]);bs[0].position.y+=moving?-.027+Math.abs(wave)*.016:breath*.004;bs[0].rotation.y=moving?wave*.045:0;
 bs[1].rotation.set(moving?.035:0,moving?-wave*.055:gesture*.025,moving?wave*.025:breath*.009);
 for(let side=0;side<2;side++){const sign=side===0?-1:1,arm=side===0?4:6,fore=arm+1,hand=side===0?16:17,leg=side===0?8:11,shin=leg+1,foot=leg+2,swing=Math.sin(walk+side*Math.PI);
 const upper=align(armRest[side],new T.Vector3(sign*.11,-1,worker?.52:talking?.28:0));upper.premultiply(new T.Quaternion().setFromAxisAngle(qx,moving?-stride*swing:worker?-.35+Math.sin(t*4+side)*.25:talking?-.23+gesture*.13:0));bs[arm].quaternion.copy(upper);
 // Counter-rotate the forearm relative to the bent original MakeHuman A-pose.
 const worldTarget=new T.Vector3(sign*.09,-1,worker?.78:talking?.5:moving?.12:.08).normalize().applyQuaternion(upper.clone().invert());bs[fore].quaternion.copy(align(foreRest[side],worldTarget));bs[hand].rotation.set(worker?-.12:talking?gesture*.07:0,sign*.06,0);
 const thigh=align(legRest[side],new T.Vector3(sign*.045,-1,-stride*swing));bs[leg].quaternion.copy(thigh);const knee=moving?Math.max(0,-swing)*.67:.035;const shinGoal=new T.Vector3(sign*.025,-1,-stride*swing-knee).normalize().applyQuaternion(thigh.clone().invert());bs[shin].quaternion.copy(align(shinRest[side],shinGoal));bs[foot].quaternion.copy(bs[shin].quaternion.clone().invert().multiply(thigh.clone().invert()));bs[foot].rotateX(moving?swing*.10:0)}
 bs[2].rotation.set(talking?-.025+gesture*.025:breath*.01,look, talking?gesture*.035:0);
 bs[3].rotation.x=speaking?-.028-.105*T.MathUtils.clamp(mouth,0,1)-.025*Math.sin(t*13):0;
 const blinkPhase=(t+i*1.37)%4.8,blink=blinkPhase<.16?Math.sin(blinkPhase/.16*Math.PI):0;for(const n of [14,15])bs[n].scale.y=Math.max(.02,blink);
 const expression=talking?(speaking?.5+.4*gesture:.35):.10;for(const n of [18,19])bs[n].position.y=offsets[n].y+.008*expression;for(const n of [20,21]){bs[n].position.y=offsets[n].y+.008*expression;bs[n].position.x=offsets[n].x+(n===20?-1:1)*.004*expression}
}
export function Person({x,y=0,z,i=0,moving=false,talking=false,worker=false,rotation=0,speaking=false,mouth=0,detail,phase,female=false}:{x:number;y?:number;z:number;i?:number;moving?:boolean;talking?:boolean;worker?:boolean;rotation?:number;speaking?:boolean;mouth?:number;detail?:boolean;phase?:number;female?:boolean}){
 const quality=useVisualQuality(),high=detail??quality!=='performance';
 const model=useMemo(()=>{const bs=skeleton();const mesh=new T.SkinnedMesh(geometry(i,worker,high,female),material);mesh.add(bs[0]);mesh.bind(new T.Skeleton(bs));mesh.frustumCulled=false;return {mesh,bs}},[i,worker,high,female]);
 useEffect(()=>()=>model.mesh.skeleton.dispose(),[model]);const r=useRef<T.Group>(null);
 useFrame(({clock,camera})=>{const t=phase===undefined?clock.elapsedTime:phase;let look=Math.sin(t*.65+i)*.065;if(talking&&r.current){const world=r.current.getWorldPosition(new T.Vector3()),dir=camera.position.clone().sub(world),yaw=Math.atan2(dir.x,dir.z)-r.current.rotation.y;look=T.MathUtils.clamp(Math.atan2(Math.sin(yaw),Math.cos(yaw)),-.65,.65)}poseCharacter(model.bs,t,i,moving,talking,worker,speaking,mouth,look)});
 return <group ref={r} position={[x,y,z]} rotation={[0,moving?Math.PI/2:rotation,0]} scale={[(female?.91:1)+((i%3)-1)*.045,(female?.89:.94)+(i%5)*.025,1+((i%3)-1)*.035]}><Contact x={0} z={0} y={.012} w={.43} l={.44}/><primitive object={model.mesh} dispose={null}/></group>
}
export {skeleton as characterSkeleton};
