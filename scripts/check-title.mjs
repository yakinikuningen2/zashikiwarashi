import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5193'], { stdio: ['ignore','pipe','pipe'], windowsHide:true });
let logs=''; server.stdout.on('data',d=>logs+=d);server.stderr.on('data',d=>logs+=d);let browser;
try {
  for(let i=0;;i++){try{if((await fetch('http://127.0.0.1:5193/')).ok)break;}catch{}if(i>120)throw Error(logs);await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});await mkdir('.qa',{recursive:true});
  for(const config of [
    {name:'desktop',viewport:{width:1280,height:720},hasTouch:false,isMobile:false,deviceScaleFactor:1.5},
    {name:'phone-portrait',viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2},
    {name:'phone-landscape',viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2},
    {name:'small-landscape',viewport:{width:568,height:320},hasTouch:true,isMobile:true,deviceScaleFactor:1},
  ]) {
    const {name,...options}=config,context=await browser.newContext(options),page=await context.newPage();const errors=[];
    page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.goto('http://127.0.0.1:5193/');await page.waitForFunction(()=>!!window.__ZASHIKI__);await page.waitForTimeout(200);
    const state=()=>page.evaluate(()=>window.__ZASHIKI__.snapshot());
    const box=await page.locator('.title-screen').boundingBox();assert.equal(box.width,options.viewport.width);assert.equal(box.height,options.viewport.height);
    assert.equal(await page.locator('.start-menu').count(),0);assert.equal((await state()).graphics.antialias,true);
    for(const id of ['start','athletic','title-help','title-settings']){const b=await page.locator('#'+id).boundingBox();assert(b.x>=0&&b.y>=0&&b.x+b.width<=box.width+1&&b.y+b.height<=box.height+1,id+' within screen');}
    await page.screenshot({path:'.qa/title-'+name+'.png'});
    await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');assert.equal(await page.locator('#title-help-page').isVisible(),true);
    await page.screenshot({path:'.qa/title-help-'+name+'.png'});await page.keyboard.press('Escape');assert.equal(await page.locator('#start').isVisible(),true);
    await page.locator('#title-settings').click();assert.equal(await page.locator('#title-settings-page').isVisible(),true);
    await page.locator('#graphics-quality').selectOption('low');await page.waitForFunction(()=>window.__ZASHIKI__.snapshot().graphics.quality==='low');
    assert.equal((await state()).graphics.shadowSize,512);assert.equal((await state()).graphics.antialias,true);
    await page.locator('#graphics-quality').selectOption(options.hasTouch?'standard':'high');
    await page.locator('#start-test').focus(); await page.keyboard.press('Space'); assert.equal(await page.locator('#start-test').isChecked(),true); await page.keyboard.press('Space'); assert.equal(await page.locator('#start-test').isChecked(),false);
    await page.locator('#start-test').check();await page.locator('#title-settings-page [data-title-back]').click();
    await page.locator('#start').click();await page.waitForFunction(()=>window.__ZASHIKI__.snapshot().mode==='play');await page.waitForTimeout(300);
    await page.screenshot({path:'.qa/graphics-'+name+'.png'});
    assert.equal(await page.locator('.title-screen').isVisible(),false);
    await page.keyboard.press('Escape');await page.locator('#title').click();await page.waitForFunction(()=>window.__ZASHIKI__.snapshot().mode==='intro');
    assert.equal(await page.locator('#start').isVisible(),true);assert.deepEqual(errors,[]);console.log('PASS',name,JSON.stringify((await state()).graphics));await context.close();
  }
}finally{await browser?.close();server.kill();}
