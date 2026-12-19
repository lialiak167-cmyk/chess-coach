import { Chess, type Square } from 'chess.js';
import type { Line } from '../engine/engine';
import { MATE_CP } from '../engine/engine';
import { hangingPieces, mateThreat, material, moveFacts, NAME, type MoveFacts } from './detectors';
import type { CritiqueInput, ExplanationProvider, HintSteps, WhyInput } from './types';

const own = (c: 'w' | 'b') => (c === 'w' ? 'white' : 'black');

/** Material swing (mover's POV) after playing the first `plies` of a line. */
export function pvMaterialGain(fen: string, pv: string[], plies = 4): number {
  const chess = new Chess(fen);
  const me = chess.turn();
  const start = material(fen, me) - material(fen, me === 'w' ? 'b' : 'w');
  for (const u of pv.slice(0, plies)) {
    try {
      chess.move({ from: u.slice(0, 2) as Square, to: u.slice(2, 4) as Square, promotion: u[4] });
    } catch {
      break;
    }
  }
  const f = chess.fen();
  return material(f, me) - material(f, me === 'w' ? 'b' : 'w') - start;
}

function describeMove(f: MoveFacts, fen: string, pv: string[]): string {
  const gain = pvMaterialGain(fen, pv);
  if (f.mate) return `It is checkmate! The enemy king has no escape.`;
  if (f.fork.length) return `The ${NAME[f.piece]} on ${f.to} attacks ${f.fork.length} pieces at once (a fork). The opponent can only save one.`;
  if (f.promotion) return `The pawn reaches the last rank and becomes a ${NAME[f.promotion]}.`;
  if (f.captured && gain >= 0) return `It wins a ${NAME[f.captured]} and your pieces stay safe.`;
  if (gain >= 2) return `It starts a short sequence that wins about ${gain} points of material.`;
  if (f.check) return `It gives check, which forces the opponent to react to your move.`;
  if (f.castle) return `Castling tucks your king away safely and brings a rook into the game.`;
  if (f.opening && f.centerPawn) return `It fights for the center. Pieces in the center control more squares.`;
  if (f.opening && f.develops) return `It develops a piece toward the center. Get your pieces out before attacking.`;
  return `It improves your position and keeps your pieces safe, which the engine rates best here.`;
}

export class RuleBasedProvider implements ExplanationProvider {
  readonly name = 'Rule-based coach';

  hint(fen: string, line: Line): HintSteps {
    const uci = line.pv[0];
    const f = uci ? moveFacts(fen, uci) : null;
    if (!f) return { idea: 'Look for checks, captures and threats.', target: 'Look around the board again.', move: 'No move found.', from: '', to: '' };
    const c = new Chess(fen).turn();
    const hung = hangingPieces(fen, c === 'w' ? 'b' : 'w');
    let idea = `Think about your ${NAME[f.piece]} on ${f.from}.`;
    if (f.mate) idea = `You have a checkmate! Look at your ${NAME[f.piece]} on ${f.from}.`;
    else if (f.fork.length) idea = `Your ${NAME[f.piece]} on ${f.from} can attack two pieces at once.`;
    else if (f.captured) idea = `Something of the opponent's is loose. Try your ${NAME[f.piece]} on ${f.from}.`;
    else if (hung.length) idea = `The opponent has a piece that is not defended. Use your ${NAME[f.piece]}.`;
    else if (f.opening && f.develops) idea = `Develop a piece: your ${NAME[f.piece]} on ${f.from} should join the game.`;
    return {
      idea,
      target: `Move it to ${f.to}.`,
      move: `Play ${f.san} (${f.from} → ${f.to}). ${describeMove(f, fen, line.pv)}`,
      from: f.from,
      to: f.to,
    };
  }

  whyBest({ fen, bestLine }: WhyInput): string {
    const uci = bestLine.pv[0];
    const f = uci ? moveFacts(fen, uci) : null;
    if (!f) return 'There is no legal move here.';
    const parts = [`Best is ${f.san}. ${describeMove(f, fen, bestLine.pv)}`];
    const side = new Chess(fen).turn();
    if (bestLine.mate !== null && Math.abs(bestLine.cp) > MATE_CP - 50) {
      const n = Math.abs(bestLine.mate);
      parts.push(`The engine sees ${(bestLine.mate > 0) === (side === 'w') ? 'a forced checkmate' : 'that you are getting mated'} in ${n}.`);
    }
    const mine = hangingPieces(fen, side);
    if (mine.length && !f.captured) parts.push(`Also remember: your ${NAME[mine[0].piece]} on ${mine[0].square} is ${mine[0].reason}.`);
    return parts.join(' ');
  }

  whyOpponent({ fen, lastMoveUci, fenBeforeLast }: WhyInput): string {
    if (!lastMoveUci || !fenBeforeLast) return 'No opponent move yet. It is your move.';
    const f = moveFacts(fenBeforeLast, lastMoveUci);
    if (!f) return '';
    const side = new Chess(fen).turn(); // me
    const bits: string[] = [`The opponent played ${f.san}.`];
    if (f.mate) return bits.join(' ') + ' That is checkmate.';
    if (f.check) bits.push('It gives check, so you must deal with the king first.');
    if (f.captured) bits.push(`It captured your ${NAME[f.captured]}.`);
    if (f.fork.length) bits.push(`It forks ${f.fork.length} of your pieces.`);
    const threatened = hangingPieces(fen, side);
    if (threatened.length)
      bits.push(`Now your ${NAME[threatened[0].piece]} on ${threatened[0].square} is in danger (${threatened[0].reason}).`);
    if (mateThreat(fen)) bits.push('Careful: it threatens checkmate next move!');
    if (f.opening && f.develops) bits.push('It develops a piece. Normal opening play.');
    if (f.opening && f.centerPawn) bits.push('It grabs space in the center.');
    if (f.castle) bits.push('It castles to protect its king.');
    if (bits.length === 1) bits.push(`It does not threaten anything yet. Use the time to improve your ${own(side)} pieces.`);
    return bits.join(' ');
  }

  critique({ fenBefore, moveUci, bestLine, afterLine, verdict }: CritiqueInput): string {
    const f = moveFacts(fenBefore, moveUci);
    const best = bestLine.pv[0] ? moveFacts(fenBefore, bestLine.pv[0]) : null;
    if (verdict === 'best') return f ? `${f.san} is exactly what the engine wanted. ${describeMove(f, fenBefore, bestLine.pv)}` : 'Great move!';
    if (verdict === 'good') return `${f?.san} is fine. ${best ? `The engine slightly prefers ${best.san}.` : ''}`;
    const parts: string[] = [];
    // what did we miss? 1) did we hang something? 2) did the opponent get a tactic? 3) did we miss a better one?
    const chess = new Chess(fenBefore);
    const me = chess.turn();
    if (f) {
      const hung = f.hangsPiece;
      if (hung) parts.push(`After ${f.san}, your ${NAME[hung.piece]} on ${hung.square} can be taken (${hung.reason}).`);
    }
    const reply = afterLine.pv[0];
    if (reply) {
      const after = new Chess(fenBefore);
      try {
        after.move({ from: moveUci.slice(0, 2) as Square, to: moveUci.slice(2, 4) as Square, promotion: moveUci[4] });
        const rf = moveFacts(after.fen(), reply);
        if (rf?.mate) parts.push(`The opponent can answer ${rf.san}, which is checkmate.`);
        else if (rf?.fork.length) parts.push(`The opponent can fork two of your pieces with ${rf.san}.`);
        else if (rf?.captured && !parts.length) parts.push(`The opponent can answer ${rf.san} and win your ${NAME[rf.captured]}.`);
        else if (rf?.check && !parts.length) parts.push(`The opponent gets a strong check with ${rf.san}.`);
      } catch {
        /* ignore */
      }
    }
    if (best) parts.push(`A better move was ${best.san}. ${describeMove(best, fenBefore, bestLine.pv)}`);
    if (!parts.length) parts.push(`This gives away part of your advantage as ${own(me)}.`);
    parts.push('Tip: before every move, check the opponent\'s checks, captures and threats.');
    return parts.join(' ');
  }
}

export const coachProvider: ExplanationProvider = new RuleBasedProvider();
