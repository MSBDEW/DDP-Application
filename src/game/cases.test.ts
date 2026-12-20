import { applyAction, emptyState, GameState, Action, caseTextError } from './economy';
import { caseCount, caseDetail, casesOf, deptStamp } from './scoreboard';

const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => { const r = applyAction(st, a); if (r.error) throw new Error(r.error); return r.state; }, s);
const user = (id: string, deptId = 'admin') => ({ type: 'register', user: { id, username: id, passHash: 'x', firstName: id, lastName: id, gameName: id, deptId, avatar: { body: 'f', hair: 0, skin: '#fff' } } } as Action);
const s0 = () => run(emptyState(),
  { type: 'register', user: { id: 'm', username: 'm', passHash: 'x', firstName: 'M', lastName: 'M', gameName: 'M', deptId: 'solution', avatar: { body: 'n', hair: 0, skin: '#fff' }, role: 'manager' } },
  user('a'), user('b'), user('c', 'asset'), { type: 'approveUser', by: 'm', userId: 'a' }, { type: 'approveUser', by: 'm', userId: 'b' }, { type: 'approveUser', by: 'm', userId: 'c' },
  { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-2'] }, { type: 'setActiveLms', userId: 'b', lmIds: ['adm-1', 'adm-3'] });
const add = (id: string, by: string, day: string, note = 'Order ซ้ำใน SOA', fix = 'เช็ก Plan Shipment ก่อน Runwave', deptId = 'admin') =>
  ({ type: 'addCase', id, by, deptId, day, note, fix, at: `${day}T09:00:00Z` } as Action);

test('fix is required and both texts need a minimum length', () => {
  expect(caseTextError('Order ซ้ำ', '-')).toMatch(/แนวทางการแก้ไข/);
  expect(caseTextError('ab', 'เช็กก่อน Runwave')).toMatch(/รายละเอียด/);
  expect(caseTextError('Order ซ้ำ', 'เช็กก่อน Runwave')).toBe('');
  const s = s0();
  expect(applyAction(s, add('x', 'a', '2026-12-07', 'Order ซ้ำ', '')).error).toBeTruthy();
  expect(applyAction(s, add('x', 'a', '2026-12-07', 'Order ซ้ำ', '   แก้แล้ว   ')).error).toBeTruthy();
});

test('one person can add several cases the same day; each counts on the board', () => {
  const s = run(s0(), add('1', 'a', '2026-12-07'), add('2', 'a', '2026-12-07'), add('3', 'b', '2026-12-07'));
  expect(casesOf(s, 'admin', '2026-12-07').map(c => c.id)).toEqual(['1', '2', '3']);
  expect(caseCount(s, 'admin', '2026-12-07')).toBe(3);
  expect(deptStamp(s, 'admin', '2026-12-07', '2026-12-08')).toMatchObject({ stamp: 'bad', workCases: 3 });
  // reward still once per person per case-day
  expect(s.ledger.filter(e => e.userId === 'a' && e.reason.startsWith('บันทึกเคสงาน')).length).toBe(1);
  expect(s.ledger.filter(e => e.userId === 'b' && e.reason.startsWith('บันทึกเคสงาน')).length).toBe(1);
});

test('only own team (or Manager) adds; future days and observers refused', () => {
  const s = s0();
  expect(applyAction(s, add('x', 'c', '2026-12-07')).error).toBeTruthy();
  expect(applyAction(s, { ...add('x', 'a', '2026-12-09'), at: '2026-12-08T09:00:00Z' } as Action).error).toBeTruthy();
  expect(applyAction(s, add('x', 'a', '2026-12-13')).error).toMatch(/อาทิตย์/); // Sunday rest day is not on the board
  expect(applyAction(s, add('x', 'm', '2026-12-07')).error).toBeFalsy();
});

test('author, dept head or Manager can edit/remove; others cannot', () => {
  let s = run(s0(), add('1', 'a', '2026-12-07'));
  expect(applyAction(s, { type: 'editCase', id: '1', by: 'b', note: 'แก้รายละเอียด', fix: 'แนวทางใหม่ยาวพอ', at: '2026-12-07T10:00:00Z' }).error).toBeTruthy();
  expect(applyAction(s, { type: 'editCase', id: '1', by: 'a', note: 'แก้รายละเอียด', fix: 'สั้น', at: '2026-12-07T10:00:00Z' }).error).toBeTruthy();
  s = run(s, { type: 'editCase', id: '1', by: 'a', note: 'แก้รายละเอียด', fix: 'แนวทางใหม่ยาวพอ', at: '2026-12-07T10:00:00Z' });
  expect(casesOf(s, 'admin', '2026-12-07')[0]).toMatchObject({ note: 'แก้รายละเอียด', fix: 'แนวทางใหม่ยาวพอ' });
  s = run(s, { type: 'setDeptHead', by: 'm', deptId: 'admin', userId: 'b' } as Action);
  s = run(s, { type: 'removeCase', id: '1', by: 'b', at: '2026-12-07T11:00:00Z' });
  expect(caseCount(s, 'admin', '2026-12-07')).toBe(0);
});

test('old per-day records still count and show beside new entries', () => {
  let s = run(s0(), { type: 'logCases', by: 'a', deptId: 'admin', day: '2026-12-07', n: 2, note: 'เดิม', fix: 'แก้เดิม', at: '2026-12-07T08:00:00Z' }, add('1', 'b', '2026-12-07'));
  expect(caseCount(s, 'admin', '2026-12-07')).toBe(3);
  expect(casesOf(s, 'admin', '2026-12-07')[0]).toMatchObject({ legacyN: 2, note: 'เดิม' });
});

test('case window lists cases and who missed daily LMs, never future days', () => {
  const s = run(s0(), { type: 'logLm', userId: 'a', lmId: 'adm-1', at: '2026-12-07T03:00:00Z' }, { type: 'logLm', userId: 'a', lmId: 'adm-2', at: '2026-12-07T03:00:00Z' }, add('1', 'a', '2026-12-07'));
  const d = caseDetail(s, 'admin', ['2026-12-07', '2026-12-08', '2026-12-09'], '2026-12-08');
  expect(d.map(x => x.day)).toEqual(['2026-12-07', '2026-12-08']);
  expect(d[0].cases.length).toBe(1);
  expect(d[0].missed.map(u => u.id)).toEqual(['b']);
});
