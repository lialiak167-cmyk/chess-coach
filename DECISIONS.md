# Decisions

- **Phases:** owner asked for one phase per session (overrides "work through ALL phases"). This is Phase 1 only.
- **Engine:** `stockfish` 19 "lite single-thread" build (1.8 MB WASM, works on iPhone Safari without special headers). Copied to `public/engine/` by `scripts/copy-engine.mjs` at dev/build time, not committed.
- **Bot levels:** Stockfish `Skill Level` + low search depth + a small chance of a random move at 250/400 (the UCI Elo option bottoms out at ~1320). Names are original (Pip, Bean, Maple, Otto, Juniper, Rook, Atlas). Levels are approximate.
- **Move critique:** win-% drop thresholds (<2 best, <6 good, <12 inaccuracy, <25 mistake, else blunder) at depth 12.
- **Coach mode:** after a mistake/blunder the bot does NOT reply until you choose "Try again" or "Keep going". (Warning happens right after the move, not before it, to avoid a move-preview UI.) With Coach mode off, the critique is shown and the game continues.
- **Promotion:** always queens (UI for under-promotion later).
- **Rule-based "Why?":** Phase 1 detectors: hanging piece, fork, mate / mate threat, material gain along the engine line, check, castling, development, center pawn. Pins, skewers, discovered attacks, removing the defender, back-rank, trapped piece, king safety come in later phases.
- **Game Review** at game end is a placeholder (Phase 5).
- **PWA icons:** simple generated PNGs; replace with nicer art later.
- **Pages base:** `/chess-coach/`. The owner must set Settings → Pages → Source = "GitHub Actions" once.

## Phase 2 — Puzzles
- **Puzzle data:** `public/puzzles/puzzles.json`, compact rows `[id, fen, lastMove, solution, rating, themes]`. `fen` is the position AFTER the opponent's set-up move (player to move), so the app needs no conversion at runtime. `scripts/build-puzzles.mjs` converts the Lichess CSV (CC0) into this format: rating 400–1800, low rating deviation, popular, spread round-robin over ~20 themes × 4 rating bands, ~5,000 puzzles.
- **Download status:** the real Lichess file was downloaded and `public/puzzles/puzzles.json` holds 5,000 puzzles (ratings 400–1799, ~700 KB). Node's built-in zstd decoder stops after the first frame of that file, so build with `zstd -dc lichess_db_puzzle.csv.zst | node scripts/build-puzzles.mjs - 5000`. `scripts/seed-puzzles.mjs` (12 hand-written puzzles verified with Stockfish) is only a fallback if the download is ever unavailable; it overwrites the JSON, so do not run it casually.
- **Verification:** `node scripts/verify-puzzles.mjs [N]` checks the first N puzzles' solution moves against Stockfish (the first 40 and all 12 seeds passed); the Vitest suite checks every puzzle's moves are legal and mate-in-N puzzles end in mate.
- **Checking moves:** like Lichess, any checkmating move is accepted even if it is not the stored one. A wrong move snaps back; the coach explains it (rule-based critique + a depth-10 engine look) with "Try again".
- **Hints/Why in puzzles** use the stored solution, not the engine, so they are instant and always match the puzzle.
- **Rating:** "Glicko-lite" = one Glicko-1 update per puzzle, puzzle RD fixed at 50, floor RD 60, start 600/RD 250. Score 1 = clean, 0.5 = hints used, 0 = wrong move or solution shown. Only "Rated puzzles" change the rating; theme practice and the daily puzzle only feed theme stats.
- **Daily puzzle:** deterministic from the date (rating 500–1300), same all day, done-flag stored per day.
- **Puzzle Rush:** 3 minutes, 3 strikes, no hints, difficulty rises with the score (400 + 60 × score). Best score saved.
- **Never repeat:** solved puzzle ids are stored and skipped until the pool runs out.

## Phase 3 — Learn path
- **Content:** `src/learn/units.ts` (plain data, no imports so Node can load it). 8 units: piece values & trades, checks/captures/threats, hanging pieces, basic checkmates (back rank, queen+king, rook ladder), forks, pins, skewers, discovered attacks. (Phase 4 added the six deferred units, see below.)
- **Steps:** `info` (explain + optional board with highlights/arrows + a "Thinking rule" callout) and `move` (player must find the move; optional opponent reply and a second player move). Move steps reuse `PuzzleSolver` in a `lesson` mode: same Hint (3 stages) / Why? / Try again / Show solution, but hand-written texts (`why`, `miss`) replace the engine critique. Any checkmating move is accepted on the last move of a line, like puzzles.
- **Only the stored move counts** (besides mate). Another good move gets "not the one this lesson wants, try again". Positions were checked so the lesson move is the engine's best or within 40 cp.
- **Verification:** `node scripts/verify-lessons.mjs` runs Stockfish over every move step (all 20 pass). Vitest checks FENs, that every line is legal, that mate lessons end in mate, and that squares/arrows are valid.
- **Unlocking:** units unlock one after another; finishing a unit stores its id in IndexedDB (`learn-v1`). No XP/stars yet (phase 5).

## Phase 4 — Openings course + Watch
- **Extra Learn units (deferred from phase 3):** opening principles, removing the defender, retreat & defend, weak f7/f2, basic endgames, common traps. Now 14 units, in the order of the spec. Every move step passes `node scripts/verify-lessons.mjs` (all 39 steps). Stockfish (no tablebases) cannot judge K+P opposition positions, so "opposition" is an info step with a board, and the K+P move steps use a key-square and a far passed pawn that the engine does verify.
- **Content format:** `src/openings/courses.ts` and `src/watch/replays.ts` are plain data (no imports). A move is `'SAN'` or `'SAN :: note'`; notes feed the "?" button. Moves without a note get a plain-words fallback from the chess.js detectors (`explainPly`).
- **Openings course** lives in Learn → "Openings" (a segmented switch above the path; no new tab). 8 courses: Italian, Scotch, Queen's Gambit, London (White); 1...e5, Sicilian basics, Caro-Kann, 1...d5 (Black). Each has ideas, plans, "watch out" tips, 2 drill lines and (where a reliable one exists) trap replays. The Sicilian has no trap replay (no line I was sure of); tips only.
- **Drill:** reuses `PuzzleSolver` in lesson mode (Hint 3 stages / Why? / Try again / Show solution). `drillOf` turns a line into a puzzle: for Black courses the drill starts after White's first move; the line is cut to end on a player move. Any non-book move is "not the book move" (even if it is a good move). Why? shows the note of the move to find and of the opponent's last move. A line is marked drilled (`openings-v1` in IndexedDB) when finished without "Show solution".
- **Verification:** Vitest checks every line/trap/replay is legal and that lines marked `mate` really end in checkmate; `node scripts/verify-openings.mjs` runs Stockfish (depth 12) over all 231 book moves and flags any that lose more than 70 cp (all pass). Traps are skipped on purpose.
- **Watch tab:** opening lines + traps from every course, attacking patterns (Fool's, Scholar's, Legal's, Blackburne smothered mate) and two classic public-domain games (Opera Game, Immortal Game). ◀ ▶ ⏮ ⏭, auto-play, flip board, tap any move in the list, "?" per move.
- **Not done on purpose:** no XP/stars for finishing lines (phase 5); Home's "next best activity" stays static until phase 5.

## Phase 5 — Progress, Quick mode, Game Review
- **XP:** clean puzzle 10 (+2 if rated), with hints 5, failed 1; daily puzzle +10 bonus; Learn unit 50; opening line drilled 20; game 20 (+30 win, +10 draw, + accuracy/10); mini-lesson 5. Level n starts at 50·n·(n−1) XP (100, 300, 600 …). Rules live in `src/progress/xp.ts`; the store (`src/store/progress.ts`, IndexedDB `progress-v1`) is called by the puzzle/learn/openings stores, so no screen has to remember to award XP.
- **Streak:** any XP-earning activity counts for the day; shown as 0 once a whole day was skipped. **Daily goal:** 20/30/50/100 XP (default 30). 16 badges, all derived from counters (toast when earned).
- **Game Review:** runs automatically when a game ends (checkmate, draw or Resign), Stockfish depth 10 over each of my moves. Accuracy uses the Lichess formula on win-% drop. Shows the 4 worst moves with the better move on a board, the rule-based explanation and an error type. Takeback is disabled after the game ends. Games with 0 moves of mine are not recorded. Last 30 games are kept (per-move phase + error tag only).
- **Phases / error types:** opening = first 10 moves with most material still on; endgame = ≤24 points of non-pawn material; else middlegame. Error tags come from the existing detectors: left a piece hanging, missed mate, missed free capture, allowed a tactic (mate/fork/capture of a piece), opening principles, otherwise "slow or weak plans". These are heuristics, not engine truth.
- **Strengths/weaknesses:** themes with ≥3 attempts; ≥75% clean = strength, <55% = weakness. "What to practice next" maps weak themes → themed puzzles and game errors/themes → Learn units (deep links via `useNav.open`; a locked unit just opens the path).
- **Home:** suggests one next activity (daily puzzle → weakest theme/error → next lesson → play).
- **Quick mode ("I have 2 minutes"):** today's daily puzzle (if not done yet) + rated puzzles to make 5, then one mini-lesson move step from the next unfinished unit (counted as XP only, not as unit progress).
- **Not done:** the "level map" is the Learn path (XP levels are separate); no per-theme XP; no data reset button.

## Design pass (no new features)
- **Tokens:** `src/design/tokens.css` is the single source for colours/sizes (CSS variables); styles, the owl and the icon script read from it. No TS token mirror, to avoid two sources.
- **Palette:** deep green + gold; gold is reserved for XP, stars/done nodes, rewards and the active tab. Greens are for actions.
- **Coach moods** are chosen by message tone by default (good→happy, warn→thinking, bad→surprised); Hint/Why? force `thinking`; Home hero `waving`; finishing a Learn unit, a Quick session or all units shows `proud`.
- **Learn path** became a winding level map (SVG dashed line + round nodes). Same data, locking and click behaviour as before.
- **Icons:** owl on dark green with gold ring/sparkles. Separate maskable icons (owl inside the 80% safe zone), apple-touch 180 (no transparent corners), favicon.ico + 32px PNG + SVG. Generated by `scripts/build-icons.mjs`; the PNGs are committed.
- **Updates:** switched `autoUpdate` → `prompt` with a banner instead of a silent reload, so a lesson in progress is never reloaded under the user. Update check hourly and on returning to the app (iOS PWAs are rarely cold-started). Colours: theme_color `#0b2218`.

## Rewards pass (world map, celebrations, collection)
- **World map:** `src/learn/world.ts` groups the 14 units (path order unchanged) into 4 regions: Whispering Forest (3), Checkmate Village (4), Tactic Mountains (4), Endgame Castle (3); a test checks they cover every unit in order. A region is locked (greyed, 🔒) while none of its units is unlocked. Stones are the old nodes restyled (gold ★ = done with 1–3 mini stars, green = current, dark 🔒 = locked); the owl stands on the current stone and the map smooth-scrolls to it on open (instant with reduced motion). Region scenery is original SVG (`RegionArt`), colours are `--reg-*`/`--art-*` tokens.
- **Stars (1–3):** from the move steps of the unit: clean solve = 1, with hints = 0.5, mistakes/solution = 0; average ≥0.85 → 3 stars, ≥0.5 → 2, else 1 (`starsFor`). The best result per unit is kept (`learn-v1.stars`). Replaying a unit gives no XP again (it used to re-award XP); old saves with no stars show 1 star.
- **Celebrations:** all in `src/store/celebrate.ts` + `components/Celebrations.tsx` (mounted in App). Confetti/star bursts are pure CSS (no library, off with reduced motion): stars on a solved lesson step, confetti on a solved puzzle (not in Rush, not after mistakes). "Unit complete!" screen: stars, XP counting up, streak flame if the streak grew today, next unit/region. Level-up screen is queued by the progress store whenever XP crosses a level (any source) and lists what it unlocks. A short flame pop shows when the daily streak grows.
- **Sounds:** synthesized with Web Audio (no audio files). On by default, mute toggle in Profile → Settings (`sound` in `settings-v1`). iOS needs a tap first; every sound plays right after a tap, so that works.
- **Rewards:** unlocked by XP level only (`src/rewards/items.ts`): 7 board themes (levels 1–8) and owl outfits in 3 slots (hat, glasses, neckwear; levels 2–7). Board themes are `[data-board=…]` blocks in tokens.css, set on `<html>` by App; a theme that is not unlocked falls back to Meadow. The owl wears the choice everywhere (`Coach` reads Settings; previews pass `outfit`). Medals are SVG (`Medal`), tier + glyph per badge in `progress/medals.ts`; the emoji icons remain only in toasts.
- **Profile:** now has three views, Stats / Collection / Settings (Settings is new; there was none before). Level/XP and daily goal stay on top of all three.


## Audit pass (see AUDIT.md)
- **Forks must be safe:** a check that just hangs the checking piece is a sacrifice, not a fork. `describeMove` checks, in order: mate, a line ending in mate, a sacrifice that wins material back, a safe fork, a discovered attack, then captures ("for free" / "wins more" / "even trade"). Lines of 3+ plies are shown as "The line to remember". Mate wording avoids "forced" unless the engine reports a mate score (lesson trap lines are not forced).
- **Verdicts:** only the engine move (or ≤ 10 cp worse) is "Best move!", otherwise "good"; a cp-loss floor (150 → inaccuracy, 300 → mistake, only inaccuracy while still ≥ +10) catches material given away in decided games. Accuracy % still uses the Lichess win-% formula.
- **Play async safety:** a generation counter (`gen` ref in Play) is bumped on new game / takeback / resign / Menu; engine continuations from an older generation are dropped.
- **Beginner order:** Home suggests the next lesson until 4 units are done; the daily puzzle is now picked from 400–900 (was 500–1300).
- **Lesson fixes:** pawn-fork king moved off the e-file (…Re5 pinned the pawn), bishop skewer with the king far from the rook, K+P step now `Ke6` from e5, false notes fixed (Petroff e4, Elephant trap "pin", Caro-Kann h6, discovered double check). A test now requires every fork/skewer lesson to win a piece against every reply.
