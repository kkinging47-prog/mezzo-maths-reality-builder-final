import {useMemo,useRef,useEffect} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {useVisualQuality} from '../vr/visualQuality';
import {characterData} from './characterData';
import {characterMasks} from './characterMasks';
import {faceMorphs} from './faceMorphs';
import {skinDiffuse} from './skinDiffuse';
import {capturedWalk} from './mocap';
import {atlasUV,characterMaterial,type Surface} from './characterMaterials';
import {Contact} from './realism';
import type {WorkAction} from './constructionSequence';
type V=[number,number,number];
const unit=.105,ground=8.22;
const point=(x:number,y:number,z:number):V=>[x*unit,(y+ground)*unit,(z-.15)*unit];
const joints:{name:string;parent:number;p:V}[]=[
 {name:'pelvis',parent:-1,p:point(0,.73,.14)},{name:'spine',parent:0,p:point(0,2.8,.26)},{name:'head',parent:1,p:point(0,5.89,.068)},{name:'jaw',parent:2,p:point(0,6.19,1.42)},
 {name:'leftArm',parent:1,p:point(-1.677,5.246,.146)},{name:'leftForearm',parent:4,p:point(-3.129,3.493,.132)},{name:'rightArm',parent:1,p:point(1.677,5.246,.146)},{name:'rightForearm',parent:6,p:point(3.129,3.493,.132)},
 {name:'leftLeg',parent:0,p:point(-1.104,.486,.123)},{name:'leftShin',parent:8,p:point(-1.581,-3.695,.32)},{name:'leftFoot',parent:9,p:point(-2.196,-7.448,-.009)},
 {name:'rightLeg',parent:0,p:point(1.104,.486,.123)},{name:'rightShin',parent:11,p:point(1.581,-3.695,.32)},{name:'rightFoot',parent:12,p:point(2.196,-7.448,-.009)},
 {name:'leftLid',parent:2,p:point(-.308,7.284,1.245)},{name:'rightLid',parent:2,p:point(.308,7.284,1.245)},
 {name:'leftHand',parent:5,p:point(-4.312,2.452,1.757)},{name:'rightHand',parent:7,p:point(4.312,2.452,1.757)},
 {name:'leftBrow',parent:2,p:point(-.32,7.53,1.37)},{name:'rightBrow',parent:2,p:point(.32,7.53,1.37)},
 {name:'leftSmile',parent:3,p:point(-.25,6.67,1.52)},{name:'rightSmile',parent:3,p:point(.25,6.67,1.52)},
 {name:'leftEye',parent:2,p:point(-.308,7.284,1.245)},{name:'rightEye',parent:2,p:point(.308,7.284,1.245)},
 {name:'leftLowerLid',parent:2,p:point(-.308,7.284,1.245)},{name:'rightLowerLid',parent:2,p:point(.308,7.284,1.245)},
];
export const characterBoneCount=joints.length;
const vector=(p:V)=>new T.Vector3(...p);
const offsets=joints.map(j=>vector(j.p).sub(j.parent<0?new T.Vector3():vector(joints[j.parent].p)));
function skeleton(){const bs=joints.map((x,i)=>{const b=new T.Bone();b.name=x.name;b.position.copy(offsets[i]);return b});joints.forEach((x,i)=>{if(x.parent>=0)bs[x.parent].add(bs[i])});bs[0].updateMatrixWorld(true);return bs}
const cache=new Map<string,T.BufferGeometry>();
type Source={positions:Float32Array;kinds:Uint8Array;indices:Uint16Array;masks:Float32Array;morphs:Float32Array;diffuse:Float32Array};
export function decodeCharacter():Source {const bin=atob(characterData),raw=Uint8Array.from(bin,c=>c.charCodeAt(0)),dv=new DataView(raw.buffer),n=dv.getUint32(0,true),m=dv.getUint32(4,true),positions=new Float32Array(n*3),kinds=new Uint8Array(n),indices=new Uint16Array(m),prev=[0,0,0];for(let i=0;i<n;i++){for(let k=0;k<3;k++){prev[k]+=dv.getInt16(8+i*7+k*2,true);positions[i*3+k]=prev[k]/1000}kinds[i]=raw[8+i*7+6]}let last=0;for(let i=0;i<m;i++){last+=dv.getInt16(8+n*7+i*2,true);indices[i]=last}const mb=Uint8Array.from(atob(characterMasks),c=>c.charCodeAt(0)),masks=new Float32Array(n*5);for(let i=0;i<n;i++)masks.set([mb[i*3]>>4,mb[i*3]&15,mb[i*3+1]>>4,mb[i*3+1]&15,mb[i*3+2]&15].map(x=>x/15),i*5);const clips=faceMorphs.map(v=>Int8Array.from(atob(v),c=>c.charCodeAt(0))),morphs=new Float32Array(n*9);let h=0;for(let i=0;i<n;i++)if(kinds[i]===0){for(let a=0;a<3;a++)for(let k=0;k<3;k++)morphs[i*9+a*3+k]=clips[a][h*3+k]/55;h++}const pixels=Uint8Array.from(atob(skinDiffuse),c=>c.charCodeAt(0)),diffuse=new Float32Array(n*3);let skinIndex=0;for(let i=0;i<n;i++)if(kinds[i]<=1){diffuse.set(pixels.slice(skinIndex*3,skinIndex*3+3),i*3);skinIndex++}return {positions,kinds,indices,masks,morphs,diffuse}}
const fullSource=decodeCharacter();
// True low-detail surface: spatial re-clustering within each garment/skin group, rejecting degenerate/duplicate triangles.
function simplify(s:Source):Source{const map=new Map<string,number>(),p:number[]=[],k:number[]=[],masks:number[]=[],morphs:number[]=[],diffuse:number[]=[],counts:number[]=[],remap=new Uint16Array(s.kinds.length);for(let j=0;j<s.kinds.length;j++){const kind=s.kinds[j],size=kind===0?.12:kind===1?.20:.26,x=s.positions[j*3],y=s.positions[j*3+1],z=s.positions[j*3+2],key=[kind,Math.round(x/size),Math.round(y/size),Math.round(z/size)].join(':');let i=map.get(key);if(i===undefined){i=k.length;map.set(key,i);p.push(x,y,z);k.push(kind);masks.push(...s.masks.slice(j*5,j*5+5));morphs.push(...s.morphs.slice(j*9,j*9+9));diffuse.push(...s.diffuse.slice(j*3,j*3+3));counts.push(1)}else{p[i*3]+=x;p[i*3+1]+=y;p[i*3+2]+=z;for(let a=0;a<5;a++)masks[i*5+a]+=s.masks[j*5+a];for(let a=0;a<9;a++)morphs[i*9+a]+=s.morphs[j*9+a];for(let a=0;a<3;a++)diffuse[i*3+a]+=s.diffuse[j*3+a];counts[i]++}remap[j]=i}for(let j=0;j<k.length;j++){for(let a=0;a<3;a++){p[j*3+a]/=counts[j];diffuse[j*3+a]/=counts[j]}for(let a=0;a<5;a++)masks[j*5+a]/=counts[j];for(let a=0;a<9;a++)morphs[j*9+a]/=counts[j]}const ids:number[]=[],seen=new Set<string>();for(let j=0;j<s.indices.length;j+=3){const t=[remap[s.indices[j]],remap[s.indices[j+1]],remap[s.indices[j+2]]];if(new Set(t).size<3)continue;const key=t.slice().sort((a,b)=>a-b).join(':');if(!seen.has(key)){seen.add(key);ids.push(...t)}}return {positions:new Float32Array(p),kinds:new Uint8Array(k),indices:new Uint16Array(ids),masks:new Float32Array(masks),morphs:new Float32Array(morphs),diffuse:new Float32Array(diffuse)}}
const lowSource=simplify(fullSource);
const smooth=(a:number,b:number,x:number)=>{const t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function weighted(x:number,y:number,z:number,kind:number,lid=0):[number,number,number,number]{const s=x<0,ax=Math.abs(x),arm=s?4:6,fore=s?5:7,hand=s?16:17,leg=s?8:11,shin=s?9:12,foot=s?10:13;
 if(kind===0){if(lid>.12){const b=y>7.28?(s?14:15):(s?24:25),w=Math.min(.9,lid*.82);return [2,b,1-w,w]}const mouth=Math.abs(ax-.25)<.19&&y>6.45&&y<6.88&&z>1.43?Math.max(0,1-Math.abs(ax-.25)/.19)*.43:0;if(mouth>0)return [2,s?20:21,1-mouth,mouth];const brow=y>7.42&&y<7.75&&ax>.12&&ax<.55&&z>1.15?.48:0;if(brow)return [2,s?18:19,1-brow,brow];const jaw=(1-smooth(6.43,6.95,y))*smooth(5.94,6.22,y)*smooth(.7,1.25,z)*.82;return [2,3,1-jaw,jaw]}
 if(kind===1){const t=smooth(4.18,4.50,ax);return [fore,hand,1-t,t]}
 if(kind===4){const t=1-smooth(-7.75,-7.1,y);return [shin,foot,1-t,t]}
 if(kind===3){const k=smooth(-4.4,-3.05,y),hip=smooth(-.60,.85,y);return hip>0?[leg,0,1-hip,hip]:[shin,leg,1-k,k]}
 if(ax>1.30&&y>1.5){if(ax>3.94){const t=smooth(4.18,4.50,ax);return [fore,hand,1-t,t]}if(ax>2.52){const t=smooth(2.65,3.60,ax);return [arm,fore,1-t,t]}const t=smooth(1.35,2.05,ax);return [1,arm,1-t,t]}
 const t=smooth(.9,2.5,y);return [0,1,1-t,t]
}
function attrs(g:T.BufferGeometry,weights:((j:number)=>[number,number,number,number]),color:((j:number)=>T.Color)){const n=g.attributes.position.count,c=new Float32Array(n*3),si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let j=0;j<n;j++){const [a,b,p,q]=weights(j),v=color(j);si.set([a,b,0,0],j*4);sw.set([p,q,0,0],j*4);c.set([v.r,v.g,v.b],j*3)}g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4));if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2))}
export function geometry(i:number,worker:boolean,detail:boolean,female=false,outfit:Outfit='default'){const key=[i%12,worker,detail,female,outfit].join(':');const old=cache.get(key);if(old)return old;const skin=['#754831','#986442','#b17c56','#543727'][i%4],shirt=outfit==='pupil'?'#eadfc3':outfit==='teacher'?'#8cbbb0':outfit==='trader'?'#b86b58':worker?'#f5ac29':female?['#f28242','#2cba9c','#a777d5','#ee6383'][i%4]:['#f2c24f','#3b94ca','#f7f0de','#e1584c'][i%4],pants=outfit==='pupil'?'#755333':outfit==='trader'?'#334c6a':worker?'#465354':['#33485b','#625c4d','#3c4448'][i%3],hair=['#211c1a','#271e19','#171716','#30251e'][i%4];const gs:T.BufferGeometry[]=[],source=detail?fullSource:lowSource;
 // Real exterior surfaces from MakeHuman; covered mesh only, no hidden unclothed torso.
 const p=new Float32Array(source.positions.length);for(let j=0;j<source.kinds.length;j++){const x=source.positions[j*3],y=source.positions[j*3+1],z=source.positions[j*3+2],k=source.kinds[j];const v=point(x,y,z);if(k===0){const base=female?1:(i%4===2?2:0),mix=.62+(i%3)*.10;for(let a=0;a<3;a++)v[a]+=source.morphs[j*9+base*3+a]*unit*mix}const cloth=k===2||k===3;const taper=cloth?.003*Math.sin(y*9+x*5)*Math.sin(z*7-y*2):0;
 // Small fabric relief and individual fitted silhouette; shoes are solid exterior surface.
 const ease=cloth&&Math.abs(x)<1.6?(k===2?.009:.004):0;if(female&&cloth&&Math.abs(x)<1.7){v[0]*=1+.08*Math.exp(-((y-.1)**2)/3)-.06*Math.exp(-((y-3)**2)/2);if(k===2&&z>.35)v[2]+=.009*Math.exp(-((y-4.4)**2)/.65)}p.set([v[0]+(cloth?Math.sign(x)*(taper+ease):0),v[1],v[2]+(cloth?taper+Math.sign(z-.15)*ease:0)],j*3)}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(source.indices,1));g.computeVertexNormals();
 attrs(g,j=>weighted(source.positions[j*3],source.positions[j*3+1],source.positions[j*3+2],source.kinds[j],source.masks[j*5+2]),j=>{const x=source.positions[j*3],y=source.positions[j*3+1],z=source.positions[j*3+2],k=source.kinds[j];let c=k<=1?skin:k===2?shirt:k===3?pants:'#222a2c';const ax=Math.abs(x);
 if(k===0){if(!worker&&(y>7.87||(y>7.10&&z<.34)))c=hair;else if(ax>.13&&ax<.57&&y>7.47&&y<7.60&&z>1.2)c='#352920'}
 if(k===2){if(y>5.64&&ax<.7)c=worker?'#f0bd51':shirt;if(worker&&ax<1.5&&((y>2.15&&y<2.47)||(y>4.05&&y<4.35)))c='#e8e5b1';if(!worker&&ax<.035&&z>.75&&y<5.55&&y>2.1)c=new T.Color(shirt).multiplyScalar(.79).getStyle();if(!worker&&x>.35&&x<.85&&y>3.6&&y<4.3&&z>.63)c=new T.Color(shirt).multiplyScalar(.88).getStyle();if(female&&ax<1.5&&y>1.15&&y<5.4&&Math.sin(x*10+y*5)*Math.cos(z*12-y*5)>.50)c='#e1bc75';if(outfit==='pupil'&&y>2.4&&y<5.85&&ax<.14&&z>.68)c='#805436';
 if(outfit==='trader'&&ax<1.5&&y>1.4&&y<5.45){const motif=Math.sin(x*12+y*5)*Math.cos(y*8-z*5);if(motif>.39)c='#e6ba72';else if(motif<-.56)c='#4c7182'}
 if(outfit==='supervisor'&&x>.35&&x<.9&&y>3.8&&y<4.45&&z>.60)c='#e1e9d4';
 if(ax>3.94)c=worker?'#d78920':shirt}
 if(k===3&&y>0.7&&y<1.05)c='#352d27';if(k===4&&y<-8.02)c='#151b1d';
 const col=new T.Color(c);if(k<=1&&c!==hair&&c!=='#352920'){const [face,lips,lids,ears,nails]=source.masks.slice(j*5,j*5+5);col.lerp(new T.Color(skin).multiplyScalar(1.12),face*.46);col.lerp(new T.Color(skin).lerp(new T.Color('#914d51'),.42).multiplyScalar(.78),lips*.92);col.lerp(new T.Color(skin).multiplyScalar(.67),lids*.40);col.lerp(new T.Color(skin).lerp(new T.Color('#9b5144'),.24),ears*.40);col.lerp(new T.Color('#b68d7c'),nails*.56);
 if(k===0&&z>.75&&y>6.8&&y<7.5){const cheek=Math.exp(-((ax-.46)**2/.035+(y-6.98)**2/.14));col.lerp(new T.Color(skin).lerp(new T.Color('#a35c48'),.25),cheek*.32)}}
 if(k<=1&&c!==hair&&c!=='#352920'){
 const photo=new T.Color().setRGB(source.diffuse[j*3]/255,source.diffuse[j*3+1]/255,source.diffuse[j*3+2]/255,T.SRGBColorSpace);
 // Preserve the recorded skin colour variation while giving all four complexion variants their own tint.
 const ref=new T.Color('#513424'),tint=new T.Color(skin);
 photo.r=Math.min(1,photo.r*tint.r/ref.r);photo.g=Math.min(1,photo.g*tint.g/ref.g);photo.b=Math.min(1,photo.b*tint.b/ref.b);
 col.lerp(photo,.72)}
 const variation=k===0?.98+.02*Math.sin(x*7+y*4+z*9)**2:.95+.05*Math.sin(x*17+y*21+z*13)**2;return col.multiplyScalar(variation)});
 const uv=new Float32Array(source.kinds.length*2);for(let j=0;j<source.kinds.length;j++){const x=source.positions[j*3],y=source.positions[j*3+1],z=source.positions[j*3+2],k=source.kinds[j],isHair=k===0&&!worker&&(y>7.87||(y>7.10&&z<.34));const kind:Surface=isHair?3:k<2?0:k===4?2:1;let u=.5+Math.atan2(x,z-.15)/(2*Math.PI),v=k===0?(y-5.65)/3.05:k===1?(y-.1)/3.1:k===4?(z+.65)/3.3:(y+8.3)/14.7;uv.set(atlasUV(kind,Math.min(.999,Math.max(.001,u)),Math.min(.999,Math.max(.001,v))),j*2)}g.setAttribute('uv',new T.BufferAttribute(uv,2));
 gs.push(g);
 function part(geo:T.BufferGeometry,b:number,p:V,s:V,c:string,kind:Surface=6){geo.scale(...s);geo.translate(...p);attrs(geo,()=>[b,b,1,0],()=>new T.Color(c));const uv=geo.attributes.uv;for(let j=0;j<uv.count;j++){const [u,v]=atlasUV(kind,Math.min(.999,uv.getX(j)),Math.min(.999,uv.getY(j)));uv.setXY(j,u,v)}gs.push(geo)}
 const ell=(b:number,p:V,s:V,c:string,kind:Surface=6)=>part(new T.SphereGeometry(1,detail?14:8,detail?10:6),b,p,s,c,kind);
 for(const sign of [-1,1]){const eye=point(sign*.308,7.284,1.245);const b=sign<0?22:23;ell(b,eye,[.0144,.0144,.0150],'#e1d7cb',5);ell(b,[eye[0],eye[1],eye[2]+.013],[.0065,.0065,.0028],'#4b3323',5);ell(b,[eye[0],eye[1],eye[2]+.015],[.0035,.0035,.0015],'#171313',5);}
 if(outfit==='trader'&&!worker){ell(2,point(0,8.03,-.06),[.101,.058,.107],'#bd8c42',1)}
 if(female&&!worker){ell(2,point(0,8.04,-.18),[.071,.054,.066],hair,3);ell(2,point(0,7.83,-.51),[.065,.060,.052],hair,3);for(const sign of [-1,1])ell(2,point(sign*.78,7.02,.55),[.009,.011,.008],'#c5a060',4)}
 if(worker){part(new T.SphereGeometry(1,detail?20:12,10,0,Math.PI*2,0,Math.PI/2),2,point(0,7.91,.24),[.105,.086,.120],'#e8b734',4);ell(2,point(0,7.91,.50),[.113,.012,.135],'#e6b42e',4)}
 if(detail&&worker){ell(2,point(0,7.92,.24),[.107,.016,.124],'#b88120',4);for(const side of [-1,1]){ell(1,point(side*.53,3.9,1.04),[.043,.138,.014],'#d4d4bc',1)}}
 // Continuous fitted cuff sleeves cover the former wrist seam; skinned to the forearm.
 for(const sign of [-1,1]){const at=point(sign*4.18,2.55,1.55),dir=new T.Vector3(sign*1.183,-1.041,1.625).normalize(),cuff=new T.CylinderGeometry(.037,.034,.052,detail?12:8,1,false);cuff.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir));part(cuff,sign<0?5:7,at,[1,1,1],worker?'#c47e22':shirt,1)}
 // Shirt buttons and pocket seam, fitted over the front of the clothing mesh.
 if(detail&&!worker)for(const y of [3.1,3.8,4.5,5.1])ell(1,point(0,y,1.14),[.004,.004,.003],'#dfd4bd');
 const merged=mergeGeometries(gs,false)!;gs.forEach(p=>p.dispose());merged.computeBoundingSphere();cache.set(key,merged);return merged
}
// Original stylised figures: one skinned mesh, rounded silhouettes and visible uniform details.
const townPeople=new Map<string,T.BufferGeometry>();
const townPersonMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.73,metalness:0});
export type Outfit='default'|'pupil'|'trader'|'supervisor'|'teacher';
export function stylizedGeometry(i:number,worker:boolean,detail:boolean,female=false,outfit:Outfit='default'){
 const key=[i%12,worker,detail,female,outfit].join(':');const found=townPeople.get(key);if(found)return found;
 const skin=['#805337','#ae7750','#c38b67','#623a29'][i%4],shirt=outfit==='pupil'?'#f1e5c4':outfit==='teacher'?'#9bc3bb':outfit==='trader'?'#bf715c':worker?'#f8b931':['#23a9ae','#3c8ddb','#f16e48','#b384e5','#f0d15d','#e9f2ea'][i%6],pants=outfit==='pupil'?'#765137':outfit==='trader'?'#273f66':worker?'#42546c':i%3===0?'#334c70':'#53637b',hair=['#27201d','#33271f','#1e1b1d','#3e2b26'][i%4],parts:T.BufferGeometry[]=[];
 const u=detail?12:8,v=detail?9:6;
 const add=(g:T.BufferGeometry,b:number,c:string)=>{if(!g.index){const ids=Array.from({length:g.attributes.position.count},(_,i)=>i);g.setIndex(ids)}attrs(g,()=>[b,b,1,0],()=>new T.Color(c));parts.push(g)};
 const ell=(b:number,p:V,s:V,c:string)=>{const a=new T.SphereGeometry(1,u,v);a.scale(...s);a.translate(...p);add(a,b,c)};
 const capsule=(b:number,a:V,z:V,r:number,c:string)=>{const p=vector(a),end=vector(z),dir=end.clone().sub(p),len=dir.length();const g=new T.CapsuleGeometry(r,Math.max(.01,len-r*2),detail?4:2,u);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));g.translate(...p.lerp(end,.5).toArray());add(g,b,c)};
 const j=(i:number)=>joints[i].p;
 // Seamless-looking overlapping rounded garment volumes anchored to the same IK skeleton.
 ell(0,[0,.99,.015],[.22,.19,.145],pants);ell(1,[0,1.23,.02],[.245,.29,.16],shirt);ell(1,[0,1.37,.03],[.235,.15,.15],shirt);
 ell(2,[0,1.54,0],[.095,.105,.09],skin);
 ell(2,[0,1.68,.045],[.205,.224,.183],skin);ell(2,[0,1.78,-.004],[.206,.132,.177],hair);
 // Sculpted nose, ears, large eyes, brows, smile and individually animated mouth.
 for(const side of [-1,1]){ell(2,[side*.199,1.66,.035],[.039,.060,.037],skin);const eye=side<0?22:23;ell(eye,[side*.076,1.69,.200],[.043,.052,.022],'#fff5e2');ell(eye,[side*.076,1.69,.219],[.019,.026,.012],'#402b22');ell(eye,[side*.076-.007,1.702,.229],[.006,.008,.004],'#fff');ell(side<0?18:19,[side*.077,1.755,.198],[.047,.012,.014],hair);ell(side<0?14:15,[side*.076,1.724,.211],[.045,.010,.019],skin)}
 ell(2,[0,1.644,.218],[.032,.040,.032],skin);ell(3,[0,1.575,.198],[.049,.017,.016],'#61352e');ell(3,[0,1.585,.207],[.034,.007,.010],'#f8dec4');
 if(female&&!worker){ell(2,[0,1.81,-.13],[.136,.125,.126],hair);for(const s of [-1,1])ell(2,[s*.203,1.60,.060],[.013,.015,.012],'#f3c652')}
 if(worker){const helmet=new T.SphereGeometry(1,u,6,0,Math.PI*2,0,Math.PI/2);helmet.scale(.238,.144,.23);helmet.translate(0,1.79,.02);add(helmet,2,'#ffc745');ell(2,[0,1.79,.044],[.245,.023,.26],'#f1ad22');ell(1,[0,1.29,.17],[.19,.16,.02],'#f6a332');for(const s of [-1,1])ell(1,[s*.11,1.30,.18],[.038,.14,.018],'#ffe8a2')}
 else{for(const s of [-1,1])ell(1,[s*.057,1.40,.153],[.064,.042,.023],'#fff1d3');for(let k=0;k<3;k++)ell(1,[0,1.31-k*.064,.177],[.012,.012,.009],'#ead7b2');ell(1,[.115,1.22,.157],[.055,.055,.018],new T.Color(shirt).multiplyScalar(.78).getStyle())}
 // Collars, seams, pockets, uniform trims and hair variation merged into the existing draw.
 if(outfit==='pupil'){ell(1,[0,1.39,.17],[.067,.065,.018],'#956237');ell(1,[0,1.26,.18],[.035,.13,.013],'#956237')}
 if(outfit==='trader'){for(let s=0;s<5;s++)ell(1,[0,1.07+s*.055,.169],[.20,.018,.012],s%2?'#f3c45b':'#6c719a');ell(2,[0,1.83,-.015],[.214,.065,.191],'#d5a343')}
 if(outfit==='supervisor'){ell(1,[0,1.26,.193],[.075,.048,.012],'#f0f1df');ell(1,[0,1.16,.192],[.13,.027,.012],'#eaf3db')}
 if(detail){for(const s of [-1,1]){ell(2,[s*.15,1.62,.165],[.050,.043,.023],new T.Color(skin).multiplyScalar(.94).getStyle());ell(1,[s*.174,1.17,.117],[.028,.13,.015],new T.Color(shirt).multiplyScalar(.80).getStyle());ell(0,[s*.12,1.01,.135],[.072,.055,.015],pants)}ell(0,[0,1.08,.151],[.21,.027,.025],'#493b35');ell(0,[0,1.08,.173],[.039,.026,.015],'#c9be9c')}
 for(let side=0;side<2;side++){const arm=side===0?4:6,fore=arm+1,hand=side===0?16:17,leg=side===0?8:11,shin=leg+1,foot=leg+2;
  capsule(arm,j(arm),j(fore),.091,shirt);capsule(fore,j(fore),j(hand),.068,skin);ell(hand,j(hand),[.075,.09,.064],skin);
  capsule(leg,j(leg),j(shin),.103,pants);capsule(shin,j(shin),j(foot),.079,pants);const f=j(foot);ell(foot,[f[0],.087,f[2]+.075],[.091,.085,.168],'#26394a');ell(foot,[f[0],.029,f[2]+.075],[.095,.027,.171],'#f0e2bf');
 }
 const g=mergeGeometries(parts)!;parts.forEach(p=>p.dispose());g.computeBoundingSphere();townPeople.set(key,g);return g
}
const rest=(a:number,b:number)=>vector(joints[b].p).sub(vector(joints[a].p)).normalize();
const qx=new T.Vector3(1,0,0);
const armRest=[rest(4,5),rest(6,7)],foreRest=[rest(5,16),rest(7,17)],legRest=[rest(8,9),rest(11,12)],shinRest=[rest(9,10),rest(12,13)];
const align=(from:T.Vector3,to:T.Vector3)=>new T.Quaternion().setFromUnitVectors(from,to.clone().normalize());
// Foot trajectory: stance moves backwards at gait velocity; swing lifts and returns with eased endpoints.
export function gaitFoot(t:number,side:number,speed=1.2){const period=T.MathUtils.clamp(1.18-(speed-.9)*.12,.88,1.4),u=((t/period+side*.5)%1+1)%1,stance=.62,travel=Math.min(.72,speed*period*stance),swing=u<stance?0:(u-stance)/(1-stance);const z=u<stance?travel*(.5-u/stance):travel*(-.5+smooth(0,1,swing));const lift=u<stance?0:Math.sin(Math.PI*swing)**1.45*.115;return {z,lift,stance:u<stance,pitch:u<stance?.11*Math.sin(2*Math.PI*u/stance):-.19*Math.sin(Math.PI*swing)}}
const thighLength=vector(joints[9].p).distanceTo(vector(joints[8].p)),shinLength=vector(joints[10].p).distanceTo(vector(joints[9].p));
function solveLeg(bs:T.Bone[],side:number,footPath:{z:number;lift:number;pitch:number},bob:number){
 const sign=side===0?-1:1,leg=side===0?8:11,shin=leg+1,foot=leg+2;
 // Local two-link IK: the ankle is held to a ground-relative path and the knee bends toward the walking direction.
 const target=new T.Vector3(sign*.045,-(joints[leg].p[1]-joints[foot].p[1])-bob+footPath.lift,footPath.z);
 const dist=T.MathUtils.clamp(target.length(),.16,thighLength+shinLength-.005),dir=target.clone().normalize(),pole=new T.Vector3(0,0,1).addScaledVector(dir,-dir.z).normalize();
 const along=(thighLength*thighLength-shinLength*shinLength+dist*dist)/(2*dist),bend=Math.sqrt(Math.max(0,thighLength*thighLength-along*along)),knee=dir.clone().multiplyScalar(along).addScaledVector(pole,bend),actual=dir.clone().multiplyScalar(dist);
 const thigh=align(legRest[side],knee),shinQ=align(shinRest[side],actual.sub(knee).applyQuaternion(thigh.clone().invert()));bs[leg].quaternion.copy(thigh);bs[shin].quaternion.copy(shinQ);bs[foot].quaternion.copy(shinQ.clone().invert().multiply(thigh.clone().invert()));bs[foot].rotateX(footPath.pitch)
}
export function poseCharacter(bs:T.Bone[],t:number,i:number,moving:boolean,talking:boolean,worker:boolean,speaking:boolean,mouth:number,look=0,speed=1.2,signal=false,work?:WorkAction,effort=1,motion=1,crouch=0,reach=0){
 const movement=moving?T.MathUtils.clamp(motion,0,1):0;const period=T.MathUtils.clamp(1.18-(speed-.9)*.12,.88,1.4),walk=t/period*2*Math.PI+i*.4,wave=Math.sin(walk),breath=Math.sin(t*1.7+i),gesture=Math.sin(t*2.4+i),beat=Math.sin(t*1.31+i*.7),capture=moving?capturedWalk(t+i*.07,speed):null,bob=moving?(-.035+(capture?.[4]??0)*.020)*movement:breath*.004;
 bs[0].position.copy(offsets[0]);const squat=T.MathUtils.clamp(crouch,0,1)*.22;bs[0].position.y+=bob-squat;bs[0].position.x=moving?wave*.013*movement:beat*.015;bs[0].rotation.y=moving?wave*.058*movement:beat*.024;
 bs[1].rotation.set(moving?.055*movement:worker?.09:talking?-.015+beat*.018:0,moving?-wave*.076*movement:gesture*.035,moving?wave*.025*movement:breath*.012);
 for(let side=0;side<2;side++){const sign=side===0?-1:1,arm=side===0?4:6,fore=arm+1,hand=side===0?16:17,swing=Math.sin(walk+side*Math.PI);const gest=talking?(speaking?side===i%2?.5+.35*gesture:.15+.12*beat:.05+.03*beat):0;
 const upper=align(armRest[side],new T.Vector3(sign*(.115+gest*.21),-1,worker?.46:gest*.58));upper.premultiply(new T.Quaternion().setFromAxisAngle(qx,moving?-(capture?.[side*2]??0)*.75*movement:worker?-.40+Math.sin(t*3.1+side*1.7)*.29:-gest*.40));bs[arm].quaternion.copy(upper);
 const worldTarget=new T.Vector3(sign*(.08+gest*.15),-1,worker?.70+.40*Math.sin(t*3.1+side*1.7):moving?Math.tan(Math.max(-.5,Math.min(.65,capture?.[side*2+1]??0))):talking?gest*.95:.08).normalize().applyQuaternion(upper.clone().invert());bs[fore].quaternion.copy(align(foreRest[side],worldTarget));bs[hand].rotation.set(worker?-.12+Math.sin(t*3.1+side)*.09:talking?gesture*.12:0,sign*(.06+gest*.14),gest*.10);
 if(signal&&side===1){const wave=Math.sin(t*4)*.12;const raised=align(armRest[side],new T.Vector3(.65,.10,.66));bs[arm].quaternion.copy(raised);bs[fore].quaternion.copy(align(foreRest[side],new T.Vector3(.12,.82,.16+wave).applyQuaternion(raised.clone().invert())));}
 const foot=gaitFoot(t+i*.07,side,speed),restZ=side===i%2?.055:-.032;solveLeg(bs,side,{z:restZ+(foot.z-restZ)*movement,lift:foot.lift*movement,pitch:foot.pitch*movement},bob-squat)}
 // Task-specific upper-body poses. Existing planted foot IK remains in effect.
 if(work){
  const blend=T.MathUtils.clamp(effort,0,1),swing=Math.sin(t*4.8),bend=work==='dig'? .32+.15*swing:work==='hammer'?.13:work==='paint'?.24:work==='inspect'?.14:.04;
  bs[1].rotation.x=T.MathUtils.lerp(bs[1].rotation.x,bend+Math.min(1,crouch)*.48,blend);
  for(let side=0;side<2;side++){const sign=side?1:-1,arm=side?6:4,fore=arm+1;
   const target=work==='carry'?new T.Vector3(sign*.25,-.55-crouch*.48,.7+reach*.42):work==='dig'?new T.Vector3(sign*.25,-.85,.45+.16*swing):work==='hammer'&&side?new T.Vector3(.25,-.34+.75*swing,.82):work==='paint'?new T.Vector3(sign*.22,-.95,.38):work==='signal'&&side?new T.Vector3(.65,.65,.55):new T.Vector3(sign*.28,-.85,.25);
   const upper=align(armRest[side],target);bs[arm].quaternion.slerp(upper,blend);
   const lower=work==='carry'?new T.Vector3(-sign*.2,.12-crouch*.75,.95+reach*.35):work==='hammer'&&side?new T.Vector3(.05,.35+.55*swing,.71):work==='signal'&&side?new T.Vector3(.1,.9,.25):work==='inspect'?new T.Vector3(-sign*.2,.28,.85):new T.Vector3(-sign*.13,-.75,.5);
   bs[fore].quaternion.slerp(align(foreRest[side],lower.applyQuaternion(bs[arm].quaternion.clone().invert())),blend);const hand=side===0?16:17;bs[hand].rotation.set(work==='hammer'&&side?-.25+.30*swing:work==='paint'?-.20:work==='carry'?.15:work==='dig'?-.20+.10*swing:work==='signal'&&side?.20*Math.sin(t*5):.08,sign*(work==='carry'?.18:.09),work==='signal'&&side?.22*Math.sin(t*4):.06);
  }
 }
 bs[2].rotation.set(talking?-.035+beat*.037:work==='inspect'?.27:work==='dig'?.18+Math.sin(t*4.8)*.08:worker?.12:breath*.013,look+(work==='signal'?.18*Math.sin(t*1.7):0),talking?gesture*.027:work==='inspect'?.035*Math.sin(t*2):0);
 const viseme=T.MathUtils.clamp(mouth,0,1),syllable=.69+.31*Math.sin(t*12.1+Math.sin(t*3.2)),open=speaking?(.025+.118*viseme)*syllable:0;bs[3].rotation.x=-open;
 // Irregular blink intervals, paired upper/lower lids and small independent eye saccades.
 const interval=3.8+(i%5)*.33,blinkPhase=((t+i*1.37)%interval+interval)%interval,blink=blinkPhase<.18?Math.sin(blinkPhase/.18*Math.PI)**.7:0;
 for(const n of [14,15]){bs[n].position.copy(offsets[n]);bs[n].position.y-=.012*blink;bs[n].scale.set(1,1,1)}
 for(const n of [24,25]){bs[n].position.copy(offsets[n]);bs[n].position.y+=.005*blink}
 const glance=Math.sin(t*.97+i)+.28*Math.sin(t*2.7+i),eyeYaw=T.MathUtils.clamp(look*.20+glance*.073,-.20,.20);for(const n of [22,23])bs[n].rotation.set((worker?.10:0)+.025*Math.sin(t*1.38+i),eyeYaw,0);
 const expression=talking?(speaking?.48+.32*gesture:.32):work==='signal'?.54:work==='inspect'?.17+.10*beat:worker?.12:.19+.07*beat,raise=talking?.005+.004*beat:work==='signal'?.006:work==='dig'?-.004:0;for(const n of [18,19]){bs[n].position.copy(offsets[n]);bs[n].position.y+=.005*expression+raise*(n===18?1:.75)}for(const n of [20,21]){bs[n].position.copy(offsets[n]);bs[n].position.y+=.007*expression-.004*open;bs[n].position.x+=(n===20?-1:1)*(.005*expression-.0015*viseme)}
}
export function ambientPoseInterval(quality:'performance'|'balanced'|'ultra',distance:number){return distance>18?1/8:distance>9?(quality==='performance'?1/10:1/15):quality==='performance'?1/15:1/24}
// Interpolate sampled ambient skeletal motion without re-running IK every rendered frame.
export function blendCharacterPose(bones:T.Bone[],target:T.Bone[],alpha:number){for(let i=0;i<bones.length;i++){bones[i].position.lerp(target[i].position,alpha);bones[i].quaternion.slerp(target[i].quaternion,alpha);bones[i].scale.lerp(target[i].scale,alpha)}}
export type CharacterActivity={moving:boolean;talking?:boolean;signal?:boolean;speaking?:boolean;mouth?:number;time?:number;speed?:number;work?:WorkAction;effort?:number;motion?:number;crouch?:number;reach?:number};
export function Person({x,y=0,z,i=0,moving=false,talking=false,worker=false,rotation=0,speaking=false,mouth=0,detail,phase,female=false,speed=1.2,activity,ambient=false,handAnchor,outfit="default"}:{x:number;y?:number;z:number;i?:number;moving?:boolean;talking?:boolean;worker?:boolean;rotation?:number;speaking?:boolean;mouth?:number;detail?:boolean;phase?:number;female?:boolean;speed?:number;activity?:(t:number)=>CharacterActivity;ambient?:boolean;handAnchor?:{current:T.Mesh|null};outfit?:Outfit}){
 const quality=useVisualQuality(),high=detail??(quality==='ultra'||quality==='balanced'&&!ambient);
 const model=useMemo(()=>{const bs=skeleton();const mesh=new T.SkinnedMesh(geometry(i,worker,high,female,outfit),characterMaterial(high));mesh.add(bs[0]);mesh.bind(new T.Skeleton(bs));mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),1.65);mesh.frustumCulled=true;return {mesh,bs,target:skeleton()}},[i,worker,high,female,outfit]);
 useEffect(()=>()=>model.mesh.skeleton.dispose(),[model]);const r=useRef<T.Group>(null),smoothMouth=useRef(0),smoothLook=useRef(0),world=useMemo(()=>new T.Vector3(),[]),handPosition=useMemo(()=>new T.Vector3(),[]),otherHand=useMemo(()=>new T.Vector3(),[]),lastPose=useRef(-1);
 useEffect(()=>{lastPose.current=-1},[model]);
 useFrame(({clock,camera},delta)=>{const raw=phase===undefined?clock.elapsedTime:phase, sampled=ambient&&phase===undefined;let distance=0,interval=0; if(sampled){r.current?.getWorldPosition(world);distance=world.distanceTo(camera.position);interval=ambientPoseInterval(quality,distance)}const first=lastPose.current<0||raw<lastPose.current,refresh=!sampled||first||raw-lastPose.current>=interval;if(!refresh&&distance>18&&!handAnchor)return;const a=activity?.(raw),t=a?.time??raw,move=a?.moving??moving,talk=a?.talking??talking,voice=a?.speaking??speaking;let look=Math.sin(t*.65+i)*.065;if(talk&&r.current&&!ambient){world.copy(camera.position);r.current.worldToLocal(world);const yaw=Math.atan2(world.x,world.z);look=T.MathUtils.clamp(Math.atan2(Math.sin(yaw),Math.cos(yaw)),-.65,.65)}smoothMouth.current=T.MathUtils.damp(smoothMouth.current,voice?(a?.mouth??(a?.speaking?.62:mouth)):0,13,Math.min(delta,.1));smoothLook.current=T.MathUtils.damp(smoothLook.current,look,8,Math.min(delta,.1));if(refresh){poseCharacter(sampled?model.target:model.bs,t,i,move,talk,worker,voice,smoothMouth.current,smoothLook.current,a?.speed??speed,a?.signal,a?.work,a?.effort,a?.motion,a?.crouch,a?.reach);lastPose.current=raw}
 if(sampled)blendCharacterPose(model.bs,model.target,first||distance>18?1:1-Math.exp(-Math.min(delta,.1)*Math.max(18,2.8/interval)));model.bs[2].scale.setScalar(1);
 if(handAnchor?.current?.parent&&a?.work){const tool=handAnchor.current;model.mesh.updateWorldMatrix(true,true);model.bs[17].getWorldPosition(handPosition);if(a.work==='carry'||a.work==='inspect'){model.bs[16].getWorldPosition(otherHand);handPosition.lerp(otherHand,.5)}tool.parent?.worldToLocal(handPosition);tool.position.copy(handPosition);tool.position.z+=a.work==='carry'?.055:.035;tool.position.y-=a.work==='carry'?.075:0;tool.rotation.x=a.work==='hammer'?Math.sin(t*4.8)*.6:0}
 });
 return <group ref={r} position={[x,y,z]} rotation={[0,moving?Math.PI/2:rotation,0]} scale={[(female?.91:1)+((i%3)-1)*.045,(female?.89:.94)+(i%5)*.025,1+((i%3)-1)*.035]}><Contact x={0} z={0} y={.012} w={.43} l={.44}/><primitive object={model.mesh} dispose={null}/></group>
}
export {skeleton as characterSkeleton};
