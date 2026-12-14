const BKK_OFFSET_MS = 7 * 3600_000;
const shift = (d: Date) => new Date(d.getTime() + BKK_OFFSET_MS);
export function bkkDateKey(d: Date): string { return shift(d).toISOString().slice(0, 10); }
export function bkkWeekday(d: Date): number { return shift(d).getUTCDay(); } // 0=Sun..5=Fri
/** v0.22 (Dew): work days are Mon–Sat; Sunday is a rest day (no LMs, no daily missions). */
export const MON_SAT_FROM = '2026-12-14'; // before this date the game counted Mon–Fri (history stays as it was)
export const WORKDAYS_PER_WEEK = 6;
export const workdaysPerWeek = (dayKey: string) => (dayKey >= MON_SAT_FROM ? 6 : 5);
export const isWorkday = (dayKey: string) => { const wd = new Date(dayKey + 'T12:00:00Z').getUTCDay(); return wd !== 0 && (wd !== 6 || dayKey >= MON_SAT_FROM); };
/** Sunday from 14 Dec 2026 on: no LMs and no daily-mission rewards (earlier history is never re-judged). */
export const isRestKey = (dayKey: string) => dayKey >= MON_SAT_FROM && new Date(dayKey + 'T12:00:00Z').getUTCDay() === 0;
export const isRestDay = (d: Date) => isRestKey(bkkDateKey(d));
export function isoWeekKey(d: Date): string {
  const t = shift(d); const day = (t.getUTCDay() + 6) % 7; // Mon=0
  const thursday = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() - day + 3));
  const firstThu = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((thursday.getTime() - firstThu.getTime()) / 86400000 - 3 + ((firstThu.getUTCDay() + 6) % 7)) / 7);
  return `${thursday.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}
export function occurrenceKey(frequency: 'daily' | 'weekly' | 'event', d: Date): string {
  return frequency === 'weekly' ? isoWeekKey(d) : bkkDateKey(d);
}
/** Meeting on Friday 16:00 BKK; early before 15:55, on time until 16:05. */
export type MeetingStatus = 'early' | 'on_time' | 'late' | 'shift'; // shift = on duty in the warehouse, counted as attended
export function meetingStatus(joinAt: Date): Exclude<MeetingStatus, 'shift'> {
  const t = shift(joinAt); const mins = t.getUTCHours() * 60 + t.getUTCMinutes();
  return mins < 15 * 60 + 55 ? 'early' : mins <= 16 * 60 + 5 ? 'on_time' : 'late';
}
/** Friday dates (YYYY-MM-DD) of the Bangkok month containing d. */
export function fridaysOfMonth(d: Date): string[] {
  const k = bkkDateKey(d); const [y, m] = k.split('-').map(Number); const out: string[] = [];
  for (let day = 1; day <= 31; day++) { const t = new Date(Date.UTC(y, m - 1, day)); if (t.getUTCMonth() !== m - 1) break; if (t.getUTCDay() === 5) out.push(t.toISOString().slice(0, 10)); }
  return out;
}
export function prevWeekKey(d: Date): string { return isoWeekKey(new Date(d.getTime() - 7 * 86400000)); }
/** Weekly LM is on time if logged before Friday 16:00 Bangkok of its week. */
export function beforeFridayMeeting(d: Date): boolean {
  const t = shift(d); const wd = t.getUTCDay(); const mins = t.getUTCHours() * 60 + t.getUTCMinutes();
  return (wd >= 1 && wd <= 4) || (wd === 5 && mins < 16 * 60);
}
export function prevDateKey(key: string): string {
  const d = new Date(key + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10);
}
/** Friday (YYYY-MM-DD) of the next WIG meeting: this week's Friday Mon–Fri, next week's on Sat/Sun. */
export function nextMeetingDay(now: Date): string {
  const k = bkkDateKey(now); const wd = new Date(k + 'T00:00:00Z').getUTCDay();
  const add = wd === 6 ? 6 : wd === 0 ? 5 : 5 - wd; const d = new Date(k + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + add); return d.toISOString().slice(0, 10);
}
