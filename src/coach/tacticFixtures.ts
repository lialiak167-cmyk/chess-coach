// Positions for the tactic detectors (pins, skewers, back rank, ...). Plain data, no imports: used by
// tactics.test.ts AND by scripts/verify-detectors.mjs, which checks with Stockfish that `pv[0]` really is the best move.
// Most are real Lichess puzzles (id given, CC0); the rest are built by hand.

export interface TacticFixture {
  id: string;
  theme: 'pin' | 'pinnedDefender' | 'skewer' | 'backRank' | 'trapped' | 'removeDefender' | 'passedPawn';
  fen: string;
  pv: string[]; // UCI, side to move first
}

export const TACTIC_FIXTURES: TacticFixture[] = [
  { id: 'Vy7z2', theme: 'pin', fen: '8/6p1/7p/7P/1PR3P1/1K2qk2/8/8 w - - 6 49', pv: ['c4c3', 'e3c3', 'b3c3'] },
  { id: '7ApU3', theme: 'pin', fen: '8/5k2/8/p4q2/3Bp3/2P4P/4R3/4K3 w - - 2 56', pv: ['e2f2', 'f7e6', 'f2f5'] },
  { id: 'BFUcw', theme: 'pin', fen: '8/p7/1pK1Q1k1/6p1/PP3r2/8/8/8 b - - 4 57', pv: ['f4f6', 'e6f6', 'g6f6'] },
  { id: 'hand-pinned-defender', theme: 'pinnedDefender', fen: '4k3/5p2/4n3/8/5r2/8/8/2B1R1K1 w - - 0 1', pv: ['c1f4'] },
  { id: 'NTIrG', theme: 'skewer', fen: '6k1/5p2/5rp1/7p/4K2P/4Q1P1/8/8 b - - 13 61', pv: ['f6e6', 'e4f4', 'e6e3'] },
  { id: 'Asb2S', theme: 'skewer', fen: '8/p7/1p2kp2/8/r3n2R/8/2P4P/2K1R3 b - - 1 42', pv: ['a4a1', 'c1b2', 'a1e1'] },
  { id: 'twued', theme: 'skewer', fen: '1bk5/8/1p6/5R2/1P4Pp/5P2/7r/6K1 w - - 0 35', pv: ['f5f8', 'c8d7', 'f8b8'] },
  { id: 'Quago', theme: 'backRank', fen: 'b1r3k1/4Rppp/pB6/3p4/1p6/7P/PPr2PP1/4R1K1 w - - 0 25', pv: ['e7e8', 'c8e8', 'e1e8'] },
  { id: 'VkX99', theme: 'backRank', fen: 'r1b3k1/ppp2rpp/1q6/8/PnB5/B7/5PPP/3RR1K1 w - - 0 19', pv: ['e1e8'] },
  { id: 'nNVbz', theme: 'backRank', fen: 'r6k/5Qpp/pq1pr3/1p6/3R4/PP6/1P4PP/5RK1 w - - 1 26', pv: ['f7f8', 'a8f8', 'f1f8'] },
  { id: 'MFbbM', theme: 'trapped', fen: 'r4r1k/pppn1ppp/4p1b1/8/2BPP3/2N2P1q/PP3K2/R2Q1R2 w - - 4 18', pv: ['f1h1', 'h3h1', 'd1h1'] },
  { id: 'KsVsl', theme: 'removeDefender', fen: '3r1rk1/1pp1nppp/p2q4/8/8/5N1P/PP3PP1/R2QR1K1 w - - 0 17', pv: ['d1d6', 'd8d6', 'e1e7'] },
  { id: 'NCsvA', theme: 'removeDefender', fen: '1rr2bk1/1q3p1p/3p2p1/1p1Qp3/1P5P/3PP1P1/1B3P2/2R2RK1 w - - 1 25', pv: ['d5b7', 'b8b7', 'c1c8'] },
  { id: '4n6gQ', theme: 'passedPawn', fen: '8/8/1Np3kP/8/p7/8/7K/8 b - - 0 49', pv: ['a4a3', 'b6d7', 'a3a2'] },
];
