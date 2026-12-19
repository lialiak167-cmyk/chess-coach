import { describe, expect, it } from 'vitest';
import { Chess, type Square } from 'chess.js';
import { UNITS, type MoveStep } from './units';

const SQ = /^[a-h][1-8]$/;
const play = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

describe('learn units', () => {
  it('has unique ids and every unit starts and ends sensibly', () => {
    expect(new Set(UNITS.map((u) => u.id)).size).toBe(UNITS.length);
    for (const u of UNITS) {
      expect(u.steps.length, u.id).toBeGreaterThan(2);
      expect(u.steps.some((s) => s.kind === 'info'), u.id).toBe(true);
      expect(u.steps.some((s) => s.kind === 'move'), u.id).toBe(true);
    }
  });

  it('every FEN is valid and every highlighted square / arrow is on the board', () => {
    for (const u of UNITS)
      for (const [i, s] of u.steps.entries()) {
        const where = `${u.id}#${i + 1}`;
        if (s.kind === 'info') {
          if (s.fen) expect(() => new Chess(s.fen), where).not.toThrow();
          for (const q of s.squares ?? []) expect(q, where).toMatch(SQ);
          for (const a of s.arrows ?? []) a.forEach((q) => expect(q, where).toMatch(SQ));
          expect(s.text.length, where).toBeGreaterThan(0);
        }
      }
  });

  it('every move step is legal, starts with the player and has an odd number of plies', () => {
    for (const u of UNITS)
      for (const [i, s] of u.steps.entries()) {
        if (s.kind !== 'move') continue;
        const where = `${u.id}#${i + 1}`;
        const c = new Chess(s.fen);
        expect(s.line.length % 2, where).toBe(1);
        expect(s.prompt && s.why && s.miss, where).toBeTruthy();
        expect(c.isGameOver(), where).toBe(false);
        for (const m of s.line) expect(() => play(c, m), `${where} ${m}`).not.toThrow();
      }
  });

  it('player moves are not accidentally playing the other side (first mover owns the piece)', () => {
    for (const u of UNITS)
      for (const s of u.steps.filter((x): x is MoveStep => x.kind === 'move')) {
        const c = new Chess(s.fen);
        const p = c.get(s.line[0].slice(0, 2) as Square);
        expect(p?.color, `${u.id} ${s.line[0]}`).toBe(c.turn());
      }
  });

  it('checkmate lessons end in checkmate', () => {
    const mates = UNITS.find((u) => u.id === 'mates')!.steps.filter((s): s is MoveStep => s.kind === 'move');
    expect(mates.length).toBe(3);
    for (const s of mates) {
      const c = new Chess(s.fen);
      for (const m of s.line) play(c, m);
      expect(c.isCheckmate(), s.fen).toBe(true);
    }
  });
});
