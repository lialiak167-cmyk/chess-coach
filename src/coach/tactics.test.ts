// Tests for the detectors added after the audit: pins, skewers, back rank, trapped pieces, removing the defender,
// king safety and threats. Fixture moves are checked with Stockfish by scripts/verify-detectors.mjs.
import { describe, expect, it } from 'vitest';
import {
  backRankWeak, isBackRankMate, lineTactics, moveFacts, moveWeakness, removesDefender, see, threatOf, trappedPieces,
} from './detectors';
import { RuleBasedProvider } from './ruleBased';
import { TACTIC_FIXTURES, type TacticFixture } from './tacticFixtures';

const p = new RuleBasedProvider();
const line = (pv: string[], cp = 0) => ({ cp, mate: null, depth: 0, pv });
const fx = (id: string) => TACTIC_FIXTURES.find((f) => f.id === id) as TacticFixture;
const why = (f: TacticFixture) => p.whyBest({ fen: f.fen, bestLine: line(f.pv) });
const idea = (f: TacticFixture) => p.hint(f.fen, line(f.pv)).idea;

describe('static exchange', () => {
  it('counts recaptures', () => {
    expect(see('4k3/8/4n3/8/5q2/8/3Q4/4K3 w - - 0 1', 'd2f4')).toBe(0); // Q for Q
    expect(see('4k3/8/8/8/5q2/8/3Q4/4K3 w - - 0 1', 'd2f4')).toBe(9);
    expect(see('4k3/8/1b6/8/3Q4/4P3/8/4K3 b - - 0 1', 'b6d4')).toBe(6); // B takes a defended queen
  });
});

describe('pins', () => {
  it('finds a pin by the moved piece and explains it', () => {
    for (const id of ['Vy7z2', '7ApU3', 'BFUcw']) {
      const f = fx(id);
      expect(moveFacts(f.fen, f.pv[0])?.lineTactic).toMatchObject({ kind: 'pin', frontPiece: 'q', backPiece: 'k' });
      expect(why(f)).toMatch(/pins the queen on \w\d to the king/);
      expect(idea(f)).toContain('pin');
    }
    // a queen pinned by a rook can still slide along the line: do not claim it "cannot move at all"
    expect(why(fx('Vy7z2'))).toContain('cannot leave that line');
  });
  it('a capture whose defender is pinned', () => {
    const f = fx('hand-pinned-defender');
    expect(moveFacts(f.fen, f.pv[0])?.pinnedDefender).toEqual({ square: 'e6', piece: 'n' });
    expect(why(f)).toContain('the knight on e6 is pinned and cannot take back');
  });
  it('a piece behind a bigger one is not a pin', () => {
    // queen in front of a knight: that is not a pin (the queen may move and the knight is worth less)
    expect(lineTactics('4k3/4n3/4q3/8/8/8/8/4R1K1 w - - 0 1', 'w').filter((t) => t.kind === 'pin')).toEqual([]);
    // knight in front of the queen IS a pin
    expect(lineTactics('4k3/4q3/4n3/8/8/8/8/4R1K1 w - - 0 1', 'w')).toMatchObject([{ kind: 'pin', front: 'e6', back: 'e7' }]);
  });
  it('a "pin" by a piece that is simply taken does not count', () => {
    // Bb5 would pin the knight to the king, but the a6 pawn takes the bishop
    expect(moveFacts('4k3/8/p1n5/8/8/8/8/4KB2 w - - 0 1', 'f1b5')?.lineTactic).toBeUndefined();
  });
});

describe('skewers', () => {
  it('finds king skewers and explains them', () => {
    for (const id of ['NTIrG', 'Asb2S', 'twued']) {
      const f = fx(id);
      expect(moveFacts(f.fen, f.pv[0])?.lineTactic).toMatchObject({ kind: 'skewer', frontPiece: 'k' });
      expect(why(f)).toContain('A skewer');
      expect(idea(f)).toContain('skewer');
    }
    expect(why(fx('NTIrG'))).toContain('the queen on e3 behind it');
  });
  it('a skewer that wins nothing (back piece defended and cheaper) does not count', () => {
    // Rb8+ skewers the king and the a8... the knight on h8 is defended by the g6 pawn? no: by the f7 pawn
    expect(moveFacts('7n/4kp2/8/8/8/8/8/1R4K1 w - - 0 1', 'b1b7')?.lineTactic?.kind).not.toBe('skewer');
  });
});

describe('back rank', () => {
  it('names back-rank mates, in one and at the end of a line', () => {
    expect(why(fx('VkX99'))).toContain('Back-rank mate');
    expect(why(fx('Quago'))).toContain('back-rank mate');
    expect(why(fx('nNVbz'))).toMatch(/sacrifice.*back-rank mate/);
    expect(idea(fx('Quago'))).toContain('back-rank checkmate');
  });
  it('static checks', () => {
    expect(backRankWeak('6k1/5ppp/8/8/8/8/8/R5K1 b - - 0 1', 'b')).toBe(true);
    expect(backRankWeak('6k1/5pp1/7p/8/8/8/8/R5K1 b - - 0 1', 'b')).toBe(false); // has a window on h7
    expect(isBackRankMate('R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1')).toBe(true);
    expect(isBackRankMate('6k1/5pQp/6pB/8/8/8/8/6K1 b - - 0 1')).toBe(false); // mate, but not on the back rank by a rook/queen
  });
});

describe('trapped pieces and removing the defender', () => {
  it('trapped queen', () => {
    const f = fx('MFbbM');
    expect(moveFacts(f.fen, f.pv[0])?.trapped).toEqual({ square: 'h3', piece: 'q' });
    expect(why(f)).toContain('queen on h3 is trapped');
    expect(trappedPieces('r4r1k/pppn1ppp/4p1b1/8/2BPP3/2N2P1q/PP3K2/R2Q3R b - - 5 18')).toEqual(['h3']);
  });
  it('removing the defender', () => {
    const f = fx('KsVsl');
    expect(removesDefender(f.fen, f.pv)).toMatchObject({ defender: 'q', from: 'd6', target: 'e7', targetPiece: 'n' });
    expect(why(f)).toContain('removes the defender');
    expect(why(fx('NCsvA'))).toContain('guarding the rook on c8');
    expect(idea(f)).toContain('guarding the knight on e7');
  });
});

describe('hints for quiet moves (AUDIT: misleading "piece not defended")', () => {
  it('does not point at a loose piece that the best move ignores', () => {
    const f = fx('4n6gQ'); // a3!: the b6 knight is loose but the point is the passed pawn
    expect(idea(f)).not.toContain('not defended');
    expect(idea(f)).toContain('passed pawn');
  });
});

describe('threats and what a move does wrong', () => {
  it('sees a threat on a defended but bigger piece', () => {
    expect(threatOf('4k3/8/1b6/8/3Q4/4P3/8/4K3 w - - 0 1')).toMatchObject({ kind: 'capture', san: 'Bxd4' });
  });
  it('sees a fork threat', () => {
    expect(threatOf('4k3/8/8/4n3/8/8/7Q/4K3 w - - 0 1')).toMatchObject({ kind: 'fork', san: 'Nf3+' });
  });
  it('whyOpponent names the threat (static and engine)', () => {
    const t = p.whyOpponent({ fen: '4k3/8/1b6/8/3Q4/4P3/8/4K3 w - - 1 2', fenBeforeLast: '4k3/2b5/8/8/3Q4/4P3/8/4K3 b - - 0 1', lastMoveUci: 'c7b6', bestLine: line([]) });
    expect(t).toContain('threatens Bxd4');
    expect(t).toContain('defended, but not enough');
    // engine view: passing would allow ...Qxd1 (threatLine 900 cp worse for White)
    const fen = '3qk3/8/8/8/8/8/8/3QK3 w - - 0 1';
    const e = p.whyOpponent({ fen, fenBeforeLast: '4k3/8/8/3q4/8/8/8/3QK3 b - - 0 1', lastMoveUci: 'd5d8', bestLine: line(['d1d8'], 0), threatLine: line(['d8d1'], -900) });
    expect(e).toContain('threatens Qxd1+');
  });
  it('critique says what is wrong with a weakening move', () => {
    const fen = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
    expect(moveWeakness(fen, 'f2f3')).toContain('weakens your king');
    const t = p.critique({ fenBefore: fen, moveUci: 'f2f3', bestLine: line(['g1f3']), afterLine: line(['b8c6']), verdict: 'inaccuracy' });
    expect(t).toContain('weakens your king');
    expect(moveWeakness('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'g1h3')).toContain('edge');
  });
  it('critique: a move that ignores a threat', () => {
    // White to move, Black threatens Rd1# (back rank); a3 ignores it
    const fen = '3r2k1/5ppp/8/8/8/8/P4PPP/6K1 w - - 0 1';
    const t = p.critique({ fenBefore: fen, moveUci: 'a2a3', bestLine: line(['h2h3']), afterLine: line(['d8d1']), verdict: 'blunder' });
    expect(t).toContain('back rank');
    expect(t).toContain('does not deal with the threat');
  });
});
