import * as T from 'three';
import type{CourseEntry,CourseStage,CourseResult,RunPlayer}from './types';
import {rankForTime}from './types';import{AthleticRecords}from'./AthleticRecords';import{GhostRecorder}from'./Ghost';
export class AthleticRun {
  lastReturn:'fall'|'seen'|'manual'|'hazard'|null=null;
  elapsed=0;falls=0;checkpoint=-1;collected=new Set<string>();result:CourseResult|null=null;readonly recording=new GhostRecorder();
  private grace=0;
  onMessage=(_text:string)=>{};onRespawn=(_position:T.Vector3,_yaw:number)=>{};
  constructor(readonly entry:CourseEntry,readonly stage:CourseStage,private records:AthleticRecords){}
  returnToCheckpoint(p:RunPlayer,reason:'fall'|'seen'|'manual'|'hazard'='manual'){
    if(this.result)return;
    this.lastReturn=reason;if(reason==='fall')this.falls++;
    this.grace=.25;const point=this.stage.checkpoints[this.checkpoint],at=point?.position??this.stage.world.spawn;
    this.onRespawn(at.clone(),point?.yaw??this.stage.spawnYaw);this.recording.record(this.elapsed,p,true);
    this.onMessage(reason==='hazard'?'障害物に触れました。安全な場所から再開':reason==='seen'?'見つかりました。安全な場所から再開':reason==='manual'?(point?'チェックポイントへ戻りました':'スタート地点へ戻りました'):point?'チェックポイントから再開':'スタートから再開');
  }
  get frozen(){return this.grace>0;}
  advance(dt:number,p:RunPlayer){
    if(this.result)return;this.elapsed+=dt;
    if(this.grace>0){this.grace=Math.max(0,this.grace-dt);this.recording.record(this.elapsed,p);return;}
    if(p.position.y<this.stage.fallY||this.stage.hazards?.some(zone=>zone.containsPoint(p.position))){this.returnToCheckpoint(p,'fall');return;}
    for(let i=this.checkpoint+1;i<(this.stage.orderedCheckpoints?Math.min(this.stage.checkpoints.length,this.checkpoint+2):this.stage.checkpoints.length);i++){const point=this.stage.checkpoints[i]!;if(p.grounded&&!p.climbing&&point.zone.containsPoint(p.position)){this.checkpoint=i;this.onMessage('チェックポイントを記録しました');}}
    for(const item of this.stage.collectibles){if(this.collected.has(item.id))continue;const centre=p.position.clone().add(new T.Vector3(0,p.height*.5,0));if(centre.distanceTo(item.position.clone().add(new T.Vector3(0,.018,0)))<.075){this.collected.add(item.id);this.records.collect(this.entry.id,item.id,this.stage.revision);this.onMessage(`折り鶴 ${this.collected.size} / ${this.stage.collectibles.length}`);}}
    this.recording.record(this.elapsed,p);
    if((!this.stage.orderedCheckpoints||this.checkpoint===this.stage.checkpoints.length-1)&&p.grounded&&!p.climbing&&this.stage.goal.containsPoint(p.position)){this.recording.record(this.elapsed,p,false,true);this.result=this.records.finish(this.entry.id,this.elapsed,rankForTime(this.elapsed,this.stage.rankTimes),this.falls,this.collected.size,{revision:this.stage.revision,frames:this.recording.frames});}
  }
}
