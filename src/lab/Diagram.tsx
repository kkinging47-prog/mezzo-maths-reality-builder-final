import { plot } from './Scene';
import { rolls, shapeNames, type LabId, type Values } from './model';
export function Diagram({id,v}:{id:LabId;v:Values}){
 const {lines,blocks,extent,grid}=plot(id,v);const x=(n:number)=>180+n*140/extent,y=(n:number)=>155-n*140/extent;
 const [a,b,c]=v;
 return <svg className="lab-diagram" viewBox="0 0 360 310" role="img" aria-label={id+' experiment diagram'}>
 <defs><linearGradient id="solid-shading"><stop stopColor="#1c75d8"/><stop offset="1" stopColor="#65c1ed"/></linearGradient></defs>
 <rect width="360" height="310" rx="15" fill="#eff7ff"/>
 {id==='fractions'&&Array.from({length:a},(_,i)=>{const start=i*2*Math.PI/a-Math.PI/2+.015,end=(i+1)*2*Math.PI/a-Math.PI/2-.015;return <path key={i} d={`M180 155 L${180+110*Math.cos(start)} ${155+110*Math.sin(start)} A110 110 0 0 1 ${180+110*Math.cos(end)} ${155+110*Math.sin(end)} Z`} fill={i<b?'#2563eb':'#cbd9e5'} stroke="white" strokeWidth="2"/>})}
 {id==='geometry'&&<g transform={`translate(180 150) scale(${.65+b*.18})`}>
 {a<2?<g transform={a===1?'scale(1.35 .75)':''}><path d="M-80 -45 L-25 -95 L95 -95 L40 -45Z" fill="#8dd5fc" stroke="#155ba5"/><path d="M40 -45L95 -95V35L40 85Z" fill="#155ba5"/><rect x="-80" y="-45" width="120" height="130" fill="url(#solid-shading)" stroke="#155ba5"/></g>:a===2?<g><path d="M-80 -65V65 A80 22 0 0 0 80 65V-65Z" fill="url(#solid-shading)"/><ellipse cy="-65" rx="80" ry="22" fill="#9bdcff" stroke="#155ba5"/></g>:a===3?<g><path d="M0 -100 L-85 65 A85 25 0 0 0 85 65Z" fill="url(#solid-shading)" stroke="#155ba5"/><ellipse cy="65" rx="85" ry="25" fill="none" stroke="#155ba5"/></g>:<circle r="92" fill="url(#solid-shading)" stroke="#155ba5"/>}
 <text y="115" textAnchor="middle" fill="#234362" fontSize="14">{shapeNames[a]}</text></g>}
 {id==='mensuration'&&(()=>{const r=15+a*12,h=30+b*13,top=245-h,water=245-h*c/100;return <g><path d={`M${180-r} ${top}V245 A${r} 17 0 0 0 ${180+r} 245V${top}`} fill="#dbeafa" stroke="#31648b"/>{c>0&&<><path d={`M${180-r} ${water}V245 A${r} 17 0 0 0 ${180+r} 245V${water}Z`} fill="#30a8d7"/><ellipse cx="180" cy={water} rx={r} ry="17" fill="#75d5ed"/></>}<ellipse cx="180" cy={top} rx={r} ry="17" fill="none" stroke="#31648b"/><text x="180" y="285" textAnchor="middle" fill="#234362" fontSize="15">{a} cm radius · {b} cm height · {c}% full</text></g>})()}
 {grid&&Array.from({length:extent*2+1},(_,i)=>{const n=i-extent;return <g key={i}><path d={`M${x(n)} 15V295 M40 ${y(n)}H320`} stroke={n===0?'#70849b':'#d4e1ee'} strokeWidth={n===0?1.5:.6}/>{n!==0&&n%2===0&&<><text x={x(n)} y={y(0)+13} fontSize="9" textAnchor="middle" fill="#536c80">{n}</text><text x={x(0)-6} y={y(n)+3} fontSize="9" textAnchor="end" fill="#536c80">{n}</text></>}</g>})}
 {lines.map((l,i)=><polyline key={i} points={l.points.map(p=>x(p[0])+','+y(p[1])).join(' ')} stroke={l.color} strokeWidth="3" fill="none" strokeLinejoin="round"/>)}
 {blocks.map((b,i)=><rect key={i} x={x(b.x-b.w/2)} y={y(b.y+b.h/2)} width={b.w*140/extent} height={b.h*140/extent} rx="2" fill={b.color}/>)}
 {id==='probability'&&rolls(a,c).map((n,i)=><g key={i}><text x={x(i*2-5)} y={y(-3)+17} textAnchor="middle" fontSize="15" fill="#294764">{i+1}</text><text x={x(i*2-5)} y={y(-3+n*6/Math.max(1,...rolls(a,c)))-8} textAnchor="middle" fill="#294764" fontSize="14">{n}</text></g>)}
 {id==='measurement'&&Array.from({length:16},(_,i)=><text key={i} x={x(i-7.5)} y={y(-1.3)} textAnchor="middle" fontSize="10" fill="#173551">{i}</text>)}
 {id==='data'&&v.map((n,i)=><g key={i}><text x={x(i*3-3)} y={y(-3)+15} textAnchor="middle" fontSize="12" fill="#234362">{['Mangoes','Oranges','Bananas'][i]}</text><text x={x(i*3-3)} y={y(-3+n*6/Math.max(...v))-6} textAnchor="middle" fontSize="14" fill="#234362">{n}</text></g>)}
 {id==='sequence'&&Array.from({length:5},(_,i)=><text key={i} x={x(i*2.5-5)} y={y(-3+(a+i*b)*6/(a+4*b))-6} textAnchor="middle" fontSize="14" fill="#234362">{a+i*b}</text>)}
 {id==='finance'&&v.map((n,i)=><text key={i} x={x(i*5-2.5)} y={y(-3+n*6/Math.max(...v))-5} textAnchor="middle" fontSize="16" fill="#234362">{n}</text>)}
 {id==='angle'&&<text x="180" y="200" textAnchor="middle" fontSize="18" fill="#234362">{a}°</text>}
 {id==='circle'&&<text x="180" y="285" textAnchor="middle" fontSize="16" fill="#234362">Radius {a} cm</text>}
 {id==='area'&&<text x="180" y="285" textAnchor="middle" fontSize="16" fill="#234362">{a} × {b} square-unit grid</text>}
 {id==='algebra'&&<><text x="93" y="255" textAnchor="middle" fill="#234362" fontSize="14">{a}x + {b}</text><text x="265" y="255" textAnchor="middle" fill="#234362" fontSize="14">{c}</text></>}
 {id==='modelling'&&<text x="180" y="235" textAnchor="middle" fill="#234362" fontSize="15">Journey: {a*b} km of 60 km</text>}
 </svg>
}
