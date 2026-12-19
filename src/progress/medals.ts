/** How each badge looks as a medal: a tier (ribbon + rim colour) and a glyph drawn in components/Medal.tsx. */
export type Tier = 'bronze' | 'silver' | 'gold';
export type Glyph = 'puzzle' | 'magnify' | 'book' | 'map' | 'cap' | 'scroll' | 'knight' | 'trophy' | 'target' | 'flame' | 'bolt' | 'chart' | 'rocket' | 'star' | 'crown';

export const MEDALS: Record<string, { tier: Tier; glyph: Glyph }> = {
  'first-puzzle': { tier: 'bronze', glyph: 'puzzle' },
  'puzzles-25': { tier: 'silver', glyph: 'magnify' },
  'puzzles-100': { tier: 'gold', glyph: 'crown' },
  'first-unit': { tier: 'bronze', glyph: 'book' },
  'units-7': { tier: 'silver', glyph: 'map' },
  'units-14': { tier: 'gold', glyph: 'cap' },
  'drill-5': { tier: 'silver', glyph: 'scroll' },
  'first-game': { tier: 'bronze', glyph: 'knight' },
  'first-win': { tier: 'silver', glyph: 'trophy' },
  'clean-game': { tier: 'gold', glyph: 'target' },
  'streak-3': { tier: 'bronze', glyph: 'flame' },
  'streak-7': { tier: 'gold', glyph: 'flame' },
  'rush-10': { tier: 'silver', glyph: 'bolt' },
  'rating-800': { tier: 'silver', glyph: 'chart' },
  'rating-1200': { tier: 'gold', glyph: 'rocket' },
  'xp-1000': { tier: 'gold', glyph: 'star' },
};
