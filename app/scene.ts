import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";

function aircraft(){
  const body = new T.Group();
  const silver = new T.MeshStandardMaterial({color:0xb6bdc5, metalness:.32, roughness:.52,side:T.DoubleSide});
  const dark = new T.MeshStandardMaterial({color:0x242f3a});
  const glass = new T.MeshStandardMaterial({color:0x153042,roughness:.12});
  function oval(x:number,y:number,z:number,a:number,b:number,c:number,material:T.Material=silver){
    const part=new T.Mesh(new T.SphereGeometry(1,32,18),material);
    part.scale.set(a,b,c);
    part.position.set(x,y,z);
    body.add(part);
    return part;
  }
  // Longitudinal stations describe the changing fuselage radius and centerline.
  const stations=[[-5,0,.02],[-4.8,.07,.34],[-4.3,.16,.59],[-3.55,.19,.69],[-2.8,.11,.63],[-2,0,.54],[0,0,.5],[2,0,.38],[4.5,0,.21]];
  const curve=new T.CatmullRomCurve3(stations.map(([x,y,r])=>new T.Vector3(x,y,r)));
  const vertices=[],faces=[];
  for(let i=0;i<=80;i++){
    const {x,y,z:r}=curve.getPoint(i/80);
    for(let j=0;j<40;j++){
      const angle=j*Math.PI/20;
      vertices.push(x,y+r*Math.cos(angle),r*Math.sin(angle)*.86);
      const a=i*40+j,b=i*40+(j+1)%40;
      if(i<80) faces.push(a,b,a+40,b,b+40,a+40);
    }
  }
  const hull=new T.BufferGeometry();
  hull.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  hull.setIndex(faces);
  hull.computeVertexNormals();
  body.add(new T.Mesh(hull,silver));
  oval(-3.81,-.53,0,.38,.39,.38);
  oval(-4.08,-.64,.08,.13,.18,.2,glass);
  oval(-3.98,-.66,.27,.1,.1,.1,dark);
  oval(3,.29,0,1.54,.36,.34);
  oval(2,.45,0,.38,.19,.24,dark);
  oval(-5,0,0,.54,.018,.018,dark);
  oval(4.63,.07,0,.46,.22,.22,dark);
  const prop=new T.Group();
  prop.position.set(4.62,.07,0);
  body.add(prop);
  for(let i=0;i<3;i++){
    const blade=oval(0,0,0,.055,.79,.105,dark);
    const angle=i*Math.PI*2/3;
    blade.position.set(0,.81*Math.cos(angle),.81*Math.sin(angle));
    blade.rotation.x=angle;
    prop.add(blade);
  }
  for(const side of [-1,1]){
    const wing=new T.BoxGeometry(1,.17,10,1,1,1);
    const pos=wing.attributes.position;
    for(let i=0;i<pos.count;i++){
      const t=pos.getZ(i)/10+.5;
      pos.setXYZ(i,pos.getX(i)*(1.65-t)+.45*t,pos.getY(i)*(1-.6*t)+.28*t,side*t*10);
    }
    wing.computeVertexNormals();
    body.add(new T.Mesh(wing,silver));
    const fin=new T.Mesh(new T.BoxGeometry(1.04,.104,3.35),silver);
    fin.rotation.set(-side*.74,side*.27,0);
    fin.position.set(3.75,1.05,side*1.15);
    body.add(fin);
    oval(.47,.27,side*10,.17,.047,.05,new T.MeshBasicMaterial({color:side===1?0xff4422:0x45ffbd}));
    oval(3,.23,side*.32,.56,.12,.094,dark);
  }
  return {body,prop};
}

export function createScene(canvas:HTMLCanvasElement){
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(39,1,.1,650);
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.enableZoom=false;
  controls.maxPolarAngle=1.69;
  const {body,prop}=aircraft();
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
  function reset(){
    camera.position.set(-18,10,14).setLength(Math.max(23,30/camera.aspect));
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
  const state={playing:true,terrain,reset,zoom(factor:number){
    camera.position.setLength(T.MathUtils.clamp(camera.position.length()*factor,9,100));
  },dispose(){
    renderer.setAnimationLoop(null);
    observer.disconnect();
    visibility.disconnect();
    controls.dispose();
    scene.traverse(o=>{
      if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose();}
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
    ground.position.x=(elapsed*6)%400;
    prop.rotation.x=elapsed*24;
    body.rotation.x=.11*Math.sin(elapsed*.48);
    body.position.y=.24*Math.sin(elapsed*.72);
    controls.update();
    renderer.render(scene,camera);
  });
  return state;
}

