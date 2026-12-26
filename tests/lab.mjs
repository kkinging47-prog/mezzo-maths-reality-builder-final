import fs from 'node:fs';
import ts from 'typescript';
import assert from 'node:assert/strict';
const js=ts.transpileModule(fs.readFileSync('src/lab/model.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const m=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
assert.equal(m.labs.length,10);
const by=id=>m.labs.find(l=>l.id===id);
assert.equal(by('geometry').question([0,2]).answer,6);
assert.equal(by('geometry').question([4,2]).answer,0);
assert.deepEqual(m.normalize(by('fractions'),[3,9]),[3,3]);
assert.equal(by('fractions').question([4,2]).answer,2);
assert.equal(by('vectors').question([-3,4,2,-1]).answer,-1);
assert.deepEqual(m.transform([1,2],2,1),[-2,1]);
assert.deepEqual(m.transform([1,2],3,3),[3,6]);
assert.equal(by('mensuration').question([3,8,50]).answer,72);
assert.equal(by('trigonometry').question([4,3]).answer,25);
assert.equal(by('algebra').question([2,3,11]).answer,8);
assert.deepEqual(m.rolls(100,2),m.rolls(100,2));
assert.equal(m.rolls(100,2).reduce((a,b)=>a+b),100);
assert.equal(m.fn(1,-2,3,2),-5);
assert.equal(by('modelling').question([5,3]).answer,15);
for(const lab of m.labs)for(let i=0;i<100;i++){
 const v=m.normalize(lab,lab.controls.map((c,j)=>c.min+((i*7+j*3+5)%(c.max-c.min+1))));
 const q=lab.question(v),r=lab.results(v),opts=m.options(q.answer);
 assert(Number.isFinite(q.answer));assert(opts.includes(q.answer));assert.equal(new Set(opts).size,4);
 assert(r.length>0);assert(r.every(x=>!x.value.includes('NaN')&&!x.value.includes('Infinity')));
}
console.log('PASS 10 laboratories, 1,000 parameter combinations, correct answers, distinct choices, fraction constraints and deterministic die simulation');
