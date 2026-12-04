import { expect, test, vi } from 'vitest';
import * as T from 'three';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { NpcController } from '../src/npc/NpcController';
import { VisionVisualization } from '../src/stealth/VisionVisualization';
import { createHouse } from '../src/world/HouseStage';
import { PlayerController } from '../src/characters/PlayerController';
import type { PlayerState } from '../src/core/types';

function fixture() {
  const physics = new PhysicsWorld([]), stage = new T.Group();
  const npc = new NpcController({ name: '人間', color: 0x888888, speed: .4, route: [{ position: new T.Vector3(), action: 'idle', duration: 999, facing: 0, label: '待機' }] }, physics); npc.update(0, 0);
  const player: PlayerState = { position: new T.Vector3(0, 0, 2), height: .1, crouched: false, grounded: true, speed: 0, yaw: 0, climbing: false };
  return { npc, player, vision: new VisionVisualization(physics, [npc], stage, 256) };
}

test('視界投影は分割更新を待たず、人間の目の位置と向きへ毎フレーム追従する', () => {
  const { npc, player, vision } = fixture(); vision.update(1 / 60, player);
  const before = vision.views[0]!.projection.clone(); npc.viewDirection.applyAxisAngle(new T.Vector3(0, 1, 0), .04); npc.eye.x += .01;
  vision.update(1 / 120, player); const view = vision.views[0]!;
  expect(view.projection.equals(before)).toBe(false);
  expect(view.camera.position.distanceTo(npc.eye)).toBeLessThan(1e-9);
  expect(view.camera.getWorldDirection(new T.Vector3()).distanceTo(npc.viewDirection)).toBeLessThan(1e-9);
  expect(view.target.depthTexture).not.toBeNull(); expect(view.target.width).toBe(256);
});

test('視界非表示・タイトル中は余分な描画をせず、深度描画後に通常のシーン状態へ戻す', () => {
  const { vision } = fixture(), scene = new T.Scene(), camera = new T.PerspectiveCamera();
  const override = new T.MeshBasicMaterial(); scene.overrideMaterial = override;
  const render = vi.fn(), setRenderTarget = vi.fn();
  const renderer = { shadowMap: { enabled: true }, getRenderTarget: () => null, setRenderTarget, clear: vi.fn(), render } as unknown as T.WebGLRenderer;
  vision.render(renderer, scene, camera); expect(render).toHaveBeenCalledTimes(2);
  expect(scene.overrideMaterial).toBe(override); expect(renderer.shadowMap.enabled).toBe(true); expect(setRenderTarget).toHaveBeenLastCalledWith(null);
  render.mockClear(); vision.toggle(); vision.render(renderer, scene, camera); expect(render).toHaveBeenCalledTimes(1);
  render.mockClear(); vision.toggle(); vision.render(renderer, scene, camera, false); expect(render).toHaveBeenCalledTimes(1);
});

test('実際の住宅の材質と形状を使い、低解像度でもNPC全員の投影を更新できる', () => {
  const house = createHouse(), physics = new PhysicsWorld(house.colliders);
  const npcs = house.npcs.map(def => new NpcController(def, physics)); npcs.forEach(n => n.update(0, 0));
  const player = new PlayerController(physics, house.spawn), before = house.group.children.length;
  const vision = new VisionVisualization(physics, npcs, house.group, 256); vision.update(1 / 60, player);
  expect(house.group.children.length).toBe(before); expect(vision.views.length).toBe(npcs.length);
  expect(vision.views.every(view => view.projection.elements.every(Number.isFinite))).toBe(true);
  house.group.traverse(object => { if (object instanceof T.Mesh) { expect(object.layers.isEnabled(0)).toBe(true); expect(object.layers.isEnabled(1)).toBe(true); } });
});
