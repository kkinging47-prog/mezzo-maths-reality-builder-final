import {createContext,useContext,useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {townColor} from './gameWorld';
import {useVisualQuality} from '../vr/visualQuality';
import type {SceneWeather} from './constructionSequence';
const photographic=['asphalt','earth','grass','concrete'];
type Kind='asphalt'|'earth'|'grass'|'concrete'|'roof'|'timber'|'water';
const kinds:Kind[]=['asphalt','earth','grass','concrete','roof','timber','water'];
const rand=(seed:number)=>()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
function texture(kind:Kind){
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const ctx=canvas.getContext('2d')!;const r=rand(kinds.indexOf(kind)+33);ctx.fillStyle='#f5f2e9';ctx.fillRect(0,0,128,128);
 for(let i=0;i<1400;i++){const n=kind==='asphalt'?125+Math.floor(r()*125):150+Math.floor(r()*100);ctx.fillStyle='rgba('+n+','+n+','+n+','+(.04+r()*.12)+')';const size=kind==='grass'?1+r()*3:1+r()*1.5;ctx.fillRect(r()*128,r()*128,size,size)}
 if(kind==='asphalt'){for(let i=0;i<550;i++){const x=r()*128,y=r()*128;ctx.fillStyle=i%3?'rgba(58,63,64,.14)':'rgba(255,255,255,.24)';ctx.fillRect(x,y,.4+r()*1.6,.4+r()*1.4)}}
 if(kind==='earth'){for(let i=0;i<180;i++){ctx.fillStyle=i%2?'rgba(130,85,50,.10)':'rgba(255,238,202,.18)';ctx.beginPath();ctx.ellipse(r()*128,r()*128,1+r()*3,.5+r()*1.5,r()*Math.PI,0,Math.PI*2);ctx.fill()}}
 if(kind==='grass'){for(let i=0;i<240;i++){ctx.strokeStyle=i%2?'rgba(54,104,30,.13)':'rgba(233,255,177,.22)';let x=r()*128,y=r()*128;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(r()-.5)*3,y-1-r()*3);ctx.stroke()}}
 if(kind==='concrete'){for(let i=0;i<240;i++){ctx.fillStyle=i%2?'rgba(96,92,82,.12)':'rgba(255,255,255,.22)';ctx.fillRect(r()*128,r()*128,1+r()*1.5,1+r()*1.5)}}
 if(kind==='roof'){for(let i=0;i<128;i+=8){ctx.fillStyle='#8b8b8b';ctx.fillRect(i,0,1,128);ctx.fillStyle='#f4f4f4';ctx.fillRect(i+1,0,1,128)}}
 if(kind==='timber'){for(let i=0;i<65;i++){ctx.strokeStyle='rgba(84,68,54,'+(.05+r()*.18)+')';ctx.beginPath();const y=r()*128;ctx.moveTo(0,y);ctx.bezierCurveTo(35,y+r()*5,70,y-r()*4,128,y);ctx.stroke()}}
 if(kind==='concrete'){ctx.strokeStyle='#a9a7a1';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(0,64);ctx.lineTo(128,64);ctx.moveTo(64,0);ctx.lineTo(64,128);ctx.stroke()}
 if(kind==='water'){ctx.fillStyle='#d8e8e6';ctx.fillRect(0,0,128,128);for(let i=0;i<45;i++){ctx.strokeStyle='rgba(255,255,255,'+(.05+r()*.35)+')';ctx.beginPath();const x=r()*128,y=r()*128;ctx.moveTo(x,y);ctx.quadraticCurveTo(x+16,y+3,x+34,y);ctx.stroke()}}
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,4);t.anisotropy=2;return t;
}
type SiteResource={textures:Partial<Record<Kind,THREE.Texture>>;materials:Map<string,THREE.MeshStandardMaterial>;box:THREE.BoxGeometry};
const WeatherContext=createContext<SceneWeather>("day");
const Materials=createContext<SiteResource|null>(null);
export function SiteMaterials({children,weather="day"}:{children:React.ReactNode;weather?:SceneWeather}){
 const resources=useMemo(()=>({textures:Object.fromEntries(kinds.map(k=>[k,texture(k)])) as unknown as Record<Kind,THREE.Texture>,materials:new Map<string,THREE.MeshStandardMaterial>(),box:new THREE.BoxGeometry(1,1,1)}),[]);
 useEffect(()=>()=>{Object.values(resources.textures).forEach(t=>t.dispose());resources.materials.forEach(m=>m.dispose());resources.box.dispose()},[resources]);
 return <WeatherContext.Provider value={weather}><Materials.Provider value={resources}>{children}</Materials.Provider></WeatherContext.Provider>
}
function surfaceKind(c:string,s:number[]){let kind:Kind|undefined;
 if(['#95a779','#83a269'].includes(c))kind='grass';else if(['#59636a','#41494e','#424b52','#687178'].includes(c))kind='asphalt';else if(['#b59a76','#b49b75','#bd986c'].includes(c))kind='earth';else if(['#d8bd8f','#9c9e9d','#a8a39b','#dfc396','#e7d7b4','#d9b786','#d8bd8f'].includes(c))kind='concrete';else if(['#99734e','#b3a28a'].includes(c))kind='timber';else if(c==='#8f4938')kind='roof';else if(['#518998','#5b9aaf'].includes(c))kind='water';return s[0]>.5&&s[2]>.15?kind:undefined}
export function useSurface(c:string,s:number[]){const resources=useContext(Materials);const k=surfaceKind(c,s);return k?resources?.textures[k]:undefined}
export function useBlockMaterial(c:string,s:number[]){const resources=useContext(Materials)!;const kind=surfaceKind(c,s),key=c+':'+(kind??'solid');let material=resources.materials.get(key);if(!material){const color=new THREE.Color(c).lerp(new THREE.Color(townColor(c)),.35);const map=kind?resources.textures[kind]:null;material=new THREE.MeshStandardMaterial({color,map,roughness:kind==='asphalt'?.93:kind==='grass'?.98:.82,bumpMap:kind==='asphalt'||kind==='concrete'||kind==='timber'?map:null,bumpScale:.025});resources.materials.set(key,material)}return {geometry:resources.box,material}}
export function GroundCover({bridge=false}:{bridge?:boolean}){
 const ref=useRef<THREE.InstancedMesh>(null);const quality=useVisualQuality(),count=quality==='performance'?(bridge?90:70):quality==='balanced'?(bridge?165:130):(bridge?230:180);useEffect(()=>{if(!ref.current)return;const o=new THREE.Object3D(),r=rand(bridge?782:112);for(let i=0;i<count;i++){const sign=r()>.5?1:-1;const x=bridge?sign*(8.5+r()*26.5):sign*(21+r()*8);const z=bridge?(r()<.5?-1:1)*(11.5+r()*12):(r()-.5)*39;o.position.set(x,bridge?.33:0,z);o.rotation.set(0,r()*Math.PI,0);o.scale.set(.13+r()*.18,.19+r()*.43,.13+r()*.18);o.updateMatrix();ref.current.setMatrixAt(i,o.matrix);ref.current.setColorAt(i,new THREE.Color().setHSL(.23+r()*.09,.25+r()*.4,.24+r()*.2))}ref.current.instanceMatrix.needsUpdate=true;if(ref.current.instanceColor)ref.current.instanceColor.needsUpdate=true;},[bridge,count]);
 return <instancedMesh key={count} ref={ref} args={[undefined,undefined,count]}><coneGeometry args={[1,1,4]}/><meshStandardMaterial color="#ffffff" roughness={1}/></instancedMesh>
}
export function Water({flood}:{flood:boolean}){const map=useContext(Materials)?.textures.water,ref=useRef<THREE.Mesh>(null);useFrame((_,delta)=>{if(map)map.offset.y=(map.offset.y+delta*.035)%1});return <mesh ref={ref} position={[0,flood?1.98:.45,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[12,29]}/><meshStandardMaterial color={flood?'#719ca1':'#6da7b1'} map={map} bumpMap={map} bumpScale={.15} roughness={.22} metalness={.12}/></mesh>}
export function Rain({active}:{active:boolean}){const ref=useRef<THREE.Points>(null),n=useVisualQuality()==="performance"?120:280;const geo=useMemo(()=>{const r=rand(399),pts=new Float32Array(n*3);for(let i=0;i<n;i++){pts[3*i]=(r()-.5)*34;pts[3*i+1]=r()*12;pts[3*i+2]=(r()-.5)*26}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pts,3));return g},[n]);useEffect(()=>()=>geo.dispose(),[geo]);useFrame((_,dt)=>{if(!active)return;const a=geo.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)-dt*9;if(y<0)y+=12;a.setY(i,y)}a.needsUpdate=true});return active?<points ref={ref} geometry={geo}><pointsMaterial color="#e5f0f3" size={.055} transparent opacity={.66} depthWrite={false}/></points>:null}
let shadowTexture:THREE.CanvasTexture|undefined;
export function contactTexture(){if(shadowTexture)return shadowTexture;const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;const ctx=canvas.getContext('2d')!;const g=ctx.createRadialGradient(32,32,5,32,32,32);g.addColorStop(0,'rgba(27,35,29,.75)');g.addColorStop(.5,'rgba(27,35,29,.35)');g.addColorStop(1,'rgba(27,35,29,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);shadowTexture=new THREE.CanvasTexture(canvas);return shadowTexture}
export function Contact({x,z,y=.018,w=2,l=4}:{x:number;z:number;y?:number;w?:number;l?:number}){const map=useMemo(contactTexture,[]),weather=useContext(WeatherContext),stretch=weather==="evening"?1.45:1;return <mesh position={[x+(weather==="evening"?w*.13:0),y,z+(weather==="evening"?l*.1:0)]} rotation={[-Math.PI/2,0,0]} scale={[w*1.3*stretch,l*1.25*stretch,1]}><planeGeometry args={[1,1]}/><meshBasicMaterial map={map} transparent opacity={weather==="rain"?.46:.75} depthWrite={false} polygonOffset polygonOffsetFactor={-1}/></mesh>}
