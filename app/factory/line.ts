import * as T from "three";
import { aircraft } from "../aircraft";
import { duration } from "./cycle";

const V=T.Vector3;
const ease=T.MathUtils.smootherstep;
const up=new V(0,1,0);

// Equal-length two-link IK. The elbow lies on the circle where the
// shoulder and wrist reach spheres intersect. Bias it toward the ceiling.
export function solveElbow(base:T.Vector3,wrist:T.Vector3,length:number,elbow:T.Vector3){
  const axis=wrist.clone().sub(base);
  const distance=axis.length();
  axis.normalize();
  const pole=Math.abs(axis.y)>.995?new V(1,0,0):up;
  const height=Math.sqrt(Math.max(0,length*length-distance*distance/4));
  return elbow.copy(pole).addScaledVector(axis,-pole.dot(axis)).normalize()
    .multiplyScalar(height).addScaledVector(axis,distance/2).add(base);
}

export function factoryLine(scene:T.Scene){
  const plane=aircraft();
  plane.loadout(0);
  plane.setGear(true,true);
  plane.update(0,0,false);
  const {body,prop,assemblies:{wings,wingHardware}}=plane;
  const hub=prop.position.clone();
  body.position.y=1.68*body.scale.y+.64;
  body.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=o.receiveShadow=true;});
  scene.add(body);
  const steel=new T.MeshStandardMaterial({color:0x34485a,metalness:.48,roughness:.42});
  const dark=new T.MeshStandardMaterial({color:0x111e29,roughness:.58});
  const silver=new T.MeshStandardMaterial({color:0xabbfcc,metalness:.58,roughness:.32});
  const orange=new T.MeshStandardMaterial({color:0xfa6b16,roughness:.37});
  const mint=new T.MeshBasicMaterial({color:0x51ffe1});
  const cube=new T.BoxGeometry();
  const cylinder=new T.CylinderGeometry(1,1,1,28);
  function piece(mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,round=false){
    const mesh=new T.Mesh(round?cylinder:cube,mat);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);
    return mesh;
  }
  function disc(mat:T.Material,x:number,y:number,z:number,r:number,h:number){
    return piece(mat,x,y,z,r,h,r,true);
  }
  function conveyor(x:number,z:number,length:number,width:number,y:number){
    piece(dark,x,y-.14,z,length,.25,width);
    for(const side of [-1,1]){
      piece(steel,x,y-.18,z+side*width/2,length,.32,.11);
      piece(orange,x,y-.09,z+side*width/2,length,.055,.14);
      for(const end of [-1,1])piece(steel,x+end*(length/2-.38),(y-.2)/2,z+side*(width/2-.1),.2,y-.2,.2);
    }
    const count=Math.round(length/.44);
    const slats=new T.InstancedMesh(cube,silver,count);
    const matrix=new T.Matrix4().makeScale(.08,.02,width-.13);
    slats.frustumCulled=false;
    scene.add(slats);
    return (shift:number)=>{
      for(let i=0;i<count;i++){
        const u=T.MathUtils.euclideanModulo(i*length/count+shift,length);
        slats.setMatrixAt(i,matrix.setPosition(x-length/2+u,y,z));
      }
      slats.instanceMatrix.needsUpdate=true;
    };
  }
  piece(steel,-.85,.27,0,6.8,.54,3.38);
  piece(dark,-.85,.59,0,6.7,.1,3.28);
  for(const sign of [-1,1])piece(orange,-.85,.45,sign*1.7,6.75,.08,.05);

  function robot(x:number,z:number,length:number,sideGrip=false){
    const base=new V(x,1.58,z),elbow=new V();
    disc(steel,x,.19,z,.95,.38);
    disc(orange,x,.72,z,.62,.81);
    disc(dark,x,1.14,z,.64,.14);
    disc(mint,x,1.22,z,.55,.045);
    disc(orange,x,1.42,z,.48,.37);
    const links=[.49,.36].map(w=>({
      beam:piece(orange,0,0,0,w,length,w*.91),
      inset:piece(steel,0,0,0,w*1.04,length*.58,w*.62),
    }));
    const joints=[.48,.4,.29].map(r=>({
      rim:disc(dark,0,0,0,r,r*1.32),
      hub:disc(silver,0,0,0,r*.76,r*1.37),
      cap:disc(orange,0,0,0,r*.46,r*1.41),
    }));
    const direction=sideGrip?new V(1,0,0):up;
    const tool=disc(silver,0,0,0,.125,.52);
    const pad=disc(dark,0,0,0,sideGrip?.18:.23,.09);
    const band=disc(mint,0,0,0,.145,.05);
    for(const part of [tool,pad,band])part.quaternion.setFromUnitVectors(up,direction);
    const axis=new V(),normal=new V(),wrist=new V();
    return (contact:T.Vector3)=>{
      wrist.copy(contact).addScaledVector(direction,.54);
      solveElbow(base,wrist,length,elbow);
      normal.set(wrist.z-base.z,0,base.x-wrist.x).normalize();
      const points=[base,elbow,wrist];
      joints.forEach((joint,i)=>{
        for(const part of [joint.rim,joint.hub,joint.cap]){
          part.position.copy(points[i]);
          part.quaternion.setFromUnitVectors(up,normal);
        }
      });
      links.forEach(({beam,inset},i)=>{
        axis.subVectors(points[i+1],points[i]).normalize();
        beam.position.lerpVectors(points[i],points[i+1],.5);
        beam.quaternion.setFromUnitVectors(up,axis);
        inset.position.copy(beam.position);
        inset.quaternion.copy(beam.quaternion);
      });
      tool.position.copy(contact).addScaledVector(direction,.29);
      pad.position.copy(contact).addScaledVector(direction,.045);
      band.position.copy(contact).addScaledVector(direction,.17);
    };
  }

  const wingStations=[-1,1].map((side,index)=>{
    const belts=[3.9,9.8].map(distance=>conveyor(-7,side*distance,9,1.2,distance<5?1.15:1.32));
    const arm=robot(2.65,side*6.8,3.55);
    const contact=new V();
    return (t:number,feed:number)=>{
      const lift=ease(t,6.5,8.6),transfer=ease(t,8.3,11.9),lower=ease(t,11.8,13.4);
      const dx=-7+3.6*feed+3.4*transfer;
      const dy=-1.24+2.12*lift-.88*lower;
      const dz=side*1.65*(1-transfer);
      wings[index].position.set(dx/body.scale.x,dy/body.scale.y,dz/body.scale.z);
      wingHardware[index].position.copy(wings[index].position);
      for(const belt of belts)belt(3.6*feed);
      const park=1-ease(t,4.5,6.5)+ease(t,13.4,15.4);
      contact.set(.21+Math.max(-3.4,dx),body.position.y+.243+dy+park*1.45,side*5+dz);
      contact.x+=park*1.15;
      arm(contact);
    };
  });
  const rear=robot(7.7,3.65,2.86,true);
  const delivery=conveyor(10,0,7.8,1.55,.59);
  const carrier=piece(orange,10,.67,0,1.2,.13,1.28);
  const upright=piece(steel,10,1.46,0,.14,1.5,.25);
  const fork=piece(steel,10,2.2,0,.65,.11,.3);
  const tool=new V();
  const scanner=piece(steel,0,7.6,0,.36,.23,23.7);
  const emitter=piece(mint,0,7.4,0,.13,.04,22);
  for(const side of [-1,1]){
    piece(steel,0,7.85,side*11.8,13,.28,.38);
    for(const x of [-6.4,6.4])piece(steel,x,3.85,side*11.8,.28,7.7,.28);
  }
  const curtain=piece(new T.MeshBasicMaterial({color:0x31ffe0,transparent:true,opacity:.125,depthWrite:false}),0,3.76,0,.035,7.23,22);
  curtain.castShadow=false;
  const stripe=piece(mint,0,.026,0,.07,.02,22);
  function update(t:number){
    const feed=ease(t,0,5);
    wingStations.forEach(station=>station(t,feed));
    const shift=-5*feed+5*ease(t,18,21);
    delivery(shift);
    carrier.position.x=12.8+shift;
    upright.position.x=carrier.position.x-.35;
    fork.position.x=carrier.position.x-.07;
    const travel=ease(t,18,20.8);
    const dx=(12.8-5*feed-hub.x*body.scale.x)*(1-travel);
    const dy=.65*(ease(t,16.8,18)-ease(t,20.6,21.6));
    prop.position.copy(hub);
    prop.position.x+=dx/body.scale.x;
    prop.position.y+=dy/body.scale.y;
    const park=1-ease(t,15,16.8)+ease(t,21.6,23);
    tool.set(Math.min(7.8,prop.position.x*body.scale.x)+.46+park*.85,
      body.position.y+hub.y*body.scale.y+park*.75+dy,park*.8);
    rear(tool);
    const scan=5.6-11.2*ease(t,23,31);
    for(const part of [scanner,emitter,curtain,stripe])part.position.x=scan;
    curtain.visible=stripe.visible=t>=23&&t<31;
    emitter.visible=t>=23;
    // Only check scene transforms, never manufacturing tolerances.
    const results:(boolean|null)[]=[null,null,null];
    if(scan<=-.9){
      results[0]=wings[1].position.length()<.001;
      results[1]=wings[0].position.length()<.001;
    }
    if(scan<=4.5)results[2]=prop.position.distanceTo(hub)<.001;
    return {time:Math.min(t,duration),results};
  }
  return {update,plane};
}
