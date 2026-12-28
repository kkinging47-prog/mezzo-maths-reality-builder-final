import * as T from 'three';
export type Surface=0|1|2|3|4|5|6;
// 0 skin, 1 woven cloth, 2 shoe leather, 3 short hair, 4 polymer/metal, 5 eye/lip, 6 neutral.
const clamp=(n:number)=>Math.max(0,Math.min(255,Math.round(n)));
const fract=(n:number)=>n-Math.floor(n);
function hash(x:number,y:number,s:number){let h=Math.imul(x+19,374761393)^Math.imul(y+31,668265263)^Math.imul(s+1,2246822519);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295}
function surface(s:number,x:number,y:number){const n=hash(x,y,s),soft=(hash(x>>2,y>>2,s)+hash(x>>4,y>>4,s))/2;let height=0,albedo=1,rough=.8;
 if(s===0){const pores=Math.pow(n,5);const fine=hash(x>>1,y>>1,17),mottle=.6*soft+.4*hash(x>>5,y>>5,22);height=.27*soft+.12*fine-.30*pores;albedo=.91+.065*mottle+.025*fine-.042*pores;rough=.57+.18*mottle+.10*fine-.08*pores}
 if(s===1){const a=Math.sin(x*Math.PI*.64),b=Math.sin(y*Math.PI*.64),weave=(a*a+b*b)*.5;const diagonal=Math.sin((x+y)*.31)*.08;height=.46*weave+.13*n+diagonal+.08*Math.cos((x-y)*.11);albedo=.84+.085*weave+.065*soft;rough=.83+.12*soft}
 if(s===2){height=.35*soft+.23*n;albedo=.86+.10*soft+.025*n;rough=.55+.22*soft}
 if(s===3){const strand=Math.sin((x+Math.sin(y*.27)*1.5)*1.9);height=.28*strand+.2*n;albedo=.74+.19*(strand*.5+.5)+.04*n;rough=.63+.16*soft}
 if(s===4){height=.04*n;albedo=.95+.035*n;rough=.35+.15*soft}
 if(s===5){height=.035*n;albedo=.97+.022*n;rough=.28+.12*soft}
 return {height,albedo,rough}
}
export function atlasUV(s:Surface,u:number,v:number):[number,number]{const pad=.035;return [(s%4+pad+fract(u)*(1-2*pad))/4,(Math.floor(s/4)+pad+fract(v)*(1-2*pad))/2]}
export function createCharacterAtlas(size:256|512=512){const albedo=new Uint8Array(size*size*4),normal=new Uint8Array(size*size*4),roughness=new Uint8Array(size*size*4),tw=size/4,th=size/2;for(let y=0;y<size;y++)for(let x=0;x<size;x++){const tile=Math.floor(x/tw)+4*Math.floor(y/th),lx=x%tw,ly=y%th,p=(x+y*size)*4,c=surface(tile,lx,ly),dx=(surface(tile,lx+1,ly).height-surface(tile,lx-1,ly).height)*.5,dy=(surface(tile,lx,ly+1).height-surface(tile,lx,ly-1).height)*.5,l=Math.hypot(dx,dy,1);const a=clamp(c.albedo*255),r=clamp(c.rough*255);albedo.set([a,a,a,255],p);normal.set([clamp(127.5*(1-dx/l)),clamp(127.5*(1-dy/l)),clamp(127.5*(1+1/l)),255],p);roughness.set([r,r,r,255],p)}
 return {size,albedo,normal,roughness}
}
const cache=new Map<boolean,T.MeshStandardMaterial>();
function tex(data:Uint8Array,size:number,color=false){const t=new T.DataTexture(data,size,size,T.RGBAFormat);if(color)t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
export function characterMaterial(detail:boolean){let m=cache.get(detail);if(m)return m;const a=createCharacterAtlas(detail?512:256);m=new T.MeshStandardMaterial({vertexColors:true,map:tex(a.albedo,a.size,true),roughness:detail?1:.79,roughnessMap:detail?tex(a.roughness,a.size):null,normalMap:detail?tex(a.normal,a.size):null,normalScale:new T.Vector2(.65,.65),envMapIntensity:.48,metalness:0});cache.set(detail,m);return m}
