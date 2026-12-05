import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5192'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
let logs = ''; server.stdout.on('data', d => logs += d); server.stderr.on('data', d => logs += d);
let browser, page;
try {
  for (let i = 0; ; i++) { try { if ((await fetch('http://127.0.0.1:5192/')).ok) break; } catch {} if (i > 120) throw Error(logs); await new Promise(r => setTimeout(r, 100)); }
  browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 960, height: 600 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  page = await context.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.clock.install(); await page.goto('http://127.0.0.1:5192/');
  await page.locator('#title-settings').click();assert((await page.locator('label.title-test').textContent()).includes('無敵モード')); await page.locator('#start-test').check(); await page.locator('#title-settings-page [data-title-back]').click(); await page.locator('#start').tap(); await page.clock.runFor(160);
  const entryVisitors=new Set(),resumedVisitors=new Set();
  const state = async () => {
    const s=await page.evaluate(()=>window.__ZASHIKI__.snapshot());
    for(const npc of s.npcs){if(npc.position[2]>4.4 && npc.reacting)entryVisitors.add(npc.name);if(entryVisitors.has(npc.name) && npc.position[2]<4 && !npc.reacting)resumedVisitors.add(npc.name);}
    return s;
  };
  await page.keyboard.press('t'); await page.clock.runFor(100); assert.equal((await state()).mode, 'tasks');
  assert.equal(await page.locator('.task-list li').count(), 5);assert.equal(await page.locator('.task-list small').count(),0);assert(!(await page.locator('.task-list').textContent()).includes('箪笥と壁'));assert.equal(await page.locator('.task-list p').count(),5);assert.equal(await page.locator('.task-list strong').count(),5);
  await mkdir('.qa', { recursive: true }); await page.screenshot({ path: '.qa/tasks-list.png' });
  await page.keyboard.press('t'); await page.clock.runFor(100); assert.equal((await state()).mode, 'play');
  const heldKeys = new Set();
  const setKeys = async desired => {
    for (const key of [...heldKeys]) if (!desired.includes(key)) { await page.keyboard.up(key); heldKeys.delete(key); }
    for (const key of desired) if (!heldKeys.has(key)) { await page.keyboard.down(key); heldKeys.add(key); }
  };
  const go = async (x, z) => {
    let stuck = 0;
    for (let n = 0; n < 1500; n++) {
      const before = await state(); assert.equal(before.mode, 'play');
      const [px, , pz] = before.player.position, dx = x - px, dz = z - pz, distance = Math.hypot(dx, dz);
      if (distance < .035) { await setKeys([]); await page.clock.runFor(110); console.log('Moved to', x, z); return; }
      const keys = ['Shift']; if (Math.abs(dx) > .018) keys.push(dx > 0 ? 'd' : 'a'); if (Math.abs(dz) > .018) keys.push(dz > 0 ? 's' : 'w');
      await setKeys(keys); await page.clock.runFor(Math.min(140, Math.max(30, distance / .68 * 700)));
      const after = await state(); stuck = Math.hypot(after.player.position[0] - px, after.player.position[2] - pz) < .0002 ? stuck + 1 : 0;
      if (stuck > 20) throw Error('Movement blocked at ' + JSON.stringify(after.player) + ' toward ' + [x, z]);
    }
    throw Error('Waypoint timeout ' + [x, z]);
  };
  const take = async id => {
    assert.equal((await page.locator('[data-action=interact]').textContent())?.trim(), '拾う');
    await page.locator('[data-action=interact]').tap(); await page.clock.runFor(120); assert.equal((await state()).held, id, 'picked up ' + id);
    console.log('Picked up', id);
  };
  const place = async id => {
    // Face the delivery surface explicitly; waypoint corrections may leave the player facing along the corridor.
    await setKeys([id === 'toy' ? 'a' : 'd']);await page.clock.runFor(40);await setKeys([]);await page.clock.runFor(120);
    assert.equal((await state()).held, id); assert.equal((await page.locator('[data-action=interact]').textContent())?.trim(), '置く'); await page.locator('[data-action=interact]').tap(); await page.clock.runFor(120);
    const s = await state(); assert.equal(s.held, null, 'placed ' + id); assert.equal(s.items.find(i => i.id === id).moved, true);
    const taskId=({coin:'return-coin',key:'return-key',toy:'clear-passage'})[id];assert.equal(s.tasks.find(task=>task.id===taskId).done,true,'task completes as soon as player places '+id);
    console.log('Placed', id, JSON.stringify(s.items.find(i => i.id === id).position));
  };
  // Move only through real doors and underneath the sofa, without teleporting the player or items.
  await go(-4.7, 3.35); await go(-4.7, 2.05); await go(-5.10, 2.05); await take('coin');
  await page.screenshot({ path: '.qa/tasks-carry-coin.png' });
  await go(-4.7, 2.05); await go(-4.7, 3.65); await go(-2.15, 3.65); await place('coin');
  await go(-1.2, 3.25); await go(-.3, 3.25); await go(-.3, -.8); await go(1.2, -.8); await go(2.75, -1.72);await go(5.92, -1.72);await go(5.92, -.76); await page.screenshot({path:'.qa/tasks-hidden-key.png'});await take('key');
  await go(5.92,-1.72);await go(2.75,-1.72);
  await go(1.2, -.8); await go(-.3, -.8); await go(-.3, 5.24); await go(-.14, 5.24); await place('key');
  await go(-.3, 3.8); await go(-.3, 1.62); await go(0, 1.62); await take('toy');
  await go(-.25, 1.5); await go(-.43, 1.5); await place('toy');
  await page.screenshot({ path: '.qa/tasks-placed-toy.png' });
  assert((await state()).tasks.filter(t=>['return-coin','return-key','clear-passage'].includes(t.id)).every(t=>t.done),'all tasks complete before waiting for residents');
  for (let i = 0; i < 120; i++) {
    const s=await state();if(s.items.find(item=>item.id==='coin').status==='collected' && s.items.find(item=>item.id==='key').status==='collected' && resumedVisitors.size>0)break;
    await page.clock.runFor(2000);
  }
  assert(entryVisitors.size>0,'a resident visits the entrance for the key');assert(resumedVisitors.size>0,'the entrance visitor returns to their life routine');
  const finished = await state(); assert(finished.tasks.filter(t=>['return-coin','return-key','clear-passage'].includes(t.id)).every(t => t.done), JSON.stringify(finished.tasks));
  assert.equal(finished.items.find(i => i.id === 'coin').status, 'collected'); assert.equal(finished.items.find(i => i.id === 'key').status, 'collected');
  assert.equal(finished.items.find(i => i.id === 'toy').status, 'placed');
  await page.keyboard.press('t'); await page.clock.runFor(100); assert.equal(await page.locator('.task-list li.done').count(), 3);
  await page.screenshot({ path: '.qa/tasks-complete.png' });
  await page.keyboard.press('Tab'); assert.equal(await page.locator('.item-recovery summary').evaluate(el => el === document.activeElement), true);
  for (const viewport of [{width:390,height:844},{width:320,height:568},{width:568,height:320}]) {
    await page.setViewportSize(viewport); await page.clock.runFor(100);
    const box = await page.locator('.task-menu').boundingBox(); assert(box.x >= 0 && box.y >= 0 && box.x + box.width <= viewport.width + 1 && box.y + box.height <= viewport.height + 1);
  }
  await page.locator('#tasks-close').tap(); await page.clock.runFor(100); assert.equal((await state()).mode, 'play');
  assert.equal((await state()).tasks.filter(t => t.done).length, 3);
  await page.keyboard.press('Escape'); await page.locator('#title').tap(); await page.clock.runFor(100);
  await page.locator('#start').tap(); await page.clock.runFor(150); assert.equal((await state()).tasks.some(t => t.done), false);
  await go(-4.7,3.35); await go(-4.7,2.05); await go(-5.1,2.05); await take('coin');
  await page.keyboard.press('t'); await page.clock.runFor(100); await page.locator('.item-recovery summary').tap();
  await page.locator('.recovery-buttons [data-task-id="return-coin"]').tap(); await page.clock.runFor(100);
  assert.equal((await state()).held, null); assert.equal((await state()).items.find(i => i.id === 'coin').status, 'placed');
  await page.locator('#tasks-close').tap(); await page.clock.runFor(100); assert.equal((await state()).mode, 'play');
  assert.deepEqual(errors, []);
  console.log('PASS: real browser keyboard exploration and touch pickup/placement, transport of all 3 items, safe placement, immediate placement-based completion of all 3 tasks, later NPC reactions, and the entrance visitor returning to their routine.');
} catch (error) {
  if (page) { console.log('Failure state', await page.evaluate(() => window.__ZASHIKI__?.snapshot()).catch(() => null)); await page.screenshot({ path: '.qa/tasks-failure.png' }).catch(() => {}); }
  throw error;
} finally { await browser?.close(); server.kill(); }
