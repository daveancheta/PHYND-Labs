// Coordinates of the fictional film set, in Three.js scene units.
export const floorY = -64;
export const period = 768;
export const padX = -76;
export const padZ = 13;

export function randomStream(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

// A central, level strip keeps the ground camera and the prop sets on firm ground.
export function trackZ(x: number) {
  const a = 2 * Math.PI * x / period;
  return -22 + 9 * Math.sin(3 * a) + 4 * Math.cos(7 * a);
}

export function spurX(z: number) {
  return -49 + z * .42 + Math.sin(z * .07) * 4;
}
