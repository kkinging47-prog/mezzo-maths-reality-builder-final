import { Label } from '../vr/PhoneViewer';
import { Line } from '@react-three/drei';
import type { LabId, Values } from './model';
import { fn, rolls, transform } from './model';
type Point=[number,number];
type Stroke={points:Point[];color:string};
type Block={x:number;y:number;w:number;h:number;color:string};
const blue='#2563eb',green='#0f9f80',orange='#e48027',grey='#9aafc3';
const triangle:Point[]=[[1,1],[2,1],[1,2],[1,1]];
export function plot(id:LabId,v:Values):{lines:Stroke[];blocks:Block[];extent:number;grid:boolean} {
 const lines:Stroke[]=[],blocks:Block[]=[];let extent=8,grid=false;
 const line=(points:Point[],color=blue)=>lines.push({points,color});
 const block=(x:number,y:number,w:number,h:number,color=blue)=>blocks.push({x,y,w,h,color});
 if(id==='vectors'){grid=true;extent=9;const [a,b,c,d]=v;line([[0,0],[a,b]],blue);line([[a,b],[a+c,b+d]],orange);line([[0,0],[a+c,b+d]],green);for(const [x,y,dx,dy,color] of [[a,b,a,b,blue],[a+c,b+d,c,d,orange],[a+c,b+d,a+c,b+d,green]] as [number,number,number,number,string][]){const len=Math.hypot(dx,dy);if(len){const u=dx/len,w=dy/len;line([[x-u*.6-w*.3,y-w*.6+u*.3],[x,y],[x-u*.6+w*.3,y-w*.6-u*.3]],color)}}}
 if(id==='transformations'){grid=true;extent=8;line(triangle,blue);line(triangle.map(p=>transform(p,v[0],v[1])),green)}
 if(id==='trigonometry'){grid=true;extent=9;line([[0,0],[v[0],0],[v[0],v[1]],[0,0]],blue);line([[v[0]-.4,0],[v[0]-.4,.4],[v[0],.4]],orange)}
 if(id==='functions'){grid=true;extent=12;const [k,a,b]=v;let chunk:Point[]=[];for(let x=-8;x<=8;x+=.1){const y=fn(k,a,b,x);if(Math.abs(y)<=extent){chunk.push([x,y])}else if(chunk.length){line(chunk);chunk=[]}}if(chunk.length)line(chunk);const y=fn(k,a,b,2);if(Math.abs(y)<=extent)block(2,y,.24,.24,orange)}
 if(id==='probability'){const counts=rolls(v[0],v[2]);extent=8;const scale=6/Math.max(1,...counts);counts.forEach((n,i)=>block(i*2-5,-3+n*scale/2,1.35,n*scale,i+1===v[1]?orange:blue));line([[-6,-3],[6,-3]],grey)}
 if(id==='algebra'){extent=9;line([[-7,0],[7,0]],grey);line([[-1,-4],[0,0],[1,-4],[-1,-4]],grey);for(let i=0;i<v[0];i++)block(-6.6+i*1.15,1.1,1,1.1,blue);for(let i=0;i<v[1];i++)block(-6.6+i*.72,2.2,.58,.58,orange);for(let i=0;i<v[2];i++)block(1.2+(i%5)*1.1,.55+Math.floor(i/5)*.8,.8,.65,green)}
 if(id==='modelling'){extent=9;line([[-7,-1],[7,-1]],grey);const d=v[0]*v[1],x=-7+14*d/60;block(x,-.15,1.2,.85,blue);line([[-7,-2],[x,-2]],green);for(let i=0;i<=6;i++)line([[-7+i*14/6,-1],[-7+i*14/6,-1.35]],grey)}
 if(id==='counting'){extent=8;for(let i=0;i<v[0];i++)block(-6+(i%10)*1.3,2-Math.floor(i/10)*1.3,.9,.9,blue);for(let i=0;i<v[1];i++)block(-6+(i%10)*1.3,-2-Math.floor(i/10)*1.3,.9,.9,orange)}
 if(id==='groups'){extent=8;for(let row=0;row<v[1];row++)for(let col=0;col<v[0];col++)block((col-(v[0]-1)/2)*1.35,((v[1]-1)/2-row)*1.35,1,1,row%2?orange:blue)}
 if(id==='area'){extent=8;const [a,b]=v;for(let i=0;i<a;i++)for(let j=0;j<b;j++)block(i-(a-1)/2,j-(b-1)/2,.92,.92,(i+j)%2?'#74bcfa':blue);line([[-a/2,-b/2],[a/2,-b/2],[a/2,b/2],[-a/2,b/2],[-a/2,-b/2]],orange)}
 if(id==='measurement'){extent=9;const [s,l]=v;block(0,-1,15,1.2,'#efb749');for(let i=0;i<=15;i++)line([[i-7.5,-.4],[i-7.5,i%5===0?.3:0]],grey);block(s+l/2-7.5,1.1,l,.6,blue)}
 if(id==='data'){extent=8;const scale=6/Math.max(...v);v.forEach((n,i)=>block(i*3-3,-3+n*scale/2,2,n*scale,[blue,orange,green][i]));line([[-6,-3],[6,-3]],grey)}
 if(id==='sequence'){extent=8;const [a,d]=v;const scale=6/(a+4*d);for(let i=0;i<5;i++)block(i*2.5-5,-3+(a+i*d)*scale/2,1.7,(a+i*d)*scale,blue);line([[-6,-3],[6,-3]],grey)}
 if(id==='finance'){extent=8;const scale=6/Math.max(...v);v.forEach((n,i)=>block(i*5-2.5,-3+n*scale/2,3,n*scale,[blue,orange][i]));line([[-6,-3],[6,-3]],grey)}
 if(id==='angle'){extent=8;const a=v[0]*Math.PI/180;line([[-6,0],[6,0]],grey);line([[0,0],[6*Math.cos(a),6*Math.sin(a)]],blue);line(Array.from({length:37},(_,i)=>[3*Math.cos(a*i/36),3*Math.sin(a*i/36)]),orange);for(let i=0;i<=180;i+=15){const t=i*Math.PI/180;line([[5.5*Math.cos(t),5.5*Math.sin(t)],[6*Math.cos(t),6*Math.sin(t)]],grey)}}
 if(id==='circle'){extent=12;const r=v[0];line(Array.from({length:65},(_,i)=>[r*Math.cos(i*Math.PI/32),r*Math.sin(i*Math.PI/32)]),blue);line([[-r,0],[r,0]],green);line([[0,0],[r/Math.sqrt(2),r/Math.sqrt(2)]],orange)}
 return {lines,blocks,extent,grid};
}
function Solid({id,v}:{id:LabId;v:Values}){
 if(id==='geometry'){const [s,n]=v,sz=.55+n*.38;return <mesh position={[0,1.1,0]} rotation={[.13,.3,0]}>{s===0?<boxGeometry args={[sz,sz,sz]}/>:s===1?<boxGeometry args={[sz*1.35,sz,sz*.65]}/>:s===2?<cylinderGeometry args={[sz*.55,sz*.55,sz*1.4,40]}/>:s===3?<coneGeometry args={[sz*.7,sz*1.55,40]}/>:<sphereGeometry args={[sz*.7,32,20]}/>}<meshStandardMaterial color={blue} roughness={.35}/></mesh>}
 if(id==='fractions'){const [d,n]=v;return <group position={[0,1.1,0]} rotation={[Math.PI/2,0,0]}>{Array.from({length:d},(_,i)=><mesh key={i}><cylinderGeometry args={[1.45,1.45,.27,Math.max(5,Math.ceil(48/d)),1,false,i*2*Math.PI/d+.02,2*Math.PI/d-.04]}/><meshStandardMaterial color={i<n?blue:'#d1dce5'}/></mesh>)}</group>}
 const [r,h,w]=v,rr=.25+r*.16,hh=.35+h*.14;return <group position={[0,1.1-hh/2,0]}><mesh position={[0,hh/2,0]}><cylinderGeometry args={[rr,rr,hh,36,1,true]}/><meshStandardMaterial color="#71b8e7" transparent opacity={.3} side={2} depthWrite={false}/></mesh><mesh position={[0,0,0]}><cylinderGeometry args={[rr,rr,.04,36]}/><meshStandardMaterial color="#265c86"/></mesh>{w>0&&<mesh position={[0,hh*w/200,0]}><cylinderGeometry args={[rr*.97,rr*.97,hh*w/100,36]}/><meshStandardMaterial color="#139dcc" transparent opacity={.82}/></mesh>}</group>
}
export function LabScene({id,v}:{id:LabId;v:Values}){
 if(['geometry','fractions','mensuration'].includes(id))return <group><mesh rotation={[-Math.PI/2,0,0]} position={[0,-.24,0]}><circleGeometry args={[4.2,44]}/><meshStandardMaterial color="#d9e9f1" roughness={.9}/></mesh><Solid id={id} v={v}/><mesh position={[0,-.12,0]}><cylinderGeometry args={[1.9,2,.2,48]}/><meshStandardMaterial color="#304c69"/></mesh></group>;
 const {lines,blocks,extent,grid}=plot(id,v),scale=1.65/extent;
 return <group position={[0,1.1,0]}><mesh position={[0,0,-.08]}><boxGeometry args={[3.55,3.55,.08]}/><meshStandardMaterial color="#f1f7ff"/></mesh>
 {grid&&Array.from({length:extent*2+1},(_,i)=>{const x=(i-extent)*scale;return <group key={i}><Line points={[[x,-1.65,0],[x,1.65,0]]} color={i===extent?'#52677d':'#c8d7e4'} lineWidth={i===extent?1.7:.65}/><Line points={[[-1.65,x,0],[1.65,x,0]]} color={i===extent?'#52677d':'#c8d7e4'} lineWidth={i===extent?1.7:.65}/></group>})}
 {lines.map((l,i)=><Line key={i} points={l.points.map(([x,y])=>[x*scale,y*scale,.06])} color={l.color} lineWidth={3}/>)}
 {id==='probability'&&rolls(v[0],v[2]).map((n,i)=><group key={i} position={[(i*2-5)*scale,-3*scale-.16,.14]}><Label text={String(i+1)} size={[.28,.23]} bg="#234362"/></group>)}
 {id==='probability'&&rolls(v[0],v[2]).map((n,i)=><group key={i} position={[(i*2-5)*scale,(-3+n*6/Math.max(1,...rolls(v[0],v[2])))*scale+.12,.14]}><Label text={String(n)} size={[.27,.19]} bg="#234362"/></group>)}
 {id==='measurement'&&Array.from({length:16},(_,i)=><group key={i} position={[(i-7.5)*scale,-1.65*scale,.14]}><Label text={String(i)} size={[.15,.14]} bg="#304c69"/></group>)}
 {id==='data'&&v.map((n,i)=><group key={i} position={[(i*3-3)*scale,(-3+n*6/Math.max(...v))*scale+.13,.14]}><Label text={String(n)} size={[.28,.18]} bg="#304c69"/></group>)}
 {id==='sequence'&&Array.from({length:5},(_,i)=><group key={i} position={[(i*2.5-5)*scale,(-3+(v[0]+i*v[1])*6/(v[0]+4*v[1]))*scale+.13,.14]}><Label text={String(v[0]+i*v[1])} size={[.25,.18]} bg="#304c69"/></group>)}
 {blocks.filter(b=>b.h>0).map((b,i)=><mesh key={i} position={[b.x*scale,b.y*scale,.06]}><boxGeometry args={[b.w*scale,b.h*scale,.12]}/><meshStandardMaterial color={b.color}/></mesh>)}</group>
}
