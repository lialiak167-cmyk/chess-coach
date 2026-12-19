import { Coach } from './Coach';

/** Home header: rolling green hills, floating chess pieces, and a waving Professor Hoot. */
export function Hero() {
  return (
    <div className="hero">
      <svg className="hero-art" viewBox="0 0 390 170" preserveAspectRatio="xMidYMax slice" aria-hidden>
        <defs>
          <linearGradient id="hero-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--bg-deep)" />
            <stop offset="1" stopColor="var(--surface)" />
          </linearGradient>
        </defs>
        <rect width="390" height="170" fill="url(#hero-sky)" />
        {/* stars / sparkles */}
        <g fill="var(--gold)">
          <path d="M176 34l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
          <path d="M338 22l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z" />
          <circle cx="300" cy="60" r="2.5" /><circle cx="90" cy="70" r="2" /><circle cx="210" cy="26" r="2" />
        </g>
        {/* hills */}
        <path d="M0 120Q80 84 170 112T390 96V170H0z" fill="var(--surface-2)" />
        <path d="M0 144Q100 112 200 140T390 126V170H0z" fill="var(--green)" opacity=".85" />
        <path d="M0 160Q120 138 230 158T390 150V170H0z" fill="var(--green-edge)" />
        {/* a pawn and a knight standing on the hill */}
        <g fill="var(--text)" stroke="var(--edge)" strokeWidth="2" strokeLinejoin="round">
          <g transform="translate(286 92)">
            <circle cx="15" cy="9" r="8" />
            <path d="M8 18h14l3 18H5zM1 40h28v7H1z" />
          </g>
          <g transform="translate(330 98) scale(.9)">
            <path d="M6 48h30v-8c0-10-4-14-8-18l3-4-8-2-12 8c-3 2-3 6 0 7l8-3-7 10c-4 6-6 8-6 10z" fill="var(--gold)" />
          </g>
        </g>
      </svg>
      <div className="hero-text">
        <h1>Hoot hoot!</h1>
        <p>Ready for some chess?</p>
      </div>
      <Coach size={104} mood="waving" />
    </div>
  );
}
