import { Chess, type Square } from 'chess.js';
import type { Line } from '../engine/engine';
import { MATE_CP } from '../engine/engine';
import {
  backRankWeak, enPrise, hangingPieces, isBackRankMate, mateThreat, material, moveFacts, moveWeakness, NAME, passTurn, pinnedPieces, removesDefender, see, threatOf, VALUE,
  type LineTactic, type MoveFacts,
} from './detectors';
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

/** Position after playing the first `plies` of a line. */
function playOut(fen: string, pv: string[], plies: number): string {
  const chess = new Chess(fen);
  for (const u of pv.slice(0, plies)) {
    try {
      chess.move({ from: u.slice(0, 2) as Square, to: u.slice(2, 4) as Square, promotion: u[4] });
    } catch {
      break;
    }
  }
  return chess.fen();
}

/** Can the pinned piece still slide along the pin line (e.g. a queen pinned by a rook)? */
const slides = (t: LineTactic) => {
  const diag = t.front[0] !== t.by[0] && t.front[1] !== t.by[1];
  return t.frontPiece === 'q' || (diag ? t.frontPiece === 'b' : t.frontPiece === 'r');
};

/** One sentence for a pin or skewer (`mine` = created by the player, else by the opponent against "your" pieces). */
export function lineTacticText(t: LineTactic, mine = true): string {
  const your = mine ? '' : 'your ';
  if (t.kind === 'pin')
    return t.backPiece === 'k'
      ? `The ${NAME[t.piece]} pins ${your || 'the '}${NAME[t.frontPiece]} on ${t.front} to the king: ${slides(t) ? `it cannot leave that line, because that would expose the king` : 'it cannot move at all, because that would expose the king'}.`
      : `The ${NAME[t.piece]} pins ${your || 'the '}${NAME[t.frontPiece]} on ${t.front} to the ${NAME[t.backPiece]} behind it: if the ${NAME[t.frontPiece]} moves, the ${NAME[t.backPiece]} is lost.`;
  return t.frontPiece === 'k'
    ? `A skewer: the ${NAME[t.piece]} checks ${mine ? 'the' : 'your'} king, and when the king steps aside, the ${NAME[t.backPiece]} on ${t.back} behind it can be taken.`
    : `A skewer: the ${NAME[t.piece]} attacks ${mine ? 'the' : 'your'} ${NAME[t.frontPiece]} on ${t.front}, and when it moves away, the ${NAME[t.backPiece]} on ${t.back} behind it can be taken.`;
}

const pts = (n: number) => `${n} point${n === 1 ? '' : 's'}`;

/** Plain-words reason for a (good) move, judged together with the line that follows it. */
export function describeMove(f: MoveFacts, fen: string, pv: string[]): string {
  const gain = pvMaterialGain(fen, pv);
  const what = f.captured ? NAME[f.captured] : '';
  const won = gain >= 2 ? ` It wins about ${pts(gain)}${pv.length >= 3 ? ` (${sanLine(fen, pv, 4)})` : ''}.` : '';
  if (f.mate)
    return f.backRankMate
      ? `Back-rank mate! The king is stuck on its back rank behind its own pieces, and your ${NAME[f.piece]} checks it along that rank.`
      : `It is checkmate! The enemy king has no escape.`;
  const mateIn = matingLine(fen, pv);
  const sacrifice = !!f.hangsPiece && f.hangsPiece.square === f.to && VALUE[f.piece] > (f.captured ? VALUE[f.captured] : 0);
  if (mateIn) {
    const line = sanLine(fen, pv, mateIn);
    const backRank = isBackRankMate(playOut(fen, pv, mateIn)) ? ' It ends with a back-rank mate: the king is walled in by its own pieces.' : '';
    return sacrifice
      ? `It is a sacrifice that leads to checkmate: ${line}. The ${NAME[f.piece]} is offered on purpose: the king matters more than material.${backRank}`
      : `It leads to checkmate: ${line}.${backRank}`;
  }
  if (sacrifice && gain >= 2) return `It is a sacrifice: the ${NAME[f.piece]} can be taken, but the follow-up (${sanLine(fen, pv, 4)}) wins about ${pts(gain)} back with interest.`;
  if (f.fork.length) return `The ${NAME[f.piece]} on ${f.to} attacks ${f.fork.length} pieces at once (a fork), and it cannot simply be taken. The opponent can only save one.`;
  if (f.lineTactic && (gain >= 1 || f.lineTactic.kind === 'pin')) return `${lineTacticText(f.lineTactic)}${won}`;
  if (f.discovered) {
    const d = f.discovered;
    const tgt = d.targetPiece === 'k' ? 'the king (a discovered check!)' : `the ${NAME[d.targetPiece]} on ${d.target}`;
    return `A discovered attack: moving the ${NAME[f.piece]} opens the line for your ${NAME[d.piece]} on ${d.by}, which now hits ${tgt}.${gain >= 2 ? ` It wins about ${pts(gain)}.` : ''}`;
  }
  if (f.trapped && gain >= 2) return `The ${NAME[f.trapped.piece]} on ${f.trapped.square} is trapped: it is attacked and every square it could run to is covered.${won}`;
  const rd = removesDefender(fen, pv);
  if (rd && gain >= 2)
    return `It removes the defender: the ${NAME[rd.defender]} on ${rd.from} was guarding the ${NAME[rd.targetPiece]} on ${rd.target}. Once it is gone, the ${NAME[rd.targetPiece]} falls (${sanLine(fen, pv, 4)}).`;
  if (f.captured && f.pinnedDefender && gain >= 1)
    return `It takes the ${what} on ${f.to}. It looks defended, but the ${NAME[f.pinnedDefender.piece]} on ${f.pinnedDefender.square} is pinned and cannot take back.`;
  if (f.captured && pinnedPieces(fen, new Chess(fen).turn()).some((t) => t.front === f.to) && gain >= 1)
    return `The ${what} on ${f.to} was pinned, so it could not run away. Now you win it.${gain > VALUE[f.captured] ? won : ''}`;
  if (f.hitsPinned) return `The ${NAME[f.hitsPinned.piece]} on ${f.hitsPinned.square} is pinned and cannot run away, so attack it again! ${gain >= 2 ? `It wins about ${pts(gain)}.` : 'Pile up on pinned pieces.'}`;
  if (f.promotion) return `The pawn reaches the last rank and becomes a ${NAME[f.promotion]}.${f.promotion !== 'q' ? ` A ${NAME[f.promotion]} is better than a queen here${f.promotion === 'n' && f.check ? ': it gives check' : ''}.` : ''}`;
  if (f.captured) {
    if (gain >= VALUE[f.captured] + 2) return `It takes the ${what} on ${f.to}, and the follow-up wins more: about ${pts(gain)} in total (${sanLine(fen, pv, 4)}).`;
    if (gain >= VALUE[f.captured]) return `It wins the ${what} on ${f.to} for free: nothing of yours can be won back.`;
    if (gain > 0) return `It captures the ${what} on ${f.to} and comes out about ${pts(gain)} ahead after the trades (${sanLine(fen, pv, 4)}).`;
    if (gain === 0) return `It captures the ${what} on ${f.to}. They can take back, so it is an even trade, which is good here.`;
  }
  if (f.lineTactic) return lineTacticText(f.lineTactic);
  if (gain >= 2) return `It starts a short sequence that wins about ${pts(gain)} of material: ${sanLine(fen, pv, 4)}.`;
  if (f.check) return `It gives check, which forces the opponent to react to your move.`;
  if (f.castle) return `Castling tucks your king away safely and brings a rook into the game.`;
  if (f.opening && f.centerPawn) return `It fights for the center. Pieces in the center control more squares.`;
  if (f.opening && f.develops) return `It develops a piece toward the center. Get your pieces out before attacking.`;
  if (f.piece === 'p' && Number(f.to[1]) === (new Chess(fen).turn() === 'w' ? 7 : 2)) return `The pawn is one step from becoming a queen, and the opponent cannot stop it in time.`;
  return `It improves your position and keeps your pieces safe, which the engine rates best here.`;
}

/** The threat behind the opponent's move, from an engine search of the same position with them to move again. */
function engineThreat(fen: string, threatLine: Line, bestLine: Line): string {
  const me = new Chess(fen).turn();
  const sign = me === 'w' ? 1 : -1;
  if ((bestLine.cp - threatLine.cp) * sign < 150 || !threatLine.pv.length) return ''; // nothing big if ignored
  let view: string;
  try {
    view = passTurn(fen);
  } catch {
    return '';
  }
  const f = moveFacts(view, threatLine.pv[0]);
  if (!f) return '';
  const mateIn = matingLine(view, threatLine.pv);
  if (f.mate || mateIn) return `If you ignore it, it threatens ${f.san}${mateIn > 1 ? `, leading to checkmate (${sanLine(view, threatLine.pv, mateIn)})` : ', which is checkmate'}!`;
  if (f.captured) return `It threatens ${f.san}, winning your ${NAME[f.captured]} on ${f.to}.`;
  if (f.fork.length) return `It threatens ${f.san}, forking two of your pieces.`;
  if (f.lineTactic) return `It threatens ${f.san}. ${lineTacticText(f.lineTactic, false)}`;
  return `It threatens ${f.san} (${sanLine(view, threatLine.pv, 3)}), which would cost you material.`;
}

/** A pawn with no enemy pawns in front of it on its own or the neighbouring files. */
export function isPassed(fen: string, sq: Square): boolean {
  const chess = new Chess(fen);
  const p = chess.get(sq);
  if (!p || p.type !== 'p') return false;
  const x = sq.charCodeAt(0), y = Number(sq[1]), dir = p.color === 'w' ? 1 : -1;
  for (let f = x - 1; f <= x + 1; f++) {
    if (f < 97 || f > 104) continue;
    for (let r = y + dir; r >= 1 && r <= 8; r += dir) {
      const q = chess.get((String.fromCharCode(f) + r) as Square);
      if (q && q.type === 'p' && q.color !== p.color) return false;
    }
  }
  return true;
}

function passTurnSafe(fen: string): string {
  try {
    return passTurn(fen);
  } catch {
    return fen;
  }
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
    const endsBackRank = mateIn > 0 && isBackRankMate(playOut(fen, line.pv, mateIn));
    const gain = pvMaterialGain(fen, line.pv);
    const rd = removesDefender(fen, line.pv);
    // a loose enemy piece is only worth mentioning if the best move captures it or attacks it
    const after = playOut(fen, [uci], 1);
    const hitsHung = hung.filter((t) => t.piece !== 'p' && (t.square === f.to || new Chess(after).attackers(t.square as Square, c).includes(f.to)));
    if (f.mate) idea = f.backRankMate ? `You have a back-rank checkmate! The enemy king is stuck. Look at your ${NAME[f.piece]} on ${f.from}.` : `You have a checkmate! Look at your ${NAME[f.piece]} on ${f.from}.`;
    else if (endsBackRank) idea = `There is a back-rank checkmate: the enemy king has no escape square${sacrifice ? ', and the idea starts with a sacrifice' : ''}. Look at checks with your ${NAME[f.piece]} on ${f.from}.`;
    else if (mateIn) idea = `There is a checkmate idea${sacrifice ? ', and it starts with a sacrifice' : ''}. Look at checks with your ${NAME[f.piece]} on ${f.from}.`;
    else if (sacrifice && gain >= 2) idea = `Be brave: your ${NAME[f.piece]} on ${f.from} can give itself up to win more.`;
    else if (f.fork.length) idea = `Your ${NAME[f.piece]} on ${f.from} can attack two pieces at once.`;
    else if (f.lineTactic?.kind === 'skewer') idea = `Look for a line: your ${NAME[f.piece]} on ${f.from} can attack a big piece with another one standing behind it (a skewer).`;
    else if (f.lineTactic?.kind === 'pin') idea = `Can your ${NAME[f.piece]} on ${f.from} pin an enemy piece to ${f.lineTactic.backPiece === 'k' ? 'its king' : `the ${NAME[f.lineTactic.backPiece]} behind it`}?`;
    else if (f.discovered) idea = `Your ${NAME[f.discovered.piece]} on ${f.discovered.by} is hiding behind another piece. Move the front piece!`;
    else if (f.trapped && gain >= 2) idea = `The enemy ${NAME[f.trapped.piece]} on ${f.trapped.square} is running out of squares. Can you trap it?`;
    else if (rd && gain >= 2) idea = `Which enemy piece is guarding the ${NAME[rd.targetPiece]} on ${rd.target}? Take the guard away first.`;
    else if (f.hitsPinned) idea = `The enemy ${NAME[f.hitsPinned.piece]} on ${f.hitsPinned.square} is pinned. Attack it again!`;
    else if (f.captured && f.pinnedDefender) idea = `Something looks defended, but the defender is pinned. Try your ${NAME[f.piece]} on ${f.from}.`;
    else if (f.captured) idea = `Something of the opponent's is loose. Try your ${NAME[f.piece]} on ${f.from}.`;
    else if (hitsHung.length) idea = `The opponent's ${NAME[hitsHung[0].piece]} on ${hitsHung[0].square} is not safe. Use your ${NAME[f.piece]}.`;
    else if (f.promotion || (f.piece === 'p' && Number(f.to[1]) === (c === 'w' ? 7 : 2))) idea = `Your pawn on ${f.from} wants to become a queen. Push it!`;
    else if (f.piece === 'p' && isPassed(fen, f.from as Square)) idea = `Your pawn on ${f.from} is a passed pawn: no enemy pawn can stop it. Can it run to the last rank?`;
    else if (f.opening && f.develops) idea = `Develop a piece: your ${NAME[f.piece]} on ${f.from} should join the game.`;
    else if (f.castle) idea = 'Your king is still in the middle. Get it to safety.';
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

  whyOpponent({ fen, lastMoveUci, fenBeforeLast, bestLine, threatLine }: WhyInput): string {
    if (!lastMoveUci || !fenBeforeLast) return 'No opponent move yet. It is your move.';
    const f = moveFacts(fenBeforeLast, lastMoveUci);
    if (!f) return '';
    const side = new Chess(fen).turn(); // me
    const bits: string[] = [`The opponent played ${f.san}.`];
    if (f.mate) return bits.join(' ') + (f.backRankMate ? ' That is a back-rank mate.' : ' That is checkmate.');
    if (f.check) bits.push('It gives check, so you must deal with the king first.');
    if (f.captured) bits.push(`It captured your ${NAME[f.captured]}.`);
    if (f.fork.length) bits.push(`It forks ${f.fork.length} of your pieces.`);
    else if (f.lineTactic) bits.push(lineTacticText(f.lineTactic, false));
    if (f.discovered && !f.fork.length) bits.push(`It uncovers an attack: their ${NAME[f.discovered.piece]} on ${f.discovered.by} now hits your ${f.discovered.targetPiece === 'k' ? 'king' : `${NAME[f.discovered.targetPiece]} on ${f.discovered.target}`}.`);
    if (f.trapped) bits.push(`Your ${NAME[f.trapped.piece]} on ${f.trapped.square} is trapped: it has no safe square.`);
    // the threat: the engine's answer if we passed (when available), else the static scan
    const threat = (threatLine && engineThreat(fen, threatLine, bestLine)) || (!f.check ? threatOf(fen)?.text : '');
    if (threat) bits.push(threat);
    else {
      const threatened = hangingPieces(fen, side).filter((t) => enPrise(passTurnSafe(fen), t.square as Square) > 0);
      if (threatened.length) bits.push(`Now your ${NAME[threatened[0].piece]} on ${threatened[0].square} is in danger (${threatened[0].reason}).`);
      else if (mateThreat(fen)) bits.push('Careful: it threatens checkmate next move!');
    }
    if (!threat && backRankWeak(fen, side) && new Chess(fen).board().flat().some((p) => p && p.color !== side && 'rq'.includes(p.type)))
      bits.push('Also note: your king has no escape square on the back rank. A pawn move like h3 or g3 (a "window") can prevent back-rank mates later.');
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
    let afterFen = '';
    try {
      afterFen = playOut(fenBefore, [moveUci], 1);
    } catch {
      /* ignore */
    }
    // a threat that was there before the move and still works after it
    const threat = threatOf(fenBefore);
    if (threat && afterFen && !parts.length) {
      const still = new Chess(afterFen).moves({ verbose: true }).find((m) => m.from + m.to + (m.promotion ?? '') === threat.uci);
      const works = still && (threat.kind === 'mate' ? (() => { const c = new Chess(afterFen); c.move(still); return c.isCheckmate(); })() : threat.kind === 'capture' ? see(afterFen, threat.uci) > 0 : true);
      if (works) parts.push(`It does not deal with the threat. ${threat.text.replace(/^It threatens/, 'The opponent threatens')}`);
    }
    const reply = afterLine.pv[0];
    if (reply && afterFen) {
      const rf = moveFacts(afterFen, reply);
      const rGain = pvMaterialGain(afterFen, afterLine.pv);
      if (rf?.mate) parts.push(`The opponent can answer ${rf.san}, which is ${rf.backRankMate ? 'a back-rank mate: your king is stuck behind its own pawns' : 'checkmate'}.`);
      else if (parts.length) {
        /* already explained */
      } else if (matingLine(afterFen, afterLine.pv)) parts.push(`The opponent gets a forced checkmate: ${sanLine(afterFen, afterLine.pv, matingLine(afterFen, afterLine.pv))}.`);
      else if (rf?.fork.length) parts.push(`The opponent can fork two of your pieces with ${rf.san}.`);
      else if (rf?.lineTactic && rGain >= 2) parts.push(`The opponent can answer ${rf.san}. ${lineTacticText(rf.lineTactic, false)}`);
      else if (rf?.captured) parts.push(`The opponent can answer ${rf.san} and win your ${NAME[rf.captured]}.`);
      else if (rf?.trapped && rGain >= 2) parts.push(`The opponent can answer ${rf.san}, and your ${NAME[rf.trapped.piece]} on ${rf.trapped.square} is trapped.`);
      else if (rf?.check) parts.push(`The opponent gets a strong check with ${rf.san}.`);
    }
    // what is wrong with the move itself (king safety, opening habits), if nothing tactical was found
    const weak = moveWeakness(fenBefore, moveUci);
    if (weak && !parts.length) parts.push(weak);
    if (best) parts.push(`A better move was ${best.san}. ${describeMove(best, fenBefore, bestLine.pv)}`);
    if (!parts.length) parts.push(`This gives away part of your advantage as ${own(me)}.`);
    parts.push('Tip: before every move, check the opponent\'s checks, captures and threats.');
    return parts.join(' ');
  }
}

export const coachProvider: ExplanationProvider = new RuleBasedProvider();
