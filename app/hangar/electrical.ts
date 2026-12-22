import * as T from "three";
import type { Branch } from "./parts";

// A schematic drawn beside the model. The bus and branches are illustration
// coordinates, independent of the aircraft's physical harnesses.
export function electrical(body:T.Group){
  const root=new T.Group();
  root.visible=false;
  body.add(root);
  const supply=new T.MeshBasicMaterial({color:0xffae5c});
  const branch=new T.MeshBasicMaterial({color:0x4be5ff});
  const white=new T.MeshBasicMaterial({color:0xffffff});
  const lamp=new T.SphereGeometry(.05,12,8);
  const junction=new T.Vector3(-.2,.94,.72);
  const paths:Array<{group:T.Group,route:T.Curve<T.Vector3>,dot:T.Mesh,channel:Branch}>=[];
  function route(channel:Branch,start:T.Vector3,end:T.Vector3){
    const group=new T.Group();
    root.add(group);
    const color=channel==="All"?supply:branch;
    const level=channel==="Link"?1.46:channel==="Avionics"?1.18:
      channel==="Sensors"&&end.y<0?.66:.94;
    const path=new T.CatmullRomCurve3([
      start,start.clone().lerp(end,.18).setY(level),
      start.clone().lerp(end,.88).setY(level),end,
    ]);
    group.add(new T.Mesh(new T.TubeGeometry(path,48,.021,8,false),color));
    const node=new T.Mesh(lamp,color);
    node.position.copy(end);
    node.scale.setScalar(1.7);
    const dot=new T.Mesh(lamp,white);
    group.add(node,dot);
    paths.push({group,route:path,dot,channel});
  }
  route("All",new T.Vector3(2.6,.22,.27),junction);
  route("Avionics",junction,new T.Vector3(-2.77,.23,.37));
  route("Sensors",junction,new T.Vector3(-1.52,.17,.35));
  route("Sensors",junction,new T.Vector3(-3.81,-.64,.41));
  route("Link",junction,new T.Vector3(-3.94,.44,.36));
  function select(channel:Branch){
    for(const path of paths)path.group.visible=channel==="All"||path.channel==="All"||path.channel===channel;
  }
  function tick(time:number){
    for(const {route,dot,channel} of paths){
      const t=(time/3200)%1;
      const input=channel==="All";
      dot.visible=input?t<.42:t>=.42;
      if(dot.visible)route.getPointAt(input?t/.42:(t-.42)/.58,dot.position);
    }
  }
  return {root,select,tick};
}
