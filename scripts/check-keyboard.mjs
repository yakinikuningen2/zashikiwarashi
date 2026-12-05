import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startWithKeys, keyboardDriver } from './keyboard-driver.mjs';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5195'],{stdio:['ignore','pipe','pipe'],windowsHide:true});let logs='',browser,page;server.stdout.on('data',d=>logs+=d);server.stderr.on('data',d=>logs+=d);
try {
  for(let i=0;;i++){try{if((await fetch('http://127.0.0.1:5195/')).ok)break;}catch{}if(i>120)throw Error(logs);await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});const context=await browser.newContext({viewport:{width:1280,height:720}});page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.addInitScript(()=>{window.__pointerLockRequests=0;const request=HTMLCanvasElement.prototype.requestPointerLock;HTMLCanvasElement.prototype.requestPointerLock=function(...args){window.__pointerLockRequests++;return request.apply(this,args);};});
  await page.clock.install();await page.goto('http://127.0.0.1:5195/');assert.equal(await page.locator('#start').evaluate(el=>getComputedStyle(el).cursor),'none');
  await page.mouse.move(30,30);assert.equal(await page.locator('#start').evaluate(el=>getComputedStyle(el).cursor),'none');
  await startWithKeys(page);const d=keyboardDriver(page);
  await page.mouse.move(400,250);assert.equal(await page.locator('canvas.game').evaluate(el=>getComputedStyle(el).cursor),'none');
  await page.keyboard.press('Tab');await page.clock.runFor(30);assert.notEqual(await page.locator('canvas.game').evaluate(el=>getComputedStyle(el).cursor),'none');
  await page.keyboard.press('Tab');await page.clock.runFor(30);assert.equal(await page.locator('canvas.game').evaluate(el=>getComputedStyle(el).cursor),'none');
  const first=await d.state();await d.press(['ArrowRight','w']);await page.clock.runFor(250);await d.press([]);const moved=await d.state();assert(moved.camera.yaw<first.camera.yaw-.2);assert(Math.hypot(moved.player.position[0]-first.player.position[0],moved.player.position[2]-first.player.position[2])>.03);
  await d.press(['ArrowUp']);await page.clock.runFor(200);await d.press([]);assert((await d.state()).camera.pitch<moved.camera.pitch-.1);
  await page.keyboard.press('q');await page.clock.runFor(100);assert(Math.abs((await d.state()).camera.pitch-.28)<.001);
  await page.keyboard.press('Escape');await page.clock.runFor(60);assert.equal((await d.state()).mode,'pause');assert.equal(await page.locator('#resume').evaluate(el=>el===document.activeElement),true);
  await page.keyboard.press('ArrowDown');assert.equal(await page.locator('#restart').evaluate(el=>el===document.activeElement),true);await page.keyboard.press('ArrowUp');await page.keyboard.press('Enter');await page.clock.runFor(100);assert.equal((await d.state()).mode,'play');
  await page.keyboard.press('h');await page.clock.runFor(80);assert.equal(await page.locator('.pause-help').isVisible(),true);await page.keyboard.press('PageDown');await page.keyboard.press('Escape');await page.clock.runFor(80);
  await page.keyboard.press('m');await page.clock.runFor(50);assert.equal(await page.locator('.house-map').isVisible(),false);await page.keyboard.press('m');await page.clock.runFor(50);assert.equal(await page.locator('.house-map').isVisible(),true);
  await page.keyboard.press('t');await page.clock.runFor(60);await page.keyboard.press('ArrowDown');assert.equal(await page.locator('.item-recovery summary').evaluate(el=>el===document.activeElement),true);await page.keyboard.press('Enter');await page.keyboard.press('ArrowDown');assert.equal(await page.locator('.recovery-buttons button').first().evaluate(el=>el===document.activeElement),true);await page.keyboard.press('Enter');await page.keyboard.press('Escape');await page.clock.runFor(80);
  await d.go(-4.7,3.35); await d.go(-4.7,2.05); await d.go(-5.1,2.05); await page.keyboard.press('f'); await page.clock.runFor(80); assert.equal((await d.state()).held,'coin');
  await d.go(-4.7,2.05); await d.go(-4.7,3.65); await d.go(-2.15,3.65); await page.keyboard.press('f'); await page.clock.runFor(80); assert.equal((await d.state()).held,null);
  await d.go(-2.2,4.18);await page.keyboard.press('e');await page.clock.runFor(50);assert.equal((await d.state()).mode,'inspect');await page.keyboard.press('e');await page.clock.runFor(50);assert.equal((await d.state()).mode,'play');
  await page.keyboard.press('e');await page.clock.runFor(50);await page.keyboard.press('Enter');await page.clock.runFor(50);assert.equal((await d.state()).mode,'play');
  for (const before of [true,false]) {
    if(before) await page.keyboard.down('a');
    await page.keyboard.press('e');await page.clock.runFor(50);assert.equal((await d.state()).mode,'inspect');
    if(!before) await page.keyboard.down('a');
    const pos=(await d.state()).player.position;
    await page.keyboard.press('e');await page.clock.runFor(250);await page.keyboard.up('a');await page.clock.runFor(150);
    const after=(await d.state()).player.position;assert(Math.hypot(after[0]-pos[0],after[2]-pos[2])>.04,'held direction resumes after inspection');
    await d.go(-2.2,4.18);
  }
  await d.go(-1.2,3.25); await d.go(.20,3.25); await d.go(.20,5.24);
  assert.equal(await page.locator('#room-name').textContent(),'玄関'); assert(Math.abs((await d.state()).player.position[1]-.017)<.004);
  const aim = async (yaw,pitch) => {
    for(let i=0;i<160;i++){const c=(await d.state()).camera, delta=Math.atan2(Math.sin(yaw-c.yaw),Math.cos(yaw-c.yaw));if(Math.abs(delta)<.02)break;await d.press([delta>0?'ArrowLeft':'ArrowRight']);await page.clock.runFor(Math.min(80,Math.max(16,Math.abs(delta)/1.9*950)));}await d.press([]);
    for(let i=0;i<100;i++){const delta=pitch-(await d.state()).camera.pitch;if(Math.abs(delta)<.02)break;await d.press([delta>0?'ArrowDown':'ArrowUp']);await page.clock.runFor(Math.min(80,Math.max(16,Math.abs(delta)/1.4*950)));}await d.press([]);
  };
  await aim(0,.28); await d.go(.20,7.02); await d.press(['s']); await page.clock.runFor(350); await d.press([]); assert((await d.state()).player.position[2]<7.13);
  await d.go(.20,5.60);await d.climb(.01,'w');await d.go(.20,5.24);await d.go(.20,3.30);await d.go(-.40,3.30);await aim(-Math.PI,-.38);await page.clock.runFor(100);await mkdir('.qa',{recursive:true});await page.screenshot({path:'.qa/entrance-keyboard.png'});
  await d.go(-.2,3.3);await d.go(0,1.22);await d.go(0,1.88);await d.go(0,1.22);
  await d.go(0,1.40);await aim(0,.28);await d.press(['s']);await page.keyboard.press('Space');await page.clock.runFor(400);await d.press([]);await page.clock.runFor(200);assert((await d.state()).player.position[2]>1.50,'jump and land over toy');await d.go(0,1.95);
  assert.equal(await page.locator('canvas.game').evaluate(el=>getComputedStyle(el).cursor),'none');assert((await page.evaluate(()=>window.__pointerLockRequests))>0);
  await mkdir('.qa',{recursive:true});await page.screenshot({path:'.qa/keyboard-only-play.png'});
  await page.keyboard.press('Escape');await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');await page.clock.runFor(60);assert.equal((await d.state()).mode,'intro');assert.equal(await page.locator('#start').evaluate(el=>el===document.activeElement),true);
  assert.deepEqual(errors,[]);console.log('PASS keyboard-only: start, simultaneous WASD and camera, recenter, pause, help, map, tasks/recovery, inspection, entrance and closed door, resume, title return; pointer captured during play, cursor only by Tab, held movement after inspection, toy walk-over and jump landing.');
}catch(error){if(page){console.log(await page.evaluate(()=>window.__ZASHIKI__?.snapshot()).catch(()=>null));await page.screenshot({path:'.qa/keyboard-failure.png'}).catch(()=>{});}throw error;}finally{await browser?.close();server.kill();}
