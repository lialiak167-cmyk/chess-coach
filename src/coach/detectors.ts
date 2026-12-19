import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';

export const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const NAME: Record<PieceSymbol, string> = {
  p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king',
};

export interface Target { square: Square; piece: PieceSymbol; reason: 'undefended' | 'attacked by cheaper piece' }

function piecesOf(chess: Chess, color: Color) {
  const out: { square: Square; type: PieceSymbol }[] = [];
  for (const row of chess.board()) for (const p of row) if (p && p.color === color) out.push({ square: p.square, type: p.type });
  return out;
}

/** Pieces of `color` that the other side can win material from (not counting the king). */
export function hangingPieces(fen: string, color: Color): Target[] {
  const chess = new Chess(fen);
  const enemy: Color = color === 'w' ? 'b' : 'w';
  const res: Target[] = [];
  for (const { square, type } of piecesOf(chess, color)) {
    if (type === 'k') continue;
    const attackers = chess.attackers(square, enemy);
    if (!attackers.length) continue;
    const defended = chess.attackers(square, color).length > 0;
    if (!defended) res.push({ square, piece: type, reason: 'undefended' });
    else {
      const cheapest = Math.min(...attackers.map((a) => VALUE[chess.get(a)!.type]));
      if (cheapest < VALUE[type]) res.push({ square, piece: type, reason: 'attacked by cheaper piece' });
    }
  }
  return res;
}

export function material(fen: string, color: Color): number {
  return piecesOf(new Chess(fen), color).reduce((s, p) => s + VALUE[p.type], 0);
}

/** Enemy pieces attacked by the piece standing on `from` (after a move) that are worth attacking. */
export function forkTargets(fen: string, from: Square): Square[] {
  const chess = new Chess(fen);
  const me = chess.get(from);
  if (!me) return [];
  const enemy: Color = me.color === 'w' ? 'b' : 'w';
  const flip = new Chess(fen.replace(/ [wb] /, ` ${me.color} `));
  const out: Square[] = [];
  for (const m of flip.moves({ square: from, verbose: true })) {
    if (!m.captured) continue;
    const t = flip.get(m.to)!;
    const defended = chess.attackers(m.to, enemy).length > 0;
    if (t.type === 'k' || !defended || VALUE[t.type] > VALUE[me.type]) out.push(m.to);
  }
  // kings are not capturable in move lists: add checks on the king separately
  const king = piecesOf(chess, enemy).find((p) => p.type === 'k');
  if (king && chess.attackers(king.square, me.color).includes(from)) out.push(king.square);
  return out;
}

export interface MoveFacts {
  san: string;
  piece: PieceSymbol;
  from: Square;
  to: Square;
  captured?: PieceSymbol;
  check: boolean;
  mate: boolean;
  castle: boolean;
  promotion?: PieceSymbol;
  fork: Square[]; // squares of 2+ valuable pieces attacked at once
  opening: boolean; // first ~10 moves
  develops: boolean; // minor piece leaves back rank
  centerPawn: boolean;
  hangsPiece?: Target; // the moved piece (or another) can be taken for free after the move
  winsMaterial: number; // material balance change for the mover after capturing/PV (basic: capture value)
}

export function moveFacts(fen: string, uci: string): MoveFacts | null {
  const chess = new Chess(fen);
  const mover = chess.turn();
  let m;
  try {
    m = chess.move({ from: uci.slice(0, 2) as Square, to: uci.slice(2, 4) as Square, promotion: uci[4] });
  } catch {
    return null;
  }
  const after = chess.fen();
  const backRank = mover === 'w' ? '1' : '8';
  const fork = m.piece === 'k' ? [] : forkTargets(after, m.to).filter((s) => s !== m.to);
  const hang = hangingPieces(after, mover).find((t) => t.square === m.to) ?? hangingPieces(after, mover)[0];
  return {
    san: m.san,
    piece: m.piece,
    from: m.from,
    to: m.to,
    captured: m.captured,
    check: chess.inCheck(),
    mate: chess.isCheckmate(),
    castle: m.isKingsideCastle() || m.isQueensideCastle(),
    promotion: m.promotion,
    fork: fork.length >= 2 ? fork : [],
    opening: new Chess(fen).history().length < 20 && Number(fen.split(' ')[5]) <= 10,
    develops: (m.piece === 'n' || m.piece === 'b') && m.from[1] === backRank,
    centerPawn: m.piece === 'p' && ['d4', 'e4', 'd5', 'e5'].includes(m.to),
    hangsPiece: hang,
    winsMaterial: m.captured ? VALUE[m.captured] : 0,
  };
}

/** Does the side NOT to move threaten mate in one if it were its turn? */
export function mateThreat(fen: string): boolean {
  const parts = fen.split(' ');
  parts[1] = parts[1] === 'w' ? 'b' : 'w';
  parts[3] = '-';
  try {
    const c = new Chess(parts.join(' '));
    return c.moves().some((mv) => {
      const t = new Chess(parts.join(' '));
      t.move(mv);
      return t.isCheckmate();
    });
  } catch {
    return false; // illegal when side to move is in check
  }
}

export const sqName = (s: string) => s;
