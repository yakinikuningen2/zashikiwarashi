import { expect, test } from 'vitest';
import { Box3, Vector3 } from 'three';
import { Objects } from '../src/world/Objects';
import { createHouse } from '../src/world/HouseStage';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { PLAYER } from '../src/core/playerConfig';

test('円柱と球は初期状態から衝突対象になり、回転と拡大後の形に判定が追従する', () => {
  const objects = new Objects();
  const cylinder = objects.cylinder(1, 0, 0, .08, .5, 0x888888);
  cylinder.rotation.x = Math.PI / 2;
  const shoe = objects.sphere(-1, .1, 0, .12, 0x555555, new Vector3(.58, .48, 1.45)); shoe.rotation.y = .14;
  objects.group.updateMatrixWorld(true);
  const cylinderBounds = new Box3().setFromObject(cylinder); const shoeBounds = new Box3().setFromObject(shoe);
  objects.optimize();
  expect(objects.colliders).toHaveLength(2);
  expect(objects.colliders[0]!.box.equals(cylinderBounds)).toBe(true);
  expect(objects.colliders[1]!.box.equals(shoeBounds)).toBe(true);
});

test('家具に加えて床材、畳、取っ手、額縁、湯呑、鉢、植物、障子の判定がある', () => {
  const house = createHouse(); const names = new Set(house.colliders.map(c => c.id));
  for (const name of ['湯呑', '本', '植木鉢', '植物の葉', '小物', '障子', '織りの敷物', '畳', '浴室のタイル', '戸棚の取手', '冷蔵庫の取手', '箪笥の取手', '額縁', '鏡']) expect(names.has(name), name).toBe(true);
  const world = new PhysicsWorld(house.colliders);
  // The floor lamp and shoes used to have no collision despite their visible size.
  expect(world.clear(new Vector3(-4.7, .07, -.6), PLAYER.radius, PLAYER.height)).toBe(false);
  expect(world.clear(new Vector3(-.25, -.05, 6.25), PLAYER.radius, PLAYER.height)).toBe(false);
  expect(world.clear(new Vector3(-5.4, .05, 4.3), PLAYER.radius, PLAYER.height)).toBe(false);
});

test('バッチ化しても細い装飾が影を落とさない設定と、家具の影を区別して保つ', () => {
  const objects = new Objects();
  objects.box('床の模様', 0, 0, 0, 1, .001, .002, 0x888888, false);
  objects.box('家具', 2, 0, 0, .5, .5, .5, 0x888888, true);
  objects.optimize();
  const casters = objects.group.children.filter(object => object.castShadow);
  const decoration = objects.group.children.filter(object => !object.castShadow);
  expect(casters).toHaveLength(1); expect(decoration).toHaveLength(1);
  expect(new Box3().setFromObject(casters[0]!).min.x).toBeGreaterThan(1);
  expect(new Box3().setFromObject(decoration[0]!).max.y).toBeCloseTo(.001);
});
