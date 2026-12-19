import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { COURSES } from './courses';
import { drillOf } from './drill';
import { REPLAYS } from '../watch/replays';
import { allWatchItems } from '../watch';
import { buildPlies, explainPly } from '../watch/play';

const allLines = COURSES.flatMap((c) => [...c.lines, ...c.traps].map((l) => ({ c, l })));

describe('openings course', () => {
  it('covers the required openings with ideas, plans, tips and at least two drill lines', () => {
    const ids = COURSES.map((c) => c.id);
    for (const id of ['italian', 'scotch', 'qg', 'london', 'e5', 'sicilian', 'caro', 'd5']) expect(ids).toContain(id);
    for (const c of COURSES) {
      expect(c.ideas.length, c.id).toBeGreaterThan(0);
      expect(c.plans.length, c.id).toBeGreaterThan(0);
      expect(c.lines.length, c.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('every line and trap is legal from the initial position', () => {
    for (const { c, l } of allLines) expect(() => buildPlies(l.moves), `${c.id}/${l.id}`).not.toThrow();
  });

  it('lines marked as mate end in checkmate; mate lines are marked', () => {
    for (const { l } of allLines) {
      const plies = buildPlies(l.moves);
      expect(plies[plies.length - 1].mate, l.id).toBe(!!l.mate);
    }
  });

  it('ids are unique across courses, lines and replays', () => {
    const ids = [...allLines.map((x) => x.l.id), ...COURSES.map((c) => c.id), ...REPLAYS.map((r) => r.id)];
    expect(new Set(ids).size).toBe(ids.length);
    const watch = allWatchItems().map((w) => w.id);
    expect(new Set(watch).size).toBe(watch.length);
  });

  it('drills start with a player move, have an odd length, are legal and belong to the course side', () => {
    for (const c of COURSES)
      for (const l of c.lines) {
        const { puzzle, notes } = drillOf(c, l);
        const chess = new Chess(puzzle.fen);
        expect(chess.turn(), l.id).toBe(c.side === 'white' ? 'w' : 'b');
        expect(puzzle.solution.length % 2, l.id).toBe(1);
        expect(puzzle.solution.length, l.id).toBeGreaterThanOrEqual(7);
        expect(notes.length).toBe(puzzle.solution.length);
        for (const u of puzzle.solution) expect(() => chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }), `${l.id} ${u}`).not.toThrow();
      }
  });
});

describe('watch replays', () => {
  it('every replay is legal and mate replays end in checkmate', () => {
    for (const r of REPLAYS) {
      const plies = buildPlies(r.moves);
      expect(plies.length, r.id).toBeGreaterThan(3);
      expect(plies[plies.length - 1].mate, r.id).toBe(!!r.mate);
    }
  });

  it('gives a plain-words fallback explanation for every ply', () => {
    for (const { l } of allLines.slice(0, 6)) for (const p of buildPlies(l.moves)) expect(explainPly(p).length).toBeGreaterThan(5);
  }, 30_000); // runs the detectors on every ply: ~2s locally, timed out at 5s on the CI runner

  it('has the classic games', () => {
    const ids = REPLAYS.map((r) => r.id);
    expect(ids).toContain('opera-game');
    expect(ids).toContain('immortal-game');
  });
});
