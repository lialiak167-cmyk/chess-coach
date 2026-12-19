import type { Line } from '../engine/engine';

export type Verdict = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';

export interface CritiqueInput {
  fenBefore: string; // position before the player's move
  moveUci: string;
  bestLine: Line; // engine's best line from fenBefore
  afterLine: Line; // engine's best line from the position after the move
  verdict: Verdict;
}
export interface WhyInput {
  fen: string; // current position (player to move)
  bestLine: Line;
  lastMoveUci?: string; // opponent's last move, if any
  fenBeforeLast?: string;
  /** Engine line for the same position with the OPPONENT to move again (a "null move"): what they threaten. */
  threatLine?: Line;
}
export interface HintSteps {
  idea: string; // stage 1: which piece / what idea
  target: string; // stage 2: where
  move: string; // stage 3: the move itself
  from: string;
  to: string;
}

/** Swap implementations (rule-based now, an LLM later) without touching the UI. */
export interface ExplanationProvider {
  readonly name: string;
  hint(fen: string, bestLine: Line): Promise<HintSteps> | HintSteps;
  whyBest(input: WhyInput): Promise<string> | string;
  whyOpponent(input: WhyInput): Promise<string> | string;
  critique(input: CritiqueInput): Promise<string> | string;
}
