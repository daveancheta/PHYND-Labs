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

// Prescribed animation curves in scene units. No physical load data is used.
export function motion(settings:Settings,phase:number){
  const amount=settings.amplitude/100;
  const pulse=Math.sin(Math.PI*phase)**2;
  const ripple=settings.vibration/100*Math.sin(phase*Math.PI*32)*.24;
  const bend=settings.test==="Wing flex" ? amount*pulse*(1.55+ripple) : 0;
  const compression=settings.test==="Landing gear" ? amount*.31*pulse**3 : 0;
  return {bend,compression};
}
