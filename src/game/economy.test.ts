import { applyAction, bricksOf, coinsOf, deptScore, emptyState, GameState, Action, streakOf } from './economy';

const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => { const r = applyAction(st, a); return r.state; }, s);
const base = () => run(emptyState(),
  { type: 'register', user: { id: 'm', username: 'dew', passHash: 'x', firstName: 'D', lastName: 'W', gameName: 'Dew', deptId: 'solution', avatar: { body: 'n', hair: 0, skin: '#f1c' }, role: 'manager' } },
  { type: 'register', user: { id: 'a', username: 'ann', passHash: 'x', firstName: 'A', lastName: 'N', gameName: 'Ann', deptId: 'admin', avatar: { body: 'f', hair: 1, skin: '#e0a' } } },
);

test('pending account cannot log LM', () => {
  let s = run(base(), { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-2'] });
  expect(applyAction(s, { type: 'logLm', userId: 'a', lmId: 'adm-1', at: '2026-12-07T03:00:00Z' }).error).toBe('บัญชีรอ Manager อนุมัติ');
});

test('double tap pays once; coins and bricks both credited', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' }, { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-2'] },
    { type: 'logLm', userId: 'a', lmId: 'adm-1', at: '2026-12-07T03:00:00Z' });
  const r = applyAction(s, { type: 'logLm', userId: 'a', lmId: 'adm-1', at: '2026-12-07T03:00:01Z' });
  expect(r.error).toBe('บันทึกแล้วสำหรับรอบนี้');
  expect(coinsOf(s, 'a')).toBe(10); expect(bricksOf(s, 'admin')).toBe(10);
});


test('cannot overspend team bricks', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' });
  const r = applyAction(s, { type: 'buyDecoration', userId: 'a', decoId: 'tree', at: '2026-12-07T03:00:00Z' });
  expect(r.error).toBe('อิฐทีมไม่พอ'); expect(bricksOf(r.state, 'admin')).toBe(0);
});

test('streak skips weekends and pays bonus at 5', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' }, { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-2'] });
  for (const d of ['2026-12-03', '2026-12-04', '2026-12-07', '2026-12-08', '2026-12-09']) s = run(s, { type: 'logLm', userId: 'a', lmId: 'adm-1', at: `${d}T03:00:00Z` });
  expect(streakOf(s, 'a', new Date('2026-12-09T05:00:00Z'))).toBe(5);
  expect(coinsOf(s, 'a')).toBe(70); // 5×10 + streak bonus 20
});

test('attendance: on time 10 once; late 3', () => {
  expect(applyAction(run(base(), { type: 'approveUser', by: 'm', userId: 'a' }), { type: 'joinMeeting', userId: 'a', at: '2026-12-11T09:03:00Z' }).error).toContain('ยังไม่เปิด');
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' }, { type: 'openMeeting', by: 'm', at: '2026-12-11T08:55:00Z' } as Action, { type: 'joinMeeting', userId: 'a', at: '2026-12-11T09:03:00Z' },
    { type: 'leaveMeeting', userId: 'a' }, { type: 'joinMeeting', userId: 'a', at: '2026-12-11T09:10:00Z' });
  expect(s.attendance['2026-12-11'].a).toBe('on_time'); expect(coinsOf(s, 'a')).toBe(10);
  s = run(s, { type: 'closeMeeting', by: 'm', at: '2026-12-11T10:00:00Z', id: 'r1' } as Action, { type: 'openMeeting', by: 'm', at: '2026-12-18T09:00:00Z' } as Action, { type: 'joinMeeting', userId: 'a', at: '2026-12-18T09:30:00Z' });
  expect(s.attendance['2026-12-18'].a).toBe('late'); expect(coinsOf(s, 'a')).toBe(13 + 50); // +50 = 1st place of round 1
});

test('dept score week-to-date', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' }, { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-2'] },
    { type: 'logLm', userId: 'a', lmId: 'adm-1', at: '2026-12-07T03:00:00Z' });
  expect(deptScore(s, 'admin', new Date('2026-12-08T05:00:00Z'))).toEqual({ done: 1, expected: 4, pct: 25 });
});

test('quest reward once, manager only', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' },
    { type: 'createQuest', by: 'm', quest: { id: 'q', deptId: 'all', titleTh: 'ครบ 5 วัน', rewardCoins: 50, rewardBricks: 20, at: 'x' } },
    { type: 'completeQuest', by: 'm', questId: 'q', userId: 'a', at: '2026-12-07T03:00:00Z' });
  expect(applyAction(s, { type: 'completeQuest', by: 'm', questId: 'q', userId: 'a', at: 'y' }).error).toBeTruthy();
  expect(applyAction(s, { type: 'createQuest', by: 'a', quest: { id: 'q2', deptId: 'all', titleTh: 'x', rewardCoins: 1, rewardBricks: 1, at: 'x' } }).error).toBe('เฉพาะ Manager');
  expect(coinsOf(s, 'a')).toBe(50); expect(bricksOf(s, 'admin')).toBe(20);
});

test('must pick at least 2 LMs from own department', () => {
  const s = base();
  expect(applyAction(s, { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1'] }).error).toBe('เลือก LM อย่างน้อย 2 ข้อ');
  expect(applyAction(s, { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-1'] }).error).toBe('เลือก LM อย่างน้อย 2 ข้อ');
  expect(applyAction(s, { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'sol-1'] }).error).toBe('เลือก LM ของแผนกตัวเองเท่านั้น');
  expect(applyAction(s, { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-2', 'adm-3'] }).error).toBeUndefined();
});

test('two LMs on the same day pay twice, each once', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' }, { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-2'] },
    { type: 'logLm', userId: 'a', lmId: 'adm-1', at: '2026-12-07T03:00:00Z' }, { type: 'logLm', userId: 'a', lmId: 'adm-2', at: '2026-12-07T03:01:00Z' });
  expect(coinsOf(s, 'a')).toBe(20);
  expect(applyAction(s, { type: 'logLm', userId: 'a', lmId: 'adm-3', at: '2026-12-07T03:02:00Z' }).error).toBe('LM นี้ไม่ได้อยู่ในภารกิจของคุณ');
});

test('special costume needs player level + coins; manager wears everything', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' });
  expect(applyAction(s, { type: 'setAvatar', userId: 'a', avatar: { body: 'f', hair: 1, skin: '#e0a', hat: 'chicken' } }).error).toBeTruthy();
  expect(applyAction(s, { type: 'buyCosmetic', userId: 'a', itemId: 'chicken' }).error).toBe('ปลดล็อกที่ Lv7');
  expect(applyAction(s, { type: 'setAvatar', userId: 'a', avatar: { body: 'f', hair: 1, skin: '#e0a', hat: 'cap' } }).error).toBeUndefined();
  expect(applyAction(s, { type: 'setAvatar', userId: 'm', avatar: { body: 'n', hair: 0, skin: '#f1c', hat: 'crown' } }).error).toBeUndefined();
});

const ready = () => run(base(), { type: 'approveUser', by: 'm', userId: 'a' }, { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-2'] });

test('early meeting pays 15; attending every Friday of the month pays +50 on the last one', () => {
  let s = ready();
  for (const d of ['2026-12-04', '2026-12-11', '2026-12-18', '2026-12-25']) s = run(s, { type: 'openMeeting', by: 'm', at: `${d}T08:48:00Z` } as Action, { type: 'joinMeeting', userId: 'a', at: `${d}T08:50:00Z` }, { type: 'leaveMeeting', userId: 'a' }, { type: 'closeMeeting', by: 'm', at: `${d}T10:00:00Z`, id: d } as Action);
  expect(s.ledger.filter(e => e.userId === 'a' && /ประชุม/.test(e.reason)).reduce((x, e) => x + e.coins, 0)).toBe(4 * 15 + 50);
});

test('reactions pay +1 only while in the meeting, capped at 10', () => {
  let s = run(ready(), { type: 'emoji', userId: 'a', emoji: '👏', at: '2026-12-11T09:00:00Z', id: 'x' });
  expect(coinsOf(s, 'a')).toBe(0);
  s = run(s, { type: 'openMeeting', by: 'm', at: '2026-12-11T08:59:00Z' } as Action, { type: 'joinMeeting', userId: 'a', at: '2026-12-11T09:00:00Z' });
  for (let i = 0; i < 15; i++) s = run(s, { type: 'emoji', userId: 'a', emoji: '👏', at: new Date(Date.parse('2026-12-11T09:01:00Z') + i * 2000).toISOString(), id: 'e' + i });
  expect(coinsOf(s, 'a')).toBe(15 + 10);
});


test('close week: top player per dept +50 and best average dept +100 bricks, only once', () => {
  let s = run(ready(), { type: 'logLm', userId: 'a', lmId: 'adm-1', at: '2026-12-07T03:00:00Z' }, { type: 'closeWeek', by: 'm', at: '2026-12-11T09:30:00Z' });
  expect(coinsOf(s, 'a')).toBe(60); expect(bricksOf(s, 'admin')).toBe(110);
  expect(applyAction(s, { type: 'closeWeek', by: 'm', at: '2026-12-11T09:40:00Z' }).error).toBe('แจกรางวัลสัปดาห์นี้ไปแล้ว');
  expect(applyAction(s, { type: 'closeWeek', by: 'a', at: '2026-12-18T09:40:00Z' }).error).toBeTruthy();
});

test('issue needs a fix; host can mark presented', () => {
  let s = ready();
  expect(applyAction(s, { type: 'reportIssue', issue: { id: 'i', userId: 'a', title: 'WMS ล่ม', detail: '', fix: '', at: 'x' } }).error).toBe('กรอกปัญหาและแนวทางแก้ไข');
  s = run(s, { type: 'reportIssue', issue: { id: 'i', userId: 'a', title: 'WMS ล่ม', detail: 'ช่วงเช้า', fix: 'แจ้ง IT', at: 'x' } }, { type: 'setHost', by: 'm', hostId: 'a', date: '2026-12-11' },
    { type: 'setIssueStatus', by: 'a', issueId: 'i', status: 'presented' });
  expect(s.issues[0]).toMatchObject({ deptId: 'admin', status: 'presented' });
});

test('Santa gives team bricks once per day, only at Christmas', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' });
  s = run(s, { type: 'claimSanta', userId: 'a', at: '2026-12-07T03:00:00Z' });
  expect(bricksOf(s, 'admin')).toBe(20);
  expect(applyAction(s, { type: 'claimSanta', userId: 'a', at: '2026-12-07T09:00:00Z' }).error).toBeTruthy();
  expect(applyAction(s, { type: 'claimSanta', userId: 'a', at: '2026-12-08T03:00:00Z' }).error).toBeUndefined();
  expect(applyAction(s, { type: 'claimSanta', userId: 'a', at: '2027-02-08T03:00:00Z' }).error).toBeTruthy();
});

test('locked decorations need the team level', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' }, { type: 'claimSanta', userId: 'a', at: '2026-12-07T03:00:00Z' });
  expect(applyAction(s, { type: 'buyDecoration', userId: 'a', decoId: 'pallets', at: '2026-12-07T04:00:00Z' }).error).toBe('ทีมต้องถึง Lv10 ก่อน');
});

test('nudging a teammate who then finishes daily LMs pays the helper', () => {
  let s = run(base(),
    { type: 'register', user: { id: 'c', username: 'cc', passHash: 'x', firstName: 'C', lastName: 'C', gameName: 'Cee', deptId: 'admin', avatar: { body: 'm', hair: 0, skin: '#fff' } } },
    { type: 'approveUser', by: 'm', userId: 'a' }, { type: 'approveUser', by: 'm', userId: 'c' },
    { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-2'] }, { type: 'setActiveLms', userId: 'c', lmIds: ['adm-3', 'adm-4'] });
  s = run(s, { type: 'nudge', from: 'a', to: 'c', at: '2026-12-07T02:00:00Z' });
  expect(applyAction(s, { type: 'nudge', from: 'a', to: 'c', at: '2026-12-07T03:00:00Z' }).error).toBe('วันนี้สะกิดคนนี้ไปแล้ว');
  s = run(s, { type: 'logLm', userId: 'c', lmId: 'adm-3', at: '2026-12-07T04:00:00Z' });
  expect(coinsOf(s, 'a')).toBe(0);
  s = run(s, { type: 'logLm', userId: 'c', lmId: 'adm-4', at: '2026-12-07T04:10:00Z' });
  expect(coinsOf(s, 'a')).toBe(5);
  expect(applyAction(s, { type: 'nudge', from: 'a', to: 'c', at: '2026-12-07T05:00:00Z' }).error).toBeTruthy();
});

test('Manager award creates a stage ceremony effect', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' },
    { type: 'createQuest', by: 'm', quest: { id: 'q', deptId: 'all', titleTh: 'ช่วยทีม', rewardCoins: 30, rewardBricks: 10, at: '2026-12-11T09:00:00Z' } },
    { type: 'completeQuest', by: 'm', questId: 'q', userId: 'a', at: '2026-12-11T09:10:00Z' });
  expect(s.fx[s.fx.length - 1]).toMatchObject({ kind: 'award', userId: 'a', by: 'm', text: 'ช่วยทีม' });
  expect(coinsOf(s, 'a')).toBe(30);
});

test('15 minutes in game once a day pays the bonus', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' });
  for (let i = 0; i < 15; i++) s = run(s, { type: 'playTick', userId: 'a', at: `2026-12-07T03:${String(i).padStart(2, '0')}:00Z` } as Action);
  const c = coinsOf(s, 'a'); expect(c).toBe(10);
  s = run(s, { type: 'playTick', userId: 'a', at: '2026-12-07T03:30:00Z' } as Action);
  expect(coinsOf(s, 'a')).toBe(c);
});

test('only the manager or that dept head can set the minimum LMs', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' });
  expect(applyAction(s, { type: 'setDeptMinLms', by: 'a', deptId: 'admin', n: 3 } as Action).error).toBeTruthy();
  s = run(s, { type: 'setDeptHead', by: 'm', deptId: 'admin', userId: 'a' });
  expect(applyAction(s, { type: 'setDeptMinLms', by: 'a', deptId: 'admin', n: 3 } as Action).error).toBeUndefined();
});

test('monthly special activity: once a month, once per person', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' },
    { type: 'startSpecial', by: 'm', month: '2026-12', kind: 'hunt', coins: 50, bricks: 20, at: '2026-12-07T03:00:00Z' });
  expect(applyAction(s, { type: 'startSpecial', by: 'm', month: '2026-12', kind: 'quiz', coins: 50, bricks: 20, at: '2026-12-08T03:00:00Z' }).error).toBeTruthy();
  s = run(s, { type: 'completeSpecial', userId: 'a', at: '2026-12-07T05:00:00Z' });
  expect(coinsOf(s, 'a')).toBe(50); expect(bricksOf(s, 'admin')).toBe(20);
  expect(applyAction(s, { type: 'completeSpecial', userId: 'a', at: '2026-12-07T06:00:00Z' }).error).toBe('คุณร่วมกิจกรรมเดือนนี้แล้ว');
});

test('decorations cannot be placed on the team standing rows', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' }, { type: 'claimSanta', userId: 'a', at: '2026-12-07T03:00:00Z' },
    { type: 'claimSanta', userId: 'a', at: '2026-12-08T03:00:00Z' }, { type: 'claimSanta', userId: 'a', at: '2026-12-09T03:00:00Z' }, { type: 'claimSanta', userId: 'a', at: '2026-12-10T03:00:00Z' }, { type: 'buyDecoration', userId: 'a', decoId: 'flowers', at: '2026-12-08T04:00:00Z' });
  const id = s.decorations[0].id;
  expect(applyAction(s, { type: 'placeDecoration', userId: 'a', instId: id, gx: 0, gz: 2 }).error).toBeTruthy();
  expect(applyAction(s, { type: 'placeDecoration', userId: 'a', instId: id, gx: 4, gz: 4 - 1 }).error).toBeUndefined();
});

test('dept head marks shift duty on meeting day = counted as attended; only head/manager; undo removes credit', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' },
    { type: 'register', user: { id: 'h', username: 'h', passHash: 'x', firstName: 'H', lastName: 'H', gameName: 'H', deptId: 'admin', avatar: { body: 'm', hair: 0, skin: '#fff' } } },
    { type: 'approveUser', by: 'm', userId: 'h' });
  const mark = (by: string, on: boolean, at = '2026-12-11T02:00:00Z') => applyAction(s, { type: 'markShift', by, day: '2026-12-11', userId: 'a', on, at });
  expect(mark('h', true).error).toBe('เฉพาะหัวหน้าแผนกหรือ Manager');
  s = run(s, { type: 'setDeptHead', by: 'm', deptId: 'admin', userId: 'h' });
  expect(applyAction(s, { type: 'markShift', by: 'h', day: '2026-12-10', userId: 'a', on: true, at: '2026-12-09T02:00:00Z' }).error).toBeTruthy(); // not a Friday
  expect(mark('h', true, '2026-12-12T02:00:00Z').error).toBe('ต้องแจ้งภายในวันประชุม');
  s = mark('h', true).state;
  expect(s.attendance['2026-12-11'].a).toBe('shift'); expect(coinsOf(s, 'a')).toBe(10);
  s = applyAction(s, { type: 'markShift', by: 'h', day: '2026-12-11', userId: 'a', on: false, at: '2026-12-11T03:00:00Z' }).state;
  expect(s.attendance['2026-12-11'].a).toBeUndefined(); expect(coinsOf(s, 'a')).toBe(0);
});

test('reading every news item today pays once', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' },
    { type: 'postNotice', by: 'm', notice: { id: 'n1', title: 'A', text: '', at: '2026-12-07T01:00:00Z' } },
    { type: 'postNotice', by: 'm', notice: { id: 'n2', title: 'B', text: '', at: '2026-12-07T01:00:00Z' } });
  expect(applyAction(s, { type: 'postNotice', by: 'a', notice: { id: 'n3', title: 'C', text: '', at: '2026-12-07T01:00:00Z' } }).error).toBeTruthy();
  s = run(s, { type: 'readNews', userId: 'a', itemId: 'nt-n1', at: '2026-12-07T03:00:00Z' });
  expect(coinsOf(s, 'a')).toBe(0);
  s = run(s, { type: 'readNews', userId: 'a', itemId: 'nt-n2', at: '2026-12-07T03:01:00Z' }, { type: 'readNews', userId: 'a', itemId: 'nt-n2', at: '2026-12-07T03:02:00Z' });
  expect(coinsOf(s, 'a')).toBe(3);
  s = run(s, { type: 'readNews', userId: 'a', itemId: 'nt-n1', at: '2026-12-08T03:00:00Z' }, { type: 'readNews', userId: 'a', itemId: 'nt-n2', at: '2026-12-08T03:00:00Z' });
  expect(coinsOf(s, 'a')).toBe(6);
});

test('decoration mode: store keeps it, place brings it back, sell refunds the same price', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' }, { type: 'claimSanta', userId: 'a', at: '2026-12-07T03:00:00Z' },
    { type: 'claimSanta', userId: 'a', at: '2026-12-08T03:00:00Z' }, { type: 'claimSanta', userId: 'a', at: '2026-12-09T03:00:00Z' }, { type: 'claimSanta', userId: 'a', at: '2026-12-10T03:00:00Z' });
  const before = bricksOf(s, 'admin');
  s = run(s, { type: 'buyDecoration', userId: 'a', decoId: 'flowers', at: '2026-12-08T04:00:00Z' });
  const id = s.decorations[0].id; const cost = before - bricksOf(s, 'admin');
  expect(cost).toBeGreaterThan(0);
  s = run(s, { type: 'storeDecoration', userId: 'a', instId: id });
  expect(s.decorations[0].stored).toBe(true);
  expect(bricksOf(s, 'admin')).toBe(before - cost);
  s = run(s, { type: 'placeDecoration', userId: 'a', instId: id, gx: 4, gz: 3 });
  expect(s.decorations[0].stored).toBeUndefined(); expect(s.decorations[0].gx).toBe(4);
  expect(applyAction(s, { type: 'sellDecoration', userId: 'x-other', instId: id }).error).toBeTruthy();
  s = run(s, { type: 'sellDecoration', userId: 'a', instId: id });
  expect(s.decorations.length).toBe(0); expect(bricksOf(s, 'admin')).toBe(before);
});

test('weekly LM once per ISO week', () => {
  let s = run(base(), { type: 'register', user: { id: 'b', username: 'bo', passHash: 'x', firstName: 'B', lastName: 'O', gameName: 'Bo', deptId: 'solution', avatar: { body: 'm', hair: 0, skin: '#fff' } } },
    { type: 'approveUser', by: 'm', userId: 'b' }, { type: 'setActiveLms', userId: 'b', lmIds: ['sol-1', 'sol-2'] },
    { type: 'logLm', userId: 'b', lmId: 'sol-2', at: '2026-12-07T03:00:00Z' });
  expect(applyAction(s, { type: 'logLm', userId: 'b', lmId: 'sol-2', at: '2026-12-10T03:00:00Z' }).error).toBeTruthy();
  expect(applyAction(s, { type: 'logLm', userId: 'b', lmId: 'sol-2', at: '2026-12-14T03:00:00Z' }).error).toBeUndefined();
});

test('weekly LM: full share before Friday 16:00, 2/3 after (share = 100 coins/week ÷ 6 slots)', () => {
  let s = run(base(), { type: 'register', user: { id: 'b', username: 'bo', passHash: 'x', firstName: 'B', lastName: 'O', gameName: 'Bo', deptId: 'solution', avatar: { body: 'm', hair: 0, skin: '#fff' } } },
    { type: 'approveUser', by: 'm', userId: 'b' }, { type: 'setActiveLms', userId: 'b', lmIds: ['sol-1', 'sol-2'] },
    { type: 'logLm', userId: 'b', lmId: 'sol-2', at: '2026-12-11T08:00:00Z' }, { type: 'logLm', userId: 'b', lmId: 'sol-2', at: '2026-12-18T10:00:00Z' });
  expect(coinsOf(s, 'b')).toBe(17 + 10); // 2nd week (18 Dec) is a Mon–Sat week: 100/7 × 2/3 = 9.5 → 10
});

test('equal LM pay: 2 or 4 daily LMs → a fully done day pays 20 coins either way', () => {
  let s = run(base(), { type: 'approveUser', by: 'm', userId: 'a' }, { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-2', 'adm-3', 'adm-4'] });
  for (const id of ['adm-1', 'adm-2', 'adm-3', 'adm-4']) s = run(s, { type: 'logLm', userId: 'a', lmId: id, at: '2026-12-08T03:00:00Z' });
  expect(coinsOf(s, 'a')).toBe(20);
});
