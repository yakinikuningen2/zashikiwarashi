import {expect,test} from 'vitest';
import {Box3,Mesh,Raycaster,SphereGeometry,Vector3} from 'three';
import {CharacterVisual} from '../src/characters/CharacterVisual';
import {PLAYER} from '../src/core/playerConfig';
test('元のおかっぱ・5つの前髪・横髪・飾りを保ち、髪の内側が頭につながる',()=>{
  const visual=new CharacterVisual(true,0xa84f43),head=visual.group.getObjectByName('頭')!,hair=head.getObjectByName('髪') as Mesh;
  expect(hair.parent).toBe(head);expect(hair.position.toArray()).toEqual([0,0,0]);
  const positions=hair.geometry.getAttribute('position');let inside=0,outside=0;
  for(let i=0;i<positions.count;i++){
    const d=new Vector3(positions.getX(i)/.1232,(positions.getY(i)-.025)/.14,(positions.getZ(i)-.01)/.1232).length();
    expect(d).toBeGreaterThan(.95);expect(d).toBeLessThan(1.30);if(d<1)inside++;else outside++;
  }
  expect(head.children.filter(c=>c.name==='前髪')).toHaveLength(5);expect(head.children.filter(c=>c.name==='横髪')).toHaveLength(2);expect(head.getObjectByName('髪飾り')).toBeDefined();
  expect(hair.geometry.boundingBox!.max.y).toBeCloseTo(.195,5);expect(hair.geometry.boundingBox!.max.x).toBeCloseTo(.145,3);
  expect(inside).toBeGreaterThan(100);expect(outside).toBeGreaterThan(100);
  expect(new Box3().setFromObject(visual.group).getSize(new Vector3()).y).toBeCloseTo(PLAYER.height,6);
  for(const crouch of [false,true]) for(let i=0;i<20;i++){visual.animate(1/60,.38,crouch,true,false,'idle',i/60);expect(hair.parent).toBe(head);expect(hair.position.lengthSq()).toBe(0);}
});
test('大人の短髪とひとつ結びも頭に沿い、身長は維持する',()=>{
  for(const style of ['short','tied'] as const){const visual=new CharacterVisual(false,0x657f82,style);expect(visual.group.getObjectByName('髪')).toBeDefined();expect(new Box3().setFromObject(visual.group).getSize(new Vector3()).y).toBeCloseTo(1.65,6);}
});

test('元の前髪を付けた状態でも、正面から両目が髪に隠れない',()=>{
  const visual=new CharacterVisual(true,0xa84f43);visual.group.updateMatrixWorld(true);
  const head=visual.group.getObjectByName('頭')!, eyes=head.children.filter(c=>c instanceof Mesh && c.geometry instanceof SphereGeometry && c.geometry.parameters.radius===.012);
  expect(eyes).toHaveLength(2);
  const camera=new Vector3(0,.100,.235);
  for(const eye of eyes){const target=eye.getWorldPosition(new Vector3()),ray=new Raycaster(camera,target.clone().sub(camera).normalize());expect(ray.intersectObject(visual.group,true)[0]!.object).toBe(eye);}
});
