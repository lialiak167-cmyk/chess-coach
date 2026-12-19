# Chess Coach — SPEC

## Phases (build in order; one phase per session to save usage)
1. Project setup (Vite+React+TS, PWA, GitHub Actions deploy to Pages), app shell with bottom tabs, board, Play vs bots with Stockfish, eval bar, hints, move critique, basic rule-based "Why?".
2. Puzzles (Lichess subset, themes, daily, rated, Puzzle Rush).
3. Learn path: first units (basics + tactics) with legality tests.
4. Openings course + Watch mode (step-through replays with "?").
5. Progress: XP, streak, level map, stats, strengths/weaknesses, Quick mode, Game Review.

NOTE: the original spec says "work through ALL phases"; the owner overrides this: only the phase requested in the current session.

---

## Full spec (as provided by the owner)

Build a complete personal chess-learning web app in this repo. Work autonomously without asking questions — the owner is a beginner coder with little time. When something is ambiguous, make a sensible decision and log it in DECISIONS.md. Commit after each phase. At the end of a phase, open one PR with a short summary and exactly what the owner needs to click.

### About the user
Knows how the pieces move and the basic rules, nothing more (~100 rating). The app is only for the owner: NO online play vs. people. Only lessons, puzzles, a coach, and bots. App language: English. Main device: iPhone (Safari), so mobile-first.

### Tech (keep it simple, no backend)
- Vite + React + TypeScript, chess.js for rules, react-chessboard (or chessground) for the board.
- Stockfish via the `stockfish` npm package (WASM, single-threaded) in a Web Worker: bot play, hints, eval bar, move classification.
- State in IndexedDB (idb-keyval) + Zustand. No accounts, no server.
- PWA (vite-plugin-pwa) installable to the iPhone home screen, works offline.
- Deploy to GitHub Pages via a GitHub Actions workflow (correct `base` path for /chess-coach/).
- Write SPEC.md (this spec) and CLAUDE.md (architecture + conventions) so future sessions can continue.

### UI style
Inspired by the Chess.com mobile app: dark theme, green board and green CTA buttons, bottom tab bar (Home / Learn / Puzzles / Play / Watch / Profile), a winding "level map" of numbered tiles, an eval bar, a coach character with speech bubbles. Use ORIGINAL art, names, icons and characters — do not copy Chess.com assets or branding. Big touch targets.

### Core rule: everything teaches
Every board screen (lesson, puzzle, game, replay) has:
- Hint (progressive: 1st = which piece/idea, 2nd = target square, 3rd = the move).
- "Why?" button: explains WHY the best move is best, and WHY the opponent's last move was played/what it threatens.
- Critique of my moves: classify each move (best/good/inaccuracy/mistake/blunder) by Stockfish eval drop, explain what I missed in plain words, offer "Try again".

### Explanations (free now, LLM later)
Build an `ExplanationProvider` interface. Implement a free rule-based provider: combine Stockfish best line + eval with chess.js-based detectors (hanging piece, fork, pin, skewer, discovered attack, double attack, removing the defender, back-rank weakness, mate threat, material gain, trapped piece, king safety, development/center in the opening) and turn them into clear template sentences. Leave a stub `ClaudeApiProvider` (user pastes an API key in Settings, disabled by default) for later.

### Modes
1. LEARN — a path of units in logical order, each with short interactive steps (explain → show on board → I make the move → feedback). Include "thinking rules" callouts, e.g. "Whenever a knight can reach a square attacking two pieces, check for a fork", "Before every move: Checks, Captures, Threats", "If a piece is attacked, consider: move, defend, block, counter-attack, or retreat".
   Units (minimum): piece values & trades; checks/captures/threats routine; hanging pieces; basic checkmates (back rank, queen+king, rook+king, ladder); opening principles; forks; pins; skewers; discovered attacks; removing the defender; retreating & defending; weak f7/f2; basic endgames (king activity, opposition, passed pawns, K+P vs K); common traps (incl. Scotch Gambit trap, Fried Liver idea, Scholar's mate & how to defend).
   Openings course: Italian Game, Scotch, Queen's Gambit, London System; as Black: answering 1.e4 with 1...e5, basics of Sicilian and Caro-Kann; answering 1.d4. For each: main ideas, plans, typical traps, then drill the moves.
2. PUZZLES — download the Lichess puzzle database (CC0, database.lichess.org), filter to ~5,000 puzzles rated 400–1800 spread across themes, ship as compact JSON. Modes: by theme, daily puzzle, rated puzzles (own puzzle rating via Glicko-lite), Puzzle Rush (3 min). If download is blocked, say so in the PR and include a small hand-verified set instead.
3. PLAY — vs bots at levels (≈250 to 1500, using Stockfish skill level/depth/limited strength), and "Coach mode": coach warns before blunders and comments on moves. Takebacks allowed. After each game: Game Review (key mistakes, best alternative, explanation, accuracy %).
4. WATCH — step-through replays with ◀ ▶ buttons and a "?" per move explaining it: opening lines, attacking patterns, and a few classic public-domain games (e.g. Morphy's Opera Game).
5. QUICK (on Home) — "I have 2 minutes": daily puzzle, 5 puzzles, one mini-lesson step.

### Progress & motivation
XP, levels, daily streak, level map, badges, daily goal. Profile/Stats page: puzzle rating trend, success rate per theme, mistakes per game phase (opening/middlegame/endgame), most common error types from games → "Strengths", "Weaknesses", and "What to practice next" with one-tap buttons to the right lesson/puzzle theme. The Home screen suggests the next best activity based on this.

### Quality (important)
- All lesson/replay content must be validated: a Vitest test that loads every lesson, opening line, replay and puzzle and checks every move is legal with chess.js. For lessons that claim "best move", verify with Stockfish in a script and fix any wrong content.
- Unit tests for the tactic detectors.
- Run build + tests before every commit. Check the layout at iPhone size (390×844).
