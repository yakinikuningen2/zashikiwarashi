import * as T from 'three';import type{CourseStage}from'./types';
function labelTexture(text:string){const canvas=document.createElement('canvas');canvas.width=128;canvas.height=192;const c=canvas.getContext('2d')!;c.fillStyle='#eee4ca';c.fillRect(0,0,128,192);c.strokeStyle='#8f6552';c.lineWidth=6;c.strokeRect(8,8,112,176);c.fillStyle='#8f6552';c.font='82px serif';c.textAlign='center';c.fillText(text,64,127);return new T.CanvasTexture(canvas);}
function crane(){const g=new T.Group(),paper=new T.MeshStandardMaterial({color:0xc3af82,roughness:.9,side:T.DoubleSide});const points=[0,.013,0,-.029,.030,-.010,-.004,.009,.014,0,.013,0,.029,.030,-.010,.004,.009,.014,0,.013,0,-.004,.009,.014,0,.001,.005,0,.013,0,.004,.009,.014,0,.001,.005,0,.013,0,0,.023,.019,.005,.020,.029];const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));geometry.computeVertexNormals();const mesh=new T.Mesh(geometry,paper);mesh.castShadow=true;g.add(mesh);return g;}
export class CourseDecor {
  readonly group=new T.Group();readonly cranes=new Map<string,T.Group>();private checkpoints:T.Mesh[]=[];
  constructor(stage:CourseStage){
    for(const item of stage.collectibles){const model=crane();model.position.copy(item.position);this.cranes.set(item.id,model);this.group.add(model);}
    for(const cp of stage.checkpoints){const mesh=new T.Mesh(new T.BoxGeometry(.10,.002,.12),new T.MeshStandardMaterial({color:0xb79c65,roughness:.95}));mesh.position.copy(cp.position).y+=.0015;this.group.add(mesh);this.checkpoints.push(mesh);}
    const goal=new T.Group();goal.position.copy(stage.goalPosition);const foot=new T.Mesh(new T.BoxGeometry(.06,.015,.045),new T.MeshStandardMaterial({color:0x855939}));foot.position.y=.0075;goal.add(foot);const sign=new T.Mesh(new T.BoxGeometry(.054,.088,.008),new T.MeshStandardMaterial({map:labelTexture('結'),roughness:.9}));sign.position.y=.060;goal.add(sign);this.group.add(goal);
  }
  update(collected:ReadonlySet<string>,checkpoint:number){this.cranes.forEach((mesh,id)=>mesh.visible=!collected.has(id));this.checkpoints.forEach((mesh,i)=>(mesh.material as T.MeshStandardMaterial).color.setHex(i<=checkpoint?0x687d4e:0xb79c65));}
}
