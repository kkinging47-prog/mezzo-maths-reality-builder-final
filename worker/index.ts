import {schoolApi} from './api';
import {assets} from './assets.generated';
export default {async fetch(req:Request,env:any){
 const u=new URL(req.url);
 if(u.pathname.startsWith('/api/school/'))return schoolApi(req,env);
 if(req.method!=='GET'&&req.method!=='HEAD')return new Response('Method not allowed',{status:405});
 const path=u.pathname==='/'?'/index.html':u.pathname;const a=assets[path];
 if(!a)return new Response('Not found',{status:404});
 const bytes=Uint8Array.from(atob(a.data),c=>c.charCodeAt(0));
 return new Response(req.method==='HEAD'?null:bytes,{headers:{'Content-Type':a.type,'Cache-Control':path==='/index.html'||path==='/mezzo-sw.js'?'no-cache':'public, max-age=3600','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Service-Worker-Allowed':'/'}});
}};
