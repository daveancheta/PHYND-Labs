import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function aircraft(){
  const body = new T.Group();
  const turret=new T.Group();
  const gear=new T.Group();
  const missiles=new T.Group();
  const extra=new T.Group();
  const stores=Array.from({length:4},()=>new T.Group());
  let target=body;
  const silver = new T.MeshStandardMaterial({color:0xbac3cb, metalness:.06, roughness:.84,side:T.DoubleSide});
  const dark = new T.MeshStandardMaterial({color:0x242f3a});
  const glass = new T.MeshStandardMaterial({color:0x126285,roughness:.12});
  function oval(x:number,y:number,z:number,a:number,b:number,c:number,material:T.Material=silver){
    const part=new T.Mesh(new T.SphereGeometry(1,32,18),material);
    part.scale.set(a,b,c);
    part.position.set(x,y,z);
    target.add(part);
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

  const trim = new T.MeshStandardMaterial({color:0x687582,side:T.DoubleSide});
  const panel = new T.MeshStandardMaterial({color:0x98a5b0,side:T.DoubleSide});
  const steel = new T.MeshStandardMaterial({color:0x756e68,metalness:.55});
  const yellow = new T.MeshStandardMaterial({color:0xffbc37});
  const V = T.Vector3;
  function seam(points:T.Vector3[],radius=.008,material:T.Material=trim){
    body.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),
      points.length*2,radius,5,false),material));
  }
  function cylinder(x:number,y:number,z:number,r:number,length:number,m:T.Material){
    const part=new T.Mesh(new T.CylinderGeometry(r,r,length,32),m);
    part.position.set(x,y,z);
    target.add(part);
    return part;
  }
  // Sample the hull itself so access panels follow the nose and belly contours.
  function skin(t:number,angle:number){
    const {x,y,z:r}=curve.getPoint(t);
    return new V(x,y+r*Math.cos(angle),.86*r*Math.sin(angle));
  }
  const rivet=new T.SphereGeometry(.012,6,4);
  for(const t of [.25,.41,.51,.75,.875]){
    for(let i=0;i<32;i++){
      const stud=new T.Mesh(rivet.clone(),trim);
      stud.position.copy(skin(t+.004,i*Math.PI/16));
      body.add(stud);
    }
    seam(Array.from({length:41},(_,i)=>skin(t,i*Math.PI/20)));
  }
  for(const side of [-1,1]){
    seam(Array.from({length:31},(_,i)=>skin(.07+i*.025,side*1.48)));
    for(const [start,end,angle] of [[.48,.63,2.68],[.65,.81,2.42],[.42,.55,.84]]){
      const edge=Array.from({length:15},(_,i)=>start+(end-start)*i/14);
      seam([...edge.map(t=>skin(t,side*angle)),
        ...edge.reverse().map(t=>skin(t,side*(angle+.43))),skin(start,side*angle)]);
    }
  }
  // Nose probe, chin gimbal and optical windows.
  oval(-4.97,0,0,.22,.062,.062,trim);
  oval(-5.32,0,0,.42,.018,.018,steel);
  cylinder(-3.81,-.45,0,.35,.18,trim);
  cylinder(-3.81,-.53,0,.38,.09,panel);
  target=turret;
  oval(-3.81,-.68,0,.39,.38,.39);
  for(const [y,z,r] of [[-.71,.105,.153],[-.65,-.17,.085],[-.83,-.125,.068]]){
    const x=-3.81-Math.sqrt(.39**2-(y+.68)**2-z*z);
    cylinder(x,y,z,r,.094,dark).rotation.z=Math.PI/2;
    oval(x-.05,y,z,.024,r*.78,r*.78,glass);
    oval(x-.071,y+r*.26,z+r*.24,.005,r*.13,r*.17,silver);
  }
  target=body;
  oval(-1.46,-.47,0,1.05,.27,.42,panel);
  oval(-1.45,.51,0,.31,.083,.16);
  oval(.92,.45,0,.24,.064,.105,panel);
  // Engine fairing, ram intake and rear shaft.
  oval(3,.26,0,1.48,.39,.37);
  oval(2.36,.46,0,.66,.23,.32,panel);
  oval(1.86,.475,0,.115,.155,.245,dark);
  for(let i=-2;i<=2;i++) oval(1.758,.48,i*.071,.014,.125,.009,trim);
  cylinder(4.46,.07,0,.236,.23,steel).rotation.z=Math.PI/2;
  const prop=new T.Group();
  prop.position.set(4.62,.07,0);

  prop.add(oval(.07,0,0,.38,.23,.23,panel));
  for(let i=0;i<3;i++){
    const blade=new T.Group();
    blade.rotation.x=i*Math.PI*2/3;
    prop.add(blade);
    blade.add(oval(0,.83,0,.048,.78,.106,dark));
    blade.add(oval(0,1.534,0,.027,.084,.052,yellow));
    blade.add(oval(0,.24,0,.069,.13,.07,steel));
  }

  const controls: Array<(time:number,down:number)=>void>=[];
  const surfaces:T.Group[]=[];
  const wings:T.Group[]=[];
  const lights:T.MeshBasicMaterial[]=[];
  // Each panel uses the same span/chord coordinates, even across moving hinges.
  function paint(tail:boolean,reverse:boolean){
    const canvas=document.createElement("canvas");
    canvas.width=512;
    canvas.height=tail?1024:2048;
    const ctx=canvas.getContext("2d")!;
    const h=canvas.height;
    ctx.fillStyle="#bcc5cd";
    ctx.fillRect(0,0,512,h);
    const wear=ctx.createLinearGradient(0,0,512,0);
    wear.addColorStop(0,"#48556688");
    wear.addColorStop(.06,"#ffffff15");
    wear.addColorStop(.73,"#4b566009");
    wear.addColorStop(.74,"#29333d40");
    wear.addColorStop(1,"#56627022");
    ctx.fillStyle=wear;
    ctx.fillRect(0,0,512,h);
    let seed=47;
    function random(){
      seed=(seed*16807)%2147483647;
      return seed/2147483647;
    }
    for(let i=0;i<9000;i++){
      ctx.fillStyle=i%2?"#2636490c":"#ffffff18";
      ctx.fillRect(random()*512,random()*h,random()*25,1+random()*2);
    }
    for(const t of [.08,.22,.38,.54,.68,.84,.98]){
      const y=Math.round(h*(1-t));
      ctx.fillStyle="#717e89";
      ctx.fillRect(0,y,512,2);
      for(let x=10;x<512;x+=16){
        ctx.fillRect(x,y+5,3,3);
        ctx.fillRect(x,y-6,3,3);
      }
    }
    for(const x of [62,372,384]){
      ctx.fillRect(x,0,1,h);
      for(let y=5;y<h;y+=13)ctx.fillRect(x+4,y,3,3);
    }
    if(reverse){ctx.translate(512,0);ctx.scale(-1,1)}
    ctx.fillStyle="#34404b";
    ctx.textAlign="center";
    const center=reverse?295:217;
    if(tail){
      ctx.fillRect(0,35,512,18);
      ctx.font="bold 68px monospace";
      ctx.fillText("PL",center,250);
      ctx.font="bold 48px monospace";
      ctx.fillText("09-024",center,310);
    }else{
      ctx.font="bold 27px monospace";
      for(const y of [470,1210,1760]){
        ctx.fillText("NO STEP",center,y);
        ctx.fillRect(center-77,y+7,154,2);
      }
      ctx.strokeStyle="#53606b";
      ctx.lineWidth=4;
      ctx.strokeRect(center-65,1430,130,80);
      ctx.fillStyle="#99532b";
      ctx.fillText("ACCESS",center,1480);
    }
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return new T.MeshStandardMaterial({map,roughness:.72,metalness:.16,side:T.DoubleSide});
  }
  const wingPaint=paint(false,false);
  const tailPaint=[paint(true,false),paint(true,true)];
  function foil(root:T.Vector3,span:T.Vector3,chord:number,tip:number,thickness:number){
    const normal=new V(0,span.z,-span.y).normalize();
    const wing=Math.abs(span.z)>5;
    const side=Math.sign(span.z)||1;
    const assembly=new T.Group();
    surfaces.push(assembly);
    if(wing)wings.push(assembly);
    function point(t:number,u:number,face:number){
      const width=T.MathUtils.lerp(chord,tip,t);
      const height=thickness*width*face*Math.sqrt(u)*(1-u)*(1-.36*u);
      return root.clone().addScaledVector(span,t)
        .addScaledVector(normal,height).add(new V((u-.5)*width,0,0));
    }
    function section(start:number,end:number,front:number,back:number,moving=false){
      const pivot=point(start,front,0);
      const axis=point(end,front,0).sub(pivot).normalize();
      const panelGroup=new T.Group();
      panelGroup.position.copy(pivot);
      assembly.add(panelGroup);
      for(const face of [-1,1]){
        const positions:number[]=[],uv:number[]=[],indices:number[]=[];
        // Wrap the cut edge to the center plane to close the hinge.
        const steps=18;
        const profile=[front,...Array.from({length:steps+1},(_,i)=>
          front+(back-front)*(1-Math.cos(i*Math.PI/steps))/2),back];
        const count=profile.length;
        for(const t of [start,end]){
          profile.forEach((u,j)=>{
            positions.push(...point(t,u,j===0||j===count-1?0:face).sub(pivot).toArray());
            uv.push(u,wing && face>0?1-t:t);
            if(t===start && j<count-1)indices.push(j,j+count,j+1,j+1,j+count,j+count+1);
          });
        }
        for(let j=1;j<count-1;j++){
          indices.push(0,j+1,j,count,count+j,count+j+1);
        }
        if(face<0)indices.reverse();
        const geo=new T.BufferGeometry();
        geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
        geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        const finish=wing?wingPaint:tailPaint[face*side<0?0:1];
        panelGroup.add(new T.Mesh(geo,chord<1?silver:finish));
      }
      if(moving)controls.push((time,down)=>{
        const roll=Math.sin(time*.48+.9);
        const deflection=wing
          ? start<.5 ? -side*(.05+.44*down+.035*Math.sin(time*.87)) : .25*roll
          : .17*roll+side*.12*Math.sin(time*.73);
        panelGroup.quaternion.setFromAxisAngle(axis,deflection);
      });
    }
    if(chord<1)section(0,1,0,1);
    else{
      section(0,1,0,.737);
      section(0,.08,.737,1);
      section(.98,1,.737,1);
      if(wing){
        section(.081,.539,.743,1,true);
        section(.541,.979,.743,1,true);
      }else section(.082,.978,.743,1,true);
    }
    return assembly;
  }
  const burnt=new T.MeshStandardMaterial({color:0x72513f,metalness:.68,roughness:.43});
  const oxide=new T.MeshStandardMaterial({color:0x414556,metalness:.58,roughness:.55});
  const olive = new T.MeshStandardMaterial({color:0x535b40,roughness:.7});
  function axial(x:number,y:number,z:number,r:number,length:number,m:T.Material){
    cylinder(x,y,z,r,length,m).rotation.z=Math.PI/2;
  }
  // The two laser variants have a forward sensor and canards.
  function bomb(y:number,z:number,variant:number){
    const jdam=variant===1;
    const casing=jdam?panel:olive;
    oval(-.07,y,z,1.06,.17,.17,olive);
    axial(-.5,y,z,.158,.055,yellow);
    axial(.77,y,z,.112,.44,casing);
    if(!jdam){
      axial(-1.07,y,z,.072,.36,variant===2?panel:olive);
      oval(-1.26,y,z,.084,.069,.069,glass);
    }
    for(let i=0;i<4;i++){
      const angle=(i+.5)*Math.PI/2;
      const fin=oval(.83,y+.185*Math.cos(angle),z+.185*Math.sin(angle),
        .31,jdam?.127:.16,.013,casing);
      fin.rotation.x=angle;
      if(!jdam){
        oval(-1,y+.102*Math.cos(angle),z+.102*Math.sin(angle),
          .133,.102,.012,trim).rotation.x=angle;
      }
      if(variant!==0){
        oval(-.04,y+.159*Math.cos(angle),z+.159*Math.sin(angle),
          .53,.023,.024,panel).rotation.x=angle;
      }
    }
  }
  function missile(y:number,z:number){
    function band(x:number,r:number,width:number,finish:T.Material){
      cylinder(x,y,z,r,width,finish).rotation.z=Math.PI/2;
    }
    band(-.04,.094,1.44,olive);
    oval(-.76,y,z,.19,.094,.094,dark);
    oval(-.899,y,z,.061,.058,.058,glass);
    band(-.735,.096,.043,trim);
    band(-.53,.096,.049,yellow);
    band(.23,.096,.035,steel);
    band(.68,.095,.055,steel);
    band(.709,.069,.008,dark);
    for(let i=0;i<4;i++){
      const angle=(i+.5)*Math.PI/2;
      const direction=new V(0,Math.cos(angle),Math.sin(angle));
      for(const [x,length,height] of [[-.32,.185,.085],[.5,.29,.145]]){
        const fin=new T.BufferGeometry();
        const positions=[];
        for(const [dx,h] of [[0,0],[length,0],[length,height],[length*.57,height]]){
          positions.push(...new V(x+dx-length/2,y,z).addScaledVector(direction,.09+h).toArray());
        }
        fin.setAttribute("position",new T.Float32BufferAttribute(positions,3));
        fin.setIndex([0,1,2,0,2,3]);
        fin.computeVertexNormals();
        target.add(new T.Mesh(fin,trim));
      }
    }
  }
  foil(new V(3.45,-.12,0),new V(.65,-1.26,0),1.18,.36,.12);
  for(const side of [-1,1]){
    const wing=foil(new V(-.07,.055,0),new V(.55,.26,side*10),1.75,.56,.16);
    foil(new V(3.04,.08,side*.14),new V(1.05,1.96,side*2.24),1.46,.51,.124);
    oval(-.06,.03,side*.4,1.24,.19,.34);
    target=wing;
    oval(.48,.31,side*10,.29,.048,.067,trim);
    const light=new T.MeshBasicMaterial({color:side===-1?0x31ff98:0xff3421,transparent:true});
    lights.push(light);
    oval(.34,.315,side*10.021,.125,.061,.06,light);
    target=turret;
    cylinder(-3.81,-.68,side*.37,.122,.064,panel).rotation.x=Math.PI/2;
    cylinder(-3.81,-.68,side*.405,.076,.012,trim).rotation.x=Math.PI/2;
    target=body;
    oval(3.11,.26,side*.35,.53,.147,.108,steel);
    oval(3.29,.26,side*.378,.397,.134,.1,burnt);
    oval(3.39,.26,side*.393,.31,.117,.092,oxide);
    oval(3.49,.26,side*.405,.22,.103,.065,dark);
    for(let i=0;i<6;i++){
      oval(2.18+i*.065,.24,side*(.327+i*.006),.019,.09,.02,trim).rotation.z=-.27;
    }
    // Underwing stations and flap track fairings.
    for(const distance of [1.55,2.94,4.36]){
      const y=.055+.026*distance;
      const z=side*distance;
      oval(.03,y-.16,z,.54,.21,.082,panel);
      oval(.01,y-.335,z,.49,.049,.071,trim);
      for(const x of [-.24,.26]) oval(x,y-.375,z,.065,.036,.05,dark);
      if(distance===1.55){
        stores.forEach((group,index)=>{
          target=group;
          if(index===3){
            oval(-.09,y-.64,z,1.55,.27,.27,panel);
            axial(-.55,y-.64,z,.261,.022,trim);
          }else bomb(y-.57,z,index);
        });
      }else{
        target=distance===2.94?missiles:extra;
        cylinder(0,y-.41,z,.055,.58,trim).rotation.x=Math.PI/2;
        for(const offset of [-.26,.26]){
          oval(0,y-.45,z+offset,.49,.05,.048,trim);
          missile(y-.58,z+offset);
        }
      }
      target=body;
    }
    for(const d of [1.1,3.65,5.22,7.8]){
      oval(.66,.026*d,side*d,.32,.068,.049,panel);
    }
  }
  for(const [x,y,h] of [[-.96,.48,.33],[1.23,.39,.23],[-2.85,-.44,-.24]]){
    foil(new V(x,y,0),new V(.12,h,0),.23,.087,.37);
  }

  // Batch fixed parts by finish, keeping the rotating assembly independent.
  function batch(group:T.Group){
    group.updateWorldMatrix(true,true);
    const inverse=group.matrixWorld.clone().invert();
    const batches=new Map<T.Material,T.BufferGeometry[]>();
    group.traverse(mesh=>{
      if(!(mesh instanceof T.Mesh)) return;
      const geometry=mesh.geometry as T.BufferGeometry;
      geometry.deleteAttribute("uv");
      geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld));
      if(!batches.has(mesh.material)) batches.set(mesh.material,[]);
      batches.get(mesh.material)!.push(geometry);
    });
    group.clear();
    for(const [material,parts] of batches){
      group.add(new T.Mesh(mergeGeometries(parts),material));
    }
  }
  // Bay doors and independently pivoting wheel assemblies.
  const legs:Array<(progress:number)=>void>=[];
  const doors:Array<(progress:number)=>void>=[];
  function bay(x:number,y:number,z:number,length:number,width:number){
    const well=new T.Mesh(new T.BoxGeometry(length,.025,width),dark);
    well.position.set(x,y,z);
    gear.add(well);
    for(const sign of [-1,1]){
      const hinge=new T.Group();
      hinge.position.set(x,y-.02,z+sign*width/2);
      const door=new T.Mesh(new T.BoxGeometry(length-.014,.028,width*.48),panel);
      door.position.z=-sign*width*.25;
      hinge.add(door);
      gear.add(hinge);
      doors.push(p=>{hinge.rotation.x=-sign*p*(width>.5?2.55:1.67)});
    }
  }
  bay(-2.52,-.525,0,.99,.36);
  bay(.56,-.455,0,1.52,.71);

  function strut(a:T.Vector3,b:T.Vector3,r:number,m:T.Material){
    const mid=a.clone().lerp(b,.5);
    const rod=cylinder(mid.x,mid.y,mid.z,r,a.distanceTo(b),m);
    rod.quaternion.setFromUnitVectors(new V(0,1,0),b.clone().sub(a).normalize());
  }
  for(const side of [-1,0,1]){
    const leg=new T.Group();
    target=leg;
    const radius=side ? .235 : .176;
    const hub=new V(side?.64:-2.67,-1.68+radius,side*1.22);
    const top=new V(side?.28:-2.53,-.3,side*.21);
    const knee=top.clone().lerp(hub,.69);
    strut(top,knee,.068,panel);
    const axle=hub.clone().add(new V(0,0,-(side||1)*.106));
    strut(knee,axle,.036,steel);
    strut(new V(top.x+.56,-.35,top.z),knee,.032,trim);
    strut(hub.clone().add(new V(0,0,-.11)),hub.clone().add(new V(0,0,.11)),.045,steel);
    const tire=new T.Mesh(new T.TorusGeometry(radius*.72,radius*.28,14,36),dark);
    tire.position.copy(hub);
    leg.add(tire);
    cylinder(hub.x,hub.y,hub.z,radius*.49,.105,panel).rotation.x=Math.PI/2;
    batch(leg);
    for(const part of leg.children)part.position.copy(top).negate();
    gear.add(leg);
    const direction=hub.clone().sub(top).normalize();
    const folded=new T.Quaternion().setFromUnitVectors(direction,new V(side?1:-1,0,0));
    const upright=new T.Quaternion();
    legs.push(p=>{
      leg.visible=p>.001;
      leg.quaternion.slerpQuaternions(folded,upright,p);
      leg.position.copy(top);
      leg.position.y+=.22*(1-p);
    });
  }
  batch(body);
  body.add(gear,...surfaces);
  for(const group of [prop,turret,missiles,extra,...stores]){
    batch(group);
    body.add(group);
  }
  turret.position.set(-3.81,-.68,0);
  for(const part of turret.children) part.position.copy(turret.position).negate();

  // 0 clean, 1 standard, 2 upgraded, 3-5 mixed, 6 external tanks.
  function loadout(index:number){
    missiles.visible=index>=1 && index<=5;
    extra.visible=index===2;
    stores.forEach((group,i)=>{group.visible=index===i+3});
  }
  loadout(1);
  body.scale.set(1.018,1.016,.992);

  const blur=new T.Group();
  prop.add(blur);
  // Short exposure arcs follow each blade. Keep the edges lighter than the core.
  for(let i=0;i<3;i++){
    for(let j=1;j<=5;j++){
      const arc=new T.Mesh(new T.RingGeometry(.24,1.59,24,1,-j*.13,j*.13),
        new T.MeshBasicMaterial({color:0x273440,side:T.DoubleSide,transparent:true,
          opacity:.055,depthWrite:false}));
      arc.rotation.set(i*2*Math.PI/3,Math.PI/2,Math.PI/2,"XYZ");
      blur.add(arc);
    }
  }
  const blades=prop.children.filter((p):p is T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>=>
    p instanceof T.Mesh && (p.material===dark || p.material===yellow));
  for(const blade of blades){
    blade.material=blade.material.clone();
    blade.material.transparent=true;
  }
  let progress=0;
  let deployed=false;
  function setGear(down:boolean,instant:boolean){
    deployed=down;
    if(instant)progress=Number(down);
  }
  function update(time:number,dt:number,playing:boolean){
    const delta=Number(deployed)-progress;
    progress+=Math.sign(delta)*Math.min(Math.abs(delta),dt/2.2);
    const open=T.MathUtils.smoothstep(progress,0,.25);
    const down=T.MathUtils.smoothstep(progress,.23,1);
    for(const door of doors)door(open);
    for(const leg of legs)leg(down);
    for(const control of controls)control(time,down);
    blur.visible=playing;
    for(const blade of blades)blade.material.opacity=playing?.55:1;
    const phase=time%1.65;
    for(const light of lights)light.opacity=phase<.12||(phase>.24&&phase<.36)?1:.34;
    return progress;
  }
  function setExtended(extended:boolean){
    for(const wing of wings)wing.scale.z=extended?1.2:1;
  }
  update(0,0,false);
  return {body,prop,turret,setGear,setExtended,update,loadout};
}
