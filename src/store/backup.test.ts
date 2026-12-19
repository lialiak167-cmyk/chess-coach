import { describe, expect, it, vi } from 'vitest';
import { BACKUP_KEYS, backupDue, makeBackup, parseBackup } from './backup';

describe('progress backup', () => {
  it('round-trips the saved stores', () => {
    const b = makeBackup([{ xp: 120 }, { completed: ['values'] }, undefined, { drilled: [] }, { sound: false }], new Date('2026-12-19T10:00:00Z'));
    expect(b.data['progress-v1']).toEqual({ xp: 120 });
    expect('puzzles-v1' in b.data).toBe(false);
    const back = parseBackup(JSON.stringify(b));
    expect(back.data).toEqual(b.data);
    expect(back.exportedAt).toBe('2026-12-19T10:00:00.000Z');
    expect(BACKUP_KEYS.length).toBe(5);
  });
  it('rejects files that are not backups', () => {
    expect(() => parseBackup('hello')).toThrow(/not JSON/);
    expect(() => parseBackup('{"app":"other","version":1,"data":{}}')).toThrow(/not a Chess Coach backup/);
    expect(() => parseBackup('{"app":"chess-coach","version":2,"data":{"learn-v1":{}}}')).toThrow(/newer version/);
    expect(() => parseBackup('{"app":"chess-coach","version":1,"data":{"learn-v1":5}}')).toThrow(/damaged/);
    expect(() => parseBackup('{"app":"chess-coach","version":1,"data":{"other":{}}}')).toThrow(/empty/);
  });
  it('reminds weekly, and after the first progress if never backed up', () => {
    const now = Date.parse('2026-12-19T10:00:00Z');
    const day = 24 * 3600 * 1000;
    expect(backupDue({ last: null, snoozed: null, persisted: null }, 10, now)).toBe(false);
    expect(backupDue({ last: null, snoozed: null, persisted: null }, 80, now)).toBe(true);
    expect(backupDue({ last: new Date(now - 6 * day).toISOString(), snoozed: null, persisted: null }, 500, now)).toBe(false);
    expect(backupDue({ last: new Date(now - 7 * day).toISOString(), snoozed: null, persisted: null }, 500, now)).toBe(true);
    expect(backupDue({ last: new Date(now - 9 * day).toISOString(), snoozed: new Date(now + day / 2).toISOString(), persisted: null }, 500, now)).toBe(false);
  });
});

describe('stores wait for their saved state (AUDIT)', () => {
  it('an action fired before the load is applied on top of the saved state', async () => {
    let resolve!: (v: unknown) => void;
    vi.resetModules();
    vi.doMock('idb-keyval', () => ({ get: () => new Promise((r) => (resolve = r)), set: vi.fn(async () => undefined) }));
    const { useLearn } = await import('./learn');
    useLearn.getState().complete('cct', 2); // before the load
    expect(useLearn.getState().completed).toEqual([]);
    resolve({ completed: ['values'], stars: { values: 3 } });
    await new Promise((r) => setTimeout(r, 0));
    expect(useLearn.getState().completed).toEqual(['values', 'cct']);
    expect(useLearn.getState().stars).toEqual({ values: 3, cct: 2 });
    vi.doUnmock('idb-keyval');
  });
});
