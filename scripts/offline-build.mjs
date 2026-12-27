import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const root=path.resolve('dist');
function walk(p){return fs.readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(p,e.name)):[path.join(p,e.name)])}
const files=walk(root).filter(p=>/\.(html|txt|js|css|webp|svg|png|mp3|woff2?)$/i.test(p)&&!p.endsWith('mezzo-sw.js')).map(p=>'/'+path.relative(root,p).replaceAll(path.sep,'/')).sort();
const hash=crypto.createHash('sha256');for(const f of files)hash.update(fs.readFileSync(root+f));const version=hash.digest('hex').slice(0,14);
const script=`const VERSION='mezzo-offline-${version}';
const FILES=${JSON.stringify(files)};
const allowed=new Set(FILES);
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data?.type!=='DOWNLOAD_MEZZO')return;const port=e.ports[0];e.waitUntil((async()=>{const tmp=VERSION+'-tmp';try{await caches.delete(tmp);const staged=await caches.open(tmp);for(const file of FILES){let response;try{response=await fetch(file==='/index.html'?'/':file,{credentials:'same-origin',cache:'reload',redirect:'follow'});}catch(err){throw Error('Could not fetch '+file+': '+String(err.message||err))}if(response.url&&new URL(response.url).origin!==self.location.origin)throw Error('Unexpected sign-in redirect for '+file);if(!response.ok)throw Error('Could not download '+file);const type=response.headers.get('content-type')||'';if(file.endsWith('.html')){if(!(await response.clone().text()).includes('Mezzo Maths Reality Studio'))throw Error('Sign in before preparing offline access.')}else if(type.includes('text/html'))throw Error('Unexpected sign-in page for '+file);await staged.put(file,response);}const target=await caches.open(VERSION);for(const req of await staged.keys())await target.put(req,await staged.match(req));await caches.delete(tmp);for(const name of await caches.keys())if(name.startsWith('mezzo-offline-')&&name!==VERSION)await caches.delete(name);port?.postMessage({ok:true});}catch(err){await caches.delete(tmp);port?.postMessage({ok:false,error:String(err.message||err)});}})())});
self.addEventListener('fetch',e=>{const req=e.request;const u=new URL(req.url);if(req.method!=='GET'||u.origin!==self.location.origin)return;if(u.pathname.startsWith('/api/')||u.pathname.startsWith('/signin-with-chatgpt')||u.pathname.startsWith('/signout-with-chatgpt'))return;const nav=req.mode==='navigate';if(!nav&&!allowed.has(u.pathname))return;e.respondWith((async()=>{try{return await fetch(req)}catch(err){if(!await caches.has(VERSION))throw err;const cache=await caches.open(VERSION);const found=await cache.match(nav?'/index.html':u.pathname);if(found)return found;throw err}})());});
`;
fs.writeFileSync(path.join(root,'mezzo-sw.js'),script);
console.log('Prepared offline manifest:',files.length,'static resources, version',version);
