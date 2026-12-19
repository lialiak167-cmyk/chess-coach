import { useState } from 'react';
import { CoachBubble } from '../components/CoachBubble';
import { ReplayViewer } from '../components/ReplayViewer';
import { allWatchItems, type WatchItem } from '../watch';

const GROUPS: { id: WatchItem['group']; title: string }[] = [
  { id: 'openings', title: 'Opening lines & traps' },
  { id: 'patterns', title: 'Attacking patterns' },
  { id: 'games', title: 'Classic games' },
];

export function Watch() {
  const [open, setOpen] = useState<WatchItem | null>(null);
  if (open) return <ReplayViewer key={open.id} item={open} onExit={() => setOpen(null)} />;
  const items = allWatchItems();
  return (
    <div className="pad">
      <h1>Watch</h1>
      <CoachBubble>Step through a game with ◀ ▶. Tap <b>?</b> on any move and I will tell you what it means.</CoachBubble>
      {GROUPS.map((g) => (
        <section key={g.id}>
          <h2>{g.title}</h2>
          <div className="themes">
            {items.filter((x) => x.group === g.id).map((x) => (
              <button key={x.id} className="theme" onClick={() => setOpen(x)}>
                <b>{x.title}</b>
                <span>{x.blurb}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
