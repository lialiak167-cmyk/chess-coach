import { Chess } from 'chess.js';

export type Judgement = 'correct' | 'solved' | 'wrong';

const parse = (uci: string) => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });

/** UCI for a move; a pawn reaching the last rank gets the chosen piece (`promotion`, default queen). */
export function toUci(fen: string, from: string, to: string, promotion?: string): string {
  const p = new Chess(fen).get(from as never);
  return from + to + (p?.type === 'p' && (to[1] === '8' || to[1] === '1') ? (promotion ?? 'q') : '');
}

/**
 * Judge the player's move against the remaining solution (`remaining[0]` is the expected move).
 * Like Lichess, any move that checkmates also counts as right.
 */
export function judge(fen: string, remaining: string[], uci: string): Judgement {
  if (uci === remaining[0]) return remaining.length <= 1 ? 'solved' : 'correct';
  try {
    const c = new Chess(fen);
    c.move(parse(uci));
    if (c.isCheckmate()) return 'solved';
  } catch {
    /* illegal */
  }
  return 'wrong';
}

export function applyUci(chess: Chess, uci: string) {
  return chess.move(parse(uci));
}
