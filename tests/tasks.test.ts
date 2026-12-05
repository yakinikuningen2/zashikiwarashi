import { describe, expect, test } from 'vitest';
import * as T from 'three';
import { createHouse } from '../src/world/HouseStage';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { createHouseTasks } from '../src/tasks/HouseTasks';
import { ItemSystem } from '../src/items/ItemSystem';
import { TaskSystem } from '../src/tasks/TaskSystem';
import { NpcController } from '../src/npc/NpcController';
import { PlayerController } from '../src/characters/PlayerController';
import type { PlayerState } from '../src/core/types';
import type { Input } from '../src/core/Input';
function fixture() {
  const house = createHouse(), physics = new PhysicsWorld(house.colliders), data = createHouseTasks();
  const items = new ItemSystem(data.items, physics, data.bounds); house.group.add(items.group);
  const npcs = house.npcs.map(definition => new NpcController(definition, physics));
  const tasks = new TaskSystem(data.definitions, items, npcs, physics);
  const player: PlayerState = { position: house.spawn.clone(), height: .1, crouched: false, grounded: true, climbing: false, yaw: 0, speed: 0 };
  return { house, physics, items, tasks, npcs, player, data };
}
function pickup(f: ReturnType<typeof fixture>, id: string) {
  const item = f.items.get(id); f.player.position.copy(item.mesh.position).add(id === 'key' ? new T.Vector3(0, 0, -.10) : new T.Vector3(.085, 0, 0));
  f.player.position.y = f.physics.supportHeight(f.player.position, .019); f.player.yaw = id === 'key' ? 0 : -Math.PI / 2;
  expect(f.items.nearby(f.player)?.definition.id).toBe(id); expect(f.items.interact(f.player)).toBe(true); expect(f.items.held).toBe(item);
}
function deliver(f: ReturnType<typeof fixture>, id: string) {
  pickup(f, id);
  const destinations: Record<string, [number, number, number]> = { coin: [-2.15, 3.65, Math.PI / 2], key: [-.14, 5.24, Math.PI / 2], toy: [-.43, 1.5, -Math.PI / 2] };
  const [x, z, yaw] = destinations[id]!; f.player.position.set(x, .01, z); f.player.yaw = yaw;
  f.items.update(f.player); expect(f.items.placement(f.player), id).not.toBeNull();
  expect(f.items.interact(f.player), id).toBe(true);
  expect(f.data.definitions.find(d => d.itemId === id)!.ready({ items: f.items, npcs: f.npcs, observed: new Set(), traversed: new Set() }), id).toBe(true);
}
describe('小物の操作と回復', () => {
  test('3種類だけを拾え、一度に1個。空中や壁際では無理に置かない', () => {
    const f = fixture(); expect(f.items.items).toHaveLength(3); expect(f.items.nearby(f.player)).toBeNull(); pickup(f, 'coin');
    f.player.grounded = false; expect(f.items.interact(f.player)).toBe(false); expect(f.items.held?.definition.id).toBe('coin');
    f.player.grounded = true; f.player.position.set(-.65, .01, 1); f.player.yaw = -Math.PI / 2;
    expect(f.items.interact(f.player)).toBe(false); expect(f.items.held?.definition.id).toBe('coin');
    expect(f.items.get('key').status).toBe('placed'); f.player.position.set(-2.15, .01, 3.65); f.player.yaw = 0;
    expect(f.items.interact(f.player)).toBe(true); expect(f.items.held).toBeNull();
    expect(f.items.get('coin').mesh.position.y).toBeGreaterThanOrEqual(.01);
  });
  test('玩具を持って壁に押し続けても、小物は壁と床を貫通しない', () => {
    const f = fixture(); pickup(f, 'toy'); const player = new PlayerController(f.physics, new T.Vector3(-.4, .01, 1.5)); player.carryRadius = f.items.carryRadius; player.yaw = -Math.PI / 2;
    const input = { movement: () => ({ x: -1, z: 0 }), down: () => false, take: () => false } as unknown as Input;
    for (let i = 0; i < 360; i++) { player.update(1 / 120, input, 0); f.items.update(player); }
    const toy = f.items.get('toy'); expect(toy.collider.box.min.x).toBeGreaterThanOrEqual(-.7001); expect(toy.collider.box.min.y).toBeGreaterThanOrEqual(.01);
    expect(f.physics.clear(player.position, player.radius, player.height)).toBe(true);
  });
  test('壁越しの拾得を拒み、リトライ・範囲外への紛失から復旧できる', () => {
    const f = fixture(); const item = f.items.get('key');
    const at = item.mesh.position;f.player.position.set(at.x,.01,at.z-.10);expect(f.items.nearby(f.player)).toBe(item);const wall = { id: '遮蔽', box: new T.Box3(new T.Vector3(at.x-.03,0,at.z-.06),new T.Vector3(at.x+.03,.3,at.z-.04)), camera: true, occluder: true, climbable: false };
     f.physics.colliders.push(wall); f.physics.rebuildRayIndex(); expect(f.items.nearby(f.player)).toBeNull();
    f.physics.colliders.splice(f.physics.colliders.indexOf(wall), 1); f.physics.rebuildRayIndex(); pickup(f, 'key');
    f.items.recoverHeld(); expect(f.items.held).toBeNull(); expect(item.status).toBe('placed'); expect(item.moved).toBe(false);
    item.mesh.position.set(99, -5, 0); f.items.update(f.player); expect(item.mesh.position.distanceTo(item.definition.spawn)).toBeLessThan(.03);
  });
});
describe('座敷童子の行動によるタスク達成', () => {
  test('指定位置に置いた直後に順不同で完了し、住人の反応は後から起きる', () => {
    const f = fixture(); const events: string[] = []; f.tasks.onEvent = event => events.push(event.text);
    deliver(f, 'toy'); deliver(f, 'key'); deliver(f, 'coin');
    f.tasks.update(1/120); expect(f.tasks.completed.size).toBe(3);
    expect(f.items.items.every(item=>item.status==='placed' && item.locked)).toBe(true);expect(f.npcs.every(n=>!n.reacting)).toBe(true);
    for (let i = 0; i < 120 * 240 && (f.items.get('coin').status!=='collected' || f.items.get('key').status!=='collected' || !events.some(text=>text.includes('安心'))); i++) { f.npcs.forEach(npc => npc.update(1 / 120, i / 120)); f.tasks.update(1 / 120); }
    expect(f.tasks.rows()).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'return-coin', done: true }), expect.objectContaining({ id: 'return-key', done: true }), expect.objectContaining({ id: 'clear-passage', done: true })]));
    expect(f.items.get('coin').status).toBe('collected'); expect(f.items.get('key').status).toBe('collected'); expect(f.items.get('toy').status).toBe('placed');
    expect(events).toEqual(expect.arrayContaining([expect.stringContaining('100円。'), expect.stringContaining('鍵、'), expect.stringContaining('安心')]));
    expect(events.filter(text => text.includes('お手伝いできました'))).toHaveLength(3);
    f.tasks.interrupt(); f.npcs.forEach(npc => npc.reset()); f.items.recoverHeld(); expect(f.tasks.completed.size).toBe(3);
    f.tasks.reset(); f.items.reset(); expect(f.tasks.completed.size).toBe(0); expect(f.items.items.every(item => item.status === 'placed' && !item.locked)).toBe(true);
  });
  test('遮蔽物で住人に見えなくても配置で完了し、その後の反応だけが遮られる', () => {
    const f = fixture(); deliver(f, 'coin');
    const item = f.items.get('coin'); const shield = { id: '目隠し', box: item.collider.box.clone().expandByScalar(.1), camera: true, occluder: true, climbable: false }; shield.box.max.y = 2;
    f.physics.colliders.push(shield); f.physics.rebuildRayIndex();
    for (let i = 0; i < 120 * 90; i++) { f.npcs.forEach(npc => npc.update(1 / 120, i / 120)); f.tasks.update(1 / 120); }
    expect(f.tasks.completed.size).toBe(1); expect(item.status).toBe('placed');
    f.physics.colliders.splice(f.physics.colliders.indexOf(shield), 1); f.physics.rebuildRayIndex();
    for (let i = 0; i < 120 * 120 && !f.npcs.some(n => n.reacting); i++) { f.npcs.forEach(npc => npc.update(1 / 120, i / 120)); f.tasks.update(1 / 120); }
    expect(f.npcs.some(n => n.reacting)).toBe(true); f.tasks.reset(); f.items.reset(); f.npcs.forEach(n=>n.reset());
    expect(f.npcs.every(n => !n.reacting)).toBe(true); expect(f.tasks.completed.size).toBe(0); expect(item.moved).toBe(false);
  });
  test('前提条件を追加でき、循環した依存関係は拒否する', () => {
    const f = fixture(); const definitions = f.data.definitions.map(d => ({ ...d })); definitions[0]!.prerequisites = ['return-key'];
    const tasks = new TaskSystem(definitions, f.items, f.npcs, f.physics); expect(tasks.rows()[0]!.status).toContain('前');
    definitions[1]!.prerequisites = ['return-coin']; expect(() => new TaskSystem(definitions, f.items, f.npcs, f.physics)).toThrow('cycle');
  });
});

test('住人の拾う反応は一度だけ実行し、かがむ間も足が床下に沈まない', () => {
  const f = fixture(), npc = f.npcs[0]!; let picked = 0, finished = 0;
  const target = npc.position.clone().add(new T.Vector3(.25, 0, .12));
  expect(npc.beginReaction({ target, approach: npc.position.clone(), label: '拾う', response: '見つかった', valid: () => true, onAct: () => { picked++; return true; }, onFinish: () => { finished++; }, onCancel: () => {} })).toBe(true);
  for (let i = 0; i < 360 && npc.reacting; i++) {
    npc.update(1 / 120, i / 120);
    const bounds = new T.Box3().setFromObject(npc.visual.group);
    expect(bounds.min.y).toBeGreaterThanOrEqual(npc.position.y - .000001);
  }
  expect(picked).toBe(1); expect(finished).toBe(1); expect(npc.reacting).toBe(false);
});

test('玩具を正面・斜めから歩いて越え、上へ着地した後も足止めされない', () => {
  for(const diagonal of [false,true]) for(const jump of [false,true]) {
    const f=fixture(),player=new PlayerController(f.physics,new T.Vector3(diagonal?-.15:0,.0101,1.20));let frame=0;
    const input={movement:()=>({x:diagonal?.447:0,z:diagonal?.894:1}),down:()=>false,take:(code:string)=>code==='Space' && jump && frame===45} as unknown as Input;
    let highest=0;
    for(frame=0;frame<330;frame++){player.update(1/120,input,0);highest=Math.max(highest,player.position.y);expect(f.physics.clear(player.position,player.radius,player.height)).toBe(true);}
    expect(player.position.z).toBeGreaterThan(1.9);expect(highest).toBeGreaterThan(.05);expect(player.grounded).toBe(true);
  }
});

function hallwayResident(physics: PhysicsWorld, start = .90) {
  return new NpcController({name:'通る住人',color:0x657f82,speed:.40,route:[
    {position:new T.Vector3(0,.01,start),action:'walk',duration:.01,facing:0,label:'廊下を歩く'},
    {position:new T.Vector3(0,.01,2.20),action:'idle',duration:999,facing:0,label:'目的地'},
  ]},physics);
}
test('住人は廊下中央の玩具を動かしていなくても立ち止まらず通り過ぎる',()=>{
  const f=fixture(),npc=hallwayResident(f.physics);let samples=0;
  for(let i=0;i<600;i++){
    const before=npc.position.z;npc.update(1/120,i/120);
    if(before>1.10 && before<1.90){expect(npc.position.z-before).toBeGreaterThan(.002);expect(npc.speed).toBeGreaterThan(.3);expect(npc.reacting).toBe(false);samples++;}
    expect(f.physics.clear(npc.position,.145,1.60)).toBe(true);
  }
  expect(samples).toBeGreaterThan(50);expect(npc.position.z).toBeGreaterThan(2.1);expect(npc.position.y).toBeCloseTo(.01,4);expect(f.items.get('toy').moved).toBe(false);expect(f.tasks.completed.size).toBe(0);
});
test('ほかの小物を拾いに向かう途中でも、住人は玩具で足止めされない',()=>{
  const f=fixture(),npc=hallwayResident(f.physics);let acted=0,finished=0,cancelled=0;
  expect(npc.beginReaction({target:new T.Vector3(0,.01,2.35),approach:new T.Vector3(0,.01,2.15),label:'探す',response:'見つかった',valid:()=>true,onAct:()=>{acted++;return true;},onFinish:()=>{finished++;},onCancel:()=>{cancelled++;}})).toBe(true);
  for(let i=0;i<1000 && !finished;i++)npc.update(1/120,i/120);
  expect(npc.position.z).toBeGreaterThan(2);expect(acted).toBe(1);expect(finished).toBe(1);expect(cancelled).toBe(0);
});
test('玩具は端へ置いた時点で完了し、住人は後から歩いたまま反応する',()=>{
  const f=fixture();deliver(f,'toy');const npc=hallwayResident(f.physics,-.50),definition=f.data.definitions.find(d=>d.id==='clear-passage')!;
  const tasks=new TaskSystem([definition],f.items,[npc],f.physics);const responses:string[]=[];tasks.onEvent=e=>responses.push(e.text);let samples=0;
  tasks.update(1/120);expect(tasks.completed.has('clear-passage')).toBe(true);expect(responses.filter(t=>t.includes('安心'))).toHaveLength(0);
  for(let i=0;i<1000;i++){
    const before=npc.position.z;npc.update(1/120,i/120);tasks.update(1/120);expect(npc.reacting).toBe(false);
    if(before>1.1 && before<1.9){expect(npc.position.z-before).toBeGreaterThan(.002);samples++;}
  }
  expect(samples).toBeGreaterThan(50);expect(tasks.completed.has('clear-passage')).toBe(true);expect(responses.filter(t=>t.includes('安心'))).toHaveLength(1);expect(f.items.get('toy').status).toBe('placed');
});

test('住人が誰もいなくても、持ち運びや誤った場所での設置では完了せず、正しい設置で即完了する',()=>{
  const f=fixture(),tasks=new TaskSystem(f.data.definitions,f.items,[],f.physics);pickup(f,'key');tasks.update(1/120);expect(tasks.completed.size).toBe(0);
  f.player.position.set(0,.01,3.8);f.player.yaw=0;expect(f.items.interact(f.player)).toBe(true);tasks.update(1/120);expect(tasks.completed.size).toBe(0);
  expect(f.items.interact(f.player)).toBe(true);f.player.position.set(0,.017,5.22);f.player.yaw=Math.PI/2;f.items.update(f.player);expect(f.items.interact(f.player)).toBe(true);tasks.update(1/120);
  expect(tasks.completed.has('return-key')).toBe(true);expect(tasks.rows().find(r=>r.id==='return-key')!.status).toBe('完了');expect(f.items.get('key').status).toBe('placed');
});

test('住人は玩具を斜めに踏み越えて降りる時も、横へ押し飛ばされない',()=>{
  const f=fixture(),npc=new NpcController({name:'斜めに通る住人',color:0x657f82,speed:.40,route:[{position:new T.Vector3(-.10,.01,.9),action:'walk',duration:.01,facing:0,label:'歩く'},{position:new T.Vector3(.10,.01,2.2),action:'idle',duration:999,facing:0,label:'目的地'}]},f.physics);let samples=0;
  for(let i=0;i<600;i++){
    const before=npc.position.clone();npc.update(1/120,i/120);
    if(before.z>1 && before.z<1.9){expect(Math.hypot(npc.position.x-before.x,npc.position.z-before.z)).toBeLessThanOrEqual(.40/120+.0001);expect(npc.speed).toBeGreaterThan(.3);samples++;}
    expect(f.physics.clear(npc.position,.145,1.60)).toBe(true);
  }
  expect(samples).toBeGreaterThan(50);expect(npc.position.z).toBeGreaterThan(2.1);expect(npc.position.y).toBeCloseTo(.01,4);
});

// The rear gap must hide the key from the resident while remaining usable with the carried key.
test('鍵は箪笥に遮られ、裏の隙間へ歩いて入り、拾ったまま戻れる',()=>{
  const f=fixture(),key=f.items.get('key');
  expect(f.physics.segment(new T.Vector3(1.2,1.45,-.8),key.collider.box.getCenter(new T.Vector3()),'occluder',0,key.collider)).not.toBeNull();
  const player=new PlayerController(f.physics,new T.Vector3(5.92,.01,-1.30));
  const toward={movement:()=>({x:0,z:1}),down:()=>false,take:()=>false} as unknown as Input;
  for(let i=0;i<180;i++){player.update(1/120,toward,0);f.items.update(player);}
  expect(f.items.nearby(player)).toBe(key);expect(f.items.interact(player)).toBe(true);player.carryRadius=f.items.carryRadius;
  const back={movement:()=>({x:0,z:-1}),down:()=>false,take:()=>false} as unknown as Input;
  for(let i=0;i<240;i++){player.update(1/120,back,0);f.items.update(player);expect(f.physics.clear(player.position,player.radius,player.height)).toBe(true);}
  expect(player.position.z).toBeLessThan(-1.30);expect(f.items.held).toBe(key);f.tasks.update(1);expect(f.tasks.completed.has('return-key')).toBe(false);
});
