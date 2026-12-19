import { ERROR_LABEL, PHASE_LABEL, type ErrorTag, type Phase } from '../review/review';
import { themeLabel } from '../puzzles/types';

export interface GameSummary {
  id: string;
  day: string;
  color: 'w' | 'b';
  elo: number;
  result: 'win' | 'loss' | 'draw' | 'resigned';
  accuracy: number;
  /** one entry per move of mine */
  moves: { phase: Phase; bad: boolean; tag?: ErrorTag }[];
}
export interface ThemeStat { ok: number; total: number }

export interface Insights {
  strengths: string[];
  weaknesses: string[];
  phases: { phase: Phase; label: string; moves: number; bad: number }[];
  errors: { tag: ErrorTag; label: string; n: number }[];
}

const MIN_THEME = 3;
const HIDE = new Set(['opening', 'middlegame', 'endgame', 'short', 'long', 'veryLong', 'oneMove', 'crushing', 'advantage', 'equality']);

export function insightsOf(themeStats: Record<string, ThemeStat>, games: GameSummary[]): Insights {
  const themes = Object.entries(themeStats).filter(([t, s]) => s.total >= MIN_THEME && !HIDE.has(t)).map(([t, s]) => ({ t, rate: s.ok / s.total }));
  const strengths = themes.filter((x) => x.rate >= 0.75).sort((a, b) => b.rate - a.rate).slice(0, 3).map((x) => x.t);
  const weaknesses = themes.filter((x) => x.rate < 0.55).sort((a, b) => a.rate - b.rate).slice(0, 3).map((x) => x.t);

  const ph: Record<Phase, { moves: number; bad: number }> = { opening: { moves: 0, bad: 0 }, middlegame: { moves: 0, bad: 0 }, endgame: { moves: 0, bad: 0 } };
  const er: Partial<Record<ErrorTag, number>> = {};
  for (const g of games)
    for (const m of g.moves) {
      ph[m.phase].moves++;
      if (m.bad) {
        ph[m.phase].bad++;
        if (m.tag) er[m.tag] = (er[m.tag] ?? 0) + 1;
      }
    }
  return {
    strengths,
    weaknesses,
    phases: (Object.keys(ph) as Phase[]).map((p) => ({ phase: p, label: PHASE_LABEL[p], ...ph[p] })),
    errors: (Object.entries(er) as [ErrorTag, number][]).sort((a, b) => b[1] - a[1]).map(([tag, n]) => ({ tag, label: ERROR_LABEL[tag], n })),
  };
}

/** A one-tap "what to practice next" button. */
export interface Practice { label: string; why: string; go: { tab: 'learn' | 'puzzles' | 'play' | 'watch'; theme?: string; unit?: string } }

const THEME_UNIT: Record<string, string> = {
  fork: 'forks', pin: 'pins', skewer: 'skewers', discoveredAttack: 'discovered', hangingPiece: 'hanging',
  mateIn1: 'mates', mateIn2: 'mates', backRankMate: 'mates', capturingDefender: 'remove-defender', trappedPiece: 'retreat',
};
const ERROR_UNIT: Record<ErrorTag, string | null> = { hung: 'hanging', 'missed-mate': 'mates', 'missed-capture': 'cct', 'allowed-tactic': 'cct', opening: 'opening', other: null };

export function practiceNext(ins: Insights, completed: string[], unitTitle: (id: string) => string, firstUnfinished: string | null): Practice[] {
  const out: Practice[] = [];
  for (const t of ins.weaknesses.slice(0, 2)) out.push({ label: `Puzzles: ${themeLabel(t)}`, why: 'You miss these often.', go: { tab: 'puzzles', theme: t } });
  const top = ins.errors[0];
  if (top) {
    const u = ERROR_UNIT[top.tag];
    if (u) out.push({ label: `Lesson: ${unitTitle(u)}`, why: `Your most common game mistake: ${top.label.toLowerCase()}.`, go: { tab: 'learn', unit: u } });
  }
  for (const t of ins.weaknesses) {
    const u = THEME_UNIT[t];
    if (u && !completed.includes(u) && !out.some((o) => o.go.unit === u)) out.push({ label: `Lesson: ${unitTitle(u)}`, why: `Review the idea behind ${themeLabel(t).toLowerCase()}.`, go: { tab: 'learn', unit: u } });
  }
  if (firstUnfinished && !out.some((o) => o.go.unit === firstUnfinished)) out.push({ label: `Next lesson: ${unitTitle(firstUnfinished)}`, why: 'Keep following the path.', go: { tab: 'learn', unit: firstUnfinished } });
  if (!out.length) out.push({ label: 'Play a bot', why: 'Play a few games so I can find your weak spots.', go: { tab: 'play' } });
  return out.slice(0, 4);
}

export interface Suggestion { title: string; sub: string; go: Practice['go'] }
/** The single best next activity for the Home screen. */
/** Until this many Learn units are done, a ~100-rated beginner is sent to the next lesson before any puzzle. */
export const BASICS_UNITS = 4;

export function suggest(a: { dailyDone: boolean; gamesPlayed: number; practice: Practice[]; firstUnfinished: string | null; unitTitle: (id: string) => string; unitsDone?: number }): Suggestion {
  if (a.firstUnfinished && (a.unitsDone ?? BASICS_UNITS) < BASICS_UNITS)
    return { title: `Next lesson: ${a.unitTitle(a.firstUnfinished)}`, sub: 'Learn the basics first: short steps, and you make the moves.', go: { tab: 'learn', unit: a.firstUnfinished } };
  if (!a.dailyDone) return { title: 'Today\'s daily puzzle', sub: 'A fresh puzzle, same for the whole day. +10 bonus XP.', go: { tab: 'puzzles' } };
  const p = a.practice[0];
  if (p && p.go.tab !== 'play') return { title: p.label, sub: p.why, go: p.go };
  if (a.firstUnfinished) return { title: `Next lesson: ${a.unitTitle(a.firstUnfinished)}`, sub: 'Keep following the Learn path.', go: { tab: 'learn', unit: a.firstUnfinished } };
  return { title: a.gamesPlayed ? 'Play another game' : 'Play your first game', sub: 'I will review it and find what to practice.', go: { tab: 'play' } };
}
