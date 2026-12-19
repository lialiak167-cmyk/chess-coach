# CLAUDE.md — Chess Coach

Personal chess-learning PWA (owner ~100 rating, iPhone Safari, English UI, no backend, no online play).
Read SPEC.md first (phase list on top). Build ONE phase per session; log judgment calls in DECISIONS.md.

## Stack
Vite + React 19 + TS, chess.js, react-chessboard v5 (options-object API), zustand, idb-keyval, vite-plugin-pwa, stockfish (WASM, lite single-thread, in a Web Worker), vitest.

## Layout
- `src/engine/engine.ts` — Stockfish UCI wrapper (serialized queue, `analyse()` returns white-POV scores). Engine files are copied from node_modules to `public/engine/` by `scripts/copy-engine.mjs` (runs on predev/prebuild/pretest; gitignored).
- `src/coach/` — `types.ts` (ExplanationProvider), `detectors.ts` (chess.js tactic detectors), `ruleBased.ts` (free provider), `claudeApi.ts` (disabled stub), `classify.ts` (eval drop -> best/good/inaccuracy/mistake/blunder).
- `src/puzzles/` — `types.ts` (compact row format, theme labels), `data.ts` (load/daily/pick), `judge.ts` (move checking), `rating.ts` (Glicko-lite). Data: `public/puzzles/puzzles.json` (built by `scripts/build-puzzles.mjs`; fallback `scripts/seed-puzzles.mjs`; check with `scripts/verify-puzzles.mjs`).
- `src/learn/units.ts` — Learn path content (units → info/move steps); tested in `units.test.ts`, engine-checked by `scripts/verify-lessons.mjs`. `LessonPlayer` renders a unit, using `PuzzleSolver` (lesson mode) for move steps.
- `src/openings/` — `courses.ts` (8 opening courses, plain data, moves as `'SAN :: note'`), `drill.ts` (line -> puzzle). `src/watch/` — `replays.ts` (patterns + classic games), `play.ts` (SAN -> plies, `explainPly` fallback), `index.ts` (everything Watch can show). Checked by `courses.test.ts` and `scripts/verify-openings.mjs`.
- `src/store/` — zustand stores persisted to IndexedDB (`progress.ts` = XP/streak/badges/games, fed by the other stores). `src/progress/` — pure XP, badge, insight and suggestion rules (tested). `src/review/` — Game Review analysis (`review.ts` pure, `run.ts` engine).
- `src/components/` — Board, EvalBar, CoachBubble, TabBar, PuzzleSolver. `src/screens/` — one file per tab (Openings is a section of Learn; Watch is its own tab; Profile, Quick (Home) and Home are Phase 5). `ReplayViewer` and `OpeningDrill` are in components.

## Conventions
- Mobile-first (390x844), dark theme, green accents, big touch targets (>=44px). Original art only; no chess.com assets.
- Every board screen offers Hint (3 stages), Why?, and move critique with Try again.
- Use `import.meta.env.BASE_URL` for asset URLs (Pages base is /chess-coach/).
- Run `npm test && npm run build` before every commit.
