import{buildHouseTrial}from'./HouseTrialCourse';
﻿import{buildBookshelf}from'./BookshelfCourse';import{buildGimmickKitchen,buildGimmickAttic}from'./GimmickCourses';import{buildGarden}from'./GardenCourse';import{buildGrandTrial}from'./GrandTrialCourse';import type{CourseEntry}from'./types';
export{buildBookshelf};export{buildGimmickKitchen as buildKitchen,buildGimmickAttic as buildAttic};
export const ATHLETIC_STAGES:readonly CourseEntry[]=[
  {id:'bookshelf',revision:2,difficulty:'初級',number:1,title:'本棚の頂上',stars:1,build:buildBookshelf},
  {id:'kitchen',revision:2,difficulty:'初中級',number:2,title:'台所横断',stars:2,unlockAfter:'bookshelf',build:buildGimmickKitchen},
  {id:'attic',revision:2,difficulty:'中級',number:3,title:'屋根裏の冒険',stars:3,unlockAfter:'kitchen',build:buildGimmickAttic},
  {id:'garden',revision:2,difficulty:'上級',number:4,title:'庭の大冒険',stars:4,unlockAfter:'attic',build:buildGarden},
  {id:'grand-trial',revision:2,difficulty:'超級',number:5,title:'座敷童子の大試練',stars:5,unlockAfter:'garden',build:buildGrandTrial},
  {id:'house-trial',number:6,title:'家じゅうの大試練',stars:5,difficulty:'極級',unlockAfter:'grand-trial',build:buildHouseTrial},
];
