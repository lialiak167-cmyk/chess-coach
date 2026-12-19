import { rowToPuzzle, type Puzzle, type PuzzleRow } from './types';

let cache: Promise<Puzzle[]> | null = null;

/** Loads public/puzzles/puzzles.json once (also cached offline by the service worker). */
export function loadPuzzles(): Promise<Puzzle[]> {
  cache ??= fetch(`${import.meta.env.BASE_URL}puzzles/puzzles.json`)
    .then((r) => {
      if (!r.ok) throw new Error('puzzles missing');
      return r.json() as Promise<PuzzleRow[]>;
    })
    .then((rows) => rows.map(rowToPuzzle))
    .catch((e) => {
      cache = null;
      throw e;
    });
  return cache;
}

export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Same puzzle for everybody on a given day: an easy one (the owner is a beginner) picked by a date hash. */
export function dailyPuzzle(all: Puzzle[], day = todayKey()): Puzzle | null {
  if (!all.length) return null;
  const pool = all.filter((p) => p.rating >= 400 && p.rating <= 900);
  const list = pool.length >= 10 ? pool : all;
  let h = 0;
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}

/** Unsolved puzzle closest to `target` (random among the nearest few so it does not repeat). */
export function pickNear(all: Puzzle[], target: number, exclude: Set<string>, themed?: string): Puzzle | null {
  let pool = all.filter((p) => !exclude.has(p.id) && (!themed || p.themes.includes(themed)));
  if (!pool.length) pool = all.filter((p) => !themed || p.themes.includes(themed));
  if (!pool.length) return null;
  const sorted = [...pool].sort((a, b) => Math.abs(a.rating - target) - Math.abs(b.rating - target));
  return sorted[Math.floor(Math.random() * Math.min(5, sorted.length))];
}

export function themeCounts(all: Puzzle[]): [string, number][] {
  const m = new Map<string, number>();
  for (const p of all) for (const t of p.themes) m.set(t, (m.get(t) ?? 0) + 1);
  const HIDE = new Set(['short', 'long', 'veryLong', 'oneMove', 'crushing', 'advantage', 'equality', 'master', 'masterVsMaster', 'superGM']);
  return [...m.entries()].filter(([t, n]) => n >= 3 && !HIDE.has(t)).sort((a, b) => b[1] - a[1]);
}
