import {build} from 'esbuild';
import assert from 'node:assert/strict';
const b=await build({entryPoints:['src/projects/playback.ts'],bundle:true,format:'esm',write:false});
const x=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
assert.equal(x.nextTime(0,30,1,5),5);assert.equal(x.nextTime(29,30,1,5),30);assert.equal(x.nextTime(5,30,-1,2),5);
assert.equal(x.seekTime(-5,30),0);assert.equal(x.seekTime(50,30),30);assert.equal(x.seekTime(NaN,30),0);
assert(x.replayAvailable({built:true,tested:true,stage:5}));assert(x.replayAvailable({built:true,tested:true,stage:6}));assert(!x.replayAvailable({built:true,tested:false,stage:5}));assert(!x.replayAvailable({built:false,tested:true,stage:6}));
console.log('PASS replay eligibility for tested and presented projects, bounded timeline, speed and duration.');
