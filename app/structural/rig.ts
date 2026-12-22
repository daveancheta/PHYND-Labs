import * as T from "three";
import { aircraft } from "../aircraft";
import type { Settings } from "./settings";

// Prescribed animation curves in scene units. No physical load data is used.
export function motion(settings:Settings,phase:number){
  const amount=settings.amplitude/100;
  const pulse=Math.sin(Math.PI*phase)**2;
  const ripple=settings.vibration/100*Math.sin(phase*Math.PI*32)*.24;
  const bend=settings.test==="Wing flex" ? amount*pulse*(1.55+ripple) : 0;
  const compression=settings.test==="Landing gear" ? amount*.31*pulse**3 : 0;
  return {bend,compression};
}

export function testRig(scene:T.Scene){
  const plane=aircraft(true);
  plane.setGear(true,true);
  plane.loadout(0);
  plane.update(0,0,false);
  scene.add(plane.body);
  plane.body.updateMatrixWorld(true);
  plane.body.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=o.receiveShadow=true});
  const {wings,wingHardware,gear}=plane.assemblies;
  const stress=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{amount:{value:0},isGear:{value:false}},
    vertexShader:`
      varying vec3 p;
      varying vec3 n;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        p=world.xyz;
        n=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      uniform float amount;
      uniform bool isGear;
      varying vec3 p;
      varying vec3 n;
      void main(){
        float band=isGear ? .32+.68*exp(-pow(abs(p.y-.94)*2.4,2.)) :
          1.-.92*smoothstep(.35,9.9,abs(p.z));
        float t=clamp(amount*band,0.,1.);
        vec3 c=mix(vec3(.015,.09,.92),vec3(.02,.68,1.),smoothstep(0.,.25,t));
        c=mix(c,vec3(.1,.88,.35),smoothstep(.25,.5,t));
        c=mix(c,vec3(1.,.72,.06),smoothstep(.5,.75,t));
        c=mix(c,vec3(1.,.06,.01),smoothstep(.75,1.,t));
        gl_FragColor=vec4(c*(.66+.34*abs(normalize(n).z)),1.);
        #include <colorspace_fragment>
      }`,
  });
  const finishes=new Map<T.Mesh,{original:T.Material,leg:boolean}>();
  const deformers:Array<(bend:number)=>void>=[];
  const v=new T.Vector3();
  for(const group of [...wings,...wingHardware,gear]){
    group.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      const leg=group===gear;
      if(!o.material.transparent)finishes.set(o,{original:o.material,leg});
      if(leg)return;
      const position=o.geometry.getAttribute("position") as T.BufferAttribute;
      const start=position.clone();
      const localUp=new T.Vector3(0,1,0).applyMatrix3(new T.Matrix3().setFromMatrix4(o.matrixWorld).invert());
      const weights=new Float32Array(position.count);
      for(let i=0;i<position.count;i++){
        v.fromBufferAttribute(start,i).applyMatrix4(o.matrixWorld);
        weights[i]=Math.min(1,Math.abs(v.z)/9.92)**2;
      }
      o.frustumCulled=false;
      position.setUsage(T.DynamicDrawUsage);
      deformers.push(bend=>{
        for(let i=0;i<position.count;i++){
          v.fromBufferAttribute(start,i).addScaledVector(localUp,bend*weights[i]);
          position.setXYZ(i,v.x,v.y,v.z);
        }
        position.needsUpdate=true;
        o.geometry.computeVertexNormals();
      });
    });
  }

  const steel=new T.MeshStandardMaterial({color:0x263a48,metalness:.55});
  const chrome=new T.MeshStandardMaterial({color:0xcbdde5,metalness:.72,roughness:.27});
  const paint=new T.MeshStandardMaterial({color:0xed8836});
  const stands=new T.Group();
  scene.add(stands);
  function cylinder(parent:T.Group,material:T.Material,r:number,h:number,y:number){
    const part=new T.Mesh(new T.CylinderGeometry(r,r,h,28),material);
    part.position.y=y;
    part.castShadow=true;
    parent.add(part);
    return part;
  }
  const rams=[-1,1].map(sign=>{
    const mount=new T.Group();
    stands.add(mount);
    mount.position.set(.39,0,sign*8.3);
    cylinder(mount,steel,.52,.12,.06);
    cylinder(mount,paint,.21,1.22,.72);
    cylinder(mount,steel,.235,.12,1.3);
    const ram=cylinder(mount,chrome,.12,1,1.5);
    const pad=new T.Mesh(new T.BoxGeometry(.54,.085,.42),steel);
    mount.add(pad);
    return {ram,pad,sign};
  });
  const platforms=new T.Group();
  scene.add(platforms);
  for(const [x,z] of [[-2.835,0],[.65,1.21],[.65,-1.21]]){
    const base=new T.Group();
    platforms.add(base);
    base.position.set(x,0,z);
    cylinder(base,paint,.58,.09,.045);
    cylinder(base,steel,.53,.03,.105);
  }
  let previous=-1;
  function update(settings:Settings,phase:number){
    const {bend,compression}=motion(settings,phase);
    const leg=settings.test==="Landing gear";
    plane.body.visible=settings.test!=="Materials";
    stands.visible=settings.test==="Wing flex";
    platforms.visible=leg;
    if(!plane.body.visible)return;
    plane.body.position.y=(1.68-compression)*plane.body.scale.y+(leg?.12:0);
    plane.compressGear(compression);
    if(bend!==previous){
      for(const deform of deformers)deform(bend);
      previous=bend;
    }
    for(const {ram,pad,sign} of rams){
      const y=1.906+bend*(8.3/9.92)**2;
      ram.scale.y=y-1.26;
      ram.position.y=(y+1.26)/2;
      pad.position.y=y;
      pad.rotation.x=-sign*(.026+bend*.17);
    }
    stress.uniforms.amount.value=leg?compression/.31:bend/1.55;
    stress.uniforms.isGear.value=leg;
    for(const [mesh,info] of finishes)mesh.material=settings.stress&&info.leg===leg?stress:info.original;
  }
  return {update,dispose(){
    for(const [mesh,info] of finishes)mesh.material=info.original;
    stress.dispose();
  }};
}
