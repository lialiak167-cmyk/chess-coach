import { CoachBubble } from '../components/CoachBubble';
import { useNav } from '../components/TabBar';

export function Home() {
  const go = useNav((s) => s.go);
  return (
    <div className="pad">
      <h1>Chess Coach</h1>
      <CoachBubble>Hi! I'm Professor Hoot. Play a bot and I'll tell you what each move means. Tap <b>Hint</b> or <b>Why?</b> any time.</CoachBubble>
      <button className="cta" onClick={() => go('learn')}>Continue learning</button>
      <button className="cta alt" onClick={() => go('puzzles')}>Solve puzzles</button>
      <button className="cta alt" onClick={() => go('play')}>Play a bot</button>
      <button className="cta alt" onClick={() => go('watch')}>Watch openings &amp; classic games</button>
      <h2>Coming soon</h2>
      <ul className="soon">
        <li>Progress &amp; Quick mode <span>phase 5</span></li>
      </ul>
    </div>
  );
}
