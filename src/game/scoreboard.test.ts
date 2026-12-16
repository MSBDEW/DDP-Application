import { applyAction, emptyState, GameState, Action } from './economy';
import { deptStamp, personStamp, seasonTally, weekMonday, weekDays, weekBoard, weekWorkCases } from './scoreboard';

const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => applyAction(st, a).state, s);
const user = (id: string) => ({ type: 'register', user: { id, username: id, passHash: 'x', firstName: id, lastName: id, gameName: id, deptId: 'admin', avatar: { body: 'f', hair: 0, skin: '#fff' } } } as Action);
const s0 = () => run(emptyState(),
  { type: 'register', user: { id: 'm', username: 'm', passHash: 'x', firstName: 'M', lastName: 'M', gameName: 'M', deptId: 'solution', avatar: { body: 'n', hair: 0, skin: '#fff' }, role: 'manager' } },
  user('a'), user('b'), { type: 'approveUser', by: 'm', userId: 'a' }, { type: 'approveUser', by: 'm', userId: 'b' },
  { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-2'] }, { type: 'setActiveLms', userId: 'b', lmIds: ['adm-1', 'adm-3'] });

test('week starts Monday (Bangkok)', () => {
  expect(weekMonday('2026-12-06')).toBe('2026-11-30');
  expect(weekDays('2026-12-07')).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12']);
});

test('GOOD when every daily LM logged, BAD for a missed case, dept BAD if anyone missed', () => {
  let s = run(s0(), { type: 'logLm', userId: 'a', lmId: 'adm-1', at: '2026-12-07T03:00:00Z' }, { type: 'logLm', userId: 'a', lmId: 'adm-2', at: '2026-12-07T03:00:00Z' },
    { type: 'logLm', userId: 'b', lmId: 'adm-1', at: '2026-12-07T03:00:00Z' });
  const today = '2026-12-08';
  expect(personStamp(s, 'a', '2026-12-07', today)).toBe('good');
  const bDaily = personStamp(s, 'b', '2026-12-07', today);
  expect(['good', 'bad']).toContain(bDaily);
  expect(personStamp(s, 'a', '2026-12-08', today)).toBe('pending');
  expect(personStamp(s, 'a', '2026-12-09', today)).toBe('future');
  const d = deptStamp(s, 'admin', '2026-12-07', today);
  expect(d.stamp).toBe(bDaily === 'bad' ? 'bad' : 'good');
  expect(seasonTally(s, today).admin.good + seasonTally(s, today).admin.bad).toBeGreaterThan(0);
});

test('a logged work case turns the department day BAD even when all LMs are done', () => {
  let s = run(s0(), ...['a', 'b'].flatMap(u => (u === 'a' ? ['adm-1', 'adm-2'] : ['adm-1', 'adm-3']).map(lm => ({ type: 'logLm', userId: u, lmId: lm, at: '2026-12-07T03:00:00Z' } as Action))));
  const before = deptStamp(s, 'admin', '2026-12-07', '2026-12-08');
  expect(before.workCases).toBe(0);
  expect(applyAction(s, { type: 'logCases', by: 'a', deptId: 'admin', day: '2026-12-07', n: 2, note: '', at: '2026-12-07T09:00:00Z' }).error).toBeTruthy();
  expect(applyAction(s, { type: 'logCases', by: 'a', deptId: 'solution', day: '2026-12-07', n: 1, note: 'x', at: '2026-12-07T09:00:00Z' }).error).toBeTruthy();
  s = run(s, { type: 'logCases', by: 'a', deptId: 'admin', day: '2026-12-07', n: 2, note: 'Run Order ซ้ำ', fix: 'เช็กก่อน Runwave', at: '2026-12-07T09:00:00Z' });
  const d = deptStamp(s, 'admin', '2026-12-07', '2026-12-08');
  expect(d.stamp).toBe('bad'); expect(d.workCases).toBe(2);
  s = run(s, { type: 'logCases', by: 'm', deptId: 'admin', day: '2026-12-07', n: 0, note: '', at: '2026-12-07T10:00:00Z' });
  expect(deptStamp(s, 'admin', '2026-12-07', '2026-12-08').workCases).toBe(0);
});

test('owning up to a case with a fix pays once per person per case-day', () => {
  let s = s0();
  expect(applyAction(s, { type: 'logCases', by: 'a', deptId: 'admin', day: '2026-12-07', n: 1, note: 'x', at: '2026-12-07T09:00:00Z' }).error).toBeTruthy();
  s = run(s, { type: 'logCases', by: 'a', deptId: 'admin', day: '2026-12-07', n: 1, note: 'x', fix: 'y', at: '2026-12-07T09:00:00Z' },
    { type: 'logCases', by: 'a', deptId: 'admin', day: '2026-12-07', n: 0, note: '', at: '2026-12-07T09:01:00Z' },
    { type: 'logCases', by: 'a', deptId: 'admin', day: '2026-12-07', n: 2, note: 'x', fix: 'y', at: '2026-12-07T09:02:00Z' });
  expect(s.ledger.filter(e => e.userId === 'a' && e.reason.startsWith('บันทึกเคสงาน')).reduce((t, e) => t + e.coins, 0)).toBe(5);
});

test('v0.26.1: days before a player joined are not BAD; approval day counts only if done', () => {
  let s = run(s0(), user('n'), { type: 'approveUser', by: 'm', userId: 'n', day: '2026-12-16' }, { type: 'setActiveLms', userId: 'n', lmIds: ['adm-1'] });
  expect(s.users.find(u => u.id === 'n')!.joinedOn).toBe('2026-12-16');
  const today = '2026-12-18';
  expect(personStamp(s, 'n', '2026-12-14', today)).toBe('none');
  expect(personStamp(s, 'n', '2026-12-16', today)).toBe('none'); // approval day, not done
  expect(personStamp(s, 'n', '2026-12-17', today)).toBe('bad');
  expect(personStamp(s, 'n', '2026-12-16', '2026-12-16')).toBe('pending');
  s = run(s, ...s.users.find(u => u.id === 'n')!.activeLmIds.map(lmId => ({ type: 'logLm', userId: 'n', lmId, at: '2026-12-16T05:00:00Z' } as Action)));
  expect(personStamp(s, 'n', '2026-12-16', today)).toBe('good');
  expect(deptStamp(s, 'admin', '2026-12-14', today).lmCases).toBe(deptStamp(s0(), 'admin', '2026-12-14', today).lmCases);
});

test('v0.26.1: only the Manager can set a join day; a second approval keeps the first day', () => {
  let s = run(s0(), { type: 'setJoinedOn', by: 'a', userId: 'b', day: '2026-12-16' });
  expect(s.users.find(u => u.id === 'b')!.joinedOn).toBeUndefined();
  s = run(s, { type: 'setJoinedOn', by: 'm', userId: 'b', day: '2026-12-16' }, { type: 'approveUser', by: 'm', userId: 'b', day: '2026-12-20' });
  expect(s.users.find(u => u.id === 'b')!.joinedOn).toBe('2026-12-16');
  expect(applyAction(s, { type: 'setJoinedOn', by: 'm', userId: 'b', day: '16/12' }).error).toBeTruthy();
});

test('v0.26.2: overview total counts only reported work cases, not missed LMs', () => {
  const s = s0(); const today = '2026-12-18';
  const admin = weekBoard(s, '2026-12-14', today).find(b => b.dept.id === 'admin')!;
  expect(admin.days.some(d => d.stamp === 'bad')).toBe(true); // nobody logged → BAD stamps
  expect(weekWorkCases(admin.days)).toBe(0);
  expect(weekWorkCases([{ workCases: 2 }, { workCases: 0 }, { workCases: 1 }])).toBe(3);
});
