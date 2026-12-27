import {useMemo} from 'react';
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Contact} from './realism';
const colors=['#35546e','#d8e1e6','#a63c32','#c4a26b','#53695c','#7e858b'];
const cache=new Map<string,{body:T.BufferGeometry;trim:T.BufferGeometry;glass:T.BufferGeometry}>();
const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.38,side:T.DoubleSide});
const trimMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.66});
const glassMat=new T.MeshStandardMaterial({color:'#263f4d',roughness:.13,metalness:.45,side:T.DoubleSide});
// Cross sections are width, base and shoulder/roof height along length; connected with smooth normals.
function loft(rows:number[][]){const pos:number[]=[],ind:number[]=[];for(const [z,w,low,high] of rows){for(const [x,y] of [[-w,low],[-w,high-.12],[-w*.8,high],[w*.8,high],[w,high-.12],[w,low]])pos.push(x,y,z)}
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<6;j++){const a=i*6+j,b=i*6+(j+1)%6,c=b+6,d=a+6;ind.push(a,b,d,b,c,d)}
 for(let j=1;j<5;j++){ind.push(0,j+1,j);const a=(rows.length-1)*6;ind.push(a,a+j,a+j+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ind);g.computeVertexNormals();return g}
export function model(i:number){const key=String(i%12);if(cache.has(key))return cache.get(key)!;const suv=i%4===0,c=colors[i%6],body:T.BufferGeometry[]=[],trim:T.BufferGeometry[]=[];
 function add(g:T.BufferGeometry,list:T.BufferGeometry[],p:number[],color:string,rot=0){g.rotateZ(rot);g.translate(p[0],p[1],p[2]);if(!g.index){const ix=Array.from({length:g.attributes.position.count},(_,i)=>i);g.setIndex(ix)} // only position, normals, colour in all parts
 for(const a of Object.keys(g.attributes))if(a!=='position'&&a!=='normal')g.deleteAttribute(a);
 const col=new T.Color(color),colors=new Float32Array(g.attributes.position.count*3);for(let n=0;n<colors.length;n+=3)colors.set([col.r,col.g,col.b],n);g.setAttribute('color',new T.BufferAttribute(colors,3));list.push(g)}
 const box=(s:number[],p:number[],color:string,list=trim)=>add(new T.BoxGeometry(s[0],s[1],s[2]),list,p,color);
 add(loft([[-2.08,.68,.4,.77],[-1.82,.89,.36,.97],[-.8,.91,.36,1.01],[.7,.91,.36,.98],[1.6,.86,.37,.89],[2.08,.68,.42,.74]]),body,[0,0,0],c);
 const roof=suv?1.82:1.57;
 const glass=loft([[-1.52,.65,.93,.99],[-1.03,.73,.94,roof-.08],[.48,.72,.94,roof-.08],[1.1,.65,.94,.98]]);
 add(loft([[-1.06,.58,roof-.12,roof-.07],[-.84,.68,roof-.10,roof],[.34,.67,roof-.10,roof],[.57,.56,roof-.11,roof-.08]]),body,[0,0,0],c);
 for(const s of [-1,1]){for(const z of [-1.27,1.27]){add(new T.CylinderGeometry(.38,.38,.23,16),trim,[s*.87,.39,z], '#202326',Math.PI/2);add(new T.CylinderGeometry(.23,.23,.025,12),trim,[s*.995,.39,z],'#b1b8be',Math.PI/2);for(let n=0;n<5;n++){const a=n*Math.PI*2/5;box([.026,.035,.035],[s*1.014,.39+Math.cos(a)*.15,z+Math.sin(a)*.15],'#4a4e50')}}
 box([.31,.15,.08],[s*.55,.71,2.045],'#f8f2d5');box([.32,.14,.08],[s*.53,.72,-2.045],'#a31420');box([.23,.12,.2],[s*.925,1.08,.66],c,body);box([.035,.045,.22],[s*.917,.94,-.22],'#293840')}
 box([.79,.18,.065],[0,.55,2.08],'#22272b');for(let j=0;j<4;j++)box([.77,.014,.07],[0,.5+j*.045,2.117],'#707678');box([.48,.13,.04],[0,.44,-2.08],'#e7e1cf');
 const res={body:mergeGeometries(body)!,trim:mergeGeometries(trim)!,glass};body.forEach(g=>g.dispose());trim.forEach(g=>g.dispose());cache.set(key,res);return res}
export function Car({x,z,angle=0,i=0}:{x:number;z:number;angle?:number;i?:number}){const m=useMemo(()=>model(i),[i]);return <group position={[x,0,z]} rotation={[0,angle*Math.PI/180,0]}><Contact x={0} z={0} w={1.95} l={4.2} y={.15}/><mesh geometry={m.body} material={metal} dispose={null}/><mesh geometry={m.trim} material={trimMat} dispose={null}/><mesh geometry={m.glass} material={glassMat} dispose={null}/></group>}
