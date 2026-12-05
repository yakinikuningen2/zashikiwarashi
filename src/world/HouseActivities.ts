import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Objects,palette as P} from './Objects';
import type {Collider,PlayerState,StageData} from '../core/types';
import {PhysicsWorld} from '../physics/PhysicsWorld';
import {PushObject} from '../activities/PushObject';
import {Butterfly} from '../activities/Butterfly';
import {ACTIVITY_WINDOW as W} from './HouseActivityLayout';
import type {ActivityTaskDefinition} from '../tasks/types';
export class HouseActivities {
  readonly group=new T.Group();
  readonly push:PushObject;
  readonly butterfly:Butterfly;
  readonly definitions:ActivityTaskDefinition[];
  private panel:T.Group;
  private panelColliders:{mesh:T.Mesh;collider:Collider}[]=[];
  private opening=false;
  private offset=0;
  get windowOpen(){return this.offset>=.03999;}
  private readonly handle=new T.Vector3(W.wallX+.15,W.floor+.33,W.centerZ+.02);
  onMessage=(_text:string)=>{};
  constructor(private physics:PhysicsWorld,house:StageData){
    this.group.name='小さな危機と迷い蝶';house.group.add(this.group);
    const staticObjects=new Objects();
    for(const z of [W.centerZ-W.width/2,W.centerZ+W.width/2])staticObjects.box('小窓の縦枠',W.wallX+.09,W.bottom-.01,z,.08,.72,.025,P.darkWood);
    for(const y of [W.bottom-.01,W.top])staticObjects.box('小窓の横枠',W.wallX+.09,y,W.centerZ,.08,.025,.445,P.wood);
    staticObjects.box('窓辺の踏み台',-5.66,W.floor,W.centerZ+.02,.32,.17,.30,P.lightWood,true,.016);
    staticObjects.box('食卓の踏み台',3.61,.01,1.87,.28,.19,.28,P.lightWood,true,.016);
    staticObjects.optimize();this.group.add(staticObjects.group);physics.colliders.push(...staticObjects.colliders);
    this.panel=new T.Group();this.panel.position.z=0;this.group.add(this.panel);
    const pane=(name:string,center:T.Vector3,size:T.Vector3,color:number)=>{const mesh=new T.Mesh(new T.BoxGeometry(size.x,size.y,size.z),new T.MeshStandardMaterial({color,roughness:.7}));mesh.position.copy(center);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;this.panel.add(mesh);const collider:Collider={id:name,box:new T.Box3(),camera:true,occluder:true,climbable:false,shape:mesh};physics.colliders.push(collider);this.panelColliders.push({mesh,collider});};
    pane('小窓の引き戸',new T.Vector3(W.wallX+.02,(W.bottom+W.top)/2,W.centerZ),new T.Vector3(.030,W.top-W.bottom,W.width),0xb7c6b9);
    pane('小窓の取っ手',this.handle.clone(),new T.Vector3(.10,.045,.045),P.darkWood);
    const body=new T.CylinderGeometry(.036,.036,.035,32).translate(0,.0175,0),lid=new T.CylinderGeometry(.038,.038,.006,32).translate(0,.038,0),ring=new T.TorusGeometry(.027,.001,6,32).rotateX(Math.PI/2).translate(0,.0415,0);
    const geometry=mergeGeometries([body,lid,ring].map(g=>g.toNonIndexed()),true);if(!geometry)throw Error('菓子缶の形状を作成できません');
    const tin=new T.Mesh(geometry,[new T.MeshStandardMaterial({color:0xa55d4e,roughness:.7}),new T.MeshStandardMaterial({color:P.darkWood,roughness:.65}),new T.MeshStandardMaterial({color:0xc3af82,metalness:.2,roughness:.5})]);tin.castShadow=true;tin.receiveShadow=true;tin.name='机の端の菓子缶';this.group.add(tin);
    this.push=new PushObject(tin,physics,new T.Box3(new T.Vector3(2.5,0,2.175),new T.Vector3(3.9,.73,3.025)),new T.Vector3(3.82,.73,2.80));this.push.onMessage=text=>this.onMessage(text);
    this.butterfly=new Butterfly(physics,new T.Box3(new T.Vector3(-5.94,.105,-3.05),new T.Vector3(-3.45,.425,-1.15)),new T.Vector3(-3.90,.195,-2.70),{inner:new T.Vector3(-5.72,W.floor+.30,W.centerZ-.10),gate:new T.Vector3(W.wallX,W.floor+.30,W.centerZ-.18375),outsideX:-6.22,isOpen:()=>this.windowOpen});this.group.add(this.butterfly.group);
    this.updatePanel();physics.rebuildRayIndex();
    this.definitions=[
      {kind:'activity',id:'prevent-fall',title:'小さな危機を防ぐ',objective:'台所の食卓の端にある菓子缶を、端から離れた安全な位置へ押す。',hint:'食卓の踏み台 → 椅子の座面 → 食卓へ R で登れる。菓子缶の近くで E を押すたびに少し押せる。',complete:()=>this.push.secured,status:()=>this.push.falling?'落ちた缶を元へ戻しています':'机の上から菓子缶を押す',recover:()=>this.push.reset(),reset:()=>this.push.reset(),recoveryLabel:'菓子缶を机の端へ戻す'},
      {kind:'activity',id:'free-butterfly',title:'部屋に迷い込んだ蝶',objective:'和室の窓を少し開け、近づいて蝶を窓へ誘導し、外へ逃がす。',hint:'和室の庭側の小窓。踏み台から E で開けられる。蝶の行ってほしい側と反対に立つと誘導できる。',complete:()=>this.butterfly.escaped,status:()=>this.windowOpen?'蝶を開いた窓へ誘導する':'窓を開ける必要があります（誘導は先でも可）',recover:()=>this.butterfly.reset(),reset:()=>{this.opening=false;this.offset=0;this.updatePanel();this.butterfly.reset();},recoveryLabel:'蝶を部屋の中へ戻す'},
    ];
  }
  private updatePanel(){this.panel.position.z=this.offset;this.panel.updateMatrixWorld(true);for(const part of this.panelColliders)part.collider.box.setFromObject(part.mesh);this.physics.refitRayIndex();}
  private nearWindow(player:PlayerState){return !this.windowOpen && player.grounded && !player.climbing && player.position.clone().add(new T.Vector3(0,player.height*.6,0)).distanceTo(this.handle)<.23;}
  hint(player:PlayerState,carrying:boolean){if(carrying)return '';if(this.push.canPush(player))return '菓子缶を押す（1回で少し動く）';if(this.nearWindow(player))return this.opening?'窓を開けている':'小窓を少し開ける';return '';}
  interact(player:PlayerState,carrying:boolean){if(carrying)return false;if(this.push.push(player))return true;if(this.nearWindow(player)){this.opening=true;return true;}return false;}
  interrupt(){this.push.interrupt();}
  update(dt:number,player:PlayerState){if(this.opening && !this.windowOpen){this.offset=Math.min(.04,this.offset+dt*.10);this.updatePanel();}this.push.update(dt);this.butterfly.update(dt,player);}
  snapshot(){return{tin:{position:this.push.mesh.position.toArray(),secured:this.push.secured,pushing:this.push.pushing,falling:this.push.falling},window:{open:this.windowOpen,offset:this.offset},butterfly:{position:this.butterfly.position.toArray(),escaped:this.butterfly.escaped}};}
}
