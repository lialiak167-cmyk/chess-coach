/** Pure progress rules (no imports from the app, so they are easy to test). */

/** Total XP needed to REACH level `l` (level 1 = 0 XP, 2 = 100, 3 = 300, 4 = 600 ...). */
export const xpForLevel = (l: number) => 50 * l * (l - 1);

export function levelOf(xp: number): { level: number; into: number; need: number } {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  return { level, into: xp - xpForLevel(level), need: xpForLevel(level + 1) - xpForLevel(level) };
}

export const XP = { puzzleClean: 10, puzzleHint: 5, puzzleFail: 1, rated: 2, daily: 10, unit: 50, drill: 20, game: 20, win: 30, draw: 10, lessonStep: 5 } as const;

export const puzzleXp = (score: number, rated: boolean) =>
  (score >= 1 ? XP.puzzleClean : score >= 0.5 ? XP.puzzleHint : XP.puzzleFail) + (rated && score >= 0.5 ? XP.rated : 0);

const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dayBefore = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
};

export interface Streak { count: number; best: number; last: string }
/** Call when the player does anything useful today. */
export function bumpStreak(s: Streak, today: string): Streak {
  if (s.last === today) return s;
  const count = s.last === dayBefore(today) ? s.count + 1 : 1;
  return { count, best: Math.max(s.best, count), last: today };
}
/** Streak to show: it is lost if neither today nor yesterday was played. */
export const liveStreak = (s: Streak, today: string) => (s.last === today || s.last === dayBefore(today) ? s.count : 0);

export interface Counters {
  puzzles: number; // solved (clean or with hints)
  lessons: number; // finished units
  drills: number; // finished opening lines
  games: number;
  wins: number;
  rushBest: number;
  rating: number; // highest puzzle rating seen
  bestStreak: number;
  xp: number;
  bestAccuracy: number;
}
export const NO_COUNTERS: Counters = { puzzles: 0, lessons: 0, drills: 0, games: 0, wins: 0, rushBest: 0, rating: 0, bestStreak: 0, xp: 0, bestAccuracy: 0 };

export interface Badge { id: string; title: string; icon: string; text: string; got: (c: Counters) => boolean }
export const BADGES: Badge[] = [
  { id: 'first-puzzle', title: 'First puzzle', icon: '🧩', text: 'Solve a puzzle.', got: (c) => c.puzzles >= 1 },
  { id: 'puzzles-25', title: 'Puzzle fan', icon: '🔎', text: 'Solve 25 puzzles.', got: (c) => c.puzzles >= 25 },
  { id: 'puzzles-100', title: 'Puzzle master', icon: '🏅', text: 'Solve 100 puzzles.', got: (c) => c.puzzles >= 100 },
  { id: 'first-unit', title: 'Student', icon: '📘', text: 'Finish a Learn unit.', got: (c) => c.lessons >= 1 },
  { id: 'units-7', title: 'Half way', icon: '🗺', text: 'Finish 7 Learn units.', got: (c) => c.lessons >= 7 },
  { id: 'units-14', title: 'Graduate', icon: '🎓', text: 'Finish all 14 Learn units.', got: (c) => c.lessons >= 14 },
  { id: 'drill-5', title: 'Book worm', icon: '📖', text: 'Drill 5 opening lines.', got: (c) => c.drills >= 5 },
  { id: 'first-game', title: 'First game', icon: '♞', text: 'Finish a game against a bot.', got: (c) => c.games >= 1 },
  { id: 'first-win', title: 'First win', icon: '🏆', text: 'Beat a bot.', got: (c) => c.wins >= 1 },
  { id: 'clean-game', title: 'Sharp', icon: '🎯', text: 'Play a game with 80%+ accuracy.', got: (c) => c.bestAccuracy >= 80 },
  { id: 'streak-3', title: '3-day streak', icon: '🔥', text: 'Practice 3 days in a row.', got: (c) => c.bestStreak >= 3 },
  { id: 'streak-7', title: 'Week streak', icon: '🔥', text: 'Practice 7 days in a row.', got: (c) => c.bestStreak >= 7 },
  { id: 'rush-10', title: 'Rusher', icon: '⚡', text: 'Score 10 in Puzzle Rush.', got: (c) => c.rushBest >= 10 },
  { id: 'rating-800', title: 'Rating 800', icon: '📈', text: 'Reach puzzle rating 800.', got: (c) => c.rating >= 800 },
  { id: 'rating-1200', title: 'Rating 1200', icon: '🚀', text: 'Reach puzzle rating 1200.', got: (c) => c.rating >= 1200 },
  { id: 'xp-1000', title: '1000 XP', icon: '⭐', text: 'Earn 1000 XP.', got: (c) => c.xp >= 1000 },
];
export const newBadges = (c: Counters, have: string[]) => BADGES.filter((b) => !have.includes(b.id) && b.got(c));

/** Stars (1–3) for a finished unit from its move-step scores (1 clean, 0.5 with hints, 0 with mistakes / solution). */
export function starsFor(scores: number[]): 1 | 2 | 3 {
  if (!scores.length) return 3;
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return avg >= 0.85 ? 3 : avg >= 0.5 ? 2 : 1;
}
