import { create } from 'zustand';
import { set } from 'idb-keyval';
import { hydrate } from './hydrate';

interface Settings {
  loaded: boolean;
  claudeApiKey: string; // unused until a later phase
  botLevel: number;
  coachMode: boolean;
  sound: boolean; // sound effects (mute toggle in Settings)
  board: string; // board colour theme id (rewards/items.ts)
  hat: string; // owl outfit, '' = none
  eyes: string;
  neck: string;
  update: (p: Partial<Omit<Settings, 'loaded' | 'update'>>) => void;
}
const KEY = 'settings-v1';

export const useSettings = create<Settings>((setState, getState) => ({
  loaded: false,
  claudeApiKey: '',
  botLevel: 400,
  coachMode: true,
  sound: true,
  board: 'classic',
  hat: '',
  eyes: '',
  neck: '',
  update: (p) => {
    setState(p); // show at once (e.g. a toggle), and save once the saved settings are in
    gate.after(() => {
      setState(p);
      const { loaded: _l, update: _u, ...rest } = getState();
      void set(KEY, rest);
    });
  },
}));

const gate = hydrate(useSettings, KEY);
