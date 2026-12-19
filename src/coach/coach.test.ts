import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { hangingPieces, mateThreat, moveFacts } from './detectors';
import { classify, winDrop } from './classify';
import { RuleBasedProvider } from './ruleBased';

describe('detectors', () => {
  it('finds an undefended piece', () => {
    // black bishop on c5 attacked by nothing; white knight on e5 undefended and attacked by black knight c6
    const fen = 'r1bqk1nr/pppp1ppp/2n5/2b1N3/4P3/8/PPPP1PPP/RNBQKB1R b KQkq - 0 4';
    expect(hangingPieces(fen, 'w').map((t) => t.square)).toContain('e5');
  });
  it('detects a knight fork', () => {
    const f = moveFacts('3q3r/8/8/4N3/8/8/8/4K1k1 w - - 0 1', 'e5f7');
    expect(f?.fork.sort()).toEqual(['d8', 'h8']);
  });
  it('detects mate and mate threats', () => {
    expect(moveFacts('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'a1a8')?.mate).toBe(true);
    expect(mateThreat('6k1/5ppp/8/8/8/8/8/R5K1 b - - 0 1')).toBe(true);
  });
  it('flags opening development', () => {
    const f = moveFacts(new Chess().fen(), 'g1f3');
    expect(f?.develops).toBe(true);
    expect(moveFacts(new Chess().fen(), 'e2e4')?.centerPawn).toBe(true);
  });
});

describe('classification', () => {
  it('maps eval drop to verdicts', () => {
    expect(classify(0, true)).toBe('best');
    expect(classify(winDrop(30, -50, 'w'), false)).toMatch(/good|inaccuracy/);
    expect(classify(winDrop(100, -600, 'w'), false)).toBe('blunder');
    expect(winDrop(0, 300, 'w')).toBe(0);
  });
});

describe('rule-based provider', () => {
  const p = new RuleBasedProvider();
  it('produces a 3-stage hint', () => {
    const h = p.hint(new Chess().fen(), { cp: 30, mate: null, depth: 10, pv: ['e2e4'] });
    expect(h.idea).toContain('pawn');
    expect(h.to).toBe('e4');
  });
  it('critique names the missed capture', () => {
    const fen = 'rnbqkbnr/pppp1ppp/8/4p3/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2';
    const t = p.critique({ fenBefore: fen, moveUci: 'a2a3', bestLine: { cp: 50, mate: null, depth: 10, pv: ['d4e5'] }, afterLine: { cp: -50, mate: null, depth: 10, pv: ['e5d4'] }, verdict: 'mistake' });
    expect(t).toContain('dxe5');
  });
});
