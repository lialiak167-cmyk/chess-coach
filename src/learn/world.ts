/** The Learn path as a journey: each region is a group of consecutive units. Pure data. */
export interface Region { id: 'forest' | 'village' | 'mountains' | 'castle'; name: string; blurb: string; units: string[] }

export const REGIONS: Region[] = [
  { id: 'forest', name: 'Whispering Forest', blurb: 'First steps: values, safety, looking around', units: ['values', 'cct', 'hanging'] },
  { id: 'village', name: 'Checkmate Village', blurb: 'Mates, a sound opening and your first tactics', units: ['mates', 'opening', 'forks', 'pins'] },
  { id: 'mountains', name: 'Tactic Mountains', blurb: 'Sharper tricks and staying safe', units: ['skewers', 'discovered', 'remove-defender', 'retreat'] },
  { id: 'castle', name: 'Endgame Castle', blurb: 'Traps, f7 and finishing the game', units: ['weak-f7', 'endgames', 'traps'] },
];

export const regionOf = (unitId: string) => REGIONS.find((r) => r.units.includes(unitId));

/**
 * The region that finishing a unit has just unlocked, if any. Units unlock in order (a unit is open when every unit
 * before it is done), so a region is newly open only if its first unit was locked before this completion and is open
 * now. Replaying a finished unit unlocks nothing (AUDIT: it used to announce "New region unlocked" again).
 */
export function regionUnlockedBy(order: string[], doneBefore: string[], doneAfter: string[]): Region | null {
  const firstOpen = (done: string[]) => {
    const i = order.findIndex((id) => !done.includes(id));
    return i < 0 ? order.length : i;
  };
  const before = firstOpen(doneBefore), after = firstOpen(doneAfter);
  for (const r of REGIONS) {
    const start = order.indexOf(r.units[0]);
    if (start > before && start <= after) return r;
  }
  return null;
}
