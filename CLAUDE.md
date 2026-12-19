# CLAUDE.md — Chess Coach

Personal chess-learning PWA (owner ~100 rating, iPhone Safari, English UI, no backend, no online play).
Read SPEC.md first (phase list on top). Build ONE phase per session; log judgment calls in DECISIONS.md. Open issues from the independent review are in AUDIT.md (Medium/Low to-do list).

## Stack
Vite + React 19 + TS, chess.js, react-chessboard v5 (options-object API), zustand, idb-keyval, vite-plugin-pwa, stockfish (WASM, lite single-thread, in a Web Worker), vitest.

## Layout
- `src/engine/engine.ts` — Stockfish UCI wrapper (serialized queue, `analyse()` returns white-POV scores). Engine files are copied from node_modules to `public/engine/` by `scripts/copy-engine.mjs` (runs on predev/prebuild/pretest; gitignored).
- `src/coach/` — `types.ts` (ExplanationProvider; `WhyInput.threatLine` = engine null-move line), `detectors.ts` (chess.js tactic detectors: hanging, static exchange `see`, safe forks, discovered attacks, pins/skewers, back rank, trapped pieces, removing the defender, `moveWeakness`, `threatOf`, mate threat), `ruleBased.ts` (free provider; `describeMove` judges a move together with its line), `claudeApi.ts` (disabled stub), `classify.ts` (win-% drop + cp-loss floor -> best/good/inaccuracy/mistake/blunder). Regression tests from the audit: `audit.test.ts`, `tactics.test.ts` (positions in `tacticFixtures.ts`, checked with Stockfish by `scripts/verify-detectors.mjs`).
- `src/puzzles/` — `types.ts` (compact row format, theme labels), `data.ts` (load/daily/pick), `judge.ts` (move checking), `rating.ts` (Glicko-lite). Data: `public/puzzles/puzzles.json` (built by `scripts/build-puzzles.mjs`; fallback `scripts/seed-puzzles.mjs`; check with `scripts/verify-puzzles.mjs`).
- `src/learn/units.ts` — Learn path content (units → info/move steps); tested in `units.test.ts`, engine-checked by `scripts/verify-lessons.mjs` (player moves AND scripted opponent replies; intended trap blunders go in its `ALLOWED_BLUNDERS`). The verify scripts share `scripts/lib/stockfish.mjs`. `LessonPlayer` renders a unit, using `PuzzleSolver` (lesson mode) for move steps.
- `src/openings/` — `courses.ts` (8 opening courses, plain data, moves as `'SAN :: note'`), `drill.ts` (line -> puzzle). `src/watch/` — `replays.ts` (patterns + classic games), `play.ts` (SAN -> plies, `explainPly` fallback), `index.ts` (everything Watch can show). Checked by `courses.test.ts` and `scripts/verify-openings.mjs`.
- `src/store/` — zustand stores persisted to IndexedDB (`progress.ts` = XP/streak/badges/games, fed by the other stores). Each loads through `hydrate.ts`, which holds actions until the saved state is in. `backup.ts` = Export/Import of all store keys as JSON + weekly reminder + `navigator.storage.persist()`; add any new store key to `BACKUP_KEYS`. `src/progress/` — pure XP, badge, insight and suggestion rules (tested). `src/review/` — Game Review analysis (`review.ts` pure, `run.ts` engine).
- `src/components/` — Board (tap/drag; promotion picker, `onMove(from, to, promotion?)`), Medal, Flame, Celebrations, RegionArt, EvalBar, CoachBubble, TabBar, PuzzleSolver. `src/screens/` — one file per tab (Openings is a section of Learn; Watch is its own tab; Profile, Quick (Home) and Home are Phase 5). `ReplayViewer` and `OpeningDrill` are in components.

## Design system (playful "puzzle map" look)
- **One tokens file: `src/design/tokens.css`** — every colour, size, radius, shadow, font and motion curve is a CSS variable there. `styles.css` only uses `var(--…)`; never hard-code a colour/size that has a token. `scripts/build-icons.mjs` and `theme_color` in `vite.config.ts`/`index.html` also take their colours from it (keep `--bg-deep` = theme-color).
- **Palette:** deep dark green surfaces (`--bg-deep`, `--bg`, `--surface`, `--surface-2`), bright green for actions (`--green*`), **gold only for XP, stars, rewards, highlights and the active tab** (`--gold*`), cream text, orange/red for warnings/errors.
- **Depth:** everything raised has a solid darker "edge" under it (`--btn-depth`, `--card-depth`) plus a soft shadow and a 2px top highlight. Buttons (`.cta`, `.actions button`, `.mini`, `.theme`, map nodes) sink by their depth on `:active`. Use `.cta` (green), `.cta.alt` (dark), `.cta.gold` (rewards).
- **Type:** rounded system font (`ui-rounded` on iPhone), weight 800 for headings/buttons (`--fw-bold`).
- **Coach:** `components/Coach.tsx` = Professor Hoot, an original SVG owl coloured by `--owl-*` tokens. Moods: `happy` (good move), `thinking` (hint / why), `surprised` (blunder), `proud` (lesson/unit done), `waving` (Home hero). `CoachBubble` picks a mood from its `tone` (good→happy, warn→thinking, bad→surprised) and takes a `mood` prop to override. Eyes blink on a CSS loop (off for reduced motion).
- **World map:** Learn path = illustrated regions (`learn/world.ts`, art in `components/RegionArt.tsx`), each a winding path of numbered 3D stones (gold ★ = done + 1–3 stars, pulsing green = current with the owl on it, dim 🔒 = locked); stone x positions are the `X` array in `screens/Learn.tsx`, row height `ROW` must equal `.map-row` height in CSS.
- **Rewards:** `rewards/items.ts` (board themes + owl outfits, unlocked by level), `progress/medals.ts` + `components/Medal.tsx` (badge medals), `store/celebrate.ts` + `components/Celebrations.tsx` (confetti, unit-complete, level-up, flame), `sound/sfx.ts` (synth sounds, mute in Settings). Profile has Stats / Collection / Settings views. Board theme colours are `[data-board]` blocks in tokens.css.
- **Icons:** `node scripts/build-icons.mjs` (needs Playwright) regenerates `public/icon.svg`, `icon-192/512.png`, `icon-maskable-*.png`, `apple-touch-icon.png` (180), `favicon-32.png`, `favicon.ico`. The owl there is a static copy of the happy owl — update both if the owl changes.
- **PWA updates:** `registerType: 'prompt'`; `main.tsx` registers the service worker, checks for updates hourly and when the app returns to the foreground, and shows `UpdateBanner` ("New version — tap to update"); tapping activates the new worker and reloads.

## Conventions
- Mobile-first (390x844), dark green theme with gold rewards (see Design system), big touch targets (>=44px). Original art only; no chess.com assets. Check every screen at 390x844 after style changes.
- Every board screen offers Hint (3 stages), Why?, and move critique with Try again.
- Use `import.meta.env.BASE_URL` for asset URLs (Pages base is /chess-coach/).
- Run `npm test && npm run build` before every commit.
