import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

// Own headless browser and temporary dev server; never attaches to the user's tabs.
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5191'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
let logs = ''; server.stdout.on('data', d => logs += d); server.stderr.on('data', d => logs += d);
let browser;
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
try {
  for (let i = 0; ; i++) {
    try { if ((await fetch('http://127.0.0.1:5191/')).ok) break; } catch {}
    if (i > 120) throw Error('Preview failed: ' + logs);
    await delay(100);
  }
  browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-unsafe-swiftshader'] });
  await mkdir('.qa', { recursive: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const page = await context.newPage(); const errors = []; page.on('pageerror', error => errors.push(error.message)); page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.addInitScript(() => {
    window.__lockCalls = 0; window.__touchEvents = [];
    for (const type of ['pointerdown','pointerup','pointercancel','lostpointercapture']) window.addEventListener(type, e => { window.__touchEvents.push({type,id:e.pointerId,target:e.target.dataset?.action || e.target.className}); }, true);
    HTMLCanvasElement.prototype.requestPointerLock = function () { window.__lockCalls++; throw Error('Mobile must not request pointer lock'); };
  });
  await page.goto('http://127.0.0.1:5191/');
  await page.waitForFunction(() => !!window.__ZASHIKI__, null, { timeout: 30000 });
  assert.equal(await page.locator('#app').getAttribute('data-input'), 'touch');
  assert.equal(await page.locator('.touch-controls').isVisible(), false);
  await page.locator('#title-settings').click(); await page.locator('#start-test').check(); await page.locator('#title-settings-page [data-title-back]').click(); await page.locator('#start').tap();
  await page.waitForFunction(() => window.__ZASHIKI__.snapshot().mode === 'play');
  assert.equal(await page.locator('.controls').isVisible(), false);
  assert.equal(await page.locator('.house-map').isVisible(), false);
  assert.equal(await page.locator('#extra-controls').isVisible(), false);
  const snapshot = () => page.evaluate(() => window.__ZASHIKI__.snapshot());
  const bounds = selector => page.locator(selector).boundingBox();
  const center = async selector => { const b = await bounds(selector); assert(b); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const layout = async (width, height) => {
    const selectors = ['.touch-stick', '.touch-actions', '#warning', '.quick-controls'];
    const boxes = [];
    for (const selector of selectors) {
      const b = await bounds(selector); assert(b, selector);
      assert(b.x >= 0 && b.y >= 0 && b.x + b.width <= width + 1 && b.y + b.height <= height + 1, selector + ' stays in viewport'); boxes.push(b);
    }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      assert(!(a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y), selectors[i] + ' overlaps ' + selectors[j]);
    }
    const occupied = boxes.reduce((sum, b) => sum + b.width * b.height, 0) / (width * height);
    assert(occupied < .18, 'compact HUD area <18%, actual ' + occupied);
    for (const button of await page.locator('.touch-actions button').all()) { const b = await button.boundingBox(); assert(b.width >= 44 && b.height >= 44); }
  };
  await layout(390, 844); await page.screenshot({ path: '.qa/mobile-portrait.png' });
  await page.locator('#mobile-menu').tap(); await page.locator('#vision-toggle').tap();
  await page.waitForFunction(() => document.querySelector('#vision-legend').hidden);
  await page.locator('#map-toggle').tap(); assert.equal(await page.locator('.house-map').isVisible(), true);
  await page.locator('#mobile-menu').tap(); await page.locator('#map-toggle').tap(); assert.equal(await page.locator('.house-map').isVisible(), false);
  const cdp = await context.newCDPSession(page); const fingers = new Map();
  const send = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers].map(([id, p]) => ({ id, x: p.x, y: p.y, radiusX: 2, radiusY: 2, force: 1 })) });
  const down = async (id, p) => { fingers.set(id, p); await send('touchStart'); };
  const move = async (id, p) => { fingers.set(id, p); await send('touchMove'); };
  const up = async id => { const p = fingers.get(id); fingers.delete(id); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, x: p.x, y: p.y }] }); };
  const stick = await center('.touch-stick'); const before = await snapshot();
  await down(1, stick); await move(1, { x: stick.x, y: stick.y - 34 });
  await page.waitForFunction(() => window.__ZASHIKI__.snapshot().player.speed > .1);
  await down(2, { x: 220, y: 380 }); await move(2, { x: 275, y: 350 });
  await page.waitForFunction(yaw => Math.abs(window.__ZASHIKI__.snapshot().camera.yaw - yaw) > .1, before.camera.yaw);
  await down(3, await center('[data-action="jump"]'));
  await page.waitForFunction(y => window.__ZASHIKI__.snapshot().player.position[1] > y + .015, before.player.position[1]);
  assert.notDeepEqual((await snapshot()).player.position, before.player.position, 'move and camera and jump work together');
  await up(3); await up(2); await up(1);
  await page.waitForFunction(() => window.__ZASHIKI__.snapshot().player.grounded);
  await page.locator('[data-action="crouch"]').tap(); await page.waitForFunction(() => window.__ZASHIKI__.snapshot().player.crouched);
  await delay(200); assert.equal((await snapshot()).player.crouched, true, 'crouch persists after release');
  await page.locator('[data-action="crouch"]').tap(); await page.waitForFunction(() => !window.__ZASHIKI__.snapshot().player.crouched);
  await down(1, stick); await move(1, { x: stick.x + 34, y: stick.y });
  await down(2, await center('[data-action="run"]')); assert.equal((await snapshot()).input.running, true);
  await up(2); await page.waitForFunction(() => !window.__ZASHIKI__.snapshot().input.running, null, {timeout:5000}).catch(async e => { console.log(await page.evaluate(() => ({events:window.__touchEvents,snapshot:window.__ZASHIKI__.snapshot()}))); throw e; }); await up(1);
  await down(1, stick); await move(1, { x: stick.x, y: stick.y - 34 });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(() => window.__ZASHIKI__.snapshot().input.movement.z === 0);
  fingers.clear(); await send('touchCancel'); await layout(844, 390);
  await page.screenshot({ path: '.qa/mobile-landscape.png' });
  const landscapeStick = await center('.touch-stick');
  await down(1, landscapeStick); await move(1, { x: landscapeStick.x - 30, y: landscapeStick.y });
  await page.waitForFunction(() => window.__ZASHIKI__.snapshot().input.movement.x < -.5);
  await page.locator('#pause-button').tap();
  assert.equal((await snapshot()).mode, 'pause'); assert.deepEqual((await snapshot()).input.movement, { x: 0, z: 0 });
  assert.equal(await page.locator('.touch-controls').isVisible(), false);
  fingers.clear(); await send('touchCancel'); await page.locator('#resume').tap();
  await page.locator('#mobile-menu').tap(); await page.locator('#help-button').tap();
  assert.equal((await snapshot()).mode, 'pause'); assert.equal(await page.locator('.mobile-pause-help').isVisible(), true);
  await page.locator('#resume').tap();
  await page.setViewportSize({ width: 320, height: 568 }); await layout(320, 568);
  await page.setViewportSize({ width: 568, height: 320 }); await layout(568, 320);
  assert.equal(await page.evaluate(() => window.__lockCalls), 0);
  assert.deepEqual(errors, []);
  // Read real GPU pixels in a controlled scene: visible floor is tinted, floor behind a wall is unchanged.
  const gpu = await page.evaluate(async () => {
    const { checkVisionPixels } = await import('/tests/browserVisionFixture.ts');
    return checkVisionPixels();
  });
  console.log('GPU occlusion pixels:', JSON.stringify({...gpu,row:undefined}));
  assert(gpu.baseFront.some((v, i) => Math.abs(v - gpu.tintedFront[i]) > 5), 'visible floor receives vision tint');
  assert(gpu.baseBehind.every((v, i) => Math.abs(v - gpu.tintedBehind[i]) <= 1), 'wall occludes tint behind it');
  assert.deepEqual(errors, []);
  await context.close();
  const desktop = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pc = await desktop.newPage(); await pc.goto('http://127.0.0.1:5191/'); await pc.waitForFunction(() => !!window.__ZASHIKI__);
  assert.equal(await pc.locator('#mobile-menu').isVisible(), false);
  await pc.locator('#title-settings').click(); await pc.locator('#start-test').check(); await pc.locator('#title-settings-page [data-title-back]').click(); await pc.locator('#start').click(); await pc.keyboard.press('Escape');
  if (await pc.locator('#resume').isVisible()) await pc.locator('#resume').click();
  const pcBefore = await pc.evaluate(() => window.__ZASHIKI__.snapshot().player.position);
  await pc.keyboard.down('d'); await delay(400); await pc.keyboard.up('d');
  const pcAfter = await pc.evaluate(() => window.__ZASHIKI__.snapshot().player.position);
  assert(pcAfter[0] > pcBefore[0] + .01, 'desktop WASD still moves');
  assert.equal(await pc.locator('.touch-controls').isVisible(), false); assert.equal(await pc.locator('.controls').isVisible(), true);
  await desktop.close();
  const production = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  const built = await production.newPage(); const productionErrors = []; built.on('pageerror', e => productionErrors.push(e.message));
  built.on('console', message => { if (message.type() === 'error') productionErrors.push(message.text()); });
  await built.goto('http://127.0.0.1:5191/dist/index.html'); await built.locator('#start').tap();
  assert.equal(await built.locator('.touch-controls').isVisible(), true); await built.locator('#mobile-menu').tap();
  await built.locator('#vision-toggle').tap(); await built.waitForFunction(() => document.querySelector('#vision-legend').hidden);
  await built.locator('#vision-toggle').tap(); await built.waitForFunction(() => !document.querySelector('#vision-legend').hidden);
  await built.locator('#mobile-menu').tap(); await built.screenshot({ path: '.qa/mobile-built-landscape.png' });
  assert.deepEqual(productionErrors, []); await production.close();
  console.log('PASS: portrait/landscape/small screens, compact HUD, real 3-finger touch, camera, jump, crouch toggle, run, pause/resume, orientation reset, menus, no pointer lock, and PC input.');
} finally {
  await browser?.close(); server.kill();
}
