import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
import {startWithKeys,keyboardDriver} from './keyboard-driver.mjs';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5202'],{stdio:['ignore','pipe','pipe'],windowsHide:true});let logs='',browser,page;server.stdout.on('data',d=>logs+=d);server.stderr.on('data',d=>logs+=d);
try {
  for(let i=0;;i++){try{if((await fetch('http://127.0.0.1:5202/')).ok)break;}catch{}if(i>120)throw Error(logs);await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});const context=await browser.newContext({viewport:{width:1100,height:700}});page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.install();await page.goto('http://127.0.0.1:5202/');await startWithKeys(page);const d=keyboardDriver(page);
  const focus=()=>page.locator('canvas.game').evaluate(el=>document.activeElement===el);
  const showCursor=async()=>{if(await page.evaluate(()=>!!document.pointerLockElement)){await page.keyboard.press('Tab');await page.waitForFunction(()=>!document.pointerLockElement);}await page.clock.runFor(100);};
  await showCursor();await page.locator('#vision-toggle').click();await page.clock.runFor(150);assert.equal((await d.state()).vision.enabled,false);assert(await focus());
  await page.locator('#vision-toggle').click();await page.clock.runFor(150);assert.equal((await d.state()).vision.enabled,true);assert(await focus());
  const jump=async()=>{const before=await d.state();await page.keyboard.press('Space');await page.clock.runFor(140);const after=await d.state();assert.equal(after.vision.enabled,before.vision.enabled,'jump must not toggle sight');assert.equal(after.stealth.detectionPaused,before.stealth.detectionPaused,'jump must not toggle development mode');assert(after.player.position[1]>before.player.position[1]+.02,'Space must jump');await page.clock.runFor(600);};
  await jump();await page.keyboard.press('Tab');await page.waitForFunction(()=>!!document.pointerLockElement);assert(await focus());await jump();
  // Defensive case: even a stale/programmatically focused HUD button cannot consume jump.
  await page.locator('#vision-toggle').focus();await jump();assert.equal((await d.state()).vision.enabled,true);
  await showCursor();await page.locator('#test-toggle').click();await page.clock.runFor(150);assert(await focus());await jump();await page.locator('#test-toggle').click();await page.clock.runFor(150);assert(await focus());
  await page.locator('#cursor-toggle').click();await page.waitForFunction(()=>!!document.pointerLockElement);assert(await focus());await jump();assert(await page.evaluate(()=>!!document.pointerLockElement),'jump must not release cursor capture');
  await page.keyboard.press('Escape');await page.clock.runFor(100);assert.equal((await d.state()).mode,'pause');await page.keyboard.press('Space');await page.clock.runFor(150);assert.equal((await d.state()).mode,'play','Space must still activate a real pause menu button');
  await page.keyboard.press('t');await page.clock.runFor(100);assert.equal((await d.state()).mode,'tasks');await page.keyboard.press('Space');await page.clock.runFor(150);assert.equal((await d.state()).mode,'play','Space must still activate the task close button');
  for(let i=0;i<12;i++){await jump();assert.equal((await d.state()).vision.enabled,true);}
  assert.equal(await page.locator('#vision-legend').isVisible(),true);assert.deepEqual(errors,[]);await context.close();console.log('PASS: sight-button click then jump with/without pointer lock, stale HUD focus, developer/cursor buttons, repeated jumps; sight stays enabled, while Space still operates pause/task/title controls.');
}catch(error){if(page)console.log(await page.evaluate(()=>window.__ZASHIKI__?.snapshot()).catch(()=>null));throw error;}finally{await browser?.close();server.kill();}
