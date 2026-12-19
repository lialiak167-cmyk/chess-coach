import { describe, expect, it } from 'vitest';
import { appHeight } from './viewport';

const iphone = { innerWidth: 390, screenW: 390, screenH: 844 };

describe('appHeight', () => {
  it('keeps innerHeight in a browser tab', () => {
    expect(appHeight({ ...iphone, innerHeight: 664, standalone: false })).toBe(664);
  });
  it('uses the full screen in the home-screen app when the viewport comes out short', () => {
    expect(appHeight({ ...iphone, innerHeight: 797, standalone: true })).toBe(844); // status bar missing
    expect(appHeight({ ...iphone, innerHeight: 810, standalone: true })).toBe(844); // home indicator missing
    expect(appHeight({ ...iphone, innerHeight: 844, standalone: true })).toBe(844);
  });
  it('does not stretch over an open keyboard', () => {
    expect(appHeight({ ...iphone, innerHeight: 500, standalone: true })).toBe(500);
  });
  it('uses the short side of the screen in landscape', () => {
    expect(appHeight({ innerWidth: 844, innerHeight: 370, screenW: 390, screenH: 844, standalone: true })).toBe(390);
  });
});
