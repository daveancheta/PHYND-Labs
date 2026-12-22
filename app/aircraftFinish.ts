import * as T from "three";
import { brandMark } from "./brandMark";
import { randomStream } from "./rangeLayout";

// Use the site emblem directly, with independent scales for the curved UV maps.
export function paintMark(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  ctx.save();
  ctx.translate(x-width/2,y-height/2);
  ctx.scale(width/44,height/36);
  ctx.fillStyle="#ff8955";
  ctx.fill(new Path2D(brandMark));
  ctx.restore();
}

// Unwrapped from the spine, around the belly and back to the spine.
// Both faces have their own legible stencils and different wear patterns.
export function airframePaint() {
  const panel = document.createElement("canvas");
  panel.width = 2048;
  panel.height = 1024;
  const ctx = panel.getContext("2d")!;
  const random = randomStream(3746);
  ctx.fillStyle="#f5f7f8";
  ctx.fillRect(0,0,panel.width,panel.height);
  for(let i=0;i<20000;i++){
    ctx.fillStyle=i%2?"#6a55420e":"#46535c0b";
    ctx.fillRect(random()*2048,random()*1024,random()**3*61,random()*3+.45);
  }
  for(const side of [1,-1]){
    ctx.save();
    if(side<0){ctx.translate(0,1024);ctx.scale(1,-1)}
    // Subtle differences in paint between adjacent panels, a darker
    // underside, and a broad streak behind each exhaust opening.
    ctx.fillStyle="#b5bec96b";
    ctx.fillRect(0,257,2048,255);
    ctx.fillStyle="#60748611";
    for(const [x,w] of [[112,46],[538,79],[787,187],[1353,81],[1658,182]]){
      ctx.fillRect(x,1,w,511);
    }
    for(let i=0;i<380;i++){
      ctx.fillStyle=i%3?"#482f190c":"#17192410";
      ctx.fillRect(1792+random()*94,159+(random()+random()-1)*110,random()*300,random()*7);
    }
    ctx.fillStyle="#616e7d";
    ctx.fillRect(0,255,2048,2);
    ctx.fillStyle="#ffffff";
    ctx.fillRect(0,253,2048,2);
    for(const x of [112,538,787,974,1190,1353,1658,1840]){
      ctx.fillStyle="#858f98";
      ctx.fillRect(x,0,2,512);
      ctx.fillStyle="#ffffff";
      ctx.fillRect(x-2,0,2,512);
      for(let y=7;y<512;y+=14){
        ctx.fillStyle="#606a74";
        ctx.fillRect(x+6,y,2.4,2.4);
        ctx.fillStyle="#fff";
        ctx.fillRect(x+6,y+2,2.4,1.5);
      }
    }
    for(const [x,y,w,h] of [[212,295,148,50],[599,163,128,72],[813,288,131,43],
      [1250,278,71,65],[1443,207,166,114],[1665,340,85,98],[820,17,106,53]]){
      ctx.strokeStyle="#808b94";
      ctx.lineWidth=1.7;
      ctx.beginPath();
      ctx.roundRect(x,y,w,h,6);
      ctx.stroke();
      ctx.fillStyle="#c5cbd3";
      ctx.fill();
      ctx.fillStyle="#606c73";
      for(const u of [x+6,x+w-9])for(const v of [y+6,y+h-9])ctx.fillRect(u,v,3,3);
      ctx.fillRect(x+w/2-9,y+h-10,18,5);
    }
    for(let x=23;x<2000;x+=19){
      ctx.fillStyle="#858d97";
      ctx.fillRect(x,264,2.1,2.1);
    }
    ctx.save();
    ctx.translate(327,158);
    if(side<0)ctx.scale(-1,-1);
    paintMark(ctx,-117,0,117,92);
    ctx.fillStyle="#101e2b";
    ctx.font="bold 51px Arial, sans-serif";
    ctx.textBaseline="middle";
    ctx.fillText("PHYND Labs",-45,2,226);
    ctx.restore();
    ctx.save();
    ctx.translate(371,240);
    if(side<0)ctx.scale(-1,-1);
    ctx.fillStyle="#3a4652";
    ctx.font="bold 28px monospace";
    ctx.fillText("PL 09-024",-96,0);
    ctx.fillRect(-96,7,151,3);
    ctx.fillStyle="#b87532";
    ctx.fillRect(68,-22,25,31);
    ctx.fillStyle="#303a43";
    ctx.fillRect(78,-19,5,15);
    ctx.fillRect(78,0,5,5);
    ctx.restore();
    for(const [x,y] of [[468,305],[705,119],[925,368],[1570,348]]){
      ctx.fillStyle="#884122";
      ctx.fillRect(x,y,41,6);
      ctx.fillStyle="#404b55";
      for(let k=0;k<3;k++)ctx.fillRect(x,y+9+4*k,24+random()*21,1.7);
    }
    ctx.restore();
  }
  const map=new T.CanvasTexture(panel);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

// Sample each blade over a short shutter interval. Taper both ends of
// the exposure to avoid a hard edge or a solid disc at grazing angles.
export function rotorSweep() {
  const surface=document.createElement("canvas");
  surface.width=surface.height=512;
  const ctx=surface.getContext("2d")!;
  ctx.translate(256,256);
  const radial=ctx.createRadialGradient(0,0,24,0,0,256);
  radial.addColorStop(0,"#1a232e8a");
  radial.addColorStop(.22,"#26344739");
  radial.addColorStop(.88,"#232a350f");
  radial.addColorStop(.94,"#ffce6914");
  radial.addColorStop(1,"#ffce6900");
  ctx.fillStyle=radial;
  ctx.fillRect(-256,-256,512,512);
  for(let i=0;i<3;i++){
    ctx.rotate(2*Math.PI/3);
    for(let k=-32;k<=32;k++){
      ctx.save();
      ctx.rotate(k*.026);
      ctx.globalAlpha=.045*Math.exp(-((k/19)**2));
      ctx.fillStyle="#19202a";
      ctx.beginPath();
      ctx.ellipse(0,130,14,120,.024,0,Math.PI*2);
      ctx.fill();
      ctx.fillStyle="#e7b96b";
      ctx.fillRect(-5,237,10,15);
      ctx.restore();
    }
  }
  const map=new T.CanvasTexture(surface);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
