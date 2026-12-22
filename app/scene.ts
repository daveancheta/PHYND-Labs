import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";

import type { FlightAudio } from "./flightAudio";
import { flightCamera } from "./flightCamera";
import { aircraft } from "./aircraft";

export function createScene(canvas:HTMLCanvasElement, audio:()=>FlightAudio | null | undefined){
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(39,1,.1,650);
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.enableZoom=false;
  controls.maxPolarAngle=2.85;
  const {body,prop,turret,setGear,setExtended,update,loadout}=aircraft();
  const sun=new T.DirectionalLight(0xffe6c9,3);
  sun.position.set(-15,24,-12);
  scene.add(body,sun,new T.HemisphereLight(0xe5f5ff,0x798da6,1.65));
  const noise=new ImprovedNoise();
  const ground=new T.Group();
  const standard=new T.MeshStandardMaterial({flatShading:true,vertexColors:true,side:T.DoubleSide});
  const water=new T.Mesh(new T.PlaneGeometry(800,800),new T.MeshStandardMaterial({color:0x186988}));
  water.rotation.x=-Math.PI/2;
  water.position.y=-35;
  scene.add(ground,water);

  const view=flightCamera(camera,controls,body,turret,(x,z)=>{
    ground.updateMatrixWorld();
    const ray=new T.Raycaster(new T.Vector3(x,0,z),new T.Vector3(0,-1,0));
    const hit=ray.intersectObjects(ground.children,false)[0];
    return Math.max(hit?.point.y ?? -35,water.visible ? water.position.y : -Infinity);
  });

  let landscape=0;
  function terrain(id:number){
    landscape=id;
    view.terrainChanged();
    const sky=[0xb7ccdc,0xf7d6af,0xace1ed][id];
    scene.background=new T.Color(sky);
    scene.fog=new T.FogExp2(sky,.008);
    for(const child of ground.children) (child as T.Mesh).geometry.dispose();
    ground.clear();
    const geo=new T.PlaneGeometry(400,600,200,240);
    geo.rotateX(-Math.PI/2);
    const pos=geo.attributes.position, colors=[];
    const palette=[["#284341","#70787d","#f4f6ff"],["#9c4931","#d48c59","#ffe3ae"],["#f6dfac","#388061","#224942"]][id].map(c=>new T.Color(c));
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i);
      const sample=(scale:number)=>T.MathUtils.lerp(noise.noise(x/scale,z/scale,7),noise.noise((x-400)/scale,z/scale,7),x/400+.5);
      const n=sample(65)+.42*sample(24)+.19*sample(9)+.09*sample(4);
      const h=id===0? .78-Math.abs(n)+sample(13)*.12:n+.43;
      pos.setY(i,Math.min(-12,-51+h*[43,25,24][id]));
      const t=T.MathUtils.clamp((h-(id===2?.67:.1))*(id===2?6:1.55),0,1);
      const color=palette[0].clone().lerp(palette[1],Math.min(1,t*1.65)).lerp(palette[2],Math.max(0,(t-.65)/.35));
      colors.push(color.r,color.g,color.b);
    }
    geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    for(const x of [-400,0,400]){
      const tile=new T.Mesh(geo,standard);
      tile.position.x=x;
      ground.add(tile);
    }
    water.visible=id===2;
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
  let speed=.65;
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
    scene.traverse(o=>{
      if(o instanceof T.Mesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}
    });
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
    speed=T.MathUtils.damp(speed,state.throttle,.65,step);
    const distance=(2.1+6*speed)*step;
    const gear=update(elapsed,step,state.playing);
    ground.position.x=(ground.position.x+distance)%400;
    prop.rotation.x+=(11+20*state.throttle)*step;
    body.rotation.x=.11*Math.sin(elapsed*.48);
    body.position.y=.24*Math.sin(elapsed*.72);
    view.update(step,elapsed,distance);
    if(state.playing)audio()?.update(camera,state.throttle,speed,gear,landscape,elapsed);
    else audio()?.active(false);
    renderer.render(scene,camera);
  });
  return state;
}
