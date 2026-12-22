import * as T from "three";
import { wave } from "./settings";
import { particleMap, particlePool } from "../rangeParticles";
import type { Settings } from "./settings";

const {sin,cos,exp,abs}=Math;
const {smoothstep}=T.MathUtils;

// These hand-drawn flow paths illustrate the visible effects separately from
// the aircraft mesh. All coordinates and time scales are display units.
export function flow(scene:T.Scene){
  const lanes=[-11.6,-9,-7,-5,-3,-1.6,-.65,0,.65,1.6,3,5,7,9,11.6];
  const smoke=particlePool(600,particleMap(),false);
  scene.add(smoke.mesh);
  const point=new T.Vector3();
  function trace(x:number,z:number,side:number,wake:number,time:number,rough:number){
    const center=exp(-z*z*.85);
    const nose=exp(-((x+3.5)**2)*.24);
    const foil=exp(-((x-.04*abs(z))**2)*.5);
    const strength=rough*(.12+.62*smoothstep(x,-1,9));
    const phase=x*1.9+z*3.1-time*3.8;
    const height=.12+.02*abs(z)+side*(.31+.3*foil+center*(.86*nose+.62*exp(-x*x*.13)));
    point.set(x,height+strength*wave(phase),
      z+strength*.52*cos(phase+side));
    if(wake){
      const r=(.09+.63*smoothstep(x,.55,10))*wake;
      const angle=side*(x*2.45-time*4)+wake*6;
      point.y=.28-x*.046+r*sin(angle)+strength*.36*sin(phase);
      point.z=side*10+r*cos(angle)+strength*.25*cos(phase);
    }
    return point;
  }

  function strands(wake:boolean){
    const steps=wake?144:108;
    const count=wake?6:lanes.length*2;
    const geometry=new T.BufferGeometry();
    const position=new T.BufferAttribute(new Float32Array(steps*count*3),3);
    const brightness=new T.BufferAttribute(new Float32Array(steps*count),1);
    const indices:number[]=[];
    for(let j=0;j<count;j++)for(let i=1;i<steps;i++)indices.push(j*steps+i-1,j*steps+i);
    geometry.setIndex(indices);
    geometry.setAttribute("position",position.setUsage(T.DynamicDrawUsage));
    geometry.setAttribute("brightness",brightness.setUsage(T.DynamicDrawUsage));
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{tint:{value:new T.Color(wake?0xff9955:0x63d9ff)}},
      vertexShader:`
        attribute float brightness;
        varying float lightness;
        void main(){
          lightness=brightness;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform vec3 tint;
        varying float lightness;
        void main(){
          gl_FragColor=vec4(tint,lightness);
          #include <colorspace_fragment>
        }`,
    });
    const mesh=new T.LineSegments(geometry,mat);
    mesh.frustumCulled=false;
    scene.add(mesh);
    return (enabled:boolean,time:number,travel:number,rough:number)=>{
      mesh.visible=enabled;
      if(!enabled)return;
      for(let j=0;j<count;j++){
        const side=j%2?1:-1;
        const z=wake?side*10:lanes[Math.floor(j/2)];
        for(let i=0;i<steps;i++){
          const t=i/(steps-1), x=wake?.55+t*14:-16+t*32;
          const p=trace(x,z,side,wake?1-.22*Math.floor(j/2):0,time,rough);
          const index=j*steps+i;
          const pulse=(.5+.5*cos((x-travel)*1.25+j*1.62))**7;
          const fade=(wake?1:smoothstep(t,0,.1))*(1-smoothstep(t,.82,1));
          position.setXYZ(index,p.x,p.y,p.z);
          brightness.setX(index,fade*((wake?.42:.24)+.76*pulse));
        }
      }
      position.needsUpdate=brightness.needsUpdate=true;
    };
  }
  const streams=strands(false), vortices=strands(true);
  return (config:Settings,travel:number)=>{
    const moving=config.speed>0, rough=config.turbulence/100, time=travel*.21;
    streams(moving&&config.lines,time,travel,rough);
    vortices(moving&&config.vortices,time,travel,rough);
    if(moving&&config.smoke){
      for(const z of [-7,-3,0,3,7]){
        for(let i=0;i<112;i++){
          const t=((i*32/112+travel)%32)/32;
          const x=t*32-16;
          const p=trace(x,z,i%2?1:-1,0,time,rough);
          const density=(.68+.32*sin(i*.41+z))*(1-smoothstep(t,.67,1))*smoothstep(t,0,.08);
          smoke.put(x,p.y,p.z,.45+t*(.9+rough),0xe1f4ff,density*.56,i+time*.8,.18);
        }
      }
    }
    smoke.flush();
  };
}
