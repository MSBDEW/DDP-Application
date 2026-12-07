import { bkkDateKey } from './time';

export type Festival = 'christmas' | 'songkran';
/** Seasonal decorations for the central plaza (BKK dates). Christmas: 1 Dec – 6 Jan. Songkran: 10–17 Apr. */
export function festivalOf(now: Date): Festival | null {
  const [, m, d] = bkkDateKey(now).split('-').map(Number);
  if (m === 12 || (m === 1 && d <= 6)) return 'christmas';
  if (m === 4 && d >= 10 && d <= 17) return 'songkran';
  return null;
}
export const FESTIVAL_TH: Record<Festival, string> = { christmas: '🎄 เทศกาลคริสต์มาส', songkran: '💦 เทศกาลสงกรานต์' };
/** Santa Easter egg: tap the flying sleigh once per day for free team bricks. */
export const SANTA_BRICKS = 20;
