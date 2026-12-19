import { Chess } from 'chess.js';
import { moveFacts, NAME } from '../coach/detectors';

export type Mv = [san: string, note?: string];

export interface Ply {
  san: string; // as written, e.g. "Nxf7?!" (annotation kept for display)
  uci: string;
  from: string;
  to: string;
  fenBefore: string;
  fenAfter: string;
  note?: string;
  mate: boolean;
}

export const bare = (san: string) => san.replace(/[!?]+$/, '');

/** Play a list of SAN moves from `startFen` (default: the initial position). Throws on an illegal move. */
export function buildPlies(moves: Mv[], startFen?: string): Ply[] {
  const chess = new Chess(startFen);
  const out: Ply[] = [];
  moves.forEach(([san, note], i) => {
    const fenBefore = chess.fen();
    let m;
    try {
      m = chess.move(bare(san));
    } catch {
      throw new Error(`illegal move ${i + 1}: ${san} in ${fenBefore}`);
    }
    out.push({ san, uci: m.from + m.to + (m.promotion ?? ''), from: m.from, to: m.to, fenBefore, fenAfter: chess.fen(), note, mate: chess.isCheckmate() });
  });
  return out;
}

export const START_FEN = new Chess().fen();

/** Plain-words fallback for the "?" button when a move has no hand-written note. */
export function explainPly(ply: Ply): string {
  const f = moveFacts(ply.fenBefore, ply.uci);
  if (!f) return 'A normal move.';
  const bits: string[] = [];
  if (f.mate) return 'Checkmate! The king is attacked and has no escape.';
  if (f.castle) bits.push('Castling: the king goes to safety and a rook enters the game.');
  else if (f.promotion) bits.push(`The pawn promotes to a ${NAME[f.promotion]}.`);
  else if (f.captured) bits.push(`The ${NAME[f.piece]} captures a ${NAME[f.captured]}.`);
  else if (f.centerPawn) bits.push('A pawn takes space in the center, so pieces get more room.');
  else if (f.develops) bits.push(`The ${NAME[f.piece]} comes out to an active square: development.`);
  else bits.push(`The ${NAME[f.piece]} moves to ${f.to}, improving its position.`);
  if (f.fork.length) bits.push('It attacks two pieces at once (a fork).');
  if (f.check) bits.push('It gives check, so the opponent must answer it first.');
  if (f.hangsPiece && !f.captured) bits.push(`Watch out: the ${NAME[f.hangsPiece.piece]} on ${f.hangsPiece.square} could be taken.`);
  return bits.join(' ');
}
