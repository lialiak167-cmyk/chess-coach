import { create } from 'zustand';
import { get, set } from 'idb-keyval';
import { useProgress } from './progress';

interface LearnState {
  loaded: boolean;
  /** ids of finished units (a unit unlocks when the one before it is finished) */
  completed: string[];
  complete: (id: string) => void;
}
const KEY = 'learn-v1';

export const useLearn = create<LearnState>((setState, getState) => ({
  loaded: false,
  completed: [],
  complete: (id) => {
    if (getState().completed.includes(id)) return;
    setState({ completed: [...getState().completed, id] });
    void set(KEY, { completed: getState().completed });
    useProgress.getState().onLesson();
  },
}));

void get(KEY).then((saved) => useLearn.setState({ ...(saved ?? {}), loaded: true }));
