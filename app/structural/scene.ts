import * as T from "three";
import { instrumentCamera } from "../instruments/camera";
import type { Frame } from "../instruments/frames";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createBay } from "../hangar/bay";
import { releaseMeshes } from "../releaseMeshes";
import { testRig } from "./rig";
import { specimenTable } from "./samples";
import { duration, type Settings } from "./settings";

export function createLab(canvas:HTMLCanvasElement,initial:Settings,report:(phase:number)=>void){
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.BasicShadowMap;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(42,1,.03,100);
  const lens=instrumentCamera<Settings>(renderer,scene,camera);
  let reviewing=false;
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.maxPolarAngle=Math.PI/2;
  function draw(){lens.draw();}
  const bay=createBay(scene,draw,"BAY  02");
  bay.key.shadow.mapSize.set(1024,1024);
  const rig=testRig(scene);
  const samples=specimenTable(scene);
  let settings=initial,phase=.45,frame=0,last=0,lastReport=0;
  function view(){
    const gear=settings.test==="Landing gear";
    const material=settings.test==="Materials";
    controls.target.set(0,material?1.23:gear?.87:2.05,0);
    if(material)camera.position.set(1.5,3.8,3.7);
    else if(gear)camera.position.set(-4.2,1.12,6.8);
    else camera.position.set(-17,5,4);
    const width=material?1.7:gear?4:11.7;
    const height=material?1.15:gear?2.1:4.35;
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(width/camera.aspect,height)/camera.position.distanceTo(controls.target)));
    camera.updateProjectionMatrix();
    controls.minDistance=material?.65:1.7;
    controls.maxDistance=18;
    controls.update();
    draw();
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    if(reviewing){draw();return;}
    view();
  }
  function render(){
    rig.update(settings,phase);
    samples(settings.test==="Materials",settings.sample);
    draw();
  }
  function animate(now:number){
    if(last)phase=(phase+Math.min(.1,(now-last)/1000)*settings.speed/duration)%1;
    last=now;
    render();
    if(now-lastReport>50){report(phase);lastReport=now;}
    frame=requestAnimationFrame(animate);
  }
  function configure(next:Settings,time?:number){
    const changed=settings.test!==next.test;
    settings=next;
    cancelAnimationFrame(frame);
    last=0;
    if(time!==undefined)phase=time;
    else if(changed)phase=.45;
    if(changed)view();
    render();
    report(phase);
    if(!settings.paused&&settings.test!=="Materials")frame=requestAnimationFrame(animate);
  }
  const instruments={
    thermal:lens.thermal,
    snapshot:(t:number)=>lens.record(t,phase,settings),
    review(saved:Frame<Settings>|null){
      cancelAnimationFrame(frame);
      reviewing=!!saved;
      controls.enabled=!saved;
      lens.preview(saved);
      if(saved){
        rig.update(saved.settings,saved.phase);
        samples(saved.settings.test==="Materials",saved.settings.sample);
        draw();
      }else{
        configure(settings);
      }
    },
  };
  function key(code:string){
    if(reviewing)return false;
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
  rig.update(initial,phase);
  samples(false,0);
  resize();
  configure(initial);
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  controls.addEventListener("change",draw);
  return {view,configure,key,instruments,dispose(){
    lens.dispose();
    cancelAnimationFrame(frame);
    observer.disconnect();
    controls.dispose();
    rig.dispose();
    bay.dispose();
    releaseMeshes(scene);
    renderer.dispose();
  }};
}
