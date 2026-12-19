import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CoachBubble } from '../components/CoachBubble';
import { PuzzleSolver, type PuzzleResult } from '../components/PuzzleSolver';
import { dailyPuzzle, loadPuzzles, pickNear, themeCounts, todayKey } from '../puzzles/data';
import { themeLabel, type Puzzle } from '../puzzles/types';
import { usePuzzles } from '../store/puzzles';
import { useProgress } from '../store/progress';
import { useNav } from '../components/TabBar';
import { XP } from '../progress/xp';

type Mode = { kind: 'menu' } | { kind: 'themes' } | { kind: 'daily' } | { kind: 'rated' } | { kind: 'theme'; theme: string } | { kind: 'rush' };

export function Puzzles() {
  const [all, setAll] = useState<Puzzle[] | null>(null);
  const [error, setError] = useState(false);
  const [mode, setMode] = useState<Mode>(() => {
    const theme = useNav.getState().puzzleTheme;
    if (theme) useNav.setState({ puzzleTheme: null });
    return theme ? { kind: 'theme', theme } : { kind: 'menu' };
  });

  useEffect(() => {
    loadPuzzles().then(setAll).catch(() => setError(true));
  }, []);

  if (error)
    return (
      <div className="pad">
        <h1>Puzzles</h1>
        <CoachBubble tone="bad">I could not load the puzzle file. Check your connection once and reopen the app.</CoachBubble>
      </div>
    );
  if (!all)
    return (
      <div className="pad">
        <h1>Puzzles</h1>
        <p className="muted">Loading puzzles…</p>
      </div>
    );
  const back = () => setMode({ kind: 'menu' });
  switch (mode.kind) {
    case 'menu':
      return <Menu all={all} go={setMode} />;
    case 'themes':
      return <Themes all={all} go={setMode} back={back} />;
    case 'rush':
      return <Rush all={all} back={back} />;
    default:
      return <Trainer key={mode.kind + ('theme' in mode ? mode.theme : '')} all={all} mode={mode} back={back} />;
  }
}

function Menu({ all, go }: { all: Puzzle[]; go: (m: Mode) => void }) {
  const { rating, history, daily, rushBest, solved } = usePuzzles();
  const today = todayKey();
  const dailyDone = daily?.day === today;
  const trend = history.length > 1 ? history[history.length - 1] - history[0] : 0;
  return (
    <div className="pad">
      <h1>Puzzles</h1>
      <div className="card ratingcard">
        <div>
          <div className="muted">Your puzzle rating</div>
          <div className="big">{rating.rating}</div>
        </div>
        <div className="right muted">
          {history.length > 1 && <div>{trend >= 0 ? '▲' : '▼'} {Math.abs(trend)} recently</div>}
          <div>{solved.length} solved · {all.length} in the library</div>
        </div>
      </div>
      <CoachBubble>Look for checks, captures and threats. Stuck? Use the Hint — it has three steps.</CoachBubble>
      <button className="cta" onClick={() => go({ kind: 'daily' })}>
        📅 Daily puzzle {dailyDone ? (daily?.ok ? '✓' : '(done)') : ''}
      </button>
      <button className="cta" onClick={() => go({ kind: 'rated' })}>Rated puzzles</button>
      <button className="cta alt" onClick={() => go({ kind: 'themes' })}>By theme</button>
      <button className="cta alt" onClick={() => go({ kind: 'rush' })}>⚡ Puzzle Rush (3 min){rushBest ? ` · best ${rushBest}` : ''}</button>
    </div>
  );
}

function Themes({ all, go, back }: { all: Puzzle[]; go: (m: Mode) => void; back: () => void }) {
  const stats = usePuzzles((s) => s.themeStats);
  const themes = useMemo(() => themeCounts(all), [all]);
  return (
    <div className="pad">
      <button className="link" onClick={back}>‹ Puzzles</button>
      <h1>By theme</h1>
      <div className="themes">
        {themes.map(([t, n]) => {
          const st = stats[t];
          return (
            <button key={t} className="theme" onClick={() => go({ kind: 'theme', theme: t })}>
              <b>{themeLabel(t)}</b>
              <span>{n} puzzles{st ? ` · ${Math.round((100 * st.ok) / st.total)}% solved` : ''}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Daily / rated / by-theme: one puzzle after another with feedback. */
function Trainer({ all, mode, back }: { all: Puzzle[]; mode: Exclude<Mode, { kind: 'menu' | 'themes' | 'rush' }>; back: () => void }) {
  const st = usePuzzles();
  const theme = mode.kind === 'theme' ? mode.theme : undefined;
  const choose = useCallback(() => {
    if (mode.kind === 'daily') return dailyPuzzle(all);
    return pickNear(all, usePuzzles.getState().rating.rating, new Set(usePuzzles.getState().solved), theme);
  }, [all, mode.kind, theme]);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(() => choose());
  const [last, setLast] = useState<{ delta: number; score: number } | null>(null);
  const before = useRef(st.rating.rating);

  const onDone = (r: PuzzleResult) => {
    if (!puzzle) return;
    const rated = mode.kind === 'rated';
    before.current = usePuzzles.getState().rating.rating;
    st.record({ id: puzzle.id, rating: puzzle.rating, themes: puzzle.themes, score: r.score, rated });
    if (mode.kind === 'daily') {
      if (st.daily?.day !== todayKey() && r.score >= 0.5) useProgress.getState().award(XP.daily, 'Daily puzzle');
      st.setDaily(todayKey(), r.score >= 0.5);
    }
    setLast({ delta: usePuzzles.getState().rating.rating - before.current, score: r.score });
  };
  const next = () => {
    setLast(null);
    setPuzzle(mode.kind === 'daily' ? null : choose());
    if (mode.kind === 'daily') back();
  };

  const title = mode.kind === 'daily' ? 'Daily puzzle' : mode.kind === 'rated' ? 'Rated puzzles' : themeLabel(mode.theme);
  return (
    <div className="pad tight">
      <div className="game-top">
        <button className="link" onClick={back}>‹ Puzzles</button>
        <span>{title}{mode.kind === 'rated' ? ` · ${st.rating.rating}` : ''}</span>
      </div>
      {puzzle ? (
        <>
          <PuzzleSolver key={puzzle.id} puzzle={puzzle} onDone={onDone} onNext={next} nextLabel={mode.kind === 'daily' ? 'Done' : 'Next puzzle'} />
          {last && mode.kind === 'rated' && (
            <p className={`delta ${last.delta >= 0 ? 'up' : 'down'}`}>
              {last.delta >= 0 ? '+' : ''}{last.delta} rating{last.score === 0.5 ? ' (hints used)' : ''}
            </p>
          )}
        </>
      ) : (
        <CoachBubble>No puzzles available for this choice yet.</CoachBubble>
      )}
    </div>
  );
}

const RUSH_MS = 3 * 60 * 1000;
const MAX_STRIKES = 3;

function Rush({ all, back }: { all: Puzzle[]; back: () => void }) {
  const best = usePuzzles((s) => s.rushBest);
  const [phase, setPhase] = useState<'ready' | 'run' | 'over'>('ready');
  const [score, setScore] = useState(0);
  const [strikes, setStrikes] = useState(0);
  const [left, setLeft] = useState(RUSH_MS);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const used = useRef(new Set<string>());
  const scoreRef = useRef(0);
  const strikesRef = useRef(0);

  const nextPuzzle = useCallback(() => {
    // gets harder as the score grows: 400, 460, 520, …
    const p = pickNear(all, 400 + 60 * scoreRef.current, used.current);
    if (p) used.current.add(p.id);
    setPuzzle(p);
  }, [all]);

  const end = useCallback(() => {
    setPhase('over');
    usePuzzles.getState().setRushBest(scoreRef.current);
  }, []);

  const start = () => {
    used.current = new Set();
    scoreRef.current = 0;
    strikesRef.current = 0;
    setScore(0);
    setStrikes(0);
    setLeft(RUSH_MS);
    nextPuzzle();
    setPhase('run');
  };

  useEffect(() => {
    if (phase !== 'run') return;
    const t0 = Date.now();
    const id = window.setInterval(() => {
      const l = RUSH_MS - (Date.now() - t0);
      setLeft(Math.max(0, l));
      if (l <= 0) {
        window.clearInterval(id);
        end();
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [phase, end]);

  const onDone = (r: PuzzleResult) => {
    if (r.failed) {
      strikesRef.current += 1;
      setStrikes(strikesRef.current);
      if (strikesRef.current >= MAX_STRIKES) return end();
    } else {
      scoreRef.current += 1;
      setScore(scoreRef.current);
    }
    window.setTimeout(nextPuzzle, 350);
  };

  const mm = Math.floor(left / 60000);
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');

  if (phase === 'ready')
    return (
      <div className="pad">
        <button className="link" onClick={back}>‹ Puzzles</button>
        <h1>⚡ Puzzle Rush</h1>
        <CoachBubble>Solve as many puzzles as you can in 3 minutes. Three wrong moves and it is over. No hints here — go fast but look first!</CoachBubble>
        {best > 0 && <p className="muted">Your best: {best}</p>}
        <button className="cta" onClick={start}>Start</button>
      </div>
    );
  if (phase === 'over')
    return (
      <div className="pad">
        <h1>Time!</h1>
        <div className="card ratingcard">
          <div><div className="muted">Score</div><div className="big">{score}</div></div>
          <div className="right muted">Best: {Math.max(best, score)}{score >= best && score > 0 ? ' 🏆 new!' : ''}</div>
        </div>
        <button className="cta" onClick={start}>Play again</button>
        <button className="cta alt" onClick={back}>Back to puzzles</button>
      </div>
    );
  return (
    <div className="pad tight">
      <div className="rush-top">
        <b>{mm}:{ss}</b>
        <span>Score {score}</span>
        <span>{'❌'.repeat(strikes)}{'▫️'.repeat(MAX_STRIKES - strikes)}</span>
      </div>
      {puzzle ? <PuzzleSolver key={puzzle.id} puzzle={puzzle} rush onDone={onDone} /> : <CoachBubble>You solved every puzzle I have!</CoachBubble>}
      <button className="link" onClick={end}>End run</button>
    </div>
  );
}
