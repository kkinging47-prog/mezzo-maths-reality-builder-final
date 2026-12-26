import {schoolApi} from './api';
import {assets} from './assets.generated';
export default {async fetch(req:Request,env:any){
 const u=new URL(req.url);
 if(u.pathname.startsWith('/api/school/'))return schoolApi(req,env);
 if(req.method!=='GET'&&req.method!=='HEAD')return new Response('Method not allowed',{status:405});
 const path=u.pathname==='/'?'/index.html':u.pathname;const a=assets[path];
 if(!a)return new Response('Not found',{status:404});
 const bytes=Uint8Array.from(atob(a.data),c=>c.charCodeAt(0));
 const headers:Record<string,string>={'Content-Type':a.type,'Cache-Control':path==='/index.html'||path==='/mezzo-sw.js'?'no-cache':'public, max-age=3600','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Service-Worker-Allowed':'/','Content-Length':String(bytes.length)};
 if(a.type==='audio/mpeg'){headers['Accept-Ranges']='bytes';const range=req.headers.get('Range');if(range&&req.method==='GET'){const match=/^bytes=(\d*)-(\d*)$/.exec(range);if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.length}});const start=match[1]?+match[1]:Math.max(0,bytes.length-(+match[2]));const end=match[1]&&match[2]?Math.min(bytes.length-1,+match[2]):bytes.length-1;if(start>end||start>=bytes.length)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.length}});headers['Content-Range']='bytes '+start+'-'+end+'/'+bytes.length;headers['Content-Length']=String(end-start+1);return new Response(bytes.slice(start,end+1),{status:206,headers});}}
 return new Response(req.method==='HEAD'?null:bytes,{headers});
}};
