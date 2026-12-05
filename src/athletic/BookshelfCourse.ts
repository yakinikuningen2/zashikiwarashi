import{Objects}from'../world/Objects';import type{CourseStage}from'./types';import{v,checkpoint,room,stool,shelf,finish}from'./CourseBuilder';import{section}from'./GimmickCourseHelpers';
export function buildBookshelf():CourseStage{
  const o=new Objects(),world=room(o,'本棚の頂上',v(-1.61,.01,1.10));
  o.cushion(-1.61,.65,0x8c6250,.01);o.book(-1.61,.01,.20,0x687568,.28,.22);o.book(-1.61,.069,.20,0xa55d4e,.28,.22);
  stool(o,-1.61,-.15,.28);o.chair(-1.61,-.65);o.table(-.70,-.95,1.20,.75,.73);
  o.cup(-.80,.73,-1.17);o.book(-.65,.73,-1.15,0x53716c);
  for(let i=0;i<4;i++)shelf(o,.15+i*.50,-.95,.42,.55,.95+i*.24);
  shelf(o,2.58,-.95,.50,.70,1.67);o.plant(-2.45,-1.70,0,.7);o.cushion(.4,1.55,0x536f6b,.01);
  const stage=finish(o,world,v(2.58,1.67,-.95),[checkpoint('desk',-.98,.73,-.90,Math.PI/2),checkpoint('upper-shelf',1.65,1.67,-.95,Math.PI/2)],[v(-2.12,.012,.65),v(-1.61,.895,-.84),v(1.15,1.432,-1.13)],{S:22,A:40,B:75},-.18);
  stage.revision=2;stage.orderedCheckpoints=true;stage.mechanics={platforms:[{id:'ゆっくり動く本の足場',kind:'translate',at:[2.09,1.67,-.95],size:[.32,.055,.70],travel:[.10,0,0],period:6.5}],areas:[section(0,'本と家具の段差',-1,'Spaceでジャンプ、R・右クリックでよじ登る。床に降りて探索し直すこともできます。'),section(1,'本棚を登る',0,'足場の端で向きを変えて、次の棚へ登ります。'),section(2,'はじめての動く足場',1,'広い足場で動きを観察。乗ると一緒に運ばれ、跳ぶと足場から離れます。')]};return stage;
}
