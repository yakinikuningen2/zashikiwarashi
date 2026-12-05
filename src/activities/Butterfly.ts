import * as T from 'three';
import type {PlayerState} from '../core/types';
import {PhysicsWorld} from '../physics/PhysicsWorld';
export interface ButterflyExit { inner:T.Vector3; gate:T.Vector3; outsideX:number; isOpen:()=>boolean }
export class Butterfly {
  readonly group=new T.Group();
  readonly position=new T.Vector3();
  escaped=false;
  private leftWing:T.Group;
  private rightWing:T.Group;
  private velocity=new T.Vector3();
  private time=0;
  private nearWindow=false;
  private outsideTime=0;
  private stuckFor=0;
  private recoverFor=0;
  collisionRadius=.026;
  constructor(private physics:PhysicsWorld,readonly bounds:T.Box3,readonly spawn:T.Vector3,readonly exit:ButterflyExit){
    this.group.name='部屋に迷い込んだ蝶';const ivory=new T.MeshStandardMaterial({color:0xeee4ca,roughness:.85,side:T.DoubleSide}),dark=new T.MeshStandardMaterial({color:0x514b39,roughness:.8});
    const shape=new T.Shape();shape.moveTo(0,-.008);shape.bezierCurveTo(.014,-.021,.025,-.014,.021,-.003);shape.bezierCurveTo(.032,.014,.017,.024,0,.010);shape.lineTo(0,-.008);
    const geometry=new T.ShapeGeometry(shape,12);geometry.rotateX(-Math.PI/2);
    const wing=(side:number)=>{const pivot=new T.Group();pivot.position.x=side*.0015;const mesh=new T.Mesh(geometry,ivory);mesh.scale.x=side;mesh.userData.visionOccluder=false;pivot.add(mesh);this.group.add(pivot);for(const z of [-.007,.008]){const dot=new T.Mesh(new T.SphereGeometry(.0022,8,6),dark);dot.position.set(side*.014,.0004,z);dot.scale.y=.12;dot.userData.visionOccluder=false;pivot.add(dot);}return pivot;};
    this.leftWing=wing(-1);this.rightWing=wing(1);const body=new T.Mesh(new T.SphereGeometry(.004,12,8),dark);body.scale.set(.60,.65,2.5);body.userData.visionOccluder=false;this.group.add(body);const head=new T.Mesh(new T.SphereGeometry(.003,10,8),dark);head.position.z=.011;head.userData.visionOccluder=false;this.group.add(head);this.reset();
  }
  reset(){this.position.copy(this.spawn);this.velocity.set(0,0,0);this.time=0;this.nearWindow=false;this.escaped=false;this.outsideTime=0;this.stuckFor=0;this.recoverFor=0;this.collisionRadius=.026;this.group.visible=true;this.group.position.copy(this.position);}
  private move(delta:T.Vector3,radius:number){const bottom=this.position.clone().add(new T.Vector3(0,-.028,0));this.physics.move(bottom,delta,radius,.056);return bottom.add(new T.Vector3(0,.028,0));}
  update(dt:number,player:PlayerState){
    this.time+=dt;const p=this.position,gate=this.exit.gate;
    const distanceToWindow=Math.hypot(p.x-this.exit.inner.x,p.z-this.exit.inner.z);if(distanceToWindow<.55)this.nearWindow=true;
    const exiting=this.exit.isOpen() && this.nearWindow;
    let targetY=this.spawn.y+Math.sin(this.time*1.7)*.025,desired=new T.Vector3();
    if(this.escaped){this.outsideTime+=dt;desired.set(-.17,0,(gate.z+.21-p.z)*.30);targetY=gate.y+.17;if(this.outsideTime>5 && p.x<this.exit.outsideX-.53)this.group.visible=false;}
    else if(exiting){desired.copy(gate).sub(p).setY(0);if(p.x<gate.x+.04)desired.set(-1,0,(gate.z-p.z)*8);if(desired.lengthSq()>0)desired.normalize().multiplyScalar(.15);targetY=gate.y;}
    else {
      const home=this.nearWindow?this.exit.inner:this.spawn;
      desired.set(Math.sin(this.time*.67)*.055+(home.x-p.x)*.10,0,Math.cos(this.time*.51)*.045+(home.z-p.z)*.10);
      const away=p.clone().sub(player.position).setY(0),distance=away.length();
      if(distance<.58 && Math.abs(p.y-player.position.y)<.45 && this.physics.segment(player.position.clone().add(new T.Vector3(0,player.height*.65,0)),p)===null){if(distance>.005)away.divideScalar(distance);else away.set(1,0,0);desired.multiplyScalar(.12).addScaledVector(away,.15);}
      if(this.nearWindow)targetY=gate.y;
      const margin=.10;if(p.x<this.bounds.min.x+margin)desired.x+=.12;if(p.x>this.bounds.max.x-margin)desired.x-=.12;if(p.z<this.bounds.min.z+margin)desired.z+=.12;if(p.z>this.bounds.max.z-margin)desired.z-=.12;
      if(this.recoverFor>0){this.recoverFor-=dt;desired.copy(home).sub(p).setY(0);if(desired.lengthSq()>0)desired.setLength(.13);}
      if(desired.length()>.16)desired.setLength(.16);
    }
    desired.y=T.MathUtils.clamp((targetY-p.y)*2,-.12,.12);this.velocity.lerp(desired,1-Math.exp(-5*dt));
    const folded=!this.escaped && exiting && p.x<this.exit.inner.x+.12,radius=folded?.012:.026;this.collisionRadius=radius;
    let best=p.clone(),bestScore=-Infinity;const horizontal=new T.Vector3(this.velocity.x,0,this.velocity.z);
    for(const angle of [0,.4,-.4,.8,-.8,1.3,-1.3,Math.PI]){
      const delta=horizontal.clone().applyAxisAngle(new T.Vector3(0,1,0),angle).multiplyScalar(dt);delta.y=this.velocity.y*dt;const next=this.move(delta,radius);if(!this.escaped && !exiting && !this.bounds.containsPoint(next))continue;
      const moved=next.clone().sub(p),score=moved.dot(desired)-Math.abs(angle)*dt*.0008;if(score>bestScore){bestScore=score;best=next;}
    }
    if(best.distanceToSquared(p)<(.015*dt)**2 && p.y<this.bounds.max.y-.02){const next=this.move(new T.Vector3(0,.12*dt,0),radius);if(next.y>p.y)best=next;}
    this.stuckFor=Math.hypot(best.x-p.x,best.z-p.z)<.025*dt?this.stuckFor+dt:0;if(this.stuckFor>.65 && !exiting && !this.escaped){this.recoverFor=1.0;this.stuckFor=0;}
    p.copy(best);
    if(!this.escaped && this.exit.isOpen() && p.x<this.exit.outsideX && Math.abs(p.z-gate.z)<.12){this.escaped=true;this.outsideTime=0;}
    this.group.position.copy(p);if(horizontal.lengthSq()>.0001)this.group.rotation.y+=Math.atan2(Math.sin(Math.atan2(horizontal.x,horizontal.z)-this.group.rotation.y),Math.cos(Math.atan2(horizontal.x,horizontal.z)-this.group.rotation.y))*(1-Math.exp(-7*dt));
    const flap=folded?1.42:.45+Math.sin(this.time*31)*.62;this.leftWing.rotation.z=-flap;this.rightWing.rotation.z=flap;
  }
}
