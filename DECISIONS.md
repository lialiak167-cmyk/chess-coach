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
