import { useMemo, useState } from 'react';
import { CoachBubble } from '../components/CoachBubble';
import { useNav } from '../components/TabBar';
import { UNITS } from '../learn/units';
import { levelOf } from '../progress/xp';
import { insightsOf, practiceNext } from '../progress/insights';
import { themeLabel } from '../puzzles/types';
import { useLearn } from '../store/learn';
import { shownStreak, todayXp, useProgress } from '../store/progress';
import { usePuzzles } from '../store/puzzles';
import { Collection } from './Collection';
import { Settings } from './Settings';

export const unitTitle = (id: string) => UNITS.find((u) => u.id === id)?.title ?? id;

/** Spark line of the last puzzle ratings. */
function Spark({ values }: { values: number[] }) {
  if (values.length < 2) return <p className="muted">Solve a few rated puzzles to see your trend.</p>;
  const lo = Math.min(...values), hi = Math.max(...values), span = Math.max(1, hi - lo);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 300},${50 - ((v - lo) / span) * 44 - 3}`).join(' ');
  return (
    <svg viewBox="0 0 300 50" className="spark" role="img" aria-label="Puzzle rating trend">
      <polyline points={pts} fill="none" stroke="var(--green)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function usePractice() {
  const themeStats = usePuzzles((s) => s.themeStats);
  const games = useProgress((s) => s.games);
  const completed = useLearn((s) => s.completed);
  return useMemo(() => {
    const ins = insightsOf(themeStats, games);
    const firstUnfinished = UNITS.find((u) => !completed.includes(u.id))?.id ?? null;
    return { ins, firstUnfinished, practice: practiceNext(ins, completed, unitTitle, firstUnfinished) };
  }, [themeStats, games, completed]);
}

export function Profile() {
  const p = useProgress();
  const open = useNav((s) => s.open);
  const { rating, history, themeStats } = usePuzzles();
  const { ins, practice } = usePractice();
  const [view, setView] = useState<'stats' | 'collection' | 'settings'>('stats');
  const lv = levelOf(p.xp);
  const today = todayXp(p);
  const streak = shownStreak(p);
  const wins = p.games.filter((g) => g.result === 'win').length;
  const avgAcc = p.games.length ? Math.round(p.games.reduce((s, g) => s + g.accuracy, 0) / p.games.length) : null;
  const themes = Object.entries(themeStats).filter(([, s]) => s.total >= 2).sort((a, b) => b[1].total - a[1].total).slice(0, 8);

  return (
    <div className="pad">
      <h1>Profile</h1>
      <div className="seg">
        {(['stats', 'collection', 'settings'] as const).map((v) => (
          <button key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{v === 'stats' ? 'Stats' : v === 'collection' ? 'Collection' : 'Settings'}</button>
        ))}
      </div>
      <div className="card">
        <div className="row-between">
          <div><div className="muted">Level</div><div className="big">{lv.level}</div></div>
          <div className="right"><div className="muted">Total XP</div><div className="big">{p.xp}</div></div>
          <div className="right"><div className="muted">Streak</div><div className="big">🔥 {streak}</div></div>
        </div>
        <div className="bar"><i style={{ width: `${(100 * lv.into) / lv.need}%` }} /></div>
        <div className="muted small">{lv.need - lv.into} XP to level {lv.level + 1}</div>
      </div>

      <div className="card">
        <div className="row-between">
          <b>Daily goal</b>
          <span className={today >= p.goal ? 'ok' : 'muted'}>{Math.min(today, p.goal)}/{p.goal} XP {today >= p.goal ? '✓' : ''}</span>
        </div>
        <div className="bar"><i style={{ width: `${Math.min(100, (100 * today) / p.goal)}%` }} /></div>
        <div className="seg goals">
          {[20, 30, 50, 100].map((g) => (
            <button key={g} className={p.goal === g ? 'on' : ''} onClick={() => p.setGoal(g)}>{g}</button>
          ))}
        </div>
        <div className="muted small">Best streak: {p.streak.best} days</div>
      </div>

      {view === 'stats' ? (
      <>
      <h2>What to practice next</h2>
      {practice.map((x) => (
        <button key={x.label} className="cta alt practice" onClick={() => open(x.go.tab, { theme: x.go.theme, unit: x.go.unit })}>
          {x.label}
          <small>{x.why}</small>
        </button>
      ))}

      <h2>Strengths &amp; weaknesses</h2>
      <div className="two">
        <div className="card">
          <b>💪 Strengths</b>
          {ins.strengths.length ? <ul>{ins.strengths.map((t) => <li key={t}>{themeLabel(t)}</li>)}</ul> : <p className="muted small">Solve 3+ puzzles of a theme and I will tell you.</p>}
        </div>
        <div className="card">
          <b>🎯 Weaknesses</b>
          {ins.weaknesses.length ? <ul>{ins.weaknesses.map((t) => <li key={t}>{themeLabel(t)}</li>)}</ul> : <p className="muted small">Nothing stands out yet. Good!</p>}
        </div>
      </div>

      <h2>Puzzles</h2>
      <div className="card">
        <div className="row-between"><span>Rating</span><b>{rating.rating}</b></div>
        <Spark values={history} />
        {themes.map(([t, s]) => (
          <div key={t} className="meter">
            <span>{themeLabel(t)}</span>
            <div className="bar slim"><i style={{ width: `${(100 * s.ok) / s.total}%` }} /></div>
            <span className="muted small">{Math.round((100 * s.ok) / s.total)}% · {s.total}</span>
          </div>
        ))}
      </div>

      <h2>Games</h2>
      <div className="card">
        {p.games.length ? (
          <>
            <div className="row-between"><span>Played / won</span><b>{p.games.length} / {wins}</b></div>
            <div className="row-between"><span>Average accuracy</span><b>{avgAcc}%</b></div>
            <h3>Mistakes per game phase</h3>
            {ins.phases.map((ph) => (
              <div key={ph.phase} className="meter">
                <span>{ph.label}</span>
                <div className="bar slim bad"><i style={{ width: `${ph.moves ? (100 * ph.bad) / ph.moves : 0}%` }} /></div>
                <span className="muted small">{ph.moves ? `${Math.round((100 * ph.bad) / ph.moves)}%` : '–'}</span>
              </div>
            ))}
            <h3>Most common errors</h3>
            {ins.errors.length ? <ul>{ins.errors.slice(0, 4).map((e) => <li key={e.tag}>{e.label} <span className="muted">×{e.n}</span></li>)}</ul> : <p className="muted small">No mistakes recorded. Wow.</p>}
          </>
        ) : (
          <CoachBubble>Finish a game and I will review it. Your stats will appear here.</CoachBubble>
        )}
      </div>

      </>
      ) : view === 'collection' ? (
        <Collection onSettings={() => setView('settings')} />
      ) : (
        <Settings />
      )}
    </div>
  );
}
