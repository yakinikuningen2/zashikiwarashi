import * as T from 'three';
import type {Collider,PlayerState} from '../core/types';
import {PhysicsWorld} from '../physics/PhysicsWorld';
export class PushObject {
  readonly collider: Collider;
  readonly radius: number;
  readonly height: number;
  secured=false;
  private remaining=0;
  private direction=new T.Vector3();
  private velocityY=0;
  private fallenFor=0;
  onMessage=(_text:string)=>{};
  constructor(readonly mesh:T.Mesh,private physics:PhysicsWorld,readonly table:T.Box3,readonly spawn:T.Vector3,readonly inset=.10){
    mesh.geometry.computeBoundingBox();const size=mesh.geometry.boundingBox!.getSize(new T.Vector3());this.radius=Math.max(size.x,size.z)/2;this.height=size.y;
    this.collider={id:'机の端の菓子缶',box:new T.Box3(),camera:true,occluder:true,climbable:true,shape:mesh};physics.colliders.push(this.collider);this.reset();
  }
  get pushing(){return this.remaining>0;}
  get falling(){return this.mesh.position.y<this.table.max.y-.015;}
  private bounds(){this.mesh.updateMatrixWorld(true);this.collider.box.setFromObject(this.mesh);this.physics.refitRayIndex();}
  reset(){this.secured=false;this.remaining=0;this.velocityY=0;this.fallenFor=0;this.mesh.position.copy(this.spawn);this.bounds();}
  interrupt(){this.remaining=0;}
  canPush(player:PlayerState){
    if(this.secured||this.falling||!player.grounded||player.climbing||Math.abs(player.position.y-this.table.max.y)>.025)return false;
    const hand=player.position.clone().add(new T.Vector3(0,player.height*.5,0));return this.collider.box.distanceToPoint(hand)<.15 && this.physics.segment(hand,this.collider.box.getCenter(new T.Vector3()),'occluder',0,this.collider)===null;
  }
  push(player:PlayerState){if(!this.canPush(player))return false;if(this.pushing)return true;this.direction.copy(this.mesh.position).sub(player.position).setY(0);if(this.direction.lengthSq()<1e-6)this.direction.set(Math.sin(player.yaw),0,Math.cos(player.yaw));this.direction.normalize();player.yaw=Math.atan2(this.direction.x,this.direction.z);this.remaining=.35;return true;}
  update(dt:number){
    if(this.secured)return;
    const before=this.mesh.position.clone(),amount=Math.min(dt,this.remaining);this.remaining=Math.max(0,this.remaining-dt);this.velocityY-=3.9*dt;
    const hit=this.physics.move(this.mesh.position,new T.Vector3(this.direction.x*.10*amount,this.velocityY*dt,this.direction.z*.10*amount),this.radius,this.height,this.collider);if(hit.y)this.velocityY=0;
    if(before.distanceToSquared(this.mesh.position)>1e-15)this.bounds();
    if(this.falling){this.remaining=0;this.fallenFor+=dt;if(this.fallenFor>.70||this.mesh.position.y<-.4){this.reset();this.onMessage('菓子缶を机の端に戻しました。もう一度押せます。');}return;}
    const b=this.collider.box,t=this.table;
    if(Math.abs(this.mesh.position.y-t.max.y)<.003 && b.min.x>=t.min.x+this.inset && b.max.x<=t.max.x-this.inset && b.min.z>=t.min.z+this.inset && b.max.z<=t.max.z-this.inset){this.secured=true;this.remaining=0;}
  }
}
