import * as T from "three";
import {bounds} from "./settings";

export function gantry(scene:T.Scene){
  const shell=new T.MeshStandardMaterial({color:0x61798d,metalness:.33,roughness:.4});
  const rubber=new T.MeshStandardMaterial({color:0x142537});
  const light=new T.MeshBasicMaterial({color:0x50ffeb});
  const brass=new T.MeshStandardMaterial({color:0xf38643});
  const glass=new T.MeshBasicMaterial({color:0x32e5f5,transparent:true,opacity:.085,
    side:T.DoubleSide,depthWrite:false});
  const cube=new T.BoxGeometry();
  const frames=bounds.map((travel,axis)=>{
    const base=new T.Group(),ring=new T.Group();
    scene.add(base);
    base.add(ring);
    if(axis===0)base.rotation.y=Math.PI/2;
    if(axis===1)base.rotation.x=-Math.PI/2;
    const w=bounds[axis===0?2:0]+1.05,h=bounds[axis===1?2:1]+1.05;
    function box(parent:T.Group,mat:T.Material,x:number,y:number,z:number,a:number,b:number,c:number){
      const part=new T.Mesh(cube,mat);
      part.position.set(x,y,z);
      part.scale.set(a,b,c);
      parent.add(part);
    }
    function frame(offset:number,depth:number,material:T.Material,z:number){
      const shape=new T.Shape();
      function rectangle(path:T.Path,extra:number){
        const a=w+extra,b=h+extra,r=1+extra;
        path.moveTo(-a+r,-b);path.lineTo(a-r,-b);
        path.quadraticCurveTo(a,-b,a,-b+r);path.lineTo(a,b-r);
        path.quadraticCurveTo(a,b,a-r,b);path.lineTo(-a+r,b);
        path.quadraticCurveTo(-a,b,-a,b-r);path.lineTo(-a,-b+r);
        path.quadraticCurveTo(-a,-b,-a+r,-b);
      }
      rectangle(shape,offset);
      const hole=new T.Path();
      rectangle(hole,0);
      shape.holes.push(hole);
      const mesh=new T.Mesh(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}),material);
      mesh.position.z=z-depth/2;
      ring.add(mesh);
    }
    frame(.48,.56,shell,0);
    for(const side of [-1,1]){
      frame(.35,.075,rubber,side*.31);
      frame(.085,.018,light,side*.356);
      box(base,rubber,side*(w+.21),-h+.09,0,.25,.24,travel*2+1.6);
      box(base,shell,side*(w+.21),-h+.22,0,.13,.06,travel*2+1.6);
      box(ring,shell,side*(w+.2),-h+.09,0,.86,.75,1.1);
      box(ring,brass,side*(w+.2),-h+.09,0,.88,.15,1.13);
      for(let i=-Math.floor(w-1);i<=w-1;i++){
        box(ring,i%4?rubber:brass,i,side*(h+.42),0,.075,.14,.62);
      }
    }
    box(ring,glass,0,0,0,w*2,h*2,.008);
    return {base,ring};
  });
  return (axis:number,position:number,visible:boolean)=>{
    frames.forEach(({base,ring},i)=>{
      base.visible=visible&&i===axis;
      ring.position.z=position;
    });
  };
}
