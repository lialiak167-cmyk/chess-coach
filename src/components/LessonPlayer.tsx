import { useMemo, useRef, useState } from 'react';
import { Board } from './Board';
import { CoachBubble } from './CoachBubble';
import { PuzzleSolver } from './PuzzleSolver';
import type { InfoStep, MoveStep, Unit } from '../learn/units';
import { starsFor } from '../progress/xp';
import type { Puzzle } from '../puzzles/types';

const toPuzzle = (unitId: string, i: number, s: MoveStep): Puzzle => ({ id: `${unitId}-${i}`, fen: s.fen, last: '', solution: s.line, rating: 0, themes: [] });

/** Walks through a unit: explain → show on board → player makes the move → feedback. */
export function LessonPlayer({ unit, onExit, onFinish, finishLabel = 'Finish unit 🎉' }: { unit: Unit; onExit: () => void; onFinish: (stars: 1 | 2 | 3) => void; finishLabel?: string }) {
  const [i, setI] = useState(0);
  const step = unit.steps[i];
  const last = i === unit.steps.length - 1;
  const scores = useRef<Record<number, number>>({}); // move-step score: 1 clean, 0.5 hints, 0 mistakes
  const next = () => (last ? onFinish(starsFor(Object.values(scores.current))) : setI(i + 1));

  return (
    <div className="lesson">
      <div className="lesson-top">
        <button className="link" onClick={onExit} aria-label="Leave lesson">✕</button>
        <div className="dots">
          {unit.steps.map((_, k) => (
            <span key={k} className={k < i ? 'done' : k === i ? 'now' : ''} />
          ))}
        </div>
        <span className="muted">{i + 1}/{unit.steps.length}</span>
      </div>
      {step.kind === 'info' ? (
        <Info key={i} step={step} onNext={next} last={last} finishLabel={finishLabel} />
      ) : (
        <PuzzleSolver
          key={i}
          puzzle={toPuzzle(unit.id, i, step)}
          lesson={{ prompt: step.prompt, why: step.why, miss: step.miss }}
          onDone={(r) => {
            scores.current[i] = r.score;
          }}
          onNext={next}
          nextLabel={last ? finishLabel : 'Continue'}
        />
      )}
    </div>
  );
}

function Info({ step, onNext, last, finishLabel }: { step: InfoStep; onNext: () => void; last: boolean; finishLabel: string }) {
  const highlights = useMemo(() => Object.fromEntries((step.squares ?? []).map((s) => [s, 'rgba(255,170,0,0.5)'])), [step]);
  const arrows = (step.arrows ?? []).map(([from, to]) => ({ from, to }));
  return (
    <div>
      <h2 className="lesson-title">{step.title}</h2>
      {step.fen && <Board fen={step.fen} disabled highlights={highlights} arrows={arrows} />}
      <CoachBubble>{step.text.map((t, k) => <p key={k}>{t}</p>)}</CoachBubble>
      {step.rule && (
        <div className="rule">
          <b>🧠 Thinking rule</b>
          <span>{step.rule}</span>
        </div>
      )}
      <div className="actions">
        <button className="primary" onClick={onNext}>{last ? finishLabel : 'Got it'}</button>
      </div>
    </div>
  );
}
