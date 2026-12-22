import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";

import { aircraft } from "./aircraft";

export function createScene(canvas:HTMLCanvasElement){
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

  function terrain(id:number){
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
  let extended=false;
  function reset(){
    camera.position.set(-18,10,14).setLength((extended?1.2:1)*Math.max(20,6+26/camera.aspect));
    controls.update();
  }
  function resize(){
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
    camera.aspect=canvas.clientWidth/canvas.clientHeight;
    camera.updateProjectionMatrix();
    reset();
  }
  resize();
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  let last=0,elapsed=0,visible=false;
  const state={playing:true,loadout,terrain,reset,
    gear(down:boolean){setGear(down,!state.playing)},
    wings(value:boolean){
      if(value===extended)return;
      extended=value;
      setExtended(value);
      camera.position.multiplyScalar(value?1.2:1/1.2);
    },
    zoom(factor:number){
    camera.position.setLength(T.MathUtils.clamp(camera.position.length()*factor,6,100));
  },dispose(){
    renderer.setAnimationLoop(null);
    observer.disconnect();
    visibility.disconnect();
    controls.dispose();
    scene.traverse(o=>{
      if(o instanceof T.Mesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}
    });
    renderer.dispose();
  }};
  const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting});
  visibility.observe(canvas);
  renderer.setAnimationLoop(now=>{
    const dt=Math.min(.05,(now-last)/1000);
    last=now;
    if(!visible)return;
    if(state.playing)elapsed+=dt;
    update(elapsed,state.playing?dt:0,state.playing);
    ground.position.x=(elapsed*6)%400;
    turret.rotation.y=.82*Math.sin(elapsed*.35);
    prop.rotation.x=elapsed*24;
    body.rotation.x=.11*Math.sin(elapsed*.48);
    body.position.y=.24*Math.sin(elapsed*.72);
    controls.maxPolarAngle=Math.acos(-Math.min(.95,10/camera.position.length()));
    controls.update();
    renderer.render(scene,camera);
  });
  return state;
}
