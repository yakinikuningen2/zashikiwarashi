import assert from 'node:assert/strict';
export async function startWithKeys(page) {
  // Title behavior stays unchanged: arrows/Enter for the main menu, Tab/Space for settings.
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('Enter');
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Space');
  assert.equal(await page.locator('#start-test').isChecked(), true);
  await page.keyboard.press('Escape'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  await page.clock.runFor(180);
  assert.equal(await page.evaluate(()=>window.__ZASHIKI__.snapshot().mode),'play');
}
export function keyboardDriver(page,getState) {
  const state=getState??(()=>page.evaluate(()=>window.__ZASHIKI__.snapshot())),  keys=new Set();
  const press=async desired=>{for(const key of [...keys])if(!desired.includes(key)){await page.keyboard.up(key);keys.delete(key);}for(const key of desired)if(!keys.has(key)){await page.keyboard.down(key);keys.add(key);}};
  const go=async(x,z)=>{
    let stuck=0;
    for(let i=0;i<1800;i++) {
      const before=await state(); if(before.mode==='result'){await press([]);return;} assert.equal(before.mode,'play'); const [px,,pz]=before.player.position,dx=x-px,dz=z-pz,distance=Math.hypot(dx,dz);
      if(distance<.015){await press([]);await page.clock.runFor(180);const s=await state();if(Math.hypot(x-s.player.position[0],z-s.player.position[2])<.025)return;}
      const yaw=before.camera.yaw,localX=dx*Math.cos(yaw)-dz*Math.sin(yaw),localZ=dx*Math.sin(yaw)+dz*Math.cos(yaw);
      const desired=distance>.18?['Shift']:[];if(Math.abs(localX)>.009)desired.push(localX>0?'d':'a');if(Math.abs(localZ)>.009)desired.push(localZ>0?'s':'w');
      await press(desired);await page.clock.runFor(Math.min(90,Math.max(16,distance/.38*450)));
      const after=await state();stuck=Math.hypot(after.player.position[0]-px,after.player.position[2]-pz)<.0002?stuck+1:0;
      if(stuck>35)throw Error('Blocked at '+JSON.stringify(after.player)+' toward '+[x,z]);
    } throw Error('Navigation timeout '+[x,z]);
  };
  const climb=async(height,direction,jump=false)=>{
    await press([direction]);await page.clock.runFor(40);await press([]);await page.clock.runFor(40);
    if(jump){await page.keyboard.press('Space');await page.clock.runFor(60);}
    await page.keyboard.press('r');await page.clock.runFor(850);const s=await state();
    assert.equal(s.mode,'play');assert.equal(s.player.grounded,true);assert(Math.abs(s.player.position[1]-height)<.004,'Expected height '+height+', got '+s.player.position);
  };
  return {state,press,go,climb};
}
