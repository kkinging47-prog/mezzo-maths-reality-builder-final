import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {useVisualQuality} from '../vr/visualQuality';
import {riverFlow,siteActorBudget} from './bridgeSiteLife';
import type {SceneWeather} from './constructionSequence';
// Two animated procedural currents plus a single instanced trail mesh. No external textures or reflection render targets.
export function FlowingRiver({flood,water=flood?1.98:.5,weather="day"}:{flood:boolean;water?:number;weather?:SceneWeather}){
 const quality=useVisualQuality(),count=siteActorBudget(quality).foam,ref=useRef<T.InstancedMesh>(null),scratch=useMemo(()=>new T.Object3D(),[]);
 const mat=useMemo(()=>new T.ShaderMaterial({uniforms:{uTime:{value:0},uFlood:{value:0},uWeather:{value:0}},vertexShader:`
 varying vec2 vFlow;varying vec3 vWorld;uniform float uTime;uniform float uFlood;
 void main(){vec3 p=position;vFlow=p.xy;float s=mix(1.,1.65,uFlood);p.z+=.018*sin(p.y*2.1+uTime*3.*s)+.011*sin(p.x*3.8-p.y*1.1+uTime*2.1);vWorld=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`
 varying vec2 vFlow;varying vec3 vWorld;uniform float uTime;uniform float uFlood;uniform float uWeather;
 void main(){float x=vFlow.x,z=-vFlow.y-uTime*mix(1.65,3.1,uFlood);
 float r1=sin(x*4.1+sin(z*1.15)*1.4+z*2.7),r2=sin(x*8.9-z*1.6+sin(z*.8+x*.4)*2.);
 float rip=.5+.22*r1+.16*r2;float glint=smoothstep(.68,.96,rip);float ribbon=smoothstep(.94,1.,sin(z*2.5+sin(x*3.)*1.6))*smoothstep(.10,.88,sin(x*1.45+z*.25));
 float edge=smoothstep(4.65,5.98,abs(x));float foam=smoothstep(.9,1.,sin(z*5.1+x*3.5)) * edge;
 vec3 deep=mix(vec3(.025,.29,.48),vec3(.24,.31,.30),uFlood),shallow=mix(vec3(.12,.67,.69),vec3(.43,.47,.36),uFlood);
 vec3 c=mix(deep,shallow,edge*.58+rip*.27);c+=glint*vec3(.18,.29,.32)+foam*vec3(.25,.30,.30)+ribbon*vec3(.10,.20,.22);
 float reflected=pow(max(0.,sin(x*1.8+z*.14+sin(z*2.)*.28)),7.);vec3 tint=uWeather>1.5?vec3(.13,.16,.17):uWeather>.5?vec3(.62,.30,.10):vec3(.32,.52,.62);c=mix(c,c*.75+tint*.32,reflected*.62);
 // Approximate Fresnel reflectance and sun glints from animated surface slopes; no reflection framebuffer.
 vec3 view=normalize(cameraPosition-vWorld);vec3 normal=normalize(vec3(-.07*cos(x*4.1+z*2.7),1.,.09*cos(z*2.1+uTime*.9)));
 float fresnel=.035+.64*pow(1.-clamp(dot(normal,view),0.,1.),4.);
 vec3 sky=uWeather>1.5?vec3(.31,.38,.42):uWeather>.5?vec3(.81,.46,.22):vec3(.46,.69,.78);
 c=mix(c,sky,fresnel*.75);float spec=pow(max(dot(normal,normalize(view+normalize(vec3(.4,.75,.33)))),0.),48.);c+=spec*(uWeather>1.5?.06:.17)*vec3(1.,.90,.72);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}),[]);
 useEffect(()=>()=>mat.dispose(),[mat]);
 useFrame(({clock})=>{const t=clock.elapsedTime;mat.uniforms.uTime.value=t;mat.uniforms.uFlood.value=flood?1:0;mat.uniforms.uWeather.value=weather==="evening"?1:weather==="rain"?2:0;const m=ref.current;if(!m)return;for(let i=0;i<count;i++){const f=riverFlow(t,i,flood);scratch.position.set(f.x*(1+Math.max(0,(water-.75)/1.25)/3),water+.027+Math.sin(f.z*.74+t*2+i)*.012,f.z);scratch.rotation.set(0,Math.sin(f.z*.24+i)*.10,0);scratch.scale.set(f.width,.013,f.length);scratch.updateMatrix();m.setMatrixAt(i,scratch.matrix)}m.instanceMatrix.needsUpdate=true});
 return <group><mesh position={[0,water,0]} scale={[1+Math.max(0,(water-.75)/1.25)/3,1,1]} rotation={[-Math.PI/2,0,0]} material={mat}><planeGeometry args={[12,54,quality==='performance'?9:18,quality==='performance'?28:56]}/></mesh><instancedMesh key={count} ref={ref} args={[undefined,undefined,count]} frustumCulled={false}><boxGeometry/><meshBasicMaterial color={flood?'#d5e3d5':'#cde1d7'} transparent opacity={.48} depthWrite={false}/></instancedMesh></group>
}
