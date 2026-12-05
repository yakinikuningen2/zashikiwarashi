import{Objects,palette as P}from'../world/Objects';import type{CourseStage}from'./types';import{v,checkpoint,room,stool,cabinet,finish}from'./CourseBuilder';import{section}from'./GimmickCourseHelpers';
export function buildGimmickKitchen():CourseStage{
  const o=new Objects(),world=room(o,'台所横断',v(-2.45,.73,0));
  cabinet(o,-2.45,0,.65,.70,.73);cabinet(o,2.35,0,.70,.70,.93);
  const pad=(name:string,x:number,y:number,z:number,w=.42,d=.70)=>o.box(name,x,y-.055,z,w,.055,d,P.lightWood,true,.008,'wood');
  pad('帯の前の待ち台',-1.21,.73,0,.60);pad('昇降台の先の待ち台',.48,.93,0);pad('折り鶴の小皿台',.48,.93,-.50,.26,.24);
  o.chair(-2.25,.70,Math.PI);stool(o,-2.65,.70,.24,.30,.30);
  // The old kitchen remains recognizable behind the aerial utensils, separated from the course.
  cabinet(o,0,-1.9,4.7,.60,.72);o.cylinder(1.7,.72,-1.9,.13,.12,0x9d6950,.14,'鍋');o.cup(-1.7,.72,-1.9);o.box('台所の壁面',0,.8,-2.25,5.6,1.8,.1,P.plaster);
  const stage=finish(o,world,v(2.55,.93,-.10),[checkpoint('belt-exit',-1.21,.73,0,Math.PI/2),checkpoint('lift-exit',.48,.93,0,Math.PI/2)],[v(-2.45,.732,-.23),v(.48,.932,-.50),v(2.35,.932,.25)],{S:27,A:48,B:85},.20);
  stage.revision=2;stage.spawnYaw=Math.PI/2;stage.orderedCheckpoints=true;
  stage.mechanics={platforms:[
    {id:'調理台のベルト',kind:'conveyor',at:[-1.80,.73,0],size:[.60,.055,.40],velocity:[-.08,0,0],color:0xa19168},
    {id:'ゆっくり回る調理棒',kind:'spinner',at:[-1.80,.835,0],size:[.50,.04,.04],period:8},
    {id:'横に動くまな板',kind:'translate',at:[-.64,.73,0],size:[.34,.055,.55],travel:[0,0,.25],period:5.6},
    {id:'上下するまな板',kind:'translate',at:[-.08,.73,0],size:[.34,.055,.55],travel:[0,.20,0],period:5.6},
    {id:'回る皿の足場',kind:'rotate',at:[1.04,.93,0],size:[.38,.055,.30],period:8},
    {id:'滑る水切り台',kind:'ice',at:[1.58,.93,0],size:[.42,.055,.50],traction:.28},
  ],areas:[section(0,'帯とゆっくり回る棒',-1,'Cでしゃがんで棒を避けます。足元の帯は逆向きに動きます。'),section(1,'まな板の乗り継ぎ',0,'横と上下の動きを観察して跳び乗る。高くなったら次の調理台へ。'),section(2,'回転と滑る床',1,'回る足場の中央へ着地。青い床では止まりにくいため早めに向きを調整します。')]};return stage;
}
export function buildGimmickAttic():CourseStage{
  const o=new Objects(),world=room(o,'屋根裏の冒険',v(-2.40,.90,.65),true);
  const pad=(name:string,x:number,y:number,z:number,w=.44,d=.65)=>o.box(name,x,y-.065,z,w,.065,d,P.wood,true,.006,'wood');
  o.box('古い長持',-2.40,.01,.65,.60,.89,.60,0x8f6552,true,.018);pad('始まりの梁',-1.85,.90,.65,.52,.18);pad('振り子の先の箱',-1.27,.90,.65,.42);
  pad('崩落の先の箱',.34,.90,.65);pad('折り鶴の小箱',.34,.90,1.16,.28,.26);o.box('高い道具箱',1.47,.01,.65,.60,1.13,.55,0x8f6552,true,.015);
  pad('細い北向きの梁',1.47,1.14,-.10,.14,.96);pad('戸棚の頂上',1.47,1.14,-1.50,.52,.52);pad('上級者の細い抜け道',-.48,1.14,.10,1.72,.09);
  for(const x of [-2.75,2.75])o.box('屋根を支える柱',x,.01,0,.16,2.65,4.6,P.wood);
  for(const z of [-2.25,-1.15,0,1.15,2.25])o.box('屋根を支える大梁',0,2.55,z,5.7,.18,.16,P.darkWood);
  const stage=finish(o,world,v(1.47,1.14,-1.50),[checkpoint('attic-pendulum',-1.27,.90,.65,Math.PI/2),checkpoint('attic-phase',.34,.90,.65,Math.PI/2),checkpoint('attic-spring',1.47,1.14,.65)],[v(-2.40,.902,.40),v(.34,.902,1.16),v(-.48,1.142,.10)],{S:27,A:50,B:90},.20);
  stage.revision=2;stage.spawnYaw=Math.PI/2;stage.orderedCheckpoints=true;
  stage.mechanics={platforms:[
    {id:'梁を横切る振り子',kind:'pendulum',at:[-1.85,1.46,.65],size:[.022,.56,.022],period:5.6,angle:.85},
    {id:'崩れる古い板',kind:'collapse',at:[-.73,.90,.65],size:[.28,.055,.38],delay:1.45},
    {id:'消える古い板',kind:'phase',at:[-.22,.90,.65],size:[.30,.055,.40],period:5.6,onSeconds:4.3},
    {id:'屋根裏の跳ね台',kind:'spring',at:[.90,.90,.65],size:[.30,.055,.38],springSpeed:1.55},
    {id:'明滅する狭い梁',kind:'phase',at:[1.47,1.14,-.91],size:[.22,.055,.28],period:5.6,onSeconds:4.3},
    {id:'明滅する梁の振り子',kind:'pendulum',at:[1.47,1.70,-.91],size:[.022,.56,.022],period:5.6,angle:.85,pendulumAxis:'z'},
  ],areas:[section(0,'振り子を見て渡る',-1,'振り子が上へ振れたところを通ります。狭い梁では着地後の進み過ぎにも注意。'),section(1,'崩落と明滅',0,'足を止めすぎると板が崩れます。次の板が出ている間に連続して跳びます。'),section(2,'跳ね台で高所へ',1,'跳ねる台に着地したら、進行方向を保って高い箱へ。'),section(3,'消える梁と振り子',2,'足場の明滅と振り子の周期を同時に見極めます。')]};return stage;
}
