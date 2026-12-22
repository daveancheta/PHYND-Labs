import * as T from "three";
import { floorY, padX, padZ, period, randomStream, spurX, trackZ } from "./rangeLayout";
import { createTerrain, elevation } from "./rangeTerrain";
import { paintedRings, rangeProp, weatheredMetal } from "./rangeProps";

function scrubTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ink = canvas.getContext("2d")!;
  const rand = randomStream(148);
  // Draw the bare stems first, then broken tufts of leaves and dry seed heads.
  for(let i=0;i<94;i++){
    const a=rand()*Math.PI, r=32+rand()*89;
    const x=128+Math.cos(a)*r,y=224-Math.sin(a)*r*1.64-rand()*24;
    ink.strokeStyle=rand()>.45?"#95754b":"#5b5038";
    ink.lineWidth=1+rand();
    ink.beginPath();
    ink.moveTo(128+rand()*30-15,256);
    ink.quadraticCurveTo(x,206,x,y);
    ink.stroke();
    for(let leaf=0;leaf<35;leaf++){
      const span=rand()*17;
      ink.fillStyle=rand()>.87?"#c7aa63":rand()>.5?"#858046":"#4f5637";
      ink.fillRect(x+(rand()-.5)*span*2,y+rand()*42-16,1+rand()*4,2+rand()*6);
    }
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}

// Distort a shared mesh, including its underside, so outcrops have a broken
// silhouette and stay bedded in the slope when viewed from ground level.
function sandstone(detail:number) {
  const rock=new T.IcosahedronGeometry(1,detail);
  const {position,normal}=rock.attributes;
  const colors=new Float32Array(position.count*3);
  for(let i=0; i<position.count; i++){
    const x=position.getX(i), y=position.getY(i), z=position.getZ(i);
    const layers=Math.cos(y*14+z*2.3+x*2);
    const grit=Math.sin(x*11+z*15)*Math.cos(y*13+x*4);
    const r=1+.12*layers+.13*grit-.18*y;
    position.setXYZ(i,x*r+.19*y, y*.95-.09*layers+.22*x, z*r-.14*x);
    const value=(.9+.17*layers+.16*grit)*(.55+.45*T.MathUtils.smoothstep(y,-.12,.48));
    colors.set([value,value*.97,value*.94],i*3);
  }
  rock.setAttribute("color",new T.BufferAttribute(colors,3));
  rock.computeVertexNormals();
  const n=new T.Vector3(),radial=new T.Vector3();
  for(let i=0;i<position.count;i++){
    radial.fromBufferAttribute(position,i).normalize();
    n.fromBufferAttribute(normal,i).lerp(radial,.49).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);
  }
  return rock;
}

type Scatter = { x:number; y:number; z:number; size:number; angle:number; tint:number; aspect:number };

function createScatter() {
  const rockShape=sandstone(2), distantShape=sandstone(0);
  const mat=new T.MeshStandardMaterial({roughness:1,vertexColors:true});
  const twig=new T.PlaneGeometry(2,1.53).translate(0,.72,0);
  const bushMat=new T.MeshLambertMaterial({
    map:scrubTexture(),side:T.DoubleSide,alphaTest:.37,alphaToCoverage:true,
  });
  const color=new T.Color(), plant=new T.Object3D();
  return (rocks: Scatter[], brush: Scatter[]) => {
    const lod=new T.LOD();
    const near=new T.Group(), far=new T.Group();
    function build(group:T.Group,items:Scatter[],shape:T.BufferGeometry,foliage:boolean){
      if(!items.length)return;
      const detailed=group===near;
      const crossed=foliage && detailed;
      const count=crossed?3:1;
      const mesh=new T.InstancedMesh(shape,crossed?bushMat:mat,items.length*count);
      let i=0;
      for(const {x,y,z,size,angle,tint,aspect} of items){
        plant.position.set(x,y,z);
        if(foliage&&!detailed)plant.position.y+=size*.38;
        for(let j=0;j<count;j++){
          plant.rotation.set(crossed?.29:.14*aspect,angle+j*Math.PI/3,crossed?0:.21*aspect);
          if(crossed)plant.scale.set(size,size*aspect,size);
          else plant.scale.set(size,size*(foliage?.72:.68)*aspect,size*(1.32-.5*aspect));
          plant.updateMatrix();
          mesh.setMatrixAt(i,plant.matrix);
          mesh.setColorAt(i++,color.setHex(crossed?0xffffff:tint));
        }
      }
      mesh.castShadow=mesh.receiveShadow=detailed;
      group.add(mesh);
    }
    build(near,rocks,rockShape,false);
    build(near,brush,twig,true);
    build(far,rocks,distantShape,false);
    build(far,brush,distantShape,true);
    lod.addLevel(near,0);
    lod.addLevel(far,168,.15);
    return lod;
  };
}

export function createDesert() {
  const root=new T.Group();
  root.position.y=floorY;
  const canvas=document.createElement("canvas");
  canvas.width=3072;
  canvas.height=1536;
  const contact=new T.CanvasTexture(canvas);
  contact.flipY=false;
  contact.wrapS=T.RepeatWrapping;
  const makeChunk=createScatter();
  const ground=createTerrain(contact);
  for(const x of [-period,0,period]){
    const tile=ground.clone();
    tile.position.x=x;
    root.add(tile);
  }

  // Wrap scenery by chunk well inside the fog rather than cloning every prop.
  const wrapping: {node:T.Object3D; x:number}[]=[];
  const parts: {x:number; z:number; size:number; height:number}[]=[];
  const pads: [number,number, "container"|"shell"][]=[
    [padX,padZ,"shell"],[-104,-7,"container"],[-99,34,"container"],
    [44,-40,"shell"],[70,-12,"container"],[158,31,"container"],
    [202,-6,"shell"],[-254,2,"shell"],[335,25,"container"],
  ];
  const rings=paintedRings();
  const metal=weatheredMetal();
  function place(node:T.Object3D,x:number,z:number){
    node.position.set(x,0,z);
    root.add(node);
    wrapping.push({node,x});
  }
  const sets=pads.map(([x,z,kind],i)=>{
    const group=new T.Group();
    const prop=rangeProp(kind,i+1,metal);
    group.add(rings.clone(),prop);
    place(group,x,z);
    parts.push({x,z,size:kind==="shell"?2:2.9,height:2.4});
    return {group,prop};
  });
  const random=randomStream(892);
  for(let j=0;j<8;j++){
    const center=(j-3.5)*96;
    const scatter:Scatter[]=[],shrubs:Scatter[]=[];
    for(let i=0;i<264;i++){
      const cx=center+random()*96-48,cz=(random()-.5)*342;
      const bush=random()<.44;
      const size=(bush?.27:.17)+Math.pow(random(),3)*(bush?.72:Math.abs(cz)>63?4.1:1.43);
      const count=1+Math.floor(random()**2*6);
      for(let k=0;k<count;k++){
        const spread=k===0?0:(1+random()*3)*size;
        const a=random()*Math.PI*2;
        const x=cx+Math.cos(a)*spread,z=cz+Math.sin(a)*spread;
        if(Math.abs(x)>period/2-2 || Math.abs(trackZ(x)-z)<3.9 || Math.abs(spurX(z)-x)<3.6 ||
          pads.some(([px,pz])=>(px-x)**2+(pz-z)**2<109))continue;
        const radius=k===0?size:size*(.12+random()*.53);
        const aspect=.53+random()*.7;
        const y=elevation(x,z)-radius*(bush?.04:.115);
        const item={x:x-center,y,z,size:radius,angle:random()*Math.PI*2,aspect,
          tint:bush?0x777043:random()<.52?0x9c7052:random()<.6?0xb98864:0x93674d};
        (bush?shrubs:scatter).push(item);
        parts.push({x,z,height:radius*aspect*(bush?1:.65),size:radius});
      }
    }
    place(makeChunk(scatter,shrubs),center,0);
  }

  // Bake sunward contact shading into the ground when lighting changes.
  // Only the close-up set needs full resolution dynamic shadows.
  function light(direction:T.Vector3){
    const ink=canvas.getContext("2d")!;
    ink.setTransform(4,0,0,4,canvas.width/2,canvas.height/2);
    ink.fillStyle="black";
    ink.fillRect(-period/2,-192,period,384);
    ink.lineCap="round";
    for(const {x,z,size,height} of parts){
      const offset=height/Math.max(.24,direction.y);
      const radius=Math.max(.28,size*1.6);
      const ambient=ink.createRadialGradient(x,z,0,x,z,radius);
      ambient.addColorStop(0,"#fff");
      ambient.addColorStop(.48,"#ffffffaa");
      ambient.addColorStop(1,"#ffffff00");
      ink.fillStyle=ambient;
      ink.fillRect(x-radius,z-radius,radius*2,radius*2);
      ink.strokeStyle="rgba(255,255,255,.60)";
      ink.lineWidth=Math.max(.2,size*1.62);
      ink.beginPath();
      ink.moveTo(x,z);
      ink.lineTo(x-offset*direction.x,z-offset*direction.z);
      ink.stroke();
    }
    contact.needsUpdate=true;
  }
  return {
    root,light,
    subject:sets[0].prop,
    pad:sets[0].group,
    update(distance:number){
      const offset=T.MathUtils.euclideanModulo(distance+period/2,period)-period/2;
      root.position.x=offset;
      for(const {node,x} of wrapping)node.position.x=x-period*Math.round((x+offset)/period);
    },
    dispose(){contact.dispose()},
  };
}
