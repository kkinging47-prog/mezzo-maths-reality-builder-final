import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Component, useEffect, useMemo, useRef, useState, type ReactNode, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { clampEyeSpacing, dwellReady, orientationQuaternion, screenAngle, validOrientation, type OrientationSample } from './phoneVR';
import './phone-viewer.css';
import {QualityContext,visualQuality,qualityDecision} from './visualQuality';

export type ViewerAction = { id:string; label:string; run:()=>void; disabled?:boolean };
type Mode = 'normal'|'motion'|'stereo';
type Settings = { eyeSpacing:number; fov:number; distortion:number; quality:number; dwell:number };
type Input = { sample:OrientationSample|null; center:number; confirm:number };
const defaultSettings:Settings = {eyeSpacing:.064,fov:68,distortion:0,quality:.75,dwell:1.25};
function loadSettings():Settings{try{const x=JSON.parse(localStorage.getItem('mezzo-vr-calibration-v2')||'{}');return {eyeSpacing:typeof x.eyeSpacing==='number'?clampEyeSpacing(x.eyeSpacing):defaultSettings.eyeSpacing,fov:[50,85].includes(x.fov)?x.fov:Math.max(50,Math.min(85,Number(x.fov)||68)),distortion:Math.max(-.15,Math.min(.25,Number(x.distortion)||0)),quality:[.5,.75,1].includes(x.quality)?x.quality:.75,dwell:[1,1.25,1.75,2].includes(x.dwell)?x.dwell:1.25}}catch{return defaultSettings}}
export function Label({ text, size, color='#ffffff', bg='#193149' }: {text:string;size:[number,number];color?:string;bg?:string}) {
  const map=useMemo(()=>{
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=Math.max(64,Math.round(512*size[1]/size[0]));
    const ctx=canvas.getContext('2d')!;ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
    const words=text.split(/\s+/);let font=24;let lines:string[]=[];
    do {ctx.font='600 '+font+'px Arial';lines=[];let line='';for(const w of words){const next=line?line+' '+w:w;if(ctx.measureText(next).width>472&&line){lines.push(line);line=w}else line=next}if(line)lines.push(line);if(lines.length*font*1.14<=canvas.height-11)break;font-=1;}while(font>9);
    lines.forEach((l,i)=>ctx.fillText(l,256,canvas.height/2+(i-(lines.length-1)/2)*font*1.14,480));
    const t=new THREE.CanvasTexture(canvas); t.colorSpace=THREE.SRGBColorSpace;return t;
  },[text,size[0],size[1],color,bg]);
  useEffect(()=>()=>map.dispose(),[map]);
  return <mesh><planeGeometry args={size}/><meshBasicMaterial map={map} toneMapped={false} /></mesh>
}
function Board({actions,title,detail,base,mode,input,offset=0,dwell=1.25}:{dwell?:number;offset?:number;actions:ViewerAction[];title:string;detail:string;base:THREE.Quaternion;mode:Mode;input:MutableRefObject<Input>}) {
  const group=useRef<THREE.Group>(null);const marker=useRef<THREE.Mesh>(null);const {camera}=useThree();
  const current=useRef('');const held=useRef(0);const fired=useRef(false);const lastConfirm=useRef(0);
  const ray=useMemo(()=>new THREE.Raycaster(),[]);
  const [hover,setHover]=useState('');
  const [page,setPage]=useState(0);
  const pageSize=6;const pageCount=Math.max(1,Math.ceil(actions.length/pageSize));const actualPage=Math.min(page,pageCount-1);
  let visible=actions.slice(actualPage*pageSize,actualPage*pageSize+pageSize);
  if(pageCount>1)visible=[...visible,{id:'board-page',label:'More controls ('+(actualPage+1)+'/'+pageCount+')',run:()=>setPage((actualPage+1)%pageCount)}];
  const rows=Math.ceil(visible.length/2);
  useEffect(()=>{current.current='';held.current=0;fired.current=false;setHover('')},[actualPage]);
  useFrame((_,delta)=>{
    if(!group.current)return;
    // Fixed at the starting view: turn your head to aim at the board. The crosshair stays centred.
    if(mode==='normal') {group.current.quaternion.copy(camera.quaternion);group.current.position.copy(camera.position).add(new THREE.Vector3(0,0,-3.7).applyQuaternion(camera.quaternion));}
    else {group.current.quaternion.copy(base);group.current.position.copy(camera.position).add(new THREE.Vector3(offset,0,-3.7).applyQuaternion(base));}
    if(marker.current) {marker.current.position.copy(camera.position).add(new THREE.Vector3(0,0,-1.5).applyQuaternion(camera.quaternion));marker.current.quaternion.copy(camera.quaternion);}
    group.current.updateMatrixWorld(true);
    ray.setFromCamera(new THREE.Vector2(0,0),camera as THREE.PerspectiveCamera);
    const id=ray.intersectObject(group.current,true).map(i=>i.object.parent?.userData?.actionId).find(Boolean)??'';
    if(id!==current.current){current.current=id;held.current=0;fired.current=false;setHover(id)}
    const action=visible.find(a=>a.id===id&&!a.disabled);
    if(action&&mode!=='normal'&&input.current.sample){held.current+=Math.min(delta,.1);if(!fired.current&&dwellReady(held.current*1.25/dwell)){fired.current=true;action.run()}}
    if(input.current.confirm!==lastConfirm.current){lastConfirm.current=input.current.confirm;if(action&&!fired.current){fired.current=true;action.run()}}
    if(marker.current) {const mat=marker.current.material as THREE.MeshBasicMaterial;mat.color.set(action ? (fired.current?'#34d399':'#facc15'):'#ffffff');marker.current.scale.setScalar(action?1+Math.min(held.current/dwell,1)*.5:1)}
  });
  return <>
    <group ref={group}>
      <group position={[0,1.02,0]}><Label text={title} size={[2.65,.30]} bg="#0a2745"/></group>
      <group position={[0,.6,0]}><Label text={detail} size={[2.65,.48]} bg="#123b52"/></group>
      {visible.map((a,i)=><group key={a.id} position={[(i%2===0?-.69:.69),.16-Math.floor(i/2)*.31,0]} userData={{actionId:a.id}} onClick={e=>{e.stopPropagation();if(!a.disabled&&mode==='normal')a.run()}}>
        <Label text={a.label} size={[1.31,.27]} bg={a.disabled?'#49525c':hover===a.id?'#126b55':'#205680'} color={a.disabled?'#b9c0c9':'#fff'}/>
        <mesh visible={false} userData={{ignore:true}}><planeGeometry args={[1.31,.27]}/><meshBasicMaterial /></mesh>
      </group>)}
      <group position={[0,.06-rows*.31,0]}><Label text={mode==='normal'?'Click a control • drag to explore':'Look at a control for '+dwell+'s • recenter if needed'} size={[2.65,.24]} bg="#0a2745"/></group>
    </group>
    {mode!=='normal'&&<mesh ref={marker} renderOrder={999}><ringGeometry args={[.009,.014,24]}/><meshBasicMaterial color="white" depthTest={false} depthWrite={false}/></mesh>}
  </>;
}
function CameraRig({mode,settings,input,base,target,position,walk=false,cinematic=false}:{mode:Mode;settings:Settings;input:MutableRefObject<Input>;base:THREE.Quaternion;target:[number,number,number];position:[number,number,number];walk?:boolean;cinematic?:boolean}) {
  const {camera,gl}=useThree(); const initial=useRef<THREE.Quaternion|null>(null);const lastCenter=useRef(-1);const goal=useRef(new THREE.Vector3(...position));const goalQ=useRef(new THREE.Quaternion());const previousWalk=useRef(false);
  useEffect(()=>{goal.current.set(...position);const tmp=new THREE.PerspectiveCamera();tmp.position.set(...position);tmp.lookAt(...target);goalQ.current.copy(tmp.quaternion);if(cinematic||mode!=='normal'||!walk||!previousWalk.current||camera.position.distanceTo(goal.current)>3.5){camera.position.copy(goal.current);camera.quaternion.copy(goalQ.current)}if(cinematic){const forward=new THREE.Vector3(...target).sub(goal.current).normalize();goal.current.addScaledVector(forward,Math.min(1.6,goal.current.distanceTo(new THREE.Vector3(...target))*.16))}base.copy(goalQ.current);initial.current=null;lastCenter.current=-1;previousWalk.current=walk},[camera,mode,target.join(','),position.join(','),walk,cinematic]);
  useEffect(()=>{if(!walk||mode!=='normal'||cinematic)return;const el=gl.domElement;let last:number[]|null=null;const down=(e:PointerEvent)=>{last=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId)};const move=(e:PointerEvent)=>{if(!last)return;const rot=new THREE.Euler().setFromQuaternion(goalQ.current,'YXZ');rot.y-=(e.clientX-last[0])*.004;rot.x=THREE.MathUtils.clamp(rot.x-(e.clientY-last[1])*.004,-1.1,1.1);goalQ.current.setFromEuler(rot);last=[e.clientX,e.clientY]};const up=()=>{last=null};el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);return()=>{el.removeEventListener('pointerdown',down);el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up)}},[gl,walk,mode,cinematic]);
  useFrame((_,dt)=>{
    if(!(camera instanceof THREE.PerspectiveCamera))return;
    if(camera.fov!==settings.fov){camera.fov=settings.fov;camera.updateProjectionMatrix()}
    if(mode==='normal'){if(walk||cinematic){camera.position.lerp(goal.current,1-Math.exp(-dt*(cinematic?.65:4)));camera.quaternion.slerp(goalQ.current,1-Math.exp(-dt*8));camera.updateMatrixWorld()}return}
    const sample=input.current.sample;if(!sample)return;
    const q=orientationQuaternion(sample,screenAngle());
    if(!initial.current||lastCenter.current!==input.current.center){initial.current=q.clone();lastCenter.current=input.current.center}
    camera.quaternion.copy(base).multiply(initial.current.clone().invert()).multiply(q);camera.updateMatrixWorld();
  },-2);
  return null;
}
function EyeRenderer({mode,settings}:{mode:Mode;settings:Settings}) {
  const {gl,scene,camera,size}=useThree();
  const stereo=useMemo(()=>new THREE.StereoCamera(),[]),bufferSize=useMemo(()=>new THREE.Vector2(),[]);
  const resources=useMemo(()=>{
    const left=new THREE.WebGLRenderTarget(1,1),right=new THREE.WebGLRenderTarget(1,1);
    const quadScene=new THREE.Scene();const quadCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    const material=new THREE.ShaderMaterial({uniforms:{left:{value:left.texture},right:{value:right.texture},k:{value:0}},vertexShader:'varying vec2 vUV; void main(){vUV=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D left; uniform sampler2D right; uniform float k; varying vec2 vUV; void main(){bool l=vUV.x<0.5; vec2 uv=vec2(fract(vUV.x*2.),vUV.y);vec2 p=uv*2.-1.;uv=(p*(1.+k*dot(p,p))+1.)/2.;if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){gl_FragColor=vec4(0.,0.,0.,1.);}else{gl_FragColor=l?texture2D(left,uv):texture2D(right,uv);}\n#include <colorspace_fragment>\n}'});
    const geometry=new THREE.PlaneGeometry(2,2);quadScene.add(new THREE.Mesh(geometry,material));return{left,right,quadScene,quadCamera,material,geometry};
  },[]);
  useEffect(()=>()=>{resources.left.dispose();resources.right.dispose();resources.material.dispose();resources.geometry.dispose()},[resources]);
  useEffect(()=>{if(mode!=='stereo'){resources.left.setSize(1,1);resources.right.setSize(1,1);return}const d=gl.getDrawingBufferSize(new THREE.Vector2());resources.left.setSize(Math.max(1,Math.floor(d.x/2)),Math.max(1,Math.floor(d.y)));resources.right.setSize(resources.left.width,resources.left.height)},[size.width,size.height,settings.quality,gl,resources,mode]);
  useFrame(()=>{
    if(mode!=='stereo'||!(camera instanceof THREE.PerspectiveCamera)){gl.render(scene,camera);return}
    gl.getDrawingBufferSize(bufferSize);const w=Math.max(1,Math.floor(bufferSize.x/2)),h=Math.max(1,Math.floor(bufferSize.y));if(resources.left.width!==w||resources.left.height!==h){resources.left.setSize(w,h);resources.right.setSize(w,h)}
    camera.updateMatrixWorld();stereo.eyeSep=clampEyeSpacing(settings.eyeSpacing);stereo.aspect=.5;stereo.update(camera);
    resources.material.uniforms.k.value=settings.distortion;
    gl.setRenderTarget(resources.left);gl.clear();gl.render(scene,stereo.cameraL);
    gl.setRenderTarget(resources.right);gl.clear();gl.render(scene,stereo.cameraR);
    gl.setRenderTarget(null);gl.clear();gl.render(resources.quadScene,resources.quadCamera);
  },1);
  return null;
}
function AdaptiveQuality({active,scale,max,change}:{active:boolean;scale:number;max:number;change:(v:number)=>void}){
 const sum=useRef(0),frames=useRef(0),bad=useRef(0),good=useRef(0);
 useEffect(()=>{sum.current=0;frames.current=0;bad.current=0;good.current=0},[active,scale]);
 useFrame((_,delta)=>{if(!active||document.hidden||!Number.isFinite(delta)||delta<=0)return;sum.current+=Math.min(.5,delta);frames.current++;if(sum.current<2.5)return;const fps=frames.current/sum.current;sum.current=0;frames.current=0;
 const next=qualityDecision(fps,scale,max,bad.current,good.current);bad.current=next.bad;good.current=next.good;if(next.scale!==scale)change(next.scale);
 });
 return null
}
class CanvasGuard extends Component<{children:ReactNode;resetKey:string;fallbackImage?:string;onFailure?:()=>void},{failed:boolean}> {
  state={failed:false};static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(){this.props.onFailure?.()}
  componentDidUpdate(prev:{resetKey:string;fallbackImage?:string}){if(prev.resetKey!==this.props.resetKey&&this.state.failed)this.setState({failed:false})}
  render(){return this.state.failed?<div role="alert" className="phone-vr-error">{this.props.fallbackImage?<><img src={this.props.fallbackImage} alt="Fictional mission reference illustration"/><span>Reference image · 3D graphics unavailable</span></>:<>3D graphics unavailable. Select Site plan to keep learning, or try a WebGL-capable phone.</>}</div>:this.props.children}
}
export function PhoneViewer({title,detail,actions,children,position=[0,3,8],target=[0,1,0],boardOffset=0,maxDistance=18,immersive=false,walk=false,cinematic=false,compact=false,fallbackImage,gameOverview=false,overviewFov=39,groundPosition,groundTarget,onGraphicsFailure,lighting}:{onGraphicsFailure?:()=>void;lighting?:{sky:string;ground:string;light:string;fill:number;sun:number};gameOverview?:boolean;overviewFov?:number;groundPosition?:[number,number,number];groundTarget?:[number,number,number];compact?:boolean;cinematic?:boolean;fallbackImage?:string;walk?:boolean;immersive?:boolean;maxDistance?:number;boardOffset?:number;title:string;detail:string;actions?:ViewerAction[];children:ReactNode;position?:[number,number,number];target?:[number,number,number]}) {
  const [mode,setMode]=useState<Mode>('normal');const [sceneFull,setSceneFull]=useState(false);const [settings,setSettings]=useState(loadSettings);
  const [sensor,setSensor]=useState('Not checked');const [controller,setController]=useState('No gamepad detected');const [wide,setWide]=useState(window.innerWidth>window.innerHeight);
  const [prepared,setPrepared]=useState(false);const [renderScale,setRenderScale]=useState(settings.quality),[adaptive,setAdaptive]=useState(true);
  const scaleCap=mode==='stereo'?Math.min(settings.quality,.75):settings.quality;useEffect(()=>setRenderScale(scaleCap),[scaleCap,mode,adaptive]);
  useEffect(()=>{try{localStorage.setItem('mezzo-vr-calibration-v2',JSON.stringify(settings))}catch{}},[settings]);
  const input=useRef<Input>({sample:null,center:0,confirm:0});const frame=useRef<HTMLDivElement>(null);const base=useMemo(()=>new THREE.Quaternion(),[]);
  const modeRef=useRef(mode);modeRef.current=mode;
 useEffect(()=>{if(cinematic){setMode('normal');setSceneFull(false)}},[cinematic]);
  const exit=()=>{setSceneFull(false);setMode('normal');if(document.fullscreenElement===frame.current)void document.exitFullscreen().catch(()=>{});};
  useEffect(()=>{
    let detected=false;const orient=(e:DeviceOrientationEvent)=>{if(validOrientation(e)){input.current.sample=e;if(!detected){detected=true;setSensor('Motion data detected')}}};
    const resize=()=>setWide(window.innerWidth>window.innerHeight);
    const rotate=()=>{input.current.center++;resize()};
    const fullscreen=()=>{if(!document.fullscreenElement){setSceneFull(false);if(modeRef.current==='stereo')setMode('normal')}};
    const key=(e:KeyboardEvent)=>{if(e.repeat)return;if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement)return;if(e.key==='Escape'){setSceneFull(false);if(modeRef.current==='normal')return}if(modeRef.current==='normal')return;if(e.key==='Escape'){exit();return}if(e.key.toLowerCase()==='r'){input.current.center++;return}if(e.key==='Enter'||e.key===' '){e.preventDefault();input.current.confirm++}};
    const visibility=()=>{if(document.hidden)exit()};
    window.addEventListener('deviceorientation',orient);window.addEventListener('resize',resize);screen.orientation?.addEventListener('change',rotate);document.addEventListener('fullscreenchange',fullscreen);document.addEventListener('visibilitychange',visibility);window.addEventListener('keydown',key);
    let raf=0,lastPoll=0,lastController='';const pressed=new Map<number,boolean[]>();const poll=(stamp:number)=>{if(stamp-lastPoll<100){raf=requestAnimationFrame(poll);return}lastPoll=stamp;let pads:Gamepad[]=[];try{pads=Array.from(navigator.getGamepads?.()??[]).filter(Boolean) as Gamepad[]}catch{/* Permission unavailable; gaze and keyboard remain usable. */}const status=pads.length?'Gamepad connected: '+pads[0].id.slice(0,75):'No gamepad detected';if(lastController!==status){lastController=status;setController(status)}const active=new Set<number>();for(const pad of pads){active.add(pad.index);const old=pressed.get(pad.index)??[];const next=pad.buttons.map(b=>b.pressed);if(modeRef.current!=='normal'){if(next[0]&&!old[0])input.current.confirm++;if(next[2]&&!old[2])input.current.center++;if(next[1]&&!old[1])exit()}pressed.set(pad.index,next)}for(const id of pressed.keys())if(!active.has(id))pressed.delete(id);raf=requestAnimationFrame(poll)};raf=requestAnimationFrame(poll);
    return()=>{if(document.fullscreenElement===frame.current)void document.exitFullscreen().catch(()=>{});cancelAnimationFrame(raf);window.removeEventListener('deviceorientation',orient);window.removeEventListener('resize',resize);screen.orientation?.removeEventListener('change',rotate);document.removeEventListener('fullscreenchange',fullscreen);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('keydown',key)};
  },[]);
  async function checkMotion(){
    setSensor('Waiting for sensor data — if nothing changes, use 3D touch.');
    try {const ctor=window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {requestPermission?:()=>Promise<string>};if(!ctor){setSensor('Device orientation unavailable');return false}if(ctor.requestPermission&&await ctor.requestPermission()!=='granted'){setSensor('Motion permission denied');return false}setPrepared(true);return true}catch{setSensor('Motion permission unavailable');return false}
  }
  async function start(next:Mode){if(next==='normal'){exit();return}if(!prepared&&!await checkMotion())return;
    if(!input.current.sample){setSensor('No motion data yet. Move the phone, wait for Motion data detected, then try again.');return}
    if(next==='stereo'&&!wide){setSensor('Rotate the phone to landscape first');return}
    input.current.center++;setMode(next);if(next==='stereo'){try{await frame.current?.requestFullscreen?.()}catch{/* fixed-position fallback */}}
  }
  const toggleScene=()=>{if(sceneFull){setSceneFull(false);if(document.fullscreenElement===frame.current)void document.exitFullscreen().catch(()=>{});return}setSceneFull(true);if(!document.fullscreenElement)void frame.current?.requestFullscreen?.().catch(()=>{})};
  const aerial=gameOverview&&mode==='normal'&&!walk&&!cinematic;const cameraPosition=gameOverview&&mode!=='normal'&&groundPosition?groundPosition:position;const cameraTarget=gameOverview&&mode!=='normal'&&groundTarget?groundTarget:target;const cameraSettings=aerial?{...settings,fov:wide?overviewFov:Math.max(overviewFov,54)}:settings;
  const boardActions=[...(actions??[]),{id:'recenter',label:'Recenter view',run:()=>{input.current.center++}},{id:'exit-vr',label:'Back to questions',run:exit}];
  return <section className={"phone-vr"+(compact?" phone-vr-compact":"")+(cinematic?" phone-vr-cinematic":"")}>
    <div className="phone-vr-heading"><div><span>MEZZO VR · STAGING</span><h3>{title}</h3><p>{detail}</p></div><div className="phone-vr-modes" aria-label="Display mode"><button type="button" aria-pressed={mode==='normal'} onClick={()=>void start('normal')}>3D touch</button><button type="button" aria-pressed={mode==='motion'} onClick={()=>void start('motion')}>360°</button><button type="button" aria-pressed={mode==='stereo'} onClick={()=>void start('stereo')}>Phone VR</button><button type="button" aria-pressed={sceneFull} onClick={toggleScene}>Fullscreen view</button></div></div>
    <details className="phone-vr-setup"><summary>Headset compatibility &amp; calibration</summary><p>Use a seated, supervised session. Start with a phone in landscape and check motion before inserting the phone. If no motion data appears, use 3D touch. This generic viewer is not yet calibrated for the RCT-V10Pro. Confirm that the 3D scene actually renders before entering VR.</p><button type="button" onClick={()=>void checkMotion()}>Check motion sensors</button><p role="status">{sensor} · {controller}</p><div className="phone-vr-settings"><label>Eye separation {Math.round(settings.eyeSpacing*1000)} mm<input type="range" min="45" max="75" step="1" value={settings.eyeSpacing*1000} onChange={e=>setSettings(s=>({...s,eyeSpacing:Number(e.target.value)/1000}))}/></label><label>Field of view {settings.fov}°<input type="range" min="50" max="85" value={settings.fov} onChange={e=>setSettings(s=>({...s,fov:Number(e.target.value)}))}/></label><label>Lens warp (experimental) {settings.distortion.toFixed(2)}<input type="range" min="-.15" max=".25" step=".01" value={settings.distortion} onChange={e=>setSettings(s=>({...s,distortion:Number(e.target.value)}))}/></label><label>Graphics quality<select value={settings.quality} onChange={e=>setSettings(s=>({...s,quality:Number(e.target.value)}))}><option value=".5">Performance (phone VR)</option><option value=".75">Balanced</option><option value="1">Ultra detail</option></select></label><label>Adaptive mobile quality<input type="checkbox" checked={adaptive} onChange={e=>setAdaptive(e.target.checked)}/> {adaptive?'Automatic':'Manual'} · {Math.round(renderScale*100)}% render scale</label><label>Gaze dwell time<select value={settings.dwell} onChange={e=>setSettings(s=>({...s,dwell:Number(e.target.value)}))}>{[1,1.25,1.75,2].map(t=><option key={t} value={t}>{t} s</option>)}</select></label></div><button type="button" onClick={()=>setSettings(defaultSettings)}>Reset calibration</button><p>Calibration is saved on this browser. Gamepad: A / enter confirms, X / R recentres, B / Escape exits. Dwell selection works without a controller.</p></details>
    <div ref={frame} className={'phone-vr-frame '+(mode==='stereo'?'phone-vr-stereo':sceneFull?'phone-vr-expanded':'')} data-viewer-mode={mode}>
      <CanvasGuard resetKey={mode} fallbackImage={cinematic?fallbackImage:undefined} onFailure={onGraphicsFailure}><Canvas dpr={renderScale} camera={{position:cameraPosition,fov:cameraSettings.fov,near:.05,far:140}} gl={{antialias:false,powerPreference:'low-power'}}><color attach="background" args={[lighting?.sky??'#b8dfee']}/>{immersive?<><fog attach="fog" args={[lighting?.sky??'#b8dfee',20,65]}/><hemisphereLight args={['#dff4ff',lighting?.ground??'#91a36d',lighting?.fill??1.65]}/><directionalLight color={lighting?.light??"#fff0d6"} position={[12,18,8]} intensity={lighting?.sun??2.1}/><directionalLight color="#c8e7ff" position={[-8,6,-10]} intensity={.48}/></>:<><ambientLight intensity={1.2}/><directionalLight position={[4,8,5]} intensity={1.5}/></>}<QualityContext.Provider value={visualQuality(renderScale)}>{children}</QualityContext.Provider><CameraRig mode={mode} settings={cameraSettings} input={input} base={base} target={cameraTarget} position={cameraPosition} walk={walk} cinematic={cinematic}/>{mode==='normal'&&!walk&&!cinematic&&<OrbitControls target={cameraTarget} enablePan={aerial} enableDamping dampingFactor={.12} minDistance={aerial?8:immersive?1:3} maxDistance={maxDistance} maxPolarAngle={aerial?Math.PI*.47:Math.PI} minPolarAngle={aerial?.15:0} screenSpacePanning={aerial}/>}{mode!=='normal'&&<Board title={title} detail={detail} actions={boardActions} base={base} mode={mode} input={input} offset={boardOffset} dwell={settings.dwell}/>}<AdaptiveQuality active={adaptive&&immersive} scale={renderScale} max={scaleCap} change={setRenderScale}/><EyeRenderer mode={mode} settings={{...settings,quality:renderScale}}/></Canvas></CanvasGuard>
      {aerial&&<div className='town-camera-hint'>Drag to orbit · pinch or scroll to zoom · two fingers to pan</div>}{mode==='stereo'&&!wide&&<div className="phone-rotate"><strong>Rotate to landscape</strong><button onClick={exit}>Exit viewer</button></div>}
      {sceneFull&&mode==='normal'&&<div className="phone-vr-exit"><button onClick={toggleScene}>Exit fullscreen view</button></div>}{mode!=='normal'&&<div className="phone-vr-exit"><span className="phone-motion-status">{sensor}</span><button type="button" onClick={()=>{input.current.center++}}>Recenter</button><button type="button" onClick={exit}>Exit VR</button></div>}
    </div>
    {mode!=='stereo'&&<div className="phone-vr-status" role="status">{mode==='motion'?'360° view: '+sensor:'Touchscreen 3D view'} · {controller}</div>}
    {walk&&mode!=='stereo'&&<p>First-person route · drag the view to look around; use route controls to advance. Headset travel uses comfortable waypoint jumps.</p>}{mode!=='stereo'&&actions&&<div className="phone-vr-actions">{actions.map(a=><button type="button" key={a.id} disabled={a.disabled} onClick={a.run}>{a.label}</button>)}</div>}
  </section>
}
