// Keep the original deep links stable when adding new flight locations.
export const environments = [
  ["Suburbs", "Fly over pitched roofs, tree-lined streets and small neighborhood parks."],
  ["Town center", "Follow the main street past houses and low-rise apartment blocks."],
  ["Downtown", "Look down between taller buildings and watch the avenues pass below."],
  ["Air base", "Fly along the runway past military hangars, parked aircraft and the control tower."],
  ["Desert range", "Follow the dust roads across an empty test range. Play a launch sequence and watch the impact in slow motion."],
] as const;

export const RANGE = 4;
export function environmentId(param: string | null) {
  const id = Number(param);
  return param && Number.isInteger(id) && id >= 0 && id < environments.length ? id : RANGE;
}
