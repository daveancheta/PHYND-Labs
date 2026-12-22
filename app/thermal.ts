import * as T from "three";

// Purely a display treatment. No temperature data or object recognition.
export function thermalDisplay(renderer: T.WebGLRenderer, falseColor=false) {
  const size = new T.Vector2();
  const target = new T.WebGLRenderTarget(1,1, {
    depthTexture: new T.DepthTexture(1,1),
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
  });
  const pass = new T.Scene();
  const lens = new T.OrthographicCamera(-1,1,1,-1,0,1);
  const material = new T.ShaderMaterial({
    depthTest:false, depthWrite:false,
    uniforms:{
      frame:{value:target.texture}, depth:{value:target.depthTexture},
      falseColor:{value:falseColor}, phase:{value:0}, texel:{value:new T.Vector2()},
    },
    vertexShader:`
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D frame,depth;
      uniform float phase;
      uniform bool falseColor;
      uniform vec2 texel;
      float luminance(vec2 uv){
        return dot(texture2D(frame,uv).rgb,vec3(.25,.62,.13));
      }
      void main(){
        vec2 dx=vec2(texel.x,0.),dy=vec2(0.,texel.y);
        float l=luminance(coord);
        float high=4.*l-luminance(coord+dx)-luminance(coord-dx)-luminance(coord+dy)-luminance(coord-dy);
        float sky=step(.999996,texture2D(depth,coord).x);
        float white=clamp(.055+1.06*sqrt(l)+.24*high,.03,1.);
        white=mix(white,.085+.12*l,sky);
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))+phase));
        white+=(grain-.5)*.045+.011*sin(gl_FragCoord.y*3.14159);
        white*=1.-.31*dot(coord-.5,coord-.5);
        vec3 color=vec3(white);
        if(falseColor){
          color=mix(vec3(.02,.04,.18),vec3(.35,.08,.62),smoothstep(.04,.32,white));
          color=mix(color,vec3(.93,.15,.27),smoothstep(.32,.54,white));
          color=mix(color,vec3(1.,.72,.08),smoothstep(.54,.73,white));
          color=mix(color,vec3(1.,1.,.95),smoothstep(.73,.94,white));
        }
        gl_FragColor=vec4(color,1.);
      }
    `,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2,2),material);
  pass.add(quad);
  return {
    draw(scene:T.Scene,camera:T.PerspectiveCamera,time:number){
      renderer.getDrawingBufferSize(size);
      target.setSize(size.x,size.y);
      material.uniforms.phase.value=Math.floor(time*24)*.031;
      material.uniforms.texel.value.set(1/size.x,1/size.y);
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      renderer.setRenderTarget(null);
      renderer.render(pass,lens);
    },
    dispose(){target.dispose();material.dispose();quad.geometry.dispose()},
  };
}
