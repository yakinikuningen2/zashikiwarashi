import {Box3,Vector2,Vector3} from 'three';
/** Conservative small boxes for a closed radial cross-section revolved around Y.
 * Both the varying outside radius and an open centre are preserved. */
export function revolvedBoxes(profile:readonly Vector2[],position:Vector3,scaleX:number,scaleZ:number):Box3[]{
  const levels=[...profile.map(p=>p.y)].sort((a,b)=>a-b).filter((y,i,all)=>i===0 || y-all[i-1]!>1e-6);
  const boxes:Box3[]=[];
  const radii=(y:number)=>{
    const intersections:number[]=[];
    for(let i=0;i<profile.length;i++){
      const a=profile[i]!,b=profile[(i+1)%profile.length]!;
      if((a.y<=y && y<b.y)||(b.y<=y && y<a.y))intersections.push(a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y));
    }
    return {inner:Math.max(0,Math.min(...intersections)),outer:Math.max(...intersections)};
  };
  for(let level=0;level<levels.length-1;level++){
    const lo=levels[level]!,hi=levels[level+1]!,count=Math.ceil((hi-lo)/.025);
    for(let part=0;part<count;part++){
      const y0=lo+(hi-lo)*part/count,y1=lo+(hi-lo)*(part+1)/count;
      const a=radii(y0+1e-7),b=radii(y1-1e-7),outer=Math.max(a.outer,b.outer),inner=Math.min(a.inner,b.inner);
      if(!Number.isFinite(outer)||outer<=0)continue;
      const depth=outer*scaleZ,rows=Math.max(8,Math.ceil(2*depth/.025));
      for(let row=0;row<rows;row++){
        const z0=-depth+2*depth*row/rows,z1=-depth+2*depth*(row+1)/rows;
        const closest=z0<=0 && z1>=0?0:Math.min(Math.abs(z0),Math.abs(z1)),furthest=Math.max(Math.abs(z0),Math.abs(z1));
        const outside=outer*scaleX*Math.sqrt(Math.max(0,1-(closest/depth)**2));
        const hole=inner>0 && furthest<inner*scaleZ?inner*scaleX*Math.sqrt(Math.max(0,1-(furthest/(inner*scaleZ))**2)):0;
        const add=(x0:number,x1:number)=>{if(x1-x0>1e-6)boxes.push(new Box3(new Vector3(position.x+x0,position.y+y0,position.z+z0),new Vector3(position.x+x1,position.y+y1,position.z+z1)));};
        if(hole>1e-6){add(-outside,-hole);add(hole,outside);}else add(-outside,outside);
      }
    }
  }
  return boxes;
}
