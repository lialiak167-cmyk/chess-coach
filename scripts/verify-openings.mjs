// Sanity-checks the drilled opening lines with Stockfish (node >= 22): no book move may lose more than ~70 cp compared with the engine's best.
// Trap lines are skipped on purpose (they contain deliberate mistakes). Usage: node scripts/verify-openings.mjs
import { spawn } from 'node:child_process';
import { Chess } from 'chess.js';

const { COURSES } = await import('../src/openings/courses.ts');
const sf = spawn('node', ['node_modules/stockfish/bin/stockfish-19-lite-single.js']);
let buf = '';
const waiters = [];
sf.stdout.on('data', (d) => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i).trim();
    buf = buf.slice(i + 1);
    [...waiters].forEach((w) => w(line));
  }
});
const send = (c) => sf.stdin.write(c + '\n');
// score for the side to move
function search(fen) {
  return new Promise((resolve) => {
    let last = 0;
    const w = (l) => {
      if (l.startsWith('info') && l.includes(' score ') && / multipv 1 /.test(l)) {
        const mate = l.match(/score mate (-?\d+)/);
        const cp = l.match(/score cp (-?\d+)/);
        last = mate ? Math.sign(Number(mate[1])) * 10000 : Number(cp[1]);
      } else if (l.startsWith('bestmove')) {
        waiters.splice(waiters.indexOf(w), 1);
        resolve(last);
      }
    };
    waiters.push(w);
    send(`position fen ${fen}`);
    send('go depth 12');
  });
}
await new Promise((r) => { const w = (l) => { if (l === 'readyok') { waiters.splice(waiters.indexOf(w), 1); r(); } }; waiters.push(w); send('uci'); send('setoption name MultiPV value 1'); send('isready'); });
let bad = 0, n = 0;
for (const c of COURSES)
  for (const line of c.lines) {
    const chess = new Chess();
    for (const [san] of line.moves) {
      const before = await search(chess.fen());
      const m = chess.move(san.replace(/[!?]+$/, ''));
      const after = chess.isCheckmate() ? 10000 : -(await search(chess.fen()));
      n++;
      if (after < before - 70) {
        bad++;
        console.log(`WEAK ${c.id}/${line.id}: ${san} loses ${before - after} cp (${before} -> ${after})`);
      }
    }
  }
sf.kill();
console.log(bad ? `${bad} weak moves in ${n} book moves` : `all ${n} book moves are sound`);
process.exit(bad ? 1 : 0);
