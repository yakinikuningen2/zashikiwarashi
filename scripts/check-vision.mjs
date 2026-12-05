import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startWithKeys,keyboardDriver} from './keyboard-driver.mjs';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5199'],{stdio:['ignore','pipe','pipe'],windowsHide:true});let logs='',browser,page;server.stdout.on('data',d=>logs+=d);server.stderr.on('data',d=>logs+=d);
try {
  for(let i=0;;i++){try{if((await fetch('http://127.0.0.1:5199/')).ok)break;}catch{}if(i>120)throw Error(logs);await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});await mkdir('.qa',{recursive:true});
  const context=await browser.newContext({viewport:{width:1200,height:800}});page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});await page.clock.install();await page.goto('http://127.0.0.1:5199/');await startWithKeys(page);const d=keyboardDriver(page);
  const samples=await page.evaluate(async()=>{const {checkVisionPixels}=await import('/tests/browserVisionFixture.ts');return [checkVisionPixels(),checkVisionPixels(true)];});
  for(const s of samples){
    console.log('GPU contrast',JSON.stringify({...s,row:undefined,outlinePeak:Math.max(...s.row.map(c=>c[2]))}));
    assert(s.tintedFront[2]>s.tintedFront[0]+30,'normal sight is clearly blue');
    assert(s.alertFront[0]>s.alertFront[2]+30,'alert sight is clearly red, including when another normal view overlaps');
    assert(s.tintedBehind.every((v,i)=>Math.abs(v-s.baseBehind[i])<=1));assert(s.alertBehind.every((v,i)=>Math.abs(v-s.baseBehind[i])<=1));
    assert(s.offAgain.every((v,i)=>Math.abs(v-s.baseFront[i])<=1));assert(s.outside.every((v,i)=>Math.abs(v-s.baseFront[i])<=1));
    assert(Math.max(...s.row.map(c=>c[2]))>s.tintedFront[2]+20,'inside contour contrasts with fill');
  }
  assert(samples[1].tintedFront.every((v,i)=>Math.abs(v-samples[0].tintedFront[i])<=1),'overlapping normal views do not stack their opacity');assert(samples[1].alerts[0]>.99);assert(samples[1].alerts[1]<.01);
  await d.go(-1.2,3.25);await d.go(-.3,3.25);await d.go(-.3,2.5);await page.clock.runFor(1500);await page.screenshot({path:'.qa/vision-clear-play.png'});
  await page.keyboard.press('v');await page.clock.runFor(160);assert.equal(await page.locator('#vision-legend').isVisible(),false);await page.screenshot({path:'.qa/vision-off-play.png'});await page.keyboard.press('v');await page.clock.runFor(160);assert.equal(await page.locator('#vision-legend').isVisible(),true);
  assert.deepEqual(errors,[]);await context.close();console.log('PASS: cyan normal/red alert, clear contour, warning priority across overlapping NPCs, no tint through walls or outside sight, toggle restoration and real-house rendering.');
}catch(error){if(page){console.log(await page.evaluate(()=>window.__ZASHIKI__?.snapshot()).catch(()=>null));await page.screenshot({path:'.qa/vision-failure.png'}).catch(()=>{});}throw error;}finally{await browser?.close();server.kill();}
