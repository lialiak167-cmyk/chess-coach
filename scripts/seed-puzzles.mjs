// Small hand-written fallback puzzle set (used when the Lichess download is unavailable).
// Output uses the same compact format as scripts/build-puzzles.mjs:
//   [id, fen (player to move), lastMoveUci (opponent's move that led here, may be ''), solution UCI moves (space separated;
//    player move, opponent reply, player move, ...), rating, themes (space separated)]
// Run: node scripts/seed-puzzles.mjs && node scripts/verify-puzzles.mjs
import { writeFileSync, mkdirSync } from 'node:fs';

const raw = [
  ['6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'a1a8', 'mateIn1 backRankMate', 400],
  ['7k/8/6K1/8/8/8/8/1Q6 w - - 0 1', 'b1b8', 'mateIn1', 400],
  ['k7/8/1K6/8/8/8/8/7R w - - 0 1', 'h1h8', 'mateIn1', 400],
  ['r5k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1', 'a8a1', 'mateIn1 backRankMate', 450],
  ['6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', 'g5f7', 'mateIn1 smotheredMate', 700],
  ['r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', 'h5f7', 'mateIn1 opening', 500],
  ['rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', 'd8h4', 'mateIn1 opening', 450],
  ['4k3/8/8/3q4/8/4N3/8/4K3 w - - 0 1', 'e3d5', 'hangingPiece', 400],
  ['r3k3/8/4N3/8/8/8/8/4K3 w - - 0 1', 'e6c7 e8d7 c7a8', 'fork', 600],
  ['1q6/8/3k4/8/8/8/8/2B1K3 w - - 0 1', 'c1f4 d6d7 f4b8', 'skewer', 750],
  ['4k3/1q6/8/8/4B3/8/8/4R1K1 w - - 0 1', 'e4b7', 'discoveredAttack', 800],
  ['8/P5k1/8/8/8/8/8/6K1 w - - 0 1', 'a7a8q', 'promotion advancedPawn', 350],
];

const rows = raw.map(([fen, moves, themes, rating], i) => [`seed${String(i + 1).padStart(2, '0')}`, fen, '', moves, rating, themes]);
mkdirSync('public/puzzles', { recursive: true });
writeFileSync('public/puzzles/puzzles.json', JSON.stringify(rows));
console.log(`wrote ${rows.length} seed puzzles`);
