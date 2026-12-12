import { Action, applyAction, bricksOf, coinsOf, emptyState, fundOf, GameState, headcountFactor, teamLevel } from './economy';
import { teamLevelCost } from './catalog';
const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => { const r = applyAction(st, a); if (r.error) throw new Error(r.error); return r.state; }, s);
const reg = (id: string, deptId: string, role?: 'manager') => ({ type: 'register', user: { id, username: id, passHash: 'x', firstName: id, lastName: id, gameName: id, deptId, avatar: { body: 'n', hair: 0, skin: '#fff' }, role } } as Action);
const ok = (id: string) => ({ type: 'approveUser', by: 'm', userId: id } as Action);
/** Solution 1 person, System Admin 3 people → average 2: factors ×2 and ×0.67. */
const base = () => run(emptyState(), reg('m', 'solution', 'manager'), reg('s1', 'solution'), reg('a1', 'admin'), reg('a2', 'admin'), reg('a3', 'admin'), ok('s1'), ok('a1'), ok('a2'), ok('a3'));
const gift = (s: GameState, userId: string, coins: number): GameState => ({ ...s, ledger: [...s.ledger, { userId, deptId: s.users.find(u => u.id === userId)!.deptId, coins, bricks: 0, reason: 'test', at: '2026-12-10T03:00:00Z' }] });

test('headcount factor = average team size ÷ own team size', () => {
  const s = base();
  expect(headcountFactor(s, 'solution')).toBeCloseTo(2);
  expect(headcountFactor(s, 'admin')).toBeCloseTo(2 / 3);
});

test('equally diligent teams get the same bricks whatever their size', () => {
  let s = base();
  for (const u of ['s1', 'a1', 'a2', 'a3']) s = run(s, { type: 'claimSanta', userId: u, at: '2026-12-10T03:00:00Z' });
  expect(bricksOf(s, 'solution')).toBeCloseTo(bricksOf(s, 'admin'), 0);
});

test('donations fill the team fund (headcount-adjusted), cost coins, and only the head levels the team up', () => {
  let s = gift(gift(base(), 's1', 500), 'a1', 500);
  s = run(s, { type: 'donate', userId: 's1', coins: 100, at: '2026-12-10T04:00:00Z' }, { type: 'donate', userId: 'a1', coins: 100, at: '2026-12-10T04:00:00Z' });
  expect(coinsOf(s, 's1')).toBe(400);
  expect(fundOf(s, 'solution')).toBeCloseTo(200); expect(fundOf(s, 'admin')).toBeCloseTo(66.7, 0);
  expect(applyAction(s, { type: 'donate', userId: 's1', coins: 9999, at: '2026-12-10T04:00:00Z' }).error).toBe('เหรียญไม่พอ');
  expect(applyAction(s, { type: 'teamLevelUp', by: 's1', deptId: 'solution', at: '2026-12-10T05:00:00Z' }).error).toBe('เฉพาะหัวหน้าแผนก');
  s = run(s, { type: 'setDeptHead', by: 'm', deptId: 'solution', userId: 's1' }, { type: 'teamLevelUp', by: 's1', deptId: 'solution', at: '2026-12-10T05:00:00Z' });
  expect(teamLevel(s, 'solution').level).toBe(2);
  expect(fundOf(s, 'solution')).toBeCloseTo(200 - teamLevelCost(1));
  expect(applyAction(s, { type: 'teamLevelUp', by: 'm', deptId: 'admin', at: '2026-12-10T05:00:00Z' }).error).toBe('กองทุนทีมยังไม่พอ');
});

test('pets unlock at Lv15; first pick free, a change costs coins', () => {
  let s = gift(base(), 's1', 1000);
  expect(applyAction(s, { type: 'setPet', userId: 's1', pet: 'dog', at: '2026-12-10T05:00:00Z' }).error).toBe('ปลดล็อกที่ Lv15');
  s = { ...s, bonusXp: { s1: 99999 } };
  s = run(s, { type: 'setPet', userId: 's1', pet: 'dog', at: '2026-12-10T05:00:00Z' });
  expect(coinsOf(s, 's1')).toBe(1000);
  s = run(s, { type: 'setPet', userId: 's1', pet: 'drone', at: '2026-12-10T05:00:00Z' });
  expect(coinsOf(s, 's1')).toBe(850); expect(s.users.find(u => u.id === 's1')!.pet).toBe('drone');
});
