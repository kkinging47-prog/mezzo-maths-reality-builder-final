import {useMemo,useEffect,useLayoutEffect,useRef} from 'react';
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {useVisualQuality} from '../vr/visualQuality';
import {townColor} from './gameWorld';
import {Contact,contactTexture} from './realism';
type V=[number,number,number];
export type BuildingKind='home'|'shop'|'school';
export type BuildingSpec={x:number;z:number;w:number;h:number;d:number;color:string;roof:string;front?:number;kind?:BuildingKind;roofStyle?:'gable'|'hip'|'flat'};
const cache=new Map<string,T.BufferGeometry>();
// Locally generated shared building surface map: subtle stucco grain, paint wear,
 // corrugated roofing and glass sheen, one texture/one draw per merged building.
export function buildingSurfaceAtlas(size=128){const data=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const tile=Math.floor(x/(size/2))+2*Math.floor(y/(size/2)),u=x%(size/2),v=y%(size/2),noise=((Math.imul(x+13,73856093)^Math.imul(y+7,19349663))>>>0)%101/100;const grain=tile===0?224+noise*26+5*Math.sin(u*.22)*Math.sin(v*.47):tile===1?213+23*Math.sin(u*Math.PI/4)+noise*12:tile===2?225+17*Math.sin((u+v)*.14)+noise*8:236+noise*16;const n=Math.max(0,Math.min(255,Math.round(grain))),i=(y*size+x)*4;data.set([n,n,n,255],i)}return data}
const size=128,atlas=new T.DataTexture(buildingSurfaceAtlas(size),size,size,T.RGBAFormat);atlas.colorSpace=T.SRGBColorSpace;atlas.magFilter=T.LinearFilter;atlas.minFilter=T.LinearMipmapLinearFilter;atlas.generateMipmaps=true;atlas.needsUpdate=true;
const townMaterial=new T.MeshStandardMaterial({vertexColors:true,map:atlas,roughness:.82,metalness:0});
function painted(g:T.BufferGeometry,c:string,tile:number){const q=g.index?g.toNonIndexed():g;if(q!==g)g.dispose();for(const k of Object.keys(q.attributes))if(k!=='position'&&k!=='normal')q.deleteAttribute(k);const col=new T.Color(c).lerp(new T.Color(townColor(c)),.32),pos=q.attributes.position,normal=q.attributes.normal,array=new Float32Array(pos.count*3),uv=new Float32Array(pos.count*2);let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;for(let i=0;i<pos.count;i++){minX=Math.min(minX,pos.getX(i));maxX=Math.max(maxX,pos.getX(i));minY=Math.min(minY,pos.getY(i));maxY=Math.max(maxY,pos.getY(i));minZ=Math.min(minZ,pos.getZ(i));maxZ=Math.max(maxZ,pos.getZ(i))}for(let i=0;i<pos.count;i++){const x=(pos.getX(i)-minX)/Math.max(.001,maxX-minX),y=(pos.getY(i)-minY)/Math.max(.001,maxY-minY),z=(pos.getZ(i)-minZ)/Math.max(.001,maxZ-minZ),nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i)),nz=Math.abs(normal.getZ(i));const u=nx>ny&&nx>nz?z:x,v=ny>nx&&ny>nz?z:y;uv.set([(tile%2+.04+.92*u)*.5,(Math.floor(tile/2)+.04+.92*v)*.5],i*2);const wear=tile===0?.90+.10*Math.min(1,y*3):1;array.set([col.r*wear,col.g*wear,col.b*wear],i*3)}q.setAttribute('color',new T.BufferAttribute(array,3));q.setAttribute('uv',new T.BufferAttribute(uv,2));return q}
// The complete building is merged into a single vertex-coloured draw, including roof and details.
export function buildingGeometry(spec:BuildingSpec,detail:boolean){
 const {w,h,d,color,roof,kind='home',roofStyle='gable'}=spec,key=[w,h,d,color,roof,kind,roofStyle,detail].join(':');const found=cache.get(key);if(found)return found;
 const parts:T.BufferGeometry[]=[];const add=(g:T.BufferGeometry,p:V,c:string,rx=0,ry=0,rz=0)=>{g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(...p);parts.push(painted(g,c,c===roof?1:c==='#4185b0'||c==='#285470'?2:c===color?0:3))};
 const b=(p:V,s:V,c:string,rx=0,rounded=false)=>add(rounded?new RoundedBoxGeometry(...s,1,Math.min(.12,...s.map(x=>x*.2))):new T.BoxGeometry(...s),p,c,rx);
 const stone='#d9c8aa',trim='#fff0cf',glass='#4185b0',windowDark='#285470',rise=Math.min(1.6,d*.23);
 b([0,.13,0],[w+.23,.26,d+.23],stone,0,true);
 b([0,h*.5+.12,0],[w,h,d],color,0,true);
 b([0,h-.08,0],[w+.12,.19,d+.12],trim);
 // Solid gable prism closes both triangular ends; two overlapping coloured roof slopes.
 const pitch=Math.atan2(rise,d/2);
 if(roofStyle==='hip'){
  const verts=[-w/2-.24,0,-d/2-.24,w/2+.24,0,-d/2-.24,w/2+.24,0,d/2+.24,-w/2-.24,0,d/2+.24,-w*.25,rise,0,w*.25,rise,0];
  const idx=[0,4,5,0,5,1,1,5,2,2,5,4,2,4,3,3,4,0,0,1,2,0,2,3];const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);const faces=g.toNonIndexed();faces.computeVertexNormals();g.dispose();add(faces,[0,h+.12,0],roof);
  b([0,h+.1,0],[w+.52,.18,d+.52],roof,0,true);b([0,h+rise+.10,0],[w*.5,.16,.18],roof,0,true);
 }else if(roofStyle==='flat'){
  b([0,h+.25,0],[w+.40,.28,d+.40],roof,0,true);
  for(const s of [-1,1]){b([s*(w/2+.08),h+.62,0],[.18,.52,d+.40],color);b([0,h+.62,s*(d/2+.08)],[w+.40,.52,.18],color)}
  b([w*.25,h+.64,-d*.2],[.75,.78,.75],'#4c8298',0,true);
 }else{
 const sh=new T.Shape();sh.moveTo(-d/2,0);sh.lineTo(d/2,0);sh.lineTo(0,rise);sh.closePath();
 const gable=new T.ExtrudeGeometry(sh,{depth:w,bevelEnabled:false});gable.translate(0,0,-w/2);add(gable,[0,h+.12,0],color,0,Math.PI/2);
 const slope=Math.hypot(d/2,rise)+.34;
 for(const side of [-1,1]){
  b([0,h+.12+rise/2,side*d/4],[w+.55,.19,slope],roof,side*pitch,true);
  if(detail){const n=Math.min(16,Math.ceil(w/.6));for(let j=0;j<n;j++)b([-w/2+(j+.5)*w/n,h+.23+rise/2,side*d/4],[.085,.065,slope-.10],j%3===0?'#f2ac73':roof,side*pitch)}
 }
 b([0,h+.12+rise+.045,0],[w+.54,.18,.21],roof,0,true);
 }
 const doorW=kind==='school'?1.7:1.13,doorH=kind==='shop'?h*.65:Math.min(2.24,h*.76);
 b([0,doorH/2+.13,d/2+.055],[doorW+.23,doorH+.18,.17],trim,0,true);
 b([0,doorH/2+.13,d/2+.16],[doorW,doorH,.10],kind==='shop'?windowDark:'#815135',0,true);
 b([doorW*.30,doorH*.48,d/2+.225],[.09,.09,.05],'#f0ce59',0,true);
 const n=kind==='school'?8:Math.max(2,Math.floor(w/2.6));
 function window(x:number,y:number,face:number,sideFace=false){
  const ww=kind==='school'?1.1:Math.min(1.28,w*.18),hh=Math.min(1.18,h*.36);
  function piece(px:number,py:number,depth:number,sx:number,sy:number,sz:number,c:string){if(sideFace)add(new T.BoxGeometry(sx,sy,sz),[face*(w/2+depth),py,px],c,0,Math.PI/2);else b([px,py,face*(d/2+depth)],[sx,sy,sz],c)}
  piece(x,y,.06,ww+.14,hh+.14,.14,trim);piece(x,y,.145,ww,hh,.07,glass);piece(x,y,.19,.07,hh,.035,trim);piece(x,y,.19,ww,.065,.035,trim);piece(x,y-hh/2-.08,.16,ww+.22,.11,.29,stone);
  if(detail){piece(x-ww*.24,y+hh*.21,.20,ww*.27,.085,.025,'#8cd3ed');}
 }
 for(const face of [-1,1])for(let i=0;i<n;i++){const x=-w/2+(i+.5)*w/n;if(face===1&&Math.abs(x)<doorW*.8)continue;window(x,h*.60,face)}
 for(const side of [-1,1])for(const z of [-d*.25,d*.25])window(z,h*.59,side,true);
 // Freshly painted porch, steps, fascia and a distinct entrance silhouette.
 b([0,.095,d/2+.56],[doorW+1.05,.19,1.05],stone,0,true);
 if(kind==='school'){
  b([0,h*.82,d/2+.33],[doorW+2.2,.34,1.65],'#f1b546',0,true);
  for(const x of [-doorW*.85,doorW*.85])b([x,h*.40,d/2+.86],[.26,h*.76,.28],trim,0,true);
  b([0,h+rise*.52,d/2-.17],[2.55,1.55,1.25],'#f4d595',0,true);
  add(new T.CylinderGeometry(.46,.46,.08,16),[0,h+rise*.52+.25,d/2+.49],'#e9f0ed',Math.PI/2);
  b([0,h+rise*.52+.28,d/2+.55],[.06,.33,.04],windowDark);b([.11,h+rise*.52+.12,d/2+.55],[.25,.06,.04],windowDark);
 }else if(kind==='shop'){
  for(let j=0;j<7;j++)b([-w/2+(j+.5)*w/7,h*.70,d/2+.50],[w/7+.02,.14,1.13],j%2?'#f7e4c3':roof,.15,true);
  b([0,h*.70-.10,d/2+1.02],[w,.18,.10],roof);
 }else{
  b([0,h*.71,d/2+.41],[doorW+1.05,.18,.98],roof,.12,true);
  for(const x of [-doorW*.86,doorW*.86])b([x,h*.36,d/2+.69],[.14,h*.70,.14],trim);
  if(detail){const x=w*.32;b([x,h+rise*.68,-d*.18],[.58,1.15,.60],'#b9694f',0,true);b([x,h+rise*.68+.61,-d*.18],[.72,.14,.74],stone,0,true)}
 }
 if(detail&&kind==='school'){for(let i=0;i<3;i++)b([-w*.30+i*1.2,h+rise*.55+.11,-d*.22],[1.08,.10,1.40],'#356a91',-pitch)}
 const result=mergeGeometries(parts)!;parts.forEach(x=>x.dispose());result.computeBoundingBox();result.computeBoundingSphere();cache.set(key,result);return result
}
export function TownBuilding({spec}:{spec:BuildingSpec}){const tier=useVisualQuality(),detail=tier!=='performance';const g=useMemo(()=>buildingGeometry(spec,detail),[spec.w,spec.h,spec.d,spec.color,spec.roof,spec.kind,spec.roofStyle,detail]);return <group position={[spec.x,0,spec.z]} rotation={[0,spec.front===-1?Math.PI:0,0]}><Contact x={0} z={0} w={spec.w+1.5} l={spec.d+1.4}/><mesh geometry={g} material={townMaterial} dispose={null}/></group>}
export function TownBuildings({specs}:{specs:BuildingSpec[]}){const tier=useVisualQuality(),detail=tier!=='performance';const g=useMemo(()=>{const parts=specs.map(s=>{const a=buildingGeometry(s,detail).clone();if(s.front===-1)a.rotateY(Math.PI);a.translate(s.x,0,s.z);return a});const m=mergeGeometries(parts)!;parts.forEach(p=>p.dispose());m.computeBoundingSphere();return m},[specs,detail]);useEffect(()=>()=>g.dispose(),[g]);return <group><mesh geometry={g} material={townMaterial} dispose={null}/><BuildingShadows specs={specs}/></group>}
function BuildingShadows({specs}:{specs:BuildingSpec[]}){const r=useRef<T.InstancedMesh>(null),map=useMemo(contactTexture,[]);useLayoutEffect(()=>{const mesh=r.current;if(!mesh)return;const o=new T.Object3D();specs.forEach((s,i)=>{o.position.set(s.x,.025,s.z);o.rotation.set(-Math.PI/2,0,0);o.scale.set(s.w*1.26,s.d*1.35,1);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()},[specs]);return <instancedMesh ref={r} args={[undefined,undefined,specs.length]}><planeGeometry/><meshBasicMaterial map={map} transparent opacity={.72} depthWrite={false}/></instancedMesh>}
