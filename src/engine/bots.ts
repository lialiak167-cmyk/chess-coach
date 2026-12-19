import { Chess } from 'chess.js';
import { getEngine } from './engine';

export interface BotLevel { elo: number; name: string; skill: number; depth: number; randomChance: number }
export const BOTS: BotLevel[] = [
  { elo: 250, name: 'Pip', skill: 0, depth: 1, randomChance: 0.35 },
  { elo: 400, name: 'Bean', skill: 0, depth: 1, randomChance: 0.15 },
  { elo: 600, name: 'Maple', skill: 1, depth: 2, randomChance: 0.05 },
  { elo: 800, name: 'Otto', skill: 3, depth: 3, randomChance: 0 },
  { elo: 1000, name: 'Juniper', skill: 6, depth: 4, randomChance: 0 },
  { elo: 1250, name: 'Rook', skill: 10, depth: 6, randomChance: 0 },
  { elo: 1500, name: 'Atlas', skill: 14, depth: 8, randomChance: 0 },
];

/** Returns the bot's move in UCI. */
export async function botMove(fen: string, level: BotLevel): Promise<string> {
  const chess = new Chess(fen);
  const legal = chess.moves({ verbose: true });
  if (Math.random() < level.randomChance) {
    const m = legal[Math.floor(Math.random() * legal.length)];
    return m.from + m.to + (m.promotion ?? '');
  }
  const lines = await getEngine().analyse(fen, { depth: level.depth, skill: level.skill, multipv: level.skill < 5 ? 3 : 1 });
  // low levels: pick among top lines at random for human-like play
  const pick = level.skill < 5 ? lines[Math.floor(Math.random() * Math.min(lines.length, level.skill === 0 ? 3 : 2))] : lines[0];
  return pick.pv[0];
}
