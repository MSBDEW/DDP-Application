import { applyAction, emptyState, GameState, Action } from './economy';
import { personSummary, rangeOf } from './summary';
import { specialQuiz } from './quiz';

const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => applyAction(st, a).state, s);

test('month summary counts meetings (shift = attended) and LM completion', () => {
  let s = run(emptyState(),
    { type: 'register', user: { id: 'm', username: 'm', passHash: 'x', firstName: 'M', lastName: 'M', gameName: 'M', deptId: 'solution', avatar: { body: 'n', hair: 0, skin: '#fff' }, role: 'manager' } },
    { type: 'register', user: { id: 'a', username: 'a', passHash: 'x', firstName: 'a', lastName: 'a', gameName: 'a', deptId: 'admin', avatar: { body: 'f', hair: 0, skin: '#fff' } } },
    { type: 'approveUser', by: 'm', userId: 'a' }, { type: 'setActiveLms', userId: 'a', lmIds: ['adm-1', 'adm-2'] },
    { type: 'openMeeting', by: 'm', at: '2026-12-04T08:55:00Z' }, { type: 'joinMeeting', userId: 'a', at: '2026-12-04T08:58:00Z' }, { type: 'markShift', by: 'm', day: '2026-12-11', userId: 'a', on: true, at: '2026-12-10T02:00:00Z' },
    { type: 'logLm', userId: 'a', lmId: 'adm-1', at: '2026-12-01T03:00:00Z' }, { type: 'logLm', userId: 'a', lmId: 'adm-2', at: '2026-12-01T03:00:00Z' });
  const p = personSummary(s, 'a', rangeOf('2026-12', new Date('2026-12-14T05:00:00Z')), new Date('2026-12-14T05:00:00Z'));
  expect(p.fridays).toBe(2); expect(p.attended).toBe(2); expect(p.shift).toBe(1); expect(p.attPct).toBe(100);
  expect(p.lmDone).toBe(2); expect(p.good).toBe(1); expect(p.lmPct).toBeLessThan(50);
});

test('every monthly special quiz asks two GOOD/BAD rule questions', () => {
  for (const m of ['2026-12', '2027-01', '2027-05']) { const qs = specialQuiz(m); expect(qs).toHaveLength(5); expect(qs.filter(q => q.id.startsWith('rule-'))).toHaveLength(2); }
});
