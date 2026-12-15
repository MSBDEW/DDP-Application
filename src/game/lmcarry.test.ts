import { expect, test } from 'vitest';
import { applyAction, bricksOf, carryRound, coinsOf, emptyState, fundOf, GameState, Action } from './economy';
import { COSMETICS } from './catalog';
import { seedState } from '../data/seed';

const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => applyAction(st, a).state, s);
const reg = (id: string, deptId: any, role?: any): Action => ({ type: 'register', user: { id, username: id, passHash: 'x', firstName: id, lastName: id, gameName: id, deptId, avatar: { body: 'n', hair: 0, skin: '#fff' }, ...(role ? { role } : {}) } } as any);
const days = ['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09']; // v0.22: Mon–Sat

function fullWeek(deptId: string, lmIds: string[], weekly: string[] = [], extra: string[] = []) {
  let s = run(emptyState(), reg('m', 'solution', 'manager'), reg('p', deptId), { type: 'approveUser', by: 'm', userId: 'p' } as any, { type: 'setActiveLms', userId: 'p', lmIds: [...lmIds, ...weekly, ...extra] } as any);
  for (const d of days) for (const id of lmIds) s = run(s, { type: 'logLm', userId: 'p', lmId: id, value: 1, at: `${d}T03:00:00Z` } as any);
  for (const id of weekly) s = run(s, { type: 'logLm', userId: 'p', lmId: id, at: '2027-01-07T03:00:00Z' } as any);
  const lmEntries = s.ledger.filter(e => e.userId === 'p' && e.lmExact);
  return { coins: lmEntries.reduce((a, e) => a + e.coins, 0), total: coinsOf(s, 'p'), lmEntries };
}

test('v0.20.2: every department pays exactly 100 LM coins for a disciplined week (streak bonus is separate)', () => {
  expect(fullWeek('solution', ['sol-1'], ['sol-2']).coins).toBe(100);   // was 102 (17 × 6)
  expect(fullWeek('admin', ['adm-1', 'adm-2', 'adm-3', 'adm-4']).coins).toBe(100);
  expect(fullWeek('asset', ['ast-1'], [], ['ast-2', 'ast-3']).coins).toBe(100); // event LMs (not done this week) don't change the daily share
  expect(fullWeek('inventory', ['inv-1', 'inv-2']).coins).toBe(100);
});

test('v0.20.2: LM bricks before the team-size factor also total exactly 100', () => {
  for (const [d, ids, wk] of [['solution', ['sol-1'], ['sol-2']], ['admin', ['adm-1', 'adm-2', 'adm-3', 'adm-4'], []]] as const) {
    const raw = fullWeek(d, [...ids], [...wk]).lmEntries.reduce((a, e) => a + e.lmExact![1], 0);
    expect(carryRound(raw)).toBe(100);
  }
});

test('carry-over with a team-level multiplier keeps the weekly total exact (20 ticks × 5 × 1.13 = 113)', () => {
  let sum = 0, paid = 0;
  for (let i = 0; i < 20; i++) { paid += carryRound(sum + 5 * 1.13) - carryRound(sum); sum += 5 * 1.13; }
  expect(paid).toBe(113); // per-tick rounding would give round(5.65)=6 × 20 = 120
});

test('v0.20.3: Assets event LMs count inside the 100/week LM cap', () => {
  let s = run(emptyState(), reg('m', 'solution', 'manager'), reg('p', 'asset'), { type: 'approveUser', by: 'm', userId: 'p' } as any, { type: 'setActiveLms', userId: 'p', lmIds: ['ast-1', 'ast-2', 'ast-3'] } as any);
  const lmCoins = () => s.ledger.filter(e => e.userId === 'p' && e.lmExact).reduce((a, e) => a + e.coins, 0);
  for (const d of days.slice(0, 5)) s = run(s, { type: 'logLm', userId: 'p', lmId: 'ast-1', value: 1, at: `${d}T03:00:00Z` } as any);
  expect(lmCoins()).toBe(83); // 5 × 16.67
  s = run(s, { type: 'logLm', userId: 'p', lmId: 'ast-2', value: 1, at: '2027-01-09T02:00:00Z' } as any); // event +10
  expect(lmCoins()).toBe(93);
  s = run(s, { type: 'logLm', userId: 'p', lmId: 'ast-1', value: 1, at: '2027-01-09T03:00:00Z' } as any);
  expect(lmCoins()).toBe(100); // capped
  const r = applyAction(s, { type: 'logLm', userId: 'p', lmId: 'ast-3', value: 1, at: '2027-01-09T04:00:00Z' } as any);
  expect(r.error).toBeUndefined(); // still recorded as work done
  s = r.state; expect(lmCoins()).toBe(100); // but no pay beyond the weekly cap
  expect(s.ledger[s.ledger.length - 1].reason).toContain('ครบเพดาน');
  s = run(s, { type: 'logLm', userId: 'p', lmId: 'ast-1', value: 1, at: '2027-01-11T03:00:00Z' } as any); // new week resets
  expect(lmCoins()).toBe(117);
});

test('v0.22: Sunday is a rest day — no LM, no daily-mission pay, streak not broken', () => {
  let s = run(emptyState(), reg('m', 'solution', 'manager'), reg('p', 'inventory'), { type: 'approveUser', by: 'm', userId: 'p' } as any);
  expect(applyAction(s, { type: 'logLm', userId: 'p', lmId: 'inv-1', at: '2027-01-10T03:00:00Z' } as any).error).toContain('วันพัก');
  expect(applyAction(s, { type: 'readBoard', userId: 'p', at: '2027-01-10T03:00:00Z' } as any).error).toContain('วันพัก');
  for (let i = 0; i < 20; i++) s = run(s, { type: 'playTick', userId: 'p', at: `2027-01-10T03:${String(i).padStart(2, '0')}:00Z` } as any);
  expect(coinsOf(s, 'p')).toBe(0);
  expect(applyAction(s, { type: 'logLm', userId: 'p', lmId: 'inv-1', at: '2027-01-09T03:00:00Z' } as any).error).toBeUndefined(); // Saturday counts
});

test('v0.22: from 14 Dec 2026 a full day is 100 ÷ 6; earlier days keep the Mon–Fri rule', () => {
  const day = (d: string) => { let s = run(emptyState(), reg('m', 'solution', 'manager'), reg('p', 'inventory'), { type: 'approveUser', by: 'm', userId: 'p' } as any);
    s = run(s, { type: 'logLm', userId: 'p', lmId: 'inv-1', at: `${d}T03:00:00Z` } as any, { type: 'logLm', userId: 'p', lmId: 'inv-2', at: `${d}T03:01:00Z` } as any);
    return coinsOf(s, 'p'); };
  expect(day('2026-12-08')).toBe(20); // old Mon–Fri week
  expect(day('2026-12-15')).toBe(17); // Mon–Sat week
  expect(day('2026-12-19')).toBe(17); // Saturday now counts
});

test('v0.22.1: Manager compensation ticks today\'s missing daily LMs only for staff who entered the game today, labelled', () => {
  let s = run(emptyState(), reg('m', 'solution', 'manager'), reg('a', 'inventory'), reg('b', 'inventory'), reg('c', 'asset'),
    ...['a', 'b', 'c'].map(u => ({ type: 'approveUser', by: 'm', userId: u } as any)));
  const at = '2026-12-14T08:30:00Z';
  s = run(s, { type: 'logLm', userId: 'a', lmId: 'inv-1', at: '2026-12-14T02:00:00Z' } as any, { type: 'playTick', userId: 'c', at: '2026-12-14T03:00:00Z' } as any);
  expect(applyAction(s, { type: 'compensateLm', by: 'a', day: '2026-12-14', at } as any).error).toBe('เฉพาะ Manager');
  expect(applyAction(s, { type: 'logLm', userId: 'b', lmId: 'inv-1', at, comp: true } as any).error).toBe('เฉพาะ Manager');
  const r = applyAction(s, { type: 'compensateLm', by: 'm', day: '2026-12-14', at } as any); expect(r.error).toBeUndefined(); s = r.state;
  const comp = s.logs.filter(l => l.comp).map(l => `${l.userId}:${l.lmId}`).sort();
  expect(comp).toEqual(['a:inv-2', 'c:ast-1']); // b never entered today → untouched; a's own inv-1 stays a real log
  expect(s.ledger.filter(e => e.reason.includes('ชดเชยระบบขัดข้อง')).length).toBe(2);
  expect((s as any).__compBy).toBeUndefined();
  expect(applyAction(s, { type: 'compensateLm', by: 'm', day: '2026-12-14', at } as any).error).toBe('ไม่มี LM ที่ต้องชดเชย');
});

test('v0.22.2: Manager grants a department fund + bricks (not scaled by team size), others cannot', () => {
  let s = run(emptyState(), reg('m', 'solution', 'manager'), reg('a', 'asset'), { type: 'approveUser', by: 'm', userId: 'a' } as any);
  const g = (by: string) => ({ type: 'grantTeam', by, deptId: 'asset', fund: 1266, bricks: 500, reason: 'ชดเชยความผิดพลาดระบบ', at: '2026-12-14T10:00:00Z' } as any);
  expect(applyAction(s, g('a')).error).toBe('เฉพาะ Manager');
  s = run(s, g('m'));
  expect(fundOf(s, 'asset')).toBe(1266); expect(bricksOf(s, 'asset')).toBe(500);
  expect(fundOf(s, 'solution')).toBe(0);
});

test('v0.23: a bought costume sells back for exactly its price and is taken off', () => {
  const c = COSMETICS.find(x => x.price > 0)!;
  let s = run(emptyState(), reg('m', 'solution', 'manager'), reg('a', 'asset'), { type: 'approveUser', by: 'm', userId: 'a' } as any);
  s = { ...s, ledger: [...s.ledger, { userId: 'a', deptId: 'asset', coins: 1000, bricks: 0, reason: 'test', at: '2026-12-14T01:00:00Z' }] };
  expect(applyAction(s, { type: 'sellCosmetic', userId: 'a', itemId: c.id } as any).error).toBeTruthy(); // not owned
  s = { ...s, users: s.users.map(u => (u.id === 'a' ? { ...u, owned: [...u.owned, c.id] } : u)), spentCoins: { ...s.spentCoins, a: c.price } }; // bought earlier
  expect(coinsOf(s, 'a')).toBe(1000 - c.price);
  s = run(s, { type: 'setAvatar', userId: 'a', avatar: { ...s.users.find(u => u.id === 'a')!.avatar, [c.slot]: c.id } } as any);
  s = run(s, { type: 'sellCosmetic', userId: 'a', itemId: c.id } as any);
  const u = s.users.find(x => x.id === 'a')!;
  expect(coinsOf(s, 'a')).toBe(1000); expect(u.owned).not.toContain(c.id); expect((u.avatar as any)[c.slot]).toBeUndefined();
});

test('v0.24: decorations rotate 4 ways (team members only), place keeps a chosen facing', () => {
  let s = run(emptyState(), reg('m', 'solution', 'manager'), reg('a', 'asset'), reg('b', 'admin'), { type: 'approveUser', by: 'm', userId: 'a' } as any, { type: 'approveUser', by: 'm', userId: 'b' } as any);
  s = { ...s, decorations: [{ id: 'd1', deptId: 'asset', decoId: 'tree', by: 'a', at: 'x', gx: -3, gz: -3 }] };
  expect(applyAction(s, { type: 'rotateDecoration', userId: 'b', instId: 'd1' } as any).error).toBeTruthy();
  for (let i = 0; i < 5; i++) s = run(s, { type: 'rotateDecoration', userId: 'a', instId: 'd1' } as any);
  expect(s.decorations[0].rot).toBe(1); // 5 quarter turns = 1
  s = run(s, { type: 'placeDecoration', userId: 'a', instId: 'd1', gx: -3, gz: -3, rot: 7 } as any);
  expect(s.decorations[0].rot).toBe(3);
});

describe('v0.24.2 Manager removes a wrongly created account', () => {
  it('removes the user and everything recorded for them; others untouched; only Manager', () => {
    let s = seedState(new Date('2027-01-11T03:00:00Z'));
    const mgr = s.users.find(u => u.role === 'manager')!;
    const victim = s.users.find(u => u.role === 'player' && u.status === 'approved')!;
    const other = s.users.find(u => u.role === 'player' && u.status === 'approved' && u.id !== victim.id)!;
    const day = '2027-01-15';
    s = { ...s, shifts: { [day]: { [victim.id]: mgr.id, [other.id]: mgr.id } }, attendance: { ...s.attendance, [day]: { [victim.id]: 'shift', [other.id]: 'shift' } } as any,
      ledger: [...s.ledger, { at: '2027-01-11T03:00:00Z', userId: victim.id, deptId: victim.deptId, coins: 10, bricks: 3, reason: 'x' } as any], seen: { [victim.id]: 'x', [other.id]: 'y' } };
    const before = s.users.length;
    expect(applyAction(s, { type: 'removeUser', by: other.id, userId: victim.id, at: '2027-01-11T04:00:00Z' }).error).toBeTruthy();
    expect(applyAction(s, { type: 'removeUser', by: mgr.id, userId: mgr.id, at: '2027-01-11T04:00:00Z' }).error).toBeTruthy();
    const r = applyAction(s, { type: 'removeUser', by: mgr.id, userId: victim.id, at: '2027-01-11T04:00:00Z' });
    expect(r.error).toBeUndefined();
    const t = r.state;
    expect(t.users.length).toBe(before - 1);
    expect(t.users.some(u => u.id === victim.id)).toBe(false);
    expect(t.ledger.some(l => l.userId === victim.id)).toBe(false);
    expect(t.shifts![day][victim.id]).toBeUndefined(); expect(t.shifts![day][other.id]).toBe(mgr.id);
    expect((t.attendance as any)[day][victim.id]).toBeUndefined(); expect((t.attendance as any)[day][other.id]).toBe('shift');
    expect(t.seen![victim.id]).toBeUndefined(); expect(t.seen![other.id]).toBe('y');
    expect(t.userLog![t.userLog!.length - 1].what).toContain(victim.username);
  });
});

describe('v0.25 weekly top 3 revealed by the Manager in the meeting', () => {
  const setup = () => {
    let s = seedState(new Date('2027-01-11T03:00:00Z'));
    const mgr = s.users.find(u => u.role === 'manager')!;
    const players = s.users.filter(u => u.role === 'player' && u.status === 'approved');
    for (const [k, u] of players.slice(0, 4).entries()) for (let i = 0; i <= k; i++) {
      for (const lmId of u.activeLmIds) { const r = applyAction(s, { type: 'logLm', userId: u.id, lmId, value: 1, at: `2027-01-1${1 + i}T03:00:00Z` }); if (!r.error) s = r.state; }
    }
    s = applyAction(s, { type: 'openMeeting', by: mgr.id, at: '2027-01-15T09:00:00Z' }).state;
    return { s, mgr, other: players[0] };
  };
  it('only the Manager can RUN, only during the meeting; RUN locks + pays once; reveals 3rd, 2nd, 1st', () => {
    const { s, mgr, other } = setup();
    expect(applyAction(s, { type: 'revealTop', by: other.id, at: '2027-01-15T09:05:00Z' }).error).toBeTruthy();
    const coins0 = s.ledger.length;
    let t = applyAction(s, { type: 'revealTop', by: mgr.id, at: '2027-01-15T09:05:00Z' });
    expect(t.error).toBeUndefined();
    const rv = t.state.meeting.reveal!; const n = rv.top.length;
    expect(n).toBeGreaterThan(0); expect(rv.shown).toBe(1);
    expect(t.state.ledger.length - coins0).toBe(n);                        // prizes paid at RUN
    expect(t.state.fx[t.state.fx.length - 1]).toMatchObject({ kind: 'rank', rank: n, userId: rv.top[n - 1].userId });
    let st = t.state;
    for (let k = 2; k <= n; k++) { const r = applyAction(st, { type: 'revealTop', by: mgr.id, at: `2027-01-15T09:0${5 + k}:00Z` }); expect(r.error).toBeUndefined(); st = r.state;
      expect(st.fx[st.fx.length - 1].rank).toBe(n - k + 1); }
    expect(st.ledger.length - coins0).toBe(n);                              // never paid twice
    expect(applyAction(st, { type: 'revealTop', by: mgr.id, at: '2027-01-15T09:20:00Z' }).error).toBeTruthy();
    const closed = applyAction(st, { type: 'closeMeeting', by: mgr.id, at: '2027-01-15T10:00:00Z', id: 'r1' }).state;
    expect(closed.ledger.filter(l => l.reason.includes('ประจำสัปดาห์') && l.coins > 0).length).toBe(n); // close does not pay again
    expect(closed.rounds![closed.rounds!.length - 1].top.map(x => x.userId)).toEqual(rv.top.map(x => x.userId));
    expect(closed.meeting.reveal).toBeUndefined();
  });
  it('closing without RUN still ranks and pays as before', () => {
    const { s, mgr } = setup();
    const closed = applyAction(s, { type: 'closeMeeting', by: mgr.id, at: '2027-01-15T10:00:00Z', id: 'r1' }).state;
    expect(closed.ledger.filter(l => /^ที่ \d ประจำสัปดาห์$/.test(l.reason)).length).toBe(closed.rounds![closed.rounds!.length - 1].top.length);
  });
  it('RUN refused when the meeting is closed', () => {
    const { s, mgr } = setup();
    const closed = applyAction(s, { type: 'closeMeeting', by: mgr.id, at: '2027-01-15T10:00:00Z', id: 'r1' }).state;
    expect(applyAction(closed, { type: 'revealTop', by: mgr.id, at: '2027-01-15T10:05:00Z' }).error).toBeTruthy();
  });
});

describe('v0.26 Manager restores what the stale-tab overwrite lost', () => {
  it('restoreTeamLv raises the team level for free, never lowers it, Manager only; restoreItems gives back costumes once', () => {
    const s = seedState(new Date('2027-01-11T03:00:00Z'));
    const mgr = s.users.find(u => u.role === 'manager')!; const p = s.users.find(u => u.role === 'player' && u.status === 'approved')!;
    const at = '2027-01-11T04:00:00Z';
    expect(applyAction(s, { type: 'restoreTeamLv', by: p.id, deptId: 'asset', level: 27, reason: 'x', at }).error).toBeTruthy();
    const r = applyAction(s, { type: 'restoreTeamLv', by: mgr.id, deptId: 'asset', level: 27, reason: 'คืนจากระบบขัดข้อง', at });
    expect(r.error).toBeUndefined(); expect(r.state.teamLv!.asset).toBe(27);
    expect(r.state.fundSpent?.asset ?? 0).toBe(s.fundSpent?.asset ?? 0);
    expect(applyAction(r.state, { type: 'restoreTeamLv', by: mgr.id, deptId: 'asset', level: 5, reason: 'x', at }).state.teamLv!.asset).toBe(27);
    const item = COSMETICS.find(c => c.price > 0 && !p.owned.includes(c.id))!;
    const g = applyAction(s, { type: 'restoreItems', by: mgr.id, userId: p.id, itemIds: [item.id, item.id], reason: 'คืน', at });
    expect(g.state.users.find(u => u.id === p.id)!.owned.filter(x => x === item.id).length).toBe(1);
    expect(coinsOf(g.state, p.id)).toBe(coinsOf(s, p.id));
  });
});

test('v0.26 grantCoinsAll gives every approved player the same coins once', () => {
  const s = seedState(new Date('2027-01-11T03:00:00Z'));
  const mgr = s.users.find(u => u.role === 'manager')!; const ps = s.users.filter(u => u.role === 'player' && u.status === 'approved');
  const at = '2027-01-11T04:00:00Z';
  const r = applyAction(s, { type: 'grantCoinsAll', by: mgr.id, id: 'comp-1', coins: 400, reason: 'ชดเชย', at });
  expect(r.error).toBeUndefined();
  for (const p of ps) expect(coinsOf(r.state, p.id) - coinsOf(s, p.id)).toBe(400);
  expect(applyAction(r.state, { type: 'grantCoinsAll', by: mgr.id, id: 'comp-1', coins: 400, reason: 'ชดเชย', at }).error).toBeTruthy();
  expect(applyAction(s, { type: 'grantCoinsAll', by: ps[0].id, id: 'x', coins: 400, reason: 'x', at }).error).toBeTruthy();
});
