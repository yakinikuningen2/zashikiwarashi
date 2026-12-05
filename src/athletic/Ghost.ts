import * as T from 'three';
import {CharacterVisual} from '../characters/CharacterVisual';
import type {GhostData,GhostFrame,RunPlayer} from './types';
export class GhostRecorder {
  readonly frames:GhostFrame[]=[];private next=0;private interval=.10;
  record(time:number,p:RunPlayer,cut=false,force=false){if(!cut&&!force&&time<this.next)return;this.next=time+this.interval;const round=(v:number)=>Math.round(v*10000)/10000;this.frames.push([round(time),round(p.position.x),round(p.position.y),round(p.position.z),round(p.yaw),(p.crouched?1:0)|(p.grounded?2:0)|(p.climbing?4:0)|(cut?8:0)]);
    if(this.frames.length>6000){const kept=this.frames.filter((frame,i)=>i%2===0||(frame[5]&8)!==0||i===this.frames.length-1);this.frames.splice(0,this.frames.length,...kept);this.interval*=2;}
  }
}
export function ghostPose(frames:readonly GhostFrame[],time:number):GhostFrame|null{
  if(!frames.length)return null;let lo=0,hi=frames.length-1;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(frames[mid]![0]<=time)lo=mid;else hi=mid-1;}
  const a=frames[lo]!,b=frames[Math.min(lo+1,frames.length-1)]!;if((b[5]&8)!==0||b[0]<=a[0])return [...a];
  const t=T.MathUtils.clamp((time-a[0])/(b[0]-a[0]),0,1),yaw=a[4]+Math.atan2(Math.sin(b[4]-a[4]),Math.cos(b[4]-a[4]))*t;
  return [time,T.MathUtils.lerp(a[1],b[1],t),T.MathUtils.lerp(a[2],b[2],t),T.MathUtils.lerp(a[3],b[3],t),yaw,a[5]];
}
export class GhostVisual {
  readonly visual=new CharacterVisual(true,0x809d9a);enabled=false;
  constructor(private data:GhostData){this.visual.group.traverse(object=>{if(object instanceof T.Mesh){const originals=Array.isArray(object.material)?object.material:[object.material];const mats=originals.map(material=>{const m=material.clone();m.transparent=true;m.opacity=.28;m.depthWrite=false;return m;});object.material=Array.isArray(object.material)?mats:mats[0]!;object.castShadow=false;object.receiveShadow=false;}});}
  update(dt:number,time:number,player:RunPlayer){const pose=ghostPose(this.data.frames,time);if(!pose){this.visual.group.visible=false;return;}const previous=this.visual.group.position.clone();this.visual.group.position.set(pose[1],pose[2],pose[3]);this.visual.group.rotation.y=pose[4];const flags=pose[5];this.visual.animate(dt,Math.min(.68,previous.distanceTo(this.visual.group.position)/Math.max(dt,.001)),!!(flags&1),!!(flags&2),!!(flags&4),'idle',time);this.visual.group.visible=this.enabled&&time>.25&&time<=this.data.frames[this.data.frames.length-1]![0]&&this.visual.group.position.distanceTo(player.position)>.045;}
}
