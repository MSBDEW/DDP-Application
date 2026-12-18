import { Action, applyAction, bricksOf, coinsOf, emptyState, fundOf, GameState, headcountFactor, petsOwned, PLAYER_LEVELS, teamLevel } from './economy';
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

test('v0.27 pets: bought from Lv20 at their own price, owned pets switch free, higher pets need higher levels', () => {
  let s = gift(base(), 's1', 2000);
  expect(applyAction(s, { type: 'setPet', userId: 's1', pet: 'dog', at: '2026-12-10T05:00:00Z' }).error).toBe('ปลดล็อกที่ Lv20');
  s = { ...s, bonusXp: { s1: PLAYER_LEVELS[19] } }; // exactly Lv20
  expect(applyAction(s, { type: 'setPet', userId: 's1', pet: 'dragon', at: '2026-12-10T05:00:00Z' }).error).toBe('ปลดล็อกที่ Lv30');
  s = run(s, { type: 'setPet', userId: 's1', pet: 'dog', at: '2026-12-10T05:00:00Z' });
  expect(coinsOf(s, 's1')).toBe(2000 - 200);
  s = run(s, { type: 'setPet', userId: 's1', pet: 'cat', at: '2026-12-10T05:00:00Z' });
  expect(coinsOf(s, 's1')).toBe(1600);
  s = run(s, { type: 'setPet', userId: 's1', pet: 'dog', at: '2026-12-10T05:00:00Z' }); // owned → free
  expect(coinsOf(s, 's1')).toBe(1600); expect(s.users.find(u => u.id === 's1')!.pet).toBe('dog');
  expect(petsOwned(s.users.find(u => u.id === 's1')!).sort()).toEqual(['cat', 'dog']);
  s = run(s, { type: 'setPet', userId: 's1', pet: '', at: '2026-12-10T05:00:00Z' }); // put away
  expect(s.users.find(u => u.id === 's1')!.pet).toBeUndefined();
  s = run(s, { type: 'setPet', userId: 's1', pet: 'cat', at: '2026-12-10T05:00:00Z' });
  expect(coinsOf(s, 's1')).toBe(1600);
  const poor = gift(base(), 'a1', 50);
  expect(applyAction({ ...poor, bonusXp: { a1: 99999 } }, { type: 'setPet', userId: 'a1', pet: 'dog', at: '2026-12-10T05:00:00Z' }).error).toBe('เหรียญไม่พอ');
});

test('v0.27 pets: a pet picked before v0.27 (old Lv15 rule) is kept free, even below Lv20', () => {
  let s = gift(base(), 's1', 500);
  s = { ...s, users: s.users.map(u => (u.id === 's1' ? { ...u, pet: 'drone' } : u)), bonusXp: { s1: PLAYER_LEVELS[16] } };
  expect(petsOwned(s.users.find(u => u.id === 's1')!)).toEqual(['drone']);
  expect(applyAction(s, { type: 'setPet', userId: 's1', pet: 'dog', at: '2026-12-10T05:00:00Z' }).error).toBe('ปลดล็อกที่ Lv20');
  s = run(s, { type: 'setPet', userId: 's1', pet: '', at: '2026-12-10T05:00:00Z' }, { type: 'setPet', userId: 's1', pet: 'drone', at: '2026-12-10T05:00:00Z' });
  expect(coinsOf(s, 's1')).toBe(500);
});
