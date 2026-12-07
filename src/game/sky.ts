export type Season = 'cold' | 'hot' | 'rainy';
export interface SkyState { isDay: boolean; season: Season; hour: number; preview?: boolean }
/** Thai time: day 06:00–18:00, night 18:01–05:59. Seasons: cold Nov–Feb (with snow), hot Mar–Jun, rainy Jul–Oct. */
export function skyState(now: Date): SkyState {
  const t = new Date(now.getTime() + 7 * 3600000);
  const mins = t.getUTCHours() * 60 + t.getUTCMinutes(); const m = t.getUTCMonth() + 1;
  const isDay = mins >= 6 * 60 && mins <= 18 * 60;
  const season: Season = m >= 3 && m <= 6 ? 'hot' : m >= 7 && m <= 10 ? 'rainy' : 'cold';
  return { isDay, season, hour: mins / 60 };
}
export const SEASON_TH: Record<Season, string> = { cold: '❄️ หน้าหนาว', hot: '🔥 หน้าร้อน', rainy: '🌧️ หน้าฝน' };
