import { expect, test } from 'vitest';
import { applyAction, emptyState, GameState, Action, teamLevel } from './economy';

const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => applyAction(st, a).state, s);
const reg = (id: string, deptId: any, role?: any): Action => ({ type: 'register', user: { id, username: id, passHash: 'x', firstName: id, lastName: id, gameName: id, deptId, avatar: { body: 'n', hair: 0, skin: '#fff' }, ...(role ? { role } : {}) } } as any);
const log = (u: string, lm: string, at: string) => ({ type: 'logLm', userId: u, lmId: lm, at } as any);
const setup = () => run(emptyState(), reg('m', 'solution', 'manager'), reg('a', 'inventory'), reg('b', 'inventory'),
  { type: 'approveUser', by: 'm', userId: 'a' } as any, { type: 'approveUser', by: 'm', userId: 'b' } as any);

test('v0.21 trial gift: +1 team Lv the moment every member finishes all daily LMs that day', () => {
  let s = run(setup(), log('a', 'inv-1', '2026-12-14T02:00:00Z'), log('a', 'inv-2', '2026-12-14T02:01:00Z'), log('b', 'inv-1', '2026-12-14T03:00:00Z'));
  expect(teamLevel(s, 'inventory').level).toBe(1); // b still has inv-2 pending
  s = run(s, log('b', 'inv-2', '2026-12-14T03:01:00Z'));
  expect(teamLevel(s, 'inventory').level).toBe(2);
  expect(s.teamGiftDays?.inventory).toEqual(['2026-12-14']);
  s = run(s, { type: 'donate', userId: 'a', coins: 1, at: '2026-12-14T05:00:00Z' } as any); // later actions the same day don't pay twice
  expect(teamLevel(s, 'inventory').level).toBe(2);
});

test('v0.21 trial gift: only Mon 14 – Fri 18 Dec 2026, once per day, fund untouched', () => {
  let s = setup();
  for (const d of ['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-18', '2026-12-19', '2026-12-21'])
    for (const u of ['a', 'b']) s = run(s, log(u, 'inv-1', `${d}T02:00:00Z`), log(u, 'inv-2', `${d}T02:00:00Z`));
  expect(teamLevel(s, 'inventory').level).toBe(4); // 14, 15, 18
  expect(s.fundSpent?.inventory ?? 0).toBe(0);
  expect(teamLevel(s, 'asset').level).toBe(1); // no members → no gift
});
