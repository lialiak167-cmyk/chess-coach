import { describe, expect, it } from 'vitest';
import { BADGES, NO_COUNTERS, bumpStreak, dayBefore, levelOf, liveStreak, newBadges, puzzleXp, xpForLevel } from './xp';
import { insightsOf, practiceNext, suggest, type GameSummary } from './insights';
import { accuracyOf, errorTag, moveAccuracy, phaseOf, reviewMove } from '../review/review';

describe('xp & levels', () => {
  it('levels rise with xp', () => {
    expect(levelOf(0).level).toBe(1);
    expect(levelOf(99).level).toBe(1);
    expect(levelOf(100).level).toBe(2);
    expect(levelOf(xpForLevel(5)).level).toBe(5);
    expect(levelOf(150)).toEqual({ level: 2, into: 50, need: 200 });
  });
  it('puzzle xp', () => {
    expect(puzzleXp(1, false)).toBe(10);
    expect(puzzleXp(1, true)).toBe(12);
    expect(puzzleXp(0.5, false)).toBe(5);
    expect(puzzleXp(0, true)).toBe(1);
  });
});

describe('streak', () => {
  it('counts consecutive days and resets after a gap', () => {
    let s = bumpStreak({ count: 0, best: 0, last: '' }, '2026-03-01');
    expect(s.count).toBe(1);
    s = bumpStreak(s, '2026-03-01');
    expect(s.count).toBe(1);
    s = bumpStreak(s, '2026-03-02');
    expect(s.count).toBe(2);
    s = bumpStreak(s, '2026-03-05');
    expect(s).toEqual({ count: 1, best: 2, last: '2026-03-05' });
  });
  it('crosses month and year ends', () => {
    expect(dayBefore('2026-03-01')).toBe('2026-02-28');
    expect(dayBefore('2026-01-01')).toBe('2025-12-31');
  });
  it('shows 0 when the streak is stale', () => {
    const s = { count: 4, best: 4, last: '2026-03-01' };
    expect(liveStreak(s, '2026-03-02')).toBe(4);
    expect(liveStreak(s, '2026-03-03')).toBe(0);
  });
});

describe('badges', () => {
  it('are unique and awarded once', () => {
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
    const c = { ...NO_COUNTERS, puzzles: 1 };
    expect(newBadges(c, []).map((b) => b.id)).toEqual(['first-puzzle']);
    expect(newBadges(c, ['first-puzzle'])).toEqual([]);
  });
});

describe('review', () => {
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  it('phases', () => {
    expect(phaseOf(START)).toBe('opening');
    expect(phaseOf('4k3/8/8/8/8/8/4P3/4K2R w - - 0 40')).toBe('endgame');
    expect(phaseOf('r1bq1rk1/pp2bppp/2n1pn2/3p4/3P4/2N1PN2/PP2BPPP/R1BQ1RK1 w - - 0 14')).toBe('middlegame');
  });
  it('accuracy falls as the drop grows', () => {
    expect(moveAccuracy(0)).toBeGreaterThan(95);
    expect(moveAccuracy(30)).toBeLessThan(moveAccuracy(10));
    expect(accuracyOf([])).toBe(100);
  });
  it('classifies a hung queen as a blunder with the "hung" tag', () => {
    // white queen d1 -> d5? black pawn on e6 takes. Best was a quiet move.
    const fen = '4k3/8/4p3/8/8/8/8/3QK3 w - - 0 1';
    const best = { cp: 900, mate: null, depth: 10, pv: ['e1e2'] };
    const after = { cp: -50, mate: null, depth: 10, pv: ['e6d5'] };
    const r = reviewMove(fen, 'd1d5', best, after, 1);
    expect(r.verdict).toBe('blunder');
    expect(r.tag).toBe('hung');
    expect(r.bestSan).toBe('Ke2');
  });
  it('tags a missed mate', () => {
    const fen = '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1';
    const best = { cp: 9990, mate: 1, depth: 10, pv: ['a1a8'] };
    const after = { cp: 0, mate: null, depth: 10, pv: ['g8f8'] };
    expect(errorTag(fen, 'e1e2', best, after, 'middlegame')).toBe('missed-mate');
  });
});

describe('insights', () => {
  const games: GameSummary[] = [
    { id: '1', day: '2026-01-01', color: 'w', elo: 400, result: 'loss', accuracy: 50, moves: [
      { phase: 'opening', bad: false }, { phase: 'middlegame', bad: true, tag: 'hung' }, { phase: 'middlegame', bad: true, tag: 'hung' }, { phase: 'endgame', bad: false },
    ] },
  ];
  it('finds strengths, weaknesses, phases and errors', () => {
    const ins = insightsOf({ fork: { ok: 4, total: 4 }, pin: { ok: 1, total: 5 }, skewer: { ok: 0, total: 1 } }, games);
    expect(ins.strengths).toEqual(['fork']);
    expect(ins.weaknesses).toEqual(['pin']);
    expect(ins.phases.find((p) => p.phase === 'middlegame')).toMatchObject({ moves: 2, bad: 2 });
    expect(ins.errors[0]).toMatchObject({ tag: 'hung', n: 2 });
  });
  it('turns them into one-tap practice and a Home suggestion', () => {
    const ins = insightsOf({ pin: { ok: 1, total: 5 } }, games);
    const title = (id: string) => id;
    const pr = practiceNext(ins, [], title, 'values');
    expect(pr[0].go).toEqual({ tab: 'puzzles', theme: 'pin' });
    expect(pr.some((p) => p.go.unit === 'hanging')).toBe(true);
    expect(suggest({ dailyDone: false, gamesPlayed: 1, practice: pr, firstUnfinished: 'values', unitTitle: title }).go.tab).toBe('puzzles');
    // AUDIT H7: a beginner who has not done the basics is sent to the next lesson first
    expect(suggest({ dailyDone: false, gamesPlayed: 0, practice: pr, firstUnfinished: 'values', unitTitle: title, unitsDone: 0 }).go).toEqual({ tab: 'learn', unit: 'values' });
    expect(suggest({ dailyDone: false, gamesPlayed: 0, practice: pr, firstUnfinished: 'forks', unitTitle: title, unitsDone: 5 }).go.tab).toBe('puzzles');
    expect(suggest({ dailyDone: true, gamesPlayed: 1, practice: pr, firstUnfinished: 'values', unitTitle: title }).go).toEqual({ tab: 'puzzles', theme: 'pin' });
    expect(practiceNext(insightsOf({}, []), [], title, null)[0].go.tab).toBe('play');
  });
});
