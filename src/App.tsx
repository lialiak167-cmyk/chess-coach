import { TabBar, useNav } from './components/TabBar';
import { Home } from './screens/Home';
import { Learn } from './screens/Learn';
import { Play } from './screens/Play';
import { Puzzles } from './screens/Puzzles';
import { Soon } from './screens/Soon';
import { Watch } from './screens/Watch';

export function App() {
  const tab = useNav((s) => s.tab);
  return (
    <div className="app">
      <main className="screen">
        {tab === 'home' && <Home />}
        {tab === 'play' && <Play />}
        {tab === 'learn' && <Learn />}
        {tab === 'puzzles' && <Puzzles />}
        {tab === 'watch' && <Watch />}
        {tab === 'profile' && <Soon title="Profile" phase={5} text="XP, streak, stats, strengths and what to practice next." />}
      </main>
      <TabBar />
    </div>
  );
}
