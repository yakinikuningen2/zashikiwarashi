import assert from 'node:assert/strict';
import {spawn}from'node:child_process';import{mkdir}from'node:fs/promises';import{chromium}from'playwright';import{startWithKeys,keyboardDriver}from'./keyboard-driver.mjs';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5206'],{stdio:'ignore',windowsHide:true});let browser,page;
try{
  for(let i=0;;i++){try{if((await fetch('http://127.0.0.1:5206/')).ok)break;}catch{}if(i>120)throw Error('Server timeout');await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});page=await browser.newPage({viewport:{width:1100,height:700}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.install();await page.goto('http://127.0.0.1:5206/');await startWithKeys(page);const d=keyboardDriver(page);
  for(const running of [false,true])for(const pair of [['w','a'],['w','d'],['s','a'],['s','d']]){
    await d.press([...pair,...running?['Shift']:[]]);await page.clock.runFor(60);
    for(const key of ['g','F2'])for(const enabled of [false,true]){
      const before=await d.state();await page.keyboard.press(key);await page.clock.runFor(80);const after=await d.state();assert.equal(after.input.receivedShortcuts[key==='g'?'g':'f2'],before.input.receivedShortcuts[key==='g'?'g':'f2']+1,'physical key event reaches the input listener');assert.equal(after.mode,'play');assert.equal(after.stealth.detectionPaused,enabled,'toggle '+key+' while '+pair+' running='+running);assert(Math.abs(after.input.movement.x)>.7 && Math.abs(after.input.movement.z)>.7);assert.equal(after.input.running,running);assert(Math.hypot(after.player.position[0]-before.player.position[0],after.player.position[2]-before.player.position[2])>.01);
    }
    await d.press([]);await page.clock.runFor(80);
  }
  await page.keyboard.press('F3');await page.clock.runFor(120);assert((await page.locator('#debug-panel').textContent()).includes('キー受信 G:'));await page.keyboard.press('F3');await page.clock.runFor(120);
  console.log('PASS G and F2: all four diagonals, walking/running, input and movement continue.');
  await d.go(-1.2,3.25);await d.go(0,3.25);await d.go(0,-4.70);await d.go(0,-5.5);assert.equal(await page.locator('#room-name').textContent(),'トイレ');await d.go(0,-5.90);
  await mkdir('.qa',{recursive:true});await page.screenshot({path:'.qa/toilet-room.png'});await d.press(['w']);await page.clock.runFor(1500);await d.press([]);let s=await d.state();assert(s.player.position[2]>-6.32 && s.player.position[2]<-6.25,'bowl blocks at the actual narrow base');assert.equal(s.player.grounded,true);
  await d.go(0,-6.10);await d.go(.15,-6.10);await d.go(.15,-6.50);assert((await d.state()).player.position[2]<-6.45,'walk beside the narrow ceramic base');await d.go(.15,-6.10);await d.go(0,-5.80);
  await d.go(0,-4.70);assert.equal(await page.locator('#room-name').textContent(),'廊下');await page.setViewportSize({width:390,height:844});await d.go(0,-5.8);assert.equal(await page.locator('#room-name').textContent(),'トイレ');await page.screenshot({path:'.qa/toilet-portrait.png'});assert.deepEqual(errors,[]);console.log('PASS toilet: actual hall entry/return, ceramic bowl collision, room label, map and portrait view.');
}catch(e){if(page){console.log(JSON.stringify(await page.evaluate(()=>window.__ZASHIKI__?.snapshot()).catch(()=>null)));await page.screenshot({path:'.qa/toilet-failure.png'}).catch(()=>{});}throw e;}finally{await browser?.close();server.kill();}
