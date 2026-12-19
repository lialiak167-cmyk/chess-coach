import { Chess, type Square } from 'chess.js';
import { classify, cpLoss, winDrop } from '../coach/classify';
import type { Verdict } from '../coach/types';
import { hangingPieces, moveFacts, VALUE } from '../coach/detectors';
import type { Line } from '../engine/engine';

export type Phase = 'opening' | 'middlegame' | 'endgame';
export type ErrorTag = 'hung' | 'missed-mate' | 'missed-capture' | 'allowed-tactic' | 'opening' | 'other';

export const PHASE_LABEL: Record<Phase, string> = { opening: 'Opening', middlegame: 'Middlegame', endgame: 'Endgame' };
export const ERROR_LABEL: Record<ErrorTag, string> = {
  hung: 'Leaving pieces hanging',
  'missed-mate': 'Missing checkmates',
  'missed-capture': 'Missing free captures',
  'allowed-tactic': 'Allowing tactics (forks, mates, wins)',
  opening: 'Opening principles',
  other: 'Slow or weak plans',
};

/** Phase from the move number and what is left on the board (queens + rooks + minors, no pawns). */
export function phaseOf(fen: string): Phase {
  const full = Number(fen.split(' ')[5]) || 1;
  const board = fen.split(' ')[0];
  let mat = 0;
  for (const ch of board) {
    const t = ch.toLowerCase();
    if ('nbrq'.includes(t) && ch !== '/') mat += VALUE[t as 'n'];
  }
  if (full <= 10 && mat >= 40) return 'opening';
  if (mat <= 24) return 'endgame';
  return 'middlegame';
}

/** Lichess-style accuracy of a single move from the win-% it lost. */
export const moveAccuracy = (drop: number) => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * drop) - 3.1669));

/** What kind of mistake was this? Uses the same detectors as the coach. */
export function errorTag(fenBefore: string, uci: string, best: Line, after: Line, phase: Phase): ErrorTag {
  const mover = new Chess(fenBefore).turn();
  const sign = mover === 'w' ? 1 : -1;
  const f = moveFacts(fenBefore, uci);
  if (f?.hangsPiece) return 'hung';
  if (best.mate !== null && best.mate * sign > 0) return 'missed-mate';
  const bf = best.pv[0] ? moveFacts(fenBefore, best.pv[0]) : null;
  if (bf?.captured && !f?.captured && VALUE[bf.captured] >= 3 && hangingPieces(fenBefore, mover === 'w' ? 'b' : 'w').length) return 'missed-capture';
  const reply = after.pv[0];
  if (reply && f) {
    try {
      const c = new Chess(fenBefore);
      c.move({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square, promotion: uci[4] });
      const rf = moveFacts(c.fen(), reply);
      if (rf && (rf.mate || rf.fork.length || (rf.captured && VALUE[rf.captured] >= 3))) return 'allowed-tactic';
    } catch {
      /* ignore */
    }
  }
  return phase === 'opening' ? 'opening' : 'other';
}

export interface MoveReview {
  ply: number; // 1-based index in the game
  san: string;
  uci: string;
  bestUci: string;
  bestSan: string;
  fenBefore: string;
  verdict: Verdict;
  drop: number;
  phase: Phase;
  tag?: ErrorTag;
  best: Line;
  after: Line;
}
export interface GameRec { uci: string; fenBefore: string; by: 'me' | 'bot' }

/** Verdict for one of my moves given engine lines (white-POV) before and after it. */
export function reviewMove(fenBefore: string, uci: string, best: Line, after: Line, ply: number): MoveReview {
  const mover = new Chess(fenBefore).turn();
  const c = new Chess(fenBefore);
  const san = c.move({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square, promotion: uci[4] }).san;
  const bestUci = best.pv[0] ?? uci;
  let bestSan = san;
  try {
    const b = new Chess(fenBefore);
    bestSan = b.move({ from: bestUci.slice(0, 2) as Square, to: bestUci.slice(2, 4) as Square, promotion: bestUci[4] }).san;
  } catch {
    /* keep san */
  }
  const drop = winDrop(best.cp, after.cp, mover);
  const verdict = classify(drop, bestUci === uci, cpLoss(best.cp, after.cp, mover), after.cp * (mover === 'w' ? 1 : -1));
  const phase = phaseOf(fenBefore);
  const bad = verdict === 'inaccuracy' || verdict === 'mistake' || verdict === 'blunder';
  return { ply, san, uci, bestUci, bestSan, fenBefore, verdict, drop, phase, tag: bad ? errorTag(fenBefore, uci, best, after, phase) : undefined, best, after };
}

export const accuracyOf = (moves: MoveReview[]) =>
  moves.length ? Math.round(moves.reduce((s, m) => s + moveAccuracy(m.drop), 0) / moves.length) : 100;
