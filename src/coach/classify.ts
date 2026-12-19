import type { Verdict } from './types';

/** Centipawns (white POV) -> win chance 0..100 for white. */
export function winPct(cp: number): number {
  const c = Math.max(-1000, Math.min(1000, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1);
}

/** Win-% lost by the mover. `before`/`after` are white-POV cp. */
export function winDrop(before: number, after: number, mover: 'w' | 'b'): number {
  const s = mover === 'w' ? 1 : -1;
  return Math.max(0, winPct(before * s) - winPct(after * s));
}

export function classify(drop: number, isBest: boolean): Verdict {
  if (isBest || drop < 2) return 'best';
  if (drop < 6) return 'good';
  if (drop < 12) return 'inaccuracy';
  if (drop < 25) return 'mistake';
  return 'blunder';
}

export const VERDICT_LABEL: Record<Verdict, string> = {
  best: 'Best move!',
  good: 'Good move',
  inaccuracy: 'Inaccuracy',
  mistake: 'Mistake',
  blunder: 'Blunder',
};
