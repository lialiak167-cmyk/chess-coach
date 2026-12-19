import { TabBar, useNav } from './components/TabBar';
import { Home } from './screens/Home';
import { Play } from './screens/Play';
import { Soon } from './screens/Soon';

export function App() {
  const tab = useNav((s) => s.tab);
  return (
    <div className="app">
      <main className="screen">
        {tab === 'home' && <Home />}
        {tab === 'play' && <Play />}
        {tab === 'learn' && <Soon title="Learn" phase={3} text="A winding path of lessons: basics, tactics, checkmates and openings." />}
        {tab === 'puzzles' && <Soon title="Puzzles" phase={2} text="Thousands of puzzles by theme, a daily puzzle, rated puzzles and Puzzle Rush." />}
        {tab === 'watch' && <Soon title="Watch" phase={4} text="Step through opening lines and classic games, with a “?” on every move." />}
        {tab === 'profile' && <Soon title="Profile" phase={5} text="XP, streak, stats, strengths and what to practice next." />}
      </main>
      <TabBar />
    </div>
  );
}
