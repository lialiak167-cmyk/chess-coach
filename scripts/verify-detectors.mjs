// Checks the tactic-detector fixtures (src/coach/tacticFixtures.ts) with Stockfish: every move of the player's side in
// `pv` must be (nearly) the engine's best, so the tests explain moves that really are good.
// Usage: node scripts/verify-detectors.mjs
import { Chess } from 'chess.js';
import { openEngine } from './lib/stockfish.mjs';

const { TACTIC_FIXTURES } = await import('../src/coach/tacticFixtures.ts');
const sf = await openEngine(16);
let bad = 0;
for (const fx of TACTIC_FIXTURES) {
  const c = new Chess(fx.fen);
  for (let i = 0; i < fx.pv.length; i++) {
    const m = fx.pv[i];
    if (i % 2 === 0) {
      const best = await sf.search(c.fen());
      const mine = await sf.scoreAfter(c.fen(), m);
      const ok = best.pv === m || mine >= best.score - 40;
      console.log(`${ok ? 'ok ' : 'BAD'} ${fx.theme.padEnd(14)} ${fx.id} ${m} scores ${mine}; engine best ${best.pv} (${best.score})`);
      if (!ok) bad++;
    }
    c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] });
  }
}
sf.close();
console.log(bad ? `${bad} problems` : `all ${TACTIC_FIXTURES.length} fixtures verified`);
process.exit(bad ? 1 : 0);
