import { createBay } from "./bay";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { anatomy } from "./anatomy";
import type { Mode, Part, Hit } from "./parts";
import { aircraft } from "../aircraft";
import { releaseMeshes } from "../releaseMeshes";

export function createHangar(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({canvas, antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene();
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

  const bay=createBay(scene,draw);
  const {key,fill,strip}=bay;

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
  let panels:readonly number[]|undefined;
  let powerFrame=0;
  function pulse(now:number){
    exhibit.circuits.tick(now);
    draw();
    powerFrame=requestAnimationFrame(pulse);
  }
  function inspect(next:Mode,part:Part|null,amount:number,frame=true,angles=panels){
    panels=angles;
    mode=next;
    selected=part;
    spread=amount;
    const bounds=exhibit.arrange(mode,spread,selected,panels);
    cancelAnimationFrame(powerFrame);
    if(exhibit.circuits.root.visible){
      exhibit.circuits.tick(0);
      if(!matchMedia("(prefers-reduced-motion: reduce)").matches)powerFrame=requestAnimationFrame(pulse);
    }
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
    const bottom=h<=560 ? 148 : w<=760 ? 262 : 220;
    const top=h<=560 ? 100 : 145;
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
    for(const child of exhibit.body.children){
      if(child===exhibit.ghost||child===exhibit.circuits.root)continue;
      child.traverseVisible(o=>{if(o instanceof T.Mesh)visible.push(o);});
    }
    let hit:T.Object3D|null=ray.intersectObjects(visible,false)[0]?.object;
    while(hit && !hit.userData.part && hit.userData.panel===undefined)hit=hit.parent;
    return (hit?.userData.panel??hit?.userData.part) as Hit|undefined;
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
  return {view,inspect,pick,key:keyInput,branch(channel:Parameters<typeof exhibit.circuits.select>[0]){
    exhibit.circuits.select(channel);
    draw();
  },light(on:boolean){
    scene.environmentIntensity=on?.38:.1;
    key.intensity=on?2.4:.15;
    fill.intensity=on?1.5:.45;
    strip.color.setHex(on?0xe1f6ff:0x587793);
    draw();
  },dispose(){
    cancelAnimationFrame(powerFrame);
    bay.dispose();
    observer.disconnect();
    controls.dispose();
    releaseMeshes(scene);
    renderer.dispose();
  }};
}
