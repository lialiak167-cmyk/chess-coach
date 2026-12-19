// Regression tests for the issues found in the AUDIT.md review (wrong explanations and verdicts).
import { describe, expect, it } from 'vitest';
import { classify, cpLoss, winDrop } from './classify';
import { discoveredAttack, moveFacts } from './detectors';
import { RuleBasedProvider } from './ruleBased';
import { Chess } from 'chess.js';

const p = new RuleBasedProvider();
const line = (pv: string[]) => ({ cp: 0, mate: null, depth: 0, pv });

describe('explanations do not call sacrifices forks (AUDIT C1)', () => {
  // Lichess 24e9Z (Pillsbury's mate): Qa8+ is a queen sacrifice, Nxa8 Rxa8#
  const pills = { fen: '2kr3r/Qpp1n1pp/1n1p1p1q/1B3P2/R7/8/P4PPP/5RK1 w - - 7 23', pv: ['a7a8', 'b6a8', 'a4a8'] };
  it('a check that just hangs the queen is not a fork', () => {
    expect(moveFacts(pills.fen, 'a7a8')?.fork).toEqual([]);
  });
  it('describes the sacrifice and the mate', () => {
    const t = p.whyBest({ fen: pills.fen, bestLine: line(pills.pv) });
    expect(t).toContain('sacrifice');
    expect(t).toContain('Rxa8#');
    expect(t).not.toContain('fork');
    expect(p.hint(pills.fen, line(pills.pv)).idea).toContain('checkmate');
  });
  it('a real, safe fork is still a fork', () => {
    const f = moveFacts('4k3/1r6/8/4P3/2N5/8/8/4K3 w - - 0 1', 'c4d6'); // Nd6+ protected by e5
    expect(f?.fork.sort()).toEqual(['b7', 'e8']);
    expect(p.whyBest({ fen: '4k3/1r6/8/4P3/2N5/8/8/4K3 w - - 0 1', bestLine: line(['c4d6', 'e8f8', 'd6b7']) })).toContain('fork');
  });
  it('an even trade is called a trade, not "wins a queen"', () => {
    const fen = '4k3/8/8/8/5q2/8/3Q4/4K3 w - - 0 1'; // Qxf4 wins an undefended queen
    const traded = '4k3/8/4n3/8/5q2/8/3Q4/4K3 w - - 0 1'; // Qxf4 Nxf4: a trade
    expect(p.whyBest({ fen: traded, bestLine: line(['d2f4', 'e6f4']) })).toContain('even trade');
    expect(p.whyBest({ fen, bestLine: line(['d2f4']) })).toContain('for free');
  });
  it('finds discovered attacks and checks', () => {
    const fen = '4k3/1q6/8/8/4B3/8/8/4RK2 w - - 0 1'; // Bxb7+ uncovers Re1
    const after = new Chess(fen);
    after.move('Bxb7+');
    expect(discoveredAttack(fen, after.fen(), 'e4', 'b7')).toMatchObject({ by: 'e1', targetPiece: 'k' });
    expect(moveFacts(fen, 'e4b7')?.discovered?.by).toBe('e1');
  });
});

describe('verdicts (AUDIT H5)', () => {
  it('a move that is not the engine move and loses cp is never "best"', () => {
    expect(classify(1, false, 50, 900)).toBe('good');
    expect(classify(1, false, 5, 30)).toBe('best'); // equal alternative
  });
  it('giving away material in a won position is still flagged', () => {
    // +2500 -> +1600 (hung a queen while crushing): win-% barely moves
    expect(winDrop(2500, 1600, 'w')).toBeLessThan(2);
    expect(classify(winDrop(2500, 1600, 'w'), false, cpLoss(2500, 1600, 'w'), 1600)).toBe('inaccuracy');
    // +500 -> +150 is a real mistake
    expect(classify(winDrop(500, 150, 'w'), false, cpLoss(500, 150, 'w'), 150)).toMatch(/mistake|blunder/);
    expect(cpLoss(-300, 100, 'b')).toBe(400);
  });
});
