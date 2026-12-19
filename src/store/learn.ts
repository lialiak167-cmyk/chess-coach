import { create } from 'zustand';
import { get, set } from 'idb-keyval';
import { useProgress } from './progress';

interface LearnState {
  loaded: boolean;
  /** ids of finished units (a unit unlocks when the one before it is finished) */
  completed: string[];
  /** best stars (1–3) per unit */
  stars: Record<string, number>;
  complete: (id: string, stars?: number) => void;
}
const KEY = 'learn-v1';

export const useLearn = create<LearnState>((setState, getState) => ({
  loaded: false,
  completed: [],
  stars: {},
  complete: (id, stars = 3) => {
    const s = getState();
    const best = Math.max(s.stars[id] ?? 0, stars);
    const first = !s.completed.includes(id);
    setState({ completed: first ? [...s.completed, id] : s.completed, stars: { ...s.stars, [id]: best } });
    void set(KEY, { completed: getState().completed, stars: getState().stars });
    if (first) useProgress.getState().onLesson(); // XP only the first time
  },
}));

void get(KEY).then((saved) => useLearn.setState({ ...(saved ?? {}), loaded: true }));
