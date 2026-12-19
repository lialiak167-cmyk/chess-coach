import { useEffect, useState } from 'react';
import { CoachBubble } from '../components/CoachBubble';
import { LessonPlayer } from '../components/LessonPlayer';
import { PuzzleSolver, type PuzzleResult } from '../components/PuzzleSolver';
import { UNITS, type Unit } from '../learn/units';
import { XP } from '../progress/xp';
import { dailyPuzzle, loadPuzzles, pickNear, todayKey } from '../puzzles/data';
import type { Puzzle } from '../puzzles/types';
import { useLearn } from '../store/learn';
import { useProgress } from '../store/progress';
import { usePuzzles } from '../store/puzzles';

const COUNT = 5;

/** "I have 2 minutes": the daily puzzle (if not done) + rated puzzles to make 5, then one mini-lesson step. */
function buildQueue(all: Puzzle[]): { queue: Puzzle[]; dailyId: string | null } {
  const ps = usePuzzles.getState();
  const used = new Set(ps.solved);
  const q: Puzzle[] = [];
  const daily = ps.daily?.day === todayKey() ? null : dailyPuzzle(all);
  if (daily) {
    q.push(daily);
    used.add(daily.id);
  }
  while (q.length < COUNT) {
    const p = pickNear(all, ps.rating.rating, used);
    if (!p) break;
    q.push(p);
    used.add(p.id);
  }
  return { queue: q, dailyId: daily?.id ?? null };
}

/** First move step of the next unfinished unit, wrapped as a one-step unit. */
function miniLesson(): Unit | null {
  const done = useLearn.getState().completed;
  const unit = UNITS.find((u) => !done.includes(u.id)) ?? UNITS[Math.floor(Math.random() * UNITS.length)];
  const step = unit.steps.find((s) => s.kind === 'move') ?? unit.steps[0];
  return { ...unit, steps: [step] };
}

export function Quick({ onExit }: { onExit: () => void }) {
  const [built, setBuilt] = useState<{ queue: Puzzle[]; dailyId: string | null } | null>(null);
  const [lesson] = useState(miniLesson);
  const [i, setI] = useState(0);
  const [solved, setSolved] = useState(0);
  const [xp0] = useState(() => useProgress.getState().xp);
  const [error, setError] = useState(false);

  useEffect(() => {
    loadPuzzles().then((all) => setBuilt(buildQueue(all))).catch(() => setError(true));
  }, []);

  if (error) return <div className="pad"><CoachBubble tone="bad">I could not load the puzzles. Check your connection once and reopen the app.</CoachBubble><button className="cta alt" onClick={onExit}>Back</button></div>;
  if (!built) return <div className="pad"><p className="muted">Getting your 2-minute workout ready…</p></div>;

  const { queue, dailyId } = built;
  const total = queue.length + (lesson ? 1 : 0);
  const header = (
    <div className="lesson-top">
      <button className="link" onClick={onExit} aria-label="Leave quick mode">✕</button>
      <div className="dots">{Array.from({ length: total }, (_, k) => <span key={k} className={k < i ? 'done' : k === i ? 'now' : ''} />)}</div>
      <span className="muted">{Math.min(i + 1, total)}/{total}</span>
    </div>
  );

  if (i < queue.length) {
    const puzzle = queue[i];
    const onDone = (r: PuzzleResult) => {
      const ps = usePuzzles.getState();
      const wasDaily = puzzle.id === dailyId;
      ps.record({ id: puzzle.id, rating: puzzle.rating, themes: puzzle.themes, score: r.score, rated: !wasDaily });
      if (wasDaily) {
        if (r.score >= 0.5) useProgress.getState().award(XP.daily, 'Daily puzzle');
        ps.setDaily(todayKey(), r.score >= 0.5);
      }
      if (r.score >= 0.5) setSolved((n) => n + 1);
    };
    return (
      <div className="pad tight">
        {header}
        <PuzzleSolver key={puzzle.id} puzzle={puzzle} onDone={onDone} onNext={() => setI(i + 1)} nextLabel={i + 1 < total ? 'Next' : 'Finish'} />
      </div>
    );
  }

  if (lesson && i === queue.length)
    return (
      <div className="pad tight">
        {header}
        <LessonPlayer
          key="mini"
          unit={lesson}
          onExit={onExit}
          finishLabel="Finish"
          onFinish={() => {
            useProgress.getState().award(XP.lessonStep, 'Mini-lesson');
            setI(i + 1);
          }}
        />
      </div>
    );

  const gained = useProgress.getState().xp - xp0;
  return (
    <div className="pad">
      <h1>Nice work!</h1>
      <CoachBubble tone="good" mood="proud">You solved {solved} of {queue.length} puzzles and learned one idea. You earned {gained} XP.</CoachBubble>
      <button className="cta" onClick={onExit}>Done</button>
    </div>
  );
}
