import { SEASON_START } from './catalog';
import type { GameState } from './economy';

/** v0.27: quests are no longer built from the Manager page. Dew designs each event case by case with อีวี่;
 *  the game only reminds the Manager when it is time to create the next one. */
export const EVENT_GAP_DAYS = 14;
/** After an event starts, an engagement drop does not re-trigger the reminder for this many days. */
export const EVENT_COOLDOWN_DAYS = 3;

/** Latest moment an event was started: a Manager "event created" mark, a monthly special activity, or a legacy quest. */
export function lastEventAt(s: GameState): string | null {
  const ats = [...(s.eventsDone ?? []).map(e => e.at), ...(s.specials ?? []).map(x => x.at), ...s.quests.map(q => q.at)].filter(Boolean);
  return ats.length ? ats.reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a)) : null;
}

export type EventReminder = { due: boolean; reason: 'gap' | 'engagement' | null; daysSince: number };

/** Remind when no event for 14 days, or when engagement drops ≥10 points week-on-week / the 7-day average is below 60%. */
export function eventReminder(s: GameState, now: Date, eng?: { avg7: number; prev7: number }): EventReminder {
  const last = lastEventAt(s) ?? SEASON_START + 'T00:00:00+07:00';
  const daysSince = Math.max(0, Math.floor((now.getTime() - Date.parse(last)) / 86400000));
  if (daysSince >= EVENT_GAP_DAYS) return { due: true, reason: 'gap', daysSince };
  const bad = !!eng && ((eng.prev7 > 0 && eng.avg7 <= eng.prev7 - 10) || eng.avg7 < 60);
  if (bad && daysSince >= EVENT_COOLDOWN_DAYS) return { due: true, reason: 'engagement', daysSince };
  return { due: false, reason: null, daysSince };
}
