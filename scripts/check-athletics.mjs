import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { startWithKeys, keyboardDriver } from './keyboard-driver.mjs';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5196'],{stdio:['ignore','pipe','pipe'],windowsHide:true});let logs='',browser,page;server.stdout.on('data',d=>logs+=d);server.stderr.on('data',d=>logs+=d);
try {
  for(let i=0;;i++){try{if((await fetch('http://127.0.0.1:5196/')).ok)break;}catch{}if(i>120)throw Error(logs);await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});await mkdir('.qa',{recursive:true});
  for(const name of ['sofa','closet','bedroom']) {
    const context=await browser.newContext({viewport:{width:1100,height:700}});page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});await page.clock.install();await page.goto('http://127.0.0.1:5196/');await startWithKeys(page);const d=keyboardDriver(page);
    if(name==='sofa') {
      await d.go(-4.7,3);await d.go(-3.98,2.86);await d.go(-3.98,2.16);await d.go(-4.26,2.16);await d.go(-4.26,1.68);await d.climb(.138,'a');await d.go(-4.53,1.68);await d.climb(.18,'a');await d.go(-4.82,1.68);await d.climb(.50,'a',true);await d.go(-5.2,.84);await d.climb(.66,'w');await d.go(-5.49,.69);await d.climb(.97,'a',true);
    } else if(name==='closet') {
      await d.go(-1.2,3.25);await d.go(-.3,3.25);await d.go(-.3,-2.7);await d.go(-1.4,-2.7);await d.go(-3.6,-3.05);await d.go(-4.85,-3.05);await d.climb(.22,'w');await d.go(-5.04,-3.42);await d.climb(.4,'a');await d.go(-5.35,-3.64);await d.climb(.685,'w');await d.go(-5.35,-3.93);await d.climb(1.015,'w',true);
    } else {
      await d.go(-1.2,3.25);await d.go(-.3,3.25);await d.go(-.3,-.8);await d.go(1.2,-.8);await d.go(2.93,-.4);await d.climb(.225,'d');await d.go(3.7,.46);await d.climb(.44,'s');
    }
    await page.keyboard.press('ArrowDown');await page.clock.runFor(150);await page.keyboard.up('ArrowDown');await page.screenshot({path:'.qa/athletics-'+name+'.png'});assert.deepEqual(errors,[]);console.log('PASS household route',name,JSON.stringify((await d.state()).player.position));await context.close();
  }
}catch(error){if(page){console.log(await page.evaluate(()=>window.__ZASHIKI__?.snapshot()).catch(()=>null));await page.screenshot({path:'.qa/athletics-failure.png'}).catch(()=>{});}throw error;}finally{await browser?.close();server.kill();}
