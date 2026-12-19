// Builds the app icons from design tokens: node scripts/build-icons.mjs
// Needs Playwright (any install) only to rasterise the SVG; the generated files are committed.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const css = readFileSync(new URL('../src/design/tokens.css', import.meta.url), 'utf8');
const t = (name) => css.match(new RegExp(`--${name}:\\s*([^;]+);`))[1].trim();
const C = Object.fromEntries(
  ['bg-deep', 'bg', 'surface', 'surface-2', 'gold', 'gold-hi', 'gold-edge', 'owl-body', 'owl-body-dark', 'owl-face', 'owl-belly', 'owl-line', 'owl-beak', 'owl-pupil', 'owl-blush', 'green', 'edge'].map((n) => [n, t(n)]),
);

/** The happy owl from src/components/Coach.tsx (static copy with literal colours), drawn in a 100x110 box. */
const owl = `
<g fill="${C['owl-beak']}" stroke="${C['owl-line']}" stroke-width="2" stroke-linejoin="round"><path d="M30 100h16v4a8 5 0 0 1-16 0z"/><path d="M54 100h16v4a8 5 0 0 1-16 0z"/></g>
<path d="M20 30L13 8L36 19Z M80 30L87 8L64 19Z" fill="${C['owl-body']}" stroke="${C['owl-line']}" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M50 14C28 14 14 31 14 56C14 84 29 102 50 102C71 102 86 84 86 56C86 31 72 14 50 14Z" fill="${C['owl-body']}" stroke="${C['owl-line']}" stroke-width="2.5"/>
<path d="M50 58C34 58 27 72 28 84C29 96 38 100 50 100C62 100 71 96 72 84C73 72 66 58 50 58Z" fill="${C['owl-belly']}"/>
<g fill="none" stroke="${C['owl-body']}" stroke-width="2" stroke-linecap="round" opacity=".7"><path d="M41 72q4 4 8 0M51 72q4 4 8 0M36 82q4 4 8 0M46 82q4 4 8 0M56 82q4 4 8 0M41 92q4 4 8 0M51 92q4 4 8 0"/></g>
<path d="M50 28C30 28 16 38 16 51C16 62 30 66 50 66C70 66 84 62 84 51C84 38 70 28 50 28Z" fill="${C['owl-face']}"/>
<path d="M17 60C8 70 10 90 24 94C26 82 24 70 17 60Z" fill="${C['owl-body-dark']}" stroke="${C['owl-line']}" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M83 60C92 70 90 90 76 94C74 82 76 70 83 60Z" fill="${C['owl-body-dark']}" stroke="${C['owl-line']}" stroke-width="2.5" stroke-linejoin="round"/>
<g fill="${C['owl-blush']}" opacity=".55"><ellipse cx="23" cy="60" rx="5" ry="3"/><ellipse cx="77" cy="60" rx="5" ry="3"/></g>
${[36, 64].map((cx) => `<circle cx="${cx}" cy="47" r="13" fill="#fff" stroke="${C['owl-line']}" stroke-width="2.5"/><circle cx="${cx}" cy="48" r="7" fill="${C['owl-pupil']}"/><circle cx="${cx + 2.4}" cy="45.4" r="2.4" fill="#fff"/>`).join('')}
<path d="M44 56h12l-6 10z" fill="${C['owl-beak']}" stroke="${C['owl-line']}" stroke-width="2" stroke-linejoin="round"/>`;

const star = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-10 2.8-2.8 10 0 2.8 2.8 0 10-2.8 2.8-10 0-2.8-2.8z" fill="${C.gold}"/>`;

/** scale = owl height as a fraction of the canvas; maskable keeps everything inside the 80% safe zone. */
function iconSvg({ scale, rounded }) {
  const h = 512 * scale, w = h * (100 / 110), x = (512 - w) / 2, y = (512 - h) / 2 + 512 * 0.02;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><radialGradient id="g" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="${C['surface-2']}"/><stop offset="1" stop-color="${C['bg-deep']}"/></radialGradient></defs>
<rect width="512" height="512" ${rounded ? 'rx="112"' : ''} fill="url(#g)"/>
<circle cx="256" cy="262" r="${512 * scale * 0.46}" fill="${C.gold}" opacity=".16"/>
${star(96, 112, 1.5 * scale * 1.4)}${star(424, 150, 1.1 * scale * 1.4)}${star(410, 400, 0.8 * scale * 1.4)}
<g transform="translate(${x} ${y}) scale(${h / 110})">${owl}</g>
${rounded ? `<rect x="6" y="6" width="500" height="500" rx="106" fill="none" stroke="${C.gold}" stroke-width="6" opacity=".9"/>` : ''}
</svg>`;
}

const out = (f) => new URL(`../public/${f}`, import.meta.url);
writeFileSync(out('icon.svg'), iconSvg({ scale: 0.8, rounded: true }));

const { chromium } = require('playwright');
const browser = await chromium.launch();
const png = async (svg, size) => {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  const buf = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  await page.close();
  return buf;
};
const any = iconSvg({ scale: 0.8, rounded: true });
const full = iconSvg({ scale: 0.8, rounded: false }); // iOS rounds it itself, and needs no transparent corners
const maskable = iconSvg({ scale: 0.62, rounded: false });
const files = {
  'icon-192.png': [any, 192],
  'icon-512.png': [any, 512],
  'icon-maskable-192.png': [maskable, 192],
  'icon-maskable-512.png': [maskable, 512],
  'apple-touch-icon.png': [full, 180],
  'favicon-32.png': [full, 32],
  'favicon-48.png': [full, 48],
};
const bufs = {};
for (const [f, [svg, size]] of Object.entries(files)) {
  bufs[f] = await png(svg, size);
  writeFileSync(out(f), bufs[f]);
}
// favicon.ico = two PNGs (32 + 48) in an ICO container
const ico = [bufs['favicon-32.png'], bufs['favicon-48.png']], sizes = [32, 48];
const head = Buffer.alloc(6 + 16 * ico.length);
head.writeUInt16LE(1, 2); head.writeUInt16LE(ico.length, 4);
let off = head.length;
ico.forEach((b, i) => {
  const o = 6 + 16 * i;
  head[o] = sizes[i]; head[o + 1] = sizes[i]; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
  head.writeUInt32LE(b.length, o + 8); head.writeUInt32LE(off, o + 12); off += b.length;
});
writeFileSync(out('favicon.ico'), Buffer.concat([head, ...ico]));
await browser.close();
console.log('icons written to public/');
