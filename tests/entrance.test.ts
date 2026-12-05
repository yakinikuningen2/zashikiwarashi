import { expect, test } from 'vitest';
import { Raycaster, Vector3 } from 'three';
import { createHouse } from '../src/world/HouseStage';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { PlayerController } from '../src/characters/PlayerController';
import type { Input } from '../src/core/Input';
test('廊下とは別の玄関へ入り、土間を歩き、框を登って戻れる。閉じた扉は通れない', () => {
  const house=createHouse(),names=new Set(house.colliders.map(c=>c.id)),physics=new PhysicsWorld(house.colliders);
  for(const name of ['玄関の土間','玄関の上がり框','玄関マット','玄関の扉','玄関の戸枠','玄関の取っ手','玄関の靴','下駄箱','傘立て'])expect(names.has(name),name).toBe(true);
  const entry=house.rooms.find(r=>r.id==='entry')!,hall=house.rooms.find(r=>r.id==='hall')!;
  expect(entry.bounds.min.z).toBeGreaterThanOrEqual(hall.bounds.max.z);expect(entry.bounds.max.z).toBeGreaterThan(7);
  const player=new PlayerController(physics,new Vector3(.20,.0101,4.8));let direction={x:0,z:1};
  const input={movement:()=>direction,down:()=>false,take:()=>false} as unknown as Input;
  const tick=(n:number)=>{for(let i=0;i<n;i++){player.update(1/120,input,0);expect(physics.clear(player.position,player.radius,player.height)).toBe(true);}};
  tick(950);expect(player.position.z).toBeGreaterThan(6.9);expect(player.position.z).toBeLessThanOrEqual(house.colliders.find(c=>c.id==='玄関の扉')!.box.min.z-player.radius+.0001);expect(player.position.y).toBeCloseTo(-.085,3);expect(player.grounded).toBe(true);
  expect(physics.segment(new Vector3(0,1,6.9),new Vector3(0,1,7.5))!).toBeLessThan(.5);
  direction={x:0,z:-1};tick(650);expect(player.position.z).toBeGreaterThan(5.55);expect(player.position.z).toBeLessThan(5.60);
  direction={x:0,z:0};player.yaw=Math.PI;expect(player.requestClimb()).toBe(true);tick(120);expect(player.position.y).toBeCloseTo(.01,3);
  direction={x:0,z:-1};tick(180);expect(player.position.z).toBeLessThan(5);expect(player.grounded).toBe(true);
});

test('土間の低い床からしゃがみ・走り・斜め移動をしても、外壁の下や扉の脇を抜けられない', () => {
  const house=createHouse(),physics=new PhysicsWorld(house.colliders);
  const routes=[[-.97,5.94,-1,0],[.60,5.65,1,0],[.28,6.84,0,1],[-.84,6.80,0,1],[-.80,6.60,-Math.SQRT1_2,Math.SQRT1_2],[.55,6.95,Math.SQRT1_2,Math.SQRT1_2]];
  for(const [x,z,dx,dz] of routes) {
    const player=new PlayerController(physics,new Vector3(x!,-.09,z!));let first=true;
    const input={movement:()=>({x:dx!,z:dz!}),down:()=>true,take:(code:string)=>{if(code==='KeyC' && first){first=false;return true;}return false;}} as unknown as Input;
    for(let i=0;i<500;i++){player.update(1/120,input,0);expect(Math.abs(player.position.x)).toBeLessThan(1.263);expect(player.position.z).toBeLessThan(7.193);expect(player.position.y).toBeGreaterThanOrEqual(-.093);expect(physics.clear(player.position,player.radius,player.height)).toBe(true);}
    expect(player.crouched).toBe(true);
  }
});
test('玄関の壁と扉は土間の高さまで連続し、足元にも屋外へ抜ける穴がない', () => {
  const physics=new PhysicsWorld(createHouse().colliders);
  for(const y of [-.08,-.04,0,.04,.20]) {
    for(const z of [5.8,6.3,6.8,7.15]) for(const side of [-1,1]) expect(physics.segment(new Vector3(side*1.15,y,z),new Vector3(side*1.7,y,z),'camera')).not.toBeNull();
    for(const x of [-1.20,-.65,-.30,0,.30,.65,1.20]) expect(physics.segment(new Vector3(x,y,7.0),new Vector3(x,y,7.5),'camera')).not.toBeNull();
  }
});
test('土間の上に衝突しない廊下の床板がはみ出さず、見える床と支える床の高さが一致する', () => {
  const house=createHouse(),physics=new PhysicsWorld(house.colliders);house.group.updateMatrixWorld(true);
  for(const x of [-.55,.30,.60]) for(const z of [5.60,5.80,6.0,6.55]) {
    const ray=new Raycaster(new Vector3(x,.08,z),new Vector3(0,-1,0));const surface=ray.intersectObject(house.group,true)[0];expect(surface).toBeDefined();
    const height=physics.supportHeight(new Vector3(x,.01,z),.019,.001,.20);
    expect(surface!.point.y).toBeCloseTo(height,3);expect(height).toBeCloseTo(-.09,3);
  }
});
test('玄関の板間を歩き、跳んで着地しても、床板を貫通して土間へ落ちない', () => {
  const physics=new PhysicsWorld(createHouse().colliders);
  for(const x of [-.50,0,.50]) for(const jump of [false,true]) {
    const player=new PlayerController(physics,new Vector3(x,.0101,4.90));let frame=0;
    const input={movement:()=>({x:0,z:1}),down:()=>false,take:(code:string)=>code==='Space' && jump && frame===10} as unknown as Input;
    for(frame=0;frame<150;frame++){player.update(1/120,input,0);expect(player.position.y).toBeGreaterThanOrEqual(.0099);expect(physics.clear(player.position,player.radius,player.height)).toBe(true);}
    expect(player.position.z).toBeGreaterThan(5.25);expect(player.grounded).toBe(true);
  }
});
