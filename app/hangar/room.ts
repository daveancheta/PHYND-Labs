import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { anatomy } from "./anatomy";
import type { Mode, Part } from "./parts";
import { aircraft } from "../aircraft";
import { releaseMeshes } from "../releaseMeshes";

export function createHangar(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({canvas, antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene();
  scene.background=new T.Color(0x99bed8);
  let disposed=false;
  const sky=new T.TextureLoader().load("/range/day.webp",()=>{
    if(disposed)return;
    scene.background=sky;
    scene.environment=sky;
    draw();
  });
  sky.mapping=T.EquirectangularReflectionMapping;
  sky.colorSpace=T.SRGBColorSpace;
  scene.environmentIntensity=.38;
  scene.fog=new T.FogExp2(0x1d3042,.019);
  const camera=new T.PerspectiveCamera(40,1,.04,100);
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.minDistance=1.8;
  controls.maxDistance=19;
  controls.maxPolarAngle=Math.PI/2;
  controls.minPolarAngle=.02;
  const plane=aircraft();
  plane.loadout(0);
  plane.setGear(true,true);
  plane.update(0,0,false);
  plane.body.position.y=1.68*plane.body.scale.y;
  plane.body.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=o.receiveShadow=true});
  const exhibit=anatomy(plane);
  scene.add(plane.body);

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
  ctx.font="bold 184px Arial";
  ctx.textAlign="center";
  ctx.fillText("BAY  01",512,194);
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

  function draw(){
    // OrbitControls constrains the camera to the interior of the bay.
    renderer.render(scene,camera);
  }
  function view(index:number){
    const portrait=camera.aspect<1;
    const distance=Math.max(1,1.15/camera.aspect);
    const shots=[
      portrait?[0,1.5,0,-4,5,19]:[0,1.5,3.3,-11,4.4,15],
      [-3.6,1.45,0,-6,1.9,3],
      [0,1.7,3,-3,3.6,7],
      [3.7,2,0,7,3.1,4],
    ];
    const [x,y,z,a,b,c]=shots[index];
    controls.target.set(x,y,z);
    camera.position.set(a,b,c);
    // Fit the full wingspan horizontally, including on portrait screens.
    const halfWidth=portrait ? .405 : .49;
    camera.fov=index ? 40 : T.MathUtils.radToDeg(2*Math.atan(Math.max(.32,halfWidth/camera.aspect)));
    camera.updateProjectionMatrix();
    controls.maxDistance=Math.min(19,19-y,22-Math.abs(z),22-Math.abs(x));
    camera.position.sub(controls.target);
    if(index)camera.position.multiplyScalar(distance);
    else camera.position.setLength(17.5);
    camera.position.add(controls.target);
    controls.update();
    draw();
  }
  let mode:Mode="Cutaway", selected:Part|null=null, spread=1;
  function inspect(next:Mode,part:Part|null,amount:number,frame=true){
    mode=next;
    selected=part;
    spread=amount;
    const bounds=exhibit.arrange(mode,spread,selected);
    if(!frame){ draw(); return; }
    camera.clearViewOffset();
    if(mode==="Exterior"){ controls.minDistance=1.8; view(0); return; }
    const aspect=camera.aspect;
    const wing=part==="left"||part==="right";
    const exploded=mode==="Exploded"&&!part;
    const radius=bounds ? bounds.getSize(new T.Vector3()).length()/2 : exploded?13.7:5.15;
    const center=bounds ? bounds.getCenter(new T.Vector3()) : new T.Vector3(0,exploded?3.8:1.94,0);
    controls.target.copy(center);
    controls.minDistance=Math.min(1.2,radius*.55);
    controls.maxDistance=Math.min(19,20-center.y,22-Math.abs(center.z),22-Math.abs(center.x));
    const direction=exploded ? new T.Vector3(-1,1.38,.16) :
      wing ? new T.Vector3(-1,1,.08) : new T.Vector3(-.16,part?.19:.105,1);
    const distance=Math.min(controls.maxDistance,radius*(mode==="Cutaway"&&!part?2.28:3.3));
    camera.position.copy(direction.setLength(distance)).add(center);
    const width=radius*(exploded?1.35:part?1.22:1.15);
    // Reserve room for the inspection controls below the model.
    const h=canvas.clientHeight, w=canvas.clientWidth;
    const bottom=h<=560 ? 126 : 205;
    const top=h<=560 ? 92 : w<=760 ? 165 : 145;
    const fraction=Math.max(.32,(h-top-bottom)/h);
    const height=radius*(exploded?.84:part?1.13:.46)/fraction;
    camera.setViewOffset(w,h,0,(bottom-top)/2,w,h);
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(width/aspect,height)/distance));
    camera.updateProjectionMatrix();
    controls.update();
    draw();
  }
  const ray=new T.Raycaster();
  function pick(x:number,y:number){
    if(mode==="Exterior"||selected)return;
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),camera);
    const visible:T.Object3D[]=[];
    exhibit.body.traverseVisible(o=>{
      if(o instanceof T.Mesh)visible.push(o);
    });
    let hit:T.Object3D|null=ray.intersectObjects(visible,false)[0]?.object;
    while(hit && !hit.userData.part)hit=hit.parent;
    return hit?.userData.part as Part|undefined;
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    inspect(mode,selected,spread);
  }
  resize();
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  controls.addEventListener("change",draw);
  function keyInput(code:string){
    const v=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    switch(code){
      case "ArrowLeft": v.theta-=.12; break;
      case "ArrowRight": v.theta+=.12; break;
      case "ArrowUp": v.phi-=.1; break;
      case "ArrowDown": v.phi+=.1; break;
      case "+": case "=": v.radius*=.87; break;
      case "-": v.radius*=1.15; break;
      default: return false;
    }
    camera.position.setFromSpherical(v).add(controls.target);
    controls.update();
    return true;
  }
  return {view,inspect,pick,key:keyInput,light(on:boolean){
    scene.environmentIntensity=on?.38:.1;
    key.intensity=on?2.4:.15;
    fill.intensity=on?1.5:.45;
    strip.color.setHex(on?0xe1f6ff:0x587793);
    draw();
  },dispose(){
    disposed=true;
    sky.dispose();
    observer.disconnect();
    controls.dispose();
    key.shadow.dispose();
    releaseMeshes(scene);
    renderer.dispose();
  }};
}
