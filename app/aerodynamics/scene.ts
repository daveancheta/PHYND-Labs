import * as T from "three";
import { instrumentCamera } from "../instruments/camera";
import type { Frame } from "../instruments/frames";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { aircraft } from "../aircraft";
import { releaseMeshes } from "../releaseMeshes";
import { flow } from "./flow";
import { overlays } from "./overlays";
import { chamber } from "./chamber";
import type { Settings } from "./settings";

export function createTunnel(canvas:HTMLCanvasElement,initial:Settings){
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(48,1,.05,110);
  const lens=instrumentCamera<Settings>(renderer,scene,camera);
  let reviewing=false;
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.minDistance=2;
  const plane=aircraft();
  plane.loadout(0);
  plane.setGear(false,true);
  plane.update(0,0,false);
  scene.add(plane.body);
  chamber(scene);
  const drawFlow=flow(scene);
  const layers=overlays(scene,plane.body);
  let settings=initial,travel=0,frame=0,last=0,preset=0;

  function draw(){
    lens.draw();
  }
  function renderFlow(){
    drawFlow(settings,travel);
    draw();
  }
  function animate(now:number){
    if(last)travel+=Math.min(.08,(now-last)/1000)*settings.speed*.14;
    last=now;
    renderFlow();
    frame=requestAnimationFrame(animate);
  }
  function configure(next:Settings){
    settings=next;
    layers.update(next);
    cancelAnimationFrame(frame);
    last=0;
    renderFlow();
    if(!settings.paused && settings.speed>0 && (settings.lines||settings.vortices||settings.smoke)){
      frame=requestAnimationFrame(animate);
    }
  }

  function view(index:number){
    preset=index;
    const portrait=camera.aspect<1;
    const [x,y,z,tx,tz,halfWidth,halfHeight]=[
      portrait?[-6,10,19,0,1,7.4,9]:[-15,12,14,.85,1.65,11.8,8.5],
      [0,2,19,0,0,9,5.6],
      [0,22,.01,0,0,12,13.6],
      [6,3.5,15,2,9.7,5,3.3],
    ][index];
    controls.target.set(tx,0,tz);
    camera.position.set(x,y,z);
    controls.maxDistance=index===3?17:25;
    controls.maxPolarAngle=Math.PI/2+Math.asin(11/controls.maxDistance);
    const distance=camera.position.distanceTo(controls.target);
    const h=Math.max(halfHeight,halfWidth/camera.aspect);
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(h/distance));
    camera.updateProjectionMatrix();
    controls.update();
    draw();
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    if(reviewing){draw();return;}
    view(preset);
  }
  const instruments={
    thermal:lens.thermal,
    snapshot:(t:number)=>lens.record(t,travel,settings),
    review(saved:Frame<Settings>|null){
      cancelAnimationFrame(frame);
      reviewing=!!saved;
      controls.enabled=!saved;
      lens.preview(saved);
      if(saved){
        layers.update(saved.settings);
        drawFlow(saved.settings,saved.phase);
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
      case "ArrowLeft": v.theta-=.12; break;
      case "ArrowRight": v.theta+=.12; break;
      case "ArrowUp": v.phi-=.1; break;
      case "ArrowDown": v.phi+=.1; break;
      case "+": case "=": v.radius*=.87; break;
      case "-": v.radius*=1.15; break;
      default:return false;
    }
    camera.position.setFromSpherical(v).add(controls.target);
    controls.update();
    return true;
  }
  resize();
  configure(settings);
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  controls.addEventListener("change",draw);
  return {configure,view,key,instruments,dispose(){
    lens.dispose();
    cancelAnimationFrame(frame);
    observer.disconnect();
    controls.dispose();
    layers.dispose();
    releaseMeshes(scene);
    renderer.dispose();
  }};
}
