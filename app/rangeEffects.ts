import * as T from "three";
import { randomStream } from "./rangeLayout";
import { particleMap, particlePool } from "./rangeParticles";
import { releaseAt, chaseCut, padCut, impactAt, dolly } from "./rangeTake";
import type { createDesert } from "./desert";

const {clamp,smoothstep,lerp}=T.MathUtils;
const V=T.Vector3;
const duration=impactAt-releaseAt;
const trailCount=84;

function scorchMark(){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=384;
  const ink=canvas.getContext("2d")!;
  const random=randomStream(863);
  ink.translate(192,192);
  const burn=ink.createRadialGradient(0,0,5,0,0,180);
  burn.addColorStop(0,"#130d09");
  burn.addColorStop(.35,"#241711ed");
  burn.addColorStop(.58,"#332017ab");
  burn.addColorStop(1,"#24171100");
  ink.fillStyle=burn;
  ink.fillRect(-192,-192,384,384);
  ink.fillStyle="#140f0c";
  for(let i=0;i<1700;i++){
    ink.rotate(random()*Math.PI*2);
    ink.globalAlpha=.15+.5*random();
    ink.fillRect(random()*126,0,random()*random()*66,random()*2.5);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const mark=new T.Mesh(new T.PlaneGeometry(16,16).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:1}));
  mark.position.y=.049;
  mark.renderOrder=2;
  return mark;
}

export function rangeEffects(desert:ReturnType<typeof createDesert>, props:T.Group[]) {
  const {pad,subject}=desert;
  const stage=new T.Group();
  pad.add(stage);
  const stamp=particleMap();
  const smoke=particlePool(220,stamp,false);
  const flame=particlePool(68,stamp,true);
  const scorch=scorchMark();
  const copies=props.map(prop=>{
    const copy=prop.clone();
    copy.visible=false;
    stage.add(copy);
    return copy;
  });
  let mounted=props[0], flying=copies[0];
  // Art direction only. The three bomb cuts share a scale, with different dust and wind.
  const looks=[
    {scale:.7,drift:1.1,lift:1,dust:0xdcb07e},
    {scale:1,drift:.85,lift:1.24,dust:0xd8ac78},
    {scale:1,drift:1.5,lift:.78,dust:0xc89f77},
    {scale:1,drift:-1.15,lift:1.05,dust:0xe1bd8c},
  ];
  let look=looks[0], bomb=false, offset=0;
  const flash=new T.PointLight(0xffa644,0,28,2);
  flash.position.y=3.7;
  const fragments=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({
    color:0x312921,metalness:.46,roughness:.75,
  }),36);
  fragments.frustumCulled=false;
  pad.add(flash);
  stage.add(smoke.mesh,flame.mesh,fragments,scorch);

  const random=randomStream(419);
  const randoms=Array.from({length:trailCount},()=>{
    const angle=random()*Math.PI*2;
    return {x:Math.cos(angle),z:Math.sin(angle),a:random(),b:random(),c:random(),angle};
  });
  const shellMaterials: {material:T.MeshStandardMaterial; original:T.Color}[]=[];
  subject.traverse(o=>{
    if(o instanceof T.Mesh)shellMaterials.push({material:o.material,original:o.material.color.clone()});
  });

  const path=new T.CatmullRomCurve3([
    new V(), new V(64,60,-9), new V(43,48,-7),
    new V(21,27,-4), new V(0,1.15,0),
  ]);
  const trail=Array.from({length:trailCount},()=>new V());
  const axis=new V(-1,0,0), tangent=new V(), tail=new V(), debris=new T.Object3D();
  const aim=new V(),relative=new V(),origin=new V();

  // Build a film strip once from the pose at release. The second showing
  // uses the same strip, including all turbulence and particle offsets.
  function prepare(loadout:number,replay:boolean){
    mounted.visible=true;
    flying.visible=false;
    const index=Math.max(0,loadout-2);
    mounted=props[index];
    flying=copies[index];
    look=looks[index];
    bomb=index>0;
    if(!replay)offset=Math.floor(random()*trailCount);
    pad.getWorldPosition(origin);
    mounted.getWorldPosition(path.points[0]).sub(origin);
    path.points[0].x-=dolly*releaseAt;
    const start=path.points[0];
    for(let i=1;i<4;i++){
      const u=i/4;
      path.points[i].set(start.x*(1-u),lerp(start.y,1.15,bomb?u*u:u**1.48),start.z*(1-u));
    }
    for(let i=0;i<trailCount;i++)path.getPoint(i/trailCount,trail[i]);
  }

  function launch(t:number){
    const u=clamp((t-releaseAt)/duration,0,1);
    mounted.visible=t<releaseAt;
    flying.visible=t>=releaseAt && t<impactAt;
    path.getPoint(u,flying.position);
    path.getTangent(u,tangent);
    flying.quaternion.setFromUnitVectors(axis,tangent);
    if(bomb)return;
    const burn=1-smoothstep(u,.48,.7);
    if(flying.visible && burn>0){
      tail.copy(flying.position).addScaledVector(tangent,-.78);
      flame.put(tail.x,tail.y,tail.z,2.6,0xff731f,.48*burn,0,1);
      for(let i=0;i<8;i++){
        tail.addScaledVector(tangent,-.15);
        flame.put(tail.x,tail.y,tail.z,.67-i*.048,i<3?0xfff2ba:0xff7c21,(.92-i*.08)*burn,0,1);
      }
    }
    for(let i=0;i<trailCount;i++){
      const age=t-releaseAt-duration*i/trailCount;
      if(i/trailCount>=.7 || age<=0 || age>3.25)continue;
      const p=trail[i],r=randoms[i];
      const spread=Math.sqrt(age)*(.6+r.b);
      smoke.put(p.x+age*.43,p.y+r.x*spread+age*.42,p.z+spread*r.z,
        .68+spread*3.6,0xf6ecdc,(1-smoothstep(age,.02,3.25))*.65*(1-smoothstep(i/trailCount,.48,.7)),r.angle+age*.87,.16);
    }
  }

  function blast(age:number){
    const {scale,drift,lift,dust}=look;
    const hot=1-smoothstep(age,0,bomb?.55:.31);
    const settle=smoothstep(age,0,.46);
    flash.intensity=age<0?0:scale*540*hot*hot+800*(1-smoothstep(age,0,.16));
    scorch.visible=age>=0;
    scorch.scale.setScalar(scale*(.25+.75*settle));
    subject.scale.y=1-(bomb?.62:.24)*settle;
    for(const {material,original} of shellMaterials)material.color.copy(original).multiplyScalar(1-.82*settle);
    fragments.visible=age>=0;
    if(age<0 || age>21)return;
    if(hot>0){
      flame.put(0,2,0,24*scale,0xffb039,hot*.68,0,1);
      flame.put(0,2.6,0,17*scale,0xfff5d9,1-smoothstep(age,.03,.3),0,1);
    }
    // A rolling dust skirt and a darker plume that lifts and drifts downwind.
    for(let i=0;i<60;i++){
      const r=randoms[(i+offset)%trailCount];
      const radius=(1-Math.exp(-age*1.6))*scale*(7+9*r.a)/Math.sqrt(lift);
      const size=(.46+.65*r.c)*(1+Math.sqrt(age)*6);
      smoke.put(r.x*radius, .4+Math.sqrt(age)*r.b*1.48, r.z*radius,
        size*scale,dust,.79*(1-smoothstep(age,.28,4.1+r.c*2)),r.angle-age*.37,.09);
      const life=age-r.b*r.b*8.5;
      if(life>=0){
        const width=(1-Math.exp(-life*.76))*5*r.c;
        smoke.put(r.x*width+life*drift,1.4+life*lift*(3+r.a*2.4),r.z*width+life*.4,
          scale*(3.8+Math.sqrt(life)*6.4), i%3===0?0x71645c:0x383537,
          (.85-.34*r.b)*(1-smoothstep(life,2.7,10))*smoothstep(age,.07,.57),
          r.angle+life*.46,.06);
      }
      if(i<27){
        const bloom=1-smoothstep(age,.08,scale*(.47+.43*r.b));
        const w=(1-Math.exp(-age*6))*scale*(1.28+3.43*r.c);
        flame.put(w*r.x,1.25+age*(2+6*r.b),w*r.z,(2.3+5*r.a)*(.35+settle),
          i%4===0?0xffd26a:0xff4c08,bloom*(.78+.18*Math.sin(i+age*23)),r.angle+age*1.74);
      }
      if(i<10){
        flame.put(1.6*r.x,1.1+r.b*Math.abs(Math.cos(age*6+i)),r.z,
          1.6+1.1*Math.sin(age*8+i),0xff6209,.66*(1-smoothstep(age,1.8,7)),age*3+i);
      }
      if(i<36 && age<3.2){
        const phase=Math.min(1,age/(.72+r.a*2.2));
        const reach=scale*(2.5+r.c*12)*phase;
        const height=(3.4+7*r.b)*Math.sin(phase*Math.PI)+1.6*(1-phase);
        const size=.05+.22*r.c;
        debris.position.set(reach*r.x,height+.12,reach*r.z);
        debris.rotation.set(phase*12,r.angle+phase*8,phase*16);
        debris.scale.set(size*1.6,size*.38,size*.89);
        debris.updateMatrix();
        fragments.setMatrixAt(i,debris.matrix);
        if(i<20)flame.put(reach*r.x,height+.12,reach*r.z,.57,0xff9a32,1-phase,0,1);
      }
    }
    if(age<3.2)fragments.instanceMatrix.needsUpdate=true;
  }

  function update(time:number){
    stage.visible=true;
    if(time<impactAt+3.25)launch(time);
    else {flying.visible=false;mounted.visible=false;}
    blast(time-impactAt);
    smoke.flush();
    flame.flush();
  }

  function cameraPose(camera:T.PerspectiveCamera,time:number,reducedMotion:boolean){
    pad.getWorldPosition(origin);
    const wide=Math.max(1,1.25/camera.aspect);
    let fov=44;
    if(time<chaseCut){
      const pan=smoothstep(time,releaseAt,chaseCut);
      camera.position.set(5.9-time*2.16,-1.8+.56*time,9.6+3*(wide-1));
      aim.set(-.6,-.3,2.6);
      relative.copy(flying.position).add(origin);
      aim.lerp(relative,.88*pan);
      fov=49;
    }else if(time<padCut){
      const cut=(time-chaseCut)/(padCut-chaseCut);
      camera.position.set(7+cut*3,4+cut*7,9*wide).add(flying.position).add(origin);
      aim.copy(flying.position).add(origin).addScaledVector(tangent,2.2);
      fov=39+cut*10;
    }else{
      const age=time-impactAt;
      const sweep=.33+age*.14;
      const pull=1+.22*smoothstep(age,.05,4);
      camera.position.set(Math.cos(sweep)*27*wide*pull,7.4+Math.max(0,age)*1.09,
        Math.sin(sweep)*27*wide*pull).add(origin);
      aim.set(0,2.25+smoothstep(age,0,3)*3,0).add(origin);
      if(!reducedMotion && age>=0){
        const shake=look.scale*.48*Math.exp(-age*4.9);
        aim.x+=shake*Math.cos(age*103);
        aim.y+=shake*Math.sin(age*85+.36);
        aim.z+=shake*Math.sin(age*64);
      }
    }
    camera.up.set(0,1,0);
    camera.lookAt(aim);
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  }

  function reset(){
    mounted.visible=true;
    stage.visible=false;
    flash.intensity=0;
    subject.scale.y=1;
    for(const {material,original} of shellMaterials)material.color.copy(original);
  }
  reset();
  return {releasedProp:()=>mounted,prepare,update,cameraPose,reset,dispose:()=>stamp.dispose()};
}
