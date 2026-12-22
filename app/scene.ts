import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { district, streetLevel, districtSize } from "./district";

import type { FlightAudio } from "./flightAudio";
import { flightCamera } from "./flightCamera";
import { aircraft } from "./aircraft";

export function createScene(canvas:HTMLCanvasElement, audio:()=>FlightAudio | null | undefined){
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene();
  // The same sky lights polished metal and fills the horizon behind the terrain.
  const dome=document.createElement("canvas");
  dome.width=512;
  dome.height=256;
  const skyMap=new T.CanvasTexture(dome);
  skyMap.mapping=T.EquirectangularReflectionMapping;
  skyMap.colorSpace=T.SRGBColorSpace;
  scene.environment=skyMap;
  scene.environmentIntensity=.38;
  scene.background=skyMap;
  const camera=new T.PerspectiveCamera(39,1,.1,650);
  const controls=new OrbitControls(camera,canvas);
  controls.enableDamping=true;
  controls.dampingFactor=.12;
  controls.enablePan=false;
  controls.enableZoom=false;
  controls.maxPolarAngle=2.85;
  const {body,prop,turret,setGear,setExtended,update,loadout}=aircraft();
  const sun=new T.DirectionalLight(0xfff1dc,2.25);
  sun.position.set(-15,24,-12);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:12,far:48});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.016;
  sun.shadow.bias=-.00012;
  sun.shadow.radius=2;
  body.traverse(part=>{
    if(part instanceof T.Mesh && !part.material.transparent){
      part.castShadow=true;
      part.receiveShadow=true;
    }
  });
  scene.add(body,sun,new T.HemisphereLight(0xe5f5ff,0x968b7d,1.12));
  const ground=new T.Group();
  scene.add(ground);
  const view=flightCamera(camera,controls,body,turret,()=>streetLevel);
  function clearDistrict(){
    ground.traverse(o=>{
      if(o instanceof T.InstancedMesh){
        o.dispose();
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    ground.clear();
  }
  let landscape=0;
  function terrain(id:number){
    landscape=id;
    view.terrainChanged();
    const sky=[0xb7ccdc,0xf7d6af,0xace1ed,0xc2d1d9][id];
    const ctx=dome.getContext("2d")!;
    const gradient=ctx.createLinearGradient(0,0,0,256);
    gradient.addColorStop(0,["#285386","#406687","#196ca5","#335983"][id]);
    gradient.addColorStop(.37,["#75a4c9","#a3b5c3","#74badd","#91adbe"][id]);
    gradient.addColorStop(.5,"#"+sky.toString(16));
    gradient.addColorStop(.56,"#"+sky.toString(16));
    gradient.addColorStop(1,["#484e49","#965e42","#206675","#657052"][id]);
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,512,256);
    skyMap.needsUpdate=true;
    skyMap.needsPMREMUpdate=true;
    scene.fog=new T.FogExp2(sky,.009);
    clearDistrict();
    ground.add(district(id));
  }
  terrain(0);
  function resize(){
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
    camera.aspect=canvas.clientWidth/canvas.clientHeight;
    camera.updateProjectionMatrix();
    view.resize();
  }
  resize();
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  let last=0,elapsed=0,visible=false;
  let speed=.65, power=.65;
  const state={playing:true,throttle:.65,loadout,terrain,reset:view.reset,zoom:view.zoom,
    camera:view.select,drag:view.drag,
    gear(down:boolean){setGear(down,!state.playing)},
    wings(value:boolean){
      setExtended(value);
      view.extend(value);
    },
    dispose(){
    audio()?.active(false);
    document.removeEventListener("visibilitychange",syncVisibility);
    renderer.setAnimationLoop(null);
    observer.disconnect();
    visibility.disconnect();
    controls.dispose();
    clearDistrict();
    scene.traverse(o=>{
      if(o instanceof T.Mesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}
    });
    sun.shadow.dispose();
    skyMap.dispose();
    renderer.dispose();
  }};
  function syncVisibility(){
    if(!visible || document.hidden)audio()?.active(false);
  }
  document.addEventListener("visibilitychange",syncVisibility);
  const visibility=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    syncVisibility();
  });
  visibility.observe(canvas);
  renderer.setAnimationLoop(now=>{
    const dt=Math.min(.05,(now-last)/1000);
    last=now;
    if(!visible || document.hidden)return;
    const step=state.playing?dt:0;
    elapsed+=step;
    power=T.MathUtils.damp(power,state.throttle,3.6,step);
    speed=T.MathUtils.damp(speed,power,.65,step);
    const distance=(2.1+6*speed)*step;
    const gear=update(elapsed,step,state.playing);
    ground.position.x=(ground.position.x+distance)%districtSize;
    prop.rotation.x=(prop.rotation.x+(5.2+4.8*power)*step)%(2*Math.PI);
    // Slow coordinated banks with a smaller gust response and throttle-induced pitch.
    const bank=.105*Math.sin(elapsed*.39)+.021*Math.sin(elapsed*.83);
    body.rotation.set(bank,-.018*Math.sin(elapsed*.39),-.012*Math.sin(elapsed*.59)-.048*(power-speed),"YXZ");
    body.position.y=.14*Math.sin(elapsed*.59)+.034*Math.sin(elapsed*1.24);
    body.position.z=.24*Math.sin(elapsed*.39);
    view.update(step,elapsed,distance);
    if(state.playing)audio()?.update(camera,power,speed,gear,landscape,elapsed);
    else audio()?.active(false);
    renderer.render(scene,camera);
  });
  return state;
}
