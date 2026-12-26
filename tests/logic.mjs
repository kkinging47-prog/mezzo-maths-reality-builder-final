import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import path from 'node:path';
const temp=path.resolve('.test-build');fs.mkdirSync(temp,{recursive:true});
try {
 for(const [src,dest] of [['src/vr/phoneVR.ts','phoneVR.mjs'],['src/parking/trafficPuzzleEngine.ts','trafficPuzzleEngine.mjs']]){
   fs.writeFileSync(path.join(temp,dest),ts.transpileModule(fs.readFileSync(src,'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText);
 }
 const vr=await import(path.join(temp,'phoneVR.mjs'));const p=await import(path.join(temp,'trafficPuzzleEngine.mjs'));
 assert(vr.validOrientation({alpha:0,beta:0,gamma:0}));assert(!vr.validOrientation({alpha:null,beta:0,gamma:0}));assert(!vr.validOrientation({alpha:NaN,beta:0,gamma:0}));
 assert.equal(vr.clampEyeSpacing(.1),.075);assert.equal(vr.clampEyeSpacing(.01),.045);assert(!vr.dwellReady(1.24));assert(vr.dwellReady(1.25));
 const q=vr.orientationQuaternion({alpha:10,beta:20,gamma:30},90);assert(Math.abs(q.length()-1)<1e-10);
 assert(q.angleTo(vr.orientationQuaternion({alpha:40,beta:20,gamma:30},90))>.1);
 assert.equal(vr.bridgeVisualStage({constructionComplete:false,testingAuthorised:false}),0);
 assert.equal(vr.bridgeVisualStage({selectedSiteId:'site-a',riverSpanStudent:8,constructionComplete:false,testingAuthorised:false}),1);
 assert.equal(vr.bridgeVisualStage({constructionComplete:true,testingAuthorised:false}),5);
 assert.equal(vr.bridgeVisualStage({constructionComplete:true,testingAuthorised:true}),6);
 console.log('PASS orientation validity, calibration limits, dwell threshold, quaternion changes, bridge stage gating (12 assertions)');
 function solve(start) {
   let index=0;const queue=[start];const seen=new Set();const sig=s=>s.vehicles.map(v=>v.row+':'+v.col).join('|');seen.add(sig(start));
   while(index<queue.length){const state=queue[index++];if(p.isParkingPuzzleSolved(state))return state;
   for(const v of state.vehicles)for(const d of [-1,1])if(p.canMoveVehicle(state,v.id,d)){const next=p.moveVehicle(state,v.id,d);const k=sig(next);if(!seen.has(k)){seen.add(k);queue.push(next)}}}
   throw Error('Unsolvable puzzle: '+start.title)
 }
 for(let i=0;i<p.PARKING_LEVELS.length;i++){const state=p.createParkingLevel(i);assert.equal(state.moves,0);assert(!p.isParkingPuzzleSolved(state));const result=solve(state);assert(p.isParkingPuzzleSolved(result));assert.equal(state.moves,0);console.log('PASS '+result.title+' solved in '+result.moves+' legal moves (BFS)')}
 assert(!p.canMoveVehicle(p.createParkingLevel(0),'mezzo',1));
 console.log('PASS blocked vehicle cannot move into another occupied cell');
}finally{fs.rmSync(temp,{recursive:true,force:true})}
