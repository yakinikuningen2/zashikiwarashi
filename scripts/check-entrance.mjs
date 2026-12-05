import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startWithKeys,keyboardDriver} from './keyboard-driver.mjs';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5198'],{stdio:['ignore','pipe','pipe'],windowsHide:true});let logs='',browser,page;server.stdout.on('data',d=>logs+=d);server.stderr.on('data',d=>logs+=d);
try {
  for(let i=0;;i++){try{if((await fetch('http://127.0.0.1:5198/')).ok)break;}catch{}if(i>120)throw Error(logs);await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});await mkdir('.qa',{recursive:true});
  const context=await browser.newContext({viewport:{width:1200,height:800}});page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.install();await page.goto('http://127.0.0.1:5198/');await startWithKeys(page);const d=keyboardDriver(page);await page.keyboard.press('v');
  await d.go(-1.2,3.25);await d.go(.2,3.25);await d.go(.2,5.24);assert(Math.abs((await d.state()).player.position[1]-.017)<.003);
  await d.go(.2,5.42);assert((await d.state()).player.position[1]>.009);await d.go(.2,5.85);assert(Math.abs((await d.state()).player.position[1]+.09)<.003);
  await page.keyboard.press('c');await page.clock.runFor(60);await d.press(['a','Shift']);await page.clock.runFor(8500);await d.press([]);let s=await d.state();assert(s.player.crouched);assert(s.player.position[0]>-1.263);assert(s.player.grounded);assert(s.player.position[1]>-.093);
  await d.go(-.55,5.85);await d.go(-.55,7.03);await d.press(['s','Shift']);await page.clock.runFor(6500);await d.press([]);s=await d.state();assert(s.player.position[2]<7.193);assert(s.player.position[1]>-.093);assert(s.player.grounded);
  await d.go(.4,7.03);await d.press(['d','Shift']);await page.clock.runFor(7000);await d.press([]);s=await d.state();assert(s.player.position[0]<1.263);assert(s.player.position[1]>-.093);assert(s.player.grounded);
  await d.go(.4,7.03);await d.go(.4,5.70);await d.go(.2,5.60);await page.keyboard.press('c');await page.clock.runFor(60);await d.climb(.01,'w');await d.go(.2,5.24);
  await d.press(['s']);await page.clock.runFor(40);await d.press([]);await page.keyboard.press('q');await page.keyboard.down('ArrowUp');await page.clock.runFor(200);await page.keyboard.up('ArrowUp');await page.clock.runFor(100);await page.screenshot({path:'.qa/entrance-rebuilt-play.png'});
  assert.deepEqual(errors,[]);await context.close();
  const visualContext=await browser.newContext({viewport:{width:900,height:900}});page=await visualContext.newPage();await page.goto('http://127.0.0.1:5198/');
  for(const [name,angle,crouch] of [['front',0,false],['side',Math.PI/2,false],['back',Math.PI,false],['crouch',.65,true]]){await page.evaluate(async({angle,crouch})=>{const {previewCharacter}=await import('/tests/browserVisualFixture.ts');previewCharacter(angle,crouch);},{angle,crouch});await page.screenshot({path:'.qa/hair-'+name+'.png'});}
  await page.setViewportSize({width:1200,height:900});await page.evaluate(async()=>{const {previewEntrance}=await import('/tests/browserVisualFixture.ts');previewEntrance();});await page.screenshot({path:'.qa/entrance-rebuilt-overview.png'});await visualContext.close();
  console.log('PASS: walk on timber landing, descend to stone, crouch/run against side walls and door, no outdoor escape or floor fall-through, climb back; hair and entry previews rendered.');
}catch(error){if(page){console.log(await page.evaluate(()=>window.__ZASHIKI__?.snapshot()).catch(()=>null));await page.screenshot({path:'.qa/entrance-failure.png'}).catch(()=>{});}throw error;}finally{await browser?.close();server.kill();}
