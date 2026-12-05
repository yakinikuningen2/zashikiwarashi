import * as T from 'three';import{Objects,palette as P}from'../world/Objects';import type{StageData}from'../core/types';import type{CourseStage,CourseCheckpoint}from'./types';
export const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
export const checkpoint=(id:string,x:number,y:number,z:number,yaw=Math.PI):CourseCheckpoint=>({id,position:v(x,y,z),yaw,zone:new T.Box3(v(x-.12,y-.012,z-.12),v(x+.12,y+.12,z+.12))});
export function room(o:Objects,title:string,spawn:T.Vector3,attic=false):StageData{
  o.box('床の基礎',0,-.16,0,6.0,.16,5.0,P.darkWood);o.box('床面',0,0,0,6,.01,5,P.lightWood,true,0,'wood');
  for(const x of [-3.08,3.08])o.box('壁・部屋',x,0,0,.16,3.0,5.15,P.plaster);
  for(const z of [-2.58,2.58])o.box('壁・部屋',0,0,z,6.3,3.0,.16,P.plaster);
  for(const z of [-2.49,2.49])o.box('巾木',0,.01,z,6,.08,.035,P.darkWood);
  if(!attic){o.shoji(-2.98,.15,2.0,true);o.box('柱',-2.85,0,-2.25,.13,2.7,.13,P.wood);o.plant(2.65,1.85,0,.8);}
  return{group:o.group,colliders:o.colliders,spawn,rooms:[{id:'course',name:title,bounds:new T.Box3(v(-3,-.2,-2.5),v(3,3,2.5)),subtitle:''}],hidingSpots:[],inspectables:[],npcs:[]};
}
export function stool(o:Objects,x:number,z:number,top:number,w=.32,d=.30){o.box('踏み台の座面',x,top-.035,z,w,.035,d,P.lightWood,true,.012);for(const a of [-1,1])for(const b of [-1,1])o.box('踏み台の脚',x+a*(w/2-.035),.01,z+b*(d/2-.035),.04,top-.045,.04,P.wood,true,.004);}
export function shelf(o:Objects,x:number,z:number,w:number,d:number,top:number){
  o.box('本棚の天板',x,top-.035,z,w,.035,d,P.wood,true,.009);
  for(const a of [-1,1])o.box('本棚の側板',x+a*(w/2-.016),.01,z,.032,top-.045,d,P.wood);
  o.box('本棚の背板',x,.01,z-d/2+.012,w,top-.045,.024,P.darkWood);
  for(let y=.05;y<top-.14;y+=.28){o.box('本棚の棚板',x,y,z,w-.05,.022,d-.03,P.lightWood);for(let i=0;i<3;i++){
    const book=o.box('棚に収めた本',x-w*.27+i*w*.24,y+.022,z+.015,w*.17,.19,d*.58,[0x687568,0xa55d4e,0xb79c65][i]!);if(i===1)book.rotation.z=.035;
  }}
}
export function chairFacing(o:Objects,x:number,z:number,angle:number){const count=o.group.children.length;o.chair(0,0);const parts=o.group.children.slice(count),pivot=new T.Group();pivot.position.set(x,0,z);pivot.rotation.y=angle;o.group.add(pivot);pivot.add(...parts);}
export function cabinet(o:Objects,x:number,z:number,w:number,d:number,top:number){
  o.box('収納の天板',x,top-.045,z,w,.045,d,0xd5d0ba,true,.012);o.box('収納の台輪',x,.01,z,w-.07,.06,d-.06,P.darkWood);
  o.box('収納の本体',x,.07,z,w-.025,top-.115,d-.025,0x7a897b,true,.01);
  const n=Math.max(1,Math.round(w/.5));for(let i=0;i<n;i++){const bx=x-w/2+(i+.5)*w/n;o.box('収納の扉',bx,.09,z+d/2+.007,w/n-.02,top-.16,.018,0x8a968b,true,.005);o.box('収納の取っ手',bx+.10,top-.19,z+d/2+.025,.10,.015,.025,P.darkWood,true,.004);}
}
export function finish(o:Objects,world:StageData,goal:T.Vector3,cps:CourseCheckpoint[],collectibles:T.Vector3[],rankTimes:CourseStage['rankTimes'],fallY:number):CourseStage{
  o.optimize();return{world,revision:1,spawnYaw:Math.PI,goalPosition:goal,goal:new T.Box3(goal.clone().add(v(-.13,-.012,-.13)),goal.clone().add(v(.13,.12,.13))),checkpoints:cps,collectibles:collectibles.map((position,i)=>({id:`crane-${i+1}`,position})),rankTimes,fallY,stealthEnabled:false};
}
