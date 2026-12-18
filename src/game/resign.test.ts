import { describe, expect, it } from 'vitest';
import { applyAction, coinsOf, fundOf, GameState, Action, headcountFactor, deptLmPct, weekPeriod, resignedUsers, bricksOf } from './economy';
import { seedState } from '../data/seed';
import { deptStamp } from './scoreboard';
import { bkkDateKey, isoWeekKey } from './time';

const PW = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4'; // seed password 1234
const run = (s: GameState, ...acts: Action[]) => acts.reduce((st, a) => { const r = applyAction(st, a); if (r.error) throw new Error(r.error); return r.state; }, s);
const at = '2026-12-18T04:00:00.000Z';
const base = () => run(seedState(new Date(at)), { type: 'setDeptHead', by: 'dew', deptId: 'asset', userId: 'boss' } as Action);
const resign = (by: string, userId: string, passHash = PW): Action => ({ type: 'resignUser', by, userId, passHash, at });

describe('resignation (Dew 2026-12-18): head presses, confirms with own password, takes effect at once', () => {
  it('only the head of that team or the Manager, with their own correct password', () => {
    const s = base();
    expect(applyAction(s, resign('boss', 'joy', 'wrong')).error).toContain('รหัสผ่าน');
    expect(applyAction(s, resign('ton', 'joy')).error).toBeTruthy(); // another team's member
    expect(applyAction(s, resign('boss', 'boss')).error).toBeTruthy(); // not yourself
    expect(applyAction(s, resign('boss', 'joy')).error).toBeUndefined();
    expect(applyAction(s, resign('dew', 'joy')).error).toBeUndefined();
  });
  it('closes the account, keeps history, and lists the person for the Thank-you board', () => {
    const s0 = base(); const logs = s0.logs.filter(l => l.userId === 'joy').length;
    const s = run(s0, resign('boss', 'joy'));
    const u = s.users.find(u => u.id === 'joy')!;
    expect(u.status).toBe('resigned'); expect(u.resignedAt).toBe(at); expect(u.resignedBy).toBe('boss');
    expect(s.logs.filter(l => l.userId === 'joy').length).toBe(logs);
    expect(resignedUsers(s).map(u => u.id)).toEqual(['joy']);
    expect(applyAction(s, { type: 'logLm', userId: 'joy', lmId: 'ast-1', at } as Action).error).toContain('ปิด');
  });
  it('moves every personal coin into the team fund 1:1, whole numbers, and team bricks stay', () => {
    const s0 = base(); const c = coinsOf(s0, 'joy'); const f = fundOf(s0, 'asset'); const b = bricksOf(s0, 'asset');
    expect(c).toBeGreaterThan(0);
    const s = run(s0, resign('boss', 'joy'));
    expect(coinsOf(s, 'joy')).toBe(0);
    expect(fundOf(s, 'asset')).toBe(f + Math.floor(c));
    expect(bricksOf(s, 'asset')).toBe(b);
  });
  it('team size, headcount factor, LM % and BAD stop counting the person immediately', () => {
    const s0 = base(); const now = new Date(at); const wk = weekPeriod(isoWeekKey(now));
    const before = headcountFactor(s0, 'asset');
    const s = run(s0, resign('boss', 'joy'));
    expect(headcountFactor(s, 'asset')).toBeGreaterThan(before);
    const alone = run(s0, { type: 'removeUser', by: 'dew', userId: 'joy', at } as Action); // same % as if joy never counted
    expect(deptLmPct(s, 'asset', now, wk).pct).toBe(deptLmPct(alone, 'asset', now, wk).pct);
    const day = bkkDateKey(new Date(Date.parse(at) - 86400000));
    expect(deptStamp(s, 'asset', day, bkkDateKey(now)).lmCases).toBe(deptStamp(alone, 'asset', day, bkkDateKey(now)).lmCases);
  });
  it('a resigning head leaves the head seat empty', () => {
    const s = run(base(), resign('dew', 'boss'));
    expect(s.deptHead?.asset).toBeUndefined();
  });
});

import { flightCrew } from '../three/ThankYouGarden';
describe('hourly Thank-you flight (gimmick)', () => {
  it('2–4 random travellers, same crew for the same hour on every device, a new mix next hour', () => {
    const a = flightCrew(493000), b = flightCrew(493000), c = flightCrew(493001);
    expect(a.length).toBeGreaterThanOrEqual(2); expect(a.length).toBeLessThanOrEqual(4);
    expect(a).toEqual(b); expect(JSON.stringify(a)).not.toEqual(JSON.stringify(c));
  });
});
