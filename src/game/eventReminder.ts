import { SEASON_START } from './catalog';
import type { GameState } from './economy';

/** v0.27 (Dew 18 Dec): the Manager no longer creates quests. Event rules need code, so Dew designs each event case by case
 *  with อีวี่ and it is announced on the board (category กิจกรรมพิเศษ) with a start and end day.
 *  The game only reminds the Manager when it is time for the next one. */
export const EVENT_GAP_DAYS = 60; // "more than 2 months with no event that encourages play"
/** After an event is announced, an engagement drop does not re-trigger the reminder for this many days. */
export const EVENT_COOLDOWN_DAYS = 3;

/** Latest event: an event notice on the board (start day, or post time if later) or a monthly special activity. */
export function lastEventAt(s: GameState): string | null {
  const ats = [...(s.notices ?? []).filter(n => n.cat === 'special').map(n => n.at), ...(s.specials ?? []).map(x => x.at)].filter(Boolean);
  return ats.length ? ats.reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a)) : null;
}
/** An event is running now: a board event whose start..end covers today. */
export const eventRunning = (s: GameState, today: string) => (s.notices ?? []).some(n => n.cat === 'special' && n.start && n.end && n.start <= today && today <= n.end);

export type EventReminder = { due: boolean; reason: 'gap' | 'engagement' | null; daysSince: number };

/** Remind when no event for more than 2 months, or when engagement drops significantly
 *  (7-day average down ≥10 points from the week before, or below 60%). */
export function eventReminder(s: GameState, now: Date, eng?: { avg7: number; prev7: number }): EventReminder {
  const last = lastEventAt(s) ?? SEASON_START + 'T00:00:00+07:00';
  const daysSince = Math.max(0, Math.floor((now.getTime() - Date.parse(last)) / 86400000));
  if (daysSince >= EVENT_GAP_DAYS) return { due: true, reason: 'gap', daysSince };
  const bad = !!eng && ((eng.prev7 > 0 && eng.avg7 <= eng.prev7 - 10) || eng.avg7 < 60);
  if (bad && daysSince >= EVENT_COOLDOWN_DAYS) return { due: true, reason: 'engagement', daysSince };
  return { due: false, reason: null, daysSince };
}
