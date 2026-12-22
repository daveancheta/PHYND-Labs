import * as T from "three";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";

// Red stores billowing density, green the sunlit edge and blue a soft glow.
// A single atlas is shared by all clouds and by the luminous particles.
export function particleMap() {
  const size = 160;
  const buffer = new Uint8Array(size * size * 4);
  const field = new ImprovedNoise();
  const sat = (v:number) => Math.max(0,Math.min(v,1));
  function detail(x:number,y:number){
    return .54*field.noise(x*2.2,y*2.2,2.4)+
      .29*field.noise(x*5.4,y*5.4,1.8)+
      .13*field.noise(x*12,y*12,3.7)+
      .07*field.noise(x*25,y*25,6.1)+
      .04*field.noise(x*55,y*55,9.7);
  }
  for(let i=0;i<size*size;i++){
    const x=(i%size+.5)*2/size-1,y=(Math.floor(i/size)+.5)*2/size-1;
    const r=Math.hypot(x,y),n=detail(x,y);
    const edge=1-T.MathUtils.smoothstep(r,.66,.98);
    const shape=sat((.78-r+.79*n)*1.6);
    const relief=detail(x-.035,y+.05)-n;
    buffer[4*i]=255*edge*shape;
    buffer[4*i+1]=255*sat(.47+.25*n+1.35*relief+.24*y);
    buffer[4*i+2]=255*Math.exp(-5*r*r)*edge;
    buffer[4*i+3]=255;
  }
  const texture=new T.DataTexture(buffer,size,size);
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.magFilter=T.LinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

// Preallocate instance data once. The same slots are overwritten each frame
// and on replay, even when the number of visible wisps changes.
export function particlePool(capacity:number,map:T.Texture,glowing:boolean){
  const geo=new T.InstancedBufferGeometry();
  const quad=new T.PlaneGeometry(1,1);
  geo.setIndex(quad.index);
  geo.setAttribute("position",quad.attributes.position);
  geo.setAttribute("uv",quad.attributes.uv);
  function channel(name:string,size:number){
    const attribute=new T.InstancedBufferAttribute(new Float32Array(capacity*size),size);
    attribute.setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name,attribute);
    return attribute;
  }
  const center=channel("centerSize",4), tint=channel("tint",4), turn=channel("spinSoft",2);
  const mat=new T.ShaderMaterial({
    uniforms:{stamp:{value:map}},
    transparent:true, depthWrite:false,
    blending: glowing?T.AdditiveBlending:T.NormalBlending,
    vertexShader:`
      attribute vec4 centerSize;
      attribute vec4 tint;
      attribute vec2 spinSoft;
      varying vec2 tex;
      varying vec4 shade;
      varying float soft;
      void main(){
        tex=uv;
        shade=tint;
        soft=spinSoft.y;
        float c=cos(spinSoft.x),s=sin(spinSoft.x);
        vec4 center=modelViewMatrix*vec4(centerSize.xyz,1.);
        center.xy+=mat2(c,s,-s,c)*position.xy*centerSize.w;
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      uniform sampler2D stamp;
      varying vec2 tex;
      varying vec4 shade;
      varying float soft;
      void main(){
        vec3 n=texture2D(stamp,tex).rgb;
        float alpha=mix(n.r,n.b,soft)*shade.a;
        if(alpha<.003)discard;
        vec3 color=shade.rgb*mix(.45+1.25*n.g,1.,soft);
        gl_FragColor=vec4(color,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.frustumCulled=false;
  mesh.renderOrder=glowing?5:4;
  let used=0;
  const color=new T.Color();
  function put(x:number,y:number,z:number,size:number,rgb:number,opacity:number,angle=0,soft=0){
    if(used>=capacity || opacity<.005 || size<=0)return;
    color.setHex(rgb);
    center.setXYZW(used,x,y,z,size);
    tint.setXYZW(used,color.r,color.g,color.b,opacity);
    turn.setXY(used,angle,soft);
    used++;
  }
  function flush(){
    mesh.visible=used>0;
    geo.instanceCount=used;
    if(used>0)center.needsUpdate=tint.needsUpdate=turn.needsUpdate=true;
    used=0;
  }
  flush();
  return {mesh,put,flush};
}
