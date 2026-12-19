// Tiny Stockfish (node) helper for the verify-* scripts. Scores are from the side to move's point of view
// (mate = +/-(10000 - n)).
import { spawn } from 'node:child_process';
import { Chess } from 'chess.js';

export async function openEngine(depth = 14) {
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
  const drop = (w) => waiters.splice(waiters.indexOf(w), 1);
  await new Promise((r) => { const w = (l) => { if (l === 'readyok') { drop(w); r(); } }; waiters.push(w); send('uci'); send('isready'); });

  /** Best move and score of `fen` ({ score, pv } with pv = first move UCI). */
  function search(fen) {
    return new Promise((resolve, reject) => {
      let last = null;
      const t = setTimeout(() => { drop(w); reject(new Error('engine timeout / bad FEN')); }, 20000);
      const w = (l) => {
        if (l.startsWith('info') && l.includes(' score ')) {
          const mate = l.match(/score mate (-?\d+)/);
          const cp = l.match(/score cp (-?\d+)/);
          const pv = l.split(' pv ')[1]?.split(' ')[0];
          const mpv = Number(l.match(/multipv (\d+)/)?.[1] ?? 1);
          if (mpv === 1) last = { score: mate ? Math.sign(Number(mate[1])) * (10000 - Math.abs(Number(mate[1]))) : Number(cp[1]), pv };
        } else if (l.startsWith('bestmove')) {
          clearTimeout(t);
          drop(w);
          resolve(last ?? { score: 0, pv: null });
        }
      };
      waiters.push(w);
      send(`position fen ${fen}`);
      send(`go depth ${depth}`);
    });
  }
  /** Score of the position after `uci`, from the MOVER's point of view. */
  async function scoreAfter(fen, uci) {
    const c = new Chess(fen);
    c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    if (c.isCheckmate()) return 10000;
    if (c.isGameOver()) return 0;
    return -(await search(c.fen())).score;
  }
  return { search, scoreAfter, close: () => sf.kill() };
}
