import {DatabaseSync} from 'node:sqlite';
import {build} from 'esbuild';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const bundle=await build({entryPoints:['worker/api.ts'],bundle:true,format:'esm',platform:'node',write:false});
const {schoolApi,scoreEvent}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const sqlite=new DatabaseSync(':memory:');
sqlite.exec(fs.readFileSync('drizzle/0000_school_accounts.sql','utf8'));
sqlite.exec(fs.readFileSync('drizzle/0001_project_progress.sql','utf8'));
const prepare=sql=>({bind(...args){const q=sqlite.prepare(sql);return {first:async()=>q.get(...args),all:async()=>({results:q.all(...args)}),run:async()=>({meta:{changes:Number(q.run(...args).changes)}})}}});
const DB={prepare,batch:async statements=>{sqlite.exec('BEGIN');try{const out=[];for(const s of statements)out.push(await s.run());sqlite.exec('COMMIT');return out}catch(e){sqlite.exec('ROLLBACK');throw e}}};
const call=async(uid,path,body,origin='https://test.example')=>{const res=await schoolApi(new Request('https://test.example/api/school/'+path,{method:body? 'POST':'GET',headers:{...(uid?{'oai-authenticated-user-id':uid}:{}),...(body?{'Content-Type':'application/json',origin}:{})},...(body?{body:JSON.stringify(body)}:{})}),{DB});return {status:res.status,...await res.json()}};
assert.equal((await call(null,'session')).status,401);
assert.equal((await call('a','create',{school:'School A',alias:'Admin'},'https://evil.example')).status,403);
const a=await call('a','create',{school:'School A',alias:'Admin'});assert.equal(a.status,201);
const b=await call('b','create',{school:'School B',alias:'Admin'});assert.equal(b.status,201);
const l=await call('a','learners',{alias:'P1-A',grade:1});assert.equal(l.status,201);assert.equal((await call('b','learners')).learners.length,0);
const inv=await call('a','invite',{role:'teacher',alias:'Teacher A'});assert.equal(inv.status,201);assert.equal((await call('t','join',{code:inv.code})).status,201);assert.equal((await call('x','join',{code:inv.code})).status,400);
assert.equal((await call('t','invite',{role:'teacher',alias:'Other'})).status,403);
const li=await call('a','invite',{role:'learner',learnerId:l.id});assert.equal((await call('p','join',{code:li.code})).status,201);
assert.equal((await call('p','learners',{alias:'Other',grade:1})).status,403);
const event={id:'event1',lessonId:'g1-count',stage:'assessment',seed:42,answers:[1,2,3],score:3};const actual=scoreEvent(event);
const payload={actorId:'p',schoolId:a.member.school_id,learnerId:l.id,events:[event]};
assert.equal((await call('b','events',{...payload,actorId:'b',schoolId:b.member.school_id})).status,404);
assert.equal((await call('t','events',payload)).status,403);
let r=await call('p','events',payload);assert.equal(r.status,200);assert.equal(r.progress[0].best,actual);
r=await call('p','events',payload);assert.equal(r.progress[0].attempts,1);
assert.equal((await call('b','progress')).progress.length,0);
assert.equal((await call('a','progress')).progress[0].attempts,1);
assert.equal((await call('a','revoke',{userId:'t'})).status,200);assert.equal((await call('t','learners')).status,403);
assert.equal((await call('p','events',{...payload,events:[{...event,id:'event2',answers:[1]}]})).status,400);
console.log('PASS school API: authentication, CSRF, tenant isolation, invite redemption, role checks, score recomputation, replay idempotency, actor binding, revocation, invalid evidence');

// Two separate school tenants; use actual project reducer and known first answer.
const projects=await build({entryPoints:['src/projects/simulation.ts'],bundle:true,format:'esm',platform:'node',write:false});
const sim=await import('data:text/javascript;base64,'+Buffer.from(projects.outputFiles[0].text).toString('base64'));
const project=(uid,mission,revision,action,id)=>call(uid,'projects',{actorId:uid,schoolId:a.member.school_id,learnerId:l.id,mission,revision,event:{id,action}});
assert.equal((await call('p','projects?learner='+l.id+'&mission=parking')).revision,0);
assert.equal((await project('p','parking',0,{kind:'build'},'skip-build')).status,422);
const first=sim.tasks('parking',0,sim.startParking)[0],second=sim.tasks('parking',0,sim.startParking)[1];
assert.equal((await project('p','parking',0,{kind:'answer',stage:0,question:0,choice:(first.correct+1)%4},'wrong')).status,422);
const e1={kind:'answer',stage:0,question:0,choice:first.correct};
let pr=await project('p','parking',0,e1,'answer-one');assert.equal(pr.revision,1);
assert.equal((await project('p','parking',0,e1,'answer-one')).revision,1);
assert.equal((await project('a','parking',0,{kind:'reset'},'stale')).status,409);
assert.equal((await project('p','parking',1,{kind:'answer',stage:0,question:1,choice:second.correct},'answer-two')).state.stage,1);
assert.equal((await project('p','parking',0,e1,'answer-one')).status,409);
assert.equal((await call('b','projects?learner='+l.id+'&mission=parking')).status,404);
assert.equal((await call('t','projects?learner='+l.id+'&mission=parking')).status,403);
assert.equal((await call('p','projects?learner='+l.id+'&mission=parking')).state.stage,1);
assert.equal((await call('a','projects')).projects[0].learnerId,l.id);
assert.equal((await call('b','projects')).projects.length,0);
// Complete both missions on the server, checking design decisions, survey, build and test.
for(const mission of ['parking','bridge']){
 let get=await call('a','projects?learner='+l.id+'&mission='+mission),rev=get.revision,state=get.state,count=0;
 const act=async(action)=>{const r=await project('a',mission,rev,action,mission+'-action-'+count++);assert.equal(r.status,200,JSON.stringify(r));rev=r.revision;state=r.state};
 if(state.stage!==0)await act({kind:'reset'});
 while(state.stage===0){await act({kind:'answer',stage:0,question:state.question,choice:sim.tasks(mission,0,state.design)[state.question].correct})}
 await act({kind:'inspect',index:0});await act({kind:'inspect',index:1});await act({kind:'survey'});
 while(state.stage===1){await act({kind:'answer',stage:1,question:state.question,choice:sim.tasks(mission,1,state.design)[state.question].correct})}
 const design=mission==='parking'?{...sim.startParking,aisle:6,walkway:1.5,gate:true,accessible:true}:{...sim.startBridge,purpose:'mixed',strength:'heavy',type:'truss',length:16,width:6,height:2.5,pier:false,rails:true,ramp:true};
 for(const [field,value] of Object.entries(design))await act({kind:'design',field,value});
 for(const stage of [2,3])while(state.stage===stage)await act({kind:'answer',stage,question:state.question,choice:sim.tasks(mission,stage,state.design)[state.question].correct});
 for(let i=0;i<4;i++)await act({kind:'build'});assert.equal(state.buildStep,4);assert.equal(state.stage,5);
 await act({kind:'run'});await act({kind:'test'});assert(state.passed);await act({kind:'present'});
 while(!state.complete)await act({kind:'answer',stage:6,question:state.question,choice:sim.tasks(mission,6,state.design)[state.question].correct});
 assert.equal((await call('p','projects?learner='+l.id+'&mission='+mission)).state.complete,true);
 }
 assert.equal((await call('a','projects')).projects.filter(p=>p.completed).length,2);
 console.log('PASS school project API: both full server-validated missions, project report, cross-account isolation, wrong answers and invalid transitions refused, revision conflict, idempotent retry, cross-device retrieval.');
