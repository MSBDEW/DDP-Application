import { applyAction, emptyState, GameState, Action } from './economy';
import { scoreboardHit } from '../three/StageBoard';
import { DEPARTMENTS } from './catalog';

const run = (s: GameState, ...as: Action[]) => as.reduce((st, a) => applyAction(st, a).state, s);
const s = run(emptyState(), { type: 'register', user: { id: 'm', username: 'm', passHash: 'x', firstName: 'M', lastName: 'M', gameName: 'M', deptId: 'solution', avatar: { body: 'n', hair: 0, skin: '#fff' }, role: 'manager' } });
const now = new Date('2026-12-19T05:00:00Z'); // Sat 19 Dec (Bangkok)

test('tapping a stamp gives that department and day; the total column gives the week so far', () => {
  // overview: 4 rows, top 140, rowH = min(140, 560/4.6) ≈ 121.7; row 0 centre ≈ 140 + 1.1·121.7; day columns start at x=380
  const rowH = Math.min(140, (720 - 140 - 20) / 4.6); const colW = (1280 - 380 - 180 - 20) / 6;
  const y = (ri: number) => 140 + rowH * (ri + 1.1);
  expect(scoreboardHit(s, now, { view: 'overview' }, 380 + colW * 4.5, y(3))).toEqual({ deptId: DEPARTMENTS[3].id, days: ['2026-12-18'] });
  expect(scoreboardHit(s, now, { view: 'overview' }, 1280 - 20 - 90, y(0))).toEqual({ deptId: DEPARTMENTS[0].id, days: ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19'] });
  expect(scoreboardHit(s, now, { view: 'overview' }, 600, 60)).toBeNull();
});
