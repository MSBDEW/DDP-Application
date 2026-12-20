import { DEPARTMENTS, DeptId, lmById, SEASON_START } from './catalog';
import type { GameState, User } from './economy';
import { bkkDateKey } from './time';

/** Good/Bad stamp board, like the real DDP wall scoreboard.
 * A person's day is Good when every daily LM they chose is logged that day, Bad when one is missing.
 * A department's day is Good only when nobody in the team has a missed case. */
export type Stamp = 'good' | 'bad' | 'pending' | 'future' | 'none';

const addDays = (key: string, n: number) => { const d = new Date(key + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** Monday (YYYY-MM-DD) of the Bangkok week containing `now`. */
export function weekMonday(now: Date | string): string {
  const k = typeof now === 'string' ? now : bkkDateKey(now); const wd = new Date(k + 'T00:00:00Z').getUTCDay();
  return addDays(k, -((wd + 6) % 7));
}
export const weekDays = (monday: string) => [0, 1, 2, 3, 4, 5].map(i => addDays(monday, i)); // v0.22: Mon–Sat
export const shiftWeek = (monday: string, n: number) => addDays(monday, 7 * n);
export const DAY_TH = ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

const LOGSET = new WeakMap<object, Set<string>>();
/** Fast lookup of `${userId}|${lmId}|${dateKey}` for the board (memoised per logs array). */
export function hasLog(s: GameState, userId: string, lmId: string, day: string) {
  let set = LOGSET.get(s.logs); if (!set) { set = new Set(s.logs.map(l => `${l.userId}|${l.lmId}|${l.dateKey}`)); LOGSET.set(s.logs, set); }
  return set.has(`${userId}|${lmId}|${day}`);
}
const members = (s: GameState, deptId: DeptId) => s.users.filter(u => u.deptId === deptId && u.status === 'approved' && u.role === 'player');

export function personStamp(s: GameState, userId: string, day: string, today: string): Stamp {
  if (day > today) return 'future';
  const u = s.users.find(x => x.id === userId); if (!u) return 'none';
  const daily = u.activeLmIds.filter(id => lmById(id)?.frequency === 'daily'); if (!daily.length) return 'none';
  if (u.joinedOn && day < u.joinedOn) return 'none'; // v0.26.1: not a member yet that day
  const done = daily.every(id => hasLog(s, userId, id, day));
  if (u.joinedOn && day === u.joinedOn && !done && day !== today) return 'none'; // approval day counts only if they did it
  return done ? 'good' : day === today ? 'pending' : 'bad';
}

/** Department day: BAD if anyone missed their daily LMs (LM case) OR the team logged real work cases (e.g. Run Order error). */
export function deptStamp(s: GameState, deptId: DeptId, day: string, today: string): { stamp: Stamp; cases: number; lmCases: number; workCases: number } {
  if (day > today) return { stamp: 'future', cases: 0, lmCases: 0, workCases: 0 };
  const workCases = caseCount(s, deptId, day);
  const st = members(s, deptId).map(m => personStamp(s, m.id, day, today)).filter(x => x !== 'none');
  const lmCases = st.filter(x => x === 'bad').length; const cases = lmCases + workCases;
  if (!st.length && !workCases) return { stamp: 'none', cases: 0, lmCases: 0, workCases: 0 };
  return { stamp: cases ? 'bad' : st.includes('pending') ? 'pending' : 'good', cases, lmCases, workCases };
}

/** One row in the case list: a v0.31 entry, or the single per-day record kept from before v0.31 (`legacyN` cases in one line). */
export interface CaseRow { id: string; deptId: DeptId; day: string; userId: string; note: string; fix: string; at: string; legacyN?: number }
const CASEIDX = new WeakMap<object, Map<string, CaseRow[]>>();
/** Work cases of a department on one day, oldest first (old per-day record first). */
export function casesOf(s: GameState, deptId: DeptId, day: string): CaseRow[] {
  const log = s.caseLog ?? [];
  let idx = CASEIDX.get(log); if (!idx) { idx = new Map(); for (const c of log) { const k = `${c.deptId}|${c.day}`; idx.set(k, [...(idx.get(k) ?? []), c]); } CASEIDX.set(log, idx); }
  const w = s.workCases?.[deptId]?.[day];
  const legacy: CaseRow[] = w && w.n > 0 ? [{ id: `legacy-${deptId}-${day}`, deptId, day, userId: w.by, note: w.note, fix: w.fix ?? '', at: w.at, legacyN: w.n }] : [];
  return [...legacy, ...(idx.get(`${deptId}|${day}`) ?? []).slice().sort((a, b) => a.at.localeCompare(b.at))];
}
export const caseCount = (s: GameState, deptId: DeptId, day: string) => casesOf(s, deptId, day).reduce((t, c) => t + (c.legacyN ?? 1), 0);

/** What the case window shows when a scoreboard cell is tapped: per day, the cases with their fixes and who missed daily LMs. */
export function caseDetail(s: GameState, deptId: DeptId, days: string[], today: string) {
  return days.filter(d => d <= today).map(day => ({ day, stamp: deptStamp(s, deptId, day, today).stamp, cases: casesOf(s, deptId, day),
    missed: members(s, deptId).filter(u => personStamp(s, u.id, day, today) === 'bad') as User[] }));
}

/** v0.26.2 (Dew): the overview total counts only reported work cases ("เพิ่มปัญหา"); missed LMs show as BAD stamps only. */
export const weekWorkCases = (days: { workCases: number }[]) => days.reduce((a, d) => a + d.workCases, 0);
export function weekBoard(s: GameState, monday: string, today: string) {
  const days = weekDays(monday);
  return DEPARTMENTS.map(d => ({ dept: d, days: days.map(day => deptStamp(s, d.id, day, today)),
    people: members(s, d.id).map(u => ({ user: u, days: days.map(day => personStamp(s, u.id, day, today)) })) }));
}

/** Whole-season tally (1 Dec 2026 → today, workdays only) for the sign above the stage screen. */
export function seasonTally(s: GameState, today: string) {
  const out = Object.fromEntries(DEPARTMENTS.map(d => [d.id, { good: 0, bad: 0 }])) as Record<DeptId, { good: number; bad: number }>;
  for (let k = SEASON_START, i = 0; k < today && i < 400; k = addDays(k, 1), i++) {
    if (new Date(k + 'T00:00:00Z').getUTCDay() === 0) continue;
    for (const d of DEPARTMENTS) { const st = deptStamp(s, d.id, k, today).stamp; if (st === 'good') out[d.id].good++; else if (st === 'bad') out[d.id].bad++; }
  }
  return out;
}
