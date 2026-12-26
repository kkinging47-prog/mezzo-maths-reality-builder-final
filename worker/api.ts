import {apply,fresh,type ProjectAction} from '../src/projects/journal';
import {isParking,parkingMetrics,bridgeMetrics,type Mission} from '../src/projects/simulation';
import {lessons,assessmentValues} from '../src/lab/curriculum';
import {labs} from '../src/lab/model';
type DB=any;
const models=new Map([...labs.map(l=>[l.id,l] as const),...lessons.map(l=>[l.lessonId,l] as const)]);
const json=(data:any,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
const err=(msg:string,status=400)=>json({error:msg},status);
const now=()=>new Date().toISOString();
const uuid=()=>crypto.randomUUID();
const safeId=(id:any)=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id);
const name=(value:any,max=80)=>typeof value==='string'?value.trim().replace(/\s+/g,' ').slice(0,max):'';
const hash=async(v:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))),b=>b.toString(16).padStart(2,'0')).join('');
const inviteCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(18)),b=>b.toString(16).padStart(2,'0')).join('');
async function body(req:Request){if(!req.headers.get('content-type')?.startsWith('application/json'))throw new Error('Expected JSON');const t=await req.text();if(t.length>65536)throw new Error('Request too large');return JSON.parse(t)}
const member=(db:DB,uid:string)=>db.prepare('SELECT m.user_id,m.school_id,m.role,m.alias,m.learner_id,m.active,s.name AS school_name FROM school_members m JOIN schools s ON s.id=m.school_id WHERE m.user_id=? AND m.active=1').bind(uid).first();
const summarySql="SELECT learner_id,lesson_id,MAX(CASE WHEN stage='guided' THEN 1 ELSE 0 END) AS guided,MAX(CASE WHEN stage='challenge' THEN 1 ELSE 0 END) AS challenge,MAX(CASE WHEN stage='assessment' THEN score ELSE 0 END) AS best,SUM(CASE WHEN stage='assessment' THEN 1 ELSE 0 END) AS attempts,MAX(created_at) AS last FROM learning_events WHERE school_id=? ";
const summary=(r:any)=>({learnerId:r.learner_id,lessonId:r.lesson_id,guided:!!r.guided,challenge:!!r.challenge,assessment:r.best===3,attempts:Number(r.attempts),best:Number(r.best),last:r.last});
const staff=(m:any)=>m?.role==='admin'||m?.role==='teacher';
export function scoreEvent(e:any):number|null{
 if(!e||!safeId(e.id)||!models.has(e.lessonId)||!['guided','challenge','assessment'].includes(e.stage))return null;
 if(e.stage!=='assessment')return 0;
 if(!Number.isInteger(e.seed)||e.seed<0||e.seed>=1000000||!Array.isArray(e.answers)||e.answers.length!==3||e.answers.some((n:any)=>typeof n!=='number'||!Number.isFinite(n)))return null;
 const model=models.get(e.lessonId)!;return e.answers.reduce((score:number,a:number,i:number)=>score+(a===model.question(assessmentValues(model,i+1,e.seed)).answer?1:0),0);
}
export async function schoolApi(req:Request,env:{DB:DB}):Promise<Response>{
 const url=new URL(req.url),p=url.pathname.replace(/\/$/,'');const uid=req.headers.get('oai-authenticated-user-id');
 if(!uid)return err('Sign in through the hosting platform first.',401);
 if(!env.DB)return err('School database unavailable.',503);
 if(req.method!=='GET'){if(req.method!=='POST')return err('Method not allowed',405);if(req.headers.get('origin')!==url.origin)return err('Cross-origin request refused.',403);}
 const db=env.DB;
 try{
 const m=await member(db,uid);
 if(p==='/api/school/session'&&req.method==='GET')return json({signedIn:true,member:m??null});
 if(p==='/api/school/create'&&req.method==='POST'){
   if(m||await db.prepare('SELECT user_id FROM school_members WHERE user_id=?').bind(uid).first())return err('This identity already has a school membership.',409);
   const b=await body(req),school=name(b.school),alias=name(b.alias,40);if(!school||!alias)return err('Enter a school name and adult administrator alias.');
   const id=uuid(),t=now();await db.batch([db.prepare('INSERT INTO schools(id,name,created_at) VALUES(?,?,?)').bind(id,school,t),db.prepare("INSERT INTO school_members(user_id,school_id,role,alias,created_at) VALUES(?,?,'admin',?,?)").bind(uid,id,alias,t)]);return json({member:await member(db,uid)},201);
 }
 if(p==='/api/school/join'&&req.method==='POST'){
   if(m||await db.prepare('SELECT user_id FROM school_members WHERE user_id=?').bind(uid).first())return err('This identity already has a school membership.',409);
   const b=await body(req),code=typeof b.code==='string'?b.code.trim().toLowerCase():'';if(!/^[a-f0-9]{36}$/.test(code))return err('Invitation invalid or expired.',400);
   const digest=await hash(code),t=now();
   const results=await db.batch([db.prepare('UPDATE school_invites SET redeemed_by=? WHERE digest=? AND redeemed_by IS NULL AND expires>? AND (learner_id IS NULL OR EXISTS(SELECT 1 FROM school_learners l WHERE l.id=school_invites.learner_id AND l.school_id=school_invites.school_id AND l.active=1))').bind(uid,digest,t),db.prepare('INSERT INTO school_members(user_id,school_id,role,alias,learner_id,created_at) SELECT ?,school_id,role,alias,learner_id,? FROM school_invites WHERE digest=? AND redeemed_by=? AND expires>?').bind(uid,t,digest,uid,t)]);
   if(!results[0].meta.changes)return err('Invitation invalid or expired.',400);return json({member:await member(db,uid)},201);
 }
 if(!m)return err('Create or join a school first.',403);
 if(p==='/api/school/learners'&&req.method==='GET'){
   const query=staff(m)?db.prepare('SELECT id,alias,grade FROM school_learners WHERE school_id=? AND active=1 ORDER BY grade,alias LIMIT 1000').bind(m.school_id):db.prepare('SELECT id,alias,grade FROM school_learners WHERE school_id=? AND id=? AND active=1').bind(m.school_id,m.learner_id);
   return json({learners:(await query.all()).results});
 }
 if(p==='/api/school/learners'&&req.method==='POST'){
   if(!staff(m))return err('Staff access required.',403);const b=await body(req),alias=name(b.alias,40),grade=b.grade;if(!alias||!Number.isInteger(grade)||grade<1||grade>12)return err('Choose a learner alias and grade.');
   const id=uuid();await db.prepare('INSERT INTO school_learners(id,school_id,alias,grade,created_at) VALUES(?,?,?,?,?)').bind(id,m.school_id,alias,grade,now()).run();return json({id,alias,grade},201);
 }
 if(p==='/api/school/invite'&&req.method==='POST'){
   if(m.role!=='admin')return err('School administrator access required.',403);const b=await body(req),role=b.role;let alias=name(b.alias,40),learnerId=null;
   if(!['teacher','learner'].includes(role))return err('Invalid invitation role.');
   if(role==='learner'){if(!safeId(b.learnerId))return err('Choose a learner profile.');const l=await db.prepare('SELECT id,alias FROM school_learners WHERE school_id=? AND id=? AND active=1').bind(m.school_id,b.learnerId).first();if(!l)return err('Learner not found.',404);const linked=await db.prepare('SELECT user_id FROM school_members WHERE school_id=? AND learner_id=? AND active=1').bind(m.school_id,l.id).first();if(linked)return err('Learner already has a linked sign-in.',409);alias=l.alias;learnerId=l.id}
   if(!alias)return err('Enter an alias.');
   const code=inviteCode(),expires=new Date(Date.now()+24*3600*1000).toISOString();await db.prepare('INSERT INTO school_invites(digest,school_id,role,alias,learner_id,expires,created_by,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(await hash(code),m.school_id,role,alias,learnerId,expires,uid,now()).run();return json({code,expires},201);
 }
 if(p==='/api/school/members'&&req.method==='GET'){
   if(m.role!=='admin')return err('School administrator access required.',403);return json({members:(await db.prepare('SELECT user_id,role,alias,active,learner_id FROM school_members WHERE school_id=? ORDER BY role,alias').bind(m.school_id).all()).results});
 }
 if(p==='/api/school/revoke'&&req.method==='POST'){
   if(m.role!=='admin')return err('School administrator access required.',403);const b=await body(req);if(typeof b.userId!=='string'||b.userId===uid)return err('Cannot revoke your own membership.');
   const r=await db.prepare("UPDATE school_members SET active=0 WHERE school_id=? AND user_id=? AND role!='admin' AND active=1").bind(m.school_id,b.userId).run();return r.meta.changes?json({ok:true}):err('Member not found.',404);
 }
 if(p==='/api/school/progress'&&req.method==='GET'){
   const learnerId=url.searchParams.get('learner');if(learnerId&&!safeId(learnerId))return err('Invalid learner.');
   if(!staff(m)&&learnerId&&learnerId!==m.learner_id)return err('Learner access denied.',403);
   const chosen=staff(m)?learnerId:m.learner_id;
   if(!staff(m)&&!chosen)return err('No learner linked.',403);
   const q=chosen?db.prepare(summarySql+'AND learner_id=? GROUP BY learner_id,lesson_id').bind(m.school_id,chosen):db.prepare(summarySql+'GROUP BY learner_id,lesson_id').bind(m.school_id);
   return json({progress:(await q.all()).results.map(summary)});
 }
 if(p==='/api/school/projects'&&req.method==='GET'){
   const requested=url.searchParams.get('learner'),mission=url.searchParams.get('mission');
   if(requested&&!safeId(requested)||mission&&mission!=='parking'&&mission!=='bridge')return err('Invalid project request.');
   if(!staff(m)&&requested&&requested!==m.learner_id)return err('Learner access denied.',403);
   const chosen=staff(m)?requested:m.learner_id;if(!staff(m)&&!chosen)return err('No learner linked.',403);
   if(chosen&&!await db.prepare('SELECT id FROM school_learners WHERE id=? AND school_id=? AND active=1').bind(chosen,m.school_id).first())return err('Learner not found.',404);
   if(mission&&chosen){const row=await db.prepare('SELECT revision,state_json,updated_at FROM school_project_progress WHERE school_id=? AND learner_id=? AND mission=?').bind(m.school_id,chosen,mission).first();return json({revision:row?.revision??0,state:row?JSON.parse(row.state_json):fresh(mission as Mission),updatedAt:row?.updated_at??null});}
   const q=chosen?db.prepare('SELECT p.* FROM school_project_progress p JOIN school_learners l ON p.learner_id=l.id AND p.school_id=l.school_id WHERE p.school_id=? AND p.learner_id=? AND l.active=1').bind(m.school_id,chosen):db.prepare('SELECT p.* FROM school_project_progress p JOIN school_learners l ON p.learner_id=l.id AND p.school_id=l.school_id WHERE p.school_id=? AND l.active=1').bind(m.school_id);
   return json({projects:(await q.all()).results.map((r:any)=>{const s=JSON.parse(r.state_json);return {learnerId:r.learner_id,mission:r.mission,stage:s.stage,completed:s.complete,passed:s.passed,testRuns:s.attempts,cost:(isParking(s.design)?parkingMetrics(s.design):bridgeMetrics(s.design)).cost,updatedAt:r.updated_at};})});
 }
 if(p==='/api/school/projects'&&req.method==='POST'){
   const b=await body(req),id=b.learnerId,mission=b.mission;
   if(b.actorId!==uid||b.schoolId!==m.school_id)return err('Account changed. Sign in as original account.',403);
   if(!safeId(id)||!safeId(b.event?.id)||!Number.isSafeInteger(b.revision)||b.revision<0||!['parking','bridge'].includes(mission))return err('Invalid project action.');
   if(!staff(m)&&m.learner_id!==id)return err('Learner access denied.',403);
   if(!await db.prepare('SELECT id FROM school_learners WHERE id=? AND school_id=? AND active=1').bind(id,m.school_id).first())return err('Learner not found.',404);
   const args=[m.school_id,id,mission];const read=()=>db.prepare('SELECT revision,state_json,recent_json,updated_at FROM school_project_progress WHERE school_id=? AND learner_id=? AND mission=?').bind(...args).first();
   const row=await read(),revision=row?.revision??0,state=row?JSON.parse(row.state_json):fresh(mission),recent:{id:string;revision:number}[]=row?JSON.parse(row.recent_json):[];
   const prior=recent.find(e=>e.id===b.event.id);if(prior){if(prior.revision!==revision)return json({error:'A different device advanced after this action.',revision,state},409);return json({revision,state,accepted:b.event.id,updatedAt:row.updated_at});}
   if(revision!==b.revision)return json({error:'A different device changed this project.',revision,state},409);
   const next=apply(state,mission,b.event.action as ProjectAction);if(!next)return err('Project action is invalid for the current mission stage.',422);
   const t=now(),encoded=JSON.stringify(next),ids=JSON.stringify([...recent.slice(-127),{id:b.event.id,revision:revision+1}]);
   let result;if(!row)result=await db.prepare('INSERT OR IGNORE INTO school_project_progress(school_id,learner_id,mission,revision,state_json,recent_json,updated_at,actor_id) VALUES(?,?,?,1,?,?,?,?)').bind(...args,encoded,ids,t,uid).run();
   else result=await db.prepare('UPDATE school_project_progress SET revision=revision+1,state_json=?,recent_json=?,updated_at=?,actor_id=? WHERE school_id=? AND learner_id=? AND mission=? AND revision=?').bind(encoded,ids,t,uid,...args,revision).run();
   if(!result.meta.changes){const latest=await read();return json({error:'A different device changed this project.',revision:latest.revision,state:JSON.parse(latest.state_json)},409);}
   return json({revision:revision+1,state:next,accepted:b.event.id,updatedAt:t});
 }
 if(p==='/api/school/events'&&req.method==='POST'){
   const b=await body(req),learnerId=b.learnerId;if(b.actorId!==uid||b.schoolId!==m.school_id)return err('Account changed. Sign in as the original account to sync.',403);if(!safeId(learnerId)||!Array.isArray(b.events)||b.events.length<1||b.events.length>25)return err('Invalid event batch.');
   if(!staff(m)&&m.learner_id!==learnerId)return err('Learner access denied.',403);
   const l=await db.prepare('SELECT id FROM school_learners WHERE id=? AND school_id=? AND active=1').bind(learnerId,m.school_id).first();if(!l)return err('Learner not found.',404);
   const scores=b.events.map(scoreEvent);if(scores.some((s:any)=>s===null))return err('Invalid learning event.');
   await db.batch(b.events.map((e:any,i:number)=>db.prepare('INSERT OR IGNORE INTO learning_events(school_id,learner_id,event_id,lesson_id,stage,score,actor_id,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(m.school_id,learnerId,e.id,e.lessonId,e.stage,scores[i],uid,now())));
   const rows=await db.prepare(summarySql+'AND learner_id=? GROUP BY learner_id,lesson_id').bind(m.school_id,learnerId).all();return json({accepted:b.events.map((e:any)=>e.id),progress:rows.results.map(summary)});
 }
 return err('Not found',404);
 }catch(e){console.error('School API operation failed',p,e instanceof Error?e.message:'unknown');return err('Action could not be completed. Check inputs and try again.',400)}
}
