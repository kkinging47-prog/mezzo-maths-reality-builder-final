import {useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {RoundedBox} from '@react-three/drei';
import * as THREE from 'three';
import {SiteMaterials,useSurface,Water,Rain,GroundCover,Contact} from './realism';
import {Label} from '../vr/PhoneViewer';
import {bridgeMetrics,evaluateBridge,evaluateParking,isParking,parkingMetrics,parkingSlots,vehiclePosition,type Design,type Progress} from './simulation';
type Vec=[number,number,number];
function Block({p,s,c,rotation=0}:{p:Vec;s:Vec;c:string;rotation?:number}){const map=useSurface(c,s);return <mesh position={p} rotation={[0,rotation,0]}><boxGeometry args={s}/><meshStandardMaterial color={c} map={map} roughness={.85}/></mesh>}
function Line({a,b,th=.11,c='#e8e5d5'}:{a:Vec;b:Vec;th?:number;c?:string}){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz);if(!l)return null;return <mesh position={[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]} rotation={[0,Math.atan2(dx,dz),-Math.asin(dy/l)]}><boxGeometry args={[th,th,l]}/><meshStandardMaterial color={c}/></mesh>}
function Beam({a,b,c='#49606b',th=.18}:{a:Vec;b:Vec;c?:string;th?:number}){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz);return <mesh position={[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]} rotation={[0,0,Math.atan2(dy,dx)]}><boxGeometry args={[l,th,th]}/><meshStandardMaterial color={c}/></mesh>}
function House({x,z,w=9,h=3,d=4,color='#dfc396'}:{x:number;z:number;w?:number;h?:number;d?:number;color?:string}){return <group position={[x,0,z]}><Block p={[0,h/2,0]} s={[w,h,d]} c={color}/>{[-1,1].map(side=><mesh key={side} position={[0,h+.43,side*d/4]} rotation={[side*Math.atan2(.85,d/2),0,0]}><boxGeometry args={[w+.35,.13,Math.hypot(d/2,.85)+.18]}/><meshStandardMaterial color="#8f4938" roughness={.9}/></mesh>)}{Array.from({length:Math.floor(w/2)},(_,i)=><group key={i}><Block p={[-w/2+1+i*2,h*.58,d/2+.02]} s={[.92,1,.07]} c="#527a8a"/><Block p={[-w/2+1+i*2,h*.58,d/2+.07]} s={[.05,1,.07]} c="#eee6d8"/></group>)}<Block p={[0,.8,d/2+.06]} s={[.7,1.6,.15]} c="#704c38"/></group>}
function Tree({x,z,scale=1}:{x:number;z:number;scale?:number}){return <group position={[x,0,z]} scale={scale}><mesh position={[0,1.3,0]}><cylinderGeometry args={[.12,.24,2.6,7]}/><meshStandardMaterial color="#84624e"/></mesh><mesh position={[0,3.15,0]}><icosahedronGeometry args={[1.55,1]}/><meshStandardMaterial color="#527e48"/></mesh><mesh position={[.8,2.75,.25]}><icosahedronGeometry args={[1.05,0]}/><meshStandardMaterial color="#729b53"/></mesh></group>}
const paints=['#375773','#dae0e5','#bc5d44','#dcb36e','#59685c','#929599'];
function Car({x,z,angle=0,i=0}:{x:number;z:number;angle?:number;i?:number}){const paint=paints[i%paints.length],suv=i%4===0;return <group position={[x,0,z]} rotation={[0,angle*Math.PI/180,0]}>
 <Contact x={0} z={0} w={1.95} l={4.2} y={.15}/>
 <RoundedBox position={[0,.7,0]} args={[1.82,.83,4.15]} radius={.18} smoothness={2}><meshStandardMaterial color={paint} roughness={.27} metalness={.3}/></RoundedBox>
 <RoundedBox position={[0,suv?1.34:1.21,-.3]} args={[1.5,suv?.88:.62,2.12]} radius={.19} smoothness={2}><meshStandardMaterial color="#304e5d" roughness={.19} metalness={.35}/></RoundedBox>
 <RoundedBox position={[0,suv?1.79:1.54,-.35]} args={[1.46,.13,1.58]} radius={.06} smoothness={2}><meshStandardMaterial color={paint} roughness={.3}/></RoundedBox>
 {[-1,1].map(sign=><group key={sign}><Block p={[sign*.76,1.17,-.25]} s={[.045,.55,.065]} c="#24333b"/><Block p={[sign*.94,1.04,.65]} s={[.25,.16,.18]} c={paint}/><Block p={[sign*.918,.9,-.48]} s={[.035,.055,.25]} c="#263843"/><Block p={[sign*.58,.7,2.04]} s={[.36,.19,.09]} c="#fff3d3"/><Block p={[sign*.58,.71,-2.04]} s={[.36,.18,.09]} c="#af2529"/></group>)}
 {[-.91,.91].flatMap(a=>[-1.24,1.24].map(b=><group key={a+':'+b} position={[a,.39,b]} rotation={[0,0,Math.PI/2]}><mesh><cylinderGeometry args={[.38,.38,.24,12]}/><meshStandardMaterial color="#20262a" roughness={.96}/></mesh><mesh position={[0,a>0?-.128:.128,0]}><cylinderGeometry args={[.21,.21,.015,10]}/><meshStandardMaterial color="#c2c8c8" metalness={.7} roughness={.3}/></mesh></group>))}
 <Block p={[0,.56,2.08]} s={[.8,.22,.06]} c="#293337"/><Block p={[0,.51,-2.08]} s={[.55,.13,.04]} c="#e4e5d8"/>
 </group>}
function Person({x,y=0,z,i=0,moving=false}:{x:number;y?:number;z:number;i?:number;moving?:boolean}){const a=useRef<THREE.Group>(null),b=useRef<THREE.Group>(null),left=useRef<THREE.Group>(null),right=useRef<THREE.Group>(null);useFrame(({clock})=>{const s=moving?Math.sin(clock.elapsedTime*8+i)*.45:0;if(a.current)a.current.rotation.x=s;if(b.current)b.current.rotation.x=-s;if(left.current)left.current.rotation.x=-s*.7;if(right.current)right.current.rotation.x=s*.7});const skin=['#70472f','#8b593b','#a16c48','#664430'][i%4],shirt=['#e8ba45','#326fa2','#e6dfca','#b9614e'][i%4];return <group position={[x,y,z]} rotation={[0,moving?Math.PI/2:0,0]}><Contact x={0} z={0} y={.01} w={.5} l={.5}/><mesh position={[0,1.53,0]}><sphereGeometry args={[.17,12,9]}/><meshStandardMaterial color={skin}/></mesh><mesh position={[0,1.62,-.025]}><sphereGeometry args={[.174,10,7,0,Math.PI*2,0,Math.PI/2]}/><meshStandardMaterial color="#252525"/></mesh><RoundedBox position={[0,1.04,0]} args={[.39,.63,.23]} radius={.06} smoothness={2}><meshStandardMaterial color={shirt}/></RoundedBox>
 <group ref={a} position={[-.11,.69,0]}><Block p={[0,-.29,0]} s={[.15,.58,.18]} c="#293e4e"/><Block p={[0,-.6,.055]} s={[.17,.11,.27]} c="#20252b"/></group><group ref={b} position={[.11,.69,0]}><Block p={[0,-.29,0]} s={[.15,.58,.18]} c="#293e4e"/><Block p={[0,-.6,.055]} s={[.17,.11,.27]} c="#20252b"/></group><group ref={left} position={[-.26,1.25,0]}><Block p={[0,-.16,0]} s={[.12,.32,.12]} c={shirt}/><Block p={[0,-.36,0]} s={[.1,.24,.1]} c={skin}/></group><group ref={right} position={[.26,1.25,0]}><Block p={[0,-.16,0]} s={[.12,.32,.12]} c={shirt}/><Block p={[0,-.36,0]} s={[.1,.24,.1]} c={skin}/></group>
 {i%3===0&&<RoundedBox position={[0,1.04,-.2]} args={[.28,.38,.18]} radius={.05} smoothness={1}><meshStandardMaterial color="#394958"/></RoundedBox>}</group>}
export function ProjectScene(props:{p:Progress;time:number;buildStep?:number}){return <SiteMaterials><Scene {...props}/></SiteMaterials>}
function Scene({p,time,buildStep=4}:{p:Progress;time:number;buildStep?:number}){
 const d=p.design,plot=isParking(d),showPlan=p.stage>=2,part=(n:number)=>p.stage!==4||buildStep>=n,run=p.built&&p.stage>=5;
 const parking=useMemo(()=>isParking(d)?evaluateParking(d):null,[d]);
 const bridge=useMemo(()=>!isParking(d)?evaluateBridge(d):null,[d]);
 if(plot){const m=parkingMetrics(d),slots=parkingSlots(d);return <group scale={.35}>
 <Block p={[0,-.25,0]} s={[65,.45,46]} c="#95a779"/><GroundCover/>
 <Block p={[0,-.045,0]} s={[40,.14,25]} c={showPlan?'#59636a':'#b59a76'}/>
 <Block p={[0,-.02,15.3]} s={[57,.16,5]} c="#41494e"/>
 <Block p={[0,.04,15.3]} s={[55,.022,.13]} c="#e6c979"/>
 <Block p={[0,.12,12.7]} s={[40,.25,.35]} c="#d8bd8f"/><Block p={[0,.12,-12.7]} s={[40,.25,.35]} c="#d8bd8f"/>
 {[-1,1].map(sign=><group key={sign}>{Array.from({length:8},(_,i)=><Block key={i} p={[sign*20.5,.65,-10+i*3]} s={[.19,1.3,.19]} c="#bcb6a9"/>)}<Block p={[sign*20.5,.8,0]} s={[.09,.07,22]} c="#718081"/><Block p={[sign*20.5,.4,0]} s={[.09,.07,22]} c="#718081"/></group>)}
 {Array.from({length:7},(_,i)=><Block key={i} p={[-11+i*.9,.15,12.3]} s={[.42,.026,2.3]} c="#f7f3e5"/>)}
 <group position={[-11,1.8,11.9]}><Label text="SCHOOL ZONE • SLOW" size={[3.4,.68]} bg="#f5c351" color="#26374b"/><Block p={[0,-.7,-.05]} s={[.12,1.5,.12]} c="#6d7575"/></group>
 <House x={4} z={-18} w={22} h={4} d={6}/><House x={-19} z={-18} w={9} h={3.5} d={5} color="#e7d7b4"/>
 {[-27,-23,23,27].map((x,i)=><Tree key={i} x={x} z={-9+i*5}/>)}
 {[-18,0,18].map(x=><group key={x} position={[x,.15,-13.5]}><Block p={[0,2,0]} s={[.12,4,.12]} c="#73818a"/><Block p={[0,4,.35]} s={[.8,.14,.5]} c="#d9dfe2"/></group>)}
 <group position={[4,3,-14.85]}><Label text="MEZZO COMMUNITY SCHOOL" size={[11,1.05]} bg="#234a61"/></group>
 {showPlan?<>{part(3)&&<Block p={[0,.09,-12.5+d.walkway/2]} s={[40,.14,d.walkway]} c="#d8bd8f"/>}<Block p={[0,.04,0]} s={[40,.03,d.aisle]} c="#424b52"/>
 {part(2)&&slots.map((s,i)=><group key={i} position={[s.x,.13,s.z]} rotation={[0,s.angle*Math.PI/180,0]}><Block p={[0,0,0]} s={[s.width-.12,.035,4.8]} c={s.accessible?'#3278ad':'#687178'}/>{[-1,1].map(sign=><Block key={sign} p={[sign*(s.width-.08)/2,.035,0]} s={[.085,.035,5]} c="#f4efdc"/>)}</group>)}
 {Array.from({length:8},(_,i)=><Block key={i} p={[-17+i*5,.13,0]} s={[2.2,.025,.1]} c="#e9d77c"/>)}
 {d.gate&&part(4)&&<><Block p={[-19,.55,2.5]} s={[.6,1.1,.5]} c="#e6ad39"/><Block p={[-19,1.65,1.5]} s={[.14,.14,3.3]} c="#e3e5df"/><group position={[-16,2.4,3.7]}><Label text={'AVAILABLE '+Math.max(0,m.capacity-(run?(parking?.events.filter(e=>e.slot&&time>=e.end&&(e.leaveEnd===undefined||time<e.leaveEnd)).length??0):0))} size={[4,1]} bg="#184637"/></group></>}
 {run&&parking?.events.map(e=>{const v=vehiclePosition(e,time,d);return v?<Car key={e.id} x={v.x} z={v.z} angle={v.rotation} i={e.id}/>:null})}
 {part(3)&&d.walkway>=1.5&&[0,1,2].map(i=><Person key={i} x={-14+i*5} z={-12.5+d.walkway/2} i={i}/>)}
 </>:<>{[[-9,1,43],[-6,-1,95],[-2,3,-15],[6,-2,67],[9,4,90],[14,-4,0],[-14,6,20]].map(([x,z,a],i)=><Car key={i} x={x} z={z} angle={a} i={i}/>)}{[0,1,2].map(i=><Person key={i} x={-3+i*2.5} z={5-i*1.5} i={i}/>)}</>}
 {p.stage===1&&p.surveyed&&<><Line a={[-20,.2,12.5]} b={[20,.2,12.5]} c="#f8d575" th={.15}/><Line a={[20,.2,-12.5]} b={[20,.2,12.5]} c="#f8d575" th={.15}/><group position={[0,1.2,12.5]}><Label text="40 m" size={[4,1]} bg="#a36c24"/></group><group position={[20,1.2,0]} rotation={[0,-Math.PI/2,0]}><Label text="25 m" size={[4,1]} bg="#a36c24"/></group></>}
 </group>}
 const dm=bridgeMetrics(d),flood=run&&time>bridge!.duration*.35;
 return <group scale={.52}>
 <Block p={[0,-1.04,0]} s={[44,1.8,29]} c="#b49b75"/>
 {[-1,1].map(sign=><group key={sign}><Block p={[sign*14,-.2,0]} s={[16,1,29]} c="#83a269"/><Block p={[sign*14,.35,0]} s={[16,.13,2.5]} c="#bd986c"/><House x={sign*13} z={-6} w={6} h={3} d={4}/><House x={sign*18} z={5} w={5} h={2.7} d={3.5} color="#d9b786"/><Tree x={sign*11} z={8}/><Tree x={sign*19} z={-12} scale={.85}/></group>)}
 {[-1,1].flatMap(side=>Array.from({length:12},(_,i)=><mesh key={side+':'+i} position={[side*(6.05+Math.sin(i)*.22),.28,-12+i*2.1]} rotation={[.2,i,0]}><dodecahedronGeometry args={[.42+(i%3)*.12,0]}/><meshStandardMaterial color={i%2?'#8f9386':'#a59a82'} roughness={1}/></mesh>))}
 <House x={-19} z={-13} w={6} h={2.7} color="#e5cf9a"/><House x={18} z={-13} w={6} h={2.7} color="#ba9a72"/>
 <Water flood={flood}/><Rain active={flood}/><GroundCover bridge/>
 {Array.from({length:11},(_,i)=><Block key={i} p={[Math.sin(i*2.1)*3,(flood?2.02:.49),-12+i*2.3]} s={[2.1,.015,.09]} c="#b3e0d9"/>)}
 {p.stage<2?<>{[-1,1].flatMap(sign=>[0,1,2].map(i=><Person key={sign+':'+i} x={sign*(8+i*1.1)} y={.35} z={i*.9} i={i}/>))}</>:<>
 {part(1)&&[-1,1].map(sign=><Block key={sign} p={[sign*(d.length/2-.5),d.height/2,0]} s={[1,d.height,d.width+.4]} c="#9c9e9d"/>)}
 {part(1)&&d.pier&&<Block p={[0,d.height/2,0]} s={[.85,d.height,d.width*.8]} c="#b0aaa0"/>}
 {part(2)&&Array.from({length:dm.planks},(_,i)=><Block key={i} p={[-d.length/2+.25+i*.5,d.height,0]} s={[.48,.22,d.width]} c={p.built?'#99734e':'#b3a28a'}/>)}
 {part(3)&&[-1,1].map(side=><group key={side}>{d.type==='truss'&&Array.from({length:8},(_,i)=>{const x=-d.length/2+i*d.length/8;return <group key={i}><Beam a={[x,d.height,side*d.width/2]} b={[x+d.length/8,d.height+1.35,side*d.width/2]}/><Beam a={[x+d.length/8,d.height+1.35,side*d.width/2]} b={[x+d.length/8,d.height,side*d.width/2]}/></group>})}{d.type==='arch'&&Array.from({length:12},(_,i)=>{const pt=(j:number):Vec=>[-d.length/2+j*d.length/12,d.height-1.2+1.35*Math.sin(Math.PI*j/12),side*d.width/2];return <Beam key={i} a={pt(i)} b={pt(i+1)} th={.3}/>})}{d.rails&&<><Block p={[0,d.height+1,side*d.width/2]} s={[d.length,.12,.1]} c="#596c72"/>{Array.from({length:Math.ceil(d.length/2)+1},(_,i)=><Block key={i} p={[-d.length/2+Math.min(d.length,i*2),d.height+.5,side*d.width/2]} s={[.12,1,.12]} c="#596c72"/>)}</>}</group>)}
 {part(4)&&d.ramp&&[-1,1].map(side=><mesh key={side} position={[side*(d.length/2+2),(.35+d.height)/2,0]} rotation={[0,0,-side*Math.atan2(d.height-.35,4)]}><boxGeometry args={[Math.hypot(4,d.height-.35),.17,d.width]}/><meshStandardMaterial color="#a8a39b"/></mesh>)}
 {run&&bridge?.traversable&&bridge.crossings.map(e=>{if(time<e.arrival||time>=e.end)return null;return <Person key={e.id} x={-d.length/2+(time-e.arrival)*1.2} y={d.height+.1} z={(e.id%2===0?-.27:.27)} i={e.id} moving/>})}
 </>}
 {p.stage===1&&p.surveyed&&<><Line a={[-6,1,3.4]} b={[6,1,3.4]} th={.12} c="#f6da66"/><group position={[0,2.2,3.4]}><Label text="12 m river width" size={[6,1.1]} bg="#a16a25"/></group><Block p={[5.8,1.25,4.4]} s={[.1,2.5,.1]} c="#e6d7a5"/><group position={[5.8,2.5,4.4]}><Label text="2 m flood mark" size={[4,1]} bg="#345e70"/></group></>}
 </group>
}
