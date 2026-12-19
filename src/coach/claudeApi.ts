import type { Line } from '../engine/engine';
import type { CritiqueInput, ExplanationProvider, HintSteps, WhyInput } from './types';
import { RuleBasedProvider } from './ruleBased';

/**
 * STUB for a later phase: explanations written by Claude. Disabled by default.
 * The user will paste an API key in Settings. Until implemented it falls back to the rule-based coach.
 */
export class ClaudeApiProvider implements ExplanationProvider {
  readonly name = 'Claude (not enabled yet)';
  private fallback = new RuleBasedProvider();
  constructor(public apiKey: string) {}
  hint(fen: string, line: Line): HintSteps { return this.fallback.hint(fen, line); }
  whyBest(i: WhyInput) { return this.fallback.whyBest(i); }
  whyOpponent(i: WhyInput) { return this.fallback.whyOpponent(i); }
  critique(i: CritiqueInput) { return this.fallback.critique(i); }
}
