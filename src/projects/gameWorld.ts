// A distinct original Mezzo miniature-town palette. Geometry/physics remain in metres.
const palette:Record<string,string>={
 '#83a269':'#78bc43','#95a779':'#79bd46','#a5ad83':'#79bd46',
 '#b49b75':'#c99251','#b59a76':'#d7aa60','#41494e':'#56636d','#41494c':'#56636d','#424b52':'#4a5966','#59636a':'#65737c',
 '#dfc396':'#f4d391','#e7d7b4':'#f8e3b4','#d9b786':'#f0ac6d','#d6c1a0':'#f3dba1','#c6b397':'#91cbbf',
 '#d4b58c':'#ffd28b','#dfd1b1':'#f8e2b2','#b7b99f':'#9fd8c0','#bba893':'#e9ae91','#e2c39a':'#ffce92','#d7d8c6':'#d7e4d4',
 '#8d5440':'#d15d3d','#777f82':'#4779a9','#a56b48':'#d98940','#787e80':'#4b86a7','#a45e42':'#cb6147','#706960':'#746da5','#8a6760':'#c76b47',
 '#527a8a':'#4b9bbc','#d8bd8f':'#e8d5b3','#a69972':'#a6b66a','#bfb7a5':'#d8ded8','#e6d7b1':'#f4e9be'
};
export function townColor(c:string){return palette[c.toLowerCase()]??c}
export function townCamera(mission:'bridge'|'parking'):{position:[number,number,number];target:[number,number,number];fov:number}{return mission==='parking'?{position:[35,35,40],target:[0,0,0],fov:38}:{position:[31,32,38],target:[0,1,0],fov:39}}
export function townDetailBudget(tier:'performance'|'balanced'|'ultra'){return tier==='performance'?{trees:10,flowers:36,sparks:9}:tier==='balanced'?{trees:18,flowers:84,sparks:18}:{trees:26,flowers:144,sparks:28}}
export function gardenSites(mission:'bridge'|'parking'){return mission==='bridge'?[[-24,20],[-16,20],[16,20],[25,20],[-25,-21],[25,-21],[-34,-20],[34,-20]]:[[-30,-21],[31,-21],[-13,-25],[8,-25],[48,-21],[-48,-21],[-47,25],[47,25],[-13,39],[14,39]]}
export function equipmentPose(step:number,progress:number){const u=Math.min(1,Math.max(0,progress));return {x:-16+32*u,z:step===3?-10.8:step===4?4:step===2?6:0,drum:u*24,arm:Math.sin(u*Math.PI*4)*.3,paint:step===2}}
