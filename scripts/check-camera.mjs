import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
import {startWithKeys,keyboardDriver} from './keyboard-driver.mjs';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5197'],{stdio:['ignore','pipe','pipe'],windowsHide:true});let logs='',browser,page;server.stdout.on('data',d=>logs+=d);server.stderr.on('data',d=>logs+=d);
try {
  for(let i=0;;i++){try{if((await fetch('http://127.0.0.1:5197/')).ok)break;}catch{}if(i>120)throw Error(logs);await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:1100,height:700}});page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install();await page.goto('http://127.0.0.1:5197/');await page.mouse.move(500,300);await startWithKeys(page);const d=keyboardDriver(page);
  const locked=()=>page.waitForFunction(()=>document.pointerLockElement===document.querySelector('canvas.game'));
  await locked();
  for(let i=1;i<=10;i++){
    const before=await d.state();await page.mouse.move(1100+i*700,300);await page.clock.runFor(40);const after=await d.state();
    assert(after.camera.yaw<before.camera.yaw-.5,'rotation continues beyond screen edge');await locked();assert.equal(after.mode,'play');assert.equal(await page.locator('canvas.game').evaluate(e=>getComputedStyle(e).cursor),'none');
  }
  await page.keyboard.press('q');await page.clock.runFor(40);await page.keyboard.down('w');await page.keyboard.down('Shift');await page.clock.runFor(180);
  const moving=await d.state();assert.equal(moving.stealth.detectionPaused,true);
  await page.keyboard.press('g');await page.clock.runFor(180);const normal=await d.state();assert.equal(normal.stealth.detectionPaused,false);assert.equal(normal.mode,'play');assert.equal(normal.input.movement.z,-1);assert.equal(normal.input.running,true);assert(Math.hypot(normal.player.position[0]-moving.player.position[0],normal.player.position[2]-moving.player.position[2])>.04);
  await page.keyboard.down('g');await page.keyboard.down('g');await page.clock.runFor(150);await page.keyboard.up('g');const dev=await d.state();assert.equal(dev.stealth.detectionPaused,true,'holding G must not toggle repeatedly');assert.equal(dev.input.movement.z,-1);assert.equal(dev.input.running,true);assert.equal(dev.stealth.suspicion,0);await locked();await page.keyboard.up('w');await page.keyboard.up('Shift');
  await page.keyboard.press('Tab');await page.waitForFunction(()=>!document.pointerLockElement);await page.clock.runFor(60);assert.equal((await d.state()).mode,'play');const visible=await d.state();await page.mouse.move(450,300);await page.clock.runFor(60);assert.equal((await d.state()).camera.yaw,visible.camera.yaw);
  await page.keyboard.press('Tab');await locked();await page.clock.runFor(60);const recaptured=await d.state();await page.mouse.move(1900,340);await page.clock.runFor(60);assert(Math.abs((await d.state()).camera.yaw-recaptured.camera.yaw)>.1);
  await page.keyboard.press('t');await page.clock.runFor(60);assert.equal((await d.state()).mode,'tasks');await page.waitForFunction(()=>!document.pointerLockElement);await page.keyboard.press('t');await locked();await page.clock.runFor(60);
  await page.keyboard.press('Escape');await page.clock.runFor(80);assert.equal((await d.state()).mode,'pause');await page.keyboard.press('Enter');await locked();await page.clock.runFor(60);assert.equal((await d.state()).mode,'play');
  await page.keyboard.press('q');await page.clock.runFor(40);await d.go(-2.2,4.18);await page.keyboard.press('e');await page.clock.runFor(60);assert.equal((await d.state()).mode,'inspect');await page.waitForFunction(()=>!document.pointerLockElement);await page.keyboard.press('e');await locked();await page.clock.runFor(60);assert.equal((await d.state()).mode,'play');
  assert.deepEqual(errors,[]);await context.close();
  const fallback=await browser.newContext({viewport:{width:1100,height:700}});await fallback.addInitScript(()=>{HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.reject(new Error('Fixture: pointer lock denied'));});page=await fallback.newPage();await page.clock.install();await page.goto('http://127.0.0.1:5197/');await page.mouse.move(500,300);await startWithKeys(page);
  const before=await page.evaluate(()=>window.__ZASHIKI__.snapshot());await page.mouse.move(620,340);await page.clock.runFor(60);const after=await page.evaluate(()=>window.__ZASHIKI__.snapshot());assert(after.camera.yaw<before.camera.yaw-.2);assert(after.camera.pitch>before.camera.pitch+.05);await fallback.close();
  console.log('PASS: keyboard Start captures mouse; repeated rotation beyond viewport; Tab releases/recaptures; tasks, pause and inspection recapture; G switches both ways while W+Shift stay held; repeat G does not flicker; fallback remains usable.');
} catch(error){if(page)console.log(await page.evaluate(()=>window.__ZASHIKI__?.snapshot()).catch(()=>null));throw error;}finally{await browser?.close();server.kill();}
