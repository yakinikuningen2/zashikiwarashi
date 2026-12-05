import * as T from 'three';import{Objects,palette as P}from'../world/Objects';import type{StageData}from'../core/types';import type{CourseStage}from'./types';import{v,checkpoint,finish}from'./CourseBuilder';import{section}from'./GimmickCourseHelpers';
export function buildGarden():CourseStage{
  const o=new Objects(),world:StageData={group:o.group,colliders:o.colliders,spawn:v(-2.55,.20,.10),rooms:[{id:'garden',name:'庭の大冒険',bounds:new T.Box3(v(-3,-.3,-2.5),v(3,3,2.5)),subtitle:''}],npcs:[],inspectables:[],hidingSpots:[]};
  o.box('庭の地盤',0,-.24,0,6,.06,5,0x756a50);o.box('庭の土',-1.925,-.18,0,2.15,.19,5,0x87925c);o.box('庭の土',1.975,-.18,0,2.05,.19,5,0x87925c);o.box('池の底',.05,-.19,0,1.80,.03,5,0x687568);o.box('庭の水面',.05,-.035,0,1.80,.004,5,0x7d9191,false);
  for(const x of [-3.08,3.08])o.box('壁・庭の塀',x,-.24,0,.16,1.65,5.18,P.plaster);for(const z of [-2.58,2.58])o.box('壁・庭の塀',0,-.24,z,6.32,1.65,.16,P.plaster);
  o.box('縁側',-2.55,.01,.10,.62,.19,.70,P.wood,true,.01);o.cylinder(-1.95,.01,.10,.13,.30,0x9b7154,.17,'植木鉢');o.cylinder(-1.95,.31,.10,.15,.01,0x514333,.15,'植木鉢の土');o.cylinder(-1.9,.32,-.02,.008,.13,0x536d44,.008,'花の茎');o.sphere(-1.9,.46,-.02,.025,0xc29a5a);
  o.cylinder(-1.42,-.16,.10,.18,.28,0x8a968b,.20,'岸の飛び石');o.cylinder(.02,-.16,-.42,.14,.34,0x8a968b,.15,'折り鶴の飛び石');o.cylinder(2.65,-.16,-.95,.22,.41,0x8a968b,.25,'庭石');
  const pad=(name:string,x:number,y:number,z:number,w:number,d:number)=>o.box(name,x,y-.055,z,w,.055,d,P.lightWood,true,.008,'wood');
  pad('対岸の待ち台',1.24,.18,.10,.50,.65);pad('門の通路',1.70,.18,.10,.68,.40);o.box('庭仕事の高い木箱',2.35,.01,.10,.40,.42,.50,P.wood,true,.012);
  pad('上昇の枝 一',2.35,.67,-.40,.28,.30);pad('上昇の枝 二',1.85,.93,-.40,.34,.32);pad('上昇の枝 三',1.85,1.19,-.88,.30,.30);o.box('餌台の柱',1.85,.01,-1.46,.10,1.125,.10,P.wood);pad('餌台の天板',1.85,1.19,-1.46,.50,.50);
  o.cylinder(2.55,.01,-.45,.115,1.65,P.darkWood,.085,'庭木の幹');for(const [x,z]of [[2.55,-.45],[2.65,-.75]] as const)o.sphere(x,1.85,z,.35,0x687d4e,new T.Vector3(1,.75,1),'庭木の葉');
  for(const x of [-.55,.25,.82]){o.cylinder(x,.20,.65,.008,.35,P.wood,.008,'風向きの旗竿');o.box('風向きの旗',x,.48,.73,.08,.035,.16,0xe8dbb7,false);}
  const stage=finish(o,world,v(1.85,1.19,-1.46),[checkpoint('garden-bank',-1.42,.12,.10,Math.PI/2),checkpoint('garden-gate',1.24,.18,.10,Math.PI/2),checkpoint('garden-ascent',2.35,.43,.10)],[v(-2.03,.322,.04),v(.02,.182,-.42),v(2.65,.252,-.95)],{S:27,A:50,B:90},-.25);
  stage.revision=2;stage.orderedCheckpoints=true;stage.spawnYaw=Math.PI/2;stage.hazards=[new T.Box3(v(-.85,-.30,-2.5),v(.95,-.026,2.5))];
  stage.mechanics={platforms:[
    {id:'風を受ける移動板',kind:'translate',at:[-.97,.12,.10],size:[.30,.055,.40],travel:[0,0,.25],period:3.6},
    {id:'揺れる飛び石',kind:'tilt',at:[-.48,.18,.10],size:[.30,.055,.38],angle:.12,period:3.8},
    {id:'重さで傾く庭板',kind:'seesaw',at:[.02,.18,.10],size:[.42,.055,.40],angle:.18},
    {id:'素早く動く庭板',kind:'translate',at:[.62,.18,.10],size:[.32,.055,.40],travel:[0,0,.30],period:2.8},
    {id:'上下する庭の門',kind:'gate',at:[1.70,.50,.10],size:[.035,.34,.48],travel:[0,.50,0],period:4.2},
    {id:'庭の跳ね台',kind:'spring',at:[1.94,.18,.10],size:[.24,.055,.32],springSpeed:1.65},
  ],winds:[{bounds:new T.Box3(v(-.75,-.05,-.65),v(.98,.80,.75)),velocity:v(0,0,.07)}],areas:[section(0,'池のほとりへ',-1,'植木鉢と岸の石を使って池の手前へ。'),section(1,'横風と揺れる足場',0,'風に流される分を空中で調整。シーソーは乗った側が下がります。'),section(2,'開閉する門と跳ね台',1,'門が十分に上がるのを待ち、跳ね台から高い木箱へ。'),section(3,'枝を登って餌台へ',2,'段差の手前で跳び、空中からR・右クリックで枝をつかみます。')]};return stage;
}
