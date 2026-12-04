import { expect, test } from 'vitest';
import { Vector3 } from 'three';
import { createHouse } from '../src/world/HouseStage';
import { Objects } from '../src/world/Objects';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { NpcController } from '../src/npc/NpcController';
import { createNpcCamera, updateNpcCamera } from '../src/npc/vision';
import { StealthSystem, visibility } from '../src/stealth/StealthSystem';
import type { Input } from '../src/core/Input';
import type { PlayerState } from '../src/core/types';
import { PlayerController } from '../src/characters/PlayerController';

test('視認判定用の投影は実際の人間の目と向きに一致する', () => {
  const house = createHouse(); const physics = new PhysicsWorld(house.colliders);
  const npcs = house.npcs.map(d => new NpcController(d, physics)); const projection = createNpcCamera();
  npcs[0]!.update(.1, .1); updateNpcCamera(projection, npcs[0]!.eye, npcs[0]!.viewYaw, npcs[0]!.viewPitch);
  expect(projection.position.distanceTo(npcs[0]!.eye)).toBeLessThan(.000001);
  expect(projection.getWorldDirection(new Vector3()).distanceTo(npcs[0]!.viewDirection)).toBeLessThan(.000001);
  for (const npc of npcs) {
    expect(npc.visual.group.getObjectByName('ズボン')).toBeDefined();
    expect(npc.visual.group.getObjectsByProperty('name', 'ズボンの脚')).toHaveLength(2);
    expect(npc.visual.group.getObjectByName('スカート')).toBeUndefined();
    expect(npc.visual.group.getObjectByName('下着')).toBeUndefined();
  }
  expect(npcs[0]!.visual.group.getObjectByName('人間の髪・ひとつ結び')).toBeDefined();
  expect(npcs[1]!.visual.group.getObjectByName('人間の髪・短髪')).toBeDefined();
});

test('視界の丸い障害物の空いた角は遮蔽物にならず、実体部分は遮る', () => {
  const objects = new Objects(); objects.sphere(0, .2, 0, .2, 0x888888); objects.optimize(); const physics = new PhysicsWorld(objects.colliders);
  expect(physics.segment(new Vector3(-.4, .39, .19), new Vector3(.4, .39, .19))).toBeNull();
  expect(physics.segment(new Vector3(-.4, .2, 0), new Vector3(.4, .2, 0))).not.toBeNull();
});

test('ゲージ停止モードでも視認判定は続き、解除するとゼロから発見が進む', () => {
  const physics = new PhysicsWorld([]);
  const npc = new NpcController({ name: '人間', color: 0x888888, speed: .4, route: [{ position: new Vector3(), action: 'idle', duration: 999, facing: 0, label: '待機' }] }, physics); npc.update(0, 0);
  const player: PlayerState = { position: new Vector3(0, 0, 2), height: .1, crouched: false, grounded: true, speed: 0, yaw: 0, climbing: false };
  const stealth = new StealthSystem(physics, [npc], []); stealth.setDetectionPaused(true);
  for (let i = 0; i < 1200; i++) stealth.update(1 / 120, player);
  expect(stealth.visible).toBe(true); expect(stealth.suspicion).toBe(0); expect(stealth.caught).toBe(false);
  stealth.setDetectionPaused(false); stealth.update(.2, player); expect(stealth.suspicion).toBeGreaterThan(0);
  player.position.z = -2; stealth.update(2, player); expect(stealth.visible).toBe(false); expect(stealth.suspicion).toBe(0);
});

test('脱衣所と浴室の仕切りは視界と身体を遮り、開いた戸口は歩いて通れる', () => {
  const house = createHouse(); const physics = new PhysicsWorld(house.colliders);
  expect(physics.clear(new Vector3(3.15, .03, -4), .019, .1)).toBe(false);
  expect(physics.segment(new Vector3(2.7, 1.4, -4), new Vector3(3.6, 1.4, -4))).not.toBeNull();
  expect(physics.segment(new Vector3(2.7, 1.4, -2.7), new Vector3(3.6, 1.4, -2.7))).toBeNull();
  const player = new PlayerController(physics, new Vector3(2.7, .026, -2.7));
  const input = { movement: () => ({ x: 1, z: 0 }), down: (...keys: string[]) => keys.includes('KeyD'), take: () => false } as unknown as Input;
  for (let i = 0; i < 240; i++) player.update(1 / 120, input, 0);
  expect(player.position.x).toBeGreaterThan(3.4); expect(physics.clear(player.position, .019, .1)).toBe(true);
  // Use the same eye camera for visibility: the opaque partition blocks this subject.
  const subject = { position: new Vector3(3.7, .03, -4), height: .1, crouched: false, grounded: true, speed: 0, yaw: 0, climbing: false };
  expect(visibility(new Vector3(2.3, 1.35, -4), Math.PI / 2, subject, physics, .5)).toBe(0);
});
