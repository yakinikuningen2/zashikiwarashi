import * as T from 'three';import{v}from'./CourseBuilder';import type{TrialArea}from'./mechanics/CourseMechanics';
export const section=(index:number,name:string,afterCheckpoint:number,hint:string):TrialArea=>({name:`${index+1}　${name}`,afterCheckpoint,hint,bounds:new T.Box3(v(-30,-2,-30),v(30,5,30))});
