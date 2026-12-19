import { describe, expect, it } from 'vitest';
import { UNITS } from '../learn/units';
import { REGIONS, regionOf, regionUnlockedBy } from '../learn/world';
import { BADGES, starsFor, levelOf } from '../progress/xp';
import { MEDALS } from '../progress/medals';
import { BOARDS, OUTFIT, SLOTS, boardOk, outfitOk, unlockedAt } from './items';

describe('world map', () => {
  it('regions list every unit exactly once, in path order', () => {
    expect(REGIONS.flatMap((r) => r.units)).toEqual(UNITS.map((u) => u.id));
  });
  it('finds the region of a unit', () => {
    expect(regionOf('forks')?.id).toBe('village');
    expect(regionOf('nope')).toBeUndefined();
  });
  it('announces a new region only when this completion unlocked it (AUDIT)', () => {
    const order = UNITS.map((u) => u.id);
    const forest = ['values', 'cct'];
    expect(regionUnlockedBy(order, forest, [...forest, 'hanging'])?.id).toBe('village');
    expect(regionUnlockedBy(order, ['values'], forest)).toBeNull(); // still in the forest
    // replaying a finished forest unit while the village is already open: nothing new
    const more = [...forest, 'hanging', 'mates'];
    expect(regionUnlockedBy(order, more, more)).toBeNull();
  });
});

describe('stars', () => {
  it('3 for clean, 2 for some hints, 1 for many mistakes', () => {
    expect(starsFor([1, 1, 1])).toBe(3);
    expect(starsFor([1, 0.5, 1, 1])).toBe(3);
    expect(starsFor([1, 0.5, 0.5, 1])).toBe(2);
    expect(starsFor([0, 0.5, 0, 1])).toBe(1);
    expect(starsFor([])).toBe(3);
  });
});

describe('rewards', () => {
  it('has a medal for every badge', () => {
    for (const b of BADGES) expect(MEDALS[b.id], b.id).toBeDefined();
  });
  it('ids are unique and the default board is free', () => {
    expect(new Set(BOARDS.map((b) => b.id)).size).toBe(BOARDS.length);
    expect(BOARDS.find((b) => b.id === 'classic')?.level).toBe(1);
    for (const s of SLOTS) expect(new Set(OUTFIT[s].map((o) => o.id)).size).toBe(OUTFIT[s].length);
  });
  it('locks by level', () => {
    expect(boardOk('walnut', 1)).toBe(false);
    expect(boardOk('walnut', 2)).toBe(true);
    expect(outfitOk('hat', '', 1)).toBe(true);
    expect(outfitOk('hat', 'crown', 6)).toBe(false);
    expect(outfitOk('hat', 'crown', 7)).toBe(true);
  });
  it('lists what a level unlocks', () => {
    expect(unlockedAt(2).map((u) => u.name)).toEqual(expect.arrayContaining(['Walnut', 'Scholar cap', 'Bow tie']));
    expect(levelOf(100).level).toBe(2);
  });
});
