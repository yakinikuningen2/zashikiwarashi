import {expect,test} from 'vitest';
import {Vector3} from 'three';
import {createHouse} from '../src/world/HouseStage';
import {PhysicsWorld} from '../src/physics/PhysicsWorld';
import {NpcController} from '../src/npc/NpcController';
function fixture(){const physics=new PhysicsWorld(createHouse().colliders);const origin=new Vector3(0,.01,3.25);const npc=new NpcController({name:'住人',color:0x657f82,speed:.42,route:[{position:origin.clone(),action:'idle',duration:20,facing:0,label:'廊下で休憩'},{position:new Vector3(-1.4,.01,3.25),action:'look',duration:1,facing:0,label:'居間へ'}]},physics);let time=0;const tick=(frames:number)=>{for(let i=0;i<frames;i++){npc.update(1/120,time);time+=1/120;expect(physics.clear(npc.position,.145,1.60)).toBe(true);}};return{physics,npc,origin,tick};}
test('玄関の鍵へ反応した住人は、その場で元の待機をせず、出発した廊下へ歩いて戻る',()=>{
  const f=fixture();let finished=0;expect(f.npc.beginReaction({target:new Vector3(0,.017,5.24),approach:new Vector3(0,.01,4.93),label:'鍵を拾う',response:'見つかった',valid:()=>true,onAct:()=>true,onFinish:()=>{finished++;},onCancel:()=>{}})).toBe(true);
  for(let i=0;i<1800 && !finished;i++)f.tick(1);expect(finished).toBe(1);expect(f.npc.position.z).toBeGreaterThan(4.8);expect(f.npc.returning).toBe(true);
  for(let i=0;i<720;i++){const before=f.npc.position.clone();f.tick(1);expect(Math.hypot(f.npc.position.x-before.x,f.npc.position.z-before.z)).toBeLessThanOrEqual(.42/120+.0001);}
  expect(f.npc.position.distanceTo(f.origin)).toBeLessThan(.01);expect(f.npc.reacting).toBe(false);expect(f.npc.activity).toBe('idle');expect(f.npc.label).toBe('廊下で休憩');
});
test('玄関へ向かう反応が中断されても出発地点へ戻り、リセット時には復帰先も解除する',()=>{
  const f=fixture();let cancelled=0;expect(f.npc.beginReaction({target:new Vector3(0,.017,5.24),approach:new Vector3(0,.01,4.93),label:'鍵',response:'反応',valid:()=>true,onAct:()=>true,onFinish:()=>{},onCancel:()=>{cancelled++;}})).toBe(true);f.tick(360);expect(f.npc.position.z).toBeGreaterThan(4.3);f.npc.cancelReaction();expect(cancelled).toBe(1);expect(f.npc.returning).toBe(true);f.tick(600);expect(f.npc.position.distanceTo(f.origin)).toBeLessThan(.01);expect(f.npc.reacting).toBe(false);
  f.npc.reset();expect(f.npc.returning).toBe(false);expect(f.npc.position.distanceTo(f.origin)).toBeLessThan(.01);
});

test('玄関マットに乗って鍵を拾い、斜めに戻る時も1フレームで位置が飛ばない',()=>{
  for(const x of [-.18,.18]) {
    const f=fixture();let finished=0,maxStep=0;
    expect(f.npc.beginReaction({target:new Vector3(x,.017,5.36),approach:new Vector3(x,.017,5.04),label:'鍵を拾う',response:'見つかった',valid:()=>true,onAct:()=>true,onFinish:()=>{finished++;},onCancel:()=>{}})).toBe(true);
    for(let i=0;i<1600;i++){
      const before=f.npc.position.clone();f.tick(1);const step=Math.hypot(f.npc.position.x-before.x,f.npc.position.z-before.z);maxStep=Math.max(maxStep,step);
      expect(step,'unexpected displacement at '+f.npc.position.toArray()).toBeLessThanOrEqual(.42/120+.0001);
    }
    expect(finished).toBe(1);expect(maxStep).toBeGreaterThan(.003);expect(f.npc.position.distanceTo(f.origin)).toBeLessThan(.01);expect(f.npc.returning).toBe(false);
  }
});
