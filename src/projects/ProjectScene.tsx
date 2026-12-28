import {useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {RoundedBox} from '@react-three/drei';
import * as THREE from 'three';
import {SiteMaterials,useSurface,useBlockMaterial,Water,Rain,GroundCover,Contact} from './realism';
import {Car} from './vehicles';
import {TownGardens,ConstructionDust,PlazaLife} from './GameTown';
import {townColor} from './gameWorld';
import {TownBuilding} from './townAssets';
import {ConstructionCrew} from './ConstructionCrew';
import {SiteMachine} from './MachineAssets';
import {StreetDetails} from './StreetDetails';
import {CommunityScene} from './communityScene';
import {ParkingLife,BridgeLife} from './communityActors';
import {FlowingRiver} from './riverFlow';
import {BridgeFailureScene} from './bridgeFailureScene';
import {BridgeConstructionSite,CargoTruck} from './bridgeConstruction';
import {bridgeLoadScenario,bridgeDamageFrame,bridgeActorPose,bridgeWaterAt,bridgeBank,bridgeUses,type LoadCase,type CustomBridgeLoad} from './simulation';
import {communityVehiclePosition,communityVehicleLights} from './community';
import {SiteDetail} from './siteDetail';
import {Person} from './people';
import {Label} from '../vr/PhoneViewer';
import {eased,guides,instruments,reading,reveal,type SurveySession} from './fieldwork';
import type {Mission} from './simulation';
import type {SceneWeather} from './constructionSequence';
import {CompletionScene,CommunityExtras} from './WorldLife';
import {Logistics} from './Logistics';
import type {ResidentId} from './livingWorld';
import {EnvironmentDetails} from './EnvironmentDetails';
import {bridgeMetrics,evaluateBridge,evaluateParking,isParking,parkingMetrics,parkingSlots,vehiclePosition,type Design,type Progress} from './simulation';
type Vec=[number,number,number];
function Block({p,s,c,rotation=0}:{p:Vec;s:Vec;c:string;rotation?:number}){const {geometry,material}=useBlockMaterial(c,s);return <mesh position={p} rotation={[0,rotation,0]} scale={s} geometry={geometry} material={material} dispose={null}/>}
function Line({a,b,th=.11,c='#e8e5d5'}:{a:Vec;b:Vec;th?:number;c?:string}){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz);if(!l)return null;return <mesh position={[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]} rotation={[0,Math.atan2(dx,dz),-Math.asin(dy/l)]}><boxGeometry args={[th,th,l]}/><meshStandardMaterial color={c}/></mesh>}
function Beam({a,b,c='#49606b',th=.18}:{a:Vec;b:Vec;c?:string;th?:number}){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz);return <mesh position={[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]} rotation={[0,0,Math.atan2(dy,dx)]}><boxGeometry args={[l,th,th]}/><meshStandardMaterial color={c}/></mesh>}
function House({x,z,w=9,h=3,d=4,color='#dfc396'}:{x:number;z:number;w?:number;h?:number;d?:number;color?:string}){return <TownBuilding spec={{x,z,w,h,d,color,roof:x%3===0?'#397eb1':'#d66a42',kind:w>15?'school':'home',roofStyle:w>15?'gable':Math.abs(x)%3===1?'hip':'gable'}}/>}
function Tree({x,z,scale=1}:{x:number;z:number;scale?:number}){return <group position={[x,0,z]} scale={scale}><mesh position={[0,1.3,0]}><cylinderGeometry args={[.12,.24,2.6,7]}/><meshStandardMaterial color="#84624e"/></mesh><mesh position={[0,3.15,0]}><icosahedronGeometry args={[1.55,2]}/><meshStandardMaterial color="#46a34b" roughness={1}/></mesh><mesh position={[.8,2.75,.25]}><icosahedronGeometry args={[1.05,1]}/><meshStandardMaterial color="#83c94a" roughness={1}/></mesh>{[-1,1].map((sign,i)=><mesh key={sign} position={[sign*.85,3.45,sign*.7]} scale={[1.1,.85,1.1]}><icosahedronGeometry args={[.94,1]}/><meshStandardMaterial color={i?'#4ba33f':'#6cc04c'} roughness={1}/></mesh>)}</group>}
function FieldTool({mission,survey,onAim}:{mission:Mission;survey:SurveySession;onAim:(t:'start'|'end')=>void}){
 const m=instruments[mission][survey.index],a=m.start,b=m.end;const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),len=v.length();const center=new THREE.Vector3(...a).addScaledVector(v,.5),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().normalize());
 return <group>{[a,b].map((pt,i)=><group key={i} position={pt} onClick={e=>{e.stopPropagation();onAim(i===0?'start':'end')}}><mesh position={[0,.18,0]}><sphereGeometry args={[.22,12,8]}/><meshStandardMaterial emissive={survey.step>i?'#30be89':'#f5b83b'} emissiveIntensity={.45} color={survey.step>i?'#39ae74':'#efae35'}/></mesh><mesh position={[0,-.12,0]}><cylinderGeometry args={[.06,.11,.45,8]}/><meshStandardMaterial color="#e7d4a4"/></mesh><group position={[0,.65,0]}><Label text={i===0?'A · '+m.startLabel:'B · '+m.endLabel} size={[2.8,.55]} bg="#173f48"/></group></group>)}
 {survey.step>=1&&mission==='parking'&&<group position={[a[0],a[1]+.08,a[2]]}><RoundedBox args={[.46,.34,.25]} radius={.055} smoothness={2}><meshStandardMaterial color="#e9b23c"/></RoundedBox><Block p={[0,.18,0]} s={[.25,.05,.2]} c="#263943"/></group>}
 {survey.step>=1&&mission==='bridge'&&survey.index===0&&<group position={[a[0]-.35,.35,a[2]]}>{[-1,0,1].map((side,i)=><mesh key={i} position={[side*.13,.2,i===1?-.12:.1]} rotation={[i===1?.22:-.16,0,side*.24]}><cylinderGeometry args={[.034,.034,.68,7]}/><meshStandardMaterial color="#445962"/></mesh>)}<RoundedBox position={[0,.62,0]} args={[.35,.24,.25]} radius={.04} smoothness={1}><meshStandardMaterial color="#d8a63c"/></RoundedBox><mesh position={[.19,.62,0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.065,.065,.08,10]}/><meshStandardMaterial color="#325d6a"/></mesh></group>}
 {survey.step>=2&&<mesh position={center} quaternion={q}><cylinderGeometry args={[.045,.045,len,8]}/><meshBasicMaterial color="#ffc83f"/></mesh>}
 {survey.step===3&&<group position={[center.x,center.y+.8,center.z]}><Label text={reading(m).toFixed(2)+' m'} size={[2.5,.65]} bg="#17483b" color="#d6ffcb"/></group>}
 {mission==='bridge'&&survey.index===1&&<group position={[a[0]+.25,1,a[2]]}><Block p={[0,0,0]} s={[.14,2.1,.1]} c="#f1e8c7"/>{Array.from({length:11},(_,i)=><Block key={i} p={[0,-1+i*.2,.06]} s={[i%5===0?.24:.12,.025,.025]} c="#35393b"/>)}</group>}
 </group>
}
function Guide({mission,index,speaking,mouth=0}:{mission:Mission;index:number;speaking:boolean;mouth?:number}){const parking=mission==='parking',person=guides[mission][index];const x=parking?-16+index*3:-9.5+index*1.7,z=parking?9.5:2.5;
 return <group><Person x={x} z={z} y={parking?.1:.35} i={parking?index+1:index+5} female={index===0} worker={!parking&&index===1} talking speaking={speaking} mouth={mouth} rotation={parking?.3:-.6}/><group position={[x,parking?2.15:2.5,z]}><Label text={person.name+' · '+person.role} size={[3.8,.62]} bg={speaking?'#08785e':'#214d57'}/></group></group>}
function ActiveCrew({mission,step,progress}:{mission:Mission;step:number;progress:number}){if(progress>=1)return null;const parking=mission==='parking';return <group>{[0,1].map(i=><Person key={i} i={i} x={parking?-16+progress*31+i*1.5:-7+progress*13+i} y={parking?.08:.36} z={parking?step===3?-10:2+i*.9:2.7+i*.9} worker rotation={Math.PI/2}/>)}
 <group position={[parking?-15+progress*30:-6+progress*12,parking?.7:1,parking?3:3.5]}><Block p={[0,0,0]} s={parking?[1.5,.9,1.3]:[1.1,.8,1.1]} c="#d6a63a"/><Block p={[0,.65,0]} s={[.8,.5,.7]} c="#344c55"/>{[-1,1].map(side=><mesh key={side} position={[side*.6,-.42,0]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.38,.38,.23,10]}/><meshStandardMaterial color="#303738"/></mesh>)}</group></group>}
function WalkingVisitor({x,z,y=0,distance=2,i=0}:{x:number;z:number;y?:number;distance?:number;i?:number}){const ref=useRef<THREE.Group>(null);useFrame(({clock})=>{if(!ref.current)return;const t=clock.elapsedTime*.42+i*1.3;ref.current.position.set(x+Math.sin(t)*distance,y,z);const desired=Math.cos(t)>=0?Math.PI/2:-Math.PI/2;ref.current.rotation.y+=Math.atan2(Math.sin(desired-ref.current.rotation.y),Math.cos(desired-ref.current.rotation.y))*.075});return <group ref={ref}><Person x={0} z={0} i={i} ambient activity={time=>{const v=Math.cos(time*.42+i*1.3);return {moving:Math.abs(v)>.06,speed:Math.max(.35,distance*.42),motion:Math.abs(v)}}}/></group>}
type SceneProps={resident?:ResidentId;residentSpeaking?:boolean;residentMouth?:number;onResident?:(id:ResidentId)=>void;weather?:SceneWeather;completion?:boolean;p:Progress;time:number;loadCase?:LoadCase;customLoad?:CustomBridgeLoad;buildStep?:number;progress?:number;survey?:SurveySession|null;mission?:Mission;guide?:number;speaking?:boolean;mouth?:number;communitySpeaker?:number;communityTimeline?:number;onAim?:(target:'start'|'end')=>void};
export function ProjectScene(props:SceneProps){return <SiteMaterials weather={props.weather}><Scene {...props}/></SiteMaterials>}
function Scene({p,time,weather='day',completion=false,resident,residentSpeaking,residentMouth,onResident,loadCase='normal',customLoad,buildStep=4,progress=1,survey,mission='parking',guide=0,speaking=false,mouth=0,communitySpeaker=-1,communityTimeline,onAim=()=>{}}:SceneProps){
 const d=p.design,plot=isParking(d),showPlan=p.stage>=2,part=(n:number)=>p.stage!==4||buildStep>=n,run=p.built&&p.stage>=5;
 const factor=(step:number,i=0,count=1)=>p.stage===4&&buildStep===step?Math.max(.001,eased(reveal(progress,i,count))):1;
 const parking=useMemo(()=>isParking(d)?evaluateParking(d):null,[d]);
 const bridge=useMemo(()=>!isParking(d)?bridgeLoadScenario(d,loadCase,customLoad):null,[d,loadCase,customLoad]);
 if(plot){const m=parkingMetrics(d),slots=parkingSlots(d);return <group scale={.35}>
 <SiteDetail mission="parking" weather={weather}/><Rain active={weather==="rain"}/><CommunityExtras mission="parking" active={resident} speaking={residentSpeaking} mouth={residentMouth} communitySpeaker={communitySpeaker} onResident={onResident}/><EnvironmentDetails mission="parking" weather={weather}/>{completion&&<CompletionScene mission="parking"/>}<TownGardens mission="parking"/><StreetDetails mission="parking"/><PlazaLife mission="parking"/><CommunityScene/><ParkingLife timeline={communityTimeline} speaker={communitySpeaker}/>
 <Block p={[0,-.045,0]} s={[40,.14,25]} c={showPlan&&part(1)&&factor(1)>=1?'#59636a':'#b59a76'}/>{p.stage===4&&buildStep===1&&progress<1&&<Block p={[-20+20*progress,.03,0]} s={[Math.max(.04,40*progress),.10,25]} c="#59636a"/>}
 <Block p={[0,-.02,15.3]} s={[57,.16,5]} c="#41494e"/>
 <Block p={[0,.04,15.3]} s={[55,.022,.13]} c="#e6c979"/>
 {[-1,1].map(side=><Block key={side} p={[side*10.75,.12,12.7]} s={[18.5,.25,.35]} c="#d8bd8f"/>)}<Block p={[0,.12,-12.7]} s={[40,.25,.35]} c="#d8bd8f"/>

 {Array.from({length:7},(_,i)=><Block key={i} p={[-11+i*.9,.15,12.3]} s={[.42,.026,2.3]} c="#f7f3e5"/>)}
 <group position={[-11,1.8,11.9]}><Label text="SCHOOL ZONE • SLOW" size={[3.4,.68]} bg="#f5c351" color="#26374b"/><Block p={[0,-.7,-.05]} s={[.12,1.5,.12]} c="#6d7575"/></group>
 <House x={4} z={-18} w={22} h={4} d={6}/><House x={-19} z={-18} w={9} h={3.5} d={5} color="#e7d7b4"/>
 {[-29,-24,24,29].map((x,i)=><Tree key={i} x={x} z={i%2===0?-18:11} scale={.8}/>)}
 {[-18,0,18].map(x=><group key={x} position={[x,.15,-13.5]}><Block p={[0,2,0]} s={[.12,4,.12]} c="#73818a"/><Block p={[0,4,.35]} s={[.8,.14,.5]} c="#d9dfe2"/></group>)}
 <group position={[4,3,-14.85]}><Label text="MEZZO COMMUNITY SCHOOL" size={[11,1.05]} bg="#234a61"/></group>
 {showPlan?<>{part(3)&&<Block p={[-20+20*factor(3),.09,-12.5+d.walkway/2]} s={[40*factor(3),.14,d.walkway]} c="#d8bd8f"/>}{part(1)&&<Block p={[-20+20*factor(1),.04,0]} s={[40*factor(1),.03,d.aisle]} c="#424b52"/>}
 {part(2)&&slots.map((s,i)=><group key={i} scale={[1,1,factor(2,i,slots.length)]} position={[s.x,.13,s.z]} rotation={[0,s.angle*Math.PI/180,0]}><Block p={[0,0,0]} s={[s.width-.12,.035,4.8]} c={s.accessible?'#3278ad':'#687178'}/>{[-1,1].map(sign=><Block key={sign} p={[sign*(s.width-.08)/2,.035,0]} s={[.085,.035,5]} c="#f4efdc"/>)}</group>)}
 {Array.from({length:8},(_,i)=><Block key={i} p={[-17+i*5,.13,0]} s={[2.2,.025,.1]} c="#e9d77c"/>)}
 {d.gate&&part(4)&&<group scale={[1,Math.max(.001,factor(4)),1]}><Block p={[-20,.55,4.2]} s={[.6,1.1,.5]} c="#e6ad39"/><Block p={[-20,1.75,4.2]} s={[.14,2.35,.14]} c="#e3e5df"/><group position={[-16,2.4,3.7]}><Label text={'AVAILABLE '+Math.max(0,m.capacity-(run?(parking?.events.filter(e=>e.slot&&time>=e.end&&(e.leaveEnd===undefined||time<e.leaveEnd)).length??0):0))} size={[4,1]} bg="#184637"/></group></group>}
 {run&&parking?.events.map(e=>{const v=communityVehiclePosition(e,time,d);return v?<Car key={e.id} x={v.x} z={v.z} angle={v.rotation} i={e.id} {...communityVehicleLights(e,time)}/>:null})}
 {part(3)&&d.walkway>=1.5&&[0,1,2].map(i=><WalkingVisitor key={i} x={-14+i*5} z={-12.5+d.walkway/2} y={.12} i={i}/>)}
 </>:<>{[[-9,1,43],[-6,-1,95],[-2,3,-15],[6,-2,67],[9,4,90],[14,-4,0],[-14,6,20]].map(([x,z,a],i)=><Car key={i} x={x} z={z} angle={a} i={i}/>)}{[0,1,2].map(i=><Person key={i} x={-3+i*2.5} z={5-i*1.5} i={i}/>)}</>}

 {p.stage<5&&<Guide mission='parking' index={guide} speaking={speaking} mouth={mouth}/>} {p.stage===4&&progress<1&&<><SiteMachine step={buildStep} progress={progress}/><ConstructionCrew mission="parking" step={buildStep} progress={progress}/><Logistics mission="parking" step={buildStep} progress={progress}/><ConstructionDust mission='parking' progress={progress} active={buildStep===1}/></>} {survey&&<FieldTool mission='parking' survey={survey} onAim={onAim}/>}
 {p.stage===1&&p.surveyed&&<><Line a={[-20,.2,12.5]} b={[20,.2,12.5]} c="#f8d575" th={.15}/><Line a={[20,.2,-12.5]} b={[20,.2,12.5]} c="#f8d575" th={.15}/><group position={[0,1.2,12.5]}><Label text="40 m" size={[4,1]} bg="#a36c24"/></group><group position={[20,1.2,0]} rotation={[0,-Math.PI/2,0]}><Label text="25 m" size={[4,1]} bg="#a36c24"/></group></>}
 </group>}
 const dm=bridgeMetrics(d),water=run?bridgeWaterAt(time,bridge!.duration):.5,flood=water>1.05,frame=bridgeDamageFrame(d,bridge!,run?time:0);const deckColor=(d.purpose??'pedestrian')==='pedestrian'?'#99734e':'#737b7c';
 return <group scale={.52}>
 <group position={[0,2,0]}><SiteDetail mission="bridge" storm={flood} weather={weather}/><BridgeLife speaker={communitySpeaker}/></group><Block p={[0,-1.04,0]} s={[76,1.8,54]} c="#b49b75"/>
 {[-1,1].map(sign=><group key={sign}><Block p={[sign*7,.12,0]} s={[2,1.26,54]} c="#a69972"/><Block p={[sign*23,1.02,0]} s={[30,2.66,54]} c="#83a269"/><group position={[0,bridgeBank,0]}>
 <Block p={[sign*25,.045,0]} s={[26,.09,Math.max(5.4,d.width)]} c="#535b5c"/><Block p={[sign*(Math.max(8,d.length/2)+2.1),.035,0]} s={[4.2,.07,Math.max(2.5,d.width)]} c="#747c7b"/>
 <House x={sign*13} z={-13} w={6} h={3} d={4}/><House x={sign*19} z={14} w={6} h={3} d={4} color="#d9b786"/><House x={sign*31} z={15} w={7} h={3.1} d={5} color="#d6c1a0"/>
 <House x={sign*30} z={-15} w={7} h={3} d={5} color="#c6b397"/><Tree x={sign*10} z={20}/><Tree x={sign*19} z={-20} scale={.85}/><Tree x={sign*35} z={19} scale={.8}/>
 </group></group>)}
 {[-1,1].flatMap(side=>Array.from({length:22},(_,i)=><mesh key={side+':'+i} position={[side*(6.05+Math.sin(i)*.22),.28,-25+i*2.4]} rotation={[.2,i,0]}><dodecahedronGeometry args={[.42+(i%3)*.12,0]}/><meshStandardMaterial color={i%2?'#8f9386':'#a59a82'} roughness={1}/></mesh>))}
 <CommunityExtras mission="bridge" active={resident} speaking={residentSpeaking} mouth={residentMouth} communitySpeaker={communitySpeaker} onResident={onResident}/><EnvironmentDetails mission="bridge" weather={weather}/>{completion&&<CompletionScene mission="bridge"/>}<TownGardens mission="bridge"/><StreetDetails mission="bridge"/><PlazaLife mission="bridge"/><FlowingRiver flood={flood} water={water} weather={weather}/><Rain active={flood||weather==="rain"}/><group position={[0,2,0]}><GroundCover bridge/></group>
 {p.stage===4&&progress<1&&<><ConstructionCrew mission="bridge" step={buildStep} progress={progress}/><Logistics mission="bridge" step={buildStep} progress={progress}/></>}<ConstructionDust mission="bridge" progress={progress} active={p.stage===4&&buildStep===1&&progress<1}/><group position={[0,2,0]}><BridgeConstructionSite stage={p.stage} built={p.built} step={buildStep} progress={progress} d={d}/></group>

 {p.built&&[-1,1].map(side=><group key={side} position={[side*(d.length/2+4.4),bridgeBank,0]}>{[-1,1].map(z=><Block key={z} p={[0,.43,z*(d.width/2+.28)]} s={[.22,.86,.23]} c="#dbb34c"/>)}<group position={[0,1.45,side===1?-2.0:2.0]}><Label text={bridgeUses[d.purpose??'pedestrian'].label.toUpperCase()} size={[3.1,.6]} bg="#684d32"/></group></group>)}
 {p.stage<2?<>{[-1,1].flatMap(sign=>[0,1,2].map(i=><WalkingVisitor key={sign+':'+i} x={sign*(9+i*1.1)} y={bridgeBank} z={i*.9} distance={.7} i={i}/>))}</>:<>
 {part(1)&&[-1,1].map((sign,i)=><Block key={sign} p={[sign*(d.length/2-.5),d.height*factor(1,i,2)/2,0]} s={[1,d.height*factor(1,i,2),d.width+.4]} c="#9c9e9d"/>)}
 {part(1)&&d.pier&&<Block p={[0,d.height*factor(1)/2,0]} s={[.85,d.height*factor(1),d.width*.8]} c="#b0aaa0"/>}
 {!run&&part(2)&&Array.from({length:dm.planks},(_,i)=>{const x=-d.length/2+.25+i*.5;return <group key={i} position={[x,d.height+(1-factor(2,i,dm.planks))*3,0]}><Block p={[0,0,0]} s={[.48*factor(2,i,dm.planks),.22*factor(2,i,dm.planks),d.width*factor(2,i,dm.planks)]} c={p.built?deckColor:'#b3a28a'}/></group>})}
 {!run&&part(3)&&[-1,1].map(side=><group key={side} position={[0,(1-factor(3))*3,0]} scale={[1,Math.max(.001,factor(3)),1]}>{d.type==='beam'&&<Block p={[0,d.height-.25,side*d.width*.34]} s={[d.length,.28,.2]} c="#596c72"/>}{d.type==='truss'&&Array.from({length:8},(_,i)=>{const x=-d.length/2+i*d.length/8;return <group key={i}><Beam a={[x,d.height,side*d.width/2]} b={[x+d.length/8,d.height+1.35,side*d.width/2]}/><Beam a={[x+d.length/8,d.height+1.35,side*d.width/2]} b={[x+d.length/8,d.height,side*d.width/2]}/></group>})}{d.type==='arch'&&Array.from({length:12},(_,i)=>{const pt=(j:number):Vec=>[-d.length/2+j*d.length/12,d.height-1.2+1.35*Math.sin(Math.PI*j/12),side*d.width/2];return <Beam key={i} a={pt(i)} b={pt(i+1)} th={.3}/>})}{d.rails&&<><Block p={[0,d.height+1,side*d.width/2]} s={[d.length,.12,.1]} c="#596c72"/>{Array.from({length:Math.ceil(d.length/2)+1},(_,i)=><Block key={i} p={[-d.length/2+Math.min(d.length,i*2),d.height+.5,side*d.width/2]} s={[.12,1,.12]} c="#596c72"/>)}</>}</group>)}
 {part(4)&&d.ramp&&[-1,1].map(side=><mesh key={side} scale={[Math.max(.001,factor(4)),1,1]} position={[side*(d.length/2+2),(bridgeBank+d.height+.11)/2,0]} rotation={[0,0,-side*Math.atan2(d.height+.11-bridgeBank,4)]}><boxGeometry args={[Math.hypot(4,d.height+.11-bridgeBank),.17,d.width]}/><meshStandardMaterial color="#a8a39b"/></mesh>)}
 {!run&&part(2)&&d.purpose==='mixed'&&<Block p={[0,d.height+.145,d.width/2-1.65]} s={[d.length,.034,.10]} c="#efdb8b"/>}
 {!run&&part(3)&&d.strength&&d.strength!=='standard'&&[-1,1].map(side=><Block key={side} p={[0,d.height-.35,side*d.width*.32]} s={[d.length,.45,d.strength==='heavy'?.52:.3]} c="#4a5d63"/>)}
 {run&&<BridgeFailureScene d={d} frame={frame} water={water}/>}
 {run&&bridge!.events.map(e=>{const v=bridgeActorPose(d,bridge!,e,time,frame);if(!v)return null;return e.kind==='person'?<Person key={e.id} x={v.x} y={v.y} z={v.z} i={e.id} moving={v.moving} detail={false} ambient phase={time} rotation={Math.PI/2}/>:<group key={e.id} position={[v.x,v.y,v.z]} rotation={[0,0,v.tilt]}><group rotation={[0,Math.PI/2,0]}>{e.kind==='car'?<Car x={0} z={0} i={e.id} braking={!v.moving}/>:<CargoTruck/>}</group></group>})}
 {run&&frame.failed&&<group position={[frame.hinge,d.height+3.2,0]}><Label text={frame.phase.toUpperCase()} size={[7.2,.9]} bg="#a32922"/></group>}

 </>}
 {p.stage<5&&<group position={[0,2,0]}><Guide mission='bridge' index={guide} speaking={speaking} mouth={mouth}/></group>} {survey&&<FieldTool mission='bridge' survey={survey} onAim={onAim}/>}
 <group position={[6.5,0,-4]}><Block p={[0,1.35,0]} s={[.12,2.7,.12]} c="#eee5cb"/>{[.5,1,1.5,2,2.35].map(y=><Block key={y} p={[0,y,.09]} s={[.4,.045,.045]} c={y===2?'#b13a2f':'#354b50'}/>)}<group position={[0,3.0,0]}><Label text={'WATER '+water.toFixed(2)+' m'} size={[3.8,.65]} bg="#345e70"/></group></group>
 {p.stage===1&&p.surveyed&&<><Line a={[-6,1,3.4]} b={[6,1,3.4]} th={.12} c="#f6da66"/><group position={[0,2.2,3.4]}><Label text="12 m river width" size={[6,1.1]} bg="#a16a25"/></group><Block p={[5.8,1.25,4.4]} s={[.1,2.5,.1]} c="#e6d7a5"/><group position={[5.8,2.5,4.4]}><Label text="2 m flood mark" size={[4,1]} bg="#345e70"/></group></>}
 </group>
}
