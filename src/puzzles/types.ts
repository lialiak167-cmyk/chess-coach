/** A puzzle, already converted for the app: `fen` is the position with the PLAYER to move. */
export interface Puzzle {
  id: string;
  fen: string;
  last: string; // opponent's set-up move (UCI) that led to `fen`, '' if unknown
  solution: string[]; // UCI: player move, opponent reply, player move, ...
  rating: number;
  themes: string[];
}
/** Compact on-disk row: [id, fen, last, "uci uci ...", rating, "theme theme"] */
export type PuzzleRow = [string, string, string, string, number, string];

export const rowToPuzzle = ([id, fen, last, sol, rating, themes]: PuzzleRow): Puzzle => ({
  id,
  fen,
  last,
  solution: sol.split(' '),
  rating,
  themes: themes ? themes.split(' ') : [],
});

export const THEME_LABEL: Record<string, string> = {
  mateIn1: 'Mate in 1',
  mateIn2: 'Mate in 2',
  fork: 'Forks',
  pin: 'Pins',
  skewer: 'Skewers',
  hangingPiece: 'Hanging pieces',
  discoveredAttack: 'Discovered attacks',
  backRankMate: 'Back-rank mate',
  smotheredMate: 'Smothered mate',
  attraction: 'Attraction',
  deflection: 'Deflection',
  sacrifice: 'Sacrifices',
  trappedPiece: 'Trapped pieces',
  promotion: 'Promotion',
  advancedPawn: 'Advanced pawns',
  endgame: 'Endgames',
  opening: 'Openings',
  middlegame: 'Middlegames',
  defensiveMove: 'Defence',
  quietMove: 'Quiet moves',
  exposedKing: 'Exposed king',
  capturingDefender: 'Remove the defender',
};
export const themeLabel = (t: string) => THEME_LABEL[t] ?? t.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
