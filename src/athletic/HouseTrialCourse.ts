import * as T from 'three';
import{createHouse}from'../world/HouseStage';import{Objects,palette as P}from'../world/Objects';import{v,checkpoint,finish}from'./CourseBuilder';import{section}from'./GimmickCourseHelpers';import type{CourseStage}from'./types';import type{MechanicDefinition}from'./mechanics/CourseMechanics';
type Point=readonly[number,number,number];
/** Fresh house instance plus an independent aerial course; the normal house is never mutated. */
export function buildHouseTrial():CourseStage{
  const world=createHouse(),o=new Objects();world.npcs=[];world.inspectables=[];world.hidingSpots=[];world.spawn.set(-.65,.55,6.42);
  const pad=(name:string,x:number,y:number,z:number,w=.46,d=.55)=>o.box(name,x,y-.035,z,w,.035,d,0x708d84,true,.006);
  const beam=(name:string,points:readonly Point[],width=.16)=>{for(let i=1;i<points.length;i++){const a=points[i-1]!,b=points[i]!,dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz),count=Math.max(1,Math.ceil(Math.abs(b[1]-a[1])/.024));if(Math.abs(dx)>.001&&Math.abs(dz)>.001)throw Error('Use axis-aligned bridge bends');for(let j=0;j<count;j++){const t=(j+.5)/count,y=a[1]+(b[1]-a[1])*(j+1)/count;pad(name,a[0]+dx*t,y,a[2]+dz*t,Math.abs(dx)>.001?length/count+.004:width,Math.abs(dz)>.001?length/count+.004:width);}}};
  // 1: genkan elevator, then a high view of the familiar shoes and cabinet.
  pad('玄関・出発台',-.65,.55,6.42,.50,.50);pad('玄関・昇降台の出口',.48,1.60,6.42,.48,.55);
  beam('玄関上空の連絡梁',[[.48,1.60,6.42],[.48,1.60,5.30],[0,1.60,5.30],[0,1.60,4.90]],.18);pad('玄関の上の待合',0,1.60,4.90,.50,.60);
  // 2: low spinner plus crosswind on a narrow corridor beam.
  beam('廊下の風渡り',[[0,1.60,4.90],[0,1.60,3.25],[1.30,1.60,3.25]],.16);pad('台所・リレー前',1.30,1.60,3.25);
  // 3: crumbling board -> moving carrier with a mounted spinner -> rotating -> phase.
  pad('台所・昇降リレー前',4.15,1.60,3.25);
  // 4: coupled lifts rise towards the kitchen ceiling.
  pad('台所・高所の待合',4.15,2.12,1.60,.50,.50);
  // 5: use the existing kitchen doorway and central corridor to reach the bedroom.
  beam('台所の上段連絡路',[[4.15,2.12,1.60],[3.65,2.12,1.60],[3.65,2.12,3.25],[2.90,1.90,3.25],[0,1.90,3.25],[0,1.90,-.80],[1.30,1.90,-.80]],.16);pad('寝室・起動台の手前',1.30,1.90,-.80);
  // 6: player-activated curved transfer above the futon.
  pad('寝室・曲線運搬の出口',4.30,2.10,-.80);
  // 7: the return corridor includes a phase tile and pendulum working together.
  pad('寝室の上段帰り台',4.30,2.38,-.25,.40,.40);beam('寝室の上段帰り道',[[4.30,2.38,-.25],[1.20,2.38,-.25]],.14);beam('寝室の戸口へ戻る梁',[[1.20,1.90,-.80],[0,1.90,-.80],[0,1.90,-1.55]],.14);
  beam('脱衣所への上段道',[[0,1.90,-2.25],[0,1.90,-3.45],[1.30,1.90,-3.45]],.14);pad('脱衣所・揺り橋の前',1.30,1.90,-3.45);
  // 8: seesaw in crosswind through the existing open bath partition, then a hot floor.
  beam('脱衣所の曲がり道',[[1.30,1.90,-3.45],[2.40,1.90,-3.45],[2.40,1.90,-2.73],[2.58,1.90,-2.73]],.18);pad('浴室の戸口の待ち台',3.45,1.90,-2.73,.36,.40);pad('浴室・熱床の出口',4.65,1.90,-2.73,.50,.60);
  // 9: return just below the bath lintel. Crouching is necessary on this higher path.
  pad('浴室・空中よじ登り台',4.65,2.13,-3.30,.38,.36);
  beam('浴室の高い帰り道',[[4.65,2.13,-3.30],[3.50,2.13,-3.30],[3.50,2.13,-2.73],[2.40,2.13,-2.73],[2.40,2.13,-3.45],[0,2.13,-3.45],[0,2.13,-4.60],[0,2.03,-4.72],[0,2.03,-5.35]],.14);
  pad('トイレの戸口の待ち台',0,2.03,-5.35,.42,.32);pad('トイレ・連動板の先',0,2.03,-6.62,.45,.34);
  // A deliberately narrow alternative/return route around the linked plates.
  beam('トイレの細い脇道',[[0,2.03,-6.62],[.31,2.03,-6.62],[.31,2.03,-5.35],[0,2.03,-5.35]],.065);
  // 10: toilet doorway and washitsu doorway use the same recognizable house openings.
  beam('和室へ戻る細い梁',[[0,2.03,-5.35],[.24,2.03,-5.35],[.24,2.03,-2.70],[-1.25,2.03,-2.70]],.11);pad('和室・跳ね渡り前',-1.25,2.03,-2.70);
  // 11: icy floor + multiple low spinners, then spring/rotation/spring relay.
  pad('和室・跳ね台前の待合',-2.90,2.03,-2.70,.40,.44);pad('押し入れへの着地点',-4.82,2.03,-2.70,.30,.38);beam('押し入れ上段の梁',[[-4.82,2.03,-2.70],[-5.25,2.03,-2.70],[-5.25,2.03,-4.35]],.12);pad('押し入れ・高所の待合',-5.25,2.03,-4.35,.50,.50);
  // 12: a long curved carrier leaves the closet, then a different height in the hall.
  beam('押し入れの乗り場',[[-5.25,2.03,-4.35],[-5.25,2.03,-3.50]],.14);pad('和室・曲線運搬の乗り場',-5.25,2.03,-3.50,.36,.36);
  pad('和室・帰還の着地点',-1.37,1.60,-3.50,.40,.48);beam('居間へ向かう下段の梁',[[-1.37,1.60,-3.50],[-1.37,1.60,-2.70],[0,1.60,-2.70],[0,1.60,3.25],[-1.30,1.60,3.25]],.14);pad('居間・最後の待合',-1.30,1.60,3.25);
  // 13: full combination above the low table and sofa, finishing near the ceiling.
  pad('押し入れの奥の小棚',-5.70,2.03,-4.60,.18,.25);pad('居間・終着台',-5.42,2.35,1.90,.44,.44);
  for(const z of [1.72,2.08])o.box('試練の終着の柱',-5.56,2.35,z,.035,.25,.035,P.red,true,.004);o.box('試練の終着の笠木',-5.56,2.58,1.90,.06,.035,.44,P.red,true,.004);
  // A compact shortcut: precision air-climbs in the bedroom save the carrier's wait.
  pad('寝室の細い抜け道 一',1.94,2.14,-1.20,.14,.15);pad('寝室の細い抜け道 二',2.45,2.38,-1.20,.14,.15);beam('寝室の上段抜け道',[[2.45,2.38,-1.20],[4.30,2.38,-1.20],[4.30,2.10,-.80]],.075);
  const platforms:MechanicDefinition[]=[
    {id:'玄関の長い昇降台',kind:'translate',at:[-.10,.55,6.42],size:[.30,.055,.38],travel:[0,1.05,0],period:6},
    {id:'廊下の低い回転棒',kind:'spinner',at:[0,1.705,3.85],size:[.52,.04,.04],period:3.4},
    {id:'台所の崩れる踏板',kind:'collapse',at:[1.90,1.60,3.25],size:[.28,.055,.34],delay:.95},
    {id:'台所の連動運搬板',kind:'translate',at:[2.44,1.60,3.25],size:[.28,.055,.38],travel:[0,0,.15],period:2.4},
    {id:'運搬板の回転棒',kind:'spinner',at:[2.44,1.705,3.25],size:[.46,.04,.04],follow:'台所の連動運搬板',period:3},
    {id:'台所の回転床',kind:'rotate',at:[3.00,1.60,3.25],size:[.30,.055,.28],period:3.4},
    {id:'台所の消える踏板',kind:'phase',at:[3.55,1.60,3.25],size:[.28,.055,.34],period:4.2,onSeconds:3.0},
    {id:'台所の昇降台 一',kind:'translate',at:[4.15,1.60,2.70],size:[.34,.055,.28],travel:[0,.22,0],period:4.4},
    {id:'台所の昇降台 二',kind:'translate',at:[4.15,1.82,2.15],size:[.30,.055,.28],travel:[0,.30,0],period:4.4,offset:2.2},
    {id:'廊下の開閉壁',kind:'gate',at:[0,2.24,1.90],size:[.60,.34,.035],travel:[0,.50,0],period:3.6},
    {id:'寝室の起動式曲線運搬台',kind:'orbit',at:[1.95,1.90,-.80],size:[.30,.055,.34],travel:[1.80,.20,.45],period:5.6,activation:'standing'},
    {id:'帰り廊下の明滅床',kind:'phase',at:[0,1.90,-1.90],size:[.16,.055,.38],period:3.8,onSeconds:2.6},
    {id:'帰り廊下の振り子',kind:'pendulum',at:[0,2.46,-1.90],size:[.022,.56,.022],period:3.8,pendulumAxis:'z',angle:.85},
    {id:'浴室入口のシーソー',kind:'seesaw',at:[2.90,1.90,-2.73],size:[.50,.055,.24],angle:.16},
    {id:'浴室の熱くなる床',kind:'danger',at:[3.98,1.90,-2.73],size:[.60,.055,.28],period:3.8,onSeconds:1.2},
    {id:'トイレの連動板 左',kind:'translate',at:[-.18,2.03,-5.75],size:[.20,.055,.28],travel:[.18,0,0],period:2.4},
    {id:'トイレの連動板 右',kind:'translate',at:[.18,2.03,-6.12],size:[.20,.055,.28],travel:[-.18,0,0],period:2.4},
    {id:'和室の氷の道',kind:'ice',at:[-2.05,2.03,-2.70],size:[1.15,.055,.24],traction:.13},
    {id:'氷の回転棒 一',kind:'spinner',at:[-1.80,2.135,-2.70],size:[.48,.04,.04],period:2.8},
    {id:'氷の回転棒 二',kind:'spinner',at:[-2.35,2.135,-2.70],size:[.48,.04,.04],period:3.2},
    {id:'和室の跳ね台 一',kind:'spring',at:[-3.45,2.03,-2.70],size:[.26,.055,.28],springSpeed:1.40},
    {id:'跳ね渡りの回転板',kind:'rotate',at:[-3.83,2.18,-2.70],size:[.30,.055,.28],period:3.2},
    {id:'和室の跳ね台 二',kind:'spring',at:[-4.32,2.18,-2.70],size:[.26,.055,.28],springSpeed:1.35},
    {id:'押し入れの曲線運搬台',kind:'orbit',at:[-4.70,2.03,-3.50],size:[.28,.055,.32],travel:[2.80,-.43,.80],period:6.2,activation:'standing',oneSidedArc:true},
    {id:'居間の斜め移動板',kind:'translate',at:[-1.90,1.60,3.25],size:[.24,.055,.28],travel:[-.18,.12,-.20],period:2.8},
    {id:'居間の最終崩落板',kind:'collapse',at:[-2.55,1.75,3.05],size:[.24,.055,.28],delay:.80},
    {id:'居間の最終明滅板',kind:'phase',at:[-3.10,1.75,3.05],size:[.28,.055,.26],period:3.4,onSeconds:2.4,offset:1.5},
    {id:'居間の曲線上昇台',kind:'orbit',at:[-3.65,1.75,3.05],size:[.26,.055,.28],travel:[-.80,.35,-.12],zDrift:-.75,period:4.4,activation:'standing'},
    {id:'居間の上昇台の回転棒',kind:'spinner',at:[-3.65,1.855,3.05],size:[.44,.04,.04],follow:'居間の曲線上昇台',period:4.4,offset:1.1},
    {id:'ソファ上の回転板',kind:'rotate',at:[-4.95,2.10,2.30],size:[.24,.055,.24],period:2.8},
    {id:'最後の跳ね台',kind:'spring',at:[-5.42,2.10,2.30],size:[.24,.055,.28],springSpeed:1.65},
  ];
  const cps=[checkpoint('house-entry',0,1.60,4.90),checkpoint('house-kitchen',1.30,1.60,3.25,Math.PI/2),checkpoint('house-lifts',4.15,1.60,3.25),checkpoint('house-upper-kitchen',4.15,2.12,1.60,-Math.PI/2),checkpoint('house-bedroom',1.30,1.90,-.80,Math.PI/2),checkpoint('house-orbit',4.30,2.10,-.80,-Math.PI/2),checkpoint('house-dressing',1.30,1.90,-3.45,Math.PI/2),checkpoint('house-bath',4.65,1.90,-2.73),checkpoint('house-toilet',0,2.03,-6.62,0),checkpoint('house-tatami',-1.25,2.03,-2.70,-Math.PI/2),checkpoint('house-closet',-5.25,2.03,-4.35,0),checkpoint('house-living',-1.30,1.60,3.25,-Math.PI/2)];
  const added=finish(o,{...world,group:o.group,colliders:o.colliders},v(-5.42,2.35,1.90),cps,[v(2.45,2.382,-1.20),v(.31,2.032,-6.30),v(-5.70,2.032,-4.60)],{S:220,A:360,B:540},.25);world.group.add(o.group);world.colliders.push(...o.colliders);added.world=world;added.spawnYaw=Math.PI/2;added.orderedCheckpoints=true;added.camera={distance:.70,pitch:.28};
  added.mechanics={platforms,winds:[{bounds:new T.Box3(v(-.32,1.45,3.45),v(.32,1.85,4.50)),velocity:v(.045,0,0)},{bounds:new T.Box3(v(2.55,1.65,-3.10),v(3.25,2.15,-2.35)),velocity:v(0,0,.07)}],areas:[
    section(0,'玄関・昇降の始まり',-1,'大きな昇降台に跳び乗り、下駄箱の上を越える高さへ。'),section(1,'廊下・風と回転棒',0,'低い棒はCでしゃがむ。横風を打ち消しながら細い梁を渡ります。'),section(2,'台所・連動リレー',1,'崩れる板から移動板へ。空中でCを押して回転棒の下へ着地できます。'),section(3,'台所・天井への昇降',2,'逆の位相で動く昇降台を乗り継ぎます。高くなるのを待って次の足場へ。'),section(4,'廊下・開閉する壁',3,'家の元の戸口を通ります。閉じる壁の前では余裕を持って待ちます。'),section(5,'寝室・起動する曲線運搬',4,'乗ると曲線移動が始まります。布団の上を回り、奥の着地点へ。'),section(6,'廊下・明滅と振り子',5,'明滅と振り子を合わせて渡ります。上の梁が低い場所はCでしゃがみます。'),section(7,'脱衣所と浴室・風と重量',6,'シーソーと横風を同時に調整。次の待ち台で姿勢を整え、奥の床へ跳び移ります。'),section(8,'浴室からトイレ・上段帰還',7,'Rで上段へ。浴室はCで鴨居の下へ。廊下の鴨居はRで上を越え、小さな連動板を渡ります。'),section(9,'廊下から和室・細い帰り道',8,'低い戸口をしゃがんで抜け、細い梁の端で向きを変えます。'),section(10,'和室と押し入れ・跳ね渡り',9,'氷の上の棒を避け、跳ね台・回転板・跳ね台を連続して乗り継ぎます。'),section(11,'押し入れから居間・曲線帰還',10,'曲線運搬台で和室を横断。廊下を今度は低い梁から通って居間へ。'),section(12,'居間・家全体の終着試練',11,'斜め移動、崩落、明滅、曲線上昇と回転棒。最後の跳ね台から鳥居へ。')
  ]};return added;
}
