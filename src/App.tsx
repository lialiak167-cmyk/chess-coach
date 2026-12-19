import { TabBar, useNav } from './components/TabBar';
import { Home } from './screens/Home';
import { Learn } from './screens/Learn';
import { Play } from './screens/Play';
import { Puzzles } from './screens/Puzzles';
import { Profile } from './screens/Profile';
import { useProgress } from './store/progress';
import { Watch } from './screens/Watch';
import { useEffect } from 'react';
import { Celebrations } from './components/Celebrations';
import { useSettings } from './store/settings';
import { levelOf } from './progress/xp';
import { boardOk } from './rewards/items';
import { UpdateBanner } from './components/UpdateBanner';

export function App() {
  const tab = useNav((s) => s.tab);
  const toast = useProgress((s) => s.toast);
  const board = useSettings((s) => s.board);
  const level = levelOf(useProgress((s) => s.xp)).level;
  // board colour theme: tokens.css has [data-board=...] blocks; fall back to the default if not unlocked
  useEffect(() => {
    document.documentElement.dataset.board = boardOk(board, level) ? board : 'classic';
  }, [board, level]);
  return (
    <div className="app">
      <UpdateBanner />
      <main className="screen">
        {tab === 'home' && <Home />}
        {tab === 'play' && <Play />}
        {tab === 'learn' && <Learn />}
        {tab === 'puzzles' && <Puzzles />}
        {tab === 'watch' && <Watch />}
        {tab === 'profile' && <Profile />}
      </main>
      {toast && <div className="toast" role="status">{toast}</div>}
      <TabBar />
      <Celebrations />
    </div>
  );
}
