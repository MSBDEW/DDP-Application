import { Action, applyAction, emptyState, GameState } from './economy';
import { EVENT_GAP_DAYS, eventReminder, lastEventAt } from './eventReminder';
const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => { const r = applyAction(st, a); if (r.error) throw new Error(r.error); return r.state; }, s);
const reg = (id: string, deptId: string, role?: 'manager') => ({ type: 'register', user: { id, username: id, passHash: 'x', firstName: id, lastName: id, gameName: id, deptId, avatar: { body: 'n', hair: 0, skin: '#fff' }, role } } as Action);
const base = () => run(emptyState(), reg('m', 'solution', 'manager'), reg('p1', 'admin'), { type: 'approveUser', by: 'm', userId: 'p1' } as Action);
const day = (d: number) => new Date(Date.UTC(2026, 11, d, 5, 0, 0));

describe('v0.27 event reminder (Manager quests removed)', () => {
  test('no event yet: counts from season start, due after 14 days', () => {
    const s = base();
    expect(lastEventAt(s)).toBeNull();
    expect(eventReminder(s, day(10)).due).toBe(false);
    const r = eventReminder(s, day(1 + EVENT_GAP_DAYS));
    expect(r.due).toBe(true); expect(r.reason).toBe('gap'); expect(r.daysSince).toBe(EVENT_GAP_DAYS);
  });
  test('Manager marks an event as created: reminder clears and the 14-day clock restarts', () => {
    const s = run(base(), { type: 'markEventDone', by: 'm', at: day(20).toISOString(), title: 'แข่งเก็บพาเลท' } as Action);
    expect(s.eventsDone).toEqual([{ by: 'm', at: day(20).toISOString(), title: 'แข่งเก็บพาเลท' }]);
    expect(lastEventAt(s)).toBe(day(20).toISOString());
    expect(eventReminder(s, day(25)).due).toBe(false);
    expect(eventReminder(s, day(20 + EVENT_GAP_DAYS)).due).toBe(true);
  });
  test('only the Manager can mark an event', () => {
    expect(applyAction(base(), { type: 'markEventDone', by: 'p1', at: day(20).toISOString() } as Action).error).toBeTruthy();
  });
  test('a monthly special activity also counts as an event', () => {
    const s = run(base(), { type: 'startSpecial', by: 'm', month: '2026-12', kind: 'hunt', coins: 50, bricks: 20, at: day(15).toISOString() } as Action);
    expect(lastEventAt(s)).toBe(day(15).toISOString());
    expect(eventReminder(s, day(20)).due).toBe(false);
  });
  test('engagement drop triggers the reminder early, but not within 3 days of the last event', () => {
    const e = { avg7: 50, prev7: 80 };
    const s = run(base(), { type: 'markEventDone', by: 'm', at: day(20).toISOString() } as Action);
    expect(eventReminder(s, day(22), e).due).toBe(false);
    const r = eventReminder(s, day(24), e); expect(r.due).toBe(true); expect(r.reason).toBe('engagement');
    expect(eventReminder(s, day(24), { avg7: 75, prev7: 80 }).due).toBe(false);
    expect(eventReminder(s, day(24), { avg7: 55, prev7: 0 }).reason).toBe('engagement'); // below 60%
  });
});
