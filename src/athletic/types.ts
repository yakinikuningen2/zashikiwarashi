import type{MechanicCourse}from'./mechanics/CourseMechanics';
﻿import type {Box3,Vector3} from 'three';
import type {StageData,PlayerState} from '../core/types';
export type Rank='S'|'A'|'B'|'C';
export interface CourseCheckpoint {id:string;position:Vector3;yaw:number;zone:Box3}
export interface CourseCollectible {id:string;position:Vector3}
export interface CourseStage {
  mechanics?:MechanicCourse;orderedCheckpoints?:boolean;camera?:{distance:number;pitch:number};
  world:StageData;revision:number;spawnYaw:number;goal:Box3;goalPosition:Vector3;
  checkpoints:CourseCheckpoint[];collectibles:CourseCollectible[];
  fallY:number;hazards?:readonly Box3[];rankTimes:{S:number;A:number;B:number};stealthEnabled:boolean;
}
export interface CourseEntry {difficulty?:string;revision?:number;id:string;number:number;title:string;stars:number;unlockAfter?:string;build?:()=>CourseStage}
/** time in seconds; position in metres. Bit flags: crouch, grounded, climb, discontinuity. */
export type GhostFrame=[number,number,number,number,number,number];
export interface GhostData {revision:number;frames:GhostFrame[]}
export interface CourseRecord {bestTime:number|null;bestRank:Rank|null;clears:number;lastTime:number|null;lastRank:Rank|null;lastFalls:number;totalFalls:number;collected:string[];ghost?:GhostData}
export interface CourseResult {time:number;bestTime:number;rank:Rank;falls:number;collected:number;newBest:boolean;saved:boolean}
export type RunPlayer=Pick<PlayerState,'position'|'yaw'|'height'|'crouched'|'grounded'|'climbing'>;
export function rankForTime(time:number,times:CourseStage['rankTimes']):Rank{const displayed=Math.floor(time*100+1e-7)/100;return displayed<=times.S?'S':displayed<=times.A?'A':displayed<=times.B?'B':'C';}
export function formatTime(time:number|null){if(time===null)return '—';const cent=Math.floor(time*100);return `${Math.floor(cent/6000)}:${String(Math.floor(cent/100)%60).padStart(2,'0')}.${String(cent%100).padStart(2,'0')}`;}
