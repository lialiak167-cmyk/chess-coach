# Chess Coach — independent audit (2026-12-19)

Reviewer roles: chess coach, UX designer, senior engineer. Method: read SPEC/CLAUDE/DECISIONS and all content files, then used the
production build at 390×844 (Playwright, iPhone-size touch viewport) like a beginner: finished 2+ Learn units (later 3 more),
10 rated puzzles (with hints, Why?, wrong moves), Puzzle Rush, two full games vs Pip through Game Review, an Italian drill,
the Opera Game replay with "?", Quick mode (5 puzzles + mini-lesson), Profile Stats/Collection/Settings, and the PWA update
banner (new service worker → banner → tap → reload). Suspicious chess claims were checked with Stockfish 19 (depth 18–20).

Status: ✅ fixed in this PR (Critical + High) · ☐ open (to-do list).

## Critical

### C1 ✅ "Why?", hints and critiques call sacrifices "forks" and trades "wins a queen"
- **Where:** `src/coach/detectors.ts` (`moveFacts.fork`), `src/coach/ruleBased.ts` (`describeMove`, `hint`), solved-puzzle text in `PuzzleSolver`.
- **Why:** the fork detector counted any check plus an attacked piece, even when the "forking" piece is simply captured. In my first
  10 rated puzzles, 5 explanations were wrong: Pillsbury's mate `Qa8+ Nxa8 Rxa8#` was explained as "the queen attacks 2 pieces
  (a fork), the opponent can only save one"; back-rank sacrifices `Qxc1+` / `Ne2+` too; Hint 1 said "your queen can attack two
  pieces at once". An even queen trade (`Qxf4 Nxf4`) was "It wins a queen and your pieces stay safe". The forked-king square
  was also counted twice ("attacks 3 pieces" for 2). After solving, the text said "Rxa8# was the key. Best is Qa8+." This is the
  core teaching surface (puzzles, Play, Watch fallback), so wrong teaching here is the worst bug in the app.
- **Fix:** a fork now requires the forking piece to be safe; king target de-duplicated. `describeMove` now recognises (in this
  order) mate, a line that ends in mate (with "sacrifice" when the piece is offered), a sacrifice that wins material back, a safe
  fork, a **discovered attack/check** (new `discoveredAttack` detector), and tells captures apart: "for free" / "wins more after
  the follow-up" / "even trade". Longer lines show "The line to remember: …" in SAN. Hints say "There is a checkmate idea, and it
  starts with a sacrifice". The "Also remember: your pawn … is undefended" noise skips pawns and mating lines. Solved puzzles say
  "The key move was …". Tests: `src/coach/audit.test.ts`.

## High

### H1 ✅ Lesson "Pawns can fork too!" is refuted (Forks #3)
- **Where:** `src/learn/units.ts`, unit `forks`. FEN `4k3/8/8/3n1r2/8/8/4P3/R3K3 w`.
- **Why:** after `e4`, Black plays `…Re5!`: the rook escapes AND pins the e4 pawn to the king on e1, so `exd5` is illegal
  (Stockfish: 0.00 both before and after). The lesson says "Black can save only one, and you win a piece".
- **Fix:** king on g1 plus pawns (`4k3/6pp/8/3n1r2/8/8/4PPPP/R5K1 w`); the why-text now mentions checking for a pin. New test:
  every fork/skewer lesson must win a piece against **every** reply, not only the scripted one.

### H2 ✅ Bishop skewer lesson only trades (Skewers #3)
- **Where:** `units.ts`, unit `skewers`, FEN `7r/6k1/8/8/8/8/8/2B1K3 w`, line `Bb2+ Kf7 Bxh8`.
- **Why:** the scripted reply `…Kf7` is a blunder; after `…Kg8` or `…Kh7` the king recaptures on h8 (Stockfish: 0.00, B for R then
  K vs K). The lesson claims the rook is lost.
- **Fix:** king on e5, far from the rook (`7r/8/8/4k3/8/8/8/2B1K3 w`, `Bb2+ Ke6 Bxh8`), why-text explains the king must be far away.
  Covered by the same every-reply test.

### H3 ✅ False statements in lesson / course text
- `retreat` #3 (Petroff, `Nf3`): "the e4 pawn is protected" — it is not; `…Nxe4` is the main line (SF −0.4). Rewritten.
- `traps` Elephant trap: "The pinned d7 knight gives the trap its sting" / "It is safe thanks to a pin" — the d7 knight is not
  pinned; the point is that the f6 knight only *looked* pinned because `Bxd8 Bb4+` wins the queen back. Same error in
  `courses.ts` (`qg-elephant` summary "pin on the d-file", `d5-elephant` "The queen is pinned on d8"). Rewritten.
- `ck-classical` note `h6 :: Stops h5` — false, White plays h5 anyway; h6 makes h7 a retreat for the g6 bishop. Rewritten.
- `discovered` #3: "A discovered check wins a queen for a knight" — it is a double check and the knight escapes: the queen is
  won for free. Rewritten. (Regression test for the lesson phrases.)

### H4 ✅ K+P lesson asks for something that is already true (Endgames #3)
- **Where:** FEN `3k4/8/4K3/4P3/8/8/8/8 w`, prompt "place your king in FRONT of it, on the 6th rank" — the king is already on e6
  in front of the pawn; only `Kf6` was accepted although `Kd6`/`Kf7` win too. Confusing for exactly the lesson that teaches the
  opposition.
- **Fix:** `4k3/8/8/4K3/4P3/8/8/8 w`, "step straight up so the kings face each other" → `Ke6` (in front of the pawn + opposition).
  Engine check +11 (passes `verify-lessons`).

### H5 ✅ Any non-engine move was "Best move!" once the game is decided
- **Where:** `src/coach/classify.ts`, used by Play and Game Review.
- **Why:** `drop < 2` win-% → "best", and win-% saturates: in a won game, random moves (even hanging pieces) were labelled
  "Best move!" (my test game: 24 "best" moves incl. 5 random ones, review showed only 1 inaccuracy).
- **Fix:** only the engine move (or one losing ≤ 10 cp) is "best", otherwise "good"; a cp-loss floor makes losing 1.5+ pawns at
  least an inaccuracy and 3+ pawns a mistake (inaccuracy while still ≥ +10). Accuracy % unchanged. Tests in `audit.test.ts`.

### H6 ✅ Play: Takeback / Menu / Resign race with the engine
- **Where:** `src/screens/Play.tsx`.
- **Why:** `clearQueue()` only drops queued jobs; the running analysis still finished and its continuation ran. Reproduced with a
  1.5 s engine delay (≈ iPhone): after `g4??` + Takeback while "Checking g4…", the stale "Blunder" critique replaced "Move taken
  back", Coach mode paused, and "Keep going" made the **bot play the player's side**. A late bot move could also land on a new
  game started from Menu. Separately, `botReply` is memoised and read a stale `color`: after a White game, losing a Black game
  at the same level could say "Checkmate! You won!".
- **Fix:** a game "generation" ref bumped on new game / takeback / resign / Menu; every async continuation checks it (and the bot
  move must match the position it was computed for). Colour via ref. "Keep going" only acts when it is the bot's turn.
  Re-checked in the browser with the slowed engine (old build reproduces, new build does not).

### H7 ✅ Beginner on-ramp: Home sends a 100-rated player to puzzles first
- **Where:** `src/progress/insights.ts` `suggest`, `src/puzzles/data.ts` `dailyPuzzle`.
- **Why:** on day 1 the "Best next step" was the daily puzzle (rated 500–1300, many are mate-in-2 sacrifices) before a single
  lesson. Wrong order for the owner's level, and discouraging.
- **Fix:** until 4 Learn units are done, Home suggests the next lesson first; daily puzzle pool is now 400–900. Test in
  `progress.test.ts`.

## Medium (to-do)

- ☐ **Missing detectors from the spec:** pins, skewers, removing the defender, back-rank weakness, trapped piece, king safety are
  still not detected, so "Why?" falls back to "improves your position" for those puzzle themes (e.g. `Rxe5` in a pin puzzle is
  only "wins the queen for free"). Add detectors + sentences, test on themed Lichess puzzles.
- ☐ **Hint 1 for quiet moves is weak/misleading:** "The opponent has a piece that is not defended. Use your pawn." when the best
  move is a quiet pawn move unrelated to that piece (e.g. puzzle 4n6gQ). Only say it if the best move attacks/captures it.
- ☐ **`whyOpponent` threat detection** only sees checks, captures, hanging pieces and mate-in-1. It misses attacks on defended
  but more valuable pieces, forks next move, and discovered threats. Use the engine reply (`afterLine.pv[0]`) to name the threat.
- ☐ **Scholar's mate lesson FEN** (`weak-f7` #2) has no white g1 knight (`RNB1K2R`); should be `RNB1K1NR`.
- ☐ **Inaccuracy in Opening principles #5:** "Almost every piece is developed" while White's b1 knight and c1 bishop are at home.
- ☐ **Retreat unit wording:** the five answers list "move it away (retreat)" and the rule says "move … or retreat" (same thing)
  and drops "capture the attacker". Use one list everywhere: capture, move away, defend, block, counter-attack.
- ☐ **One unsolvable puzzle:** `DuYAe` needs `f8=N`; the UI always promotes to a queen. Drop under-promotion puzzles in
  `build-puzzles.mjs` (or add a promotion picker) and add a test.
- ☐ **Promotion always to a queen** in Play (stalemate traps in K+Q endings, knight-promotion tactics).
- ☐ **Celebration after replaying a finished unit** says "New region unlocked: …" again (the next unfinished unit is in another
  region). Only show it when the region was actually unlocked by this completion.
- ☐ **Storage on iPhone:** call `navigator.storage.persist()` once; Safari can evict IndexedDB of sites not used for 7 days (less of
  a risk for the home-screen app, but progress is the whole motivation system). Add a JSON export/import in Settings as backup.
- ☐ **`verify-lessons.mjs` only checks the player's moves.** Scripted opponent replies are never checked (that is how H2 slipped
  through). Warn when a reply is > 150 cp worse than the best defence, with an allow-list for intended trap blunders.
- ☐ **Stores can save before they load:** `progress`, `learn`, `puzzles` write state built on defaults if an action fires before
  `get()` resolves, and the later load then overwrites in-memory changes. Gate actions on `loaded` or merge on load.
- ☐ **Inaccuracies are not paused in Coach mode** and the inaccuracy critique says what was better, never what was wrong with the
  move (e.g. `f3` "weakens your king"). Add a short "what it does wrong" sentence where a detector applies.

## Low (to-do)

- ☐ Sicilian note `d6 :: Supports ...Nf6 and ...cxd4` is muddled (d6 controls e5 / prepares …Nf6); `d5` course idea "accept to give a
  fair fight: ...e6 is the solid Declined line" is garbled.
- ☐ Puzzle Rush "End run" shows "Time!" even when ended early; a wrong move in Rush never shows the right move.
- ☐ Puzzle Rush/regular puzzles do not animate the opponent's set-up move (Lichess does) — beginners miss what just happened.
- ☐ Quick mode mini-lesson shows two ✕ buttons and "1/1" inside "6/6"; the mini-lesson is a move step from a unit whose info steps
  were never shown.
- ☐ Leaving a lesson mid-unit loses the step progress.
- ☐ Update banner text is truncated at 390 px ("tap to upd…"); shorten to "New version ready".
- ☐ `index.html` has `user-scalable=no` (blocks zoom, an accessibility issue).
- ☐ CLAUDE.md says the engine is copied on `pretest`, but `package.json` has no `pretest` (tests do not need it; fix the doc).
- ☐ Performance: one 469 KB JS chunk; Stockfish runs two depth-12 searches per player move plus the bot search. Fine on a recent
  iPhone, but `React.lazy` for Watch/Profile and depth 10 for the critique would cut first load and battery use. The service
  worker precaches 3.6 MB (wasm + 700 KB puzzles) on first visit — acceptable for an installed PWA.
- ☐ Puzzle header: "White to move" wraps to two lines when the solved puzzle lists 3 long theme names; XP/badge toasts cover the action buttons for 3 s.
- ☐ Hanging-piece reason reads "is attacked by cheaper piece" (missing "a").

## What is good
- Content is mostly sound: 39/39 lesson move steps and 231/231 book moves pass Stockfish; legality tests cover every line.
- The puzzle set is real Lichess data, well spread over themes; rating, streak, XP, badges, stars and progress persist across
  reloads; the update banner works as designed (no silent reload mid-lesson).
- The UI is consistent, big-target and clearly mobile-first; the coach character and celebrations are motivating.
