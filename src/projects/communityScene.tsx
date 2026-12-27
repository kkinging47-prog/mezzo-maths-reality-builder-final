import {useLayoutEffect,useRef} from 'react';
import * as T from 'three';
import {Label} from '../vr/PhoneViewer';
type V=[number,number,number];
type Piece={p:V;s:V;c:string;r?:number};
const pieces:Piece[]=[];
const box=(p:V,s:V,c:string,r=0)=>pieces.push({p,s,c,r});
const road='#41494c',concrete='#bfb7a5',line='#e6d7b1';
// A connected street grid: east/west drives are contiguous with the school aisle.
box([0,-.24,0],[126,.4,84],'#a5ad83');
for(const sign of [-1,1]){
 box([sign*41,.025,0],[42,.10,9],road);
 box([sign*41,.075,-5.35],[42,.12,1.7],concrete);
 box([sign*41,.075,5.35],[42,.12,1.7],concrete);
 box([sign*36,.032,15.3],[7,.12,23],road);
 box([sign*41,.025,15.3],[42,.10,5],road);
 box([sign*41,.075,19],[42,.12,1.5],concrete);
 for(let i=0;i<9;i++)box([sign*(23+i*4),.087,0],[1.8,.018,.10],line);
 for(let i=0;i<8;i++)box([sign*(23+i*4),.086,15.3],[1.6,.018,.10],line);
 // Pillars and school boundary wall; drive is deliberately unobstructed.
 for(const z of [-10,-7,7,10])box([sign*20.5,.82,z],[.24,1.64,.24],'#bcb6a9');
 for(const z of [-8.5,8.5])for(const y of [.45,1.05])box([sign*20.5,y,z],[.11,.1,8],'#647879');
 for(const z of [-4.7,4.7]){box([sign*20.5,1.35,z],[.75,2.7,.75],'#c8b793');box([sign*20.5,2.78,z],[.91,.16,.91],'#3e5555')}
 box([sign*20.5,3.0,0],[.66,.40,10.1],'#e3d3ae');
 // Sidewalk at the gate leads to the existing school pedestrian paths.
 box([sign*22,.075,-9.1],[1.7,.10,7],concrete);
 // zebra crossings over the connecting street, outside the gate
 for(let i=0;i<7;i++)box([sign*29,.093,-3.8+i*1.2],[2.1,.02,.45],'#e5decc');
 for(const x of [25,44,57])for(const z of [-6.3,6.3]){box([sign*x,2,z],[.14,4,.14],'#6b7777');box([sign*x,3.98,z-Math.sign(z)*.42],[.55,.12,.8],'#e1e4d9')}
}
function house(x:number,z:number,w:number,h:number,d:number,color:string,roof:string,front:number){
 box([x,h/2,z],[w,h,d],color);
 for(const side of [-1,1])box([x,h+.40,z+side*d/4],[w+.55,.18,Math.hypot(d/2,.8)+.25],roof,side*Math.atan2(.8,d/2));
 const f=z+front*(d/2+.08);box([x,.95,f],[.92,1.9,.13],'#765444');
 for(const dx of [-w*.31,w*.31]){box([x+dx,h*.58,f],[1.32,1.03,.15],'#e9d9bc');box([x+dx,h*.58,f+front*.09],[1.12,.83,.06],'#476778');box([x+dx,h*.58,f+front*.14],[.055,.83,.025],'#d7cbb5')}
 box([x,.065,f+front*.7],[w+.4,.13,1.5],concrete);
}
for(const side of [-1,1]){
 for(const [i,x] of [26,46,56].entries()){
  house(side*x,-11,7,3.1+(i%2)*.7,6,['#d4b58c','#dfd1b1','#b7b99f'][i],['#8d5440','#777f82','#a56b48'][i],1);
  house(side*x,26,7.5,3.3,6,['#bba893','#e2c39a','#d7d8c6'][i],['#787e80','#a45e42','#706960'][i],-1);
 }
 house(side*48,8.4,7.2,2.8,4.3,'#e3ca98','#a16b45',-1);
 house(side*57,8.4,7.2,3.0,4.3,'#c3d4be','#787b7b',-1);
 // Roadside awnings and shopfronts
 box([side*48,2.2,5.8],[7.6,.13,1.5],'#b14d37');box([side*57,2.2,5.8],[7.6,.13,1.5],'#3f847b');
}
for(const [i,x] of [-18,-8,3,14].entries())house(x,25,8,3.5,6,['#d2c5a9','#b4c5bc','#e2c3a2','#cabc98'][i],'#8a6760',-1);
// Instanced geometry: hundreds of architectural details with one mesh draw.
export function CommunityScene(){const ref=useRef<T.InstancedMesh>(null);useLayoutEffect(()=>{const m=ref.current;if(!m)return;const o=new T.Object3D();pieces.forEach((b,i)=>{o.position.set(...b.p);o.scale.set(...b.s);o.rotation.set(b.r??0,0,0);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color(b.c))});m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere()},[]);
 return <group><instancedMesh ref={ref} args={[undefined,undefined,pieces.length]}><boxGeometry/><meshStandardMaterial color="white" roughness={.88}/></instancedMesh>
 {[-1,1].map(s=><group key={s} position={[s*20.5,3,0]} rotation={[0,s===1?-Math.PI/2:Math.PI/2,0]}><Label text={s===1?'EXIT → COMMUNITY ROAD':'SCHOOL ENTRANCE'} size={[7,.56]} bg="#25465a"/></group>)}
 <group position={[48,2.65,5.65]} rotation={[0,Math.PI,0]}><Label text="COMMUNITY MARKET" size={[6,.45]} bg="#7e4634"/></group><group position={[57,2.65,5.65]} rotation={[0,Math.PI,0]}><Label text="PROVISION SHOP" size={[5,.45]} bg="#32675c"/></group>
 </group>}
