import * as T from 'three';
import type {SceneWeather} from './constructionSequence';
export type GroundSurface='asphalt'|'earth'|'grass'|'concrete'|'roof'|'timber'|'water';
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const byte=(x:number)=>Math.round(clamp(x)*255);
const fade=(x:number)=>x*x*(3-2*x);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
function hash(x:number,y:number,seed:number){let h=Math.imul(x+79,374761393)^Math.imul(y+127,668265263)^Math.imul(seed+1,2246822519);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295}
function noise(u:number,v:number,n:number,seed:number){const x=u*n,y=v*n,ix=Math.floor(x),iy=Math.floor(y),a=fade(x-ix),b=fade(y-iy),wrap=(q:number)=>((q%n)+n)%n;const h=(i:number,j:number)=>hash(wrap(i),wrap(j),seed);return mix(mix(h(ix,iy),h(ix+1,iy),a),mix(h(ix,iy+1),h(ix+1,iy+1),a),b)}
const types:GroundSurface[]=['asphalt','earth','grass','concrete','roof','timber','water'];
// Periodic multiscale material samples: no network, repeat seams or photographed assets.
export function groundSample(kind:GroundSurface,u:number,v:number){const seed=types.indexOf(kind)+12,n=noise(u,v,5,seed),m=noise(u,v,19,seed+1),f=noise(u,v,83,seed+2);let height=.5,a=.85,r=.86,red=1,green=1,blue=1;
 if(kind==='asphalt'){height=.3+.38*f+.15*m;a=.71+.18*m+.14*f;r=.82+.12*f}
 if(kind==='earth'){height=.25+.40*m+.22*f;a=.68+.21*n+.14*f;red=1;green=.91+.09*n;blue=.78+.18*n;r=.88+.08*f}
 if(kind==='grass'){const blade=noise(u,v,47,seed+8);height=.24+.30*m+.35*blade;a=.67+.19*n+.18*blade;red=.88+.12*n;green=1;blue=.79+.16*m;r=.92}
 if(kind==='concrete'){const joint=Math.min(Math.abs(Math.sin(2*Math.PI*u)),Math.abs(Math.sin(2*Math.PI*v)))<.027;const speck=f>.83||f<.12;height=joint?.18:.55+.18*f;a=joint?.65:.86+.08*n-(speck?.09:0);r=.82+.12*m}
 if(kind==='roof'){const rib=.5+.5*Math.sin(u*16*Math.PI);height=.18+.67*rib;a=.76+.19*rib;r=.48+.28*n}
 if(kind==='timber'){const grain=.5+.5*Math.sin(2*Math.PI*(v*18+2*noise(u,v,4,seed)));height=.35+.35*grain+.12*f;a=.70+.23*grain;red=1;green=.94;blue=.88;r=.67+.18*m}
 if(kind==='water'){const wave=.5+.5*Math.sin(2*Math.PI*(v*5+2*noise(u,v,4,seed)));height=.25+.5*wave;a=.78+.19*wave;r=.22}
 return {height,albedo:[clamp(a*red),clamp(a*green),clamp(a*blue)],roughness:clamp(r)}}
export function groundMaps(kind:GroundSurface,size=128){const albedo=new Uint8Array(size*size*4),normal=new Uint8Array(albedo.length),roughness=new Uint8Array(albedo.length),heights=new Float32Array(size*size);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const q=groundSample(kind,x/size,y/size),i=y*size+x,p=i*4;heights[i]=q.height;albedo.set([...q.albedo.map(byte),255],p);const r=byte(q.roughness);roughness.set([r,r,r,255],p)}const h=(x:number,y:number)=>heights[((y+size)%size)*size+(x+size)%size];for(let y=0;y<size;y++)for(let x=0;x<size;x++){const dx=(h(x+1,y)-h(x-1,y))*.75,dy=(h(x,y+1)-h(x,y-1))*.75,l=Math.hypot(dx,dy,1);normal.set([byte(.5-.5*dx/l),byte(.5-.5*dy/l),byte(.5+.5/l),255],(y*size+x)*4)}return {albedo,normal,roughness,size}}
export function dataMap(data:Uint8Array,width:number,height:number,color=false,repeat=1){const t=new T.DataTexture(data,width,height,T.RGBAFormat);if(color)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=repeat>1?T.RepeatWrapping:T.ClampToEdgeWrapping;t.repeat.set(repeat,repeat);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
// Deterministic sky horizon, layered cloud field and directional sun. The
// same low-resolution equirectangular image can illuminate reflective surfaces.
export function skyPixels(weather:SceneWeather,width=256,height=128){const data=new Uint8Array(width*height*4),rain=weather==='rain',eve=weather==='evening',horizon=rain?[.63,.68,.72]:eve?[.96,.72,.47]:[.79,.88,.94],zenith=rain?[.32,.40,.50]:eve?[.23,.33,.57]:[.24,.53,.80],ground=rain?[.35,.42,.39]:eve?[.42,.35,.29]:[.46,.49,.35];for(let y=0;y<height;y++)for(let x=0;x<width;x++){const u=x/width,v=y/(height-1),lat=(v-.5)*Math.PI,lon=u*2*Math.PI,s=Math.sin(lat),up=clamp(s),rays=[Math.cos(lat)*Math.cos(lon),s,Math.cos(lat)*Math.sin(lon)],sunAlt=eve?.16:.72,sunAz=.72,sunDot=rays[0]*Math.cos(sunAlt)*Math.cos(sunAz)+rays[1]*Math.sin(sunAlt)+rays[2]*Math.cos(sunAlt)*Math.sin(sunAz),glow=rain?0:Math.pow(clamp(sunDot),eve?12:28),disc=rain?0:Math.pow(clamp(sunDot),650),cloud=clamp((noise(u,v,8,76)+.38*noise(u,v,23,19)- (rain?.36:.75))*2.3)*clamp(up*5)*(1-.25*up),base=horizon.map((c,i)=>s>=0?mix(c,zenith[i],Math.pow(up,.55)):mix(c,ground[i],clamp(-s*2.8))),light=rain?[.64,.67,.70]:eve?[.95,.68,.45]:[.96,.97,.95];const color=base.map((c,i)=>mix(c,light[i],cloud*.75)+glow*[.23,.14,.06][i]+disc*.70);data.set([...color.map(byte),255],(y*width+x)*4)}return data}
const skyCache=new Map<SceneWeather,T.DataTexture>();
export function sceneSky(weather:SceneWeather){let t=skyCache.get(weather);if(!t){t=dataMap(skyPixels(weather),256,128,true);t.mapping=T.EquirectangularReflectionMapping;skyCache.set(weather,t)}return t}
