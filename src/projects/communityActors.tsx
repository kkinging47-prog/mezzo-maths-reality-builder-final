import {useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {useVisualQuality} from '../vr/visualQuality';
import {StreetVehicleBody,type StreetVehicle} from './vehicles';
import {Person} from './people';
import {communityTrafficBudget,trafficActor,trafficClock,crossingActor,dropOffActor,dropOffTaxi} from './communityLife';

const dark=new T.MeshBasicMaterial({color:'#632e28'}),red=new T.MeshBasicMaterial({color:'#ff3325'}),amber=new T.MeshBasicMaterial({color:'#ffad29'}),offAmber=new T.MeshBasicMaterial({color:'#63512f'}),green=new T.MeshBasicMaterial({color:'#58d37e'}),dimGreen=new T.MeshBasicMaterial({color:'#234c37'});
const lamp=new T.BoxGeometry(.24,.13,.08),signalBall=new T.SphereGeometry(.16,8,6);
function StreetMover({id,kind,timeline,dropoff=false}:{id:number;kind:StreetVehicle;timeline?:number;dropoff?:boolean}){
 const ref=useRef<T.Group>(null),brake=useRef<T.Mesh>(null),brakeB=useRef<T.Mesh>(null),turnA=useRef<T.Mesh>(null),turnB=useRef<T.Mesh>(null);
 const length=kind==='bus'?3.2:kind==='trotro'?2.35:2.08,width=kind==='bus'?1.04:.76;
 useFrame(({clock})=>{const t=timeline??clock.elapsedTime,b=dropoff?dropOffTaxi(t):trafficActor(t,id);if(ref.current){ref.current.position.set(b.x,.08,b.z);ref.current.rotation.y=b.yaw}if(brake.current)brake.current.material=b.braking?red:dark;if(brakeB.current)brakeB.current.material=b.braking?red:dark;const blink=b.signalling&&Math.floor(t*3)%2===0;if(turnA.current)turnA.current.material=blink?amber:offAmber;if(turnB.current)turnB.current.material=blink?amber:offAmber});
 return <group ref={ref}><StreetVehicleBody kind={kind}/><mesh ref={brake} geometry={lamp} position={[-width,.76,-length-.05]} material={dark}/><mesh ref={brakeB} geometry={lamp} position={[width,.76,-length-.05]} material={dark}/><mesh ref={turnA} geometry={lamp} position={[width,.94,-length-.05]} material={offAmber}/><mesh ref={turnB} geometry={lamp} position={[width,.77,length+.05]} material={offAmber}/></group>
}
function Signal({timeline}:{timeline?:number}){const r=useRef<T.Mesh>(null),a=useRef<T.Mesh>(null),g=useRef<T.Mesh>(null),walk=useRef<T.Mesh>(null);useFrame(({clock})=>{const c=trafficClock(timeline??clock.elapsedTime);if(r.current)r.current.material=c.red?red:dark;if(a.current)a.current.material=c.amber?amber:offAmber;if(g.current)g.current.material=!c.red&&!c.amber?green:dimGreen;if(walk.current)walk.current.material=c.walk?green:red});return <group position={[-2.5,0,11.9]} rotation={[0,-Math.PI/2,0]}><mesh position={[0,1.35,0]}><cylinderGeometry args={[.055,.08,2.7,8]}/><meshStandardMaterial color="#657075"/></mesh><mesh position={[0,2.48,0]}><boxGeometry args={[.45,.99,.35]}/><meshStandardMaterial color="#2c3435"/></mesh><mesh ref={r} geometry={signalBall} position={[0,2.8,.20]} material={dark}/><mesh ref={a} geometry={signalBall} position={[0,2.48,.20]} material={offAmber}/><mesh ref={g} geometry={signalBall} position={[0,2.16,.20]} material={dimGreen}/><mesh ref={walk} geometry={signalBall} position={[.32,1.8,0]} material={red}/></group>}
function Walker({id,timeline,drop=false,child=false,speak=false}:{id:number;timeline?:number;drop?:boolean;child?:boolean;speak?:boolean}){const r=useRef<T.Group>(null);const sample=(t:number)=>drop?dropOffActor(t,id):crossingActor(t,id);useFrame(({clock})=>{const v=sample(timeline??clock.elapsedTime);if(r.current){r.current.position.set(v.x,.15,v.z);r.current.rotation.y=v.yaw}});return <group ref={r} scale={child?.72:1}><Person x={0} z={0} i={id+4} female={id===0} detail={false} ambient activity={t=>{const at=timeline??t,v=sample(at);return {moving:v.moving,talking:speak,speaking:speak,time:at,speed:drop?.50:.86}}}/>{child&&<mesh position={[0,1.08,-.14]}><boxGeometry args={[.26,.31,.16]}/><meshStandardMaterial color="#46698a"/></mesh>}</group>}
export function ParkingLife({timeline,speaker=-1}:{timeline?:number;speaker?:number}){
 const quality=useVisualQuality(),budget=communityTrafficBudget(quality),kinds:StreetVehicle[]=['taxi','trotro','bus','private'];
 return <group>{budget.vehicles.map(id=><StreetMover key={id} id={id} kind={kinds[id]} timeline={timeline}/>)}<Signal timeline={timeline}/>{Array.from({length:budget.crossers},(_,id)=><Walker key={id} id={id} timeline={timeline}/>)}
 <StreetMover id={9} kind="taxi" dropoff timeline={timeline}/>
 <group position={[-23,0,7.3]}><Person x={0} z={0} i={5} rotation={-Math.PI/2} detail={false} ambient activity={t=>{const at=timeline??t;return {moving:false,talking:speaker===0||speaker===2,speaking:speaker===0||speaker===2,signal:trafficClock(at).red,time:at}}}/></group>
 <Walker id={0} timeline={timeline} drop speak={speaker===1}/><Walker id={1} timeline={timeline} drop child/>

 {budget.extras>=1&&<Person x={-8} z={21.5} y={.1} i={2} female rotation={Math.PI} detail={false} ambient talking/>}
 {budget.extras>=3&&<><Person x={8} z={21.5} y={.1} i={3} rotation={Math.PI} detail={false} ambient talking/><Person x={46} z={6.6} y={.15} i={6} detail={false} ambient talking rotation={Math.PI/2}/></>}
 </group>
}
export function BridgeLife({speaker=-1}:{speaker?:number}){const quality=useVisualQuality();return <group>{[-1,1].map((side,i)=><group key={side} position={[side*15,.35,9.4]}>
 <mesh position={[0,1.95,0]} rotation={[.12,0,0]}><boxGeometry args={[3.3,.12,1.8]}/><meshStandardMaterial color={side<0?'#b05c39':'#547c70'}/></mesh>
 {[-1,1].map(s=><mesh key={s} position={[s*1.42,.95,.65]}><boxGeometry args={[.1,1.9,.1]}/><meshStandardMaterial color="#715a42"/></mesh>)}
 <mesh position={[0,.8,0]}><boxGeometry args={[2.4,.18,.8]}/><meshStandardMaterial color="#a98a61"/></mesh>
 {[-.75,0,.75].map((x,j)=><mesh key={j} position={[x,1.02,0]}><cylinderGeometry args={[.26,.17,.26,8]}/><meshStandardMaterial color={j===0?'#c68842':j===1?'#b94b2c':'#789445'}/></mesh>)}
 <Person x={0} z={.75} i={i+4} female={i===0} rotation={Math.PI} detail={false} ambient talking speaking={i===0&&(speaker===0||speaker===2)} mouth={.65}/>
 {(i===0||quality!=='performance')&&<Person x={1.35} z={.80} i={i+6} detail={false} ambient talking speaking={i===0&&speaker===1} mouth={.65} rotation={-Math.PI/2}/>}
 </group>)}</group>}
