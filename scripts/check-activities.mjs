import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startWithKeys,keyboardDriver} from './keyboard-driver.mjs';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5204'],{stdio:['ignore','pipe','pipe'],windowsHide:true});let logs='',browser,page;server.stdout.on('data',d=>logs+=d);server.stderr.on('data',d=>logs+=d);
try{
  for(let i=0;;i++){try{if((await fetch('http://127.0.0.1:5204/')).ok)break;}catch{}if(i>120)throw Error(logs);await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});await mkdir('.qa',{recursive:true});
  for(const mobile of [false,true]) {
  const suffix=mobile?'-mobile':'';const context=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1100,height:700},isMobile:mobile,hasTouch:mobile});page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});await page.clock.install();await page.goto('http://127.0.0.1:5204/');await startWithKeys(page);const d=keyboardDriver(page);const act=async(label)=>{if(mobile){assert.equal((await page.locator('[data-action=interact]').textContent()).trim(),label);await page.locator('[data-action=interact]').tap();}else await page.keyboard.press('e');};
  await page.keyboard.press('t');await page.clock.runFor(100);assert.equal(await page.locator('.task-list li').count(),5);await page.keyboard.press('t');await page.clock.runFor(100);
  await d.go(-1.2,3.25);await d.go(-.3,3.25);await d.go(1.3,3.25);await d.go(2.2,3.25);await d.go(2.2,1.40);await d.go(3.92,1.40);await d.go(3.86,1.87);await d.climb(.20,'a');
  await d.go(3.49,1.87);await d.climb(.465,'a');await d.go(3.37,2.07);await d.climb(.73,'s');
  console.log('On kitchen table',JSON.stringify((await d.state()).player));
  await d.go(3.895,2.22);await d.go(3.895,2.8);
  await page.screenshot({path:'.qa/activities-tin-before'+suffix+'.png'});
  for(let i=0;i<2;i++){await act('押す');await page.clock.runFor(450);assert.equal((await d.state()).mode,'play');}
  let s=await d.state();assert.equal(s.activities.tin.secured,true);assert.equal(s.tasks.find(t=>t.id==='prevent-fall').done,true);await page.screenshot({path:'.qa/activities-tin-safe'+suffix+'.png'});console.log('PASS table climb and push',JSON.stringify(s.activities.tin));
  await d.go(4.15,3.25);await d.go(4.15,3.80);await d.go(1.3,3.80);await d.go(1.3,3.25);await d.go(-.3,3.25);await d.go(-.3,-2.7);await d.go(-1.4,-2.7);await d.go(-3.5,-3.05);await d.go(-5.35,-3.05);await d.go(-5.35,-2.34625);await d.climb(.205,'a');await d.go(-5.78,-2.34625);
  await act('窓を開ける');await page.clock.runFor(600);s=await d.state();assert.equal(s.activities.window.open,true);assert.equal(s.tasks.find(t=>t.id==='free-butterfly').done,false);await page.screenshot({path:'.qa/activities-window-open'+suffix+'.png'});console.log('PASS open window',JSON.stringify(s.activities));
  await d.go(-5.25,-2.6);
  // Read positions but use only ordinary movement keys to herd the autonomous butterfly.
  for(let i=0;i<75;i++){
    s=await d.state();if(s.activities.butterfly.escaped)break;const [x,,z]=s.activities.butterfly.position;
    if(x<-5.25){await d.press([]);await page.clock.runFor(1000);continue;}
    const dx=-5.72-x,dz=-2.46625-z,l=Math.hypot(dx,dz),tx=x-dx/l*.28,tz=z-dz/l*.28;
    console.log('herd',i,x.toFixed(2),z.toFixed(2),'stand',tx.toFixed(2),tz.toFixed(2));
    await d.go(Math.min(-3.35,Math.max(-5.2,tx)),Math.min(-1.10,Math.max(-3.15,tz)));await page.clock.runFor(650);
  }
  s=await d.state();assert.equal(s.activities.butterfly.escaped,true,'butterfly exits via open window');assert.equal(s.tasks.find(t=>t.id==='free-butterfly').done,true);await page.screenshot({path:'.qa/activities-butterfly-free'+suffix+'.png'});assert.deepEqual(errors,[]);console.log('PASS butterfly herding and completion',JSON.stringify(s.activities));await context.close();
  }
}catch(error){if(page){console.log('Failure state',await page.evaluate(()=>window.__ZASHIKI__?.snapshot()).catch(()=>null));await page.screenshot({path:'.qa/activities-failure.png'}).catch(()=>{});}throw error;}finally{await browser?.close();server.kill();}
