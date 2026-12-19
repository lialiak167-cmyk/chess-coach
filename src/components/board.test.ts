import { describe, expect, it } from 'vitest';
import { isPromotion } from './Board';

describe('promotion picker trigger', () => {
  it('only for legal pawn moves to the last rank', () => {
    expect(isPromotion('8/4NP1k/3pK2p/8/3B4/p7/7P/1q2b3 w - - 0 53', 'f7', 'f8')).toBe(true);
    expect(isPromotion('8/4NP1k/3pK2p/8/3B4/p7/7P/1q2b3 w - - 0 53', 'h2', 'h3')).toBe(false);
    expect(isPromotion('8/4k3/8/8/8/8/p7/4K3 b - - 0 1', 'a2', 'a1')).toBe(true);
    expect(isPromotion('5n2/4kP2/8/8/8/8/8/4K3 w - - 0 1', 'f7', 'f8')).toBe(false); // blocked
  });
});
