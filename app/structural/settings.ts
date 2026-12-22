export const tests=["Wing flex","Landing gear","Materials"] as const;
export type Test=typeof tests[number];
export const samples=[
  ["Woven composite","Inspect the alternating fibre bundles and the layers visible along the edge."],
  ["Brushed metal","Rotate the sample to see how light follows the fine grain of the surface."],
  ["Tread rubber","Inspect the raised tread and the grooves across the contact surface."],
] as const;
export const initial={
  test:"Wing flex" as Test, amplitude:75, vibration:30, stress:true, speed:1,
  paused:false, sample:0,
};
export type Settings=typeof initial;
export const duration=6;
