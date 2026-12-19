import { COURSES, type Course, type OLine } from '../openings/courses';
import { REPLAYS, type Mv, type Replay } from './replays';

export type { Replay };
export interface WatchItem extends Omit<Replay, 'group'> {
  group: 'openings' | 'patterns' | 'games';
  course?: string;
}

export const lineToItem = (c: Course, l: OLine, kind: string): WatchItem => ({
  id: l.id,
  group: 'openings',
  course: c.id,
  title: `${c.title}: ${l.title}`,
  blurb: `${kind}. ${l.summary}`,
  moves: l.moves as Mv[],
  pov: l.pov ?? c.side,
  mate: l.mate,
});

/** Everything the Watch tab can replay: opening lines and traps of every course, patterns, and classic games. */
export function allWatchItems(): WatchItem[] {
  const openings = COURSES.flatMap((c) => [
    ...c.lines.map((l) => lineToItem(c, l, 'Main line')),
    ...c.traps.map((l) => lineToItem(c, l, 'Trap')),
  ]);
  return [...openings, ...REPLAYS];
}
