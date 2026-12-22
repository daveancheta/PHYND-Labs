import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createBay } from "../hangar/bay";
import { releaseMeshes } from "../releaseMeshes";
import { duration, type Readout } from "./cycle";
import { factoryLine } from "./line";

export function createFactory(canvas:HTMLCanvasElement,report:(data:Readout,playing:boolean)=>void){
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.BasicShadowMap;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(48,1,.04,110);
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.minDistance=2;
  controls.maxPolarAngle=Math.PI/2;
  function draw(){renderer.render(scene,camera);}
  const bay=createBay(scene,draw,"BAY  03");
  bay.key.shadow.mapSize.set(1024,1024);
  const line=factoryLine(scene);
  let preset=0,clock=0,speed=1,frame=0,last=0,lastReport=0,playing=false;
  function view(index:number){
    preset=index;
    const [x,y,z,a,b,c,width,height]=[
      [-14,16,5,-2,0,0,16.7,12.2],
      [-8.8,5.8,10.6,-.9,2.8,5.6,6.5,4.6],
      [11.8,5.1,-6.2,6.7,2.6,.65,5.6,4.7],
      [0,18,.02,0,2,0,12,16.4],
    ][index];
    controls.target.set(a,b,c);
    camera.position.set(x,y,z);
    controls.maxDistance=Math.min(20-b,22-Math.abs(a),22-Math.abs(c));
    controls.update();
    const range=camera.position.distanceTo(controls.target);
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(width/camera.aspect,height)/range));
    camera.updateProjectionMatrix();
    draw();
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    view(preset);
  }
  function render(now=0){
    const data=line.update(clock);
    draw();
    if(!now||!playing||now-lastReport>50){
      report(data,playing);
      lastReport=now;
    }
  }
  function tick(now:number){
    if(last)clock=Math.min(duration,clock+Math.min(.1,(now-last)/1000)*speed);
    last=now;
    if(clock>=duration)playing=false;
    render(now);
    if(playing)frame=requestAnimationFrame(tick);
  }
  function run(active:boolean,time=clock){
    cancelAnimationFrame(frame);
    clock=active&&time>=duration?0:time;
    last=0;
    playing=active;
    render();
    if(active)frame=requestAnimationFrame(tick);
  }
  function key(code:string){
    const v=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    switch(code){
      case "ArrowLeft":v.theta-=.12;break;
      case "ArrowRight":v.theta+=.12;break;
      case "ArrowUp":v.phi-=.1;break;
      case "ArrowDown":v.phi+=.1;break;
      case "+":case "=":v.radius*=.87;break;
      case "-":v.radius*=1.15;break;
      default:return false;
    }
    camera.position.setFromSpherical(v).add(controls.target);
    controls.update();
    return true;
  }
  line.update(0);
  resize();
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  controls.addEventListener("change",draw);
  run(!matchMedia("(prefers-reduced-motion: reduce)").matches);
  return {run,view,key,rate(value:number){speed=value;},dispose(){
    cancelAnimationFrame(frame);
    observer.disconnect();
    controls.dispose();
    bay.dispose();
    releaseMeshes(scene);
    renderer.dispose();
  }};
}
