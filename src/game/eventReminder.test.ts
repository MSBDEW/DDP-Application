import { Action, applyAction, emptyState, GameState, newsItems } from './economy';
import { EVENT_GAP_DAYS, eventReminder, lastEventAt } from './eventReminder';
import { EVENTS, GameEvent } from './events';
const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => { const r = applyAction(st, a); if (r.error) throw new Error(r.error); return r.state; }, s);
const reg = (id: string, deptId: string, role?: 'manager') => ({ type: 'register', user: { id, username: id, passHash: 'x', firstName: id, lastName: id, gameName: id, deptId, avatar: { body: 'n', hair: 0, skin: '#fff' }, role } } as Action);
const base = () => run(emptyState(), reg('m', 'solution', 'manager'), reg('p1', 'admin'), { type: 'approveUser', by: 'm', userId: 'p1' } as Action);
const at = (y: number, mo: number, d: number) => new Date(Date.UTC(y, mo - 1, d, 5, 0, 0));
const ev: GameEvent = { id: 'pallet', title: 'แข่งเคลียร์พาเลท', rules: 'กติกา…', start: '2027-01-05', end: '2027-01-06' };

describe('v0.26.5 special events: created only by อีวี่ in code (Dew 18 Dec)', () => {
  test('nobody can post a กิจกรรมพิเศษ from inside the game, not even the Manager', () => {
    const r = applyAction(base(), { type: 'postNotice', by: 'm', notice: { id: 'x', title: 'a', text: '', at: at(2027, 1, 3).toISOString(), cat: 'special', days: 7 } } as Action);
    expect(r.error).toBe('กิจกรรมพิเศษสร้างโดยอีวี่เท่านั้น');
  });
  test('the coded event list is valid: unique ids, start ≤ end', () => {
    expect(new Set(EVENTS.map(e => e.id)).size).toBe(EVENTS.length);
    for (const e of EVENTS) { expect(e.start <= e.end).toBe(true); expect(e.rules.trim()).not.toBe(''); }
  });
  test('a coded event is on the board from its start day to its end day only (any length, even 2 days)', () => {
    const s = base(); const ids = (d: Date) => newsItems(s, d, [ev]).map(n => n.id);
    expect(ids(at(2027, 1, 4))).not.toContain('ev-pallet');
    expect(ids(at(2027, 1, 5))).toContain('ev-pallet');
    expect(ids(at(2027, 1, 6))).toContain('ev-pallet');
    expect(ids(at(2027, 1, 7))).not.toContain('ev-pallet');
    expect(newsItems(s, at(2027, 1, 5), [ev]).find(n => n.id === 'ev-pallet')).toMatchObject({ kind: 'event', cat: 'special', by: 'อีวี่' });
  });
  test('gap rule: more than 2 months (60 days) without an event; a coded event resets it', () => {
    expect(EVENT_GAP_DAYS).toBe(60);
    const s = base(); expect(lastEventAt(s, at(2027, 1, 1), [])).toBeNull();
    expect(eventReminder(s, at(2027, 1, 29), undefined, []).due).toBe(false);
    expect(eventReminder(s, at(2027, 1, 30), undefined, [])).toEqual({ due: true, reason: 'gap', daysSince: 60 });
    expect(eventReminder(s, at(2027, 2, 1), undefined, [ev]).due).toBe(false);
    expect(eventReminder(s, at(2027, 3, 6), undefined, [ev]).due).toBe(true);
  });
  test('an event scheduled for later silences the reminder until it starts', () => {
    const later: GameEvent = { ...ev, start: '2027-02-10', end: '2027-02-12' };
    expect(eventReminder(base(), at(2027, 2, 1), { avg7: 40, prev7: 80 }, [later]).due).toBe(false);
  });
  test('significant engagement drop triggers early, but not within 3 days of the last event start', () => {
    const s = base(); const e = { avg7: 50, prev7: 80 };
    expect(eventReminder(s, at(2027, 1, 7), e, [ev]).due).toBe(false);
    expect(eventReminder(s, at(2027, 1, 8), e, [ev])).toMatchObject({ due: true, reason: 'engagement' });
    expect(eventReminder(s, at(2027, 1, 8), { avg7: 75, prev7: 80 }, [ev]).due).toBe(false); // −5 pts is not significant
    expect(eventReminder(s, at(2027, 1, 8), { avg7: 55, prev7: 0 }, [ev]).reason).toBe('engagement'); // below 60%
  });
});
