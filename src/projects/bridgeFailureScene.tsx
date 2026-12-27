import {useLayoutEffect,useMemo,useRef} from 'react';
import * as T from 'three';
import {useVisualQuality} from '../vr/visualQuality';
import {bridgeSectionPose,type BridgeDamageFrame,type BridgeDesign} from './simulation';
type V=[number,number,number];
type Block={position:V;size:V;rotation:V;color:string};
type Member={a:V;b:V;th:number;color:string};
const box=new T.BoxGeometry(1,1,1),chip=new T.DodecahedronGeometry(1,0),spray=new T.SphereGeometry(1,5,4);
const material=new T.MeshStandardMaterial({roughness:.77,metalness:.13});
const splashMat=new T.MeshStandardMaterial({color:'#d7f0eb',roughness:.32,transparent:true,opacity:.73,depthWrite:false});
const dustMat=new T.MeshStandardMaterial({color:'#c0b399',transparent:true,opacity:.26,depthWrite:false,roughness:1});
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
function Batch({items,geometry=box,mat=material,max=360}:{items:Block[];geometry?:T.BufferGeometry;mat?:T.Material;max?:number}){
 const ref=useRef<T.InstancedMesh>(null),obj=useMemo(()=>new T.Object3D(),[]),color=useMemo(()=>new T.Color(),[]);
 useLayoutEffect(()=>{const mesh=ref.current;if(!mesh)return;mesh.count=items.length;items.forEach((p,i)=>{obj.position.set(...p.position);obj.scale.set(...p.size);obj.rotation.set(...p.rotation);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,color.set(p.color));});mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;},[items,obj,color]);
 return <instancedMesh ref={ref} args={[geometry,mat,max]} frustumCulled={false} dispose={null}/>;
}
export function BridgeFailureScene({d,frame,water}:{d:BridgeDesign;frame:BridgeDamageFrame;water:number}){
 const quality=useVisualQuality(),half=d.length/2,deckColor=(d.purpose??'pedestrian')==='pedestrian'?'#947456':'#788184',steel='#52666e',bracing=d.strength==='heavy'?.32:d.strength==='reinforced'?.23:.16;
 const members=useMemo(()=>{const a:Member[]=[];const add=(p:V,q:V,th:number,color=steel)=>a.push({a:p,b:q,th,color});
 for(const side of [-1,1]){
 const z=side*d.width/2;
 const n=8;for(let i=0;i<n;i++){const x=-half+i*d.length/n,x2=-half+(i+1)*d.length/n;
 if(d.type==='truss'){add([x,d.height,z],[x2,d.height+1.35,z],bracing);add([x2,d.height+1.35,z],[x2,d.height,z],bracing);add([x,d.height+1.35,z],[x2,d.height+1.35,z],bracing);}
 if(d.type==='arch'){const y=(v:number)=>d.height-1.2+1.35*Math.sin(Math.PI*(v+half)/d.length);add([x,y(x),z],[x2,y(x2),z],bracing*1.2);add([x,y(x),z],[x,d.height,z],bracing*.6);}
 add([x,d.height-.26,side*d.width*.34],[x2,d.height-.26,side*d.width*.34],bracing*(d.type==='beam'?1.8:1.2));
 if(d.strength&&d.strength!=='standard')add([x,d.height-.42,side*d.width*.23],[x2,d.height-.42,side*d.width*.23],bracing*1.32);
 if(d.rails){add([x,d.height+1,z],[x2,d.height+1,z],.12);add([x,d.height+.55,z],[x2,d.height+.55,z],.073);add([x,d.height,z],[x,d.height+1,z],.11);}
 if(d.purpose==='mixed'&&side===1)add([x,d.height+.13,d.width/2-1.65],[x2,d.height+.13,d.width/2-1.65],.065,'#e5d893');
 }
 }
 // Cross beams and bolts connect both sides.
 for(let i=0;i<=8;i++){const x=-half+i*d.length/8;add([x,d.height-.22,-d.width*.44],[x,d.height-.22,d.width*.44],bracing);}
 return a;
 },[d,half,bracing]);
 const blocks:Block[]=[];
 const point=(v:V,side?:number):V=>{const p=bridgeSectionPose(d,frame,v[0],side),dy=v[1]-(d.height+.11);return [p.x-Math.sin(p.tilt)*dy,p.y+Math.cos(p.tilt)*dy,v[2]];};
 const beam=(a:V,b:V,th:number,color:string,side:number)=>{const p=point(a,side),q=point(b,side),dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],length=Math.hypot(dx,dy,dz);if(length<.025)return;const quat=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),new T.Vector3(dx,dy,dz).normalize()),r=new T.Euler().setFromQuaternion(quat);blocks.push({position:[(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2],size:[length,th,th],rotation:[r.x,r.y,r.z],color});};
 const n=Math.ceil(d.length/.5);
 for(let i=0;i<n;i++){const x=-half+(i+.5)*d.length/n,p=bridgeSectionPose(d,frame,x),near=Math.abs(x-frame.hinge)<.8;
  blocks.push({position:[p.x,p.y-.11,0],size:[d.length/n*(near&&frame.failed?1-.44*frame.fracture:.99),.22,d.width],rotation:[near?Math.sin(i*2.4)*frame.fracture*.16:0,near?Math.cos(i*1.8)*frame.fracture*.10:0,p.tilt],color:near&&frame.failed&&frame.fracture>.2?'#67615a':deckColor});
 }
 for(const m of members){
  if(frame.failed&&frame.fracture>0&&Math.min(m.a[0],m.b[0])<frame.hinge&&Math.max(m.a[0],m.b[0])>frame.hinge){
   const u=(frame.hinge-m.a[0])/(m.b[0]-m.a[0]),v=(r:number):V=>[m.a[0]+(m.b[0]-m.a[0])*r,m.a[1]+(m.b[1]-m.a[1])*r,m.a[2]+(m.b[2]-m.a[2])*r],g=.1*frame.fracture;
   beam(m.a,v(Math.max(0,u-g)),m.th,m.color,m.a[0]<frame.hinge?-1:1);beam(v(Math.min(1,u+g)),m.b,m.th,m.color,m.b[0]<frame.hinge?-1:1);
  }else beam(m.a,m.b,m.th,m.color,(m.a[0]+m.b[0])/2<=frame.hinge?-1:1);
 }
 // Dark jagged seam opens at the overload hinge. Chips, dust and spray are
 // deterministic and instanced, keeping VR draw calls bounded.
 if(frame.failed&&frame.age<1.5){for(let i=0;i<10;i++){const z=-d.width/2+(i+.5)*d.width/10,x=frame.hinge+Math.sin(i*3.2)*.13,p=bridgeSectionPose(d,frame,x);blocks.push({position:[p.x,p.y+.028,z],size:[.035+.09*frame.fracture,.025,d.width/9],rotation:[0,.26*Math.sin(i*2),p.tilt],color:'#302d29'});}}
 const debris:Block[]=[],splashes:Block[]=[],dust:Block[]=[];
 if(frame.failed){
 const count=quality==='performance'?14:quality==='balanced'?26:42;
 for(let i=0;i<count;i++){
  const seed=i*2.399963,delay=.48+(i%7)*.12,t=frame.age-delay;if(t<0)continue;
  const sx=Math.sin(seed),sz=Math.cos(seed),v=.55+(i%5)*.22,x=frame.hinge+sx*(.25+v*Math.min(t,2.2)),z=sz*d.width*.36+sz*Math.min(t,2.2)*.45;
  const initial=d.height+.15-(i%3)*.18,y=Math.max(.10,initial+.5*t-2.8*t*t);
  const size=.065+(i%4)*.035;debris.push({position:[x,y,z],size:[size*2.6,size,size*1.7],rotation:[seed+t*1.5,t*.77,seed-t*1.2],color:i%3?'#7c7d73':'#524f46'});
  const impact=Math.max(.3,Math.sqrt(Math.max(.01,initial-water)/2.8)),s=t-impact;
  if(s>0&&s<1.22){const q=clamp(s/1.22),r=.065*(1-q)+.015;splashes.push({position:[x+sx*s*1.7,water+.03+Math.max(0,2.1*s-1.9*s*s),z+sz*s*1.7],size:[r,r*1.8,r],rotation:[0,0,0],color:'#dbf2ed'});}
  if(t<.8){const q=clamp(t/.8),r=.13+q*.36;dust.push({position:[frame.hinge+sx*q*.8,d.height-.15+q*.45,sz*d.width*.43],size:[r,r*.63,r],rotation:[0,0,0],color:'#b9ae9d'});}
 }
 }
 const rings=frame.failed?[1.45,2.1,2.8].map((at,i)=>({i,t:frame.age-at})).filter(x=>x.t>=0&&x.t<2.5):[];
 return <group><Batch items={blocks}/><Batch items={debris} geometry={chip} max={48}/><Batch items={dust} geometry={spray} mat={dustMat} max={48}/><Batch items={splashes} geometry={spray} mat={splashMat} max={48}/>{rings.map(({i,t})=><mesh key={i} position={[frame.hinge,water+.055,0]} rotation={[-Math.PI/2,0,0]} scale={[.4+t*1.8,.4+t*1.8,1]}><ringGeometry args={[.87,1,30]}/><meshBasicMaterial color="#d5eee9" transparent opacity={.52*(1-t/2.5)} depthWrite={false} side={T.DoubleSide}/></mesh>)}</group>;
}
