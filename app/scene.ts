import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { district, streetLevel, districtSize } from "./district";
import { RANGE } from "./environments";
import { createDesert } from "./desert";
import { floorY } from "./rangeLayout";
import { RangeTake, dolly, releaseAt, impactAt, padCut, endAt, type RangePhase } from "./rangeTake";
import { rangeEffects } from "./rangeEffects";
import { thermalDisplay } from "./thermal";
import { createLighting } from "./lighting";
import type { FlightAudio } from "./flightAudio";
import { flightCamera } from "./flightCamera";
import { aircraft } from "./aircraft";

export type Readout = {
  speed: number;
  altitude: number;
  heading: number;
  phase: RangePhase;
  progress: number;
};

function releaseMeshes(group:T.Object3D){
  const resources=new Set<{dispose:()=>void}>();
  group.traverse(o=>{
    if(o instanceof T.InstancedMesh)resources.add(o);
    if(o instanceof T.Mesh){
      resources.add(o.geometry);
      resources.add(o.material);
      if(o.material.map)resources.add(o.material.map);
      if(o.material.normalMap)resources.add(o.material.normalMap);
      if(o.material.roughnessMap)resources.add(o.material.roughnessMap);
    }
  });
  for(const resource of resources)resource.dispose();
}

export function createScene(
  canvas:HTMLCanvasElement,
  audio:()=>FlightAudio | null | undefined,
  environment=RANGE as number,
  report:(data:Readout)=>void=()=>{},
){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
  const maxRatio=Math.min(devicePixelRatio,1.75);
  let ratio=maxRatio;
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene();
  const lighting=createLighting(scene);
  const display=thermalDisplay(renderer);
  const camera=new T.PerspectiveCamera(39,1,.09,1080);
  const controls=new OrbitControls(camera,canvas);
  controls.enableDamping=true;
  controls.dampingFactor=.12;
  controls.enablePan=false;
  controls.enableZoom=false;
  controls.maxPolarAngle=2.85;
  const plane=aircraft();
  const {body,prop,turret,filmProp}=plane;
  body.traverse(part=>{
    if(part instanceof T.Mesh && !part.material.transparent){
      part.castShadow=true;
      part.receiveShadow=true;
    }
  });
  scene.add(body);
  const take=new RangeTake();
  const padPosition=new T.Vector3(), soundPosition=new T.Vector3();
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const baseHeight=()=>landscape===RANGE?floorY:streetLevel;
  const view=flightCamera(camera,controls,body,turret,baseHeight);
  let desert:ReturnType<typeof createDesert> | undefined;
  let effects:ReturnType<typeof rangeEffects> | undefined;
  let city:T.Group | undefined;
  let inspecting=false, landscape=environment, dusk=false, extended=false, loadout=1, thermal=false;
  let elapsed=0, traveled=0, speed=.65, power=.65, gear=0;
  let last=0, visible=false, nextReport=0;
  let launchCue=Infinity, impactCue=Infinity;

  function daylight(value:boolean){
    dusk=value;
    lighting.set(dusk,landscape===RANGE);
    if(landscape===RANGE)desert?.light(lighting.direction);
  }
  function endCut(){
    view.endTake();
    plane.setExtended(extended);
    plane.loadout(loadout);
    launchCue=impactCue=Infinity;
    lighting.frame();
    audio()?.clearCues();
    nextReport=0;
  }
  function resetRange(){
    endCut();
    effects?.reset();
    take.reset();
    traveled=0;
    view.terrainChanged();
  }
  function terrain(id:number){
    resetRange();
    landscape=id;
    if(city){
      scene.remove(city);
      releaseMeshes(city);
      city=undefined;
    }
    if(id===RANGE){
      if(!desert){
        desert=createDesert();
        effects=rangeEffects(desert,filmProp);
      }
      scene.add(desert.root);
    }else{
      if(desert)scene.remove(desert.root);
      city=district(id);
      scene.add(city);
    }
    daylight(dusk);
  }
  terrain(environment);

  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas;
    if(!w || !h)return;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    view.resize();
  }
  resize();
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);

  // Render the same aircraft pose for a given frame in either showing.
  function pose(t:number,engine:number,airspeed:number){
    const bank=.132*Math.sin(t*.39)+.023*Math.sin(t*.83);
    const gust=.0038*Math.sin(t*2.21)+.002*Math.sin(t*3.63);
    body.rotation.set(bank+gust,-.018*Math.sin(t*.39),
      -.012*Math.sin(t*.59)-.048*(engine-airspeed)+gust*.55,"YXZ");
    body.position.y=.14*Math.sin(t*.59)+.034*Math.sin(t*1.24)+.012*Math.sin(t*3.2);
    body.position.z=.24*Math.sin(t*.39);
  }

  function startTake(replay:boolean){
    if(landscape!==RANGE || !desert || !effects)return false;
    const ok=replay?take.replay():take.start({elapsed,power,speed,gear,extended,loadout});
    const snapshot=take.snapshot;
    if(!ok || !snapshot)return false;
    view.beginTake();
    state.playing=true;
    plane.setExtended(snapshot.extended);
    plane.loadout(snapshot.loadout);
    desert.update(0);
    pose(snapshot.elapsed+releaseAt,snapshot.power,snapshot.speed);
    effects.prepare();
    nextReport=0;
    return true;
  }

  function showCut(previous:number){
    const recorded=take.snapshot!;
    const t=take.time;
    desert!.update(t*dolly);
    pose(recorded.elapsed+t,recorded.power,recorded.speed);
    plane.update(recorded.elapsed+t,0,state.playing,recorded.gear);
    turret.rotation.y=.82*Math.sin((recorded.elapsed+t)*.35);
    prop.rotation.x=(recorded.elapsed+t)*(5.2+4.8*recorded.power);
    effects!.update(t);
    effects!.cameraPose(camera,t,reduced.matches);
    desert!.pad.getWorldPosition(padPosition);
    if(t>=padCut)lighting.frame(padPosition);

    // Delay each cue based on the distance from the current audience camera.
    // Delays use the take clock, so pausing and resetting cannot leave a timer.
    if(previous<releaseAt && t>=releaseAt){
      filmProp.getWorldPosition(soundPosition);
      launchCue=t+camera.position.distanceTo(soundPosition)*.004;
    }
    if(previous<impactAt && t>=impactAt)impactCue=t+camera.position.distanceTo(padPosition)*.004;
    if(t>=launchCue){audio()?.cue("launch",take.phase==="replay");launchCue=Infinity}
    if(t>=impactCue){audio()?.cue("impact",take.phase==="replay");impactCue=Infinity}
  }

  const state={
    playing:true,throttle:.65,
    terrain,daylight,resetRange,reset:view.reset,zoom:view.zoom,
    camera(mode:Parameters<typeof view.select>[0]){
      inspecting=mode==="Range";
      view.select(mode);
    },
    drag:view.drag,
    launch:()=>startTake(false),
    replay:()=>startTake(true),
    thermal(value:boolean){thermal=value},
    gear(down:boolean){plane.setGear(down,!state.playing)},
    loadout(value:number){loadout=value;plane.loadout(value)},
    wings(value:boolean){
      extended=value;
      plane.setExtended(value);
      view.extend(value);
    },
    dispose(){
      audio()?.active(false);
      document.removeEventListener("visibilitychange",syncVisibility);
      renderer.setAnimationLoop(null);
      observer.disconnect();
      visibility.disconnect();
      controls.dispose();
      if(desert && !desert.root.parent)scene.add(desert.root);
      releaseMeshes(scene);
      desert?.dispose();
      effects?.dispose();
      lighting.dispose();
      display.dispose();
      renderer.dispose();
    },
  };

  function syncVisibility(){
    last=0;
    if(!visible || document.hidden)audio()?.active(false);
  }
  document.addEventListener("visibilitychange",syncVisibility);
  const visibility=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    syncVisibility();
  });
  visibility.observe(canvas);

  // Respond to sustained pressure instead of resizing on occasional long frames.
  let sampled=0,frameTime=0;
  function adapt(dt:number){
    if(dt<=0 || dt>.12 || !state.playing || take.active)return;
    frameTime+=dt;
    if(++sampled<90)return;
    const average=frameTime/sampled;
    const next=average>.021?Math.max(.8,ratio-.2):
      average<.0177?Math.min(maxRatio,ratio+.1):ratio;
    if(Math.abs(next-ratio)>.01){
      ratio=next;
      renderer.setPixelRatio(ratio);
    }
    frameTime=sampled=0;
  }

  renderer.setAnimationLoop(now=>{
    if(!visible || document.hidden)return;
    const delta=last?(now-last)/1000:0;
    last=now;
    adapt(delta);
    const step=state.playing?Math.min(.06,delta):0;
    const previous=take.time;
    const wasCut=take.active;
    take.advance(step);
    if(wasCut && !take.active)endCut();

    if(take.active){
      showCut(previous);
    }else{
      elapsed+=step;
      power=T.MathUtils.damp(power,state.throttle,3.6,step);
      speed=T.MathUtils.damp(speed,power,.65,step);
      const distance=(2.1+6*speed)*step;
      traveled+=distance;
      gear=plane.update(elapsed,step,state.playing);
      if(city)city.position.x=traveled%districtSize;
      if(desert && landscape===RANGE){
        desert.update(traveled);
        desert.pad.getWorldPosition(padPosition);
        if(inspecting)lighting.frame(padPosition);
        else lighting.frame();
        if(take.phase==="complete")effects!.update(take.time);
      }
      prop.rotation.x=(prop.rotation.x+(5.2+4.8*power)*step)%(2*Math.PI);
      pose(elapsed,power,speed);
      view.update(step,elapsed,distance,padPosition);
    }

    const recording=take.active?take.snapshot:null;
    const shownSpeed=recording?.speed??speed;
    const shownTime=recording?recording.elapsed+take.time:elapsed;
    if(state.playing)audio()?.update(camera,recording?.power??power,shownSpeed,recording?.gear??gear,landscape,shownTime);
    else audio()?.active(false);
    if(now>=nextReport){
      report({
        speed:Math.round(72+shownSpeed*88),
        altitude:Math.round((body.position.y-baseHeight())*3.28084),
        heading:Math.round(270+T.MathUtils.radToDeg(body.rotation.y)),
        phase:take.phase,
        progress:Math.min(1,take.time/endAt),
      });
      nextReport=now+100;
    }
    if(thermal)display.draw(scene,camera,shownTime);
    else renderer.render(scene,camera);
  });
  return state;
}
