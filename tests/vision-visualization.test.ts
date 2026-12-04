import { expect, test } from 'vitest';
import { Box3, BufferGeometry, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { createNpcCamera, updateNpcCamera } from '../src/npc/vision';
import { NpcController } from '../src/npc/NpcController';
import { traceVisionSurface, VisionVisualization } from '../src/stealth/VisionVisualization';
import type { Collider, PlayerState } from '../src/core/types';
import { createHouse } from '../src/world/HouseStage';
import { PlayerController } from '../src/characters/PlayerController';

const solid = (id: string, min: Vector3, max: Vector3): Collider => ({ id, box: new Box3(min, max), camera: true, occluder: true, climbable: false });
const wall = solid('壁', new Vector3(-10, 0, 2), new Vector3(10, 10, 2.2));
const floor = solid('床', new Vector3(-10, -.2, -10), new Vector3(10, 0, 10));

test('可視範囲の表示用レイは最初の遮蔽物で止まり、障害物がなければ視認距離まで伸びる', () => {
  const camera = createNpcCamera(); updateNpcCamera(camera, new Vector3(0, 1.3, 0), 0, 0);
  const clipped = traceVisionSurface(camera, new PhysicsWorld([wall]), 0, 0);
  expect(clipped.hit).toBe(true); expect(clipped.point.z).toBeLessThan(2); expect(clipped.point.z).toBeGreaterThan(1.99);
  const clear = traceVisionSurface(camera, new PhysicsWorld([]), 0, 0);
  expect(clear.hit).toBe(false); expect(clear.point.z).toBeCloseTo(4.8);
});

test('可視表面を壁の手前だけに描き、視認中の色とV相当の表示切替が動く', () => {
  const world = new PhysicsWorld([wall, floor]);
  const npc = new NpcController({ name: '人間', color: 0x888888, speed: .4, route: [{ position: new Vector3(), action: 'idle', duration: 999, facing: 0, label: '待機' }] }, world);
  npc.update(0, 0);
  const player: PlayerState = { position: new Vector3(0, 0, 1.8), height: .1, crouched: false, grounded: true, speed: 0, yaw: 0, climbing: false };
  const visualization = new VisionVisualization(world, [npc]); visualization.refresh(player);
  const surface = visualization.group.children[0] as Mesh<BufferGeometry, MeshBasicMaterial>;
  expect(surface.geometry.drawRange.count).toBeGreaterThan(0);
  const positions = surface.geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i++) { expect(Number.isFinite(positions.getX(i))).toBe(true); expect(positions.getZ(i)).toBeLessThanOrEqual(2.0001); }
  expect(surface.material.color.getHex()).toBe(0xe88066);
  player.position.z = 3; visualization.update(.11, player);
  expect(surface.material.color.getHex()).toBe(0xecc66f);
  visualization.toggle(); visualization.update(.11, player); expect(visualization.group.visible).toBe(false);
  visualization.toggle(); visualization.update(0, player); expect(visualization.group.visible).toBe(true);
});

test('実際の住宅でも全NPCの可視表面を描ける', () => {
  const house = createHouse(), physics = new PhysicsWorld(house.colliders);
  const npcs = house.npcs.map(n => new NpcController(n, physics)); npcs.forEach(n => n.update(0, 0));
  const visualization = new VisionVisualization(physics, npcs), player = new PlayerController(physics, house.spawn);
  visualization.refresh(player);
  visualization.update(1 / 60, player);
  const surfaces = visualization.group.children.filter(c => c instanceof Mesh) as Mesh[];
  expect(surfaces.length).toBe(house.npcs.length); expect(surfaces.every(s => s.geometry.drawRange.count > 0)).toBe(true);
});
