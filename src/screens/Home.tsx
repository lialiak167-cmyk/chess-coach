import { useState } from 'react';
import { CoachBubble } from '../components/CoachBubble';
import { Hero } from '../components/Hero';
import { useNav } from '../components/TabBar';
import { levelOf } from '../progress/xp';
import { suggest } from '../progress/insights';
import { todayKey } from '../puzzles/data';
import { shownStreak, todayXp, useProgress } from '../store/progress';
import { usePuzzles } from '../store/puzzles';
import { useLearn } from '../store/learn';
import { Quick } from './Quick';
import { unitTitle, usePractice } from './Profile';

export function Home() {
  const open = useNav((s) => s.open);
  const [quick, setQuick] = useState(false);
  const p = useProgress();
  const daily = usePuzzles((s) => s.daily);
  const unitsDone = useLearn((s) => s.completed.length);
  const { practice, firstUnfinished } = usePractice();
  if (quick) return <Quick onExit={() => setQuick(false)} />;

  const lv = levelOf(p.xp);
  const today = todayXp(p);
  const next = suggest({ dailyDone: daily?.day === todayKey(), gamesPlayed: p.games.length, practice, firstUnfinished, unitTitle, unitsDone });
  return (
    <div className="pad">
      <Hero />
      <div className="card">
        <div className="row-between">
          <span><b>Level {lv.level}</b> · <span className="xp">{p.xp} XP</span></span>
          <span>🔥 {shownStreak(p)} day{shownStreak(p) === 1 ? '' : 's'}</span>
        </div>
        <div className="bar"><i style={{ width: `${Math.min(100, (100 * today) / p.goal)}%` }} /></div>
        <div className="muted small">Daily goal: {Math.min(today, p.goal)}/{p.goal} XP {today >= p.goal ? '✓ done!' : ''}</div>
      </div>
      <button className="cta" onClick={() => setQuick(true)}>⏱ I have 2 minutes</button>
      <CoachBubble>
        <b className="bt">Best next step: {next.title}</b>
        <p>{next.sub}</p>
      </CoachBubble>
      <button className="cta alt" onClick={() => open(next.go.tab, { theme: next.go.theme, unit: next.go.unit })}>Go: {next.title}</button>
      <h2>Or pick something</h2>
      <button className="cta alt" onClick={() => open('learn')}>Continue learning</button>
      <button className="cta alt" onClick={() => open('puzzles')}>Solve puzzles</button>
      <button className="cta alt" onClick={() => open('play')}>Play a bot</button>
      <button className="cta alt" onClick={() => open('watch')}>Watch openings &amp; classic games</button>
    </div>
  );
}
