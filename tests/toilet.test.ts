import {expect,test} from 'vitest';
import {Vector3} from 'three';
import {createHouse} from '../src/world/HouseStage';
import {PhysicsWorld} from '../src/physics/PhysicsWorld';
import {PlayerController} from '../src/characters/PlayerController';
import type{Input}from '../src/core/Input';
test('廊下の奥の戸口からトイレに入り、便器を貫通せず、同じ戸口から戻れる',()=>{
  const house=createHouse(),physics=new PhysicsWorld(house.colliders),names=new Set(house.colliders.map(c=>c.id));
  for(const name of ['トイレの便器','トイレの便座','トイレのタンク','トイレットペーパー','トイレのタオル','開けたトイレの扉'])expect(names.has(name),name).toBe(true);
  const room=house.rooms.find(r=>r.id==='toilet')!;expect(room.bounds.max.z).toBeLessThanOrEqual(house.rooms.find(r=>r.id==='hall')!.bounds.min.z);
  const player=new PlayerController(physics,new Vector3(0,.01,-4.6));let z=-1;const input={movement:()=>({x:0,z}),down:()=>false,take:()=>false} as unknown as Input;
  const tick=(n:number)=>{for(let i=0;i<n;i++){player.update(1/120,input,0);expect(physics.clear(player.position,player.radius,player.height)).toBe(true);}};
  tick(700);expect(room.bounds.containsPoint(player.position)).toBe(true);expect(player.position.z).toBeGreaterThan(-6.32);expect(player.position.z).toBeLessThan(-6.25);expect(player.grounded).toBe(true);
  z=1;tick(600);expect(player.position.z).toBeGreaterThan(-4.5);expect(player.grounded).toBe(true);
});
test('トイレの外壁は床から連続しており、歩行・視線・カメラを遮る',()=>{
  const house=createHouse(),physics=new PhysicsWorld(house.colliders);
  for(const [x,z,dx,dz] of [[-.58,-5.8,-1,0],[.58,-5.8,1,0],[0,-6.85,0,-1]] as const){
    const player=new PlayerController(physics,new Vector3(x,.01,z));const input={movement:()=>({x:dx,z:dz}),down:()=>false,take:()=>false} as unknown as Input;
    for(let i=0;i<400;i++)player.update(1/120,input,0);
    expect(Math.abs(player.position.x)).toBeLessThan(.69);expect(player.position.z).toBeGreaterThan(-6.90);expect(player.grounded).toBe(true);expect(physics.clear(player.position,player.radius,player.height)).toBe(true);
  }
  for(const filter of ['occluder','camera'] as const)expect(physics.segment(new Vector3(0,.5,-5.8),new Vector3(1,.5,-5.8),filter)).not.toBeNull();
});

test('便器の細い足元や丸い外周に沿って歩け、便座の穴にも見えない板がない',()=>{
  const physics=new PhysicsWorld(createHouse().colliders);
  // These points lay inside the old maximum-width box, but outside the ceramic at this height.
  for(const p of [new Vector3(.14,.01,-6.43),new Vector3(0,.01,-6.24),new Vector3(.16,.01,-6.25)])expect(physics.clear(p,.019,.10),p.toArray().join(',')).toBe(true);
  expect(physics.clear(new Vector3(0,.01,-6.43),.019,.10)).toBe(false);
  expect(physics.clear(new Vector3(0,.28,-6.43),.019,.10)).toBe(true);
  expect(physics.clear(new Vector3(0,.397,-6.43),.019,.10)).toBe(true);
  expect(physics.clear(new Vector3(.168,.397,-6.43),.019,.10)).toBe(false);
  const player=new PlayerController(physics,new Vector3(.14,.01,-6.10));
  const input={movement:()=>({x:0,z:-1}),down:()=>false,take:()=>false} as unknown as Input;
  for(let i=0;i<180;i++)player.update(1/120,input,0);
  expect(player.position.z).toBeLessThan(-6.50);expect(player.grounded).toBe(true);
});
