// Checks every "move" step of the Learn units with Stockfish (node >= 22):
//  - each player move must be (nearly) the engine's best;
//  - each scripted opponent reply must be a reasonable defence: at most 150 cp worse than the engine's best reply
//    (AUDIT: the skewer lesson's "...Kf7" was a blunder, which made a trade look like a win). Replies that are meant
//    to be mistakes (the trap in a trap lesson) go in ALLOWED_BLUNDERS with the reason.
// Usage: node scripts/verify-lessons.mjs
import { Chess } from 'chess.js';
import { openEngine } from './lib/stockfish.mjs';

const REPLY_MARGIN = 150;
/** `unitId#step:replyUci` -> why this weak reply is intended. */
const ALLOWED_BLUNDERS = {
  'traps#2:g4d1': "Legal's mate: grabbing the queen is the trap the lesson teaches (best is ...dxe5).",
};

const { UNITS } = await import('../src/learn/units.ts');
const sf = await openEngine(14);
let bad = 0, n = 0, replies = 0;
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
        const best = await sf.search(c.fen());
        const mine = await sf.scoreAfter(c.fen(), m);
        if (i % 2 === 0) {
          const ok = best.pv === m || mine >= best.score - 40;
          console.log(`${ok ? 'ok ' : 'BAD'} ${s._id} ${m} scores ${mine}; engine best ${best.pv} (${best.score})`);
          if (!ok) bad++;
        } else {
          replies++;
          const key = `${s._id}:${m}`;
          const loss = best.score - mine;
          const ok = best.pv === m || loss <= REPLY_MARGIN;
          const allowed = !ok && ALLOWED_BLUNDERS[key];
          console.log(`${ok ? 'ok ' : allowed ? 'ok*' : 'BAD'} ${s._id} reply ${m} scores ${mine}; best defence ${best.pv} (${best.score})${allowed ? ` — allowed: ${allowed}` : !ok ? ` — ${loss} cp worse than the best defence` : ''}`);
          if (!ok && !allowed) bad++;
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
sf.close();
console.log(bad ? `${bad} problems in ${n} steps` : `all ${n} move steps verified (${replies} opponent replies checked)`);
process.exit(bad ? 1 : 0);
