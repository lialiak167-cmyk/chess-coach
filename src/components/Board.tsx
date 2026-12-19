import { useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';

export interface BoardProps {
  fen: string;
  orientation?: 'white' | 'black';
  /** Return true if the move was accepted. `promotion` (q/r/b/n) is set when a pawn reaches the last rank. */
  onMove?: (from: string, to: string, promotion?: string) => boolean;
  disabled?: boolean;
  highlights?: Record<string, string>; // square -> css colour
  arrows?: { from: string; to: string; color?: string }[];
}

/** Is from→to a legal pawn move to the last rank (so the player must pick a piece)? */
export function isPromotion(fen: string, from: string, to: string): boolean {
  try {
    return new Chess(fen).moves({ square: from as Square, verbose: true }).some((m) => m.to === to && !!m.promotion);
  } catch {
    return false;
  }
}

const PROMO: { p: string; name: string; w: string; b: string }[] = [
  { p: 'q', name: 'Queen', w: '♕', b: '♛' },
  { p: 'r', name: 'Rook', w: '♖', b: '♜' },
  { p: 'b', name: 'Bishop', w: '♗', b: '♝' },
  { p: 'n', name: 'Knight', w: '♘', b: '♞' },
];

/** Board with drag AND tap-to-move (tap a piece, tap a green dot). A pawn reaching the last rank asks which piece. */
export function Board({ fen, orientation = 'white', onMove, disabled, highlights = {}, arrows = [] }: BoardProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [promo, setPromo] = useState<{ from: string; to: string; fen: string } | null>(null);

  const targets = useMemo(() => {
    if (!selected) return [] as string[];
    try {
      return new Chess(fen).moves({ square: selected as Square, verbose: true }).map((m) => m.to as string);
    } catch {
      return [];
    }
  }, [fen, selected]);

  const squareStyles: Record<string, React.CSSProperties> = {};
  for (const [sq, c] of Object.entries(highlights)) squareStyles[sq] = { background: c };
  if (selected) squareStyles[selected] = { background: 'rgba(255,214,0,0.5)' };
  const occupied = (sq: string) => !!new Chess(fen).get(sq as Square);
  for (const t of targets)
    squareStyles[t] = {
      ...squareStyles[t],
      background: occupied(t)
        ? 'radial-gradient(circle, transparent 60%, rgba(20,85,30,0.5) 62%)'
        : 'radial-gradient(circle, rgba(20,85,30,0.5) 22%, transparent 24%)',
    };

  const tryMove = (from: string, to: string) => {
    setSelected(null);
    if (!onMove) return false;
    if (isPromotion(fen, from, to)) {
      setPromo({ from, to, fen }); // ask which piece; the pawn waits on its square
      return false;
    }
    return onMove(from, to);
  };
  const pick = (p: string | null) => {
    const m = promo;
    setPromo(null);
    if (m && p && m.fen === fen && onMove) onMove(m.from, m.to, p);
  };
  const side = new Chess(fen).turn();

  return (
    <div className="board-wrap">
      {promo && promo.fen === fen && !disabled && (
        <div className="promo" role="dialog" aria-label="Promote the pawn to">
          <b>Promote to…</b>
          <div className="promo-row">
            {PROMO.map((x) => (
              <button key={x.p} onClick={() => pick(x.p)} aria-label={x.name}>
                <span className={`promo-piece ${side}`}>{side === 'w' ? x.w : x.b}</span>
                <small>{x.name}</small>
              </button>
            ))}
          </div>
          <button className="link" onClick={() => pick(null)}>Cancel</button>
        </div>
      )}
      <Chessboard
        options={{
          id: 'main-board',
          position: fen,
          boardOrientation: orientation,
          allowDragging: !disabled,
          animationDurationInMs: 180,
          lightSquareStyle: { backgroundColor: 'var(--board-light)' },
          darkSquareStyle: { backgroundColor: 'var(--board-dark)' },
          squareStyles,
          allowDrawingArrows: false,
          arrows: arrows.map((a) => ({ startSquare: a.from, endSquare: a.to, color: a.color ?? 'rgba(255,170,0,0.85)' })),
          onPieceDrop: ({ sourceSquare, targetSquare }) => (targetSquare ? tryMove(sourceSquare, targetSquare) : false),
          onSquareClick: ({ square }) => {
            if (disabled) return;
            if (selected && targets.includes(square)) {
              tryMove(selected, square);
            } else {
              const p = new Chess(fen).get(square as Square);
              setSelected(p && p.color === new Chess(fen).turn() ? square : null);
            }
          },
        }}
      />
    </div>
  );
}
