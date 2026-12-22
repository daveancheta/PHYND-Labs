import * as T from "three";

// Divide the painted skin along its existing mesh seams so the closed panels
// follow the same compound curves and markings as the flight model.
export function openPanels(skin:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>) {
  const root=new T.Group();
  const geometry=skin.geometry;
  const index=geometry.getIndex()!;
  const positions=geometry.getAttribute("position");
  const uv=geometry.getAttribute("uv");
  const point=(i:number)=>new T.Vector3().fromBufferAttribute(positions,i);
  const stations=[-4.58,-3.38,-2.1,-.83,1.48,3.94];
  const buckets=stations.map(()=>[] as number[]);
  const fixed=buckets[0];
  for(let k=0;k<index.count;k+=3){
    const a=index.getX(k),b=index.getX(k+1),c=index.getX(k+2);
    const x=Math.min(positions.getX(a),positions.getX(b),positions.getX(c));
    const v=1-(uv.getY(a)+uv.getY(b)+uv.getY(c))/3;
    const region=stations.findIndex(edge=>x<edge);
    const bucket=v>3/64 && v<29/64 && region>0 ? buckets[region] : fixed;
    bucket.push(a,b,c);
  }
  const metal=new T.MeshStandardMaterial({color:0x697c86,metalness:.55,roughness:.38});
  const seal=new T.MeshStandardMaterial({color:0x23303a,roughness:.8});
  const trim=new T.MeshStandardMaterial({color:0xc5b17d,metalness:.45});
  const lining=new T.MeshStandardMaterial({color:0x52616a,side:T.BackSide,metalness:.32,roughness:.5});
  const outside=skin.material.clone();
  outside.side=T.FrontSide;
  const pivots:T.Group[]=[];
  function rail(parent:T.Object3D,points:T.Vector3[],radius:number,material:T.Material){
    const curve=new T.CatmullRomCurve3(points);
    parent.add(new T.Mesh(new T.TubeGeometry(curve,Math.max(8,points.length*2),radius,7,false),material));
  }
  for(const [n,indices] of buckets.entries()){
    const geom=geometry.clone();
    geom.setIndex(indices);
    const panel=new T.Group();
    const outer=new T.Mesh(geom,outside);
    const inner=new T.Mesh(geom,lining);
    panel.add(outer,inner);
    root.add(panel);
    if(!n)continue;

    const ids=[...new Set(indices)];
    const rows=new Map<number,number[]>();
    for(const i of ids){
      const x=positions.getX(i);
      if(!rows.has(x))rows.set(x,[]);
      rows.get(x)!.push(i);
    }
    const profiles=[...rows.values()].sort((a,b)=>positions.getX(a[0])-positions.getX(b[0]));
    for(const row of profiles)row.sort((a,b)=>uv.getY(b)-uv.getY(a));
    const top=profiles.map(row=>point(row[0]));
    const bottom=profiles.map(row=>point(row[row.length-1]));
    const pivot=new T.Group();
    pivot.position.copy(top[Math.floor(top.length/2)]);
    root.add(pivot);
    pivot.add(panel);
    panel.position.copy(pivot.position).negate();
    panel.userData.panel=pivots.length;
    pivots.push(pivot);
    rail(root,top,.017,metal);
    rail(root,bottom,.021,trim);
    rail(panel,bottom,.013,seal);
    for(const row of [profiles[0],profiles[profiles.length-1]]){
      rail(panel,row.map(point),.012,seal);
    }
    for(let j=1;j<profiles.length-1;j+=5){
      const row=profiles[j];
      rail(panel,row.map(i=>{
        const p=point(i);
        p.z*=.94;
        return p;
      }),.012,metal);
    }
    for(const f of [.2,.8]){
      const at=top[Math.round((top.length-1)*f)];
      const hinge=new T.Mesh(new T.CylinderGeometry(.033,.033,.16,12),trim);
      hinge.rotation.z=Math.PI/2;
      hinge.position.copy(at);
      root.add(hinge);
    }
  }
  return {root,open(amount:number,angles?:readonly number[]){
    pivots.forEach((pivot,i)=>{pivot.rotation.x=-(angles?.[i]??amount)*2.24;});
  }};
}
