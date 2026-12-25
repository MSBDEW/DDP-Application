import { emptyState, newsItems, oldNews } from './economy';
import { PATCH_NOTES } from './patches';
import { BUILD } from '../version';
import pkg from '../../package.json';

describe('v0.29.0 update-patch announcement (Dew 18 Dec: one version, one announcement)', () => {
  test('patch list is valid: unique ids, text present, starts before it ends', () => {
    expect(new Set(PATCH_NOTES.map(p => p.id)).size).toBe(PATCH_NOTES.length);
    for (const p of PATCH_NOTES) { expect(p.text.trim()).not.toBe(''); expect(Date.parse(p.at)).toBeLessThan(Date.parse(p.until)); }
  });
  test('the current version has exactly one patch announcement, and BUILD rose once per data change (v0.29 → 28, v0.30 duel quiz → 29, v0.31 cases per person → 30, v0.32 HQ mailboxes → 31, v0.33 Observer zone → 32)', () => {
    expect(PATCH_NOTES.filter(p => p.version === pkg.version.replace(/\.\d+$/, '.0'))).toHaveLength(1); // patch releases (0.29.x) share their minor version's announcement
    expect(BUILD).toBe(32);
  });
  test('it sits on the board under อัปเดตในเกม by อีวี่ until it expires, then moves to old news', () => {
    const s = emptyState();
    expect(newsItems(s, new Date('2026-12-18T14:00:00Z')).some(n => n.id === 'pt-v0.29.0')).toBe(false);
    expect(newsItems(s, new Date('2026-12-20T03:00:00Z')).find(n => n.id === 'pt-v0.29.0')).toMatchObject({ kind: 'patch', cat: 'update', by: 'อีวี่' });
    expect(newsItems(s, new Date('2027-01-02T03:00:00Z')).some(n => n.id === 'pt-v0.29.0')).toBe(false);
    expect(oldNews(s, new Date('2027-01-02T03:00:00Z')).some(n => n.id === 'pt-v0.29.0')).toBe(true);
  });
  test('the announcement covers all four merged changes', () => {
    const t = PATCH_NOTES.find(p => p.id === 'v0.29.0')!.text;
    for (const k of ['Lv30', 'Lv80', 'สัตว์เลี้ยง', 'ดวล', 'Thank-you Station', 'ประชุม']) expect(t).toContain(k);
  });
});
