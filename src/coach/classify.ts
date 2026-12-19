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

/** Centipawns the mover lost (>= 0). `before`/`after` are white-POV cp (mates as +/-MATE_CP). */
export function cpLoss(before: number, after: number, mover: 'w' | 'b'): number {
  const s = mover === 'w' ? 1 : -1;
  return Math.max(0, (before - after) * s);
}

/**
 * Verdict from the win-% drop. Only the engine's move (or one that loses <= 10 cp) is "best".
 * Win-% barely moves in decided positions, so `loss` (cp) sets a floor: giving away 1.5+ pawns is at least an
 * inaccuracy, 3+ pawns a mistake (only an inaccuracy if the mover is still totally winning, `afterForMover` >= 1000).
 */
export function classify(drop: number, isBest: boolean, loss = 0, afterForMover = 0): Verdict {
  if (isBest) return 'best';
  const rank: Verdict[] = ['best', 'good', 'inaccuracy', 'mistake', 'blunder'];
  const v: Verdict = drop < 2 ? (loss <= 10 ? 'best' : 'good') : drop < 6 ? 'good' : drop < 12 ? 'inaccuracy' : drop < 25 ? 'mistake' : 'blunder';
  let floor: Verdict = loss >= 300 ? 'mistake' : loss >= 150 ? 'inaccuracy' : 'best';
  if (floor === 'mistake' && afterForMover >= 1000) floor = 'inaccuracy';
  return rank.indexOf(floor) > rank.indexOf(v) ? floor : v;
}

export const VERDICT_LABEL: Record<Verdict, string> = {
  best: 'Best move!',
  good: 'Good move',
  inaccuracy: 'Inaccuracy',
  mistake: 'Mistake',
  blunder: 'Blunder',
};
