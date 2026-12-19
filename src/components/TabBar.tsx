import type { ReactNode } from 'react';
import { create } from 'zustand';

export type Tab = 'home' | 'learn' | 'puzzles' | 'play' | 'watch' | 'profile';
interface Nav {
  tab: Tab;
  /** one-shot deep links, read (and cleared) by Puzzles / Learn when they open */
  puzzleTheme: string | null;
  learnUnit: string | null;
  go: (t: Tab) => void;
  open: (t: Tab, o?: { theme?: string; unit?: string }) => void;
}
export const useNav = create<Nav>((set) => ({
  tab: 'home',
  puzzleTheme: null,
  learnUnit: null,
  go: (tab) => set({ tab }),
  open: (tab, o) => set({ tab, puzzleTheme: o?.theme ?? null, learnUnit: o?.unit ?? null }),
}));

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const ICONS: Record<Tab, ReactNode> = {
  home: <path d="M4 11.5 12 4l8 7.5V20H14v-5h-4v5H4z" {...P} />,
  learn: <path d="M4 5.5C7 4.5 10 5 12 7c2-2 5-2.5 8-1.5V18c-3-1-6-.5-8 1.5C10 17.5 7 17 4 18zM12 7v12.5" {...P} />,
  puzzles: <path d="m12 3 2.6 5.5 6 .8-4.4 4.2 1.1 6L12 16.6 6.7 19.5l1.1-6L3.4 9.3l6-.8z" {...P} />,
  play: <path d="M8 20h9M9 20c0-3 1-4 2-5-3 0-5-2-5-5 0-3 3-5 6-5l2-2 1 3c2 1 3 3 3 6 0 3-1 5-2 8" {...P} />,
  watch: <><rect x="3" y="5" width="18" height="14" rx="4" {...P} /><path d="m10.5 9.5 4 2.5-4 2.5z" {...P} fill="currentColor" /></>,
  profile: <><circle cx="12" cy="8" r="3.6" {...P} /><path d="M5 20c0-4 3-6 7-6s7 2 7 6" {...P} /></>,
};

const TABS: { id: Tab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'learn', label: 'Learn' },
  { id: 'puzzles', label: 'Puzzles' },
  { id: 'play', label: 'Play' },
  { id: 'watch', label: 'Watch' },
  { id: 'profile', label: 'Profile' },
];

export function TabBar() {
  const { tab, go } = useNav();
  return (
    <nav className="tabbar">
      {TABS.map((t) => (
        <button key={t.id} className={t.id === tab ? 'active' : ''} onClick={() => go(t.id)} aria-current={t.id === tab ? 'page' : undefined}>
          <span className="ico">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden>{ICONS[t.id]}</svg>
          </span>
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
