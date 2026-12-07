import { DEPARTMENTS, deptById, DeptId, lmById, SEASON_END, SEASON_START } from './catalog';
import type { GameState } from './economy';
import { deptStamp, hasLog, personStamp } from './scoreboard';
import { bkkDateKey } from './time';

/** Period summaries for the board: meeting attendance, LM completion, GOOD/BAD days and WIG progress. */
export interface Range { start: string; end: string; label: string } // end is exclusive
const addDays = (k: string, n: number) => { const d = new Date(k + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const TH_M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
export const monthLabel = (m: string) => `${TH_M[+m.slice(5) - 1]} ${(+m.slice(0, 4) + 543) % 100}`;
export function seasonMonths(): string[] { const out: string[] = []; for (let m = SEASON_START.slice(0, 7); m <= SEASON_END.slice(0, 7);) { out.push(m); const d = new Date(m + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + 1); m = d.toISOString().slice(0, 7); } return out; }
/** 'season' or 'YYYY-MM'. Days after today are never counted. */
export function rangeOf(key: string, now: Date): Range {
  const today = bkkDateKey(now);
  if (key === 'season') return { start: SEASON_START, end: addDays(today, 1), label: 'ตลอดกิจกรรม' };
  const d = new Date(key + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + 1);
  const monthEnd = d.toISOString().slice(0, 10);
  return { start: key + '-01', end: monthEnd < addDays(today, 1) ? monthEnd : addDays(today, 1), label: monthLabel(key) };
}
function* days(r: Range) { for (let k = r.start, i = 0; k < r.end && i < 400; k = addDays(k, 1), i++) yield k; }
const wd = (k: string) => new Date(k + 'T00:00:00Z').getUTCDay();

export function personSummary(s: GameState, userId: string, r: Range, now: Date) {
  const u = s.users.find(x => x.id === userId); const today = bkkDateKey(now);
  let fridays = 0, attended = 0, shift = 0, lmExp = 0, lmDone = 0, good = 0, bad = 0;
  if (!u) return { fridays, attended, shift, attPct: 0, lmExp, lmDone, lmPct: 0, good, bad };
  const daily = u.activeLmIds.filter(id => lmById(id)?.frequency === 'daily');
  const weekly = u.activeLmIds.filter(id => lmById(id)?.frequency === 'weekly');
  for (const k of days(r)) {
    const w = wd(k); if (w === 0 || w === 6) continue;
    const st = personStamp(s, userId, k, today); if (st === 'good') good++; else if (st === 'bad') bad++;
    if (k < today) { lmExp += daily.length; lmDone += daily.filter(id => hasLog(s, userId, id, k)).length; }
    else if (k === today) { const d = daily.filter(id => hasLog(s, userId, id, k)).length; lmExp += d; lmDone += d; }
    if (w === 5) {
      const a = s.attendance[k]?.[userId]; const held = k < today || Object.keys(s.attendance[k] ?? {}).length > 0;
      if (held) { fridays++; if (a) attended++; if (a === 'shift') shift++; }
      // weekly LMs are due by each Friday meeting
      if (k <= today) for (const id of weekly) { const done = s.logs.some(l => l.userId === userId && l.lmId === id && l.dateKey > addDays(k, -7) && l.dateKey <= k); if (k < today || done) { lmExp++; if (done) lmDone++; } }
    }
  }
  return { fridays, attended, shift, attPct: fridays ? Math.round((attended / fridays) * 100) : 0, lmExp, lmDone, lmPct: lmExp ? Math.round((lmDone / lmExp) * 100) : 0, good, bad };
}

export function wigProgress(s: GameState, deptId: DeptId) {
  const d = deptById(deptId); const v = s.wigActual[deptId]; if (v == null) return null;
  const pct = Math.round(Math.max(0, Math.min(1, (d.wig.from - v) / (d.wig.from - d.wig.to))) * 100);
  return { actual: v, pct, reached: d.wig.better === 'lower' ? v <= d.wig.to : v >= d.wig.to };
}

export function deptSummary(s: GameState, deptId: DeptId, r: Range, now: Date) {
  const members = s.users.filter(u => u.deptId === deptId && u.status === 'approved' && u.role === 'player');
  const ps = members.map(m => personSummary(s, m.id, r, now)); const sum = (f: (x: (typeof ps)[0]) => number) => ps.reduce((a, x) => a + f(x), 0);
  const today = bkkDateKey(now); let good = 0, bad = 0, cases = 0;
  for (const k of days(r)) { const w = wd(k); if (w === 0 || w === 6) continue; const st = deptStamp(s, deptId, k, today); if (st.stamp === 'good') good++; else if (st.stamp === 'bad') bad++; cases += st.workCases; }
  const fr = sum(x => x.fridays), at = sum(x => x.attended), le = sum(x => x.lmExp), ld = sum(x => x.lmDone);
  return { members: members.length, attPct: fr ? Math.round((at / fr) * 100) : 0, shift: sum(x => x.shift), lmPct: le ? Math.round((ld / le) * 100) : 0, good, bad, goodPct: good + bad ? Math.round((good / (good + bad)) * 100) : 0, cases, wig: wigProgress(s, deptId) };
}
export const allDeptSummary = (s: GameState, r: Range, now: Date) => DEPARTMENTS.map(d => ({ dept: d, ...deptSummary(s, d.id, r, now) }));
