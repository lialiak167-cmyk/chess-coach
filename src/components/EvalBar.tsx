import { winPct } from '../coach/classify';
import { MATE_CP } from '../engine/engine';

/** Vertical bar: the light part is White's share. cp is from White's point of view. */
export function EvalBar({ cp, mate, orientation = 'white' }: { cp: number; mate?: number | null; orientation?: 'white' | 'black' }) {
  const white = winPct(cp);
  const label = mate ? `M${Math.abs(mate)}` : Math.abs(cp) >= MATE_CP - 100 ? 'M' : (Math.abs(cp) / 100).toFixed(1);
  const whiteAhead = cp >= 0;
  return (
    <div className={`evalbar ${orientation === 'black' ? 'flip' : ''}`} aria-label={`Evaluation ${cp / 100}`}>
      <div className="evalbar-white" style={{ height: `${white}%` }} />
      <span className={`evalbar-label ${whiteAhead ? 'at-white' : 'at-black'}`}>{label}</span>
    </div>
  );
}
