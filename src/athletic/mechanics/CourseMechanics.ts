import * as T from 'three';
import{OrientedBoxVolume}from'../../physics/OrientedBoxVolume';
import type{Collider,StageData}from'../../core/types';
import type{PlayerController}from'../../characters/PlayerController';
import type{PhysicsWorld}from'../../physics/PhysicsWorld';
export type MechanicKind='translate'|'rotate'|'tilt'|'collapse'|'phase'|'spinner'|'pendulum'|'conveyor'|'spring'|'ice'|'gate'|'seesaw'|'orbit'|'danger';
export interface MechanicDefinition {
  id:string;kind:MechanicKind;at:readonly[number,number,number];size:readonly[number,number,number];
  travel?:readonly[number,number,number];period?:number;offset?:number;angle?:number;delay?:number;onSeconds?:number;velocity?:readonly[number,number,number];color?:number;traction?:number;springSpeed?:number;follow?:string;activation?:'standing';pendulumAxis?:'x'|'z';oneSidedArc?:boolean;zDrift?:number;
}
export interface WindDefinition {bounds:T.Box3;velocity:T.Vector3}
export interface TrialArea {afterCheckpoint?:number;name:string;hint:string;bounds:T.Box3}
export interface MechanicCourse {platforms:readonly MechanicDefinition[];winds?:readonly WindDefinition[];areas:readonly TrialArea[]}
interface Part {mesh:T.Mesh;collider:Collider;volume:OrientedBoxVolume;size:T.Vector3}
interface Actor {definition:MechanicDefinition;root:T.Group;parts:Part[];previous:T.Matrix4;active:boolean;age:number;cooldown:number;armed:boolean;clock:number;tilt:number;hot:boolean;outline:T.LineSegments|null}
const vec=(a:readonly[number,number,number])=>new T.Vector3(...a);
/** Fixed-step, deterministic components shared by any athletic course. */
export class CourseMechanics {
  readonly actors:Actor[]=[];time=0;private springCooldown=0;
  constructor(world:StageData,readonly definition:MechanicCourse){
    for(const d of definition.platforms){
      const root=new T.Group();root.name=d.id;world.group.add(root);const hazardous=d.kind==='spinner'||d.kind==='pendulum'||d.kind==='gate';const parts:Part[]=[];
      const part=(size:T.Vector3,y:number,color:number)=>{const mesh=new T.Mesh(new T.BoxGeometry(size.x,size.y,size.z),new T.MeshStandardMaterial({color,roughness:.65}));mesh.position.y=y;mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);const volume=new OrientedBoxVolume(size.clone().multiplyScalar(.5));const collider:Collider={id:d.id,box:new T.Box3(),camera:true,occluder:true,climbable:false,shape:mesh,volume};parts.push({mesh,volume,collider,size});world.colliders.push(collider);};
      if(d.kind==='pendulum'){const length=d.size[1];part(new T.Vector3(d.size[0],length,d.size[2]),-length/2,0x725c52);part(new T.Vector3(.09,.09,.09),-length,0xb16d59);}
      else{part(vec(d.size),0,d.color??(hazardous?0xb16d59:d.kind==='ice'?0x9bbdc4:d.kind==='spring'?0x9c6956:0x718c87));}
      let outline:T.LineSegments|null=null;
      if(!hazardous){const size=vec(d.size),rim=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(size.x+.002,size.y+.002,size.z+.002)),new T.LineBasicMaterial({color:0xe9d8a9,transparent:true,opacity:.65}));root.add(rim);outline=rim;
        // Directional marks stay attached to their platform, including tilt and rotation.
        if(d.kind==='conveyor'||d.kind==='spring'){for(let i=0;i<3;i++){const mark=new T.Mesh(new T.BoxGeometry(.045,.002,.013),new T.MeshStandardMaterial({color:0xe6d1a0}));mark.position.set((i-1)*d.size[0]*.25,d.size[1]/2+.002,0);mark.rotation.y=d.kind==='conveyor'?.65:-.65;root.add(mark);}}
      }
      this.actors.push({definition:d,root,parts,previous:new T.Matrix4(),active:true,age:0,cooldown:0,armed:false,clock:0,tilt:0,hot:false,outline});
    }
    this.reset();
  }
  reset(){this.time=0;this.springCooldown=0;for(const a of this.actors){a.age=0;a.cooldown=0;a.armed=false;a.clock=0;a.tilt=0;a.hot=false;this.pose(a,0);a.previous.copy(a.root.matrixWorld);}}
  private pose(a:Actor,time:number){
    const d=a.definition,parentClock=d.follow?this.actors.find(parent=>parent.definition.id===d.follow):undefined,clock=parentClock?.definition.activation==='standing'?parentClock.clock:d.activation==='standing'?a.clock:time,phase=(clock+(d.offset??0))/(d.period??4),cycle=((phase%1)+1)%1,swing=(1-Math.cos(phase*Math.PI*2))*.5;
    a.root.position.set(d.at[0],d.at[1]-(d.kind==='pendulum'?0:d.size[1]/2),d.at[2]);a.root.rotation.set(0,0,0);
    if(d.travel&&d.kind!=='orbit')a.root.position.addScaledVector(vec(d.travel),swing);
    if(d.kind==='orbit'&&d.travel)a.root.position.add(new T.Vector3(d.travel[0]*swing,d.travel[1]*swing,d.travel[2]*(d.oneSidedArc?Math.abs(Math.sin(phase*Math.PI*2)):Math.sin(phase*Math.PI*2))+(d.zDrift??0)*swing));
    if(d.follow){const parent=this.actors.find(actor=>actor.definition.id===d.follow);if(parent)a.root.position.add(parent.root.position.clone().sub(new T.Vector3(parent.definition.at[0],parent.definition.at[1]-parent.definition.size[1]/2,parent.definition.at[2])));}
    if(d.kind==='rotate'||d.kind==='spinner')a.root.rotation.y=phase*Math.PI*2;
    if(d.kind==='tilt')a.root.rotation.z=Math.sin(phase*Math.PI*2)*(d.angle??.14);
    if(d.kind==='seesaw')a.root.rotation.z=a.tilt;
    if(d.kind==='pendulum')a.root.rotation[d.pendulumAxis??'x']=Math.sin(phase*Math.PI*2)*(d.angle??.85);
    a.active=d.kind==='collapse'?a.cooldown<=0:d.kind==='phase'?cycle*(d.period??4)<(d.onSeconds??2.9):true;
    a.hot=d.kind==='danger'&&cycle*(d.period??4)<(d.onSeconds??1.2);
    const warning=d.kind==='collapse'&&a.armed?Math.min(1,a.age/(d.delay??.9)):d.kind==='phase'?Math.max(0,(cycle*(d.period??4)-(d.onSeconds??2.9)+.65)/.65):0;
    const falling=d.kind==='collapse'&&!a.active?Math.max(0,2.8-a.cooldown):0;if(falling>0)a.root.position.y-=4*falling*falling;
    for(const p of a.parts){p.mesh.visible=a.active||(d.kind==='collapse'&&falling<.55);const fade=d.kind==='collapse'&&!a.active?Math.max(0,1-falling/.55):1;(p.mesh.material as T.MeshStandardMaterial).transparent=fade<1;(p.mesh.material as T.MeshStandardMaterial).opacity=fade;const mat=p.mesh.material as T.MeshStandardMaterial;mat.emissive.setHex(0xa66431);mat.emissiveIntensity=a.active?warning*.6:0;if(d.kind==='danger'){const caution=!a.hot&&(d.period??4)-cycle*(d.period??4)<.6;mat.color.setHex(a.hot?0xbc6554:caution?0xb39560:0x65968b);mat.emissive.setHex(a.hot?0xb1442f:0x000000);mat.emissiveIntensity=a.hot?.35:caution?.15:0;}}
    if(a.outline){a.outline.visible=d.kind!=='collapse'||a.active;(a.outline.material as T.LineBasicMaterial).opacity=a.active?.65:.20;}
    a.root.updateMatrixWorld(true);for(const p of a.parts){p.volume.update(p.mesh.matrixWorld);if(a.active)p.collider.box.setFromObject(p.mesh);else p.collider.box.makeEmpty();}
  }
  private support(p:PlayerController){if(!p.grounded||p.climbing)return null;return this.actors.find(a=>a.active&&!a.parts[0]!.collider.sensor&&a.parts.some(part=>Math.abs(part.volume.supportAt(p.position,p.radius)-p.position.y)<.008))??null;}
  beforeStep(dt:number,p:PlayerController,physics:PhysicsWorld){
    const support=this.support(p);p.surfaceTraction=support?.definition.traction??(support?.definition.kind==='ice'?.13:1);
    for(const a of this.actors){a.previous.copy(a.root.matrixWorld);if(a.definition.activation==='standing'){if(a===support)a.armed=true;if(a.armed)a.clock+=dt;}if(a.definition.kind==='seesaw'){const local=p.position.clone().applyMatrix4(a.parts[0]!.volume.inverse),target=a===support?-T.MathUtils.clamp(local.x/(a.definition.size[0]/2),-1,1)*(a.definition.angle??.20):0;a.tilt=T.MathUtils.damp(a.tilt,target,4.5,dt);}if(a.definition.kind==='collapse'){if(a===support)a.armed=true;if(a.armed&&a.cooldown<=0){a.age+=dt;if(a.age>=(a.definition.delay??.9)){a.cooldown=2.8;a.armed=false;}}else if(a.cooldown>0){a.cooldown=Math.max(0,a.cooldown-dt);if(a.cooldown===0){if(p.position.distanceTo(vec(a.definition.at))<.30)a.cooldown=.15;else a.age=0;}}}}
    this.time+=dt;this.springCooldown=Math.max(0,this.springCooldown-dt);for(const a of this.actors){const wasActive=a.active;this.pose(a,this.time);if(!wasActive&&a.active&&(a.definition.kind==='phase'||a.definition.kind==='collapse')&&a.parts.some(part=>part.volume.overlapsBox(physics.bounds(p.position,p.radius,p.height)))){a.active=false;for(const part of a.parts){part.collider.box.makeEmpty();part.mesh.visible=false;}if(a.outline)(a.outline.material as T.LineBasicMaterial).opacity=.2;}}
    if(support?.active){const inverse=support.previous.clone().invert(),next=p.position.clone().applyMatrix4(inverse).applyMatrix4(support.root.matrixWorld),delta=next.sub(p.position);physics.move(p.position,delta,p.radius,p.height,support.parts[0]!.collider);const top=support.parts[0]!.volume.supportAt(p.position,p.radius);if(Number.isFinite(top)&&Math.abs(top-p.position.y)<.025){const candidate=p.position.clone();candidate.y=top;if(physics.clear(candidate,p.radius,p.height,support.parts[0]!.collider))p.position.y=top;}
      const d=support.definition;if(d.kind==='conveyor'&&d.velocity)physics.move(p.position,vec(d.velocity).multiplyScalar(dt),p.radius,p.height);
    }
    for(const wind of this.definition.winds??[])if(wind.bounds.containsPoint(p.position))physics.move(p.position,wind.velocity.clone().multiplyScalar(dt*(1+.12*Math.sin(this.time*2))),p.radius,p.height);
    this.resolveObstacleContacts(p,physics);
    physics.refitRayIndex();
  }
  /** Resolve solids swept into the body before player movement; contact never resets a run. */
  private resolveObstacleContacts(p:PlayerController,physics:PhysicsWorld){
    for(let pass=0;pass<4;pass++){
      let moved=false;
      for(const actor of this.actors){
        if(!actor.active||!['spinner','pendulum','gate'].includes(actor.definition.kind))continue;
        for(const part of actor.parts){
          const body=physics.bounds(p.position,p.radius,p.height);
          if(!part.volume.overlapsBox(body))continue;
          const candidates:T.Vector3[]=[];
          for(const axis of ['x','z']as const)for(const sign of [-1,1]){
            const amount=part.volume.separationAlong(body,axis,sign);
            if(Math.abs(amount)>1e-8){const delta=new T.Vector3();delta[axis]=amount;candidates.push(delta);}
          }
          // A surface just beneath the feet may lift the body, rather than pushing it sideways.
          const top=part.volume.supportAt(p.position,p.radius);
          if(Number.isFinite(top)&&top>=p.position.y&&top-p.position.y<.025)candidates.push(new T.Vector3(0,top-p.position.y+.00001,0));
          candidates.sort((a,b)=>a.lengthSq()-b.lengthSq());
          for(const delta of candidates){
            const next=p.position.clone();physics.move(next,delta,p.radius,p.height,part.collider);
            if(part.volume.overlapsBox(physics.bounds(next,p.radius,p.height))||!physics.clear(next,p.radius,p.height))continue;
            p.position.copy(next);moved=true;break;
          }
        }
      }
      if(!moved)break;
    }
  }
  afterStep(p:PlayerController){
    const support=this.support(p);if(support?.definition.kind==='spring'&&this.springCooldown===0){this.springCooldown=.6;p.launch(support.definition.springSpeed??1.65);}
  }
  area(position:T.Vector3,checkpoint?:number){const ordered=this.definition.areas.some(a=>a.afterCheckpoint!==undefined);if(ordered)return this.definition.areas.find(a=>a.afterCheckpoint===checkpoint)??null;return this.definition.areas.find(a=>a.bounds.containsPoint(position))??null;}
  snapshot(){return{time:this.time,platforms:this.actors.map(a=>({id:a.definition.id,kind:a.definition.kind,active:a.active,position:a.root.position.toArray(),rotation:a.root.rotation.toArray().slice(0,3),age:a.age,cooldown:a.cooldown,clock:a.clock,hot:a.hot}))};}
}
