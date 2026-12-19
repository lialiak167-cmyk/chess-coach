import { buildPlies, START_FEN } from '../watch/play';
import type { Course, OLine } from './courses';
import type { Puzzle } from '../puzzles/types';

/**
 * Turn a course line into a puzzle for PuzzleSolver: the player makes the course side's moves, the opponent's replies are played.
 * A black course starts after White's first move. The solution always starts and ends with a player move (odd length).
 */
export function drillOf(course: Course, line: OLine): { puzzle: Puzzle; notes: string[] } {
  const plies = buildPlies(line.moves);
  const skip = course.side === 'black' ? 1 : 0;
  let use = plies.slice(skip);
  if (use.length % 2 === 0) use = use.slice(0, -1);
  return {
    puzzle: {
      id: line.id,
      fen: plies[skip]?.fenBefore ?? START_FEN,
      last: skip ? plies[0].uci : '',
      solution: use.map((p) => p.uci),
      rating: 0,
      themes: [],
    },
    notes: use.map((p) => p.note ?? ''),
  };
}
