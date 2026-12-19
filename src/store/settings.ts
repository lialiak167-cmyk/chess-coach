import { create } from 'zustand';
import { get, set } from 'idb-keyval';

interface Settings {
  loaded: boolean;
  claudeApiKey: string; // unused until a later phase
  botLevel: number;
  coachMode: boolean;
  update: (p: Partial<Omit<Settings, 'loaded' | 'update'>>) => void;
}
const KEY = 'settings-v1';

export const useSettings = create<Settings>((setState, getState) => ({
  loaded: false,
  claudeApiKey: '',
  botLevel: 400,
  coachMode: true,
  update: (p) => {
    setState(p);
    const { loaded: _l, update: _u, ...rest } = getState();
    void set(KEY, rest);
  },
}));

void get(KEY).then((saved) => useSettings.setState({ ...(saved ?? {}), loaded: true }));
