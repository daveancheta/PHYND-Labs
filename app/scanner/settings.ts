import type { Part } from "../hangar/parts";

export const axes=["X","Y","Z"] as const;
export const modes=["X-ray","Section","Reconstruct"] as const;
export const steps=200;
export const bounds=[5.3,2.2,10.3];
export const cores:Part[]=["link","avionics","radar","fuel","engine","sensor"];
export type Settings={
  mode:typeof modes[number];
  axis:number;
  slice:number[];
  cuts:boolean[];
  part:Part|null;
  gantry:boolean;
};
export const initial:Settings={
  mode:"X-ray",axis:0,slice:[45,100,100],cuts:[true,false,false],part:null,gantry:true,
};
export function coordinate(axis:number,step:number){
  return (step*2/steps-1)*bounds[axis];
}
