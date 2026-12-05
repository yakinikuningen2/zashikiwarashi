import { describe, expect, test } from 'vitest';
import { Box3, Vector3 } from 'three';
import type { Collider, PlayerState } from '../src/core/types';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { visibility, StealthSystem } from '../src/stealth/StealthSystem';
import { PlayerController } from '../src/characters/PlayerController';
import { NpcController } from '../src/npc/NpcController';
import { FollowCamera } from '../src/camera/FollowCamera';
import { createHouse } from '../src/world/HouseStage';
import type { Input } from '../src/core/Input';
import { PLAYER } from '../src/core/playerConfig';
const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const box = (id: string, min: Vector3, max: Vector3): Collider => ({ id, box: new Box3(min, max), camera: true, occluder: true, climbable: true });
const floor = box('床', v(-10, -.2, -10), v(10, 0, 10));
function fakeInput() {
  const held = new Set<string>(), pressed = new Set<string>();
  return { held, pressed, movement: () => { const x = Number(held.has('KeyD')) - Number(held.has('KeyA')), z = Number(held.has('KeyS')) - Number(held.has('KeyW')); const scale = Math.max(1, Math.hypot(x, z)); return { x: x / scale, z: z / scale }; }, down: (...keys: string[]) => keys.some(k => held.has(k)), take: (key: string) => { const was = pressed.has(key); pressed.delete(key); return was; } };
}
const state = (position: Vector3): PlayerState => ({ position, height: PLAYER.height, crouched: false, grounded: true, speed: 0, yaw: 0, climbing: false });
describe('衝突とアクション', () => {
  test('床に着地し、壁に沿って滑り、天井に頭をぶつける', () => {
    const world = new PhysicsWorld([floor, box('壁', v(.3, 0, -1), v(.5, 2, 1)), box('天井', v(-1, .5, -1), v(1, .6, 1))]);
    const p = v(0, .05, 0); const landed = world.move(p, v(0, -.08, 0), .047, .25);
    expect(landed.grounded).toBe(true); expect(p.y).toBe(0);
    for (let i = 0; i < 120; i++) world.move(p, v(.01, 0, .002), .047, .25);
    expect(p.x).toBeCloseTo(.253); expect(p.z).toBeCloseTo(.24);
    world.move(p, v(0, .4, 0), .047, .25); expect(p.y).toBeCloseTo(.25);
  });
  test('歩行、走行、ジャンプ、着地、しゃがみと低い隙間', () => {
    const world = new PhysicsWorld([floor]); const p = new PlayerController(world, v()); const input = fakeInput();
    const tick = (seconds: number) => { for (let i = 0; i < seconds * 120; i++) p.update(1 / 120, input as unknown as Input, 0); };
    tick(.2); input.held.add('KeyW'); tick(1); const walkDistance = -p.position.z;
    p.reset(v()); tick(.2); input.held.add('ShiftLeft'); tick(1); expect(-p.position.z).toBeGreaterThan(walkDistance * 1.5);
    input.held.clear(); input.pressed.add('Space'); tick(.2); expect(p.position.y).toBeGreaterThan(.08); tick(.7); expect(p.grounded).toBe(true); expect(p.position.y).toBe(0);
    const low = new PhysicsWorld([floor, box('机', v(-1, .078, -1), v(1, .13, 1))]);
    const under = new PlayerController(low, v(0, 0, 1.3)); const crawl = fakeInput(); crawl.held.add('KeyW');
    for (let i = 0; i < 150; i++) under.update(1 / 120, crawl as unknown as Input, 0);
    expect(under.position.z).toBeGreaterThan(1); crawl.pressed.add('KeyC');
    for (let i = 0; i < 300; i++) under.update(1 / 120, crawl as unknown as Input, 0);
    expect(under.position.z).toBeLessThan(.8); crawl.held.clear(); under.update(1 / 120, crawl as unknown as Input, 0);
    expect(under.crouched).toBe(true); expect(under.height).toBe(PLAYER.crouchHeight);
  });
  test('Cを押すたびに切り替え、低い天井では外に出るまで立たない', () => {
    const world = new PhysicsWorld([floor, box('低い棚', v(-.3, .078, -.6), v(.3, .13, -.1))]);
    const p = new PlayerController(world, v()); const input = fakeInput();
    const tick = (seconds: number) => { for (let i = 0; i < seconds * 120; i++) p.update(1 / 120, input as unknown as Input, 0); };
    tick(.1); input.pressed.add('KeyC'); tick(.1); expect(p.crouched).toBe(true);
    tick(.2); expect(p.crouched).toBe(true);
    input.pressed.add('KeyC'); tick(.1); expect(p.crouched).toBe(false);
    input.pressed.add('KeyC'); tick(.1); expect(p.crouched).toBe(true);
    input.held.add('KeyW'); tick(1.5); expect(p.position.z).toBeLessThan(-.2); expect(p.crouched).toBe(true);
    input.pressed.add('KeyC'); tick(.1); expect(p.crouched).toBe(true);
    tick(3); expect(p.position.z).toBeLessThan(-.7); expect(p.crouched).toBe(false); expect(p.height).toBe(PLAYER.height);
    input.pressed.add('KeyC'); tick(.1); input.held.clear(); p.reset(v()); tick(.1); expect(p.crouched).toBe(false);
  });
  test('よじ登りは棚に着地し、頭上に空間がなければ拒否する', () => {
    const shelf = box('棚', v(-.3, 0, -.6), v(.3, .30, -.2));
    const world = new PhysicsWorld([floor, shelf]); const p = new PlayerController(world, v(0, 0, -.10)); p.yaw = Math.PI; p.grounded = true;
    expect(p.startClimb()).toBe(true); const input = fakeInput();
    for (let i = 0; i < 85; i++) p.update(1 / 120, input as unknown as Input, 0);
    expect(p.position.y).toBeCloseTo(.30, 2); expect(p.grounded).toBe(true); expect(world.clear(p.position, PLAYER.radius, p.height)).toBe(true);
    const blocked = new PhysicsWorld([floor, shelf, box('低い天井', v(-1, .35, -1), v(1, .6, 1))]);
    const p2 = new PlayerController(blocked, v(0, 0, -.10)); p2.yaw = Math.PI; p2.grounded = true; expect(p2.startClimb()).toBe(false);
  });
  test('壁に押し続けても段差判定で上下に跳ねず、カメラも静止する', () => {
    for (const keys of [['KeyW'], ['KeyW', 'KeyD']]) {
      const world = new PhysicsWorld([floor, box('壁', v(-2, 0, -.6), v(2, 3, -.4)), box('角の壁', v(.4, 0, -.6), v(.6, 3, 2))]);
      const p = new PlayerController(world, v()); const input = fakeInput(); const camera = new FollowCamera(world);
      keys.forEach(k => input.held.add(k));
      const heights: number[] = [], cameras: Vector3[] = [];
      for (let i = 0; i < 120 * 8; i++) {
        p.update(1 / 120, input as unknown as Input, 0); camera.update(1 / 120, p);
        if (i > 120 * 5) { heights.push(p.position.y); cameras.push(camera.camera.position.clone()); expect(p.grounded).toBe(true); }
      }
      expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(.00001);
      expect(p.position.y).toBe(0); expect(p.position.z).toBeCloseTo(-.4 + PLAYER.radius);
      const first = cameras[0]!; expect(Math.max(...cameras.map(c => c.distanceTo(first)))).toBeLessThan(.0001);
    }
  });
  test('本物の低い段差には上がり、その上で安定して接地する', () => {
    const world = new PhysicsWorld([floor, box('床の継ぎ目', v(-1, 0, -2), v(1, .012, -.1))]);
    const p = new PlayerController(world, v()); const input = fakeInput(); input.held.add('KeyW');
    for (let i = 0; i < 150; i++) p.update(1 / 120, input as unknown as Input, 0);
    expect(p.position.z).toBeLessThan(-.3); expect(p.position.y).toBeCloseTo(.012); expect(p.grounded).toBe(true);
  });
});
describe('視界とカメラ', () => {
  test('距離・向き・垂直角度・壁・家具の遮蔽で視認を分ける', () => {
    const world = new PhysicsWorld([floor]); const eye = v(0, 1.49, 0); const p = state(v(0, 0, 2));
    expect(visibility(eye, 0, p, world)).toBe(1); expect(visibility(eye, Math.PI, p, world)).toBe(0);
    expect(visibility(eye, 0, state(v(0, 0, 8)), world)).toBe(0);
    const wall = new PhysicsWorld([floor, box('壁', v(-1, 0, .8), v(1, 2, 1))]); expect(visibility(eye, 0, p, wall)).toBe(0);
    const furniture = new PhysicsWorld([floor, box('天板', v(-1, .28, 1.6), v(1, .34, 2.4))]);
    p.crouched = true; p.height = .14; expect(visibility(eye, 0, p, furniture)).toBe(0);
  });
  test('発見に猶予があり、遮蔽物に隠れると警戒が下がり、リトライでリセットする', () => {
    const world = new PhysicsWorld([floor]); const npc = new NpcController({ name: 'テスト', color: 0x888888, speed: .4, route: [{ position: v(), action: 'idle', duration: 999, facing: 0, label: '待機' }] }, world);
    npc.update(0, 0); const stealth = new StealthSystem(world, [npc], []); const p = state(v(0, 0, 2));
    for (let i = 0; i < 60; i++) stealth.update(1 / 120, p); expect(stealth.suspicion).toBeGreaterThan(0); expect(stealth.caught).toBe(false);
    p.position.z = -2; for (let i = 0; i < 120; i++) stealth.update(1 / 120, p); expect(stealth.suspicion).toBe(0);
    p.position.z = 2; for (let i = 0; i < 600; i++) stealth.update(1 / 120, p); expect(stealth.caught).toBe(true); stealth.reset(); expect(stealth.suspicion).toBe(0); expect(stealth.caught).toBe(false);
  });
  test('カメラは壁の手前に縮まり、遮蔽物がなくなると滑らかに戻る', () => {
    const world = new PhysicsWorld([floor, box('壁', v(-2, 0, .6), v(2, 3, .8))]); const camera = new FollowCamera(world); const p = state(v());
    camera.update(1 / 60, p); expect(camera.actualDistance).toBeLessThan(.65); expect(camera.camera.position.z).toBeLessThan(.588);
    p.position.x = 3; for (let i = 0; i < 120; i++) camera.update(1 / 60, p); expect(camera.actualDistance).toBeGreaterThan(PLAYER.cameraDistance - .01);
  });
  test('カメラは真上・真下まで向き、極でヨーを変えても反転や床の貫通がない', () => {
    const world = new PhysicsWorld([floor]); const camera = new FollowCamera(world); const p = state(v());
    camera.rotate(0, -10000); camera.update(1 / 60, p);
    expect(camera.pitch).toBe(-Math.PI / 2);
    const up = camera.camera.getWorldDirection(v()); expect(up.y).toBeCloseTo(1, 10);
    expect(camera.camera.position.y).toBeGreaterThan(.012);
    const before = camera.camera.quaternion.clone(); camera.rotate(1, 0); camera.update(1 / 60, p);
    expect(camera.camera.getWorldDirection(v()).y).toBeCloseTo(1, 10); expect(camera.camera.quaternion.angleTo(before)).toBeLessThan(.003);
    camera.rotate(0, 10000); camera.update(1 / 60, p);
    expect(camera.pitch).toBe(Math.PI / 2); expect(camera.camera.getWorldDirection(v()).y).toBeCloseTo(-1, 10);
  });
});
describe('実際の住宅', () => {
  const house = createHouse(); const physics = new PhysicsWorld(house.colliders);
  test('脱衣所・トイレを含む10空間と実寸のプレイヤー、住宅メッシュのバッチ化', () => {
    expect(house.rooms.length).toBe(10); expect(house.group.children.length).toBeLessThan(90);
    expect(physics.clear(house.spawn, PLAYER.radius, PLAYER.height)).toBe(true);
    const p = new PlayerController(physics, house.spawn); p.grounded = true; p.render(1 / 60, 0); p.visual.group.updateMatrixWorld(true);
    const size = new Box3().setFromObject(p.visual.group).getSize(v()); expect(size.y).toBeCloseTo(.10, 4); expect(p.height).toBe(.10);
  });
  test('ソファは4本の脚で床から支えられ、中央のすき間を通れる', () => {
    const legs = house.colliders.filter(c => c.id === 'ソファの脚'); expect(legs).toHaveLength(4);
    for (const leg of legs) { expect(leg.box.min.y).toBeCloseTo(.009); expect(leg.box.max.y).toBeGreaterThanOrEqual(.17); }
    expect(physics.clear(v(-5.35, .01, 1.65), PLAYER.radius, PLAYER.height)).toBe(true);
    const p = new PlayerController(physics, v(-4.7, .01, 1.65)); const input = fakeInput(); input.held.add('KeyA');
    for (let i = 0; i < 240; i++) p.update(1 / 120, input as unknown as Input, 0);
    expect(p.position.x).toBeLessThan(-5.2); expect(p.grounded).toBe(true);
  });
  test('ちゃぶ台の本は歩行を遮り、ジャンプで上に乗れ、視線とカメラも遮断する', () => {
    const p = new PlayerController(physics, v(-3.72, .27, 1.95)); const input = fakeInput(); input.held.add('KeyW');
    const tick = (seconds: number) => { for (let i = 0; i < seconds * 120; i++) p.update(1 / 120, input as unknown as Input, 0); };
    tick(1); expect(p.position.z).toBeCloseTo(1.75 + PLAYER.radius); expect(p.position.y).toBeCloseTo(.27);
    expect(physics.segment(v(-3.72, .30, 1.9), v(-3.72, .30, 1.5), 'camera')).not.toBeNull();
    expect(physics.segment(v(-3.72, .30, 1.9), v(-3.72, .30, 1.5), 'occluder')).not.toBeNull();
    input.pressed.add('Space'); tick(.42); expect(p.position.z).toBeLessThan(1.74); expect(p.position.y).toBeCloseTo(.329); expect(p.grounded).toBe(true);
    expect(physics.clear(p.position, PLAYER.radius, p.height)).toBe(true);
  });
  test('湯呑は歩行とカメラを遮り、ジャンプすると上に着地できる', () => {
    const p = new PlayerController(physics, v(-3.15, .27, 1.90)); const input = fakeInput(); input.held.add('KeyW');
    const tick = (seconds: number) => { for (let i = 0; i < seconds * 120; i++) p.update(1 / 120, input as unknown as Input, 0); };
    tick(1); expect(p.position.z).toBeCloseTo(1.6 + .052 + PLAYER.radius); expect(p.position.y).toBeCloseTo(.27);
    expect(physics.segment(v(-3.15, .31, 1.8), v(-3.15, .31, 1.4), 'camera')).not.toBeNull();
    input.pressed.add('Space'); tick(.42); expect(p.position.z).toBeLessThan(1.65); expect(p.position.y).toBeCloseTo(.3465); expect(p.grounded).toBe(true);
    expect(physics.clear(p.position, PLAYER.radius, p.height)).toBe(true);
  });
  test('NPCの生活ルートが家具で止まらず、移動・調べる・座る・見渡すを行う', () => {
    for (const definition of house.npcs) {
      const npc = new NpcController(definition, physics); const labels = new Set<string>(); const actions = new Set<string>();
      for (let i = 0; i < 120 * 240; i++) { npc.update(1 / 120, i / 120); labels.add(npc.label); actions.add(npc.activity); }
      expect([...labels], definition.name).toEqual(expect.arrayContaining(definition.route.map(p => p.label)));
      expect(actions.has('walk')).toBe(true); expect(actions.has('look')).toBe(true); expect(actions.has('inspect')).toBe(true);
      if (definition.name === 'お母さん') expect(actions.has('sit')).toBe(true);
    }
  });
});
