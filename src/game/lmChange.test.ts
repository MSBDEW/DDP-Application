import { activeLms, lmById } from './catalog';
import { Action, applyAction, bricksOf, coinsOf, emptyState, GameState, engagement, isOnline, newsItems, oldNews, playerLevel, ranking } from './economy';
const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => { const r = applyAction(st, a); if (r.error) throw new Error(r.error); return r.state; }, s);
const reg = (id: string, role?: 'manager') => ({ type: 'register', user: { id, username: id, passHash: 'x', firstName: id, lastName: id, gameName: id.toUpperCase(), deptId: id === 'm' ? 'solution' : 'admin', avatar: { body: 'n', hair: 0, skin: '#fff' }, role } } as Action);
const base = () => run(emptyState(), reg('m', 'manager'), reg('h'), reg('a'), { type: 'approveUser', by: 'm', userId: 'h' }, { type: 'approveUser', by: 'm', userId: 'a' },
  { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-4'] });
const req = (over: Partial<any> = {}) => ({ type: 'requestLm', req: { id: 'r1', deptId: 'admin', by: 'h', at: '2026-12-07T03:00:00Z', op: 'add', titleTh: 'ตรวจ ASN ก่อนรับสินค้า', kind: 'check', reason: 'ลดเคสรับผิด', ...over } } as Action);

test('LMs keep their real cadence', () => {
  expect(lmById('sol-2')?.frequency).toBe('weekly');
  expect(activeLms().filter(l => l.frequency === 'daily').length).toBeGreaterThan(5);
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
  expect(s.users.find(u => u.id === 'a')!.activeLmIds).toEqual(['adm-1', 'admin-cmxcomw00']);
  expect(lmById('adm-4')?.retired).toBe(true); // history keeps resolving
  expect(s.lmRequests!.map(r => r.status)).toEqual(['approved', 'approved', 'rejected', 'approved']);
});

import { deptLmPct, deptRankByPct, weekPeriod } from './economy';
test('weekly LM counts once a week (on Friday) in the % — fair against daily LMs', () => {
  let s = run(base(), { type: 'register', user: { id: 's', username: 's', passHash: 'x', firstName: 's', lastName: 's', gameName: 'S', deptId: 'solution', avatar: { body: 'n', hair: 0, skin: '#fff' } } },
    { type: 'approveUser', by: 'm', userId: 's' }, { type: 'setActiveLms', userId: 's', lmIds: ['sol-1', 'sol-2'] });
  for (const d of ['07', '08', '09', '10', '11']) s = run(s, { type: 'logLm', userId: 's', lmId: 'sol-1', at: `2026-12-${d}T03:00:00Z` });
  s = run(s, { type: 'logLm', userId: 's', lmId: 'sol-2', at: '2026-12-09T03:00:00Z' });
  expect(deptLmPct(s, 'solution', new Date('2026-12-10T10:00:00Z'), weekPeriod('2026-W50'))).toMatchObject({ done: 4, exp: 4, pct: 100 }); // weekly not due yet
  expect(deptLmPct(s, 'solution', new Date('2026-12-11T10:00:00Z'), weekPeriod('2026-W50'))).toMatchObject({ done: 6, exp: 6, pct: 100 });
});

test('department ranking uses LM completion %, so team size and number of LMs do not matter', () => {
  expect(weekPeriod('2026-W50')).toMatchObject({ from: '2026-12-07', to: '2026-12-13' });
  // admin: 2 members × 2 LMs, all done on Mon; solution (manager m only, no players) → 0
  let s = run(base(), { type: 'setActiveLms', userId: 'h', lmIds: ['adm-1', 'adm-2'] }, { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-2'] });
  for (const u of ['h', 'a']) for (const lm of ['adm-1', 'adm-2']) s = run(s, { type: 'logLm', userId: u, lmId: lm, at: '2026-12-07T03:00:00Z' });
  const now = new Date('2026-12-07T10:00:00Z');
  expect(deptLmPct(s, 'admin', now, weekPeriod('2026-W50')).pct).toBe(100);
  s = run(s, { type: 'register', user: { id: 'z', username: 'z', passHash: 'x', firstName: 'z', lastName: 'z', gameName: 'Z', deptId: 'admin', avatar: { body: 'n', hair: 0, skin: '#fff' } } }, { type: 'approveUser', by: 'm', userId: 'z' }, { type: 'setActiveLms', userId: 'z', lmIds: ['adm-3', 'adm-4'] });
  expect(deptLmPct(s, 'admin', now, weekPeriod('2026-W50')).pct).toBeCloseTo(66.7, 1);
  expect(deptRankByPct(s, now, weekPeriod('2026-W50'), () => true)[0].d.id).toBe('admin');
});

test('head assigns a member LMs; member can no longer change them; logged', () => {
  let s = run(base(), { type: 'setDeptHead', by: 'm', deptId: 'admin', userId: 'h' });
  expect(applyAction(s, { type: 'assignLms', by: 'a', userId: 'h', lmIds: ['adm-1'], at: '2026-12-07T03:00:00Z' }).error).toBeTruthy();
  s = run(s, { type: 'assignLms', by: 'h', userId: 'a', lmIds: ['adm-2', 'adm-3', 'adm-4'], at: '2026-12-07T03:00:00Z' });
  const a = s.users.find(u => u.id === 'a')!; expect(a.activeLmIds).toEqual(['adm-2', 'adm-3', 'adm-4']); expect(a.lmSetBy).toBe('h');
  expect(applyAction(s, { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-2'] }).error).toBeTruthy();
  expect(s.lmAssigns).toHaveLength(1);
});

test('logging out shows the Manager offline at once and leaves the meeting', () => {
  const at = '2026-12-08T15:00:00Z', now = new Date('2026-12-08T15:00:30Z');
  let s = run(base(), { type: 'seen', userId: 'm', at }, { type: 'joinMeeting', userId: 'm', at } as Action);
  expect(isOnline(s, 'm', now)).toBe(true);
  s = run(s, { type: 'goOffline', userId: 'm', at });
  expect(isOnline(s, 'm', now)).toBe(false);
  expect(s.inMeeting).not.toContain('m');
});

test('approved staff without LMs get their department\'s full LM set automatically', () => {
  const s = run(emptyState(), reg('m', 'manager'), reg('b'), { type: 'approveUser', by: 'm', userId: 'b' });
  expect(s.users.find(u => u.id === 'b')!.activeLmIds).toEqual(activeLms('admin').map(l => l.id));
  expect(s.users.find(u => u.id === 'm')!.activeLmIds).toEqual([]); // the Manager plays no LMs
});

test('Manager moves a staff member to another department: new full LM set, head role cleared', () => {
  let s = run(base(), { type: 'setDeptHead', by: 'm', deptId: 'admin', userId: 'h' } as Action);
  expect(applyAction(s, { type: 'changeDept', by: 'h', userId: 'a', deptId: 'asset', at: 'x' } as Action).error).toBeTruthy();
  s = run(s, { type: 'changeDept', by: 'm', userId: 'h', deptId: 'asset', at: '2026-12-09T09:00:00Z' } as Action);
  const h = s.users.find(u => u.id === 'h')!;
  expect(h.deptId).toBe('asset');
  expect(h.activeLmIds).toEqual(activeLms('asset').map(l => l.id));
  expect(s.deptHead?.admin).toBeUndefined();
  expect(s.userLog?.length).toBe(1);
});

test('password reset from the login page needs matching names and the Manager to confirm', () => {
  let s = base(); const old = s.users.find(u => u.id === 'a')!.passHash;
  expect(applyAction(s, { type: 'requestPwReset', id: 'p0', username: 'a', firstName: 'x', lastName: 'a', newHash: 'NEW', at: 't' } as Action).error).toBeTruthy();
  s = run(s, { type: 'requestPwReset', id: 'p1', username: 'A', firstName: 'a', lastName: 'a', newHash: 'NEW', at: 't' } as Action);
  expect(s.users.find(u => u.id === 'a')!.passHash).toBe(old); // not yet
  expect(applyAction(s, { type: 'decidePwReset', by: 'a', reqId: 'p1', approve: true, at: 't' } as Action).error).toBeTruthy();
  s = run(s, { type: 'decidePwReset', by: 'm', reqId: 'p1', approve: true, at: 't' } as Action);
  expect(s.users.find(u => u.id === 'a')!.passHash).toBe('NEW');
  expect(s.pwResets?.[0].newHash).toBe('');
});

test('actual results reject non-numbers instead of silently saving nothing', () => {
  const s = base();
  expect(applyAction(s, { type: 'setActuals', by: 'm', profit: NaN } as Action).error).toBeTruthy();
  expect(run(s, { type: 'setActuals', by: 'm', profit: 20100000 } as Action).profitActual).toBe(20100000);
});

describe('categorised notices with an expiry', () => {
  const at = '2026-12-11T03:00:00Z';
  const post = (by: string, over: any = {}) => ({ type: 'postNotice', by, notice: { id: 'n1', title: 'อัปเดตเกม v0.17', text: 'x', at, cat: 'update', days: 3, ...over } } as Action);
  test('Manager and dept heads can post; staff cannot; days 1-30 required', () => {
    let s = run(base(), { type: 'setDeptHead', by: 'm', deptId: 'admin', userId: 'h' } as Action);
    expect(applyAction(s, post('a')).error).toBeTruthy();
    expect(applyAction(s, post('m', { days: 0 })).error).toBeTruthy();
    expect(applyAction(s, post('m', { days: 31 })).error).toBeTruthy();
    s = run(s, post('h', { id: 'n2', cat: 'dept' }));
    const n = s.notices!.find(x => x.id === 'n2')!;
    expect(n.by).toBe('h'); expect(n.until).toBe('2026-12-14T03:00:00.000Z');
  });
  test('active notices show with their category; expired ones move to old news', () => {
    const s = run(base(), post('m'));
    const live = newsItems(s, new Date('2026-12-12T00:00:00Z'));
    expect(live.find(i => i.id === 'nt-n1')?.cat).toBe('update');
    const later = new Date('2026-12-15T00:00:00Z');
    expect(newsItems(s, later).some(i => i.id === 'nt-n1')).toBe(false);
    expect(oldNews(s, later).some(i => i.id === 'nt-n1')).toBe(true);
  });
});

describe('launch gift on 14 Dec 2026', () => {
  const pre = { type: 'playTick', userId: 'a', at: '2026-12-10T03:00:00Z' } as Action;
  test('eligible player in the window gets +5 Lv, 400 coins (not ranked), team 400 bricks once', () => {
    let s = run(base(), pre, { type: 'playTick', userId: 'h', at: '2026-12-10T03:00:00Z' } as Action);
    const lv0 = playerLevel(s, 'a').level, c0 = coinsOf(s, 'a'), b0 = bricksOf(s, 'admin');
    expect(applyAction(s, { type: 'claimGift', userId: 'a', at: '2026-12-14T00:30:00Z' } as Action).error).toBeTruthy(); // 07:30 BKK
    expect(applyAction(s, { type: 'claimGift', userId: 'a', at: '2026-12-14T11:00:00Z' } as Action).error).toBeTruthy(); // 18:00 BKK
    s = run(s, { type: 'claimGift', userId: 'a', at: '2026-12-14T02:00:00Z' } as Action);
    expect(playerLevel(s, 'a').level).toBe(lv0 + 5);
    expect(coinsOf(s, 'a') - c0).toBe(400);
    expect(bricksOf(s, 'admin') - b0).toBe(400);
    expect(applyAction(s, { type: 'claimGift', userId: 'a', at: '2026-12-14T03:00:00Z' } as Action).error).toBeTruthy();
    s = run(s, { type: 'claimGift', userId: 'h', at: '2026-12-14T03:00:00Z' } as Action);
    expect(bricksOf(s, 'admin') - b0).toBe(400); // team bricks only once
    expect(ranking(s, () => true)[0].points).toBe(0);
  });
  test('v0.26.3: Manager restores a wiped gift once (coins + XP, no team bricks again)', () => {
    let s = run(base(), pre);
    const xp0 = playerLevel(s, 'a').xp, c0 = coinsOf(s, 'a'), b0 = bricksOf(s, 'admin');
    expect(applyAction(s, { type: 'restoreGift', by: 'a', userId: 'a', xp: 1570, at: '2026-12-16T11:00:00Z' } as Action).error).toBeTruthy();
    s = run(s, { type: 'restoreGift', by: 'm', userId: 'a', xp: 1570, at: '2026-12-16T11:00:00Z' } as Action);
    expect(playerLevel(s, 'a').xp - xp0).toBe(1570);
    expect(coinsOf(s, 'a') - c0).toBe(400);
    expect(bricksOf(s, 'admin')).toBe(b0);
    expect(applyAction(s, { type: 'restoreGift', by: 'm', userId: 'a', xp: 1570, at: '2026-12-16T11:01:00Z' } as Action).error).toBeTruthy();
    expect(applyAction(s, { type: 'claimGift', userId: 'a', at: '2026-12-14T03:00:00Z' } as Action).error).toBeTruthy();
    expect(applyAction(run(base()), { type: 'restoreGift', by: 'm', userId: 'a', xp: 1570, at: '2026-12-16T11:00:00Z' } as Action).error).toBeTruthy(); // never entered before 14 Dec
  });
  test('players who never entered before 14 Dec cannot claim', () => {
    expect(applyAction(base(), { type: 'claimGift', userId: 'a', at: '2026-12-14T02:00:00Z' } as Action).error).toBeTruthy();
  });
});

test('engagement % counts staff who opened the game or logged an LM that day', () => {
  const s = run(base(), { type: 'playTick', userId: 'a', at: '2026-12-12T03:00:00Z' } as Action);
  const e = engagement(s, new Date('2026-12-12T05:00:00Z'), 7);
  expect(e.today.total).toBe(2); expect(e.today.active).toBe(1); expect(e.today.pct).toBe(50);
});
