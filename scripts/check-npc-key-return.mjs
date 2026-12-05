import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startWithKeys,keyboardDriver} from './keyboard-driver.mjs';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5203'],{stdio:['ignore','pipe','pipe'],windowsHide:true});let logs='',browser,page;server.stdout.on('data',d=>logs+=d);server.stderr.on('data',d=>logs+=d);
try {
  for(let i=0;;i++){try{if((await fetch('http://127.0.0.1:5203/')).ok)break;}catch{}if(i>120)throw Error(logs);await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});await mkdir('.qa',{recursive:true});
  for(const side of [-1,1]) {
    const context=await browser.newContext({viewport:{width:1100,height:700}});page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.clock.install();await page.goto('http://127.0.0.1:5203/');await startWithKeys(page);const d=keyboardDriver(page);await page.keyboard.press('v');
    await d.go(-1.2,3.25);await d.go(-.3,3.25);await d.go(-.3,-.8);await d.go(1.2,-.8);await d.go(2.75,-1.72);await d.go(5.92,-1.72);await d.go(5.92,-.76);await page.keyboard.press('f');await page.clock.runFor(100);assert.equal((await d.state()).held,'key');
    await d.go(5.92,-1.72);await d.go(2.75,-1.72);await d.go(1.2,-.8);await d.go(-.3,-.8);await d.go(-.3,5.34);await d.go(side*.32,5.34);await d.press([side<0?'d':'a']);await page.clock.runFor(40);await d.press([]);await page.clock.runFor(140);await page.keyboard.press('f');await page.clock.runFor(120);
    let previous=await d.state();assert(previous.tasks.find(t=>t.id==='return-key').done);const key=previous.items.find(i=>i.id==='key');assert.equal(key.status,'placed');assert(key.position[2]>5.30,'key is deep enough on mat to exercise the step-down');
    const trail=[],returners=new Set(),resumed=new Set();let maxStep=0;
    for(let frame=0;frame<3000 && !resumed.size;frame++){
      await page.clock.runFor(50);const current=await d.state();assert.equal(current.mode,'play');const elapsed=current.time-previous.time;
      for(const npc of current.npcs){const before=previous.npcs.find(n=>n.name===npc.name);if(before.returning || npc.returning){const distance=Math.hypot(npc.position[0]-before.position[0],npc.position[2]-before.position[2]);assert(distance<=.5*elapsed+.006,'NPC warped during key return: '+JSON.stringify({before:before.position,after:npc.position,distance,elapsed}));maxStep=Math.max(maxStep,distance);trail.push({time:current.time,name:npc.name,position:npc.position,distance});}if(npc.returning)returners.add(npc.name);if(returners.has(npc.name) && !npc.reacting && npc.position[2]<4)resumed.add(npc.name);}
      previous=current;
    }
    assert.equal(previous.items.find(i=>i.id==='key').status,'collected');assert(resumed.size>0,'resident resumes life after walking off entrance mat');assert(trail.length>20);assert.deepEqual(errors,[]);
    await writeFile('.qa/key-return-'+side+'.json',JSON.stringify({key:key.position,maxStep,trail},null,2));await page.screenshot({path:'.qa/key-return-stable-'+side+'.png'});console.log('PASS deep mat key return',side,JSON.stringify({key:key.position,samples:trail.length,maxStep,resumed:[...resumed]}));await context.close();
  }
}catch(error){if(page)console.log(await page.evaluate(()=>window.__ZASHIKI__?.snapshot()).catch(()=>null));throw error;}finally{await browser?.close();server.kill();}
