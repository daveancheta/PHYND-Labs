import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { randomStream } from "./rangeLayout";

export function weatheredMetal() {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=512;
  const ink=canvas.getContext("2d")!;
  const rand=randomStream(493);
  ink.fillStyle="#f4f4f2";
  ink.fillRect(0,0,512,512);
  for(let i=0;i<7500;i++){
    ink.fillStyle=i%2?"#48250e12":"#41352510";
    ink.fillRect(rand()*512,rand()*512,rand()*7,rand()*41);
  }
  for(let i=0;i<180;i++){
    const x=rand()*512,y=rand()*512;
    for(let j=0;j<24;j++){
      ink.fillStyle=j%2?"#9b411758":"#351a1359";
      ink.fillRect(x+(rand()+rand()-1)*28,y+(rand()+rand()-1)*17,rand()*6,rand()*6);
    }
    ink.fillStyle="#623b232d";
    ink.fillRect(x,y,1+rand()*5,rand()*91);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.anisotropy=4;
  return map;
}

// Bake each static set to one material. Use a smaller silhouette beyond the
// detail threshold so ribs, hinges and wheel wells don't shimmer at distance.
function buildSet(kind: "container" | "shell", detailed: boolean, seed: number, map:T.Texture) {
  const random = randomStream(seed);
  const shapes: T.BufferGeometry[] = [];
  const steel = 0x54514a, rubber = 0x302f2c, rust = 0x8c4d30;
  const paint = [0xb45b35, 0x91a7a0, 0x738189, 0xd2854d][seed % 4];
  function piece(shape: T.BufferGeometry, x:number,y:number,z:number,color:number) {
    if(shape.index)shape=shape.toNonIndexed();
    shape.translate(x,y,z);
    const {position,uv}=shape.attributes;
    const count = shape.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const coat = new T.Color(color);
    for(let i=0;i<count;i++){
      const px=position.getX(i),py=position.getY(i),pz=position.getZ(i);
      uv.setXY(i,(px+pz*.79)*.47, (py+pz*.48)*.47);
      const wear = (.87 + random() * .18) * (.72 + .28*T.MathUtils.smoothstep(py,.24,1.25));
      colors[i*3] = coat.r * wear;
      colors[i*3+1] = coat.g * wear;
      colors[i*3+2] = coat.b * wear;
    }
    shape.setAttribute("color",new T.BufferAttribute(colors,3));
    shapes.push(shape);
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number){
    piece(new T.BoxGeometry(w,h,d),x,y,z,color);
  }

  function panel(x:number,y:number,z:number,w:number,h:number,d:number,tone:number,slope=0){
    const shape = detailed ? new RoundedBoxGeometry(w,h,d,1,.055) : new T.BoxGeometry(w,h,d);
    piece(shape.rotateZ(slope),x,y,z,tone);
  }

  if(kind === "container") {
    box(0,1.24,0,6,2.48,2.38,paint);
    if(detailed) {
      for(let i=-13;i<=13;i++){
        const x=i*.21;
        box(x,1.26,0,.09,2.37,2.45,paint);
        box(x,2.5,0,.075,.045,2.27,rust);
      }
      for(const side of [-1,1]){
        for(const y of [.07,2.47]) box(0,y,side*1.224,6.12,.12,.105,steel);
        for(const end of [-1,1]) {
          box(side*3,1.24,end*1.222,.14,2.52,.14,steel);
          box(side*3.02,1.24,end*.565,.052,2.3,1.09,paint);
          for(const rod of [.25,.82])box(side*3.07,1.24,end*rod,.048,2.3,.04,0x999385);
        }
        box(-2.44,1.89,side*1.235,.48,.34,.02,0xdbd2b5);
        for(let i=0;i<3;i++)box(-2.44,1.96-i*.07,side*1.249,.35,.028,.012,steel);
      }
    }
  } else {
    // An abandoned pickup shell. Open frames reveal the bare cabin and bed.
    const trim=0xa59b87;
    box(0,.57,0,4.7,.18,1.49,steel);
    panel(-1.6,1.03,0,1.5,.33,1.91,paint,.044);
    panel(-1.61,1.235,0,1.48,.105,1.79,paint,.069);
    box(-.82,.94,0,.21,.74,1.76,rust);
    panel(-.03,1.976,0,1.24,.107,1.88,paint,-.021);
    panel(.52,1.03,0,.1,.79,1.92,paint);
    box(1.44,.815,0,1.89,.13,1.93,steel);
    panel(2.345,1.035,0,.114,.59,1.96,paint);
    for(const sign of [-1,1]){
      panel(1.425,1.08,sign*.939,1.91,.6,.132,paint);
      panel(-.16,.978,sign*.91,1.258,.698,.118,paint);
      panel(-.716,1.6,sign*.877,.081,.756,.081,steel,-.42);
      panel(.491,1.6,sign*.873,.098,.72,.094,paint,.036);
      panel(sign*2.355,.608,0,.226,.17,1.995,steel);
      for(const x of [-1.576,1.579]){
        const wheel=detailed ? new T.TorusGeometry(.324,.118,10,28)
          : new T.CylinderGeometry(.437,.437,.31,9).rotateX(Math.PI/2);
        piece(wheel,x,.432,sign*.939,rubber);
        if(!detailed)continue;
        const hub = (radius:number,z:number,length:number,color:number) =>
          piece(new T.CylinderGeometry(radius,radius,length,20).rotateX(Math.PI/2),
            x,.432,sign*z,color);
        hub(.242,.941,.153,rust);
        hub(.202,1.022,.029,steel);
        hub(.097,1.047,.054,trim);
        for(let k=0;k<7;k++){
          const a=k*Math.PI*2/7;
          piece(new T.CylinderGeometry(.027,.027,.014,6).rotateX(Math.PI/2),
            x+.146*Math.sin(a),.432+.146*Math.cos(a),sign*1.04,rubber);
        }
        const arch=new T.TorusGeometry(.524,.066,6,14,Math.PI);
        piece(arch,x,.493,sign*1.003,paint);
        panel(x,.973,sign*.96,.835,.132,.186,paint);
      }
      if(detailed){
        box(-.19,.607,sign*.966,1.66,.087,.117,rust);
        box(-.16,1.328,sign*.945,1.39,.042,.068,trim);
        box(.257,1.227,sign*.982,.194,.048,.049,steel);
        box(1.4,1.393,sign*.944,1.865,.028,.139,trim);
        panel(-2.377,1.056,sign*.713,.066,.204,.322,trim);
        panel(-2.419,1.054,sign*.713,.026,.156,.237,sign>0?rubber:0xb6996e);
        panel(2.421,1.096,sign*.84,.053,.36,.166,0x80291b);
        panel(-.688,1.397,sign*1.018,.093,.13,.243,steel);
        box(.474,1.915,sign*.442,.061,.104,.911,steel);
        for(const x of [-.727,.445])box(x,.968,sign*.971,.017,.613,.01,rust);
        for(let i=0;i<6;i++)box(1.473,.9,sign*(i+.5)*.14,1.61,.045,.048,rust);
      }
    }
    if(detailed){
      box(-2.359,.977,0,.058,.356,1.086,rubber);
      for(let i=0;i<4;i++)box(-2.4,1.105-i*.084,0,.042,.033,1.04,steel);
      box(-2.451,.625,0,.036,.132,.422,trim);
      box(-.724,1.223,0,.183,.142,1.743,steel);
      box(-.143,.706,0,1.138,.057,1.787,rust);
      panel(.326,1.047,0,.11,.654,1.566,steel,-.094);
      const column=new T.TorusGeometry(.171,.019,6,19).rotateY(.94);
      piece(column,-.555,1.296,.427,rubber);
      box(2.416,1.2,0,.039,.075,.31,steel);
    }
  }
  const geometry=mergeGeometries(shapes);
  shapes.forEach(part=>part.dispose());
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({map,vertexColors:true,metalness:.28,roughness:.75}));
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

export function rangeProp(kind: "container" | "shell", seed:number, map:T.Texture) {
  const prop=new T.LOD();
  prop.addLevel(buildSet(kind,true,seed,map),0);
  prop.addLevel(buildSet(kind,false,seed,map),102,.12);
  prop.rotation.y=kind==="shell" ? 1.39+seed*.41 : .29+seed*.41;
  return prop;
}

export function paintedRings() {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=512;
  const ink=canvas.getContext("2d")!;
  ink.translate(256,256);
  for(const [r,width,color] of [[236,9,"#ede3c9"],[215,15,"#a43d21"],[158,9,"#f2e6cb"],[98,18,"#a43d21"]] as const){
    ink.lineWidth=width;
    ink.strokeStyle=color;
    ink.beginPath();
    ink.arc(0,0,r,0,Math.PI*2);
    ink.stroke();
  }
  ink.fillStyle="#fff4d8";
  for(let i=0;i<4;i++){
    ink.fillRect(-6,155,12,97);
    ink.rotate(Math.PI/2);
  }
  const random=randomStream(75);
  ink.globalCompositeOperation="destination-out";
  for(let i=0;i<17500;i++){
    ink.globalAlpha=random()*.7;
    ink.fillRect(random()*512-256,random()*512-256,random()*5,random()*4);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const rings=new T.Mesh(new T.PlaneGeometry(18,18).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,opacity:.84,roughness:1}));
  rings.receiveShadow=true;
  rings.position.y=.026;
  rings.renderOrder=1;
  return rings;
}
