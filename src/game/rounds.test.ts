import { Action, applyAction, emptyState, GameState, monthStars, roundRanking, ROUND_PRIZE } from './economy';
const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => { const r = applyAction(st, a); if (r.error) throw new Error(r.error); return r.state; }, s);
const reg = (id: string, deptId: string, role?: 'manager') => ({ type: 'register', user: { id, username: id, passHash: 'x', firstName: id, lastName: id, gameName: id, deptId, avatar: { body: 'n', hair: 0, skin: '#fff' }, role } } as Action);
const ok = (id: string) => ({ type: 'approveUser', by: 'm', userId: id } as Action);
// Solution has 2 LMs (daily + weekly) → set every player to the same single daily LM for an even race
const base = () => run(emptyState(), reg('m', 'solution', 'manager'), reg('a', 'admin'), reg('b', 'admin'), reg('c', 'admin'), reg('d', 'admin'), reg('h', 'admin'),
  ok('a'), ok('b'), ok('c'), ok('d'), ok('h'),
  ...['a', 'b', 'c', 'd', 'h'].map(u => ({ type: 'setActiveLms', userId: u, lmIds: ['adm-1', 'adm-2'] } as Action)));
const log = (u: string, at: string) => [{ type: 'logLm', userId: u, lmId: 'adm-1', at }, { type: 'logLm', userId: u, lmId: 'adm-2', at }] as Action[];
const open = (at: string, by = 'm') => ({ type: 'openMeeting', by, at } as Action);
const close = (at: string, id: string, by = 'm') => ({ type: 'closeMeeting', by, at, id } as Action);
const join = (u: string, at: string) => ({ type: 'joinMeeting', userId: u, at } as Action);

describe('v0.20 meeting plaza opens only during the meeting', () => {
  test('staff wait until the Manager or the appointed host opens it; Manager can always enter', () => {
    let s = base();
    expect(applyAction(s, join('a', '2026-12-11T08:00:00Z')).error).toContain('ยังไม่เปิด');
    s = run(s, join('m', '2026-12-11T08:00:00Z'));
    expect(applyAction(s, open('2026-12-11T08:50:00Z', 'a')).error).toBeTruthy();
    s = run(s, { type: 'setHost', by: 'm', hostId: 'h', date: '2026-12-11' } as Action, open('2026-12-11T08:55:00Z', 'h'), join('a', '2026-12-11T08:56:00Z'));
    expect(s.inMeeting).toContain('a'); expect(s.attendance['2026-12-11'].a).toBe('early');
    s = run(s, close('2026-12-11T10:00:00Z', 'r1', 'h'));
    expect(s.meeting.open).toBe(false); expect(s.inMeeting).toEqual(['m']);
    expect(applyAction(s, join('a', '2026-12-11T10:05:00Z')).error).toContain('ยังไม่เปิด');
  });
});

describe('v0.20 weekly top 3 (all departments)', () => {
  test('LM % × 70 + meeting 30; late = 15', () => {
    let s = run(base(), open('2026-12-06T09:00:00Z'), close('2026-12-06T10:00:00Z', 'r0'), ...log('a', '2026-12-07T02:00:00Z'), open('2026-12-07T09:00:00Z'), join('a', '2026-12-07T09:07:00Z'), join('b', '2026-12-07T09:30:00Z'));
    const r = roundRanking(s, new Date('2026-12-07T10:00:00Z'));
    const a = r.find(x => x.userId === 'a')!, b = r.find(x => x.userId === 'b')!;
    expect(a.lmPct).toBe(100); expect(a.att).toBe(30); expect(a.main).toBe(100);
    expect(b.att).toBe(15); expect(b.main).toBe(15);
  });
  test('equal main scores are split by bonus (speed, play, donation) so 1st, 2nd and 3rd are one person each', () => {
    let s = run(base(), ...log('a', '2026-12-08T09:00:00Z'), ...log('b', '2026-12-08T02:00:00Z'), ...log('c', '2026-12-08T09:00:00Z'), ...log('d', '2026-12-08T09:30:00Z'));
    s = { ...s, ledger: [...s.ledger, { userId: 'c', deptId: 'admin', coins: 500, bricks: 0, reason: 'test', at: '2026-12-08T03:00:00Z' }] };
    s = run(s, { type: 'donate', userId: 'c', coins: 100, at: '2026-12-08T10:00:00Z' } as Action);
    const r = roundRanking(s, new Date('2026-12-08T11:00:00Z'));
    expect(r.slice(0, 4).map(x => x.userId)).toEqual(['b', 'c', 'a', 'd']); // b fast (morning), c donated, a finished before d
    expect(new Set(r.map(x => x.total + '|' + x.userId)).size).toBe(r.length);
  });
  test('closing the meeting pays 50/30/20, stores the round, and the next round starts from zero', () => {
    let s = run(base(), ...log('a', '2026-12-08T02:00:00Z'), ...log('b', '2026-12-08T03:00:00Z'), ...log('c', '2026-12-08T09:00:00Z'), open('2026-12-11T09:00:00Z'), close('2026-12-11T10:00:00Z', 'r1'));
    expect(s.rounds![0].top.map(x => x.userId)).toEqual(['a', 'b', 'c']);
    for (const [i, u] of ['a', 'b', 'c'].entries()) expect(s.ledger.some(e => e.userId === u && e.coins === ROUND_PRIZE[i] && e.reason === `ที่ ${i + 1} ประจำสัปดาห์`)).toBe(true);
    const next = roundRanking(s, new Date('2026-12-11T11:00:00Z'));
    expect(next.every(x => x.total === 0)).toBe(true);
  });
  test('employee of the month = most top-3 places (1st 3, 2nd 2, 3rd 1)', () => {
    let s = run(base(), ...log('a', '2026-12-08T02:00:00Z'), ...log('b', '2026-12-08T03:00:00Z'), open('2026-12-11T09:00:00Z'), close('2026-12-11T10:00:00Z', 'r1'),
      ...log('b', '2026-12-14T02:00:00Z'), ...log('a', '2026-12-14T03:00:00Z'), ...log('c', '2026-12-14T04:00:00Z'), open('2026-12-18T09:00:00Z'), close('2026-12-18T10:00:00Z', 'r2'));
    const m = monthStars(s, '2026-12');
    expect(m[0]).toMatchObject({ pts: 5, podiums: 2 }); expect(m.map(x => x.userId)).toContain('c');
  });
});
