import { describe, expect, it } from 'vitest';
import { levelFromTable, PLAYER_LEVELS, TEAM_LEVELS } from './economy';
describe('level tables', () => {
  it('15 player levels and 10 team levels', () => { expect(PLAYER_LEVELS).toHaveLength(15); expect(TEAM_LEVELS).toHaveLength(10); });
  it('starts at Lv1 and maxes out', () => {
    expect(levelFromTable(0, PLAYER_LEVELS)).toMatchObject({ level: 1, into: 0 });
    expect(levelFromTable(PLAYER_LEVELS[1], PLAYER_LEVELS).level).toBe(2);
    expect(levelFromTable(999999, PLAYER_LEVELS)).toMatchObject({ level: 15, max: true });
    expect(levelFromTable(999999, TEAM_LEVELS)).toMatchObject({ level: 10, max: true });
  });
  it('balance: a steady player (~90% of a perfect 345 EXP week) hits Lv15 in Aug 2027, a half-effort one does not', () => {
    const weeksToAug15 = 37; // 1 Dec 2026 → mid Aug 2027
    expect(levelFromTable(345 * 0.9 * weeksToAug15, PLAYER_LEVELS).level).toBe(15);
    expect(levelFromTable(345 * 0.9 * 30, PLAYER_LEVELS).level).toBeLessThan(15); // not before ~July
    expect(levelFromTable(345 * 0.5 * 43, PLAYER_LEVELS).level).toBeLessThan(15); // half effort, whole season
  });
});
