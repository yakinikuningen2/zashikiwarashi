import {Box3,Matrix4,Vector3} from 'three';
import type{SolidVolume}from'../core/types';
const BASIS=[new Vector3(1,0,0),new Vector3(0,1,0),new Vector3(0,0,1)];
/** SAT against the player's world-aligned body: no invisible AABB corners on rotated slabs. */
export class OrientedBoxVolume implements SolidVolume {
  readonly matrix=new Matrix4();readonly inverse=new Matrix4();readonly center=new Vector3();readonly axes=BASIS.map(v=>v.clone());
  constructor(readonly halfSize:Vector3){}
  update(matrix:Matrix4){this.matrix.copy(matrix);this.inverse.copy(matrix).invert();this.center.setFromMatrixPosition(matrix);for(let i=0;i<3;i++)this.axes[i]!.setFromMatrixColumn(matrix,i).normalize();}
  private intervals(body:Box3){const center=body.getCenter(new Vector3()),half=body.getSize(new Vector3()).multiplyScalar(.5),delta=center.sub(this.center);const directions=[...BASIS,...this.axes];for(const a of BASIS)for(const b of this.axes){const n=a.clone().cross(b);if(n.lengthSq()>1e-12)directions.push(n.normalize());}return directions.map(n=>({n,d:delta.dot(n),r:Math.abs(n.x)*half.x+Math.abs(n.y)*half.y+Math.abs(n.z)*half.z+this.axes.reduce((sum,a,i)=>sum+Math.abs(n.dot(a))*this.halfSize.getComponent(i),0)}));}
  overlapsBox(body:Box3){return this.intervals(body).every(({d,r})=>Math.abs(d)<r-1e-7);}
  separationAlong(body:Box3,axis:'x'|'y'|'z',sign:number){let distance=Infinity;for(const{n,d,r}of this.intervals(body)){const speed=-sign*n[axis];if(Math.abs(speed)<1e-10)continue;const exit=(speed>0?r-d:-r-d)/speed;if(exit>=0)distance=Math.min(distance,exit);}return Number.isFinite(distance)?-sign*(distance+1e-7):0;}
  supportAt(position:Vector3,radius:number){const local=position.clone().applyMatrix4(this.inverse);if(Math.abs(local.x)>this.halfSize.x+radius||Math.abs(local.z)>this.halfSize.z+radius)return-Infinity;const normal=this.axes[1]!;if(normal.y<.5)return-Infinity;const top=this.center.clone().addScaledVector(normal,this.halfSize.y);return top.y-((position.x-top.x)*normal.x+(position.z-top.z)*normal.z)/normal.y+radius*(Math.abs(normal.x)+Math.abs(normal.z))/normal.y;}
  segment(from:Vector3,to:Vector3,padding:number){const a=from.clone().applyMatrix4(this.inverse),d=to.clone().applyMatrix4(this.inverse).sub(a);let near=0,far=1;for(const axis of ['x','y','z']as const){const h=this.halfSize[axis]+padding;if(Math.abs(d[axis])<1e-10){if(Math.abs(a[axis])>h)return null;}else{let lo=(-h-a[axis])/d[axis],hi=(h-a[axis])/d[axis];if(lo>hi)[lo,hi]=[hi,lo];near=Math.max(near,lo);far=Math.min(far,hi);if(near>far)return null;}}return near;}
}
