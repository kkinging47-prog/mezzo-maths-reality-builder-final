import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const origin=process.env.BASE_URL||'http://127.0.0.1:4173';
const context=await browser.newContext({viewport:{width:932,height:430},isMobile:true,hasTouch:true});
const page=await context.newPage();const errors=[];const notes=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')notes.push(m.text())});
const pass=x=>console.log('PASS '+x);
try {
 await page.goto(origin+'/vr-preview');await page.getByRole('heading',{name:'Explore mathematics in a phone headset.'}).waitFor();pass('VR entry route');
 await page.getByRole('link',{name:'Footbridge adventure'}).click();
 await page.getByText('Can You Connect Adom & Nkabom?').waitFor();
 await page.locator('.session-visual img').waitFor();assert(await page.locator('.session-visual img').evaluate(img=>img.complete&&img.naturalWidth>0));pass('original mission artwork loaded');
 await page.getByRole('button',{name:'Start Mission →',exact:true}).click();
 await page.getByRole('button',{name:'The river makes people travel a much longer way between Adom and Nkabom.'}).click();
 await page.getByText('1 of 30 project actions completed').waitFor();pass('existing assessment recorded action 1');
 await page.getByRole('button',{name:'Explore this mission in phone VR'}).click();
 await page.locator('.phone-vr canvas').waitFor();await page.waitForTimeout(900);
 assert.equal(await page.locator('.phone-vr-frame').getAttribute('data-viewer-mode'),'normal');
 await page.getByRole('button',{name:'Next unlocked session',exact:true}).click();await page.getByText('Session 3 of 6').waitFor();pass('immersive controls advance only unlocked original session');
 await page.locator('.phone-vr-setup summary').click();await page.getByRole('button',{name:'Check motion sensors'}).click();
 await page.evaluate(()=>window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:10,beta:0,gamma:0})));
 await page.getByText(/Motion data detected/).first().waitFor();pass('simulated orientation event accepted');
 await page.getByRole('button',{name:'360°',exact:true}).click();await page.waitForTimeout(400);assert.equal(await page.locator('.phone-vr-frame').getAttribute('data-viewer-mode'),'motion');pass('360° mode');
 await page.getByRole('button',{name:'Phone VR',exact:true}).click();await page.waitForTimeout(1000);assert.equal(await page.locator('.phone-vr-frame').getAttribute('data-viewer-mode'),'stereo');
 await page.screenshot({path:'/tmp/mezzo-stereo-smoke.png'});pass('split-screen render mode entered (simulated sensor, not physical headset)');
 await page.getByRole('button',{name:'Exit VR',exact:true}).click();assert.equal(await page.locator('.phone-vr-frame').getAttribute('data-viewer-mode'),'normal');pass('exit stereo');
 await page.reload();await page.getByText('1 of 30 project actions completed').waitFor();await page.getByText('Session 3 of 6').waitFor();pass('original Footbridge progress persists after reload');
 await page.goto(origin+'/student/project/smart-car-parking-system');
 for(const val of [200,4,8,8,3,2]) {await page.locator('.answer-row input').fill(String(val));await page.getByRole('button',{name:'Check',exact:true}).click();await page.waitForTimeout(1020)}
 await page.getByText('Traffic Mathematics Lab',{exact:false}).count();await page.getByRole('button',{name:'VR',exact:true}).click();
 await page.locator('.phone-vr canvas').waitFor();await page.getByRole('button',{name:'Next vehicle',exact:true}).click();
 await page.locator('.phone-vr-actions').getByRole('button',{name:'Move down',exact:true}).click();await page.locator('.phone-vr-actions').getByRole('button',{name:'4',exact:true}).click();await page.getByText(/Not yet\. Recheck/).first().waitFor();pass('wrong parking maths answer does not move vehicle');
 await page.locator('.phone-vr-actions').getByRole('button',{name:'6',exact:true}).click();await page.getByRole('heading',{name:'School Run — 1 moves'}).waitFor();pass('correct parking answer unlocks movement');
 await page.getByRole('button',{name:'2D',exact:true}).click();await page.locator('.traffic-puzzle__stats').getByText('1',{exact:true}).first().waitFor();pass('parking state retained switching to 2D');
 await page.getByRole('button',{name:'3D',exact:true}).click();await page.locator('.parking-selected').getByText('School bus').waitFor();pass('parking selection retained switching to 3D');
 await page.getByRole('button',{name:'VR',exact:true}).click();await page.getByRole('heading',{name:'School Run — 1 moves'}).waitFor();pass('parking progress retained returning to VR');
 assert.deepEqual(errors,[]);pass('no uncaught page errors');
 console.log('Browser console errors:',JSON.stringify(notes.slice(0,12)));
} catch(e){console.error(e);console.error('Page body:',(await page.locator('body').innerText()).slice(0,2500));console.error('page errors',errors,'console',notes.slice(0,10));await page.screenshot({path:'/tmp/mezzo-smoke-failure.png'});process.exitCode=1}
finally{await browser.close()}
