import { create } from 'zustand';
import { get, set } from 'idb-keyval';
import { useProgress } from './progress';

interface OpeningsState {
  loaded: boolean;
  /** ids of opening lines the player has drilled to the end */
  drilled: string[];
  markDrilled: (id: string) => void;
}
const KEY = 'openings-v1';

export const useOpenings = create<OpeningsState>((setState, getState) => ({
  loaded: false,
  drilled: [],
  markDrilled: (id) => {
    if (getState().drilled.includes(id)) return;
    setState({ drilled: [...getState().drilled, id] });
    void set(KEY, { drilled: getState().drilled });
    useProgress.getState().onDrill();
  },
}));

void get(KEY).then((saved) => useOpenings.setState({ ...(saved ?? {}), loaded: true }));
