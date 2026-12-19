import type { Region } from '../learn/world';

const pine = (x: number, base: number, h: number, k: number) => (
  <g key={k}>
    <rect x={x - 2} y={base - 6} width="4" height="8" fill="var(--art-trunk)" />
    <path d={`M${x} ${base - h}L${x + h * 0.38} ${base - 4}H${x - h * 0.38}Z`} fill="var(--art-tree)" />
    <path d={`M${x} ${base - h}L${x + h * 0.38} ${base - 4}H${x}Z`} fill="var(--art-tree-dark)" opacity=".55" />
  </g>
);
const house = (x: number, y: number, w: number, k: number) => (
  <g key={k}>
    <rect x={x} y={y} width={w} height={w * 0.7} fill="var(--art-wall)" />
    <path d={`M${x - 4} ${y}L${x + w / 2} ${y - w * 0.5}L${x + w + 4} ${y}Z`} fill="var(--art-roof)" />
    <rect x={x + w * 0.12} y={y + w * 0.18} width={w * 0.22} height={w * 0.22} rx="2" fill="var(--art-window)" />
    <rect x={x + w * 0.58} y={y + w * 0.3} width={w * 0.24} height={w * 0.4} rx="3" fill="var(--art-trunk)" />
  </g>
);
const peak = (x: number, base: number, h: number, w: number, k: number) => (
  <g key={k}>
    <path d={`M${x - w} ${base}L${x} ${base - h}L${x + w} ${base}Z`} fill="var(--art-rock)" />
    <path d={`M${x} ${base - h}L${x + w} ${base}H${x + w * 0.1}Z`} fill="var(--art-rock-dark)" opacity=".6" />
    <path d={`M${x} ${base - h}L${x + w * 0.28} ${base - h * 0.72}L${x + w * 0.1} ${base - h * 0.78}L${x - w * 0.08} ${base - h * 0.68}L${x - w * 0.28} ${base - h * 0.72}Z`} fill="var(--art-snow)" />
  </g>
);
const tower = (x: number, w: number, h: number, k: number) => (
  <g key={k}>
    <rect x={x} y={118 - h} width={w} height={h} fill="var(--art-towerstone)" />
    <path d={`M${x - 3} ${118 - h}L${x + w / 2} ${118 - h - w * 0.8}L${x + w + 3} ${118 - h}Z`} fill="var(--art-roof)" />
    <rect x={x + w / 2 - 3} y={118 - h + 10} width="6" height="10" rx="3" fill="var(--art-window)" />
  </g>
);

/** Original scenery banner for each region of the Learn map. Colours come from design tokens. */
export function RegionArt({ id }: { id: Region['id'] }) {
  return (
    <svg className="region-art" viewBox="0 0 360 120" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs>
        <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={`var(--reg-${id})`} />
          <stop offset="1" stopColor={`var(--reg-${id}-hi)`} />
        </linearGradient>
      </defs>
      <rect width="360" height="120" fill={`url(#sky-${id})`} />
      <g fill="var(--gold)" opacity=".9"><circle cx="306" cy="26" r="9" /><circle cx="60" cy="18" r="1.8" /><circle cx="150" cy="30" r="1.8" /><circle cx="230" cy="14" r="1.8" /></g>
      {id === 'forest' && (
        <>
          <path d="M0 98Q90 78 180 94T360 86V120H0Z" fill="var(--art-tree-dark)" opacity=".6" />
          {[20, 52, 96, 160, 214, 262, 306, 340].map((x, i) => pine(x, 112, 34 + ((i * 11) % 22), i))}
          <g><rect x="120" y="104" width="4" height="8" fill="var(--art-wall)" /><path d="M114 105a8 6 0 0 1 16 0z" fill="var(--art-flag)" /><circle cx="119" cy="102" r="1.3" fill="#fff" /><circle cx="125" cy="101" r="1.3" fill="#fff" /></g>
        </>
      )}
      {id === 'village' && (
        <>
          <path d="M0 96Q100 74 200 92T360 84V120H0Z" fill="var(--art-tree)" opacity=".7" />
          {house(30, 78, 44, 0)}{house(120, 84, 36, 1)}{house(206, 76, 48, 2)}{house(288, 84, 38, 3)}
          <rect x="236" y="56" width="7" height="14" fill="var(--art-wall)" />
          <path d="M0 112Q180 96 360 112V120H0Z" fill="var(--stone)" opacity=".5" />
        </>
      )}
      {id === 'mountains' && (
        <>
          {peak(70, 112, 78, 70, 0)}{peak(190, 112, 96, 84, 1)}{peak(300, 112, 66, 60, 2)}
          <path d="M0 108Q120 96 360 108V120H0Z" fill="var(--art-tree-dark)" />
          {[30, 120, 262, 336].map((x, i) => pine(x, 116, 26, i))}
        </>
      )}
      {id === 'castle' && (
        <>
          <path d="M0 104Q180 92 360 104V120H0Z" fill="var(--art-tree-dark)" opacity=".7" />
          <rect x="70" y="80" width="220" height="38" fill="var(--art-towerstone)" />
          {Array.from({ length: 11 }, (_, i) => <rect key={i} x={70 + i * 20} y="74" width="10" height="8" fill="var(--art-towerstone)" />)}
          {tower(54, 36, 56, 0)}{tower(270, 36, 56, 1)}{tower(156, 48, 62, 2)}
          <path d="M180 22V8l16 5-16 5" fill="var(--art-flag)" /><path d="M180 24V6" stroke="var(--art-trunk)" strokeWidth="2" />
          <path d="M162 118v-22a18 18 0 0 1 36 0v22z" fill="var(--art-trunk)" />
        </>
      )}
    </svg>
  );
}
