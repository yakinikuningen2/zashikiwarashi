import { expect, test } from 'vitest';
import { Box3, Vector3 } from 'three';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { PlayerController } from '../src/characters/PlayerController';
import { FollowCamera } from '../src/camera/FollowCamera';
import { visibility, VISION } from '../src/stealth/StealthSystem';
import type { Collider, PlayerState } from '../src/core/types';
import type { Input } from '../src/core/Input';
const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const box = (id: string, min: Vector3, max: Vector3): Collider => ({ id, box: new Box3(min, max), camera: true, occluder: true, climbable: true });
const floor = box('床', v(-3,-.2,-3), v(3,0,3));
function input() {
  const keys = new Set<string>(), pressed = new Set<string>();
  return { keys, pressed, movement: () => ({ x: Number(keys.has('KeyD')) - Number(keys.has('KeyA')), z: Number(keys.has('KeyS')) - Number(keys.has('KeyW')) }), down: (...codes: string[]) => codes.some(code => keys.has(code)), take: (code: string) => { const active = pressed.has(code); pressed.delete(code); return active; } };
}
test('ジャンプ中の先行入力で地上から届かない棚につかまり、安全に上へ着地する', () => {
  const physics = new PhysicsWorld([floor,box('高い棚',v(-.3,0,-.6),v(.3,.36,-.18))]);
  const player = new PlayerController(physics,v(0,0,-.08)), controls=input(); player.grounded=true; player.yaw=Math.PI;
  expect(player.startClimb()).toBe(false); controls.pressed.add('Space');
  for(let i=0;i<5;i++) player.update(1/120,controls as unknown as Input,0);
  expect(player.grounded).toBe(false); expect(player.position.y).toBeGreaterThan(0);
  expect(player.requestClimb()).toBe(false); // The edge is still just beyond the hands.
  let grabbed=false;
  for(let i=0;i<110;i++){player.update(1/120,controls as unknown as Input,0);grabbed ||= player.climbing;expect(physics.clear(player.position,player.radius,player.height)).toBe(true);}
  expect(grabbed).toBe(true);expect(player.grounded).toBe(true);expect(player.position.y).toBeCloseTo(.36);expect(player.position.z).toBeLessThan(-.18);
});
test('空中で縁の高さを少し越えてもつかめるが、天井や途中の横板を貫通しない', () => {
  const shelf=box('棚',v(-.3,0,-.6),v(.3,.25,-.18));
  const physics=new PhysicsWorld([floor,shelf]);const player=new PlayerController(physics,v(0,.265,-.08));player.yaw=Math.PI;
  expect(player.startClimb()).toBe(true);const controls=input();for(let i=0;i<80;i++)player.update(1/120,controls as unknown as Input,0);
  expect(player.position.y).toBeCloseTo(.25);expect(player.grounded).toBe(true);
  const blocked=new PhysicsWorld([floor,shelf,box('途中の横板',v(-.08,.16,-.13),v(.08,.18,-.02))]);
  const under=new PlayerController(blocked,v(0,0,-.05));under.yaw=Math.PI;under.grounded=true;
  expect(under.startClimb()).toBe(false);expect(under.position.y).toBe(0);
});
test('約2.5cmずつの階段をジャンプなしで歩き、段差の上で速度と接地を保つ', () => {
  const physics=new PhysicsWorld([floor,box('一段目',v(-.3,0,-.4),v(.3,.025,-.1)),box('二段目',v(-.3,0,-.7),v(.3,.05,-.4)),box('三段目',v(-.3,0,-1.1),v(.3,.075,-.7))]);
  const player=new PlayerController(physics,v()),controls=input();controls.keys.add('KeyW');let previous=0;
  for(let i=0;i<300;i++){player.update(1/120,controls as unknown as Input,0);expect(player.position.y).toBeGreaterThanOrEqual(previous-.00001);previous=player.position.y;}
  expect(player.position.z).toBeLessThan(-.8);expect(player.position.y).toBeCloseTo(.075);expect(player.grounded).toBe(true);expect(player.speed).toBeGreaterThan(.35);
});
test('高すぎる段差や頭上の狭い段差では足とカメラが跳ねない', () => {
  for(const ceiling of [false,true]) {
    const physics=new PhysicsWorld([floor,box('段差',v(-.5,0,-.6),v(.5,ceiling ? .025 : .06,-.1)),...(ceiling?[box('低い天井',v(-.5,.115,-.6),v(.5,.2,.2))]:[])]);
    const player=new PlayerController(physics,v()),controls=input(),camera=new FollowCamera(physics);controls.keys.add('KeyW');const heights:number[]=[];
    for(let i=0;i<360;i++){player.update(1/120,controls as unknown as Input,0);camera.update(1/120,player);if(i>200)heights.push(player.position.y);}
    expect(Math.max(...heights)-Math.min(...heights)).toBeLessThan(.000001);expect(player.position.y).toBe(0);expect(player.position.z).toBeGreaterThan(-.1);
  }
});
test('よじ登り入力の猶予は時間切れ・取り消し・リセットで残らない', () => {
  const physics=new PhysicsWorld([floor,box('棚',v(-.3,0,-.6),v(.3,.2,-.18))]);const player=new PlayerController(physics,v(0,0,.4)),controls=input();player.grounded=true;player.yaw=Math.PI;
  player.requestClimb();for(let i=0;i<30;i++)player.update(1/120,controls as unknown as Input,0);
  player.position.z=-.08;player.update(1/120,controls as unknown as Input,0);expect(player.climbing).toBe(false);
  player.position.z=.4;player.requestClimb();player.cancelClimbRequest();player.position.z=-.08;player.update(1/120,controls as unknown as Input,0);expect(player.climbing).toBe(false);
  player.position.z=.4;player.requestClimb();player.reset(v(0,0,-.08));player.update(1/120,controls as unknown as Input,0);expect(player.climbing).toBe(false);
});
test('視界の横幅を保ち、奥行きだけを3.8mへ短くする', () => {
  const physics = new PhysicsWorld([]), eye = v(0, 1.49, 0);
  const subject = (x: number, z: number): PlayerState => ({ position: v(x, 1.45, z), height: .1, crouched: false, grounded: true, speed: 0, yaw: 0, climbing: false });
  expect(VISION.fov).toBe(92); expect(VISION.range).toBe(3.8);
  expect(visibility(eye, 0, subject(0, 3), physics, 0)).toBe(1);
  expect(visibility(eye, 0, subject(0, 4.2), physics, 0)).toBe(0);
  expect(visibility(eye, 0, subject(Math.tan(43 * Math.PI / 180) * 3, 3), physics, 0)).toBe(1);
});

test('ジャンプ上昇中は下の棚に引き戻されず、先行入力で上の棚をつかむ', () => {
  const physics = new PhysicsWorld([floor, box('下の棚', v(-.3, 0, -.6), v(.3, .03, -.18)), box('上の棚', v(-.3, .33, -.6), v(.3, .36, -.18))]);
  const player = new PlayerController(physics, v(0, 0, -.08)), controls = input(); player.grounded = true; player.yaw = Math.PI; controls.pressed.add('Space');
  for (let i = 0; i < 5; i++) player.update(1 / 120, controls as unknown as Input, 0);
  expect(player.requestClimb()).toBe(false);
  for (let i = 0; i < 110; i++) player.update(1 / 120, controls as unknown as Input, 0);
  expect(player.position.y).toBeCloseTo(.36); expect(player.grounded).toBe(true);
});
