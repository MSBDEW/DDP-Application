import { Action, applyAction, bricksOf, coinsOf, emptyState, GameState } from './economy';

/** v0.33.0 (Dew 2026-12-25): observers tour the city, read the board and announcements, and may send game suggestions, but never earn coins or bricks. */
const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => { const r = applyAction(st, a); if (r.error) throw new Error(r.error); return r.state; }, s);
const reg = (id: string, deptId: string, role?: 'manager' | 'observer') => ({ type: 'register', user: { id, username: id, passHash: 'x', firstName: id, lastName: id, gameName: id, deptId, avatar: { body: 'n', hair: 0, skin: '#fff' }, role } } as Action);
const ok = (id: string) => ({ type: 'approveUser', by: 'm', userId: id } as Action);
const AT = (h: number) => new Date(Date.UTC(2026, 11, 28, h - 7)).toISOString(); // Monday 28 Dec, Bangkok hour h
const base = () => run(emptyState(), reg('m', 'solution', 'manager'), reg('a', 'solution'), reg('o', 'solution', 'observer'), ok('a'), ok('o'));
const report = (id: string, userId: string): Action => ({ type: 'sendReport', id, userId, kind: 'idea', title: 'ไอเดีย', detail: 'รายละเอียดไอเดีย', at: AT(9) });
const quest = { type: 'createQuest', by: 'm', quest: { id: 'q', titleTh: 'รางวัล', rewardCoins: 50, rewardBricks: 10 } } as any as Action;

test('an accepted suggestion thanks the observer without coins; staff are still paid', () => {
  let s = run(base(), report('R1', 'o'), report('R2', 'a'));
  s = run(s, { type: 'decideReport', by: 'm', reportId: 'R1', accept: true, note: 'ขอบคุณครับ', at: AT(10) }, { type: 'decideReport', by: 'm', reportId: 'R2', accept: true, tier: 'idea', at: AT(10) });
  expect(s.reports!.find(r => r.id === 'R1')).toMatchObject({ status: 'accepted', note: 'ขอบคุณครับ' });
  expect(s.reports!.find(r => r.id === 'R1')!.coins).toBeUndefined();
  expect(coinsOf(s, 'o')).toBe(0); expect(coinsOf(s, 'a')).toBe(30);
  // even if an old screen still sends a tier
  s = run(s, report('R3', 'o'), { type: 'decideReport', by: 'm', reportId: 'R3', accept: true, tier: 'bugL', at: AT(11) });
  expect(coinsOf(s, 'o')).toBe(0); expect(s.reports!.find(r => r.id === 'R3')!.coins).toBeUndefined();
});
test('Manager awards never pay an observer', () => {
  let s = run(base(), quest); const bricks = bricksOf(s, 'solution');
  expect(applyAction(s, { type: 'completeQuest', by: 'm', questId: 'q', userId: 'o', at: AT(9) }).error).toBeTruthy();
  s = run(s, { type: 'announce', by: 'm', ann: { id: 'x', month: '2026-12', title: 'รางวัล', text: '', by: 'm', at: AT(9), winners: [{ kind: 'user', id: 'o', coins: 100, bricks: 20 }, { kind: 'user', id: 'a', coins: 100, bricks: 0 }] } } as Action);
  expect(coinsOf(s, 'o')).toBe(0); expect(bricksOf(s, 'solution')).toBe(bricks); expect(coinsOf(s, 'a')).toBe(100);
});
test('daily things an observer may do (board, news, play time, meeting) pay nothing', () => {
  let s = base(); const n = s.ledger.length;
  s = run(s, { type: 'readBoard', userId: 'o', at: AT(9) } as Action, { type: 'openMeeting', by: 'm', at: AT(15) } as Action, { type: 'joinMeeting', userId: 'o', at: AT(15) });
  expect(s.inMeeting).toContain('o'); expect(s.ledger).toHaveLength(n);
});
test('coins of a staff member who becomes an observer are frozen, and usable again after switching back', () => {
  let s = run(base(), quest, { type: 'completeQuest', by: 'm', questId: 'q', userId: 'a', at: AT(9) });
  s = run(s, { type: 'setUserRole', by: 'm', userId: 'a', role: 'observer', at: AT(10) });
  for (const a of [{ type: 'buyCosmetic', userId: 'a', itemId: 'cone' }, { type: 'sellCosmetic', userId: 'a', itemId: 'cone' }, { type: 'setPet', userId: 'a', pet: 'dog' }] as Action[])
    expect(applyAction(s, a).error).toContain('ผู้สังเกตการณ์');
  expect(coinsOf(s, 'a')).toBe(50);
  s = run(s, { type: 'setUserRole', by: 'm', userId: 'a', role: 'player', at: AT(11) });
  expect(coinsOf(s, 'a')).toBe(50);
});
