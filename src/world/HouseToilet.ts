import * as T from 'three';
import {Objects,palette as P} from './Objects';
import {revolvedBoxes} from '../physics/RevolvedCollider';
/** An enclosed toilet at the end of the hall. The outward-opening door stays clear of the central path. */
export function addHouseToilet(o:Objects){
  const ceramic=0xd0d3c1,seat=0xd9dccb;
  o.box('トイレの基礎',0,-.18,-6.0,1.72,.18,2.16,P.darkWood);
  o.box('トイレの床',0,0,-5.99,1.4,.010,1.86,0xc4b89b);
  for(let ix=0;ix<4;ix++)for(let iz=0;iz<6;iz++)o.box('トイレの床タイル',-.7+(ix+.5)*.35,.001,-6.92+(iz+.5)*(1.86/6),.348,.009,1.86/6-.002,(ix+iz)%2?0xc4b89b:0xd5d0ba);
  for(const x of [-.78,.78]){
    o.box('壁・トイレの側壁',x,-.18,-6.04,.16,2.88,2.08,P.plaster);
    o.box('トイレの側巾木',x,.01,-6.04,.175,.075,2.08,P.darkWood);
  }
  o.box('壁・トイレの奥壁',0,-.18,-7.0,1.72,2.88,.16,P.plaster);
  o.box('トイレの奥巾木',0,.01,-7.0,1.72,.075,.175,P.darkWood);
  o.box('トイレの天井',0,2.70,-6.0,1.72,.10,2.16,P.plaster);
  for(const x of [-.43,.43])o.box('トイレの戸枠',x,0,-5.08,.055,2.16,.18,P.wood);
  o.box('トイレの鴨居',0,2.10,-5.08,.92,.08,.18,P.wood);
  o.box('トイレの敷居',0,0,-5.08,.86,.014,.18,P.darkWood);
  // The leaf and both handles rotate around the jamb, rather than floating beside a wall.
  const door=new T.Group();door.position.set(-.4025,0,-4.98);door.rotation.y=-Math.PI/2;o.group.add(door);
  door.add(o.box('開けたトイレの扉',.40,.014,0,.80,2.08,.035,P.lightWood,true,.004));
  for(const side of [-1,1])door.add(o.box('トイレの戸の取っ手',.72,.88,side*.032,.026,.17,.018,P.darkWood,true,.005));
  for(const y of [.42,1.65])o.cylinder(-.414,y,-4.985,.012,.10,0xb0b9ad,.012,'トイレの蝶番');
  o.cylinder(0,2.63,-5.75,.12,.045,P.paper,.12,'トイレの照明');
  // A continuous ceramic profile makes the bowl hollow and rounded, with a separate seat ring.
  const solid=(name:string,geometry:T.BufferGeometry,position:T.Vector3,color:number,volumes?:readonly T.Box3[])=>{
    const mesh=new T.Mesh(geometry,o.material(color));mesh.name=name;mesh.position.copy(position);mesh.castShadow=true;mesh.receiveShadow=true;o.group.add(mesh);mesh.updateMatrixWorld(true);
    for(const box of volumes??[new T.Box3().setFromObject(mesh)])o.colliders.push({id:name,box,camera:true,occluder:true,climbable:true,shape:mesh});
  };
  const profile=[[0,.0],[.09,.0],[.11,.02],[.10,.12],[.15,.21],[.20,.29],[.215,.35],[.21,.38],[.18,.385],[.16,.35],[.13,.26],[.08,.24],[0,.24]].map(([x,y])=>new T.Vector2(x!,y!));
  const bowl=new T.LatheGeometry(profile,48);bowl.scale(.85,1,1.18);solid('トイレの便器',bowl,new T.Vector3(0,.01,-6.43),ceramic,revolvedBoxes(profile,new T.Vector3(0,.01,-6.43),.85,1.18));
  const ring=new T.TorusGeometry(.193,.016,10,48);ring.rotateX(Math.PI/2);ring.scale(.85,1,1.18);const seatProfile=Array.from({length:10},(_,i)=>new T.Vector2(.193+.016*Math.cos(i*Math.PI/5),.016*Math.sin(i*Math.PI/5)));
  solid('トイレの便座',ring,new T.Vector3(0,.408,-6.43),seat,revolvedBoxes(seatProfile,new T.Vector3(0,.408,-6.43),.85,1.18));
  o.cylinder(0,.251,-6.43,.075,.003,0x7d9191,.075,'便器の水面');
  o.cylinder(0,.01,-6.73,.070,.29,ceramic,.075,'便器の背面支持');
  o.box('トイレのタンク',0,.28,-6.73,.38,.43,.21,ceramic,true,.045);
  o.box('トイレのタンクのふた',0,.71,-6.73,.40,.035,.23,seat,true,.025);
  o.cylinder(0,.745,-6.78,.012,.075,0xb0b9ad,.012,'トイレの手洗い蛇口');
  const spout=o.cylinder(0,.795,-6.75,.012,.065,0xb0b9ad,.012,'トイレの蛇口の先');spout.rotation.x=Math.PI/2;
  o.box('トイレのレバー',.205,.60,-6.71,.035,.030,.08,0xb0b9ad,true,.008);
  o.box('トイレの紙のホルダー',.682,.49,-6.15,.025,.13,.15,P.lightWood,true,.006);
  // The right wall's normal is X: the spindle runs along Z, with the sheet facing into the room.
  for(const z of [-6.22,-6.08])o.box('トイレの紙の支持腕',.61,.535,z,.14,.025,.015,P.lightWood,true,.004);
  const spindle=o.cylinder(.60,.48,-6.15,.009,.14,P.wood,.009,'トイレの紙の軸');spindle.rotation.x=Math.PI/2;
  const paper=o.cylinder(.60,.50,-6.15,.055,.10,P.paper,.055,'トイレットペーパー');paper.rotation.x=Math.PI/2;
  o.box('トイレットペーパーの先',.5445,.36,-6.15,.003,.19,.088,P.paper);
  o.box('トイレのタオル掛け',-.655,.91,-5.87,.045,.024,.24,P.wood,true,.006);
  o.box('トイレのタオル',-.626,.67,-5.87,.018,.24,.18,0x98a396,true,.005);
  o.box('トイレの採光窓の枠',0,1.48,-6.907,.66,.48,.025,P.wood);
  o.box('トイレのすりガラス',0,1.515,-6.89,.59,.41,.012,0xb7c6b9);
}
