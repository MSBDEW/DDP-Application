import { SEASON_START } from './catalog';
import type { GameState } from './economy';
import { EVENTS, eventStartIso, GameEvent } from './events';

/** v0.26.5 (Dew 18 Dec): nobody creates quests or special events in the game. อีวี่ codes each event (game/events.ts) after
 *  designing it with Dew case by case. The game only reminds the Manager that it is time to talk to อีวี่ about the next one. */
export const EVENT_GAP_DAYS = 60; // "more than 2 months with no event that encourages play"
/** After an event starts, an engagement drop does not re-trigger the reminder for this many days. */
export const EVENT_COOLDOWN_DAYS = 3;

/** Latest event start that is not in the future: a coded event or a legacy monthly special activity. */
export function lastEventAt(s: GameState, now: Date, events: GameEvent[] = EVENTS): string | null {
  const t = now.getTime();
  const ats = [...events.map(eventStartIso), ...(s.specials ?? []).map(x => x.at)].filter(a => a && Date.parse(a) <= t);
  return ats.length ? ats.reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a)) : null;
}
/** An event already scheduled to start later counts as "planned": no reminder until it is over. */
const planned = (now: Date, events: GameEvent[]) => events.some(e => Date.parse(eventStartIso(e)) > now.getTime());

export type EventReminder = { due: boolean; reason: 'gap' | 'engagement' | null; daysSince: number };

/** Remind when no event for more than 2 months, or when engagement drops significantly
 *  (7-day average down ≥10 points from the week before, or below 60%). */
export function eventReminder(s: GameState, now: Date, eng?: { avg7: number; prev7: number }, events: GameEvent[] = EVENTS): EventReminder {
  const last = lastEventAt(s, now, events) ?? SEASON_START + 'T00:00:00+07:00';
  const daysSince = Math.max(0, Math.floor((now.getTime() - Date.parse(last)) / 86400000));
  if (planned(now, events)) return { due: false, reason: null, daysSince };
  if (daysSince >= EVENT_GAP_DAYS) return { due: true, reason: 'gap', daysSince };
  const bad = !!eng && ((eng.prev7 > 0 && eng.avg7 <= eng.prev7 - 10) || eng.avg7 < 60);
  if (bad && daysSince >= EVENT_COOLDOWN_DAYS) return { due: true, reason: 'engagement', daysSince };
  return { due: false, reason: null, daysSince };
}
