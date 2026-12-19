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

  // AUDIT C2/C3: a fork or skewer lesson must really win material against EVERY defence, not just the reply in the line.
  it('fork and skewer lessons win a piece against every reply', () => {
    const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    const steps = UNITS.filter((u) => u.id === 'forks' || u.id === 'skewers').flatMap((u) => u.steps.filter((s): s is MoveStep => s.kind === 'move'));
    expect(steps.length).toBeGreaterThanOrEqual(5);
    for (const s of steps) {
      const c = new Chess(s.fen);
      play(c, s.line[0]);
      const me = new Chess(s.fen).turn();
      for (const reply of c.moves({ verbose: true })) {
        const d = new Chess(c.fen());
        d.move(reply);
        const wins = d.moves({ verbose: true }).some((m) => {
          if (!m.captured || VAL[m.captured] < 3) return false;
          const e = new Chess(d.fen());
          e.move(m);
          const safe = e.attackers(m.to as Square, me === 'w' ? 'b' : 'w').length === 0;
          return safe || m.piece === 'p'; // a pawn taking a defended piece still wins 2+ points
        });
        expect(wins, `${s.prompt} — after ${reply.san}`).toBe(true);
      }
    }
  });

  it('audited wrong claims stay fixed', () => {
    const all = JSON.stringify(UNITS);
    expect(all).not.toContain('pinned d7 knight');
    expect(all).not.toContain('the e4 pawn is protected');
    expect(all).not.toContain('wins a queen for a knight');
  });

  it('audit Medium content fixes stay fixed', () => {
    const all = JSON.stringify(UNITS);
    expect(all).not.toContain('Almost every piece is developed');
    expect(all).not.toContain('or retreat.'); // one list: capture, move away, defend, block, counter-attack
    const rules = UNITS.flatMap((u) => u.steps).filter((s) => s.kind === 'info' && s.rule?.startsWith('If a piece is attacked'));
    expect(rules.length).toBeGreaterThan(1);
    for (const r of rules) expect(r.kind === 'info' && r.rule).toBe('If a piece is attacked, consider: capture, move away, defend, block, counter-attack.');
    // Scholar's mate: White still has both knights (the g1 knight never moved)
    const scholar = UNITS.find((u) => u.id === 'weak-f7')!.steps.find((s) => s.kind === 'move' && s.line[0] === 'h5f7') as MoveStep;
    expect(new Chess(scholar.fen).get('g1')).toEqual({ type: 'n', color: 'w' });
  });
});
