import { useEffect, useMemo, useState } from 'react';
import { Board } from './Board';
import { CoachBubble } from './CoachBubble';
import { buildPlies, explainPly, START_FEN } from '../watch/play';
import type { WatchItem } from '../watch';

/** Step-through replay with ◀ ▶ and a "?" that explains the move on the board. */
export function ReplayViewer({ item, onExit }: { item: WatchItem; onExit: () => void }) {
  const plies = useMemo(() => buildPlies(item.moves), [item]);
  const [i, setI] = useState(0); // number of plies played
  const [asked, setAsked] = useState(false);
  const [auto, setAuto] = useState(false);
  const [flip, setFlip] = useState(false);
  const cur = i > 0 ? plies[i - 1] : null;
  const orientation = (item.pov ?? 'white') === 'white' ? (flip ? 'black' : 'white') : flip ? 'white' : 'black';

  const go = (n: number) => {
    setI(Math.max(0, Math.min(plies.length, n)));
    setAsked(false);
  };

  useEffect(() => {
    if (!auto) return;
    if (i >= plies.length) {
      setAuto(false);
      return;
    }
    const t = window.setTimeout(() => go(i + 1), 1400);
    return () => window.clearTimeout(t);
  }, [auto, i, plies.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const highlights: Record<string, string> = {};
  if (cur) {
    highlights[cur.from] = 'rgba(255,255,0,0.3)';
    highlights[cur.to] = 'rgba(255,255,0,0.4)';
  }
  const label = (k: number) => `${Math.floor(k / 2) + 1}${k % 2 === 0 ? '.' : '...'} ${plies[k].san}`;

  return (
    <div className="lesson">
      <div className="lesson-top">
        <button className="link" onClick={onExit} aria-label="Back">✕</button>
        <b className="grow">{item.title}</b>
        <button className="link" onClick={() => setFlip(!flip)} aria-label="Flip board">⇅</button>
      </div>
      <Board fen={cur ? cur.fenAfter : START_FEN} orientation={orientation} disabled highlights={highlights} />
      <CoachBubble mood={cur && asked ? 'thinking' : 'happy'}>
        {!cur && <p>{item.blurb}</p>}
        {cur && !asked && <p><b>{label(i - 1)}</b>. Tap <b>?</b> to find out what this move means.</p>}
        {cur && asked && (
          <>
            <b className="bt">{label(i - 1)}</b>
            <p>{cur.note ?? explainPly(cur)}</p>
          </>
        )}
        {cur && i === plies.length && item.mate && <p>🏁 That is checkmate.</p>}
      </CoachBubble>
      <div className="actions">
        <button onClick={() => go(0)} disabled={i === 0} aria-label="Start">⏮</button>
        <button onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous move">◀</button>
        <button className="primary" onClick={() => setAsked(true)} disabled={!cur} aria-label="Explain this move">?</button>
        <button onClick={() => go(i + 1)} disabled={i >= plies.length} aria-label="Next move">▶</button>
        <button onClick={() => go(plies.length)} disabled={i >= plies.length} aria-label="End">⏭</button>
      </div>
      <div className="actions">
        <button onClick={() => setAuto(!auto)} disabled={i >= plies.length && !auto}>{auto ? '⏸ Pause' : '⏯ Auto-play'}</button>
      </div>
      <div className="movelist">
        {plies.map((p, k) => (
          <button key={k} className={k === i - 1 ? 'on' : ''} onClick={() => go(k + 1)}>
            {k % 2 === 0 && <small>{k / 2 + 1}.</small>}
            {p.san}
          </button>
        ))}
      </div>
    </div>
  );
}
