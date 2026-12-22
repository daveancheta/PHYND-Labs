import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function chamber(scene:T.Scene){
  scene.background=new T.Color(0x102035);
  scene.fog=new T.FogExp2(0x112238,.018);
  const key=new T.DirectionalLight(0xf6fbff,2.3);
  key.position.set(-7,15,8);
  const rim=new T.DirectionalLight(0x98cbff,1.5);
  rim.position.set(3,4,-10);
  scene.add(key,rim,new T.HemisphereLight(0xdfefff,0xa0b5d1,1.6));

  const steel=new T.MeshStandardMaterial({color:0x2b4155,metalness:.35,roughness:.52});
  const dark=new T.MeshStandardMaterial({color:0x101e2b});
  const light=new T.MeshBasicMaterial({color:0xadcfee});
  const amber=new T.MeshBasicMaterial({color:0xff9856});
  const batches=new Map<T.Material,T.BufferGeometry[]>();
  function box(material:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
    if(!batches.has(material))batches.set(material,[]);
    batches.get(material)!.push(new T.BoxGeometry(w,h,d).translate(x,y,z));
  }
  box(steel,0,-12.25,0,66,.5,58);
  box(dark,0,26,0,66,.5,58);
  for(const sign of [-1,1]){
    box(dark,0,7,sign*29,66,38,.5);
    for(const y of [-10,7,19])box(light,0,y,sign*28.6,66,.085,.1);
    box(amber,0,-11.96,sign*12,66,.03,.1);
    box(light,0,25.55,sign*9,65,.16,1);
    for(let x=-30;x<=30;x+=5){
      box(steel,x,7,sign*28.45,.33,38,.55);
      box(steel,x,1,sign*28.36,4.91,8,.1);
      box(light,x,5,sign*28.22,3.5,.13,.08);
      box(amber,x,-11.94,sign*12.5,.12,.03,1);
    }
  }
  for(let x=-32;x<=32;x+=4)box(dark,x,-11.98,0,.035,.02,58);
  for(let z=-28;z<=28;z+=4)box(dark,0,-11.98,z,66,.02,.035);
  for(const [mat,geometries] of batches){
    scene.add(new T.Mesh(mergeGeometries(geometries),mat));
    geometries.forEach(g=>g.dispose());
  }
  // Flow straightener at the inlet and outlet.
  const tile=document.createElement("canvas");
  tile.width=192;tile.height=111;
  const ctx=tile.getContext("2d")!;
  ctx.fillStyle="#0c1722";
  ctx.fillRect(0,0,192,111);
  ctx.strokeStyle="#344a5c";
  ctx.lineWidth=5;
  for(const [x,y] of [[0,0],[192,0],[96,55.5],[0,111],[192,111]]){
    ctx.beginPath();
    for(let i=0;i<=6;i++)ctx.lineTo(x+64*Math.cos(i*Math.PI/3),y+64*Math.sin(i*Math.PI/3));
    ctx.stroke();
  }
  const grid=new T.CanvasTexture(tile);
  grid.wrapS=grid.wrapT=T.RepeatWrapping;
  grid.repeat.set(29,33);
  grid.colorSpace=T.SRGBColorSpace;
  for(const sign of [-1,1]){
    const wall=new T.Mesh(new T.PlaneGeometry(58,38),new T.MeshBasicMaterial({map:grid}));
    wall.rotation.y=-sign*Math.PI/2;
    wall.position.set(sign*32,7,0);
    scene.add(wall);
  }
  const stand=new T.Mesh(new T.CylinderGeometry(.12,.37,11.65,24),steel);
  stand.position.set(.45,-6.175,0);
  scene.add(stand);
  const base=new T.Mesh(new T.CylinderGeometry(1,1.3,.45,32),dark);
  base.position.set(.45,-11.8,0);
  scene.add(base);
}
