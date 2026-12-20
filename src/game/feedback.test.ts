import { Action, applyAction, coinsOf, deptAvgPoints, emptyState, GameState, ranking } from './economy';
import { managerInbox, REWARD_TIERS, reportUpdates } from './feedback';

const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => { const r = applyAction(st, a); if (r.error) throw new Error(r.error); return r.state; }, s);
const err = (s: GameState, a: Action) => applyAction(s, a).error;
const reg = (id: string, deptId: string, role?: 'manager' | 'observer') => ({ type: 'register', user: { id, username: id, passHash: 'x', firstName: id, lastName: id, gameName: id, deptId, avatar: { body: 'n', hair: 0, skin: '#fff' }, role } } as Action);
const ok = (id: string) => ({ type: 'approveUser', by: 'm', userId: id } as Action);
const AT = (h: number) => new Date(Date.UTC(2026, 11, 21, h - 7)).toISOString(); // Monday 21 Dec, Bangkok hour h
const base = () => run(emptyState(), reg('m', 'solution', 'manager'), reg('a', 'solution'), reg('o', 'solution', 'observer'), reg('b', 'admin'), ...['a', 'o', 'b'].map(ok));
const letter = (id: string, title = 'เรื่องที่อยากบอก', detail = 'รายละเอียด'): Action => ({ type: 'sendLetter', id, title, detail, at: AT(9) });
const report = (id: string, userId = 'a', kind: 'bug' | 'idea' = 'bug'): Action => ({ type: 'sendReport', id, userId, kind, title: 'ปุ่มกดไม่ได้', detail: 'กดแล้วไม่มีอะไรเกิดขึ้น', at: AT(9) });

describe('anonymous letter box', () => {
  test('a letter stores subject and detail but never who sent it', () => {
    const s = run(base(), letter('L1'));
    expect(s.letters).toHaveLength(1);
    const stored = JSON.stringify(s.letters);
    for (const id of ['a', 'b', 'o', 'm']) expect(stored).not.toContain(`"${id}"`);
    expect(Object.keys(s.letters![0]).sort()).toEqual(['at', 'detail', 'id', 'title']);
  });
  test('no daily limit, subject and detail are required', () => {
    const s = run(base(), ...Array.from({ length: 10 }, (_, i) => letter('L' + i)));
    expect(s.letters).toHaveLength(10);
    expect(err(base(), letter('x', '  ', 'd'))).toBeTruthy();
    expect(err(base(), letter('x', 't', ''))).toBeTruthy();
  });
  test('only the Manager can mark, keep or delete letters', () => {
    let s = run(base(), letter('L1'));
    expect(err(s, { type: 'markLetter', by: 'a', letterId: 'L1', read: true })).toBe('เฉพาะ Manager');
    expect(err(s, { type: 'deleteLetter', by: 'a', letterId: 'L1' })).toBe('เฉพาะ Manager');
    s = run(s, { type: 'markLetter', by: 'm', letterId: 'L1', kept: true });
    expect(s.letters![0]).toMatchObject({ kept: true, read: true });
    s = run(s, { type: 'deleteLetter', by: 'm', letterId: 'L1' });
    expect(s.letters).toHaveLength(0);
  });
});

describe('game report box (bugs and suggestions, with name)', () => {
  test('players and observers can report; the report keeps the name', () => {
    const s = run(base(), report('R1', 'a'), report('R2', 'o', 'idea'));
    expect(s.reports!.map(r => [r.userId, r.kind, r.status])).toEqual([['a', 'bug', 'new'], ['o', 'idea', 'new']]);
  });
  test('Manager accepts with a reward tier: coins go to the reporter, never to rankings or team points', () => {
    let s = run(base(), report('R1'));
    const before = coinsOf(s, 'a');
    expect(err(s, { type: 'decideReport', by: 'a', reportId: 'R1', accept: true, tier: 'bugL', at: AT(10) })).toBe('เฉพาะ Manager');
    expect(err(s, { type: 'decideReport', by: 'm', reportId: 'R1', accept: true, at: AT(10) })).toBeTruthy(); // tier required
    s = run(s, { type: 'decideReport', by: 'm', reportId: 'R1', accept: true, tier: 'bugL', at: AT(10) });
    expect(coinsOf(s, 'a')).toBe(before + REWARD_TIERS.bugL.coins);
    expect(s.reports![0]).toMatchObject({ status: 'accepted', coins: 50, tier: 'bugL' });
    expect(ranking(s, () => true).find(r => r.user.id === 'a')!.points).toBe(0);
    expect(deptAvgPoints(s, 'solution', () => true).avg).toBe(0);
    expect(err(s, { type: 'decideReport', by: 'm', reportId: 'R1', accept: true, tier: 'bugS', at: AT(11) })).toBeTruthy(); // decided once
  });
  test('duplicates can be rewarded too (the Manager decides)', () => {
    let s = run(base(), report('R1', 'a'), report('R2', 'b'));
    s = run(s, { type: 'decideReport', by: 'm', reportId: 'R1', accept: true, tier: 'bugS', at: AT(10) }, { type: 'decideReport', by: 'm', reportId: 'R2', accept: true, tier: 'bugS', at: AT(10) });
    expect(s.reports!.every(r => r.status === 'accepted')).toBe(true);
  });
  test('reject needs a reason and pays nothing; fixed only after accepted', () => {
    let s = run(base(), report('R1'));
    const before = coinsOf(s, 'a');
    expect(err(s, { type: 'decideReport', by: 'm', reportId: 'R1', accept: false, at: AT(10) })).toBeTruthy();
    expect(err(s, { type: 'fixReport', by: 'm', reportId: 'R1', at: AT(10) })).toBeTruthy();
    s = run(s, { type: 'decideReport', by: 'm', reportId: 'R1', accept: false, note: 'ไม่ใช่ Bug เป็นการตั้งค่า', at: AT(10) });
    expect(coinsOf(s, 'a')).toBe(before); expect(s.reports![0].status).toBe('rejected');
    let t = run(base(), report('R1'), { type: 'decideReport', by: 'm', reportId: 'R1', accept: true, tier: 'idea', at: AT(10) });
    t = run(t, { type: 'fixReport', by: 'm', reportId: 'R1', note: 'แก้ใน v0.31', at: AT(12) });
    expect(t.reports![0]).toMatchObject({ status: 'fixed', fixNote: 'แก้ใน v0.31' });
  });
  test('reporter sees status changes since last look; Manager badge counts unread letters and new reports', () => {
    let s = run(base(), report('R1'), letter('L1'), letter('L2'));
    expect(managerInbox(s.letters, s.reports)).toEqual({ letters: 2, reports: 1 });
    expect(reportUpdates(s.reports, 'a', AT(9))).toHaveLength(0);
    s = run(s, { type: 'decideReport', by: 'm', reportId: 'R1', accept: true, tier: 'bugS', at: AT(10) }, { type: 'markLetter', by: 'm', letterId: 'L1', read: true });
    expect(reportUpdates(s.reports, 'a', AT(9))).toHaveLength(1);
    expect(reportUpdates(s.reports, 'a', AT(10))).toHaveLength(0);
    expect(managerInbox(s.letters, s.reports)).toEqual({ letters: 1, reports: 0 });
  });
});
