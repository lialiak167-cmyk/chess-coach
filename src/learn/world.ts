/** The Learn path as a journey: each region is a group of consecutive units. Pure data. */
export interface Region { id: 'forest' | 'village' | 'mountains' | 'castle'; name: string; blurb: string; units: string[] }

export const REGIONS: Region[] = [
  { id: 'forest', name: 'Whispering Forest', blurb: 'First steps: values, safety, looking around', units: ['values', 'cct', 'hanging'] },
  { id: 'village', name: 'Checkmate Village', blurb: 'Mates, a sound opening and your first tactics', units: ['mates', 'opening', 'forks', 'pins'] },
  { id: 'mountains', name: 'Tactic Mountains', blurb: 'Sharper tricks and staying safe', units: ['skewers', 'discovered', 'remove-defender', 'retreat'] },
  { id: 'castle', name: 'Endgame Castle', blurb: 'Traps, f7 and finishing the game', units: ['weak-f7', 'endgames', 'traps'] },
];

export const regionOf = (unitId: string) => REGIONS.find((r) => r.units.includes(unitId));
