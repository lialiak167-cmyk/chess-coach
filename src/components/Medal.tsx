import type { Glyph, Tier } from '../progress/medals';

/** Original glyphs, 24x24, drawn in the medal's dark colour. */
const G: Record<Glyph, React.ReactNode> = {
  puzzle: <path d="M5 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 0 0 4v4H5v-4a2 2 0 1 0 0-4z" />,
  magnify: <><circle cx="10" cy="10" r="5.5" fill="none" stroke="currentColor" strokeWidth="2.8" /><path d="M14.5 14.5L20 20" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" /></>,
  book: <path d="M4 5.5C7 4.5 10 5 12 7c2-2 5-2.5 8-1.5V19c-3-1-6-.5-8 1.5C10 18.5 7 18 4 19z" />,
  map: <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" fillRule="evenodd" />,
  cap: <path d="M2 9l10-5 10 5-10 5zM6 12v5c3 2.5 9 2.5 12 0v-5l-6 3z" />,
  scroll: <path d="M7 4h11a2 2 0 0 1 2 2v1H9v11a2 2 0 0 1-4 0V6a2 2 0 0 1 2-2zM10 9h10v9a2 2 0 0 1-2 2H8a2 2 0 0 0 2-2z" />,
  knight: <path d="M7 20h11v-2c0-3-1-4-2-6 1-1 1-3 0-4l-1-3-2 2c-3 0-6 3-6 6 0 2 2 2 3 1l2-2c-1 3-3 4-3 6z" />,
  trophy: <path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H3c0 4 2 5 4 5M17 6h4c0 4-2 5-4 5M11 14h2v3h3v3H8v-3h3z" />,
  target: <><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2.4" /><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2.4" /><circle cx="12" cy="12" r="1.4" /></>,
  flame: <path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" />,
  bolt: <path d="M13 2L5 13h5l-1 9 8-12h-5z" />,
  chart: <path d="M4 18l5-6 4 3 7-9v4h2V4h-7v2h3l-5 6-4-3-6 7z" />,
  rocket: <path d="M12 2c4 2 6 6 5 11l-2 2H9l-2-2c-1-5 1-9 5-11zM7 14l-3 4 4-1zM17 14l3 4-4-1zM10 18h4l-2 4z" />,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
  crown: <path d="M4 18L3 7l5 4 4-7 4 7 5-4-1 11z" />,
};

/** Illustrated medal: ribbon, rimmed disc, glyph. `got=false` shows a grey locked silhouette. */
export function Medal({ glyph, tier, got = true, size = 64 }: { glyph: Glyph; tier: Tier; got?: boolean; size?: number }) {
  return (
    <svg className={`medal ${got ? '' : 'locked'}`} width={size} height={size * 1.2} viewBox="0 0 64 77" aria-hidden>
      <path d="M17 0h12l7 26H21zM47 0H35l-7 26h14z" fill={`var(--medal-${tier}-dark)`} opacity=".9" />
      <path d="M21 0h8l5 20h-6z" fill="var(--bad)" opacity={got ? 1 : 0} />
      <path d="M43 0h-8l-5 20h6z" fill="var(--bad-edge)" opacity={got ? 1 : 0} />
      <circle cx="32" cy="46" r="26" fill={`var(--medal-${tier}-dark)`} />
      <circle cx="32" cy="44" r="26" fill={`var(--medal-${tier})`} />
      <circle cx="32" cy="44" r="20" fill="none" stroke={`var(--medal-${tier}-dark)`} strokeWidth="2.5" strokeDasharray="2 4" strokeLinecap="round" />
      <path d="M12 36a22 22 0 0 1 28-16" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
      <g transform="translate(18 30)" style={{ color: `var(--medal-${tier}-dark)` }} fill="currentColor">
        <svg width="28" height="28" viewBox="0 0 24 24">{G[glyph]}</svg>
      </g>
    </svg>
  );
}
