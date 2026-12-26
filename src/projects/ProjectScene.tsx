import {useMemo} from 'react';
import {Label} from '../vr/PhoneViewer';
import {bridgeMetrics,evaluateBridge,evaluateParking,isParking,parkingMetrics,parkingSlots,vehiclePosition,type Design,type Progress} from './simulation';
type Vec=[number,number,number];
function Block({p,s,c,rotation=0}:{p:Vec;s:Vec;c:string;rotation?:number}){return <mesh position={p} rotation={[0,rotation,0]}><boxGeometry args={s}/><meshStandardMaterial color={c} roughness={.85}/></mesh>}
function Line({a,b,th=.11,c='#e8e5d5'}:{a:Vec;b:Vec;th?:number;c?:string}){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz);if(!l)return null;return <mesh position={[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]} rotation={[0,Math.atan2(dx,dz),-Math.asin(dy/l)]}><boxGeometry args={[th,th,l]}/><meshStandardMaterial color={c}/></mesh>}
function Beam({a,b,c='#49606b',th=.18}:{a:Vec;b:Vec;c?:string;th?:number}){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz);return <mesh position={[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]} rotation={[0,0,Math.atan2(dy,dx)]}><boxGeometry args={[l,th,th]}/><meshStandardMaterial color={c}/></mesh>}
function House({x,z,w=9,h=3,d=4,color='#dfc396'}:{x:number;z:number;w?:number;h?:number;d?:number;color?:string}){return <group position={[x,0,z]}><Block p={[0,h/2,0]} s={[w,h,d]} c={color}/>{[-1,1].map(side=><mesh key={side} position={[0,h+.43,side*d/4]} rotation={[side*Math.atan2(.85,d/2),0,0]}><boxGeometry args={[w+.35,.13,Math.hypot(d/2,.85)+.18]}/><meshStandardMaterial color="#8f4938"/></mesh>)}{Array.from({length:Math.floor(w/2)},(_,i)=><group key={i}><Block p={[-w/2+1+i*2,h*.58,d/2+.02]} s={[.92,1,.07]} c="#527a8a"/><Block p={[-w/2+1+i*2,h*.58,d/2+.07]} s={[.05,1,.07]} c="#eee6d8"/></group>)}<Block p={[0,.8,d/2+.06]} s={[.7,1.6,.15]} c="#704c38"/></group>}
function Tree({x,z,scale=1}:{x:number;z:number;scale?:number}){return <group position={[x,0,z]} scale={scale}><mesh position={[0,1.3,0]}><cylinderGeometry args={[.12,.24,2.6,7]}/><meshStandardMaterial color="#84624e"/></mesh><mesh position={[0,3.15,0]}><icosahedronGeometry args={[1.55,1]}/><meshStandardMaterial color="#527e48"/></mesh><mesh position={[.8,2.75,.25]}><icosahedronGeometry args={[1.05,0]}/><meshStandardMaterial color="#729b53"/></mesh></group>}
const paints=['#375773','#dae0e5','#bc5d44','#dcb36e','#59685c','#929599'];
function Car({x,z,angle=0,i=0}:{x:number;z:number;angle?:number;i?:number}){return <group position={[x,0,z]} rotation={[0,angle*Math.PI/180,0]}><Block p={[0,.65,0]} s={[1.8,.78,4.15]} c={paints[i%paints.length]}/><Block p={[0,1.2,-.15]} s={[1.55,.62,2.15]} c="#385260"/><Block p={[0,1.55,-.15]} s={[1.5,.13,1.5]} c={paints[i%paints.length]}/>{[-.91,.91].flatMap(a=>[-1.24,1.24].map(b=><mesh key={a+':'+b} position={[a,.39,b]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.38,.38,.22,10]}/><meshStandardMaterial color="#222830"/></mesh>))}{[-.58,.58].map(a=><Block key={a} p={[a,.67,2.08]} s={[.35,.2,.06]} c="#fff0c1"/>)}</group>}
function Person({x,y=0,z,i=0}:{x:number;y?:number;z:number;i?:number}){return <group position={[x,y,z]}><mesh position={[0,1.46,0]}><sphereGeometry args={[.17,8,6]}/><meshStandardMaterial color="#855237"/></mesh><Block p={[0,.99,0]} s={[.4,.65,.27]} c={['#e8ba45','#326fa2','#e6dfca','#b9614e'][i%4]}/><Block p={[-.11,.4,0]} s={[.14,.72,.19]} c="#293e4e"/><Block p={[.11,.4,0]} s={[.14,.72,.19]} c="#293e4e"/></group>}
export function ProjectScene({p,time,buildStep=4}:{p:Progress;time:number;buildStep?:number}){
 const d=p.design,plot=isParking(d),showPlan=p.stage>=2,part=(n:number)=>p.stage!==4||buildStep>=n,run=p.built&&p.stage>=5;
 const parking=useMemo(()=>isParking(d)?evaluateParking(d):null,[d]);
 const bridge=useMemo(()=>!isParking(d)?evaluateBridge(d):null,[d]);
 if(plot){const m=parkingMetrics(d),slots=parkingSlots(d);return <group scale={.35}>
 <Block p={[0,-.25,0]} s={[65,.45,46]} c="#95a779"/>
 <Block p={[0,-.045,0]} s={[40,.14,25]} c={showPlan?'#59636a':'#b59a76'}/>
 <Block p={[0,-.02,15.3]} s={[57,.16,5]} c="#41494e"/>
 <Block p={[0,.04,15.3]} s={[55,.022,.13]} c="#e6c979"/>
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
 <Block p={[0,flood?1.95:.42,0]} s={[12,.12,29]} c={flood?'#518998':'#5b9aaf'}/>
 {Array.from({length:11},(_,i)=><Block key={i} p={[Math.sin(i*2.1)*3,(flood?2.02:.49),-12+i*2.3]} s={[2.1,.015,.09]} c="#b3e0d9"/>)}
 {p.stage<2?<>{[-1,1].flatMap(sign=>[0,1,2].map(i=><Person key={sign+':'+i} x={sign*(8+i*1.1)} y={.35} z={i*.9} i={i}/>))}</>:<>
 {part(1)&&[-1,1].map(sign=><Block key={sign} p={[sign*(d.length/2-.5),d.height/2,0]} s={[1,d.height,d.width+.4]} c="#9c9e9d"/>)}
 {part(1)&&d.pier&&<Block p={[0,d.height/2,0]} s={[.85,d.height,d.width*.8]} c="#b0aaa0"/>}
 {part(2)&&Array.from({length:dm.planks},(_,i)=><Block key={i} p={[-d.length/2+.25+i*.5,d.height,0]} s={[.48,.22,d.width]} c={p.built?'#99734e':'#b3a28a'}/>)}
 {part(3)&&[-1,1].map(side=><group key={side}>{d.type==='truss'&&Array.from({length:8},(_,i)=>{const x=-d.length/2+i*d.length/8;return <group key={i}><Beam a={[x,d.height,side*d.width/2]} b={[x+d.length/8,d.height+1.35,side*d.width/2]}/><Beam a={[x+d.length/8,d.height+1.35,side*d.width/2]} b={[x+d.length/8,d.height,side*d.width/2]}/></group>})}{d.type==='arch'&&Array.from({length:12},(_,i)=>{const pt=(j:number):Vec=>[-d.length/2+j*d.length/12,d.height-1.2+1.35*Math.sin(Math.PI*j/12),side*d.width/2];return <Beam key={i} a={pt(i)} b={pt(i+1)} th={.3}/>})}{d.rails&&<><Block p={[0,d.height+1,side*d.width/2]} s={[d.length,.12,.1]} c="#596c72"/>{Array.from({length:Math.ceil(d.length/2)+1},(_,i)=><Block key={i} p={[-d.length/2+Math.min(d.length,i*2),d.height+.5,side*d.width/2]} s={[.12,1,.12]} c="#596c72"/>)}</>}</group>)}
 {part(4)&&d.ramp&&[-1,1].map(side=><mesh key={side} position={[side*(d.length/2+2),(.35+d.height)/2,0]} rotation={[0,0,-side*Math.atan2(d.height-.35,4)]}><boxGeometry args={[Math.hypot(4,d.height-.35),.17,d.width]}/><meshStandardMaterial color="#a8a39b"/></mesh>)}
 {run&&bridge?.traversable&&bridge.crossings.map(e=>{if(time<e.arrival||time>=e.end)return null;return <Person key={e.id} x={-d.length/2+(time-e.arrival)*1.2} y={d.height+.1} z={(e.id%2===0?-.27:.27)} i={e.id}/>})}
 </>}
 {p.stage===1&&p.surveyed&&<><Line a={[-6,1,3.4]} b={[6,1,3.4]} th={.12} c="#f6da66"/><group position={[0,2.2,3.4]}><Label text="12 m river width" size={[6,1.1]} bg="#a16a25"/></group><Block p={[5.8,1.25,4.4]} s={[.1,2.5,.1]} c="#e6d7a5"/><group position={[5.8,2.5,4.4]}><Label text="2 m flood mark" size={[4,1]} bg="#345e70"/></group></>}
 </group>
}
