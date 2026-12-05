import { expect, test } from 'vitest';
import { Vector3 } from 'three';
import { createHouse } from '../src/world/HouseStage';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { PlayerController } from '../src/characters/PlayerController';
import type { Input } from '../src/core/Input';
function route(x: number, y: number, z: number) {
  const house = createHouse(), physics = new PhysicsWorld(house.colliders), player = new PlayerController(physics, new Vector3(x,y,z));
  let direction = {x:0,z:0}; const pressed = new Set<string>();
  const input = { movement: () => direction, down: () => false, take: (code:string) => {const active=pressed.has(code);pressed.delete(code);return active;} } as unknown as Input;
  const tick = (frames=30) => {for(let i=0;i<frames;i++){player.update(1/120,input,0);expect(physics.clear(player.position,player.radius,player.height)).toBe(true);}};
  const walk = (tx:number,tz:number) => {
    for(let i=0;i<1600;i++) {const dx=tx-player.position.x,dz=tz-player.position.z,distance=Math.hypot(dx,dz);if(distance<.004){direction={x:0,z:0};tick(20);return;}const scale=Math.min(1,distance/.05);direction={x:dx/distance*scale,z:dz/distance*scale};tick(1);}
    throw Error('Blocked on route toward '+[tx,tz]+' at '+player.position.toArray());
  };
  const climb = (height:number,yaw:number,jump=false) => {
    direction={x:0,z:0};player.yaw=yaw;if(jump){pressed.add('Space');tick(5);}
    const immediate=player.requestClimb();let started=immediate;for(let i=0;i<120;i++){tick(1);started ||= player.climbing;}
    expect(started,'no climb at '+player.position.toArray()).toBe(true);expect(player.position.y).toBeCloseTo(height,3);expect(player.grounded).toBe(true);
  };
  tick(); return {house,physics,player,walk,climb};
}
test('居間の読書用の本・足置きからソファの座面、肘掛け、背まで移動できる', () => {
  const r=route(-4.26,.0201,1.68);
  r.climb(.138,-Math.PI/2);r.walk(-4.53,1.68);r.climb(.18,-Math.PI/2);
  r.walk(-4.82,1.68);r.climb(.50,-Math.PI/2,true);
  r.walk(-5.2,.84);r.climb(.66,Math.PI);r.walk(-5.49,.69);r.climb(.97,-Math.PI/2,true);
});
test('押し入れ前の踏み台と木箱が棚へつながり、畳んだ布団の上へ登れる', () => {
  const r=route(-4.85,.037,-3.05);
  r.climb(.22,Math.PI);r.walk(-5.04,-3.42);r.climb(.4,-Math.PI/2);
  r.walk(-5.35,-3.64);r.climb(.685,Math.PI);r.walk(-5.35,-3.93);r.climb(1.015,Math.PI,true);
});
test('布団の足元の衣装ケースへ登れ、箪笥の前は空いている', () => {
  const r=route(2.93,.01,-.4);r.climb(.225,Math.PI/2);
  r.walk(3.7,.46);r.climb(.44,0);
  for (let z=-1;z<.4;z+=.05) expect(r.physics.clear(new Vector3(4.75,.0101,z),.145,1.65)).toBe(true);
});
test('追加した道具と布団は床・脚・下の物に支えられ、浮いた足場になっていない', () => {
  const {colliders}=createHouse();
  const ids=new Set(['足置きの座面','足置きの脚','洗濯かごの底','洗濯かごの側面','洗濯かごの畳んだタオル','衣装ケース','衣装ケースのふた','畳んだ布団']);
  const pieces=colliders.filter(c=>ids.has(c.id));expect(pieces.length).toBeGreaterThan(15);
  for(const piece of pieces) {
    const supported=colliders.some(other=>other!==piece && Math.abs(other.box.max.y-piece.box.min.y)<.001 && other.box.max.x>piece.box.min.x+.0001 && other.box.min.x<piece.box.max.x-.0001 && other.box.max.z>piece.box.min.z+.0001 && other.box.min.z<piece.box.max.z-.0001);
    expect(supported,piece.id+' at '+piece.box.min.toArray()).toBe(true);
  }
});

test('畳の継ぎ目が床まで開かず、全ての隣接する畳が接している', () => {
  const {colliders}=createHouse(),tiles=colliders.filter(c=>c.id==='畳');expect(tiles).toHaveLength(6);
  for(const x of [-4.26,-2.56]) for(const z of [-3.7,-2.51,-1.32]) {
    const support=colliders.filter(c=>c.box.min.x<=x+.00001 && c.box.max.x>=x-.00001 && c.box.min.z<=z+.00001 && c.box.max.z>=z-.00001 && c.box.max.y<.05);
    expect(Math.max(...support.map(c=>c.box.max.y))).toBeGreaterThanOrEqual(.0349);
  }
});
test('机の両側の椅子は背もたれを外へ向け、人間も机を向いて座る', () => {
  const house=createHouse(),backs=house.colliders.filter(c=>c.id==='椅子の背');
  expect(backs[0]!.box.max.z).toBeLessThan(1.87);expect(backs[1]!.box.min.z).toBeGreaterThan(3.35);
  const seat=house.npcs.flatMap(n=>n.route).find(p=>p.action==='sit')!;expect(Math.cos(seat.facing)).toBeLessThan(-.99);
});
