/** v0.26.5 (Dew 18 Dec): special events ("กิจกรรมพิเศษ" = activities that encourage play) are created ONLY by อีวี่, in code,
 *  after Dew and อีวี่ design each one case by case in chat. Nobody can create one from inside the game.
 *  Each event appears on the plaza board (never in the meeting) from its start day to its end day; length is decided per event. */
export interface GameEvent {
  id: string;
  title: string;
  /** Rules / format / rewards, shown in full on the board. */
  rules: string;
  /** First and last day, YYYY-MM-DD Bangkok time (inclusive). */
  start: string;
  end: string;
}

/** Add new events here (one entry per event designed with Dew). */
export const EVENTS: GameEvent[] = [];

export const eventLive = (e: GameEvent, today: string) => e.start <= today && today <= e.end;
export const eventStartIso = (e: GameEvent) => new Date(e.start + 'T00:00:00+07:00').toISOString();
export const eventEndIso = (e: GameEvent) => new Date(e.end + 'T23:59:59+07:00').toISOString();
