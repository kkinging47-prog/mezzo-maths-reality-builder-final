import {useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {useVisualQuality} from '../vr/visualQuality';
import {Label} from '../vr/PhoneViewer';
import {Person} from './people';
import {Car,WheelMotion} from './vehicles';
import {Contact,useSurface} from './realism';
import {siteActorBudget,siteMachinePose} from './bridgeSiteLife';
import type {BridgeDesign} from './simulation';
type V=[number,number,number];
type Piece={p:V;s:V;c:string;rotation?:V};
const meshMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,metalness:.12});
const gold='#f7b628',dark='#454c4c',glass='#426573';
const boxGeo=new T.BoxGeometry(),cylinderGeo=new T.CylinderGeometry(1,1,1,10),heapGeo=new T.IcosahedronGeometry(1,2);
function Batch({pieces,geo=boxGeo}:{pieces:Piece[];geo?:T.BufferGeometry}){const r=useRef<T.InstancedMesh>(null);useLayoutEffect(()=>{const m=r.current;if(!m)return;const o=new T.Object3D();pieces.forEach((p,i)=>{o.position.set(...p.p);o.scale.set(...p.s);o.rotation.set(...(p.rotation??[0,0,0]));o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color(p.c))});m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere()},[pieces]);return <instancedMesh key={pieces.length} ref={r} args={[geo,undefined,pieces.length]}><meshStandardMaterial color="white" roughness={.89}/></instancedMesh>}
function Box({p,s,c,r=[0,0,0]}:{p:V;s:V;c:string;r?:V}){return <mesh geometry={boxGeo} position={p} scale={s} rotation={r}><meshStandardMaterial color={c} roughness={.77}/></mesh>}
const truckCache=new Map<'cargo'|'chassis'|'tipper',T.BufferGeometry>();
// Original compact six-wheel lorry: merged chassis, cab, wheel hubs, grille, lamps and cargo body.
export function constructionTruckGeometry(kind:'cargo'|'chassis'|'tipper'){
 const existing=truckCache.get(kind);if(existing)return existing;const parts:T.BufferGeometry[]=[];
 function shape(g:T.BufferGeometry,p:V,c:string,rz=0){g.rotateZ(rz);g.translate(...p);for(const a of Object.keys(g.attributes))if(a!=='position'&&a!=='normal')g.deleteAttribute(a);const col=new T.Color(c),arr=new Float32Array(g.attributes.position.count*3);for(let i=0;i<arr.length;i+=3)arr.set([col.r,col.g,col.b],i);g.setAttribute('color',new T.BufferAttribute(arr,3));parts.push(g)}
 const b=(p:V,s:V,c:string)=>shape(new T.BoxGeometry(...s),p,c);
 if(kind!=='tipper'){
 b([0,.65,0],[2.05,.35,6.3],dark);b([0,1.65,2.14],[2.22,1.9,2.02],kind==='cargo'?'#2689bb':'#f6bd35');b([0,2.82,2.05],[2.25,.16,2.04],kind==='cargo'?'#355864':'#a9782a');
 b([0,2.15,3.17],[1.85,.68,.07],glass);b([0,1.13,3.2],[1.60,.42,.10],dark);for(const side of [-1,1]){b([side*1.12,2.17,2],[.07,.65,1.17],glass);b([side*1.26,2.2,2.77],[.23,.31,.15],dark);b([side*.79,1.01,3.23],[.35,.23,.07],'#f2e9ca');b([side*.79,.75,-3.18],[.31,.16,.06],'#a32c25');b([side*.91,.86,1.19],[.35,.12,.52],'#657276');
 for(const z of [2.20,-1.23,-2.33]){shape(new T.CylinderGeometry(.51,.51,.34,14),[side*1.02,.54,z],'#262a2b',Math.PI/2);shape(new T.CylinderGeometry(.29,.29,.05,12),[side*1.22,.54,z],'#b0b5b4',Math.PI/2)}
 }b([0,.72,3.24],[2.27,.20,.18],'#696b67');b([0,.69,-3.12],[2.27,.20,.19],'#666963')
 }
 if(kind==='cargo'){b([0,1.73,-1.18],[2.35,2.02,3.88],'#e5d9ba');b([0,2.83,-1.18],[2.43,.13,3.97],'#c0c0ac');for(const side of [-1,1])for(let j=0;j<7;j++)b([side*1.19,1.73,-2.85+j*.54],[.07,1.92,.065],'#777e76');b([0,1.75,-3.14],[.10,1.9,.07],'#666d66')}
 if(kind==='tipper'){b([0,.08,1.85],[2.34,.18,3.85],'#ba8540');for(const side of [-1,1]){b([side*1.12,.57,1.85],[.14,.92,3.85],'#c58b3c');for(let j=0;j<5;j++)b([side*1.22,.58,.3+j*.77],[.08,.92,.11],'#925c26')}b([0,.57,3.76],[2.34,.95,.16],'#ac7132');b([0,.57,-.02],[2.34,.95,.16],'#ac7132');b([0,.45,1.85],[2.07,.57,3.45],'#b5a17b')}
 const merged=mergeGeometries(parts)!;parts.forEach(p=>p.dispose());truckCache.set(kind,merged);return merged
}
export function CargoTruck(){const geo=useMemo(()=>constructionTruckGeometry('cargo'),[]);return <><Contact x={0} z={0} w={2.6} l={6.4} y={.035}/><WheelMotion truck/><mesh geometry={geo} material={meshMat} dispose={null}/></>}
function DumpTruck({step,progress,working}:{step:number;progress:number;working:boolean}){const chassis=useMemo(()=>constructionTruckGeometry('chassis'),[]),bed=useMemo(()=>constructionTruckGeometry('tipper'),[]),pose=siteMachinePose(step,progress);return <group position={[working?pose.truckX:-25,.35,6.6]} rotation={[0,Math.PI/2,0]}><Contact x={0} z={0} w={2.6} l={6.3}/><WheelMotion truck/><mesh geometry={chassis} material={meshMat} dispose={null}/><group position={[0,.87,-3.0]} rotation={[working?-pose.dump:0,0,0]}><mesh geometry={bed} material={meshMat} dispose={null}/></group></group>}
function Excavator({step,progress,working}:{step:number;progress:number;working:boolean}){const q=siteMachinePose(step,progress),r=useRef<T.Group>(null);useFrame(({clock})=>{if(r.current)r.current.rotation.y=working?q.excavatorYaw:Math.sin(clock.elapsedTime*.6)*.07});return <group position={[13,.35,-5.2]} rotation={[0,Math.PI/2,0]}><Contact x={0} z={0} w={3.1} l={4}/>{[-1,1].map(s=><group key={s}><Box p={[s*1.1,.36,0]} s={[.70,.65,3.3]} c="#303735"/>{[-1.2,-.6,0,.6,1.2].map(z=><mesh key={z} position={[s*1.08,.37,z]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.26,.26,.75,10]}/><meshStandardMaterial color="#67706a"/></mesh>)}</group>)}<group ref={r}><Box p={[0,.88,0]} s={[2.4,.45,2.65]} c={gold}/><Box p={[-.51,1.66,.05]} s={[1.14,1.4,1.45]} c={gold}/><Box p={[-.51,1.89,.8]} s={[.92,.67,.065]} c={glass}/><Box p={[-1.1,1.88,.05]} s={[.065,.7,1.13]} c={glass}/><Box p={[.6,1.35,-.58]} s={[.9,.84,1.18]} c={gold}/>
 <group position={[.35,1.15,.85]} rotation={[working?q.boom:-.40,0,0]}><Box p={[0,0,1.35]} s={[.42,.44,2.7]} c={gold}/><Box p={[.27,-.10,1.30]} s={[.13,.13,1.9]} c="#888d87"/><group position={[0,0,2.7]} rotation={[working?q.arm:.6,0,0]}><Box p={[0,0,1.02]} s={[.33,.35,2.04]} c={gold}/><group position={[0,0,2.03]} rotation={[.8,0,0]}><Box p={[0,-.29,.25]} s={[1.0,.60,.78]} c="#6a6250"/>{[-.37,0,.37].map(x=><Box key={x} p={[x,-.52,.70]} s={[.16,.20,.34]} c="#847b66"/>)}</group></group></group></group></group>}
function Crane({step,progress,working,d}:{step:number;progress:number;working:boolean;d:BridgeDesign}){const q=siteMachinePose(step,progress),turret=useRef<T.Group>(null);const struts=useMemo(()=>{const a:Piece[]=[];for(let y=.8;y<6.8;y+=1.0){for(const x of [-.4,.4])for(const z of [-.4,.4])a.push({p:[x,y,z],s:[.10,1.05,.10],c:gold});for(const z of [-.4,.4]){a.push({p:[0,y,z],s:[1.25,.085,.085],c:gold,rotation:[0,0,.78]});a.push({p:[0,y,z],s:[1.25,.085,.085],c:gold,rotation:[0,0,-.78]})}}return a},[]);
 useFrame(()=>{if(turret.current)turret.current.rotation.y=working?q.craneYaw:-.20});
 const hook=working?Math.max(d.height+.40,q.hook):4.1;return <group position={[-12.6,.35,-4.8]}><Box p={[0,.25,0]} s={[2.2,.5,2.2]} c="#8b8a7c"/><Batch pieces={struts}/><Box p={[0,6.65,0]} s={[1.2,.45,1.2]} c={gold}/><group ref={turret}><Box p={[-2.15,6.92,0]} s={[4.3,.34,.52]} c={gold}/><Box p={[-3.4,6.68,0]} s={[1.25,.77,1.0]} c="#797c74"/><Box p={[6.7,6.95,0]} s={[13.4,.28,.40]} c={gold}/><Box p={[6.7,7.38,0]} s={[13.4,.14,.15]} c={gold}/>{Array.from({length:13},(_,i)=><Box key={i} p={[.5+i,7.14,0]} s={[1.08,.10,.10]} r={[0,0,i%2?.45:-.45]} c={gold}/>)}<Box p={[.5,6.30,.52]} s={[.92,1.1,.9]} c={glass}/><Box p={[12.2,(6.8+hook)/2,0]} s={[.045,Math.max(.05,6.8-hook),.045]} c="#3a4242"/><Box p={[12.2,hook,0]} s={[.48,.28,.28]} c="#d4a035"/>{working&&step===2&&<Box p={[12.2,hook-.3,0]} s={[.48,.20,d.width]} c="#9d784f"/>}</group></group>}
const yardPieces:Piece[]=[],heapPieces:Piece[]=[],cylPieces:Piece[]=[];
for(const side of [-1,1]){
 for(let i=0;i<4;i++){yardPieces.push({p:[side*(19+i*1.0),.42,-5.1],s:[.78,.15,2.8],c:'#947247'});for(let layer=0;layer<3;layer++)yardPieces.push({p:[side*(19+i*1.0),.6+layer*.15,-5.1],s:[.72,.12,2.65],c:layer%2?'#b39060':'#91734e'})}
 for(let layer=0;layer<3;layer++)for(let i=0;i<3;i++)yardPieces.push({p:[side*(23+.56*i),.45+layer*.24,-8.4],s:[.50,.23,.87],c:layer%2?'#b9aa86':'#d4c2a2'});
 for(let i=0;i<6;i++)yardPieces.push({p:[side*(16+i*.64),.53,6.1],s:[.34,.38,.32],c:'#edac3e'},{p:[side*(16+i*.64),.76,6.1],s:[.24,.08,.25],c:'#f7ead0'});
 for(let j=0;j<4;j++)yardPieces.push({p:[side*(26+j*.6),.53,-4.7],s:[.44,.38,2.9],c:'#6f7772'});
 heapPieces.push({p:[side*26.5,.48,-8.5],s:[2.7,1.13,1.95],c:'#c9ab73'},{p:[side*30,.42,-8.4],s:[2.12,.85,1.73],c:'#777c72'});
 for(let i=0;i<32;i++){const a=i*2.39996;heapPieces.push({p:[side*(30+Math.cos(a)*(i%5)*.36),.48+Math.sin(i*.6)*.15,-8.4+Math.sin(a)*(i%5)*.29],s:[.21,.12,.19],c:i%2?'#838780':'#999286'})}
 for(let i=0;i<3;i++)cylPieces.push({p:[side*(20+i*.64),.71,8.6],s:[.27,.70,.27],c:i%2?'#527b84':'#a16e3e'});
}
function SiteYards(){const asphalt=useSurface('#41494e',[22,.1,5]),earth=useSurface('#b59a76',[18,.1,11]);return <group>{[-1,1].map(s=><group key={s}><mesh position={[s*25,.315,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[26,5.2]}/><meshStandardMaterial map={asphalt} color="#9b998f" roughness={.95}/></mesh><mesh position={[s*24,.318,-6.6]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[18,7.6]}/><meshStandardMaterial map={earth} color="#b5a17e" roughness={1}/></mesh><mesh position={[s*24,.318,6.8]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[18,6]}/><meshStandardMaterial map={earth} color="#baa47e" roughness={1}/></mesh><Box p={[s*25,.40,3.25]} s={[25,.12,1.1]} c="#bcaf98"/><Box p={[s*25,.40,-3.25]} s={[25,.12,1.1]} c="#bcaf98"/><group position={[s*18,1.95,-3.5]}><Label text="CONSTRUCTION SITE" size={[4.3,.56]} bg="#b97a2c"/></group></group>)}</group>}
function Resident({side,id}:{side:number;id:number}){const r=useRef<T.Group>(null);useFrame(({clock})=>{if(r.current){const t=clock.elapsedTime*.23+id*1.55;r.current.position.set(side*(21+Math.sin(t)*5),.44,id%2?3.25:-3.25);r.current.rotation.y=(Math.cos(t)*side>0?Math.PI/2:-Math.PI/2)}});return <group ref={r}><Person x={0} z={0} i={id+3} female={id%2===0} detail={false} ambient activity={()=>({moving:true,speed:1.1})}/></group>}
function Worker({id,step,progress}:{id:number;step:number;progress:number}){const r=useRef<T.Group>(null);const side=id%2===0?-1:1;useFrame(({clock})=>{const t=clock.elapsedTime*.48+id;const p=progress<1?progress:.5;if(r.current){r.current.position.set(side*(12.2+id*.76+Math.sin(t)*.55),.35,(id%3===0?4.2:-5.4)+.3*Math.cos(t));r.current.rotation.y=side>0?-Math.PI/2:Math.PI/2}});return <group ref={r}><Person x={0} z={0} i={id} worker detail={false} ambient activity={t=>({moving:step===4,talking:false,signal:step===1&&id%3===0,speed:.65})}/>{id%3===1&&<Box p={[.33,.65,.30]} s={[.10,.10,.75]} c="#9c7651"/>}</group>}
function BankCar(){const r=useRef<T.Group>(null);useFrame(({clock})=>{const t=clock.elapsedTime%24,k=t<9?t/9:t<14?1:1-(t-14)/10;if(r.current)r.current.position.set(35-14*(k*k*(3-2*k)),.35,-6.6)});return <group ref={r} rotation={[0,-Math.PI/2,0]}><Car x={0} z={0} i={3}/></group>}
export function BridgeConstructionSite({stage,built,step,progress,d}:{stage:number;built:boolean;step:number;progress:number;d:BridgeDesign}){const quality=useVisualQuality(),budget=siteActorBudget(quality),working=stage===4&&progress<1,siteActive=stage>=3&&!built;return <group><SiteYards/>
 <Batch pieces={yardPieces}/><Batch pieces={heapPieces} geo={heapGeo}/><Batch pieces={cylPieces} geo={cylinderGeo}/>
 {siteActive&&<><DumpTruck step={step} progress={progress} working={working}/><Excavator step={step} progress={progress} working={working}/><Crane step={step} progress={progress} working={working} d={d}/>{Array.from({length:budget.workers},(_,id)=><Worker key={id} id={id} step={step} progress={progress}/>)}</>}
 {!siteActive&&<group position={[-28,.35,6.6]} rotation={[0,Math.PI/2,0]}><CargoTruck/></group>}
 <group position={[29,.35,6.6]} rotation={[0,-Math.PI/2,0]}><CargoTruck/></group><BankCar/>
 {Array.from({length:budget.residents},(_,id)=><Resident key={id} id={id} side={id%2===0?-1:1}/>)}
 </group>}
