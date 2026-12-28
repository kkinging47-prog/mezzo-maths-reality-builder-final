import {useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Contact} from './realism';
const colors=['#278cda','#f2f0df','#e74836','#f4bc38','#3fb78c','#986dd1'];
const cache=new Map<string,{body:T.BufferGeometry;trim:T.BufferGeometry;glass:T.BufferGeometry}>();
const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.20,envMapIntensity:.8,side:T.DoubleSide});
const trimMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.66});
const glassMat=new T.MeshStandardMaterial({color:'#417b9a',roughness:.13,metalness:.45,envMapIntensity:.95,side:T.DoubleSide});
// Cross sections are width, base and shoulder/roof height along length; connected with smooth normals.
function loft(rows:number[][]){const pos:number[]=[],ind:number[]=[];const n=10;for(const [z,w,low,high] of rows){const h=high-low;for(const [x,y] of [[-.72*w,low],[-.95*w,low+.12*h],[-w,low+.45*h],[-.94*w,high-.19*h],[-.67*w,high],[.67*w,high],[.94*w,high-.19*h],[w,low+.45*h],[.95*w,low+.12*h],[.72*w,low]])pos.push(x,y,z)}
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=b+n,d=a+n;ind.push(a,b,d,b,c,d)}
 for(let j=1;j<n-1;j++){ind.push(0,j+1,j);const a=(rows.length-1)*n;ind.push(a,a+j,a+j+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ind);g.computeVertexNormals();return g}
export function model(i:number){const key=String(i%12);if(cache.has(key))return cache.get(key)!;const suv=i%4===0,c=colors[i%6],body:T.BufferGeometry[]=[],trim:T.BufferGeometry[]=[];
 function add(g:T.BufferGeometry,list:T.BufferGeometry[],p:number[],color:string,rot=0){g.rotateZ(rot);g.translate(p[0],p[1],p[2]);if(!g.index){const ix=Array.from({length:g.attributes.position.count},(_,i)=>i);g.setIndex(ix)} // only position, normals, colour in all parts
 for(const a of Object.keys(g.attributes))if(a!=='position'&&a!=='normal')g.deleteAttribute(a);
 const col=new T.Color(color),colors=new Float32Array(g.attributes.position.count*3);for(let n=0;n<colors.length;n+=3)colors.set([col.r,col.g,col.b],n);g.setAttribute('color',new T.BufferAttribute(colors,3));list.push(g)}
 const box=(s:number[],p:number[],color:string,list=trim)=>add(new T.BoxGeometry(s[0],s[1],s[2]),list,p,color);
 add(loft([[-2.08,.59,.48,.73],[-1.99,.76,.39,.88],[-1.82,.89,.36,.97],[-.8,.91,.36,1.01],[.7,.91,.36,.98],[1.6,.86,.37,.89],[1.98,.75,.39,.81],[2.08,.59,.48,.73]]),body,[0,0,0],c);
 const roof=suv?1.82:1.57;
 const glass=loft([[-1.52,.65,.93,.99],[-1.03,.73,.94,roof-.08],[.48,.72,.94,roof-.08],[1.1,.65,.94,.98]]);
 add(loft([[-1.06,.58,roof-.12,roof-.07],[-.84,.68,roof-.10,roof],[.34,.67,roof-.10,roof],[.57,.56,roof-.11,roof-.08]]),body,[0,0,0],c);
 for(const s of [-1,1]){for(const z of [-1.27,1.27]){add(new T.CylinderGeometry(.38,.38,.23,16),trim,[s*.87,.39,z], '#202326',Math.PI/2);add(new T.CylinderGeometry(.23,.23,.025,12),trim,[s*.995,.39,z],'#b1b8be',Math.PI/2);for(let n=0;n<5;n++){const a=n*Math.PI*2/5;box([.026,.035,.035],[s*1.014,.39+Math.cos(a)*.15,z+Math.sin(a)*.15],'#4a4e50')}}
 box([.31,.15,.08],[s*.55,.71,2.045],'#f8f2d5');box([.35,.07,.095],[s*.55,.79,2.03],'#d6ecf2');box([.13,.08,2.35],[s*.865,.50,0],'#34495a');box([.32,.14,.08],[s*.53,.72,-2.045],'#a31420');box([.23,.12,.2],[s*.925,1.08,.66],c,body);box([.035,.045,.22],[s*.917,.94,-.22],'#293840');box([.015,.26,.018],[s*.895,.76,-.36],'#33414b');box([.015,.25,.018],[s*.895,.76,.75],'#33414b');box([.022,.035,1.08],[s*.899,.624,.19],'#48515a');box([.024,.065,.15],[s*1.042,1.08,.66],'#8aa6b9')}
 box([.79,.18,.065],[0,.55,2.08],'#22272b');for(let j=0;j<4;j++)box([.77,.014,.07],[0,.5+j*.045,2.117],'#707678');box([.48,.13,.04],[0,.44,-2.08],'#e7e1cf');
 const res={body:mergeGeometries(body)!,trim:mergeGeometries(trim)!,glass};body.forEach(g=>g.dispose());trim.forEach(g=>g.dispose());cache.set(key,res);return res}
const assessedLight=new T.BoxGeometry(.30,.13,.06),brakeGlow=new T.MeshBasicMaterial({color:"#ff3926"}),indicatorGlow=new T.MeshBasicMaterial({color:"#ffb52e"});
// One instanced wheel-marker draw per vehicle: spin follows actual travelled world distance.
const wheelMark=new T.BoxGeometry(.024,.045,.32),wheelMaterial=new T.MeshStandardMaterial({color:'#424b55',roughness:.45});
export function WheelMotion({truck=false}:{truck?:boolean}){const ref=useRef<T.InstancedMesh>(null);const last=useRef<T.Vector3|null>(null),angle=useRef(0);const temp=useMemo(()=>({p:new T.Vector3(),scale:new T.Vector3(),o:new T.Object3D()}),[]);const zs=truck?[2.2,-1.23,-2.33]:[-1.27,1.27];
 useFrame(()=>{const m=ref.current;if(!m)return;m.getWorldPosition(temp.p);m.getWorldScale(temp.scale);if(last.current){const dist=temp.p.distanceTo(last.current)/Math.max(.01,temp.scale.x);if(dist<2)angle.current=(angle.current+dist/(truck?.51:.38))%(Math.PI*2);else angle.current=0}else last.current=new T.Vector3();last.current.copy(temp.p);let i=0;for(const side of [-1,1])for(const z of zs){temp.o.position.set(side*(truck?1.26:1.032),truck?.54:.39,z);temp.o.rotation.set(angle.current,0,0);temp.o.scale.setScalar(truck?1.25:1);temp.o.updateMatrix();m.setMatrixAt(i++,temp.o.matrix)}m.instanceMatrix.needsUpdate=true});
 return <instancedMesh ref={ref} args={[wheelMark,wheelMaterial,zs.length*2]} frustumCulled={false} dispose={null}/>}
export function Car({x,z,angle=0,i=0,braking=false,signalling=false}:{x:number;z:number;angle?:number;i?:number;braking?:boolean;signalling?:boolean}){const m=useMemo(()=>model(i),[i]);return <group position={[x,0,z]} rotation={[0,angle*Math.PI/180,0]}><Contact x={0} z={0} w={1.95} l={4.2} y={.15}/><WheelMotion/><mesh geometry={m.body} material={metal} dispose={null}/><mesh geometry={m.trim} material={trimMat} dispose={null}/><mesh geometry={m.glass} material={glassMat} dispose={null}/>{braking&&[-1,1].map(s=><mesh key={s} geometry={assessedLight} material={brakeGlow} position={[s*.53,.72,-2.10]}/>)}{signalling&&<mesh geometry={assessedLight} material={indicatorGlow} position={[.55,.9,-2.1]}/>}</group>}

export type StreetVehicle='taxi'|'trotro'|'bus'|'private';
const streetModels=new Map<StreetVehicle,T.BufferGeometry>();
export function streetBody(kind:StreetVehicle){
 const old=streetModels.get(kind);if(old)return old;
 const large=kind==='bus',len=large?6.4:kind==='trotro'?4.7:4.1,w=large?1.12:.94,h=large?2.65:kind==='trotro'?2.3:1.55,shade=large?'#e0b13e':kind==='trotro'?'#d9d2be':'#be7b38',parts:T.BufferGeometry[]=[];
 const add=(g:T.BufferGeometry,p:number[],color:string,rot=0)=>{g.rotateZ(rot);g.translate(p[0],p[1],p[2]);for(const a of Object.keys(g.attributes))if(!['position','normal'].includes(a))g.deleteAttribute(a);const c=new T.Color(color),arr=new Float32Array(g.attributes.position.count*3);for(let i=0;i<arr.length;i+=3)arr.set([c.r,c.g,c.b],i);g.setAttribute('color',new T.BufferAttribute(arr,3));parts.push(g)};
 const box=(s:number[],p:number[],c:string)=>add(new T.BoxGeometry(...s as [number,number,number]),p,c);
 if(kind==='bus'||kind==='trotro'){
 add(loft([[-len/2,w*.86,.47,h-.18],[-len/2+.32,w,.4,h], [len/2-.42,w,.4,h],[len/2,w*.81,.48,h-.36]]),[0,0,0],shade);
 for(const side of [-1,1]){
  box([.055,.24,len-.4],[side*w,.9,0],large?'#274f53':'#2e6f75');
  const n=large?5:3;for(let j=0;j<n;j++)box([.052,.61,(len-1)/n-.10],[side*w, h-.62,-(len-1)/2+(j+.5)*(len-1)/n],'#325165');
  box([.065,.78,.48],[side*(w+.02),1.1,len*.29],'#45616a');
 }
 box([w*1.62,.72,.065],[0,h-.65,len/2-.045],'#294857');box([w*1.45,.55,.065],[0,h-.66,-len/2-.04],'#294857');
 box([w*1.7,.18,.13],[0,.52,len/2],'#313b3e');box([w*1.7,.18,.13],[0,.52,-len/2],'#313b3e');
 for(const side of [-1,1])for(const z of [-len*.31,len*.31]){add(new T.CylinderGeometry(.40,.40,.25,12),[side*w,.41,z],'#25292c',Math.PI/2);add(new T.CylinderGeometry(.24,.24,.025,10),[side*(w+.14),.41,z],'#afb6b7',Math.PI/2)}
 }else{box([.8,.23,.40],[0,1.72,0],kind==='taxi'?'#edb647':'#39454b');if(kind==='taxi'){box([.64,.07,.42],[0,1.87,0],'#fff1c4');for(const side of [-1,1]){box([.035,.26,.82],[side*.887,.81,.65],'#d78d35');box([.035,.25,.82],[side*.887,.8,-.88],'#d78d35')}}}
 const merged=mergeGeometries(parts)!;parts.forEach(g=>g.dispose());streetModels.set(kind,merged);return merged
}
export function StreetVehicleBody({kind}:{kind:StreetVehicle}){const model=useMemo(()=>streetBody(kind),[kind]);return <>{kind==='taxi'||kind==='private'?<Car x={0} z={0} i={kind==='taxi'?3:0}/>:<Contact x={0} z={0} w={2.3} l={kind==='bus'?6.4:4.7} y={.12}/>}<mesh geometry={model} material={metal} dispose={null}/></>}
