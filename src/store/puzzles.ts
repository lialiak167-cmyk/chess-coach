import { create } from 'zustand';
import { set } from 'idb-keyval';
import { hydrate } from './hydrate';
import { useProgress } from './progress';
import { START, updateRating, type Rating } from '../puzzles/rating';

interface Stat { ok: number; total: number }
interface PuzzleState {
  loaded: boolean;
  rating: Rating;
  history: number[]; // rating after each rated puzzle (last 60)
  solved: string[]; // ids of puzzles solved cleanly (never repeated while others remain)
  themeStats: Record<string, Stat>;
  daily: { day: string; ok: boolean } | null;
  rushBest: number;
  /** score: 1 clean, 0.5 with hints, 0 failed. `rated` puzzles move the rating. */
  record: (p: { id: string; rating: number; themes: string[]; score: number; rated: boolean }) => void;
  setDaily: (day: string, ok: boolean) => void;
  setRushBest: (n: number) => void;
}
const KEY = 'puzzles-v1';

const persist = (s: PuzzleState) => {
  const { loaded: _l, record: _r, setDaily: _d, setRushBest: _b, ...rest } = s;
  void set(KEY, rest);
};

export const usePuzzles = create<PuzzleState>((setState, getState) => ({
  loaded: false,
  rating: START,
  history: [],
  solved: [],
  themeStats: {},
  daily: null,
  rushBest: 0,
  record: ({ id, rating, themes, score, rated }) => gate.after(() => {
    const s = getState();
    const themeStats = { ...s.themeStats };
    for (const t of themes) {
      const cur = themeStats[t] ?? { ok: 0, total: 0 };
      themeStats[t] = { ok: cur.ok + (score >= 1 ? 1 : 0), total: cur.total + 1 };
    }
    const next: Partial<PuzzleState> = { themeStats, solved: score >= 0.5 && !s.solved.includes(id) ? [...s.solved, id] : s.solved };
    if (rated) {
      const r = updateRating(s.rating, rating, score);
      next.rating = r;
      next.history = [...s.history, r.rating].slice(-60);
    }
    setState(next);
    persist(getState());
    useProgress.getState().onPuzzle({ score, rated, rating: getState().rating.rating });
  }),
  setDaily: (day, ok) => gate.after(() => {
    setState({ daily: { day, ok } });
    persist(getState());
  }),
  setRushBest: (n) => gate.after(() => {
    if (n > getState().rushBest) {
      setState({ rushBest: n });
      persist(getState());
      useProgress.getState().onRush(n);
    }
  }),
}));

const gate = hydrate(usePuzzles, KEY);
