import * as T from "three";
import type { aircraft } from "../aircraft";
import { electrical } from "./electrical";
import { openPanels } from "./openPanels";
import type { Mode, Part } from "./parts";

// Schematic modules for the exhibit. Shapes and positions are illustrative.
export function anatomy(plane: ReturnType<typeof aircraft>) {
  const {body,prop,turret,assemblies:{shell,gear,surfaces,wings,wingHardware}}=plane;
  const base=body.position.y;
  const material=(color:number)=>new T.MeshStandardMaterial({color,metalness:.38,roughness:.43});
  const alloy=material(0xb6c8d2), graphite=material(0x243544), gold=material(0xe9a451);
  const blue=material(0x486477), teal=material(0x436060), copper=material(0x966047);
  function moduleAt(x:number,y:number){
    const group=new T.Group();
    group.position.set(x,y,0);
    body.add(group);
    return group;
  }
  function mesh(group:T.Group,geometry:T.BufferGeometry,finish:T.Material,x=0,y=0,z=0){
    const m=new T.Mesh(geometry,finish);
    m.position.set(x,y,z);
    group.add(m);
    return m;
  }
  function box(group:T.Group,finish:T.Material,w:number,h:number,d:number,x=0,y=0,z=0){
    return mesh(group,new T.BoxGeometry(w,h,d),finish,x,y,z);
  }
  function drum(group:T.Group,finish:T.Material,r:number,length:number,x=0){
    const m=mesh(group,new T.CylinderGeometry(r,r,length,40),finish,x);
    m.rotation.z=Math.PI/2;
    return m;
  }

  const link=moduleAt(-3.94,.13);
  drum(link,graphite,.32,.12).rotation.z=0;
  box(link,gold,.14,.4,.14,0,.15);
  const dish=mesh(link,new T.SphereGeometry(.47,40,16,0,Math.PI*2,0,Math.PI/2),alloy,0,.29);
  dish.scale.y=.21;
  dish.rotation.z=.38;
  mesh(link,new T.TorusGeometry(.47,.024,10,48),gold,0,.29).rotation.set(Math.PI/2,.38,0);

  const avionics=moduleAt(-2.77,.05);
  box(avionics,graphite,1.12,.08,.68,0,-.27);
  for(const x of [-.35,0,.35]){
    box(avionics,teal,.31,.52,.61,x);
    for(const side of [-1,1]){
      box(avionics,alloy,.28,.46,.026,x,0,side*.315);
      for(let i=0;i<6;i++)box(avionics,graphite,.19,.016,.014,x,.17-i*.036,side*.335);
      for(const dx of [-.06,.06])mesh(avionics,new T.SphereGeometry(.032,12,8),gold,x+dx,-.14,side*.34);
    }
  }
  const radar=moduleAt(-1.52,-.06);
  box(radar,graphite,1,.43,.54);
  for(const side of [-1,1]){
    box(radar,gold,.93,.36,.05,0,0,side*.29);
    for(let i=0;i<12;i++)box(radar,copper,.035,.3,.01,-.41+i*.075,0,side*.32);
  }
  const fuel=moduleAt(.24,0);
  drum(fuel,blue,.34,1.66);
  for(const side of [-1,1]){
    mesh(fuel,new T.SphereGeometry(.34,32,16),blue,side*.83).scale.x=.6;
    drum(fuel,alloy,.354,.085,side*.59);
  }
  box(fuel,graphite,.25,.08,.19,0,.34);

  const engine=moduleAt(2.88,0);
  drum(engine,graphite,.18,2.52);
  drum(engine,alloy,.29,.81,-.76);
  drum(engine,copper,.245,.9,.12);
  drum(engine,alloy,.219,.58,.87);
  drum(engine,gold,.105,.6,1.42);
  for(let i=0;i<10;i++)drum(engine,i%3?graphite:gold,.297-i*.008,.042,-1.12+i*.21);
  for(let i=0;i<8;i++){
    const angle=Math.PI*i/4;
    const pipe=drum(engine,alloy,.016,.93,.13);
    pipe.position.set(.13,.27*Math.cos(angle),.27*Math.sin(angle));
  }

  const groups:Record<Part,T.Object3D[]>={
    link:[link],avionics:[avionics],radar:[radar],fuel:[fuel],engine:[engine],
    sensor:[turret],prop:[prop],shell,
    left:[wings[1],wingHardware[1]],right:[wings[0],wingHardware[0]],
    tail:surfaces.filter(s=>!wings.includes(s)).slice(0,3),
    gear:[gear],aerials:surfaces.slice(-3),
  };
  const internal=new Set<Part>(["link","avionics","radar","fuel","engine"]);
  const keys=Object.keys(groups) as Part[];
  const offsets:Record<Part,number[]>={
    link:[-.9,.6,1],avionics:[-.48,.2,1],radar:[-.2,-.4,1],
    fuel:[.25,.2,1],engine:[.85,.35,1],sensor:[-1.7,-.7,0],prop:[2.2,0,0],
    shell:[0,2.6,-1],gear:[0,-2,0],aerials:[0,3.7,-1],
    left:[0,.45,2.6],right:[0,.45,-2.6],tail:[1,1.6,-2],
  };
  const origins=new Map<T.Object3D,T.Vector3>();
  for(const id of keys)for(const object of groups[id]){
    origins.set(object,object.position.clone());
    object.userData.part=id;
  }
  const skin=shell.find(o=>o instanceof T.Mesh && o.material.map) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
  const panels=openPanels(skin);
  const bay=panels.root;
  body.add(bay);
  const cable=material(0x1b2429), sleeve=material(0xc68543);
  function line(parent:T.Group,finish:T.Material,r:number,...points:number[][]){
    const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));
    mesh(parent,new T.TubeGeometry(curve,32,r,8,false),finish);
  }
  // Structural rails and bundled looms give the modules a common mounting bed.
  for(const z of [-.16,.16]){
    box(bay,graphite,5.7,.055,.065,-.9,-.325,z);
    box(bay,alloy,5.7,.014,.066,-.9,-.29,z);
  }
  for(const x of [-3.37,-2.1,-.86,1.42]){
    box(bay,graphite,.058,.74,.45,x,.025,-.05);
    box(bay,alloy,.064,.75,.033,x,.025,.19);
    for(let j=-2;j<=2;j++)mesh(bay,new T.SphereGeometry(.019,10,6),graphite,x,.02+j*.135,.21);
  }
  for(let i=0;i<3;i++){
    const dy=i*.031;
    line(bay,i===1?sleeve:cable,.014,[-3.86,-.06,.24],[-3.52,-.24,.35],
      [-3.25,-.29+dy,.39],[-2.25,-.29+dy,.36],[-1.84,-.25+dy,.31],
      [-.93,-.25+dy,.29],[-.72,-.16+dy,.24]);
  }
  for(const x of [-3.12,-2.61,-2.24,-1.7,-1.24])box(bay,alloy,.035,.105,.056,x,-.25,x<-2?.38:.31);
  for(const sign of [-1,1]){
    line(engine,alloy,.019,[-1.21,.13,sign*.19],[-.92,.24,sign*.2],
      [-.38,.23,sign*.18],[.15,.24,sign*.14],[.56,.15,sign*.19],[.71,.03,sign*.21]);
    line(fuel,graphite,.018,[.07,.34,sign*.05],[.23,.28,sign*.21],[.56,.24,sign*.24],[.93,.08,sign*.23]);
    for(const x of [-.59,.59]){
      box(fuel,graphite,.125,.09,.054,x,0,sign*.35);
      for(const dx of [-.036,.036])mesh(fuel,new T.SphereGeometry(.016,10,6),alloy,x+dx,0,sign*.38);
    }
  }
  const workLight=new T.PointLight(0xfff1d6,6,7,1.6);
  workLight.position.set(-1,.45,2.2);
  bay.add(workLight);
  const circuits=electrical(body);
  const ghost=new T.Group();
  const film=new T.MeshPhongMaterial({
    color:0x94dfff,transparent:true,depthWrite:false,shininess:55,
  });
  // Share geometry with the original skin without changing its paint or shadows.
  for(const source of [...shell,...wings,...wingHardware]){
    const copy=source.clone();
    copy.traverse(o=>{
      if(o instanceof T.Mesh){
        o.material=film;
        o.castShadow=false;
        o.receiveShadow=false;
      }
    });
    ghost.add(copy);
  }
  body.add(ghost);
  function arrange(mode:Mode,spread:number,selected:Part|null,angles?:readonly number[]){
    const cut=mode==="Cutaway" && !selected;
    const amount=mode==="Exploded" && !selected ? spread : 0;
    body.position.y=base+2*amount;
    bay.visible=cut;
    if(cut)panels.open(spread,angles);
    circuits.root.visible=mode==="Electrical"&&!selected;
    ghost.visible=(mode==="Transparent"||mode==="Electrical")&&!selected;
    film.opacity=mode==="Electrical"?.09:spread;
    for(const id of keys)for(const object of groups[id]){
      const [x,y,z]=offsets[id];
      // Lift the cover before moving the equipment out of its bay.
      // Both directions follow the same sequence, including when scrubbing.
      const progress=internal.has(id) ? T.MathUtils.smoothstep(amount,.36,1) :
        id==="shell" || id==="aerials" ? T.MathUtils.smoothstep(amount,.08,.72) : amount;
      object.position.copy(origins.get(object)!).addScaledVector(new T.Vector3(x,y,z),progress);
      object.visible=selected ? id===selected : ghost.visible ?
        id!=="shell"&&id!=="left"&&id!=="right" : cut ?
        id!=="left" && id!=="shell" && id!=="aerials" :
        mode==="Exploded"||!internal.has(id);
    }
    if(selected){
      body.updateMatrixWorld(true);
      const bounds=new T.Box3();
      for(const obj of groups[selected])bounds.expandByObject(obj,true);
      return bounds;
    }
  }
  arrange("Cutaway",1,null);
  return {arrange,body,ghost,circuits};
}
