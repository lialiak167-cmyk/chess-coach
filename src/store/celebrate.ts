import { create } from 'zustand';

/** Full-screen celebrations (shown one after another) and short bursts. Not persisted. */
export type Overlay =
  | { kind: 'unit'; title: string; stars: 1 | 2 | 3; gained: number; xpFrom: number; streak: number | null; next: string }
  | { kind: 'level'; level: number };

interface Celebrate {
  overlays: Overlay[];
  burstId: number; // bump to fire a burst
  burstKind: 'stars' | 'confetti';
  flame: number | null; // streak count to flash briefly
  show: (o: Overlay, first?: boolean) => void;
  dismiss: () => void;
  burst: (kind: 'stars' | 'confetti') => void;
  flameUp: (n: number) => void;
  clearFlame: () => void;
}
let flameTimer: ReturnType<typeof setTimeout> | undefined;

export const useCelebrate = create<Celebrate>((set, get) => ({
  overlays: [],
  burstId: 0,
  burstKind: 'stars',
  flame: null,
  show: (o, first) => set({ overlays: first ? [o, ...get().overlays] : [...get().overlays, o] }),
  dismiss: () => set({ overlays: get().overlays.slice(1) }),
  burst: (burstKind) => set({ burstKind, burstId: get().burstId + 1 }),
  flameUp: (flame) => {
    set({ flame });
    clearTimeout(flameTimer);
    flameTimer = setTimeout(() => set({ flame: null }), 2600);
  },
  clearFlame: () => set({ flame: null }),
}));
