import fs from 'node:fs';
import ts from 'typescript';
import assert from 'node:assert/strict';
import path from 'node:path';
const temp=path.resolve('.curriculum-test');fs.mkdirSync(temp,{recursive:true});
try{
 for(const name of ['model','curriculum','progress','alignment']){const code=ts.transpileModule(fs.readFileSync('src/lab/'+name+'.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText.replace(/from ["']\.\/([^"']+)["']/g,'from "./$1.mjs"');fs.writeFileSync(path.join(temp,name+'.mjs'),code)}
 const m=await import(path.join(temp,'model.mjs')),c=await import(path.join(temp,'curriculum.mjs')),p=await import(path.join(temp,'progress.mjs'));
 assert(c.lessons.length>60);assert.equal(new Set(c.lessons.map(l=>l.lessonId)).size,c.lessons.length);for(const g of c.grades)assert(c.lessons.filter(l=>l.grade===g).length>=5);const a=await import(path.join(temp,'alignment.mjs'));assert.equal(a.alignment.length,118);assert(a.alignment.filter(r=>r.lessonId).length>=110);console.log('Curriculum scope:',a.alignment.filter(r=>r.lessonId).length,'of',a.alignment.length,'candidate areas');
 for(const l of c.lessons)for(let seed=0;seed<100;seed++){const v=c.assessmentValues(l,seed%3+1,seed),q=l.question(v);assert(Number.isFinite(q.answer),l.lessonId);assert(m.options(q.answer).includes(q.answer),l.lessonId+' '+q.answer);assert.equal(new Set(m.options(q.answer)).size,4);assert(l.results(v).every(r=>!r.value.includes('NaN')&&!r.value.includes('Infinity')),l.lessonId);for(let i=0;i<v.length;i++)assert(v[i]>=l.controls[i].min&&v[i]<=l.controls[i].max);}
 const l=c.lessons.find(l=>l.lessonId==='g10-finance');assert.equal(l.question([10,5]).answer,5);
 assert.equal(c.lessons.find(l=>l.lessonId==='g11-series').question([2,3]).answer,155);
 assert.equal(c.lessons.find(l=>l.lessonId==='g9-surface').question([3,8,50]).answer,66);
 let s={active:'a',learners:[{id:'a',alias:'P1-A',progress:{}}]};const id=c.lessons[0].lessonId;
 s=p.record(s,id,'assessment',1);assert.equal(s.learners[0].progress[id].assessment,false);s=p.record(s,id,'assessment',3);assert.equal(s.learners[0].progress[id].best,3);assert.equal(s.learners[0].progress[id].attempts,2);s=p.addLearner(s,'P1-B');assert.equal(p.activeLearner(s).alias,'P1-B');assert.deepEqual(p.activeLearner(s).progress,{});
 const merged=p.mergeStore(s,p.sanitizeStore({active:'a',learners:[{id:'a',alias:'P1-A',progress:{[id]:{best:2,attempts:1,assessment:false}}}]}));assert.equal(merged.learners[0].progress[id].best,3);assert.equal(merged.learners[0].progress[id].attempts,2);assert.equal(p.sanitizeStore({learners:[]}),null);console.log('PASS expanded distinct lessons, all grades, generated assessments, representative independent calculations, learner separation and progress merge');
}finally{fs.rmSync(temp,{recursive:true,force:true})}
