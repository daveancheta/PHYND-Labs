import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function aircraft(){
  const body = new T.Group();
  const silver = new T.MeshStandardMaterial({color:0xbac3cb, metalness:.32, roughness:.52,side:T.DoubleSide});
  const dark = new T.MeshStandardMaterial({color:0x242f3a});
  const glass = new T.MeshStandardMaterial({color:0x126285,roughness:.12});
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
    body.add(part);
    return part;
  }
  // Sample the hull itself so access panels follow the nose and belly contours.
  function skin(t:number,angle:number){
    const {x,y,z:r}=curve.getPoint(t);
    return new V(x,y+r*Math.cos(angle),.86*r*Math.sin(angle));
  }
  for(const t of [.25,.41,.51,.75,.875]){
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
  oval(-3.81,-.68,0,.39,.38,.39);
  for(const [y,z,r] of [[-.71,.105,.153],[-.65,-.17,.085],[-.83,-.125,.068]]){
    const x=-3.81-Math.sqrt(.39**2-(y+.68)**2-z*z);
    cylinder(x,y,z,r,.094,dark).rotation.z=Math.PI/2;
    oval(x-.05,y,z,.024,r*.78,r*.78,glass);
    oval(x-.071,y+r*.26,z+r*.24,.005,r*.13,r*.17,silver);
  }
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
  body.add(prop);
  prop.add(oval(.07,0,0,.38,.23,.23,panel));
  for(let i=0;i<3;i++){
    const blade=new T.Group();
    blade.rotation.x=i*Math.PI*2/3;
    prop.add(blade);
    blade.add(oval(0,.83,0,.048,.78,.106,dark));
    blade.add(oval(0,1.534,0,.027,.084,.052,yellow));
    blade.add(oval(0,.24,0,.069,.13,.07,steel));
  }

  // Cosine spacing gives the leading edge a round profile and a fine trailing edge.
  function foil(root:T.Vector3,span:T.Vector3,chord:number,tip:number,thickness:number){
    const normal=new V(0,span.z,-span.y).normalize();
    function point(t:number,u:number,face:number){
      const width=T.MathUtils.lerp(chord,tip,t);
      const height=thickness*width*face*Math.sqrt(u)*(1-u)*(1-.36*u);
      return root.clone().addScaledVector(span,t)
        .addScaledVector(normal,height).add(new V((u-.5)*width,0,0));
    }
    const coords=[],indices=[];
    for(let row=0;row<=2;row++){
      for(let j=0;j<32;j++){
        const u=(1-Math.cos(j*Math.PI/16))/2;
        coords.push(...point(row/2,u,j<16?1:-1).toArray());
        const a=row*32+j,b=row*32+(j+1)%32;
        if(row<2) indices.push(a,a+32,b,b,a+32,b+32);
      }
    }
    for(let j=1;j<31;j++) indices.push(64,64+j,65+j,0,j+1,j);
    const geometry=new T.BufferGeometry();
    geometry.setAttribute("position",new T.Float32BufferAttribute(coords,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    body.add(new T.Mesh(geometry,silver));
    for(const face of [-1,1]){
      seam(Array.from({length:17},(_,i)=>point(.08+.9*i/16,.74,face)),.011);
      for(const t of [.08,.54,.98]){
        seam(Array.from({length:17},(_,i)=>point(t,i/16,face)),.007);
      }
    }
  }
  const olive = new T.MeshStandardMaterial({color:0x535b40,roughness:.7});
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
        body.add(new T.Mesh(fin,trim));
      }
    }
  }
  foil(new V(3.45,-.12,0),new V(.65,-1.32,0),1.18,.36,.12);
  for(const side of [-1,1]){
    foil(new V(-.07,.055,0),new V(.55,.26,side*10),1.75,.56,.16);
    foil(new V(3.04,.08,side*.14),new V(1.05,2.15,side*2.24),1.46,.51,.124);
    oval(-.06,.03,side*.4,1.24,.19,.34);
    oval(.48,.31,side*10,.29,.048,.067,trim);
    oval(.34,.315,side*10.04,.117,.044,.043,
      new T.MeshBasicMaterial({color:side===1?0x31ff98:0xff3421}));
    cylinder(-3.81,-.68,side*.37,.122,.064,panel).rotation.x=Math.PI/2;
    cylinder(-3.81,-.68,side*.405,.076,.012,trim).rotation.x=Math.PI/2;
    oval(3.11,.26,side*.35,.53,.147,.108,steel);
    oval(3.45,.26,side*.405,.22,.103,.065,dark);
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
      missile(y-.49,z);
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
  body.remove(prop);
  batch(body);
  batch(prop);
  body.add(prop);
  return {body,prop};
}
