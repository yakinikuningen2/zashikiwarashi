import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { keyboardDriver } from './keyboard-driver.mjs';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5194'],{stdio:['ignore','pipe','pipe'],windowsHide:true});
let logs='',browser,page;server.stdout.on('data',d=>logs+=d);server.stderr.on('data',d=>logs+=d);
try {
  for(let i=0;;i++){try{if((await fetch('http://127.0.0.1:5194/')).ok)break;}catch{}if(i>120)throw Error(logs);await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:960,height:600},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.clock.install();await page.goto('http://127.0.0.1:5194/');await page.locator('#title-settings').click();await page.locator('#start-test').check();await page.locator('#title-settings-page [data-title-back]').click();await page.locator('#start').tap();await page.clock.runFor(200);
  const {state,go,climb,press}=keyboardDriver(page);
  // Cross the real carpet lip using only walking/running, without a jump.
  await go(-3.5,3.75);await go(-3.5,3.30);assert((await state()).player.grounded);assert(Math.abs((await state()).player.position[1]-.02)<.003);
  await go(-1.65,2.05);await go(-1.65,1.88);await page.keyboard.press('e');await page.clock.runFor(100);assert.equal((await state()).mode,'play');assert((await state()).player.position[1]<.03,'E must not climb');await climb(.13,'w');
  assert(Math.abs((await state()).player.position[1]-.13)<.003,'climb onto stool');console.log('PASS stool');
  await go(-1.65,1.43);await climb(.28,'w');
  assert(Math.abs((await state()).player.position[1]-.28)<.003,'climb onto wooden box');console.log('PASS box');
  await go(-1.6,1.26);await go(-1.6,1.10);await press(['w']);await page.clock.runFor(40);await press([]);await page.clock.runFor(40);
  await page.keyboard.press('r');await page.clock.runFor(300);assert.equal((await state()).player.climbing,false);assert(Math.abs((await state()).player.position[1]-.28)<.003,'top shelf cannot be reached from standing');
  await page.keyboard.press('Space');await page.clock.runFor(60);const jumping=await state();assert.equal(jumping.player.grounded,false);assert(jumping.player.position[1]>.30);
  // The ordinary mobile action button also queues a grab while still just below the edge.
  await page.locator('[data-action=climb]').tap();await page.clock.runFor(200);assert.equal((await state()).player.climbing,true);
  await mkdir('.qa',{recursive:true});await page.screenshot({path:'.qa/jump-climb-grab.png'});
  await page.clock.runFor(650);const landed=await state();assert.equal(landed.player.climbing,false);assert.equal(landed.player.grounded,true);assert(Math.abs(landed.player.position[1]-.64)<.003,'land on the tall shelf');
  await page.screenshot({path:'.qa/jump-climb-landed.png'});
  const vision=await page.evaluate(async()=>{const {VISION,createNpcCamera}=await import('/src/npc/vision.ts');return {range:VISION.range,fov:VISION.fov,far:createNpcCamera().far};});
  assert.deepEqual(vision,{range:3.8,fov:92,far:3.8});assert.deepEqual(errors,[]);
  console.log('PASS real house: walk over floor lip, stool and box climbs, jump plus buffered mobile grab onto 64cm shelf, safe landing, vision depth 3.8m with original angle.');
}catch(error){if(page){console.log(await page.evaluate(()=>window.__ZASHIKI__?.snapshot()).catch(()=>null));await page.screenshot({path:'.qa/locomotion-failure.png'}).catch(()=>{});}throw error;}
finally{await browser?.close();server.kill();}
