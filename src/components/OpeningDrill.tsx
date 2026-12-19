import { useMemo } from 'react';
import { PuzzleSolver } from './PuzzleSolver';
import { drillOf } from '../openings/drill';
import type { Course, OLine } from '../openings/courses';
import { useOpenings } from '../store/openings';

/** Drill an opening line: the player must find every move of the course side from memory (with Hint / Why?). */
export function OpeningDrill({ course, line, onExit }: { course: Course; line: OLine; onExit: () => void }) {
  const { puzzle, notes } = useMemo(() => drillOf(course, line), [course, line]);
  const mark = useOpenings((s) => s.markDrilled);
  return (
    <div className="lesson">
      <div className="lesson-top">
        <button className="link" onClick={onExit} aria-label="Back">✕</button>
        <b className="grow">{line.title}</b>
      </div>
      <PuzzleSolver
        puzzle={puzzle}
        lesson={{
          prompt: `Play the ${course.side === 'white' ? 'White' : 'Black'} moves of the ${line.title} from memory. Stuck? Tap Hint or Why?.`,
          why: line.summary,
          miss: 'That is not the book move for this line. Think about the idea: ' + line.summary,
          notes,
        }}
        onDone={(r) => {
          if (!r.failed) mark(line.id);
        }}
        onNext={onExit}
        nextLabel="Done ✓"
      />
    </div>
  );
}
