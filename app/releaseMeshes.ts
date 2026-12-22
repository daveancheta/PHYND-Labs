import * as T from "three";

export function releaseMeshes(group:T.Object3D){
  const resources=new Set<{dispose:()=>void}>();
  group.traverse(o=>{
    if(o instanceof T.InstancedMesh)resources.add(o);
    if(o instanceof T.Mesh){
      resources.add(o.geometry);
      resources.add(o.material);
      if(o.material.map)resources.add(o.material.map);
      if(o.material.normalMap)resources.add(o.material.normalMap);
      if(o.material.roughnessMap)resources.add(o.material.roughnessMap);
    }
  });
  for(const resource of resources)resource.dispose();
}
