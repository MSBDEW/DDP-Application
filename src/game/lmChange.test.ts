import { activeLms, lmById } from './catalog';
import { Action, applyAction, emptyState, GameState, newsItems } from './economy';
const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => { const r = applyAction(st, a); if (r.error) throw new Error(r.error); return r.state; }, s);
const reg = (id: string, role?: 'manager') => ({ type: 'register', user: { id, username: id, passHash: 'x', firstName: id, lastName: id, gameName: id.toUpperCase(), deptId: id === 'm' ? 'solution' : 'admin', avatar: { body: 'n', hair: 0, skin: '#fff' }, role } } as Action);
const base = () => run(emptyState(), reg('m', 'manager'), reg('h'), reg('a'), { type: 'approveUser', by: 'm', userId: 'h' }, { type: 'approveUser', by: 'm', userId: 'a' },
  { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-4'] });
const req = (over: Partial<any> = {}) => ({ type: 'requestLm', req: { id: 'r1', deptId: 'admin', by: 'h', at: '2026-12-07T03:00:00Z', op: 'add', titleTh: 'ตรวจ ASN ก่อนรับสินค้า', kind: 'check', reason: 'ลดเคสรับผิด', ...over } } as Action);

test('every LM is played daily (weekly/event become daily)', () => {
  expect(activeLms().every(l => l.frequency === 'daily')).toBe(true);
  expect(lmById('sol-2')?.cadenceTh).toBeTruthy();
});

test('only the head the Manager appointed can request an LM change', () => {
  const s = base();
  expect(applyAction(s, req()).error).toBeTruthy();
  const s2 = run(s, { type: 'setDeptHead', by: 'm', deptId: 'admin', userId: 'h' });
  expect(applyAction(s2, req({ by: 'a' })).error).toBeTruthy();
  expect(applyAction(s2, req({ by: 'm' })).error).toBeTruthy();
  expect(applyAction(s2, req()).error).toBeUndefined();
});

test('Manager approves add / edit / remove; change is logged and pinned on the news board until the next meeting', () => {
  let s = run(base(), { type: 'setDeptHead', by: 'm', deptId: 'admin', userId: 'h' }, req());
  expect(activeLms('admin')).toHaveLength(4);
  expect(applyAction(s, { type: 'decideLm', by: 'h', reqId: 'r1', approve: true, at: '2026-12-07T04:00:00Z' }).error).toBeTruthy();
  s = run(s, { type: 'decideLm', by: 'm', reqId: 'r1', approve: true, at: '2026-12-07T04:00:00Z' });
  expect(activeLms('admin').map(l => l.code)).toEqual(['LM1', 'LM2', 'LM3', 'LM4', 'LM5']);
  const r1 = s.lmRequests![0]; expect(r1.status).toBe('approved'); expect(r1.decidedAt).toBe('2026-12-07T04:00:00Z');
  const n = s.notices!.find(x => x.id === 'lm-r1')!; expect(n.until).toBe('2026-12-11T09:00:00.000Z');
  expect(newsItems(s, new Date('2026-12-10T03:00:00Z')).some(i => i.id === 'nt-lm-r1')).toBe(true);
  expect(newsItems(s, new Date('2026-12-11T10:00:00Z')).some(i => i.id === 'nt-lm-r1')).toBe(false);
  // edit, then remove an LM a member has taken
  s = run(s, req({ id: 'r2', op: 'edit', lmId: 'adm-1', titleTh: 'ตรวจ E-POD ทุก Order ก่อน 10:00' }), { type: 'decideLm', by: 'm', reqId: 'r2', approve: true, at: '2026-12-08T04:00:00Z' });
  expect(lmById('adm-1')?.titleTh).toBe('ตรวจ E-POD ทุก Order ก่อน 10:00');
  s = run(s, req({ id: 'r3', op: 'remove', lmId: 'adm-4', titleTh: '' }), { type: 'decideLm', by: 'm', reqId: 'r3', approve: false, at: '2026-12-08T05:00:00Z' });
  expect(activeLms('admin')).toHaveLength(5);
  s = run(s, req({ id: 'r4', op: 'remove', lmId: 'adm-4', titleTh: '' }), { type: 'decideLm', by: 'm', reqId: 'r4', approve: true, at: '2026-12-08T06:00:00Z' });
  expect(activeLms('admin').some(l => l.id === 'adm-4')).toBe(false);
  expect(s.users.find(u => u.id === 'a')!.activeLmIds).toEqual(['adm-1']);
  expect(lmById('adm-4')?.retired).toBe(true); // history keeps resolving
  expect(s.lmRequests!.map(r => r.status)).toEqual(['approved', 'approved', 'rejected', 'approved']);
});
