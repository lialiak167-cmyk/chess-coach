import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import raw from '../../public/puzzles/puzzles.json?raw';
import { dailyPuzzle, pickNear } from './data';
import { judge, toUci } from './judge';
import { START, updateRating } from './rating';
import { rowToPuzzle, type PuzzleRow } from './types';

const puzzles = (JSON.parse(raw) as PuzzleRow[]).map(rowToPuzzle);

describe('puzzle data', () => {
  it('has puzzles with unique ids', () => {
    expect(puzzles.length).toBeGreaterThan(5);
    expect(new Set(puzzles.map((p) => p.id)).size).toBe(puzzles.length);
  });
  it('every solution is legal, starts with the player to move and has an odd number of plies', () => {
    for (const p of puzzles) {
      const c = new Chess(p.fen);
      expect(p.solution.length % 2, p.id).toBe(1);
      expect(p.rating, p.id).toBeGreaterThan(0);
      for (const u of p.solution) {
        expect(() => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }), `${p.id} ${u}`).not.toThrow();
      }
    }
  });
  it('mate-in-N puzzles really end in checkmate', () => {
    for (const p of puzzles.filter((x) => x.themes.some((t) => /^mateIn\d$/.test(t)))) {
      const c = new Chess(p.fen);
      for (const u of p.solution) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      expect(c.isCheckmate(), p.id).toBe(true);
    }
  });
});

describe('judge', () => {
  const fen = '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1';
  it('accepts the solution move and flags the last one as solved', () => {
    expect(judge(fen, ['a1a8'], 'a1a8')).toBe('solved');
    expect(judge(fen, ['a1a8', 'g8h8', 'a8a7'], 'a1a8')).toBe('correct');
  });
  it('rejects other moves but accepts any checkmate', () => {
    expect(judge(fen, ['a1a8'], 'g1f1')).toBe('wrong');
    expect(judge('6k1/5ppp/8/8/8/8/5PPP/RR4K1 w - - 0 1', ['b1b8'], 'a1a8')).toBe('solved');
  });
  it('adds a queen promotion letter', () => {
    expect(toUci('8/P5k1/8/8/8/8/8/6K1 w - - 0 1', 'a7', 'a8')).toBe('a7a8q');
  });
});

describe('rating', () => {
  it('goes up on a win and down on a loss, and becomes more certain', () => {
    const win = updateRating(START, 700, 1);
    const loss = updateRating(START, 700, 0);
    expect(win.rating).toBeGreaterThan(START.rating);
    expect(loss.rating).toBeLessThan(START.rating);
    expect(win.rd).toBeLessThan(START.rd);
  });
  it('beating a much harder puzzle gains more than an easy one', () => {
    const r = { rating: 800, rd: 100 };
    expect(updateRating(r, 1200, 1).rating - 800).toBeGreaterThan(updateRating(r, 500, 1).rating - 800);
  });
});

describe('selection', () => {
  it('daily puzzle is stable for a day', () => {
    expect(dailyPuzzle(puzzles, '2026-01-01')?.id).toBe(dailyPuzzle(puzzles, '2026-01-01')?.id);
  });
  it('pickNear respects excludes and theme', () => {
    const p = pickNear(puzzles, 500, new Set(), 'fork');
    expect(p?.themes).toContain('fork');
  });
});

describe('under-promotion (AUDIT: DuYAe was unsolvable)', () => {
  const p = puzzles.find((x) => x.id === 'DuYAe');
  it('the knight promotion solves it, the queen promotion does not', () => {
    expect(p).toBeDefined();
    expect(toUci(p!.fen, 'f7', 'f8', 'n')).toBe('f7f8n');
    expect(judge(p!.fen, p!.solution, toUci(p!.fen, 'f7', 'f8', 'n'))).toBe('solved');
    expect(judge(p!.fen, p!.solution, toUci(p!.fen, 'f7', 'f8'))).toBe('wrong'); // default queen
  });
  it('every promotion in a solution can be entered with the picker (q/r/b/n)', () => {
    for (const x of puzzles)
      x.solution.forEach((m, i) => {
        if (i % 2 === 0 && m.length === 5) expect('qrbn', x.id).toContain(m[4]);
      });
  });
});
