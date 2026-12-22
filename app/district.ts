import * as T from "three";

export const streetLevel = -52;
export const districtSize = 400;

// One repeatable city tile. Batch the architecture by shape, including the
// smaller details, so adding a street does not add a draw call per house.
export function district(id:number) {
  let seed=309+id;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const pick=(palette:number[])=>palette[Math.floor(rand()*palette.length)];
  type Part=[number,number,number,number,number,number,number];
  const boxes:Part[]=[], roofs:Part[]=[], trees:Part[]=[];
  function box(...part:Part){boxes.push(part)}
  const asphalt=0x41484e, concrete=0xb6b3a8;
  if(id===3)airfield();
  else neighborhood();

  function airfield(){
    const chalk=0xf2ecd6, yellow=0xe6b744, olive=0x646e51, glass=0x294353;
    box(0,-.15,0,400,.3,500,0x788059);
    box(0,.04,0,400,.08,30,asphalt);
    for(let x=-195;x<200;x+=10)box(x,.102,0,5,.035,.5,chalk);
    for(const side of [-1,1]){
      box(0,.1,side*14,400,.025,.26,chalk);
      box(0,.04,side*52,400,.08,48,0x939893);
      box(0,.105,side*35,400,.03,.25,yellow);
      for(const x of [-150,-50,50,150]){
        box(x,.039,side*21.5,13,.076,13,asphalt);
        box(x,.125,side*25, .25,.03,20,yellow);
        for(let i=0;i<4;i++)box(x-4+i*2.6,.11,side*11,1,.03,4,chalk);
      }
      for(let x=-180;x<200;x+=40){
        if(side===1 && x===20)continue;
        box(x,5,side*68,31,10,21,olive);
        roofs.push([x,10,side*68,32,4,22,0x485451]);
        box(x,4.2,side*57.4,25,8.4,.4,0x394245);
        for(let i=-2;i<=2;i++)box(x+i*5,4.1,side*57,4.85,8,.3,0x75817a);
        box(x,.12,side*46,.24,.03,19,yellow);
        // Parked aircraft silhouettes on the apron.
        if(rand()>.28){
          const body=0xb3babb;
          box(x,1.4,side*46,1.6,1.5,13,body);
          box(x,1.5,side*46,17,.38,2.4,body);
          box(x,1.8,side*51,6,.36,1.4,body);
          box(x,2.9,side*51,.36,2.5,1.6,olive);
          box(x,2.1,side*42,1.2,.6,2.7,glass);
          for(const dx of [-2,2])box(x+dx,.66,side*46,.45,1.32,1,asphalt);
        }
      }
      for(let x=-180;x<200;x+=30){
        box(x,.18,side*88,30,.36,9,asphalt);
        for(let z=109;z<226;z+=36){
          box(x,3,side*z,19,6,24,0xb6af91);
          roofs.push([x,6,side*z,20,2,25,olive]);
          for(const face of [-1,1])box(x,3.7,side*z+face*12,17,1.3,.15,glass);
          trees.push([x+12,3,side*z,2.6,4,2.6,0x405738]);
        }
      }
    }
    // Observation tower with a glazed cab, balcony and striped beacon mast.
    box(20,10,60,7,20,7,concrete);
    box(20,19,60,14,1,13,olive);
    box(20,21,60,12,3,11,glass);
    box(20,23,60,13,1,12,0x485451);
    for(let i=0;i<6;i++)box(20,24+i,60,.45,1,.45,i%2?0xbf4331:chalk);
    for(let i=0;i<4;i++){
      box(8,.98,42+i*3,5,1.8,2,olive);
      box(9.5,2,42+i*3,1.8,.65,1.9,glass);
    }
  }

  function neighborhood(){
  box(0,-.15,0,400,.3,500,asphalt);
  for(let x=-200;x<200;x+=50){
    for(let z=-250;z<250;z+=50){
      const cx=x+25, cz=z+25;
      box(cx,.06,cz,42,.12,42,concrete);
      box(cx,.14,cz,39,.06,39,pick([0x78935e,0x849d68,0x70885a]));
      for(let n=7;n<46;n+=6){
        box(x+n,.018,z,3,.025,.14,0xe3ce92);
        box(x,.018,z+n,.14,.025,3,0xe3ce92);
      }
      const park=rand()<(id===0?.14:.07);
      const count=id===0?3:2;
      for(const side of [-1,1]){
        for(let i=0;i<count;i++){
          const px=cx+(i-(count-1)/2)*37/count;
          const pz=cz+side*9.5;
          const house=id===0 || (id===1 && rand()<.35);
          const w=house?9:15, d=house?10:14;
          const floors=house?1+Math.floor(rand()*2):2+Math.floor(rand()*(id===2?8:3));
          const h=floors*3;
          if(!park){
            box(px,.17+h/2,pz,w,h,d,pick([0xe3d6bd,0xc6cdd0,0xaf8870,0xd9c8b4,0xaaa595]));
            box(px,.18,pz+side*(d/2+1.6),2,.04,3.2,concrete);
            box(px,1.32,pz+side*d/2,1.35,2.3,.24,0x493b34);
            for(let f=0;f<floors;f++){
              for(const face of [-1,1]){
                box(px,1.95+3*f,pz+face*d/2,w-.9,1.1,.07,0x385263);
                box(px+face*w/2,1.95+3*f,pz,.07,1.1,d-1,0x405765);
              }
            }
            for(const a of [-.28,0,.28]){
              box(px+a*w,.17+h/2,pz,.48,h,d+.1,0xd8d4c7);
            }
            if(house){
              roofs.push([px,h+.17,pz,w+.85,2.6,d+.85,pick([0xa34832,0x854534,0x485360,0x725648])]);
              box(px+2,h+2,pz+2,.87,1.9,.86,0x91644c);
            }else{
              box(px,h+.3,pz,w+.4,.32,d+.4,0x67747a);
              box(px-2,h+.91,pz,4,1,3,0xbec2bb);
              box(px+3,h+.75,pz-2,2,.7,2,0x495460);
            }
          }
          const tx=px+(house?4:5), tz=cz+side*18.2;
          box(tx,1.55,tz,.42,3,.42,0x69513e);
          trees.push([tx,3.87,tz,1.85,2.45,1.85,pick([0x355d39,0x638348,0x477643])]);
          if(park) trees.push([px,3.5,pz,4,5,4,0x406939]);
        }
        const carX=cx+rand()*25-12,carZ=cz+side*22.1;
        box(carX,.5,carZ,4.1,.88,1.84,pick([0xb24836,0x294562,0xe9e5dc,0x30353c]));
        box(carX,.99,carZ,2.4,.6,1.65,0x586975);
      }
    }
  }
  }
  const tile=new T.Group();
  function batch(geometry:T.BufferGeometry,parts:Part[]){
    if(!parts.length)return;
    const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:.88}),parts.length);
    const matrix=new T.Matrix4(),color=new T.Color();
    parts.forEach(([x,y,z,w,h,d,c],i)=>{
      mesh.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));
      mesh.setColorAt(i,color.setHex(c));
    });
    tile.add(mesh);
  }
  const roof=new T.BufferGeometry();
  roof.setAttribute("position",new T.Float32BufferAttribute([
    -.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5,-.5,1,0,.5,1,0],3));
  roof.setIndex([0,4,5,0,5,1,3,2,5,3,5,4,0,3,4,1,5,2,0,1,2,0,2,3]);
  const pitched=roof.toNonIndexed();
  pitched.computeVertexNormals();
  batch(new T.BoxGeometry(),boxes);
  batch(pitched,roofs);
  batch(new T.IcosahedronGeometry(1,0),trees);
  const city=new T.Group();
  for(const x of [-400,0,400]){
    const copy=tile.clone();
    copy.position.set(x,streetLevel,0);
    city.add(copy);
  }
  return city;
}
