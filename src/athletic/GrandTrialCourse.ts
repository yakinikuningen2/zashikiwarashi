import{section}from'./GimmickCourseHelpers';
﻿import * as T from 'three';
import{Objects,palette as P}from'../world/Objects';import{v,checkpoint,finish}from'./CourseBuilder';import type{StageData}from'../core/types';import type{CourseStage}from'./types';import type{MechanicDefinition}from'./mechanics/CourseMechanics';
/** A floating nine-part final trial. Units and common character actions remain unchanged. */
export function buildGrandTrial():CourseStage{
  const o=new Objects(),world:StageData={group:o.group,colliders:o.colliders,spawn:v(0,.60,0),rooms:[],hidingSpots:[],inspectables:[],npcs:[]};
  const slab=(name:string,x:number,top:number,z:number,w:number,d:number,color=0x8c7462,h=.065)=>o.box(name,x,top-h,z,w,h,d,color,true,.008,'wood');
  slab('出発の浮き畳',0,.60,0,.65,.70,0x7c896d);slab('跳び石 一',.65,.60,0,.26,.32);slab('跳び石 二',1.11,.65,-.10,.24,.28);slab('跳び石 三',1.57,.60,.08,.24,.26);
  slab('折り鶴の小島',1.11,.65,-.48,.25,.24,0x927858);
  slab('壱・待合の足場',2.10,.60,0,.42,.65,0x7c896d);
  slab('弐・待合の足場',3.67,.88,0,.42,.65,0x7c896d);
  slab('回転棒の細い梁',4.27,.88,0,.82,.16,0x967e64);
  slab('参・待合の足場',5.75,.88,0,.42,.65,0x7c896d);slab('折り鶴の小島',5.75,.88,-.52,.22,.24,0x927858);
  slab('上級者の細い抜け道',6.945,1.14,-.55,2.35,.065,0x9b8966,.045);
  slab('四・待合の足場',8.15,.88,0,.44,.70,0x7c896d);
  slab('上昇の踏み石 一',8.60,1.10,0,.30,.35);slab('上昇の踏み石 二',8.95,1.36,0,.26,.30);slab('上昇の踏み石 三',9.30,1.68,-.12,.26,.30);
  slab('五・待合の足場',10.23,1.92,-.12,.60,.46,0x7c896d);
  slab('六・待合の足場',13.12,1.92,-.12,.56,.65,0x7c896d);
  slab('風を渡る細い梁',13.68,1.92,-.12,.60,.09,0x9b8966);slab('開閉壁の手前',14.83,1.92,-.12,.38,.44,0x7c896d);slab('開閉壁の通路',15.24,1.92,-.12,.92,.32);slab('七・待合の足場',15.92,2.15,-.12,.46,.60,0x7c896d);
  slab('昇降台の先の小島',17.56,2.60,-.12,.30,.40);slab('八・待合の足場',19.03,2.75,-.12,.42,.55,0x7c896d);slab('終着の浮き畳',22.0,2.75,-.12,.70,.65,0x7c896d);
  for(const z of [-.39,.15])o.box('鳥居の柱',22.18,2.75,z,.045,.44,.045,P.red,true,.006);o.box('鳥居の笠木',22.18,3.16,-.12,.085,.045,.70,P.red,true,.008);
  // Deliberate gaps, a separate shortcut above the crumbling route, and three optional cranes.
  const platforms:MechanicDefinition[]=[
    {id:'横に渡る足場',kind:'translate',at:[2.65,.60,0],size:[.28,.055,.42],travel:[0,0,.42],period:4.2},
    {id:'動く足場の回転棒',kind:'spinner',at:[2.65,.705,0],size:[.48,.04,.04],period:4.2,offset:1.05,follow:'横に渡る足場'},
    {id:'昇降する足場',kind:'translate',at:[3.16,.60,0],size:[.28,.055,.42],travel:[0,.28,0],period:4.2},
    {id:'しゃがんで避ける回転棒',kind:'spinner',at:[4.20,.985,0],size:[.72,.04,.04],period:5},
    {id:'回る足場',kind:'rotate',at:[4.98,.88,0],size:[.32,.055,.20],period:7},
    {id:'振り子の消える梁',kind:'phase',at:[5.43,.88,0],size:[.34,.055,.12],period:4,onSeconds:3.2},
    {id:'振り子',kind:'pendulum',at:[5.40,1.50,0],size:[.022,.56,.022],angle:.85,period:4},
    {id:'崩れる足場 一',kind:'collapse',at:[6.27,.88,0],size:[.25,.055,.32],delay:.95},
    {id:'崩落から飛び移る移動板',kind:'translate',at:[6.72,.88,.04],size:[.25,.055,.32],travel:[0,0,.10],period:2.8},
    {id:'消える足場 一',kind:'phase',at:[7.17,.88,0],size:[.26,.055,.32],period:4.6,onSeconds:3.35},
    {id:'崩れる足場 三',kind:'collapse',at:[7.62,.88,-.08],size:[.26,.055,.32],delay:.95},
    {id:'跳ねる踏み台',kind:'spring',at:[9.68,1.68,-.12],size:[.24,.055,.32]},
    {id:'逆向きの帯',kind:'conveyor',at:[10.90,1.92,-.12],size:[.74,.055,.18],velocity:[-.16,0,0],color:0x9a8b66},
    {id:'傾く足場',kind:'tilt',at:[11.55,1.92,-.12],size:[.30,.06,.35],period:4.2,angle:.14},
    {id:'動く氷の足場',kind:'translate',at:[12.05,1.92,-.12],size:[.30,.06,.38],travel:[0,0,.22],period:3.6,color:0x9bbdc4,traction:.13},
    {id:'消える足場 二',kind:'phase',at:[12.53,1.92,-.12],size:[.26,.055,.38],period:4.6,onSeconds:3.35,offset:1.2},
    {id:'高所のシーソー',kind:'seesaw',at:[14.28,1.92,-.12],size:[.32,.055,.24],angle:.22},
    {id:'高所の開閉壁',kind:'gate',at:[15.08,2.28,-.12],size:[.035,.36,.42],travel:[0,.55,0],period:3.2},
    {id:'上段昇降台 一',kind:'translate',at:[16.50,2.15,-.12],size:[.28,.055,.32],travel:[0,.20,0],period:3.2},
    {id:'上段昇降台 二',kind:'translate',at:[17.03,2.35,-.12],size:[.28,.055,.30],travel:[0,.25,0],period:3.2,offset:1.6},
    {id:'回転床へ跳ねる台',kind:'spring',at:[18.05,2.60,-.12],size:[.26,.055,.30],springSpeed:1.35},
    {id:'跳ね台の先の回転床',kind:'rotate',at:[18.51,2.75,-.12],size:[.30,.055,.30],period:3},
    {id:'最終崩落板',kind:'collapse',at:[19.58,2.75,-.12],size:[.24,.055,.28],delay:.80},
    {id:'動いて回る最終板',kind:'rotate',at:[20.10,2.75,-.12],size:[.30,.055,.30],travel:[0,0,.14],period:3.4},
    {id:'最終の明滅板',kind:'phase',at:[20.62,2.75,-.12],size:[.30,.055,.28],period:3.4,onSeconds:2.4,offset:1.4},
    {id:'熱を帯びる氷の床',kind:'danger',at:[21.20,2.75,-.12],size:[.50,.055,.26],traction:.12,period:5,onSeconds:1.2},
    {id:'氷の床の回転棒',kind:'spinner',at:[21.20,2.855,-.12],size:[.46,.04,.04],period:3.2,offset:.8},
  ];
  // An icy surface modifier can be combined with any translating or rotating platform.
  const areas=[section(0,'連続ジャンプ',-1,'端で助走し、Spaceで跳ぶ。空中でもR・右クリックでよじ登れます。'),section(1,'動く足場と回転棒',0,'跳んだ後、空中でCを押して低く着地。動く足場に乗りながら棒を避けます。'),section(2,'明滅と振り子',1,'しゃがんで回転棒を避け、明滅と振り子の周期を同時に見極めます。'),section(3,'崩落から移動板へ',2,'止まり過ぎると板が崩れます。次の移動板を見て連続して跳びます。'),section(4,'上昇の試練',3,'空中からもよじ登れます。跳ね台では進行方向を保ちます。'),section(5,'風の回廊',4,'逆向きの帯・傾き・横風・滑る床・消える足場を連続して越えます。'),section(6,'風・重量・開閉',5,'細い梁では風に逆らって調整。シーソーを越え、壁が上がるのを待ちます。'),section(7,'昇降リレー',6,'上下する足場を乗り継いで高所へ。跳ね台から回る床へ着地します。'),section(8,'最後の複合跳躍',7,'移動・回転・消失を見ながら跳ぶ。氷の床が青くなったら棒を避けて鳥居へ。')];
  for(let i=0;i<3;i++){const x=11.6+i*.37;const post=o.cylinder(x,1.72,.53,.008,.20,0xb79c65,.008,'風向きの旗竿');post.userData.visionOccluder=false;const flag=o.box('横風を示す布',x,1.86,.61,.08,.035,.14,0xe8dbb7,false);flag.rotation.x=.15;}
  const stage=finish(o,world,v(22.0,2.75,-.12),[checkpoint('trial-jumps',2.10,.60,0,Math.PI/2),checkpoint('trial-moving',3.67,.88,0,Math.PI/2),checkpoint('trial-obstacles',5.75,.88,0,Math.PI/2),checkpoint('trial-collapse',8.15,.88,0,Math.PI/2),checkpoint('trial-ascent',10.23,1.92,-.12,Math.PI/2),checkpoint('trial-wind',13.12,1.92,-.12,Math.PI/2),checkpoint('trial-weight',15.92,2.15,-.12,Math.PI/2),checkpoint('trial-lift',19.03,2.75,-.12,Math.PI/2)],[v(1.11,.652,-.48),v(5.75,.882,-.52),v(7.80,1.142,-.55)],{S:100,A:170,B:270},.20);
  stage.revision=2;stage.orderedCheckpoints=true;stage.spawnYaw=Math.PI/2;stage.mechanics={platforms,winds:[{bounds:new T.Box3(v(11.3,1.5,-.65),v(12.75,2.65,.65)),velocity:v(0,0,.10)},{bounds:new T.Box3(v(13.4,1.6,-.6),v(14.05,2.7,.5)),velocity:v(0,0,.10)}],areas};return stage;
}
