import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { aircraft } from "../aircraft";
import { anatomy } from "../hangar/anatomy";
import { chamber } from "../aerodynamics/chamber";
import { releaseMeshes } from "../releaseMeshes";
import { gantry } from "./gantry";
import { sections, drawSection, type Surface } from "./sections";
import { initial, coordinate, cores, steps, type Settings } from "./settings";

export function createScanner(canvas:HTMLCanvasElement,monitor:HTMLCanvasElement){
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  renderer.localClippingEnabled=true;
  const scene=new T.Scene();
  chamber(scene);
  const camera=new T.PerspectiveCamera(45,1,.05,110);
  const orbit=new OrbitControls(camera,canvas);
  orbit.minDistance=1.2;
  orbit.maxDistance=25;
  orbit.enablePan=false;
  orbit.maxPolarAngle=1.96;
  const plane=aircraft();
  plane.loadout(0);
  plane.setGear(true,true);
  plane.update(0,0,false);
  const model=anatomy(plane);
  model.arrange("Exploded",0,null);
  scene.add(plane.body);
  plane.body.updateMatrixWorld(true);
  const surfaces:Surface[]=[];
  const saved=new Map<T.Mesh,T.Material>();
  plane.body.traverseVisible(mesh=>{
    if(!(mesh instanceof T.Mesh))return;
    let node:T.Object3D|null=mesh;
    while(node&&!node.userData.part)node=node.parent;
    if(!node)return;
    surfaces.push({mesh,part:node.userData.part});
    saved.set(mesh,mesh.material);
  });
  const scanner=sections(surfaces);
  const move=gantry(scene);
  const screen=monitor.getContext("2d")!;
  const shell=new T.MeshPhongMaterial({color:0xa7ddff,emissive:0x285e86,transparent:true,opacity:.39,depthWrite:false});
  const solid=new T.MeshStandardMaterial({color:0xb5cadd,side:T.DoubleSide});
  const systemPaint=new T.MeshStandardMaterial({color:0x35c9b5,emissive:0x084139,side:T.DoubleSide});
  const focus=new T.MeshStandardMaterial({color:0xff8c42,emissive:0x8a3009,side:T.DoubleSide});
  const materials=[shell,solid,systemPaint,focus];
  const planes=[0,1,2].map(()=>new T.Plane());
  const lines=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({
    color:0x80fff4,transparent:true,depthTest:false,depthWrite:false,opacity:.9,
  }));
  lines.renderOrder=5;
  lines.frustumCulled=false;
  scene.add(lines);
  const stack=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({
    color:0x67caff,transparent:true,opacity:.31,depthWrite:false,
  }));
  stack.frustumCulled=false;
  stack.renderOrder=3;
  scene.add(stack);
  let stackAxis=-1,capacity=0;
  const offsets:number[]=[];
  function buildStack(axis:number){
    // Store each layer consecutively so moving backwards just changes the draw range.
    const layers=Array.from({length:steps+1},(_,i)=>scanner.slice(axis,i));
    let count=0;
    layers.forEach((layer,i)=>{
      for(const row of layer)count+=row.points.length;
      offsets[i]=count/3;
    });
    const vertices=new Float32Array(count);
    let offset=0;
    for(const layer of layers)for(const row of layer){
      vertices.set(row.points,offset);
      offset+=row.points.length;
    }
    stack.geometry.dispose();
    stack.geometry=new T.BufferGeometry();
    stack.geometry.setAttribute("position",new T.BufferAttribute(vertices,3));
    stackAxis=axis;
  }
  function draw(){renderer.render(scene,camera);}
  function update(config:Settings){
    const {axis,slice,part,mode,cuts}=config;
    const pos=coordinate(axis,slice[axis]);
    move(axis,pos,config.gantry);
    stack.visible=mode==="Reconstruct";
    if(stack.visible){
      if(stackAxis!==axis)buildStack(axis);
      stack.geometry.setDrawRange(0,offsets[slice[axis]]);
    }
    const rows=scanner.slice(axis,slice[axis]);
    drawSection(screen,axis,rows,part);
    const count=rows.reduce((n,row)=>n+row.points.length,0);
    if(count>capacity){
      capacity=Math.max(count,capacity*2,1024);
      lines.geometry.dispose();
      lines.geometry=new T.BufferGeometry();
      lines.geometry.setAttribute("position",new T.BufferAttribute(new Float32Array(capacity),3).setUsage(T.DynamicDrawUsage));
    }
    let offset=0;
    const attr=lines.geometry.getAttribute("position");
    for(const row of rows){attr.array.set(row.points,offset);offset+=row.points.length;}
    if(attr)attr.needsUpdate=true;
    lines.geometry.setDrawRange(0,count/3);
    lines.visible=count>0;
    const active=planes.filter((p,i)=>{
      const sign=mode==="Section"&&i===0?1:-1;
      p.normal.set(0,0,0).setComponent(i,sign);
      p.constant=-coordinate(i,slice[i])*sign;
      return mode==="Section"?cuts[i]:mode==="Reconstruct"&&axis===i;
    });
    const otherCuts=active.filter(p=>p!==planes[axis]);
    if(lines.material.clippingPlanes?.length!==otherCuts.length)lines.material.needsUpdate=true;
    lines.material.clippingPlanes=otherCuts;
    for(const mat of materials){
      if(mat.clippingPlanes?.length!==active.length)mat.needsUpdate=true;
      mat.clippingPlanes=active;
    }
    for(const surface of surfaces){
      surface.mesh.material=surface.part===part?focus:cores.includes(surface.part)?systemPaint:
        mode==="Section"?solid:shell;
    }
    draw();
    return rows.length>0;
  }
  let preset=0;
  function view(index:number){
    preset=index;
    const [x,y,z,w,h]=[
      [-11,14,16,12.7,11.8],[0,1,16,7,4.4],[-20,0,0,13,5.9],[0,20,.01,8,14],
    ][index];
    camera.position.set(x,y,z);
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(h,w/camera.aspect)/camera.position.length()));
    camera.updateProjectionMatrix();
    orbit.update();
    draw();
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    view(preset);
  }
  resize();
  update(initial);
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  orbit.addEventListener("change",draw);
  return {update,view,center:scanner.center,dispose(){
    observer.disconnect();
    orbit.dispose();
    for(const [mesh,material] of saved)mesh.material=material;
    materials.forEach(m=>m.dispose());
    stack.geometry.dispose();
    stack.material.dispose();
    lines.geometry.dispose();
    lines.material.dispose();
    releaseMeshes(scene);
    renderer.dispose();
  }};
}
