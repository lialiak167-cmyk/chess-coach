import { create } from 'zustand';

export type Tab = 'home' | 'learn' | 'puzzles' | 'play' | 'watch' | 'profile';
export const useNav = create<{ tab: Tab; go: (t: Tab) => void }>((set) => ({ tab: 'home', go: (tab) => set({ tab }) }));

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
