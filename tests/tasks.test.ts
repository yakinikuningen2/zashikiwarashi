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
  const item = f.items.get(id); f.player.position.copy(item.mesh.position).add(new T.Vector3(.085, 0, 0));
  f.player.position.y = f.physics.supportHeight(f.player.position, .019); f.player.yaw = -Math.PI / 2;
  expect(f.items.nearby(f.player)?.definition.id).toBe(id); expect(f.items.interact(f.player)).toBe(true); expect(f.items.held).toBe(item);
}
function deliver(f: ReturnType<typeof fixture>, id: string) {
  pickup(f, id);
  const destinations: Record<string, [number, number, number]> = { coin: [-2.15, 3.65, Math.PI / 2], key: [-.14, 3.94, 0], toy: [-.43, 1.5, -Math.PI / 2] };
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
    f.player.position.set(2.86, .01, -.65); const wall = { id: '遮蔽', box: new T.Box3(new T.Vector3(2.80, 0, -.7), new T.Vector3(2.84, .3, -.6)), camera: true, occluder: true, climbable: false };
    f.player.position.x = 2.76; f.physics.colliders.push(wall); f.physics.rebuildRayIndex(); expect(f.items.nearby(f.player)).toBeNull();
    f.physics.colliders.splice(f.physics.colliders.indexOf(wall), 1); f.physics.rebuildRayIndex(); pickup(f, 'key');
    f.items.recoverHeld(); expect(f.items.held).toBeNull(); expect(item.status).toBe('placed'); expect(item.moved).toBe(false);
    item.mesh.position.set(99, -5, 0); f.items.update(f.player); expect(item.mesh.position.distanceTo(item.definition.spawn)).toBeLessThan(.03);
  });
});
describe('住人が気づいてからのタスク達成', () => {
  test('指定位置への設置だけでは完了せず、逆順に届けても3件すべて達成できる', () => {
    const f = fixture(); const events: string[] = []; f.tasks.onEvent = event => events.push(event.text);
    deliver(f, 'toy'); deliver(f, 'key'); deliver(f, 'coin');
    f.tasks.update(.1); expect(f.tasks.completed.size).toBe(0);
    for (let i = 0; i < 120 * 240 && f.tasks.completed.size < 3; i++) { f.npcs.forEach(npc => npc.update(1 / 120, i / 120)); f.tasks.update(1 / 120); }
    expect(f.tasks.rows()).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'return-coin', done: true }), expect.objectContaining({ id: 'return-key', done: true }), expect.objectContaining({ id: 'clear-passage', done: true })]));
    expect(f.items.get('coin').status).toBe('collected'); expect(f.items.get('key').status).toBe('collected'); expect(f.items.get('toy').status).toBe('placed');
    expect(events).toEqual(expect.arrayContaining([expect.stringContaining('100円。'), expect.stringContaining('鍵、'), expect.stringContaining('安心')]));
    expect(events.filter(text => text.includes('お手伝いできました'))).toHaveLength(3);
    f.tasks.interrupt(); f.npcs.forEach(npc => npc.reset()); f.items.recoverHeld(); expect(f.tasks.completed.size).toBe(3);
    f.tasks.reset(); f.items.reset(); expect(f.tasks.completed.size).toBe(0); expect(f.items.items.every(item => item.status === 'placed' && !item.locked)).toBe(true);
  });
  test('住人との間に遮蔽物がある場合は発見せず、移動し直すと古い反応を取り消す', () => {
    const f = fixture(); deliver(f, 'coin');
    const item = f.items.get('coin'); const shield = { id: '目隠し', box: item.collider.box.clone().expandByScalar(.1), camera: true, occluder: true, climbable: false }; shield.box.max.y = 2;
    f.physics.colliders.push(shield); f.physics.rebuildRayIndex();
    for (let i = 0; i < 120 * 90; i++) { f.npcs.forEach(npc => npc.update(1 / 120, i / 120)); f.tasks.update(1 / 120); }
    expect(f.tasks.completed.size).toBe(0); expect(item.status).toBe('placed');
    f.physics.colliders.splice(f.physics.colliders.indexOf(shield), 1); f.physics.rebuildRayIndex();
    for (let i = 0; i < 120 * 120 && !f.npcs.some(n => n.reacting); i++) { f.npcs.forEach(npc => npc.update(1 / 120, i / 120)); f.tasks.update(1 / 120); }
    expect(f.npcs.some(n => n.reacting)).toBe(true); f.tasks.recover('return-coin');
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
