import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";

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
  const noise=new ImprovedNoise();
  const ground=new T.Group();
  const standard=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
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
    const ctx=dome.getContext("2d")!;
    const gradient=ctx.createLinearGradient(0,0,0,256);
    gradient.addColorStop(0,["#285386","#406687","#196ca5"][id]);
    gradient.addColorStop(.37,["#75a4c9","#a3b5c3","#74badd"][id]);
    gradient.addColorStop(.5,"#"+sky.toString(16));
    gradient.addColorStop(.56,"#"+sky.toString(16));
    gradient.addColorStop(1,["#484e49","#965e42","#206675"][id]);
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,512,256);
    skyMap.needsUpdate=true;
    skyMap.needsPMREMUpdate=true;
    scene.fog=new T.FogExp2(sky,.008);
    (ground.children[0] as T.Mesh | undefined)?.geometry.dispose();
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
    // Smooth both edges of the repeated tile with the same normal.
    const normals=geo.attributes.normal;
    const a=new T.Vector3(),b=new T.Vector3();
    for(let row=0;row<=240;row++){
      const i=row*201;
      a.fromBufferAttribute(normals,i).add(b.fromBufferAttribute(normals,i+200)).normalize();
      for(const index of [i,i+200])normals.setXYZ(index,a.x,a.y,a.z);
    }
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
    ground.position.x=(ground.position.x+distance)%400;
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
