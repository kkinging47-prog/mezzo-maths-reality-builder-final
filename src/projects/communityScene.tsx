import {useLayoutEffect,useRef} from 'react';
import * as T from 'three';
import {Label} from '../vr/PhoneViewer';
import {useSurface} from './realism';
import {townColor} from './gameWorld';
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
// The rear neighbourhood road completes the circuit behind the market.
box([0,.025,34],[79,.10,5],road);
box([0,.075,37.3],[80,.12,1.4],concrete);
for(const side of [-1,1]){
 box([side*36,.032,24.65],[7,.12,18.7],road);
 box([side*36,.075,34],[7,.08,5],road);
 for(let i=0;i<8;i++)box([side*(2+i*4),.086,34],[1.7,.016,.1],line);
 // Red-earth verge, gutter, pavement, wall and metal-roof roadside stands.
 box([side*15,.075,19],[30,.12,1.4],concrete);
 box([side*15,.066,18.05],[30,.07,.27],'#6f7770');
 for(let i=0;i<5;i++)box([side*(3+i*5),.09,18.05],[.8,.035,.38],'#535b5d');
 for(const x of [44,55]){box([side*x,1.15,-19],[.22,2.3,.22],'#6c6761');box([side*x,2.35,-19],[1.5,.12,.16],'#5c615d')}
 // Compound walls beyond the school; keep the public exits clear.
 box([side*50,.55,-17],[23,1.1,.25],'#cfbd9d');
 for(const x of [40,45,50,55,60])box([side*x,.71,-17],[.36,1.42,.36],'#ae9881');
}
// Marked crossing connects the school front shoulder and market pavement.
for(let i=0;i<8;i++)box([0,.095,12.86+i*.7],[2.6,.024,.35],'#f3ebd8');
box([0,.07,12.35],[3.4,.12,.65],concrete);
// Parent drop-off lay-by and a gate-side pedestrian observation area.
box([-27,.04,9.4],[11,.12,3.1],road);box([-27,.085,7.2],[11,.13,1.5],concrete);
for(let i=0;i<5;i++)box([-31+i*2,.11,10.85],[1.1,.015,.10],line);
box([-22.2,1.2,9.4],[1.5,2.4,1.5],'#e0c9a4');box([-22.2,2.45,9.4],[1.9,.22,1.9],'#416878');box([-22.2,1.5,8.63],[.9,.65,.08],'#365767');box([-23,1.5,9.4],[.08,.65,.9],'#365767');
// Market tables, produce baskets, signs, rain gutters and shaded roadside stalls.
for(const [i,x] of [-18,-8,8,18,48,57].entries()){
 const z=x>40?21:20.8;const canopy=['#b8553f','#467d72','#e3b758'][i%3];
 box([x,2.3,z],[3.5,.16,1.8],canopy,.10);
 for(const dx of [-1.5,1.5])for(const dz of [-.7,.7])box([x+dx,1.15,z+dz],[.09,2.3,.09],'#675f4d');
 box([x,.88,z],[2.8,.13,.85],'#997d60');for(const dx of [-1.2,1.2])box([x+dx,.43,z],[.12,.85,.55],'#816f56');
 for(let j=0;j<5;j++){box([x-1.1+j*.55,1.02,z],[.42,.16,.38],'#907550');for(let k=0;k<3;k++)box([x-1.23+j*.55+k*.13,1.14,z],[.13,.16,.21],['#bc5135','#8eaa43','#dba63c'][j%3]);}
}

// Instanced geometry: hundreds of architectural details with one mesh draw.
export function CommunityScene(){const ref=useRef<T.InstancedMesh>(null);const asphalt=useSurface('#41494e',[79,.1,5]);useLayoutEffect(()=>{const m=ref.current;if(!m)return;const o=new T.Object3D();pieces.forEach((b,i)=>{o.position.set(...b.p);o.scale.set(...b.s);o.rotation.set(b.r??0,0,0);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color(townColor(b.c)))});m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere()},[]);
 return <group><mesh position={[0,.077,34]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[79,4.9]}/><meshStandardMaterial map={asphalt} color="#62717a" roughness={.95}/></mesh><instancedMesh ref={ref} args={[undefined,undefined,pieces.length]}><boxGeometry/><meshStandardMaterial color="white" roughness={.88}/></instancedMesh>
 {[-1,1].map(s=><group key={s} position={[s*20.5,3,0]} rotation={[0,s===1?-Math.PI/2:Math.PI/2,0]}><Label text={s===1?'EXIT → COMMUNITY ROAD':'SCHOOL ENTRANCE'} size={[7,.56]} bg="#25465a"/></group>)}
 <group position={[48,2.65,5.65]} rotation={[0,Math.PI,0]}><Label text="COMMUNITY MARKET" size={[6,.45]} bg="#7e4634"/></group><group position={[57,2.65,5.65]} rotation={[0,Math.PI,0]}><Label text="PROVISION SHOP" size={[5,.45]} bg="#32675c"/></group>
 <group position={[-27,2.1,11.1]}><Label text="PARENT DROP-OFF" size={[4,.55]} bg="#30596a"/></group><group position={[-22.2,2.84,8.55]} rotation={[0,Math.PI,0]}><Label text="SECURITY" size={[1.75,.38]} bg="#30596a"/></group>
 <group position={[-8,2.55,19.9]} rotation={[0,Math.PI,0]}><Label text="AMA’S FRUIT & VEGETABLES" size={[3.7,.42]} bg="#8e4934"/></group><group position={[8,2.55,19.9]} rotation={[0,Math.PI,0]}><Label text="ADOM KIOSK" size={[3.4,.42]} bg="#35675f"/></group>
 </group>}
