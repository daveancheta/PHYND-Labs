import * as T from "three";
import { brandMark } from "../brandMark";

export function createBay(scene:T.Scene,draw:()=>void){
  scene.background=new T.Color(0x99bed8);
  let disposed=false;
  let reflection:T.CanvasTexture|undefined;
  const sky=new T.TextureLoader().load("/range/day.webp",()=>{
    if(disposed)return;
    scene.background=sky;
    // The polished surfaces only need a low-resolution lighting probe.
    const probe=document.createElement("canvas");
    probe.width=512;
    probe.height=256;
    probe.getContext("2d")!.drawImage(sky.image,0,0,512,256);
    reflection=new T.CanvasTexture(probe);
    reflection.mapping=T.EquirectangularReflectionMapping;
    reflection.colorSpace=T.SRGBColorSpace;
    scene.environment=reflection;
    draw();
  });
  sky.mapping=T.EquirectangularReflectionMapping;
  sky.colorSpace=T.SRGBColorSpace;
  scene.environmentIntensity=.38;
  scene.fog=new T.FogExp2(0x1d3042,.019);
  const fill=new T.HemisphereLight(0xe2f3ff,0x98a7ba,1.5);
  const key=new T.DirectionalLight(0xfff5df,2.4);
  key.position.set(-5,12,4);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.1,far:36});
  key.shadow.mapSize.set(2048,2048);
  key.shadow.normalBias=.012;
  const rim=new T.DirectionalLight(0xb4daff,2);
  rim.position.set(3,3,-6);
  scene.add(fill,key,rim);

  const steel=new T.MeshStandardMaterial({color:0x293d50});
  const wall=new T.MeshStandardMaterial({color:0x516578});
  const paint=new T.MeshStandardMaterial({color:0xe29a42});
  const strip=new T.MeshBasicMaterial({color:0xe1f6ff});
  const cube=new T.BoxGeometry();
  function box(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
    const mesh=new T.Mesh(cube,mat);
    mesh.scale.set(w,h,d);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }
  const floor=box(scene,new T.MeshStandardMaterial({color:0x586877,roughness:.52}),0,-.1,0,48,.2,48);
  floor.receiveShadow=true;
  box(scene,steel,0,21,0,48,.4,48);
  for(let x=-20;x<=20;x+=4){
    box(scene,steel,x,.001,0,.018,.001,48);
    box(scene,steel,0,.001,x,48,.001,.018);
    box(scene,steel,x,19,0,.28,1,48);
    for(const z of [-14,-5,5,14])box(scene,strip,x,18.42,z,.36,.08,6);
  }
  for(const sign of [-1,1]){
    box(scene,paint,sign*6,.004,0,.085,.004,23);
    box(scene,paint,0,.004,sign*11.5,12,.004,.085);
    for(let i=-5;i<=5;i++)box(scene,paint,sign*6.25,.004,i*2,.45,.004,.07);
  }
  const ring=new T.Mesh(new T.RingGeometry(5.2,5.25,128),paint);
  ring.rotation.x=-Math.PI/2;
  ring.position.y=.006;
  scene.add(ring);

  const label=document.createElement("canvas");
  label.width=1024;label.height=256;
  const ctx=label.getContext("2d")!;
  ctx.fillStyle="#e1edf4";
  const name="PHYND Labs";
  ctx.font="bold 124px Arial";
  const width=176+28+ctx.measureText(name).width;
  ctx.translate((label.width-width)/2,128);
  ctx.save();
  ctx.translate(0,-72);
  ctx.scale(4,4);
  ctx.fill(new Path2D(brandMark));
  ctx.restore();
  ctx.fillText(name,204,44);
  const signMap=new T.CanvasTexture(label);
  signMap.colorSpace=T.SRGBColorSpace;
  const letters=new T.MeshBasicMaterial({map:signMap,transparent:true,opacity:.75});
  for(let i=0;i<4;i++){
    const side=new T.Group();
    scene.add(side);
    side.rotation.y=i*Math.PI/2;
    if(i===1){
      // A raised rolling door opens onto the apron.
      for(const direction of [-1,1]){
        box(side,wall,direction*18,10,-24,12,21,.3);
        box(side,steel,direction*12,5,-23.6,.55,10,.9);
        for(let j=0;j<6;j++)box(side,paint,direction*12,.3+j*.55,-23.12,.56,.23,.06);
      }
      box(side,wall,0,15,-24,24,11,.3);
      for(let j=0;j<9;j++)box(side,steel,0,9+j*.3,-23.5,24,.26,.45);
      box(side,paint,0,8.76,-23.5,24,.16,.45);
      box(side,new T.MeshStandardMaterial({color:0xaa9d87}),0,-.15,-50,120,.25,52);
      for(const x of [-5,5])box(side,paint,x,-.015,-43,.1,.02,38);
      continue;
    }
    box(side,wall,0,10,-24,48,21,.3);
    box(side,steel,0,1.25,-23.78,48,2.5,.24);
    box(side,paint,0,2.5,-23.6,48,.12,.1);
    for(let x=-24;x<=24;x+=4){
      box(side,steel,x,10,-23.45,.35,21,.62);
      box(side,paint,x,1,-23.12,.37,2,.08);
      if(x===24)continue;
      for(let y=9;y<13;y++)box(side,strip,x+2,y,-23.8,3.6,.86,.13);
      box(side,strip,x+2,6.7,-23.55,2.6,.12,.3);
    }
    box(side,steel,0,3.2,-22.98,16,6.4,.22);
    for(let x=-6;x<=6;x+=4)box(side,wall,x,3.1,-22.84,3.94,6.1,.1);
    const sign=new T.Mesh(new T.PlaneGeometry(9,2.25),letters);
    sign.position.set(0,4.65,-22.74);
    side.add(sign);
  }

  return {key,fill,strip,dispose(){
    disposed=true;
    reflection?.dispose();
    sky.dispose();
    key.shadow.dispose();
  }};
}
