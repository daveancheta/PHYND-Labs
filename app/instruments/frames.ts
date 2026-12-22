import type { Settings as Aero } from "../aerodynamics/settings";
import type { Settings as Structure } from "../structural/settings";

export type Config=Aero|Structure;
export type Frame<S extends Config=Config>={
  t:number;
  position:number[];
  rotation:number[];
  fov:number;
  aspect:number;
  phase:number;
  settings:S;
  thermal:boolean;
};
export type Recorder<S extends Config>={
  snapshot:(t:number)=>Frame<S>;
  review:(frame:Frame<S>|null)=>void;
  thermal:(enabled:boolean)=>void;
};

export const fps=120;
export const limit=30;

// Interpolate the display clock and camera between browser frames. Settings
// change at the recorded instant. Never blend across camera cuts or scrubs.
export function sample<S extends Config>(frames:Frame<S>[],time:number):Frame<S>{
  let lo=0,hi=frames.length-1;
  if(time>=frames[hi].t)return frames[hi];
  if(time<=frames[0].t)return frames[0];
  while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(frames[mid].t<=time)lo=mid;
    else hi=mid;
  }
  const a=frames[lo],b=frames[hi];
  const u=(time-a.t)/(b.t-a.t);
  const delta=b.phase-a.phase;
  const cycle="test" in a.settings && delta<-.5;
  const advancing=a.settings===b.settings&&!a.settings.paused;
  let phase=advancing?a.phase+u*(cycle?1+delta:delta):a.phase;
  if(cycle)phase%=1;
  const jump=a.fov!==b.fov||a.position.some((v,i)=>Math.abs(v-b.position[i])>3);
  if(jump)return {...a,t:time,phase};
  const mix=(values:number[],end:number[])=>values.map((x,i)=>x+u*(end[i]-x));
  const sign=a.rotation.reduce((sum,v,i)=>sum+v*b.rotation[i],0)<0?-1:1;
  return {...a,t:time,phase,position:mix(a.position,b.position),
    rotation:mix(a.rotation,b.rotation.map(v=>sign*v))};
}
