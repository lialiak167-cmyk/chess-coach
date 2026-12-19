import { useEffect, useState } from 'react';
import { Board } from './Board';
import { CoachBubble } from './CoachBubble';
import { coachProvider as coach } from '../coach/ruleBased';
import { VERDICT_LABEL } from '../coach/classify';
import type { Verdict } from '../coach/types';
import { dayKey } from '../progress/xp';
import { ERROR_LABEL, accuracyOf, type GameRec, type MoveReview } from '../review/review';
import { reviewGame } from '../review/run';
import { useProgress } from '../store/progress';

export type Result = 'win' | 'loss' | 'draw' | 'resigned';
const ORDER: Verdict[] = ['best', 'good', 'inaccuracy', 'mistake', 'blunder'];
const resultText = (r: Result) => (r === 'win' ? 'You won! 🎉' : r === 'loss' ? 'You lost this one.' : r === 'draw' ? 'Draw.' : 'You resigned.');

/** Runs automatically when a game ends: accuracy, key mistakes with the better move, and it saves stats + XP. */
export function GameReview({ recs, finalFen, color, result, elo }: { recs: GameRec[]; finalFen: string; color: 'w' | 'b'; result: Result; elo: number }) {
  const [prog, setProg] = useState<[number, number]>([0, 1]);
  const [moves, setMoves] = useState<MoveReview[] | null>(null);
  const [texts, setTexts] = useState<string[]>([]);

  useEffect(() => {
    let dead = false;
    void (async () => {
      try {
        const m = await reviewGame(recs, finalFen, (a, b) => !dead && setProg([a, b]), () => dead);
        if (dead) return;
        const key = m.filter((x) => x.verdict !== 'best' && x.verdict !== 'good').sort((a, b) => b.drop - a.drop).slice(0, 4);
        const t = await Promise.all(key.map((x) => coach.critique({ fenBefore: x.fenBefore, moveUci: x.uci, bestLine: x.best, afterLine: x.after, verdict: x.verdict })));
        if (dead) return;
        setTexts(t);
        setMoves(m);
        if (m.length) {
          const accuracy = accuracyOf(m);
          useProgress.getState().onGame({
            id: `${Date.now()}`,
            day: dayKey(),
            color,
            elo,
            result,
            accuracy,
            moves: m.map((x) => ({ phase: x.phase, bad: x.verdict === 'inaccuracy' || x.verdict === 'mistake' || x.verdict === 'blunder', tag: x.tag })),
          });
        }
      } catch {
        /* cancelled: a takeback or a new game started */
      }
    })();
    return () => {
      dead = true;
    };
    // runs once per finished game (the component is remounted for the next one)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!moves)
    return (
      <div className="review">
        <h2>Game Review</h2>
        <CoachBubble>{resultText(result)} Let me look at your moves… {prog[0]}/{prog[1]}</CoachBubble>
        <div className="bar"><i style={{ width: `${(100 * prog[0]) / prog[1]}%` }} /></div>
      </div>
    );
  if (!moves.length)
    return (
      <div className="review">
        <h2>Game Review</h2>
        <CoachBubble>{resultText(result)} Play a few moves next time and I will review them.</CoachBubble>
      </div>
    );

  const acc = accuracyOf(moves);
  const counts = Object.fromEntries(ORDER.map((v) => [v, moves.filter((m) => m.verdict === v).length])) as Record<Verdict, number>;
  const key = moves.filter((x) => x.verdict !== 'best' && x.verdict !== 'good').sort((a, b) => b.drop - a.drop).slice(0, 4);
  const orient = color === 'w' ? 'white' : 'black';
  return (
    <div className="review">
      <h2>Game Review</h2>
      <CoachBubble tone={acc >= 80 ? 'good' : acc >= 60 ? 'info' : 'warn'}>
        <b className="bt">{resultText(result)} Accuracy {acc}%</b>
        <p>{key.length ? 'Here are the moments that mattered most. Study the better move!' : 'No real mistakes. Excellent game!'}</p>
      </CoachBubble>
      <div className="chips">
        {ORDER.map((v) => (
          <span key={v} className={`chip ${v}`}>{VERDICT_LABEL[v]} <b>{counts[v]}</b></span>
        ))}
      </div>
      {key.map((m, i) => (
        <div key={m.ply} className="card keymove">
          <div className="muted">Move {Math.ceil(m.ply / 2)} · {VERDICT_LABEL[m.verdict]}{m.tag ? ` · ${ERROR_LABEL[m.tag]}` : ''}</div>
          <p>You played <b>{m.san}</b>. Better was <b>{m.bestSan}</b>.</p>
          <div className="mini-board">
            <Board
              fen={m.fenBefore}
              orientation={orient}
              disabled
              highlights={{ [m.uci.slice(2, 4)]: 'rgba(224,82,74,0.55)' }}
              arrows={[{ from: m.bestUci.slice(0, 2), to: m.bestUci.slice(2, 4) }]}
            />
          </div>
          <p>{texts[i]}</p>
        </div>
      ))}
    </div>
  );
}
