import { useEffect, useRef, useState } from 'react';
import { CoachBubble } from '../components/CoachBubble';
import { Coach } from '../components/Coach';
import { LessonPlayer } from '../components/LessonPlayer';
import { RegionArt } from '../components/RegionArt';
import { Openings } from './Openings';
import { UNITS } from '../learn/units';
import { REGIONS, regionUnlockedBy } from '../learn/world';
import { useLearn } from '../store/learn';
import { useNav } from '../components/TabBar';
import { useProgress } from '../store/progress';
import { useCelebrate } from '../store/celebrate';
import { liveStreak, dayKey } from '../progress/xp';

const ROW = 104; // px per stone; keep in sync with .map-row in styles.css
const X = [18, 40, 64, 40]; // stone centre, % of map width (winding path)

export function Learn() {
  const { completed, complete } = useLearn();
  const [open, setOpen] = useState<string | null>(() => {
    const id = useNav.getState().learnUnit;
    if (id) useNav.setState({ learnUnit: null });
    const idx = UNITS.findIndex((u) => u.id === id);
    const first = UNITS.findIndex((u) => !useLearn.getState().completed.includes(u.id));
    return idx >= 0 && (first < 0 || idx <= first) ? id : null; // only unlocked units open directly
  });
  const [note, setNote] = useState('');
  const [section, setSection] = useState<'path' | 'openings'>('path');
  const unit = UNITS.find((u) => u.id === open);

  const finish = (stars: 1 | 2 | 3) => {
    if (!unit) return;
    const before = useProgress.getState();
    const streak0 = liveStreak(before.streak, dayKey());
    const doneBefore = useLearn.getState().completed;
    complete(unit.id, stars); // may queue a level-up screen
    const after = useProgress.getState();
    const done = useLearn.getState().completed;
    const nextUnit = UNITS.find((u) => !done.includes(u.id));
    const newRegion = regionUnlockedBy(UNITS.map((u) => u.id), doneBefore, done);
    useCelebrate.getState().show(
      {
        kind: 'unit',
        title: unit.title,
        stars,
        gained: after.xp - before.xp,
        xpFrom: before.xp,
        streak: after.streak.count > streak0 && after.streak.last === dayKey() ? after.streak.count : null,
        next: !nextUnit ? 'You finished every unit! Try the Openings courses next.' : newRegion ? `New region unlocked: ${newRegion.name}!` : `Next up: ${nextUnit.title}.`,
      },
      true,
    );
    setOpen(null);
  };

  if (unit) return <LessonPlayer key={unit.id} unit={unit} onExit={() => setOpen(null)} onFinish={finish} />;

  const seg = (
    <div className="seg">
      <button className={section === 'path' ? 'on' : ''} onClick={() => setSection('path')}>Path</button>
      <button className={section === 'openings' ? 'on' : ''} onClick={() => setSection('openings')}>Openings</button>
    </div>
  );
  if (section === 'openings')
    return (
      <div>
        <div className="pad" style={{ paddingBottom: 0 }}>
          <h1>Learn</h1>
          {seg}
        </div>
        <Openings />
      </div>
    );

  const firstOpen = UNITS.findIndex((u) => !completed.includes(u.id));
  return (
    <div className="pad">
      <h1>Learn</h1>
      {seg}
      <CoachBubble mood={firstOpen < 0 ? 'proud' : 'happy'}>
        {firstOpen < 0 ? 'You finished every unit. Try the Openings courses next!' : `Follow the stones from the forest to the castle. Next: ${UNITS[firstOpen].title}.`}
      </CoachBubble>
      <WorldMap firstOpen={firstOpen} completed={completed} onOpen={(id) => { setNote(''); setOpen(id); }} onLocked={() => setNote(`Finish “${UNITS[firstOpen].title}” first.`)} />
      {note && <p className="muted center">{note}</p>}
      <p className="muted center">Openings courses are in the Openings tab above.</p>
    </div>
  );
}

/** Illustrated regions, each a winding path of numbered 3D stones. The owl stands on the current stone. */
function WorldMap({ firstOpen, completed, onOpen, onLocked }: { firstOpen: number; completed: string[]; onOpen: (id: string) => void; onLocked: () => void }) {
  const stars = useLearn((s) => s.stars);
  const cur = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(() => cur.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }), 250);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="world">
      {REGIONS.map((r, ri) => {
        const units = r.units.map((id) => UNITS.findIndex((u) => u.id === id));
        const doneN = r.units.filter((id) => completed.includes(id)).length;
        const locked = firstOpen >= 0 && units[0] > firstOpen;
        const pts = units.map((g, k) => [X[g % 4], ROW * k + ROW / 2] as const);
        const seg_d = (k: number) => {
          const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], m = (y0 + y1) / 2;
          return `M${x0} ${y0}C${x0} ${m} ${x1} ${m} ${x1} ${y1}`;
        };
        return (
          <section key={r.id} className={`region ${r.id} ${locked ? 'locked' : ''}`}>
            <header className="region-head">
              <RegionArt id={r.id} />
              <div className="region-title">
                <small>Region {ri + 1}</small>
                <h2>{r.name}</h2>
                <span>{r.blurb}</span>
              </div>
              <span className="region-count">{locked ? '🔒' : `${doneN}/${r.units.length}`}</span>
            </header>
            <div className="map" style={{ height: ROW * units.length }}>
              <svg className="map-line" viewBox={`0 0 100 ${ROW * units.length}`} preserveAspectRatio="none" aria-hidden>
                {units.slice(0, -1).map((g, k) => (
                  <path key={g} d={seg_d(k)} className={completed.includes(UNITS[g].id) ? 'on' : ''} />
                ))}
              </svg>
              {units.map((g, k) => {
                const u = UNITS[g];
                const done = completed.includes(u.id);
                const lockedU = firstOpen >= 0 && g > firstOpen;
                const isCur = g === firstOpen;
                const n = stars[u.id] ?? (done ? 1 : 0);
                return (
                  <button
                    key={u.id}
                    ref={isCur ? cur : undefined}
                    className={`map-row ${done ? 'done' : ''} ${lockedU ? 'locked' : ''} ${isCur ? 'current' : ''} ${X[g % 4] > 50 ? 'flip' : ''}`}
                    style={{ top: ROW * k, ['--cx' as string]: `${X[g % 4]}%` }}
                    onClick={() => (lockedU ? onLocked() : onOpen(u.id))}
                    aria-label={`${g + 1}. ${u.title}${done ? ', done' : lockedU ? ', locked' : ''}`}
                  >
                    {isCur && <span className="owl-stand"><Coach size={46} mood="happy" /></span>}
                    <span className="node">{done ? '★' : lockedU ? '🔒' : g + 1}</span>
                    {done && <span className="mini-stars" aria-hidden>{[1, 2, 3].map((s) => <i key={s} className={s <= n ? 'on' : ''}>★</i>)}</span>}
                    <span className="tt">
                      <b>{g + 1}. {u.title}</b>
                      <small>{u.blurb}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
