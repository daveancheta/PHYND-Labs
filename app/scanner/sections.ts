import * as T from "three";
import type {Part} from "../hangar/parts";
import { bounds, coordinate, cores, steps } from "./settings";

export type Surface={mesh:T.Mesh;part:Part};
type Contour={part:Part;points:number[]};

// Transform static vertices once. A slice touches only meshes whose bounds
// span the current plane. Cache the intersections for scrubbing and replay.
export function sections(surfaces:Surface[]){
  const models=surfaces.map(({mesh,part})=>{
    const {geometry,matrixWorld}=mesh;
    const vertices=geometry.getAttribute("position");
    const coords=new Float32Array(vertices.count*3);
    const box=new T.Box3(),p=new T.Vector3();
    for(let i=0;i<vertices.count;i++){
      p.fromBufferAttribute(vertices,i).applyMatrix4(matrixWorld);
      p.toArray(coords,i*3);
      box.expandByPoint(p);
    }
    return {part,coords,box,indices:geometry.index?.array};
  });
  const cache=new Map<number,Contour[]>();
  function slice(axis:number,step:number){
    const key=axis*(steps+1)+step;
    const known=cache.get(key);
    if(known)return known;
    const plane=coordinate(axis,step);
    const result:Contour[]=[];
    for(const {part,coords,box,indices} of models){
      if(box.min.getComponent(axis)>plane||box.max.getComponent(axis)<plane)continue;
      const points:number[]=[];
      const count=indices?.length??coords.length/3;
      for(let i=0;i<count;i+=3){
        const a=(indices?indices[i]:i)*3;
        const b=(indices?indices[i+1]:i+1)*3;
        const c=(indices?indices[i+2]:i+2)*3;
        const u=coords[a+axis]<plane,v=coords[b+axis]<plane,w=coords[c+axis]<plane;
        if(u===v&&v===w)continue;
        if(u!==v)edge(a,b);
        if(v!==w)edge(b,c);
        if(w!==u)edge(c,a);
      }
      function edge(a:number,b:number){
        const t=(plane-coords[a+axis])/(coords[b+axis]-coords[a+axis]);
        for(let k=0;k<3;k++)points.push(coords[a+k]+t*(coords[b+k]-coords[a+k]));
      }
      if(points.length)result.push({part,points});
    }
    cache.set(key,result);
    return result;
  }
  function center(part:Part,axis:number){
    const box=new T.Box3();
    for(const model of models)if(model.part===part)box.union(model.box);
    const middle=box.getCenter(new T.Vector3()).getComponent(axis);
    const index=Math.round(steps*(.5+.5*middle/bounds[axis]));
    for(let n=0;n<=steps;n++){
      for(const step of [index+n,index-n]){
        if(step>=0&&step<=steps&&slice(axis,step).some(row=>row.part===part))return step;
      }
    }
    return index;
  }
  return {slice,center};
}

export function drawSection(ctx:CanvasRenderingContext2D,axis:number,rows:Contour[],selected:Part|null){
  const {width,height}=ctx.canvas;
  ctx.clearRect(0,0,width,height);
  const u=axis===0?2:0,v=axis===1?2:1;
  let extentX=.7,extentY=.46;
  for(const {points} of rows)for(let i=0;i<points.length;i+=3){
    extentX=Math.max(extentX,Math.abs(points[i+u]));
    extentY=Math.max(extentY,Math.abs(points[i+v]));
  }
  const scale=.46*Math.min(width/extentX,height/extentY);
  ctx.lineWidth=2;
  for(const row of rows){
    const active=row.part===selected;
    ctx.strokeStyle=active?"#ff995c":cores.includes(row.part)?"#62f7dc":"#aacde6";
    ctx.globalAlpha=selected&&!active?.4:1;
    ctx.lineWidth=active?4:2;
    ctx.beginPath();
    const p=row.points;
    for(let i=0;i<p.length;i+=6){
      ctx.moveTo(width/2+scale*p[i+u],height/2-scale*p[i+v]);
      ctx.lineTo(width/2+scale*p[i+3+u],height/2-scale*p[i+3+v]);
    }
    ctx.stroke();
  }
  ctx.globalAlpha=1;
  if(!rows.length){
    ctx.fillStyle="#9fb4c9";ctx.font="24px sans-serif";ctx.textAlign="center";
    ctx.fillText("Clear of model",width/2,height/2+8);
  }
}
