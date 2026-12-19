// "Glicko-lite": one Glicko-1 rating period per puzzle, puzzle rating deviation treated as a constant.
export interface Rating { rating: number; rd: number }
export const START: Rating = { rating: 600, rd: 250 };
const Q = Math.LN10 / 400;
const PUZZLE_RD = 50;
const MIN_RD = 60;

/** score: 1 = solved cleanly, 0.5 = solved with hints, 0 = failed. */
export function updateRating(me: Rating, puzzleRating: number, score: number): Rating {
  const g = 1 / Math.sqrt(1 + (3 * Q * Q * PUZZLE_RD * PUZZLE_RD) / Math.PI ** 2);
  const e = 1 / (1 + 10 ** (-g * (me.rating - puzzleRating) / 400));
  const dInv = Q * Q * g * g * e * (1 - e);
  const prec = 1 / (me.rd * me.rd) + dInv;
  const rating = me.rating + (Q / prec) * g * (score - e);
  return { rating: Math.max(100, Math.round(rating)), rd: Math.max(MIN_RD, Math.round(Math.sqrt(1 / prec))) };
}
