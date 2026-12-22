import * as T from "three";
import { thermalDisplay } from "../thermal";
import type { Config, Frame } from "./frames";

export function instrumentCamera<S extends Config>(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera){
  const review=new T.PerspectiveCamera(camera.fov,camera.aspect,camera.near,camera.far);
  let thermal=false;
  let pass:ReturnType<typeof thermalDisplay>|undefined;
  let captured:Frame<S>|null=null;
  function draw(){
    if(captured){
      review.position.fromArray(captured.position);
      review.quaternion.fromArray(captured.rotation).normalize();
      review.aspect=camera.aspect;
      const half=Math.tan(captured.fov*Math.PI/360);
      review.fov=Math.atan(half*Math.max(1,captured.aspect/review.aspect))*360/Math.PI;
      review.updateProjectionMatrix();
    }
    const lens=captured?review:camera;
    if(captured?.thermal??thermal){
      pass??=thermalDisplay(renderer,true);
      pass.draw(scene,lens,captured?.t??performance.now()/1000);
    }else renderer.render(scene,lens);
  }
  return {
    draw,
    record(t:number,phase:number,settings:S):Frame<S>{
      return {t,phase,settings,thermal,position:camera.position.toArray(),rotation:camera.quaternion.toArray(),
        fov:camera.fov,aspect:camera.aspect};
    },
    thermal(enabled:boolean){thermal=enabled;draw();},
    preview(frame:Frame<S>|null){captured=frame;},
    dispose(){pass?.dispose();},
  };
}
