export const stations=[
  {start:0,name:"Parts delivery",detail:"Conveyors bring the wings and propeller to their pickup positions."},
  {start:5,name:"Wing assembly",detail:"Two arms lift the wings and move them into place together."},
  {start:15,name:"Propeller assembly",detail:"The rear arm transfers the propeller from its carrier to the tail."},
  {start:23,name:"Quality inspection",detail:"The scanner compares each assembly with its final position in the 3D model."},
] as const;
export const duration=32;
export const cameras=["Overview","Wings","Propeller","Scanner"];
export const checks=["Left wing","Right wing","Propeller"];
export type Readout={time:number;results:(boolean|null)[]};
