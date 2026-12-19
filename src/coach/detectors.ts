import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';

export const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const NAME: Record<PieceSymbol, string> = {
  p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king',
};

export interface Target { square: Square; piece: PieceSymbol; reason: 'undefended' | 'attacked by a cheaper piece' }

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
      if (cheapest < VALUE[type]) res.push({ square, piece: type, reason: 'attacked by a cheaper piece' });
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
  return [...new Set(out)]; // the king can show up twice (as a 'capture' in the flipped position and as a check)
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
  fork: Square[]; // squares of 2+ valuable pieces attacked at once (only when the forking piece itself is safe)
  discovered?: { by: Square; piece: PieceSymbol; target: Square; targetPiece: PieceSymbol }; // a line piece behind the moved one now hits something big
  opening: boolean; // first ~10 moves
  develops: boolean; // minor piece leaves back rank
  centerPawn: boolean;
  hangsPiece?: Target; // the moved piece (or another) can be taken for free after the move
  lineTactic?: LineTactic; // a new pin or skewer created by the move (the pinning piece is safe)
  trapped?: { square: Square; piece: PieceSymbol }; // an enemy piece that is now trapped (attacked, no safe square)
  backRankMate: boolean; // the move mates on the back rank
  pinnedDefender?: { square: Square; piece: PieceSymbol }; // a capture whose only defender is pinned and cannot take back
  hitsPinned?: { square: Square; piece: PieceSymbol }; // attacks a piece that is pinned and cannot run away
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
  const hangs = hangingPieces(after, mover);
  const hang = hangs.find((t) => t.square === m.to) ?? hangs[0];
  // A "fork" only counts if the forking piece cannot simply be taken: a queen check that the opponent captures
  // is a sacrifice, not a fork.
  const movedHangs = hangs.some((t) => t.square === m.to);
  const fork = m.piece === 'k' || movedHangs ? [] : forkTargets(after, m.to).filter((s) => s !== m.to);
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
    ...extraTactics(fen, after, m),
    discovered: discoveredAttack(fen, after, m.from, m.to),
    winsMaterial: m.captured ? VALUE[m.captured] : 0,
  };
}

function extraTactics(fen: string, after: string, m: { from: Square; to: Square; piece: PieceSymbol; captured?: PieceSymbol }) {
  const before = new Chess(fen);
  const me = before.turn();
  const enemy = other(me);
  const a = new Chess(after);
  const out: Pick<MoveFacts, 'lineTactic' | 'trapped' | 'backRankMate' | 'pinnedDefender' | 'hitsPinned'> = { backRankMate: a.isCheckmate() && isBackRankMate(after) };
  if (a.isCheckmate()) return out;
  const safe = enPrise(after, m.to) === 0;
  out.lineTactic = newLineTactic(fen, after, m.to);
  // trapped: an enemy piece with no safe square that was not trapped before (only when our moved piece is safe)
  if (safe) {
    let was: Square[] = [];
    try {
      was = trappedPieces(passTurn(fen));
    } catch {
      /* we were in check */
    }
    const now = trappedPieces(after).filter((s) => !was.includes(s));
    if (now.length) out.trapped = { square: now[0], piece: a.get(now[0])!.type };
  }
  if (m.captured) {
    // it looks defended, but the defender is pinned (pseudo-attackers exist, no legal recapture)
    const pseudo = a.attackers(m.to, enemy);
    const legal = a.moves({ verbose: true }).filter((x) => x.to === m.to);
    const pinnedNow = new Set(pinnedPieces(after, me).map((t) => t.front));
    const stuck = pseudo.find((s) => pinnedNow.has(s) && !legal.some((x) => x.from === s));
    if (stuck && !legal.length) out.pinnedDefender = { square: stuck, piece: a.get(stuck)!.type };
  }
  if (safe && !m.captured) {
    // attacks a piece that is pinned to its king/queen and is worth more than the attacker (or undefended)
    const pins = pinnedPieces(after, me).filter((t) => t.by !== m.to);
    for (const t of pins) {
      if (!a.attackers(t.front, me).includes(m.to)) continue;
      const bigger = VALUE[t.frontPiece] > VALUE[m.piece] || !a.attackers(t.front, enemy).length;
      const wasAttacked = before.attackers(t.front, me).includes(m.from);
      if (bigger && !wasAttacked) {
        out.hitsPinned = { square: t.front, piece: t.frontPiece };
        break;
      }
    }
  }
  return out;
}

/**
 * Discovered attack: moving the piece from `from` opens a line, and one of the mover's bishops/rooks/queens
 * (not the piece that moved) now attacks the enemy king or a piece worth 3+ that it did not attack before.
 */
export function discoveredAttack(fenBefore: string, fenAfter: string, from: Square, to: Square): MoveFacts['discovered'] {
  const before = new Chess(fenBefore);
  const after = new Chess(fenAfter);
  const me = before.turn();
  const enemy: Color = me === 'w' ? 'b' : 'w';
  const targets = piecesOf(after, enemy).filter((p) => p.type === 'k' || VALUE[p.type] >= 3);
  let best: MoveFacts['discovered'];
  for (const t of targets) {
    const old = new Set(before.attackers(t.square, me));
    for (const a of after.attackers(t.square, me)) {
      if (a === to || old.has(a) || a === from) continue;
      const pc = after.get(a);
      if (!pc || !'brq'.includes(pc.type)) continue;
      // the old square must lie between the line piece and the target
      if (!between(a, t.square).includes(from)) continue;
      if (!best || t.type === 'k' || VALUE[t.type] > VALUE[best.targetPiece]) best = { by: a, piece: pc.type, target: t.square, targetPiece: t.type };
    }
  }
  return best;
}

/** Squares strictly between two squares on a rank, file or diagonal ([] otherwise). */
export function between(a: string, b: string): string[] {
  const fx = a.charCodeAt(0), fy = Number(a[1]), tx = b.charCodeAt(0), ty = Number(b[1]);
  const dx = Math.sign(tx - fx), dy = Math.sign(ty - fy);
  if (!(fx === tx || fy === ty || Math.abs(tx - fx) === Math.abs(ty - fy))) return [];
  const out: string[] = [];
  for (let x = fx + dx, y = fy + dy; x !== tx || y !== ty; x += dx, y += dy) out.push(String.fromCharCode(x) + y);
  return out;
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

// ---------------------------------------------------------------------------------------------------------------
// Tactics added after the audit (AUDIT Medium): static exchange, pins, skewers, back rank, trapped pieces,
// removing the defender and king safety. All work on legal moves, so pinned pieces are handled correctly.

const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');
const parseUci = (u: string) => ({ from: u.slice(0, 2) as Square, to: u.slice(2, 4) as Square, promotion: u[4] });

/** Same position with the other side to move (en passant cleared). Throws when the side to move is in check. */
export function passTurn(fen: string): string {
  const parts = fen.split(' ');
  parts[1] = parts[1] === 'w' ? 'b' : 'w';
  parts[3] = '-';
  const f = parts.join(' ');
  new Chess(f); // validates
  return f;
}

/**
 * Static exchange: material the side to move gains by capturing on `uci`'s target square and letting both sides
 * recapture with their cheapest piece (either side may stop when continuing would lose). Non-captures return 0.
 */
export function see(fen: string, uci: string): number {
  const chess = new Chess(fen);
  const { from, to, promotion } = parseUci(uci);
  const victim = chess.get(to);
  let first;
  try {
    first = chess.move({ from, to, promotion });
  } catch {
    return 0;
  }
  const gains: number[] = [victim ? VALUE[victim.type] : first.isEnPassant() ? 1 : 0];
  let onSquare = VALUE[first.promotion ?? first.piece];
  for (let d = 1; d < 32; d++) {
    const caps = chess.moves({ verbose: true }).filter((m) => m.to === to);
    if (!caps.length) break;
    const cheapest = caps.reduce((a, b) => (VALUE[a.piece] <= VALUE[b.piece] ? a : b));
    const kingCap = cheapest.piece === 'k';
    gains.push(onSquare - gains[d - 1]);
    chess.move(cheapest);
    onSquare = kingCap ? 100 : VALUE[cheapest.promotion ?? cheapest.piece];
  }
  for (let d = gains.length - 1; d > 0; d--) gains[d - 1] = -Math.max(-gains[d - 1], gains[d]);
  return gains[0] + 0; // no -0
}

/** Best material the side to move can win right now by one capture (static exchange), with that capture. */
export function bestCapture(fen: string): { uci: string; gain: number } | null {
  const chess = new Chess(fen);
  let best: { uci: string; gain: number } | null = null;
  for (const m of chess.moves({ verbose: true })) {
    if (!m.captured) continue;
    const uci = m.from + m.to + (m.promotion ?? '');
    const gain = see(fen, uci);
    if (!best || gain > best.gain) best = { uci, gain };
  }
  return best;
}

/** Can the side to move win material by capturing the piece on `sq`? */
export function enPrise(fen: string, sq: Square): number {
  const chess = new Chess(fen);
  let g = 0;
  for (const m of chess.moves({ verbose: true })) if (m.to === sq && m.captured) g = Math.max(g, see(fen, m.from + m.to + (m.promotion ?? '')));
  return g;
}

export interface LineTactic {
  kind: 'pin' | 'skewer';
  by: Square; // the bishop/rook/queen doing it
  piece: PieceSymbol;
  front: Square; // pinned piece / skewered (front) piece
  frontPiece: PieceSymbol;
  back: Square; // the piece behind it
  backPiece: PieceSymbol;
}

const DIRS: Record<'b' | 'r', [number, number][]> = {
  b: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
  r: [[1, 0], [-1, 0], [0, 1], [0, -1]],
};

/**
 * Pins and skewers by the line pieces of `by`. A pin: the first enemy piece on the line is worth less than the
 * one behind it (or the one behind is the king), so it cannot move without exposing it. A skewer: the front piece is
 * the king or worth more than the one behind, so it must move and the back piece (not a pawn) falls.
 */
export function lineTactics(fen: string, by: Color): LineTactic[] {
  const chess = new Chess(fen);
  const out: LineTactic[] = [];
  const at = (x: number, y: number) => chess.get((String.fromCharCode(97 + x) + (y + 1)) as Square);
  for (const p of piecesOf(chess, by)) {
    if (!'brq'.includes(p.type)) continue;
    const dirs = p.type === 'q' ? [...DIRS.b, ...DIRS.r] : DIRS[p.type as 'b' | 'r'];
    const x0 = p.square.charCodeAt(0) - 97, y0 = Number(p.square[1]) - 1;
    for (const [dx, dy] of dirs) {
      const found: { sq: Square; type: PieceSymbol; color: Color }[] = [];
      for (let x = x0 + dx, y = y0 + dy; x >= 0 && x < 8 && y >= 0 && y < 8 && found.length < 2; x += dx, y += dy) {
        const q = at(x, y);
        if (q) found.push({ sq: (String.fromCharCode(97 + x) + (y + 1)) as Square, type: q.type, color: q.color });
      }
      if (found.length < 2 || found[0].color === by || found[1].color === by) continue;
      const [f, b] = found;
      const t = { by: p.square, piece: p.type, front: f.sq, frontPiece: f.type, back: b.sq, backPiece: b.type };
      if (f.type !== 'k' && (b.type === 'k' || VALUE[b.type] > VALUE[f.type])) out.push({ kind: 'pin', ...t });
      else if (b.type !== 'p' && b.type !== 'k' && (f.type === 'k' || VALUE[f.type] > VALUE[b.type])) out.push({ kind: 'skewer', ...t });
    }
  }
  return out;
}

const tKey = (t: LineTactic) => `${t.kind}${t.by}${t.front}${t.back}`;

/**
 * The pin or skewer a move creates (not there before), if it is real: the pinning piece is not simply lost,
 * a pinned piece is worth something (not a pawn, unless pinned to the king), and a skewer actually wins the back
 * piece (it is undefended or worth more than the skewering piece).
 */
export function newLineTactic(fenBefore: string, fenAfter: string, to: Square): LineTactic | undefined {
  const me = new Chess(fenBefore).turn();
  const old = new Set(lineTactics(fenBefore, me).map(tKey));
  const fresh = lineTactics(fenAfter, me).filter((t) => !old.has(tKey(t)));
  const after = new Chess(fenAfter);
  const enemy = other(me);
  const ok = fresh.filter((t) => {
    if (enPrise(fenAfter, t.by) > 0) return false; // the "pinner" just gets taken
    if (t.kind === 'pin') return t.frontPiece !== 'p' || t.backPiece === 'k';
    const backDefended = after.attackers(t.back, enemy).filter((a) => a !== t.front).length > 0;
    return !backDefended || VALUE[t.backPiece] > VALUE[t.piece];
  });
  const score = (t: LineTactic) => (t.by === to ? 100 : 0) + (t.backPiece === 'k' || t.frontPiece === 'k' ? 50 : 0) + VALUE[t.kind === 'pin' ? t.frontPiece : t.backPiece];
  return ok.sort((a, b) => score(b) - score(a))[0];
}

/** Enemy pieces (not the king) that `by` keeps pinned right now, to their king or to a bigger piece. */
export function pinnedPieces(fen: string, by: Color): LineTactic[] {
  return lineTactics(fen, by).filter((t) => t.kind === 'pin');
}

/**
 * Is `color`'s king stuck on its back rank? King on the first/last rank and every square in front of it is taken by
 * its own pieces or covered by the enemy, so a rook or queen check on that rank could be mate.
 */
export function backRankWeak(fen: string, color: Color): boolean {
  const chess = new Chess(fen);
  const king = piecesOf(chess, color).find((p) => p.type === 'k');
  if (!king) return false;
  const rank = color === 'w' ? 1 : 8;
  if (Number(king.square[1]) !== rank) return false;
  const front = color === 'w' ? 2 : 7;
  const x = king.square.charCodeAt(0);
  let blockers = 0;
  for (const dx of [-1, 0, 1]) {
    const f = x + dx;
    if (f < 97 || f > 104) continue;
    const sq = (String.fromCharCode(f) + front) as Square;
    const p = chess.get(sq);
    if (p && p.color === color) blockers++;
    else if (!chess.attackers(sq, other(color)).length) return false; // an escape square
  }
  return blockers > 0;
}

/** In a checkmate position: was it a back-rank mate (rook/queen on the king's back rank, king walled in by its own pieces)? */
export function isBackRankMate(fen: string): boolean {
  const chess = new Chess(fen);
  if (!chess.isCheckmate()) return false;
  const mated = chess.turn();
  const king = piecesOf(chess, mated).find((p) => p.type === 'k')!;
  const rank = king.square[1];
  if (rank !== (mated === 'w' ? '1' : '8')) return false;
  const checkers = chess.attackers(king.square, other(mated));
  const onRank = checkers.some((s) => s[1] === rank && 'rq'.includes(chess.get(s)!.type));
  if (!onRank) return false;
  const front = mated === 'w' ? '2' : '7';
  const x = king.square.charCodeAt(0);
  return [-1, 0, 1].some((dx) => {
    const p = chess.get((String.fromCharCode(x + dx) + front) as Square);
    return !!p && p.color === mated;
  });
}

/**
 * Pieces of the side to move that are trapped: attacked so that they lose material, and every move they have
 * also loses material. (Skipped while in check, when most pieces cannot move anyway.)
 */
export function trappedPieces(fen: string): Square[] {
  const chess = new Chess(fen);
  if (chess.inCheck()) return [];
  const me = chess.turn();
  const out: Square[] = [];
  let enemyView: string;
  try {
    enemyView = passTurn(fen);
  } catch {
    return [];
  }
  for (const p of piecesOf(chess, me)) {
    if (!'nbrq'.includes(p.type)) continue;
    if (enPrise(enemyView, p.square) < 2) continue; // not really attacked
    const escapes = chess.moves({ square: p.square, verbose: true }).filter((m) => {
      const c = new Chess(fen);
      c.move(m);
      const loss = enPrise(c.fen(), m.to);
      return (m.captured ? VALUE[m.captured] : 0) - loss >= 0;
    });
    if (!escapes.length) out.push(p.square);
  }
  return out;
}

/**
 * Removing the defender, judged on the engine line: the first move captures a piece that was guarding an enemy
 * piece (worth 3+), and our next move in the line captures that piece.
 */
export function removesDefender(fen: string, pv: string[]): { defender: PieceSymbol; from: Square; target: Square; targetPiece: PieceSymbol } | undefined {
  if (pv.length < 3) return;
  const chess = new Chess(fen);
  const { to } = parseUci(pv[0]);
  const d = chess.get(to);
  if (!d || d.color === chess.turn()) return;
  const target = parseUci(pv[2]).to;
  if (target === to) return; // that is just a recapture
  const t = chess.get(target);
  if (!t || t.color === chess.turn() || VALUE[t.type] < 3) return;
  if (!chess.attackers(target, d.color).includes(to)) return; // the captured piece did not guard it
  try {
    chess.move(parseUci(pv[0]));
    chess.move(parseUci(pv[1]));
    const m = chess.move(parseUci(pv[2]));
    if (!m.captured) return;
  } catch {
    return;
  }
  return { defender: d.type, from: to, target, targetPiece: t.type };
}

/** What is wrong with a move, beyond losing material: king safety and opening habits. One sentence or ''. */
export function moveWeakness(fen: string, uci: string): string {
  const chess = new Chess(fen);
  const me = chess.turn();
  const { from, to } = parseUci(uci);
  const p = chess.get(from);
  if (!p) return '';
  const moveNo = Number(fen.split(' ')[5]);
  const queensOn = piecesOf(chess, other(me)).some((x) => x.type === 'q');
  const king = piecesOf(chess, me).find((x) => x.type === 'k')!;
  const home = me === 'w' ? '1' : '8';
  const kingSide = king.square[1] === home && 'efgh'.includes(king.square[0]);
  const castling = fen.split(' ')[2];
  const rights = me === 'w' ? /[KQ]/.test(castling) : /[kq]/.test(castling);
  if (p.type === 'p' && queensOn && kingSide && 'fgh'.includes(from[0]) && from[1] === (me === 'w' ? '2' : '7')) {
    if (from[0] === 'f' || from[0] === 'g')
      return `It weakens your king: the ${from[0]}-pawn was part of the wall in front of it, and now checks and attacks along the open diagonal are easier.`;
    if (Math.abs(Number(to[1]) - Number(from[1])) === 2) return 'It pushes a pawn in front of your own king two squares, which loosens the wall that keeps it safe.';
  }
  if (p.type === 'k' && rights && queensOn && Math.abs(from.charCodeAt(0) - to.charCodeAt(0)) < 2)
    return 'Moving the king gives up the right to castle, so it will stay stuck in the middle.';
  if (moveNo <= 8 && p.type === 'q') {
    const homeMinors = piecesOf(chess, me).filter((x) => 'nb'.includes(x.type) && x.square[1] === home).length;
    if (homeMinors >= 3) return 'Bringing the queen out this early lets the opponent chase it while developing their pieces.';
  }
  if (p.type === 'n' && 'ah'.includes(to[0]) && !chess.get(to)) return 'A knight on the edge of the board controls only a few squares ("a knight on the rim is dim").';
  if (moveNo <= 8 && p.type === 'p' && 'abgh'.includes(from[0]) && !chess.get(to)) {
    const homeMinors = piecesOf(chess, me).filter((x) => 'nb'.includes(x.type) && x.square[1] === home).length;
    if (homeMinors >= 2) return 'In the opening a pawn move on the edge does little: develop a knight or bishop, or fight for the center instead.';
  }
  return '';
}

export interface Threat {
  uci: string;
  san: string;
  kind: 'mate' | 'capture' | 'fork' | 'skewer' | 'trap';
  text: string; // plain words, from the point of view of the side that is threatened ("your ...")
}

/**
 * What the side that just moved threatens to do next if the side to move ignores it ("if it were their turn again").
 * Looks for mate in one, winning captures (by static exchange, so attacks on defended but bigger pieces count),
 * safe forks and skewers. Returns the most serious one.
 */
export function threatOf(fen: string): Threat | undefined {
  let view: string;
  try {
    view = passTurn(fen);
  } catch {
    return; // in check: the check is the threat
  }
  const chess = new Chess(view);
  const found: (Threat & { score: number })[] = [];
  for (const m of chess.moves({ verbose: true })) {
    const uci = m.from + m.to + (m.promotion ?? '');
    const c = new Chess(view);
    c.move(m);
    if (c.isCheckmate()) {
      found.push({ uci, san: m.san, kind: 'mate', text: `It threatens ${m.san}, which would be checkmate${isBackRankMate(c.fen()) ? ' on your back rank' : ''}!`, score: 1000 });
      continue;
    }
    if (m.captured) {
      const g = see(view, uci);
      if (g >= 2 || (g >= 1 && m.captured !== 'p'))
        found.push({ uci, san: m.san, kind: 'capture', text: `It threatens ${m.san}, winning your ${NAME[m.captured]} on ${m.to}${chess.attackers(m.to, chess.turn() === 'w' ? 'b' : 'w').length ? ' (it is defended, but not enough)' : ''}.`, score: 10 * g });
      continue;
    }
    const f = moveFacts(view, uci);
    if (!f) continue;
    if (f.fork.length >= 2) {
      const names = f.fork.map((s) => NAME[c.get(s as Square)!.type]);
      found.push({ uci, san: m.san, kind: 'fork', text: `It threatens ${m.san}, a fork of your ${names.join(' and ')}.`, score: 30 });
    } else if (f.lineTactic?.kind === 'skewer') {
      found.push({ uci, san: m.san, kind: 'skewer', text: `It threatens ${m.san}, skewering your ${NAME[f.lineTactic.frontPiece]} and the ${NAME[f.lineTactic.backPiece]} behind it.`, score: 25 });
    }
  }
  found.sort((a, b) => b.score - a.score);
  const t = found[0];
  if (!t) return;
  const { score: _s, ...rest } = t;
  return rest;
}
