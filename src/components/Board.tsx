import { useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';

export interface BoardProps {
  fen: string;
  orientation?: 'white' | 'black';
  /** Return true if the move was accepted. */
  onMove?: (from: string, to: string) => boolean;
  disabled?: boolean;
  highlights?: Record<string, string>; // square -> css colour
  arrows?: { from: string; to: string; color?: string }[];
}

/** Board with drag AND tap-to-move (tap a piece, tap a green dot). */
export function Board({ fen, orientation = 'white', onMove, disabled, highlights = {}, arrows = [] }: BoardProps) {
  const [selected, setSelected] = useState<string | null>(null);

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
    return onMove ? onMove(from, to) : false;
  };

  return (
    <div className="board-wrap">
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
