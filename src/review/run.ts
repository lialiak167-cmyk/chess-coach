import { Chess } from 'chess.js';
import { getEngine, type Line } from '../engine/engine';
import { reviewMove, type GameRec, type MoveReview } from './review';

const MATE = 10000;
const DEPTH = 10;

/** White-POV line for any position, handling finished games. */
async function lineFor(fen: string, cache: Map<string, Line>): Promise<Line> {
  const hit = cache.get(fen);
  if (hit) return hit;
  const c = new Chess(fen);
  let l: Line;
  if (c.isCheckmate()) l = { cp: c.turn() === 'w' ? -MATE : MATE, mate: null, depth: 0, pv: [] };
  else if (c.isGameOver()) l = { cp: 0, mate: null, depth: 0, pv: [] };
  else l = (await getEngine().analyse(fen, { depth: DEPTH }))[0];
  cache.set(fen, l);
  return l;
}

/** Analyses every move of mine in a finished game. `isCancelled` lets the UI stop it. */
export async function reviewGame(recs: GameRec[], finalFen: string, onProgress: (done: number, total: number) => void, isCancelled: () => boolean): Promise<MoveReview[]> {
  const cache = new Map<string, Line>();
  const mine = recs.map((r, i) => ({ r, i })).filter((x) => x.r.by === 'me');
  const out: MoveReview[] = [];
  for (let k = 0; k < mine.length; k++) {
    const { r, i } = mine[k];
    const afterFen = recs[i + 1]?.fenBefore ?? finalFen;
    const best = await lineFor(r.fenBefore, cache);
    const after = await lineFor(afterFen, cache);
    if (isCancelled()) return out;
    out.push(reviewMove(r.fenBefore, r.uci, best, after, i + 1));
    onProgress(k + 1, mine.length);
  }
  return out;
}
