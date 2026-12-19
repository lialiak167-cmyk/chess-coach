import { useState } from 'react';
import { CoachBubble } from '../components/CoachBubble';
import { OpeningDrill } from '../components/OpeningDrill';
import { ReplayViewer } from '../components/ReplayViewer';
import { COURSES, type Course, type OLine } from '../openings/courses';
import { lineToItem } from '../watch';
import { useOpenings } from '../store/openings';

type View = { kind: 'list' } | { kind: 'course'; course: Course } | { kind: 'watch'; course: Course; line: OLine; trap: boolean } | { kind: 'drill'; course: Course; line: OLine };

/** Openings course: ideas, plans, tips, then watch each line and drill it from memory. */
export function Openings() {
  const [view, setView] = useState<View>({ kind: 'list' });
  const drilled = useOpenings((s) => s.drilled);

  if (view.kind === 'watch') return <ReplayViewer item={lineToItem(view.course, view.line, view.trap ? 'Trap' : 'Main line')} onExit={() => setView({ kind: 'course', course: view.course })} />;
  if (view.kind === 'drill') return <OpeningDrill key={view.line.id} course={view.course} line={view.line} onExit={() => setView({ kind: 'course', course: view.course })} />;

  if (view.kind === 'course') {
    const c = view.course;
    return (
      <div className="pad">
        <button className="link" onClick={() => setView({ kind: 'list' })}>← All openings</button>
        <h1>{c.icon} {c.title}</h1>
        <CoachBubble>{c.blurb}</CoachBubble>
        <h2>Main ideas</h2>
        <ul className="bul">{c.ideas.map((t) => <li key={t}>{t}</li>)}</ul>
        <h2>Plans</h2>
        <ul className="bul">{c.plans.map((t) => <li key={t}>{t}</li>)}</ul>
        {c.tips.length > 0 && (
          <>
            <h2>Watch out</h2>
            <ul className="bul">{c.tips.map((t) => <li key={t}>{t}</li>)}</ul>
          </>
        )}
        <h2>Lines to learn</h2>
        {c.lines.map((l) => (
          <div className="card lcard" key={l.id}>
            <b>{drilled.includes(l.id) ? '✓ ' : ''}{l.title}</b>
            <p className="muted">{l.summary}</p>
            <div className="row">
              <button className="mini ghost" onClick={() => setView({ kind: 'watch', course: c, line: l, trap: false })}>▶ Watch</button>
              <button className="mini" onClick={() => setView({ kind: 'drill', course: c, line: l })}>🎯 Drill</button>
            </div>
          </div>
        ))}
        {c.traps.length > 0 && <h2>Typical traps</h2>}
        {c.traps.map((l) => (
          <div className="card lcard" key={l.id}>
            <b>{l.title}</b>
            <p className="muted">{l.summary}</p>
            <div className="row">
              <button className="mini ghost" onClick={() => setView({ kind: 'watch', course: c, line: l, trap: true })}>▶ Watch</button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  const group = (side: 'white' | 'black', title: string) => (
    <>
      <h2>{title}</h2>
      <div className="themes">
        {COURSES.filter((c) => c.side === side).map((c) => {
          const done = c.lines.filter((l) => drilled.includes(l.id)).length;
          return (
            <button key={c.id} className="theme" onClick={() => setView({ kind: 'course', course: c })}>
              <b>{c.icon} {c.title}</b>
              <span>{c.blurb} · {done}/{c.lines.length} drilled</span>
            </button>
          );
        })}
      </div>
    </>
  );
  return (
    <div className="pad">
      <CoachBubble>Pick an opening. First learn the ideas, then watch the lines, then drill them from memory.</CoachBubble>
      {group('white', 'Playing White')}
      {group('black', 'Playing Black')}
    </div>
  );
}
