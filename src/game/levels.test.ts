import { describe, expect, it } from 'vitest';
import { levelFromTable, PLAYER_LEVELS } from './economy';
describe('level tables', () => {
  it('15 player levels', () => { expect(PLAYER_LEVELS).toHaveLength(15); });
  it('starts at Lv1 and maxes out', () => {
    expect(levelFromTable(0, PLAYER_LEVELS)).toMatchObject({ level: 1, into: 0 });
    expect(levelFromTable(PLAYER_LEVELS[1], PLAYER_LEVELS).level).toBe(2);
    expect(levelFromTable(999999, PLAYER_LEVELS)).toMatchObject({ level: 15, max: true });
  });
  it('v0.19 balance: doing every daily task (~340 EXP/week) reaches Lv15 within 4 months; half effort does not', () => {
    expect(levelFromTable(340 * 16, PLAYER_LEVELS).level).toBe(15);
    expect(levelFromTable(340 * 15, PLAYER_LEVELS).level).toBeLessThan(15);
    expect(levelFromTable(340 * 0.5 * 17, PLAYER_LEVELS).level).toBeLessThan(15);
  });
});
