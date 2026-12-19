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

  return (
    <div className="pad">
      <h1>Learn</h1>
      {seg}
      <CoachBubble>
        {firstOpen < 0 ? 'You finished every unit. Try the Openings courses next!' : `Follow the path from the top. Each unit takes about 3 minutes. Next: ${UNITS[firstOpen].title}.`}
      </CoachBubble>
      <div className="path">
        {UNITS.map((u, k) => {
          const done = completed.includes(u.id);
          const locked = firstOpen >= 0 && k > firstOpen;
          return (
            <button
              key={u.id}
              className={`tile ${done ? 'done' : ''} ${locked ? 'locked' : ''} ${k === firstOpen ? 'current' : ''}`}
              style={{ marginLeft: `${[0, 38, 56, 38][k % 4]}%` }}
              onClick={() => (locked ? setNote(`Finish “${UNITS[firstOpen].title}” first.`) : (setNote(''), setOpen(u.id)))}
            >
              <span className="num">{done ? '✓' : locked ? '🔒' : k + 1}</span>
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
