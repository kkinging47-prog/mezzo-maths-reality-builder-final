import fs from 'node:fs';import path from 'node:path';import {build} from 'esbuild';
const root=path.resolve('dist');
const mime={'.txt':'text/plain; charset=utf-8','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.mp3':'audio/mpeg','.webp':'image/webp','.png':'image/png','.woff':'font/woff','.woff2':'font/woff2'};
function walk(p){return fs.readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(p,e.name)):[path.join(p,e.name)])}
const files=walk(root).filter(f=>mime[path.extname(f)]&&!f.includes('/server/')).sort();
const assets=Object.fromEntries(files.map(p=>['/'+path.relative(root,p),{type:mime[path.extname(p)],data:fs.readFileSync(p).toString('base64')}]));
fs.writeFileSync('worker/assets.generated.ts','export const assets:Record<string,{type:string;data:string}>='+JSON.stringify(assets)+';');
try{await build({entryPoints:['worker/index.ts'],outfile:'dist/server/index.js',bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true});}finally{fs.rmSync('worker/assets.generated.ts',{force:true})}
for(const f of files)fs.rmSync(f);
fs.mkdirSync('dist/.openai',{recursive:true});fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
fs.cpSync('drizzle','dist/drizzle',{recursive:true});
console.log('Worker bundle plus',files.length,'embedded offline assets and D1 migration');
