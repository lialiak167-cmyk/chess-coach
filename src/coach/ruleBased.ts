import { Chess, type Square } from 'chess.js';
import type { Line } from '../engine/engine';
import { MATE_CP } from '../engine/engine';
import { hangingPieces, mateThreat, material, moveFacts, NAME, VALUE, type MoveFacts } from './detectors';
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

/** The first `max` plies of a UCI line written in SAN, e.g. "Qa8+ Nxa8 Rxa8#". Stops at an illegal move. */
export function sanLine(fen: string, pv: string[], max = 5): string {
  const chess = new Chess(fen);
  const out: string[] = [];
  for (const u of pv.slice(0, max)) {
    try {
      out.push(chess.move({ from: u.slice(0, 2) as Square, to: u.slice(2, 4) as Square, promotion: u[4] }).san);
    } catch {
      break;
    }
  }
  return out.join(' ');
}

/** Does playing out `pv` (at most `max` plies) end in checkmate given by the side to move? Returns the number of plies or 0. */
export function matingLine(fen: string, pv: string[], max = 7): number {
  const chess = new Chess(fen);
  for (let i = 0; i < Math.min(pv.length, max); i++) {
    try {
      chess.move({ from: pv[i].slice(0, 2) as Square, to: pv[i].slice(2, 4) as Square, promotion: pv[i][4] });
    } catch {
      return 0;
    }
    if (chess.isCheckmate()) return i % 2 === 0 ? i + 1 : 0;
  }
  return 0;
}

const pts = (n: number) => `${n} point${n === 1 ? '' : 's'}`;

/** Plain-words reason for a (good) move, judged together with the line that follows it. */
export function describeMove(f: MoveFacts, fen: string, pv: string[]): string {
  const gain = pvMaterialGain(fen, pv);
  const what = f.captured ? NAME[f.captured] : '';
  if (f.mate) return `It is checkmate! The enemy king has no escape.`;
  const mateIn = matingLine(fen, pv);
  const sacrifice = !!f.hangsPiece && f.hangsPiece.square === f.to && VALUE[f.piece] > (f.captured ? VALUE[f.captured] : 0);
  if (mateIn) {
    const line = sanLine(fen, pv, mateIn);
    return sacrifice
      ? `It is a sacrifice that leads to checkmate: ${line}. The ${NAME[f.piece]} is offered on purpose: the king matters more than material.`
      : `It leads to checkmate: ${line}.`;
  }
  if (sacrifice && gain >= 2) return `It is a sacrifice: the ${NAME[f.piece]} can be taken, but the follow-up (${sanLine(fen, pv, 4)}) wins about ${pts(gain)} back with interest.`;
  if (f.fork.length) return `The ${NAME[f.piece]} on ${f.to} attacks ${f.fork.length} pieces at once (a fork), and it cannot simply be taken. The opponent can only save one.`;
  if (f.discovered) {
    const d = f.discovered;
    const tgt = d.targetPiece === 'k' ? 'the king (a discovered check!)' : `the ${NAME[d.targetPiece]} on ${d.target}`;
    return `A discovered attack: moving the ${NAME[f.piece]} opens the line for your ${NAME[d.piece]} on ${d.by}, which now hits ${tgt}.${gain >= 2 ? ` It wins about ${pts(gain)}.` : ''}`;
  }
  if (f.promotion) return `The pawn reaches the last rank and becomes a ${NAME[f.promotion]}.`;
  if (f.captured) {
    if (gain >= VALUE[f.captured] + 2) return `It takes the ${what} on ${f.to}, and the follow-up wins more: about ${pts(gain)} in total (${sanLine(fen, pv, 4)}).`;
    if (gain >= VALUE[f.captured]) return `It wins the ${what} on ${f.to} for free: nothing of yours can be won back.`;
    if (gain > 0) return `It captures the ${what} on ${f.to} and comes out about ${pts(gain)} ahead after the trades (${sanLine(fen, pv, 4)}).`;
    if (gain === 0) return `It captures the ${what} on ${f.to}. They can take back, so it is an even trade, which is good here.`;
  }
  if (gain >= 2) return `It starts a short sequence that wins about ${pts(gain)} of material: ${sanLine(fen, pv, 4)}.`;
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
    const mateIn = matingLine(fen, line.pv);
    const sacrifice = !!f.hangsPiece && f.hangsPiece.square === f.to && VALUE[f.piece] > (f.captured ? VALUE[f.captured] : 0);
    if (f.mate) idea = `You have a checkmate! Look at your ${NAME[f.piece]} on ${f.from}.`;
    else if (mateIn) idea = `There is a checkmate idea${sacrifice ? ', and it starts with a sacrifice' : ''}. Look at checks with your ${NAME[f.piece]} on ${f.from}.`;
    else if (sacrifice && pvMaterialGain(fen, line.pv) >= 2) idea = `Be brave: your ${NAME[f.piece]} on ${f.from} can give itself up to win more.`;
    else if (f.discovered) idea = `Your ${NAME[f.discovered.piece]} on ${f.discovered.by} is hiding behind another piece. Move the front piece!`;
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
    const desc = describeMove(f, fen, bestLine.pv);
    const parts = [`Best is ${f.san}. ${desc}`];
    const mates = matingLine(fen, bestLine.pv) > 0;
    // longer lines (puzzles, engine): show the moves to remember, unless the text already did
    const line = sanLine(fen, bestLine.pv, 5);
    if (!mates && bestLine.pv.length >= 3 && !desc.includes(line.split(' ').slice(0, 3).join(' '))) parts.push(`The line to remember: ${line}${bestLine.pv.length > 5 ? ' …' : '.'}`);
    const side = new Chess(fen).turn();
    if (bestLine.mate !== null && Math.abs(bestLine.cp) > MATE_CP - 50) {
      const n = Math.abs(bestLine.mate);
      parts.push(`The engine sees ${(bestLine.mate > 0) === (side === 'w') ? 'a forced checkmate' : 'that you are getting mated'} in ${n}.`);
    }
    const mine = hangingPieces(fen, side).filter((t) => t.piece !== 'p' && t.square !== f.from);
    if (mine.length && !f.captured && !mates) parts.push(`Also remember: your ${NAME[mine[0].piece]} on ${mine[0].square} is ${mine[0].reason}.`);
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
    if (bits.length === 1) bits.push(`I see no direct threat from it (no check, capture or attack on a loose piece). Still check its checks, captures and threats, then improve your ${own(side)} pieces.`);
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
