export const initial = {
  speed: 45, turbulence: 12, lines: true, vortices: true,
  smoke: false, pressure: false, forces: false, paused: false,
};
export type Settings = typeof initial;
export const views = ["Overview", "Side", "Overhead", "Wingtip"] as const;
