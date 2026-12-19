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

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: '⌂' },
  { id: 'learn', label: 'Learn', icon: '✎' },
  { id: 'puzzles', label: 'Puzzles', icon: '✦' },
  { id: 'play', label: 'Play', icon: '♞' },
  { id: 'watch', label: 'Watch', icon: '▶' },
  { id: 'profile', label: 'Profile', icon: '☺' },
];

export function TabBar() {
  const { tab, go } = useNav();
  return (
    <nav className="tabbar">
      {TABS.map((t) => (
        <button key={t.id} className={t.id === tab ? 'active' : ''} onClick={() => go(t.id)}>
          <span className="ico">{t.icon}</span>
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
