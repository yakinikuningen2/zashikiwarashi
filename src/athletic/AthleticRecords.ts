import type {CourseRecord,CourseResult,GhostData,GhostFrame,Rank} from './types';
interface StorageLike {getItem(key:string):string|null;setItem(key:string,value:string):void}
const KEY='zashiki-athletic-v1';
const blank=():CourseRecord=>({bestTime:null,bestRank:null,clears:0,lastTime:null,lastRank:null,lastFalls:0,totalFalls:0,collected:[]});
const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
export class AthleticRecords {
  private records:Record<string,CourseRecord>={};
  saved=true;
  constructor(private storage:StorageLike|null){
    try{const raw=JSON.parse(storage?.getItem(KEY)??'null') as unknown;if(!raw||typeof raw!=='object'||!('version' in raw)||raw.version!==1||!('stages' in raw)||typeof raw.stages!=='object'||!raw.stages)return;
      for(const [id,value] of Object.entries(raw.stages)){if(!value||typeof value!=='object')continue;const v=value as Partial<CourseRecord>,record=blank();
        record.bestTime=finite(v.bestTime)?v.bestTime:null;record.bestRank=v.bestRank&&['S','A','B','C'].includes(v.bestRank)?v.bestRank:null;
        for(const key of ['clears','lastFalls','totalFalls'] as const)record[key]=finite(v[key])?Math.floor(v[key]):0;
        record.lastTime=finite(v.lastTime)?v.lastTime:null;record.lastRank=v.lastRank&&['S','A','B','C'].includes(v.lastRank)?v.lastRank:null;record.collected=Array.isArray(v.collected)?[...new Set(v.collected.filter((s):s is string=>typeof s==='string'))]:[];
        if(v.ghost&&finite(v.ghost.revision)&&Array.isArray(v.ghost.frames)&&v.ghost.frames.length>=2&&v.ghost.frames.length<=12000){let previous=-1;const frames=v.ghost.frames;const valid=frames.every((f:unknown)=>{if(!Array.isArray(f)||f.length!==6||!f.every(n=>typeof n==='number'&&Number.isFinite(n)))return false;const row=f as GhostFrame;if(row[0]<previous||row[0]<0||row.slice(1,4).some(n=>Math.abs(n)>1000)||row[5]<0||row[5]>15)return false;previous=row[0];return true;});if(valid)record.ghost={revision:v.ghost.revision,frames};}
        this.records[id]=record;
      }
    }catch{this.records={};}
  }
  private key(id:string,revision=1){return revision===1?id:id+'@'+revision;}
  hasCleared(id:string){return Object.entries(this.records).some(([key,r])=>(key===id||key.startsWith(id+'@'))&&r.clears>0);}
  get(id:string,revision=1){const r=this.records[this.key(id,revision)]??blank(),collected=[...new Set(Object.entries(this.records).filter(([key])=>key===id||key.startsWith(id+'@')).flatMap(([,record])=>record.collected))];return{...r,collected};}
  private persist(){try{if(!this.storage)throw Error('Storage unavailable');this.storage.setItem(KEY,JSON.stringify({version:1,stages:this.records}));this.saved=true;}catch{this.saved=false;}return this.saved;}
  collect(id:string,collectible:string,revision=1){const record=this.records[this.key(id,revision)]??=blank();if(!record.collected.includes(collectible)){record.collected.push(collectible);this.persist();}}
  finish(id:string,time:number,rank:Rank,falls:number,collected:number,ghost:GhostData):CourseResult{
    const record=this.records[this.key(id,ghost.revision)]??=blank(),newBest=record.bestTime===null||time<record.bestTime;
    record.clears++;record.lastTime=time;record.lastRank=rank;record.lastFalls=falls;record.totalFalls+=falls;
    if(newBest){record.bestTime=time;record.ghost=ghost;}
    const ranks:Rank[]=['S','A','B','C'];if(!record.bestRank||ranks.indexOf(rank)<ranks.indexOf(record.bestRank))record.bestRank=rank;
    const saved=this.persist();return{time,bestTime:record.bestTime!,rank,falls,collected,newBest,saved};
  }
}
