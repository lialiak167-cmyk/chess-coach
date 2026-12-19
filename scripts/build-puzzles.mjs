// Builds public/puzzles/puzzles.json (~5,000 puzzles rated 400-1800, spread over themes) from the Lichess puzzle database (CC0).
//   curl -LO https://database.lichess.org/lichess_db_puzzle.csv.zst
//   node scripts/build-puzzles.mjs lichess_db_puzzle.csv.zst [count=5000]
// Also accepts the decompressed .csv, or '-' to read CSV from stdin. Node's built-in zstd stops after the first frame of this
// multi-frame file, so the most reliable route is:  zstd -dc lichess_db_puzzle.csv.zst | node scripts/build-puzzles.mjs - Row format: [id, fen, lastMoveUci, solutionUci, rating, themes]
// fen = position AFTER the opponent's set-up move (player to move); solutionUci starts with the player's move.
import { createReadStream, writeFileSync, mkdirSync, openSync, readSync, closeSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { createZstdDecompress } from 'node:zlib';
import { Chess } from 'chess.js';

const [file, countArg] = process.argv.slice(2);
if (!file) throw new Error('usage: node scripts/build-puzzles.mjs <csv|csv.zst> [count]');
const TARGET = Number(countArg ?? 5000);
const THEMES = ['mateIn1', 'mateIn2', 'fork', 'pin', 'skewer', 'hangingPiece', 'discoveredAttack', 'backRankMate', 'attraction', 'deflection',
  'sacrifice', 'trappedPiece', 'promotion', 'endgame', 'opening', 'middlegame', 'defensiveMove', 'quietMove', 'exposedKing', 'capturingDefender'];
const BANDS = [[400, 700], [700, 1000], [1000, 1300], [1300, 1800]];

// Lichess files start with a zstd "skippable frame" (magic 0x184D2A5x + 4-byte size) that Node's decoder rejects: skip it.
let start = 0;
if (file !== '-' && file.endsWith('.zst')) {
  const head = Buffer.alloc(8);
  const fd = openSync(file, 'r');
  readSync(fd, head, 0, 8, 0);
  closeSync(fd);
  if (((head.readUInt32LE(0) & 0xfffffff0) >>> 0) === 0x184d2a50) start = 8 + head.readUInt32LE(4);
}
let input = file === '-' ? process.stdin : createReadStream(file, { start });
if (file.endsWith('.zst')) input = input.pipe(createZstdDecompress());
const pool = new Map(); // theme -> band -> rows
for (const t of THEMES) pool.set(t, BANDS.map(() => []));

let n = 0;
for await (const line of createInterface({ input })) {
  if (n++ === 0) continue; // header
  const [id, fen, moves, rating, rd, pop, plays, themes] = line.split(',');
  const r = Number(rating);
  if (r < 400 || r > 1800 || Number(rd) > 90 || Number(pop) < 85 || Number(plays) < 300) continue;
  const th = themes.split(' ');
  const mine = THEMES.filter((t) => th.includes(t));
  if (!mine.length) continue;
  // put the puzzle in its rarest-looking theme bucket (the one with the fewest candidates so far)
  const theme = mine.reduce((a, b) => (pool.get(a).flat().length <= pool.get(b).flat().length ? a : b));
  const band = BANDS.findIndex(([lo, hi]) => r >= lo && r < hi);
  if (band < 0) continue;
  const bucket = pool.get(theme)[band];
  if (bucket.length < 4000) bucket.push([id, fen, moves, r, th]);
}

// deterministic spread: round-robin over theme x band
const rnd = (() => { let s = 12345; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); })();
for (const bands of pool.values()) for (const b of bands) b.sort(() => rnd() - 0.5);
const out = [];
const seen = new Set();
for (let round = 0; out.length < TARGET; round++) {
  let added = false;
  for (const bands of pool.values())
    for (const b of bands) {
      const p = b[round];
      if (!p || seen.has(p[0]) || out.length >= TARGET) continue;
      const [id, fen, moves, r, th] = p;
      const ms = moves.split(' ');
      try {
        const c = new Chess(fen);
        c.move({ from: ms[0].slice(0, 2), to: ms[0].slice(2, 4), promotion: ms[0][4] });
        seen.add(id);
        out.push([id, c.fen(), ms[0], ms.slice(1).join(' '), r, th.join(' ')]);
        added = true;
      } catch { /* skip malformed */ }
    }
  if (!added) break;
}
out.sort((a, b) => a[4] - b[4]);
mkdirSync('public/puzzles', { recursive: true });
writeFileSync('public/puzzles/puzzles.json', JSON.stringify(out));
console.log(`wrote ${out.length} puzzles`);
