// Checks every puzzle in public/puzzles/puzzles.json with Stockfish (node): each player move must be (nearly) the engine's best.
// Usage: node scripts/verify-puzzles.mjs [maxCount]
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const rows = JSON.parse(readFileSync('public/puzzles/puzzles.json', 'utf8')).slice(0, Number(process.argv[2] ?? 1e9));
const sf = spawn('node', ['node_modules/stockfish/bin/stockfish-19-lite-single.js']);
let buf = '';
const waiters = [];
sf.stdout.on('data', (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i).trim();
    buf = buf.slice(i + 1);
    if (process.env.DBG) console.error('<', line.slice(0, 400));
    [...waiters].forEach((w) => w(line));
  }
});
const send = (c) => sf.stdin.write(c + '\n');
function search(fen) {
  return new Promise((resolve, reject) => {
    let last = null;
    const t = setTimeout(() => { waiters.splice(waiters.indexOf(w), 1); reject(new Error('engine timeout / bad FEN')); }, 20000);
    const w = (l) => {
      if (l.startsWith('info') && l.includes(' score ')) {
        const mate = l.match(/score mate (-?\d+)/);
        const cp = l.match(/score cp (-?\d+)/);
        const pv = l.split(' pv ')[1]?.split(' ')[0];
        const mpv = Number(l.match(/multipv (\d+)/)?.[1] ?? 1);
        if (mpv === 1) last = { score: mate ? Math.sign(Number(mate[1])) * (10000 - Math.abs(Number(mate[1]))) : Number(cp[1]), pv };
      } else if (l.startsWith('bestmove')) {
        clearTimeout(t);
        waiters.splice(waiters.indexOf(w), 1);
        resolve(last);
      }
    };
    waiters.push(w);
    send(`position fen ${fen}`);
    send('go depth 14');
  });
}
// score of the position after `uci`, from the mover's point of view
async function scoreAfter(fen, uci) {
  const c = new Chess(fen);
  c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  if (c.isCheckmate()) return 10000;
  if (c.isGameOver()) return 0;
  return -(await search(c.fen())).score;
}
await new Promise((r) => { const w = (l) => { if (l === 'readyok') { waiters.splice(waiters.indexOf(w), 1); r(); } }; waiters.push(w); send('uci'); send('isready'); });
let bad = 0;
for (const [id, fen, , moves, rating] of rows) {
  const c = new Chess(fen);
  const ms = moves.split(' ');
  for (let i = 0; i < ms.length; i++) {
    const m = ms[i];
    let ok = true;
    try {
      if (i % 2 === 0) {
        const best = await search(c.fen());
        const mine = await scoreAfter(c.fen(), m);
        ok = best.pv === m || mine >= best.score - 40;
        if (!ok) console.log(`BAD ${id} ply ${i}: ${m} scores ${mine}, engine prefers ${best.pv} (${best.score})`);
      }
      c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
    } catch (e) {
      ok = false;
      console.log(`ILLEGAL ${id} ply ${i}: ${m} (${e.message})`);
    }
    if (!ok) { bad++; break; }
  }
}
sf.kill();
console.log(bad ? `${bad} puzzles failed` : `all ${rows.length} puzzles verified`);
process.exit(bad ? 1 : 0);
