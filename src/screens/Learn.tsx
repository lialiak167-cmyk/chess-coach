import { useState } from 'react';
import { CoachBubble } from '../components/CoachBubble';
import { LessonPlayer } from '../components/LessonPlayer';
import { Openings } from './Openings';
import { UNITS } from '../learn/units';
import { useLearn } from '../store/learn';
import { useNav } from '../components/TabBar';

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
  const [justDone, setDone] = useState('');
  const [section, setSection] = useState<'path' | 'openings'>('path');
  const unit = UNITS.find((u) => u.id === open);

  if (unit)
    return (
      <LessonPlayer
        key={unit.id}
        unit={unit}
        onExit={() => setOpen(null)}
        onFinish={() => {
          complete(unit.id);
          setDone(unit.title);
          setOpen(null);
        }}
      />
    );

  const firstOpen = UNITS.findIndex((u) => !completed.includes(u.id));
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

  const ROW = 96; // px per node; keep in sync with .map-row in styles.css
  const X = [16, 38, 64, 38]; // node centre, % of map width (winding path)
  const pts = UNITS.map((_, k) => [X[k % 4], ROW * k + ROW / 2] as const);
  const seg_d = (k: number) => {
    const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], m = (y0 + y1) / 2;
    return `M${x0} ${y0}C${x0} ${m} ${x1} ${m} ${x1} ${y1}`;
  };

  return (
    <div className="pad">
      <h1>Learn</h1>
      {seg}
      {justDone ? (
        <CoachBubble tone="good" mood="proud">
          <b className="bt">Unit complete!</b>
          <p>“{justDone}” is done. {firstOpen < 0 ? 'That was the last one!' : `Next up: ${UNITS[firstOpen].title}.`}</p>
        </CoachBubble>
      ) : (
        <CoachBubble mood={firstOpen < 0 ? 'proud' : 'happy'}>
          {firstOpen < 0 ? 'You finished every unit. Try the Openings courses next!' : `Follow the path from the top. Each unit takes about 3 minutes. Next: ${UNITS[firstOpen].title}.`}
        </CoachBubble>
      )}
      <div className="map" style={{ height: ROW * UNITS.length }}>
        <svg className="map-line" viewBox={`0 0 100 ${ROW * UNITS.length}`} preserveAspectRatio="none" aria-hidden>
          {UNITS.slice(0, -1).map((u, k) => (
            <path key={u.id} d={seg_d(k)} className={completed.includes(u.id) ? 'on' : ''} />
          ))}
        </svg>
        {UNITS.map((u, k) => {
          const done = completed.includes(u.id);
          const locked = firstOpen >= 0 && k > firstOpen;
          const cur = k === firstOpen;
          const right = X[k % 4] > 50; // label goes to the left of nodes on the right side
          return (
            <button
              key={u.id}
              className={`map-row ${done ? 'done' : ''} ${locked ? 'locked' : ''} ${cur ? 'current' : ''} ${right ? 'flip' : ''}`}
              style={{ top: ROW * k, ['--cx' as string]: `${X[k % 4]}%` }}
              onClick={() => (locked ? setNote(`Finish “${UNITS[firstOpen].title}” first.`) : (setNote(''), setDone(''), setOpen(u.id)))}
            >
              <span className="node">{done ? '★' : locked ? '🔒' : k + 1}</span>
              {cur && <span className="go">START</span>}
              <span className="tt">
                <b>{u.title}</b>
                <small>{u.blurb}</small>
              </span>
            </button>
          );
        })}
      </div>
      {note && <p className="muted center">{note}</p>}
      <p className="muted center">Openings courses are in the Openings tab above.</p>
    </div>
  );
}
