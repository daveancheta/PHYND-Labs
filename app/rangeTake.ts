// Hand-authored edit points, in seconds of animation. The sequence has no
// targeting inputs, hit detection or simulation of a weapon.
export const releaseAt = .86;
export const chaseCut = 1.68;
export const padCut = 2.9;
export const impactAt = 3.55;
export const endAt = 8.4;
export const replayRate = .5;
export const dolly = 8;

export type RangePhase = "ready" | "launch" | "replay" | "complete";
export type TakeSnapshot = {
  elapsed: number;
  power: number;
  speed: number;
  gear: number;
  extended: boolean;
  loadout: number;
};

export function hasDisplayProp(loadout:number) {
  return loadout>=1 && loadout<=5;
}

export class RangeTake {
  phase:RangePhase="ready";
  time=0;
  snapshot:TakeSnapshot | null=null;
  get active(){return this.phase==="launch" || this.phase==="replay"}

  start(snapshot:TakeSnapshot){
    if(this.phase!=="ready" || !hasDisplayProp(snapshot.loadout))return false;
    this.snapshot={...snapshot};
    this.phase="launch";
    this.time=0;
    return true;
  }

  replay(){
    if(this.phase!=="complete" || !this.snapshot)return false;
    this.phase="replay";
    this.time=0;
    return true;
  }

  advance(dt:number){
    if(this.phase==="ready")return;
    this.time+=dt*(this.phase==="replay"?replayRate:1);
    if(this.active && this.time>=endAt){
      this.phase="complete";
      this.time=endAt;
    }
  }

  reset(){
    this.phase="ready";
    this.time=0;
    this.snapshot=null;
  }
}
