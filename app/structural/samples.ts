import * as T from "three";
import { randomStream } from "../rangeLayout";

export function specimenTable(scene:T.Scene){
  const table=new T.Group();
  scene.add(table);
  const metal=new T.MeshStandardMaterial({color:0x384b5a,roughness:.32,metalness:.56});
  const rubber=new T.MeshStandardMaterial({color:0x202328,roughness:.83});
  function block(parent:T.Group,mat:T.Material,w:number,h:number,d:number,y:number){
    const part=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
    part.position.y=y;
    part.castShadow=part.receiveShadow=true;
    parent.add(part);
    return part;
  }
  const base=new T.Mesh(new T.CylinderGeometry(1.8,1.84,.18,80),metal);
  base.position.y=1;
  base.receiveShadow=true;
  table.add(base);
  const pedestal=new T.Mesh(new T.CylinderGeometry(.56,.81,1,48),metal);
  pedestal.position.y=.5;
  table.add(pedestal);
  const ring=new T.Mesh(new T.TorusGeometry(1.8,.015,10,96),new T.MeshBasicMaterial({color:0xff9752}));
  ring.rotation.x=Math.PI/2;
  ring.position.y=1.065;
  table.add(ring);

  function finish(woven:boolean){
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=512;
    const ctx=canvas.getContext("2d")!;
    const random=randomStream(358);
    ctx.fillStyle=woven?"#19252e":"#a4b2bd";
    ctx.fillRect(0,0,512,512);
    if(woven){
      for(let i=0;i<32;i++)for(let j=0;j<32;j++){
        ctx.save();
        ctx.translate(i*16+8,j*16+8);
        if((i+j)%2)ctx.rotate(Math.PI/2);
        const shade=ctx.createLinearGradient(-8,0,8,0);
        shade.addColorStop(0,"#13202c");
        shade.addColorStop(.45,"#607481");
        shade.addColorStop(1,"#202c37");
        ctx.fillStyle=shade;
        ctx.fillRect(-8,-8,16,16);
        ctx.fillStyle="#0c182676";
        for(let k=-7;k<8;k+=3)ctx.fillRect(-8,k,16,1);
        ctx.restore();
      }
    }else{
      for(let i=0;i<5100;i++){
        ctx.fillStyle=i%2?"#ffffff27":"#20313d2c";
        ctx.fillRect(random()*512,random()*512,random()*155,.75);
      }
    }
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(2,1);
    map.anisotropy=4;
    return new T.MeshStandardMaterial({map,roughness:woven?.41:.35,metalness:woven?.12:.65});
  }
  const samples=[new T.Group(),new T.Group(),new T.Group()];
  table.add(...samples);
  const weave=finish(true);
  for(let i=0;i<8;i++){
    block(samples[0],i%2?weave:metal,2.45,.041,1.34,1.112+i*.045);
  }
  block(samples[1],finish(false),2.45,.28,1.34,1.23);
  block(samples[2],rubber,2.45,.22,1.34,1.2);
  for(let i=-5;i<=5;i++)for(const side of [-1,1]){
    const tread=block(samples[2],rubber,.17,.14,.62,1.37);
    tread.position.set(i*.218,1.37,side*.33);
    tread.rotation.y=side*.21;
  }
  return (visible:boolean,index:number)=>{
    table.visible=visible;
    samples.forEach((sample,i)=>sample.visible=i===index);
  };
}
