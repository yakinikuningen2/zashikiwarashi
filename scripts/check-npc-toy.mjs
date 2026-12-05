import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startWithKeys,keyboardDriver} from './keyboard-driver.mjs';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5200'],{stdio:['ignore','pipe','pipe'],windowsHide:true});let logs='',browser,page;server.stdout.on('data',d=>logs+=d);server.stderr.on('data',d=>logs+=d);
try {
  for(let i=0;;i++){try{if((await fetch('http://127.0.0.1:5200/')).ok)break;}catch{}if(i>120)throw Error(logs);await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});const context=await browser.newContext({viewport:{width:1100,height:700}});page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.install();await page.goto('http://127.0.0.1:5200/');await startWithKeys(page);const d=keyboardDriver(page);await page.keyboard.press('v');await d.go(-1.2,3.25);await d.go(-.3,3.25);await d.go(-.3,2.20);await mkdir('.qa',{recursive:true});
  let previous=(await d.state()).npcs.find(n=>n.name==='お父さん'),forward=false,backward=false,samples=0,shot=false;
  for(let i=0;i<360 && !(forward && backward);i++){
    await page.clock.runFor(250);const s=await d.state(),npc=s.npcs.find(n=>n.name==='お父さん');assert.equal(s.mode,'play');assert.equal(s.items.find(item=>item.id==='toy').moved,false);
    if(npc.position[2]>1.10 && npc.position[2]<1.90){assert.equal(npc.activity,'walk');assert.equal(npc.reacting,false);assert(npc.speed>.15,'resident must keep walking past toy');assert(Math.abs(npc.position[2]-previous.position[2])>.025,'resident must make progress');samples++;if(!shot){await page.screenshot({path:'.qa/npc-walks-past-toy.png'});shot=true;}}
    if(previous.position[2]<1.8 && npc.position[2]>=1.8)forward=true;if(forward && previous.position[2]>1.2 && npc.position[2]<=1.2)backward=true;previous=npc;
  }
  assert(forward && backward,'resident crosses untouched toy in both directions');assert(samples>=8);assert.deepEqual(errors,[]);await context.close();console.log('PASS: resident walks continuously over the untouched hallway toy in both directions, with no stalled collision or forced reaction.');
}catch(error){if(page)console.log(await page.evaluate(()=>window.__ZASHIKI__?.snapshot()).catch(()=>null));throw error;}finally{await browser?.close();server.kill();}
