// Checks every "move" step of the Learn units with Stockfish (node >= 22): each player move must be (nearly) the engine's best.
// Usage: node scripts/verify-lessons.mjs
import { spawn } from 'node:child_process';
import { Chess } from 'chess.js';

const { UNITS } = await import('../src/learn/units.ts');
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
let bad = 0, n = 0;
for (const unit of UNITS) {
  unit.steps.forEach((s, si) => {
    s._id = `${unit.id}#${si + 1}`;
  });
  for (const s of unit.steps.filter((x) => x.kind === 'move')) {
    n++;
    const c = new Chess(s.fen);
    for (let i = 0; i < s.line.length; i++) {
      const m = s.line[i];
      try {
        if (i % 2 === 0) {
          const best = await search(c.fen());
          const mine = await scoreAfter(c.fen(), m);
          const ok = best.pv === m || mine >= best.score - 40;
          console.log(`${ok ? 'ok ' : 'BAD'} ${s._id} ${m} scores ${mine}; engine best ${best.pv} (${best.score})`);
          if (!ok) bad++;
        }
        c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
      } catch (e) {
        console.log(`ILLEGAL ${s._id} ply ${i}: ${m} (${e.message})`);
        bad++;
        break;
      }
    }
  }
}
sf.kill();
console.log(bad ? `${bad} problems in ${n} steps` : `all ${n} move steps verified`);
process.exit(bad ? 1 : 0);
