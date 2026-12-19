import { create, type StoreApi, type UseBoundStore } from 'zustand';
import { set } from 'idb-keyval';
import { hydrate } from './hydrate';
import { useCelebrate } from './celebrate';
import { play } from '../sound/sfx';
import { BADGES, levelOf, NO_COUNTERS, XP, bumpStreak, dayKey, liveStreak, newBadges, puzzleXp, type Counters, type Streak } from '../progress/xp';
import type { GameSummary } from '../progress/insights';

interface ProgressState {
  loaded: boolean;
  xp: number;
  streak: Streak;
  goal: number; // XP per day
  days: Record<string, number>; // XP earned per day (last 60 days)
  badges: string[];
  counters: Counters;
  games: GameSummary[]; // last 30
  toast: string | null;
  award: (xp: number, why: string) => void;
  onPuzzle: (p: { score: number; rated: boolean; rating: number }) => void;
  onLesson: () => void;
  onDrill: () => void;
  onRush: (n: number) => void;
  onGame: (g: GameSummary) => void;
  setGoal: (n: number) => void;
  clearToast: () => void;
}
const KEY = 'progress-v1';
const PERSIST = ['xp', 'streak', 'goal', 'days', 'badges', 'counters', 'games'] as const;

let timer: ReturnType<typeof setTimeout> | undefined;

export const useProgress: UseBoundStore<StoreApi<ProgressState>> = create<ProgressState>((setState, getState) => {
  const save = () => {
    const s = getState();
    void set(KEY, Object.fromEntries(PERSIST.map((k) => [k, s[k]])));
  };
  const say = (toast: string) => {
    setState({ toast });
    clearTimeout(timer);
    timer = setTimeout(() => setState({ toast: null }), 3000);
  };
  /** Apply a counter change, award XP, update the streak and hand out new badges. */
  // every action waits for the saved state (it reads counters from it), then applies the change
  const apply = (patch: Partial<Counters>, xp: number, why: string): void => {
    const s = getState();
    const today = dayKey();
    const streak = xp > 0 || Object.keys(patch).length ? bumpStreak(s.streak, today) : s.streak;
    const nextXp = s.xp + xp;
    const days = { ...s.days, [today]: (s.days[today] ?? 0) + xp };
    for (const k of Object.keys(days).sort().slice(0, -60)) delete days[k];
    const counters: Counters = { ...s.counters, ...patch, xp: nextXp, bestStreak: Math.max(s.counters.bestStreak, streak.best) };
    const fresh = newBadges(counters, s.badges);
    setState({ xp: nextXp, streak, days, counters, badges: [...s.badges, ...fresh.map((b) => b.id)] });
    save();
    if (s.loaded) {
      const lv = levelOf(nextXp).level;
      if (lv > levelOf(s.xp).level) useCelebrate.getState().show({ kind: 'level', level: lv });
      if (streak.count > liveStreak(s.streak, today) && streak.last === today) useCelebrate.getState().flameUp(streak.count);
      if (fresh.length) play('star');
    }
    const msg = [xp > 0 ? `+${xp} XP${why ? ` · ${why}` : ''}` : '', ...fresh.map((b) => `${b.icon} Badge: ${b.title}`)].filter(Boolean).join('  ');
    if (msg) say(msg);
  };

  return {
    loaded: false,
    xp: 0,
    streak: { count: 0, best: 0, last: '' },
    goal: 30,
    days: {},
    badges: [],
    counters: NO_COUNTERS,
    games: [],
    toast: null,
    award: (xp, why) => gate.after(() => apply({}, xp, why)),
    onPuzzle: ({ score, rated, rating }) => gate.after(() => {
      const c = getState().counters;
      apply({ puzzles: c.puzzles + (score >= 0.5 ? 1 : 0), rating: rated ? Math.max(c.rating, rating) : c.rating }, puzzleXp(score, rated), score >= 1 ? 'Puzzle' : score >= 0.5 ? 'Puzzle (with hints)' : '');
    }),
    onLesson: () => gate.after(() => apply({ lessons: getState().counters.lessons + 1 }, XP.unit, 'Unit finished')),
    onDrill: () => gate.after(() => apply({ drills: getState().counters.drills + 1 }, XP.drill, 'Opening line')),
    onRush: (n) => gate.after(() => {
      if (n > getState().counters.rushBest) apply({ rushBest: n }, 0, '');
    }),
    onGame: (g) => gate.after(() => {
      const c = getState().counters;
      const xp = XP.game + (g.result === 'win' ? XP.win : g.result === 'draw' ? XP.draw : 0) + Math.round(g.accuracy / 10);
      setState({ games: [...getState().games, g].slice(-30) });
      apply({ games: c.games + 1, wins: c.wins + (g.result === 'win' ? 1 : 0), bestAccuracy: Math.max(c.bestAccuracy, g.accuracy) }, xp, 'Game');
    }),
    setGoal: (goal) => gate.after(() => {
      setState({ goal });
      save();
    }),
    clearToast: () => setState({ toast: null }),
  };
});

export const todayXp = (s: { days: Record<string, number> }) => s.days[dayKey()] ?? 0;
export const shownStreak = (s: { streak: Streak }) => liveStreak(s.streak, dayKey());
export { BADGES };

const gate: { ready: Promise<void>; after: (fn: () => void) => void } = hydrate<ProgressState>(useProgress, KEY, (saved) => ({ ...(saved ?? {}), counters: { ...NO_COUNTERS, ...(saved?.counters ?? {}) } }));
