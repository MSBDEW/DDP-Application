import { Action, applyAction, emptyState, GameState, newsItems } from './economy';
import { EVENT_GAP_DAYS, eventReminder, eventRunning, lastEventAt } from './eventReminder';
const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => { const r = applyAction(st, a); if (r.error) throw new Error(r.error); return r.state; }, s);
const reg = (id: string, deptId: string, role?: 'manager') => ({ type: 'register', user: { id, username: id, passHash: 'x', firstName: id, lastName: id, gameName: id, deptId, avatar: { body: 'n', hair: 0, skin: '#fff' }, role } } as Action);
const base = () => run(emptyState(), reg('m', 'solution', 'manager'), reg('p1', 'admin'), { type: 'approveUser', by: 'm', userId: 'p1' } as Action);
const at = (y: number, mo: number, d: number) => new Date(Date.UTC(y, mo - 1, d, 5, 0, 0));
const event = (start: string, end: string, when: Date, id = 'e' + start): Action => ({ type: 'postNotice', by: 'm', notice: { id, title: 'แข่งเก็บพาเลท', text: 'กติกา…', at: when.toISOString(), cat: 'special', start, end } } as Action);

describe('v0.27 event reminder (Manager quests removed, Dew 18 Dec)', () => {
  test('gap rule: more than 2 months (60 days) without an event', () => {
    expect(EVENT_GAP_DAYS).toBe(60);
    const s = base(); expect(lastEventAt(s)).toBeNull();
    expect(eventReminder(s, at(2027, 1, 29)).due).toBe(false); // day 59 of the season
    const r = eventReminder(s, at(2027, 1, 30)); expect(r).toEqual({ due: true, reason: 'gap', daysSince: 60 });
  });
  test('an event announced on the board (กิจกรรมพิเศษ) with start/end resets the reminder and shows until the end day', () => {
    const s = run(base(), event('2027-01-05', '2027-01-20', at(2027, 1, 3)));
    expect(s.notices![0]).toMatchObject({ cat: 'special', start: '2027-01-05', end: '2027-01-20', until: '2027-01-20T16:59:59.000Z' });
    expect(lastEventAt(s)).toBe(at(2027, 1, 3).toISOString());
    expect(eventReminder(s, at(2027, 2, 1)).due).toBe(false);
    expect(eventReminder(s, at(2027, 3, 4)).due).toBe(true);
    expect(newsItems(s, at(2027, 1, 20)).some(n => n.id === 'nt-e2027-01-05')).toBe(true);
    expect(newsItems(s, at(2027, 1, 21)).some(n => n.id === 'nt-e2027-01-05')).toBe(false);
    expect(eventRunning(s, '2027-01-04')).toBe(false); expect(eventRunning(s, '2027-01-10')).toBe(true);
  });
  test('events need valid start and end days; other notices keep the 1–30 day rule', () => {
    const s = base();
    expect(applyAction(s, { type: 'postNotice', by: 'm', notice: { id: 'x', title: 'a', text: '', at: at(2027, 1, 3).toISOString(), cat: 'special' } } as Action).error).toBe('กิจกรรมต้องระบุวันเริ่มและวันจบ');
    expect(applyAction(s, event('2027-01-10', '2027-01-05', at(2027, 1, 3))).error).toBe('วันจบต้องไม่ก่อนวันเริ่ม');
    expect(applyAction(s, event('2026-12-20', '2026-12-25', at(2027, 1, 3))).error).toBe('วันจบต้องไม่อยู่ในอดีต');
    expect(applyAction(s, event('2027-01-05', '2027-03-31', at(2027, 1, 3))).error).toBeUndefined(); // events may run past 30 days
    expect(applyAction(s, { type: 'postNotice', by: 'p1', notice: { id: 'y', title: 'a', text: '', at: at(2027, 1, 3).toISOString(), cat: 'special', start: '2027-01-05', end: '2027-01-06' } } as Action).error).toBeTruthy();
  });
  test('ordinary notices do not count as events', () => {
    const s = run(base(), { type: 'postNotice', by: 'm', notice: { id: 'n', title: 'อัปเดต', text: '', at: at(2027, 1, 3).toISOString(), cat: 'update', days: 7 } } as Action);
    expect(lastEventAt(s)).toBeNull();
  });
  test('significant engagement drop triggers early, but not within 3 days of the last event', () => {
    const s = run(base(), event('2027-01-05', '2027-01-20', at(2027, 1, 3)));
    expect(eventReminder(s, at(2027, 1, 5), { avg7: 50, prev7: 80 }).due).toBe(false);
    expect(eventReminder(s, at(2027, 1, 7), { avg7: 50, prev7: 80 })).toMatchObject({ due: true, reason: 'engagement' });
    expect(eventReminder(s, at(2027, 1, 7), { avg7: 75, prev7: 80 }).due).toBe(false); // −5 pts is not significant
    expect(eventReminder(s, at(2027, 1, 7), { avg7: 55, prev7: 0 }).reason).toBe('engagement'); // below 60%
  });
});
