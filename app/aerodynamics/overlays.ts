import * as T from "three";
import type { Settings } from "./settings";

// Display a relative colour scale on the actual surface, with no pressure units.
export function overlays(scene:T.Scene,body:T.Group){
  const paint=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{wind:{value:0}},
    vertexShader:`
      varying vec3 n;
      void main(){
        n=normalize((vec4(normalMatrix*normal,0.)*viewMatrix).xyz);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float wind;
      varying vec3 n;
      vec3 ramp(float t){
        vec3 a=mix(vec3(.015,.09,1.),vec3(.02,.6,1.),smoothstep(0.,.25,t));
        a=mix(a,vec3(.13,.83,.4),smoothstep(.25,.5,t));
        a=mix(a,vec3(1.,.72,.09),smoothstep(.5,.75,t));
        return mix(a,vec3(1.,.08,.02),smoothstep(.75,1.,t));
      }
      void main(){
        vec3 normalDir=normalize(n);
        float band=-.39*normalDir.y+.52*max(0.,-normalDir.x)-.1*max(0.,normalDir.x);
        vec3 color=ramp(clamp(.5+wind*band,0.,1.));
        gl_FragColor=vec4(color*(.82+.18*normalDir.y),1.);
        #include <colorspace_fragment>
      }`,
  });
  const originals=new Map<T.Mesh,T.Material>();
  body.traverse(o=>{
    if(o instanceof T.Mesh && !o.material.transparent)originals.set(o,o.material);
  });
  function arrow(color:number){
    const group=new T.Group();
    const mat=new T.MeshBasicMaterial({color});
    const shaft=new T.Mesh(new T.CylinderGeometry(.075,.075,1,16),mat);
    shaft.position.y=.5;
    const tip=new T.Mesh(new T.ConeGeometry(.24,.56,20),mat);
    tip.position.y=1.28;
    group.add(shaft,tip);
    group.position.set(0,.5,1.3);
    scene.add(group);
    return {group,shaft,tip};
  }
  const lift=arrow(0x6ce5bf),drag=arrow(0xff9856);
  drag.group.rotation.z=-Math.PI/2;
  function pressure(enabled:boolean){
    for(const [mesh,original] of originals)mesh.material=enabled?paint:original;
  }
  return {
    update(config:Settings){
      pressure(config.pressure);
      const intensity=Math.sqrt(config.speed/100);
      paint.uniforms.wind.value=intensity*1.26;
      for(const item of [lift,drag]){
        item.group.visible=config.forces&&config.speed>0;
        const length=(item===lift?5:3.5)*intensity;
        item.shaft.scale.y=length;
        item.shaft.position.y=length/2;
        item.tip.position.y=length+.28;
      }
    },
    dispose(){pressure(false);paint.dispose();},
  };
}
