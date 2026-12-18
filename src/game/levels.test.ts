import { describe, expect, it } from 'vitest';
import { levelFromTable, PLAYER_LEVELS, PLAYER_MAX_LEVEL } from './economy';
describe('level tables', () => {
  it('30 player levels (v0.27)', () => { expect(PLAYER_MAX_LEVEL).toBe(30); expect(PLAYER_LEVELS).toHaveLength(30); });
  it('starts at Lv1 and maxes out at Lv30', () => {
    expect(levelFromTable(0, PLAYER_LEVELS)).toMatchObject({ level: 1, into: 0 });
    expect(levelFromTable(PLAYER_LEVELS[1], PLAYER_LEVELS).level).toBe(2);
    expect(levelFromTable(999999, PLAYER_LEVELS)).toMatchObject({ level: 30, max: true });
  });
  it('v0.19 balance kept: Lv1–15 unchanged, every daily task (~340 EXP/week) reaches Lv15 within 4 months', () => {
    expect(PLAYER_LEVELS[14]).toBe(5400);
    expect(levelFromTable(340 * 16, PLAYER_LEVELS).level).toBe(15);
    expect(levelFromTable(340 * 15, PLAYER_LEVELS).level).toBeLessThan(15);
  });
  it('v0.27: Lv16–30 cost a flat 500 EXP each (whole numbers), Lv30 = 12,900 ≈ 38 weeks of full effort', () => {
    for (let i = 15; i < 30; i++) expect(PLAYER_LEVELS[i] - PLAYER_LEVELS[i - 1]).toBe(500);
    expect(PLAYER_LEVELS[29]).toBe(12900);
    expect(levelFromTable(340 * 38, PLAYER_LEVELS).level).toBe(30);
    expect(levelFromTable(340 * 36, PLAYER_LEVELS).level).toBeLessThan(30);
    expect(levelFromTable(340 * 0.5 * 40, PLAYER_LEVELS).level).toBeLessThan(20);
  });
});
