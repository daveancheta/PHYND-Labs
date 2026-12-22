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
  const glass = new T.MeshPhysicalMaterial({color:0x103d51,roughness:.11,clearcoat:1,clearcoatRoughness:.05});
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
  // Shape the SATCOM fairing independently of the belly and chine.
  function skin(t:number,angle:number){
    const {x,y,z:r}=curve.getPoint(t);
    const crown=Math.cos(angle);
    const nose=Math.exp(-(((x+3.35)/1.27)**2));
    const height=crown>0?crown*(1+.14*nose):crown;
    return new T.Vector3(x,y+r*height,.86*r*Math.sin(angle)*(1+.09*nose));
  }
  // Use the same station and angular indices for the hull cutouts and well rims.
  const bays=[
    {first:72,last:86,arc:4,half:.18,floor:-.55},
    {first:122,last:131,arc:8,half:.32,floor:-.52},
  ];
  const vertices:number[]=[],faces:number[]=[],colors:number[]=[];
  const paintColor=new T.Color();
  for(let i=0;i<=160;i++){
    const t=i/160;
    for(let j=0;j<64;j++){
      const angle=j*Math.PI/32;
      const p=skin(t,angle);
      vertices.push(...p.toArray());
      const crown=Math.cos(angle);
      const radome=p.x< -2.18 && crown>.2;
      const tone=radome?0xb4bfc8:0xa9b5c0;
      const grime=Math.exp(-(((p.x-3.78)/.55)**2+((p.y-.18)/.19)**2));
      paintColor.setHex(tone).multiplyScalar((.93+.07*crown)*(1-.48*grime));
      colors.push(...paintColor.toArray());
      const a=i*64+j,b=i*64+(j+1)%64;
      if(i<160 && !bays.some(b=>i>=b.first && i<b.last && j>=32-b.arc && j<32+b.arc))faces.push(a,b,a+64,b,b+64,a+64);
    }
  }
  const hull=new T.BufferGeometry();
  hull.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  hull.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  hull.setIndex(faces);
  hull.computeVertexNormals();
  const skinPaint=silver.clone();
  skinPaint.vertexColors=true;
  skinPaint.color.set(0xffffff);
  skinPaint.roughness=.61;
  body.add(new T.Mesh(hull,skinPaint));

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
  // The stencil follows the curved shell on both sides, with readable lettering.
  const stencil=document.createElement("canvas");
  stencil.width=512;
  stencil.height=128;
  const ink=stencil.getContext("2d")!;
  ink.fillStyle="#35404a";
  ink.font="bold 70px monospace";
  ink.fillText("PL 09-024",14,81);
  ink.fillRect(18,96,380,5);
  ink.fillStyle="#b87532";
  ink.fillRect(420,29,63,70);
  ink.fillStyle="#303a43";
  ink.fillRect(446,38,10,33);
  ink.fillRect(446,78,10,10);
  const stencilMap=new T.CanvasTexture(stencil);
  stencilMap.colorSpace=T.SRGBColorSpace;
  stencilMap.anisotropy=4;
  const lettering=new T.MeshStandardMaterial({map:stencilMap,alphaTest:.35,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const decals=new T.Group();
  for(const side of [-1,1]){
    const patch=new T.PlaneGeometry(1,1,20,8);
    const {position,uv}=patch.attributes;
    for(let i=0;i<position.count;i++){
      const p=skin(.329+side*.086*(uv.getX(i)-.5),side*(1.19-.29*(uv.getY(i)-.5)));
      position.setXYZ(i,p.x,p.y,p.z+side*.002);
    }
    patch.computeVertexNormals();
    decals.add(new T.Mesh(patch,lettering));
  }
  const rivet=new T.SphereGeometry(.012,6,4);
  for(const t of [.25,.41,.55,.75,.875]){
    for(let i=0;i<32;i++){
      const stud=new T.Mesh(rivet.clone(),trim);
      stud.position.copy(skin(t+.004,i*Math.PI/16));
      body.add(stud);
    }
    seam(Array.from({length:41},(_,i)=>skin(t,i*Math.PI/20)));
  }
  for(const side of [-1,1]){
    seam(Array.from({length:31},(_,i)=>skin(.07+i*.025,side*1.48)));
    for(const [start,end,angle] of [[.55,.63,2.68],[.65,.74,2.42],[.42,.55,.84]]){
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
    cylinder(x-.049,y,z,r*.84,.012,trim).rotation.z=Math.PI/2;
    oval(x-.06,y,z,.024,r*.73,r*.73,glass);
    oval(x-.081,y+r*.26,z+r*.24,.005,r*.13,r*.17,silver);
  }
  target=body;
  oval(-1.46,-.47,0,1.05,.27,.42,panel);
  oval(-1.45,.51,0,.31,.083,.16);
  oval(.92,.45,0,.24,.064,.105,panel);
  // Engine fairing, ram intake and rear shaft.
  oval(3,.26,0,1.48,.39,.37);
  oval(2.36,.46,0,.66,.23,.32,panel);
  oval(1.865,.475,0,.14,.178,.264,trim);
  oval(1.839,.475,0,.126,.147,.233,dark);
  for(let i=-2;i<=2;i++) oval(1.718,.48,i*.071,.014,.125,.009,trim);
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
        // Duplicate end caps so their normals cannot crease the entire wing.
        const cap=positions.length/3;
        positions.push(...positions);
        uv.push(...uv);
        for(let j=1;j<count-1;j++){
          indices.push(cap,cap+j+1,cap+j,cap+count,cap+count+j,cap+count+j+1);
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
        const roll=.72*Math.cos(time*.39)+.28*Math.cos(time*.83);
        const deflection=wing
          ? start<.5 ? -side*(.018+.42*down) : .13*roll
          : .07*roll+side*.056*Math.sin(time*.59);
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
  steel.side=T.DoubleSide;
  const burnt=new T.MeshStandardMaterial({color:0x72513f,side:T.DoubleSide,metalness:.68,roughness:.43});
  const oxide=new T.MeshStandardMaterial({color:0x414556,side:T.DoubleSide,metalness:.58,roughness:.55});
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
    // Tapered nacelle and a rolled exhaust lip with a recessed dark bore.
    oval(2.93,.26,side*.344,.48,.146,.127,panel);
    const axis=new V(1,.015,side*.24).normalize();
    const outlet=new V(3.61,.26,side*.5);
    function stack(offset:number,length:number,near:number,far:number,finish:T.Material,open=true){
      const part=new T.Mesh(new T.CylinderGeometry(far,near,length,28,1,open),finish);
      part.quaternion.setFromUnitVectors(new V(0,1,0),axis);
      part.position.copy(outlet).addScaledVector(axis,offset-length/2);
      body.add(part);
    }
    stack(-.23,.43,.136,.105,steel);
    stack(-.09,.14,.105,.11,burnt);
    stack(0,.09,.11,.113,oxide);
    stack(-.052,.01,.103,.103,dark,false);
    const lip=new T.Mesh(new T.TorusGeometry(.109,.008,8,32),steel);
    lip.quaternion.setFromUnitVectors(new V(0,0,1),axis);
    lip.position.copy(outlet);
    body.add(lip);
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
  for(const [x,y,h] of [[-.96,.48,.33],[1.23,.39,.23],[1.65,-.35,-.24]]){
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
  const lining=new T.MeshStandardMaterial({color:0x293440,side:T.DoubleSide});
  for(const {first,last,arc,half,floor} of bays){
    const x0=skin(first/160,Math.PI).x;
    const x1=skin(last/160,Math.PI).x;
    const length=x1-x0;
    const mid=(x0+x1)/2;
    // Connect the actual curved opening to a straight door sill and recessed roof.
    const rim:number[]=[],walls:number[]=[],indices:number[]=[];
    function edge(i:number,j:number){
      const p=skin(i/160,Math.PI+j*Math.PI/32);
      const z=-half*j/arc;
      const n=rim.length/3;
      rim.push(p.x,p.y,p.z,p.x,floor,z);
      walls.push(p.x,floor,z,p.x,.09,z);
      if(n)indices.push(n-2,n-1,n,n,n-1,n+1);
    }
    for(let i=first;i<last;i++)edge(i,-arc);
    for(let j=-arc;j<arc;j++)edge(last,j);
    for(let i=last;i>first;i--)edge(i,arc);
    for(let j=arc;j>=-arc;j--)edge(first,j);
    for(const points of [rim,walls]){
      const mesh=new T.BufferGeometry();
      mesh.setAttribute("position",new T.Float32BufferAttribute(points,3));
      mesh.setIndex(indices);
      mesh.computeVertexNormals();
      gear.add(new T.Mesh(mesh,points===rim?panel:lining));
    }
    const roof=new T.Mesh(new T.BoxGeometry(length,.02,half*2),lining);
    roof.position.set(mid,.1,0);
    gear.add(roof);
    for(const sign of [-1,1]){
      const hinge=new T.Group();
      hinge.position.set(mid,floor-.015,sign*half);
      const door=new T.Mesh(new T.BoxGeometry(length-.008,.022,half-.006),panel);
      door.position.z=-sign*half*.5;
      hinge.add(door);
      const inset=new T.Mesh(new T.BoxGeometry(length-.078,.009,half-.054),trim);
      inset.position.set(0,.012,door.position.z);
      hinge.add(inset);
      gear.add(hinge);
      doors.push(p=>{hinge.rotation.x=-sign*p*(half>.2?2.24:1.75)});
    }
  }

  // Keep the tires vertical. Lower the carriage through the bay before
  // spreading the main legs, so reversing the motion follows the same path.
  const up=new V(0,1,0);
  function strut(radius:number,material:T.Material){
    target=gear;
    const rod=cylinder(0,0,0,radius,1,material);
    const axis=new V();
    return (a:T.Vector3,b:T.Vector3)=>{
      rod.position.lerpVectors(a,b,.5);
      axis.subVectors(b,a);
      rod.scale.y=axis.length();
      rod.quaternion.setFromUnitVectors(up,axis.normalize());
    };
  }
  for(const side of [-1,0,1]){
    const wheel=new T.Group();
    const radius=side ? .235 : .176;
    const top=new V(side ? .72 : -2.83,.075,side ? side*.042 : -.102);
    const knee=new V(),axle=new V(),brace=top.clone();
    brace.x+=side ? -.34 : .17;
    const piston=strut(.031,panel);
    const lower=strut(.031,steel);
    const support=strut(.026,trim);
    target=wheel;
    const tire=new T.Mesh(new T.TorusGeometry(radius*.72,radius*.28,14,36),dark);
    wheel.add(tire);
    cylinder(0,0,0,radius*.49,.105,panel).rotation.x=Math.PI/2;
    cylinder(0,0,0,.045,.222,steel).rotation.x=Math.PI/2;
    gear.add(wheel);
    legs.push(p=>{
      const spread=T.MathUtils.smootherstep(p,.51,1);
      const drop=T.MathUtils.smoothstep(p,0,.68);
      // Stowed wheels remain inside the well, behind the closed doors.
      wheel.position.set(top.x+(side ? -.08 : .045)*spread,
        -.19-(side ? .99 : .83)*drop-(side ? .265 : .484)*spread,
        side*(.14+1.08*spread));
      knee.copy(top);
      knee.z+=side*.098*spread;
      knee.y-=.14+.66*drop+.105*spread;
      axle.copy(wheel.position);
      axle.z-=(side||1)*.102;
      piston(top,knee);
      support(brace,knee);
      lower(knee,axle);
    });
  }
  batch(body);
  body.add(gear,decals,...surfaces);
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

  // Integrate three blade sweeps into one translucent rotor disc. The fast
  // edges stay faint so a low frame rate cannot make the prop spin backwards.
  const rotorCanvas=document.createElement("canvas");
  rotorCanvas.width=rotorCanvas.height=512;
  const brush=rotorCanvas.getContext("2d")!;
  brush.translate(256,256);
  const radial=brush.createRadialGradient(0,0,22,0,0,256);
  radial.addColorStop(0,"#1a232e80");
  radial.addColorStop(.25,"#26344742");
  radial.addColorStop(.88,"#232a351d");
  radial.addColorStop(.94,"#ffce6921");
  radial.addColorStop(1,"#ffce6900");
  brush.fillStyle=radial;
  brush.fillRect(-256,-256,512,512);
  for(let i=0;i<3;i++){
    brush.rotate(Math.PI*2/3);
    for(let j=0;j<28;j++){
      brush.beginPath();
      brush.moveTo(0,0);
      brush.arc(0,0,247,-j*.042,.05);
      brush.fillStyle="rgba(25,34,46,0.004)";
      brush.fill();
    }
  }
  const sweep=new T.CanvasTexture(rotorCanvas);
  sweep.colorSpace=T.SRGBColorSpace;
  const blur=new T.Mesh(new T.PlaneGeometry(3.22,3.22),
    new T.MeshBasicMaterial({map:sweep,side:T.DoubleSide,transparent:true,
      depthWrite:false,forceSinglePass:true}));
  blur.rotation.y=Math.PI/2;
  const blades=prop.children.filter(p=>p instanceof T.Mesh && (p.material===dark || p.material===yellow));
  prop.add(blur);
  let progress=0;
  let deployed=false;
  function setGear(down:boolean,instant:boolean){
    deployed=down;
    if(instant)progress=Number(down);
  }
  function update(time:number,dt:number,playing:boolean){
    const delta=Number(deployed)-progress;
    progress+=Math.sign(delta)*Math.min(Math.abs(delta),dt/2.2);
    const open=T.MathUtils.smootherstep(progress,0,.27);
    const down=T.MathUtils.clamp((progress-.28)/.72,0,1);
    for(const door of doors)door(open);
    for(const leg of legs)leg(down);
    for(const control of controls)control(time,T.MathUtils.smoothstep(down,0,1));
    blur.visible=playing;
    for(const blade of blades)blade.visible=!playing;
    const phase=time%1.65;
    const flash=(at:number)=>Math.exp(-(((phase-at)/.055)**2));
    for(const light of lights)light.opacity=.49+.51*(flash(.12)+flash(.34));
    return progress;
  }
  function setExtended(extended:boolean){
    for(const wing of wings)wing.scale.z=extended?1.2:1;
  }
  update(0,0,false);
  return {body,prop,turret,setGear,setExtended,update,loadout};
}
