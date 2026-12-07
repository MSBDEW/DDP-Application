import { describe, expect, it } from 'vitest';
import { festivalOf } from './festival';
describe('festivalOf', () => {
  it('christmas from 1 Dec to 6 Jan (BKK)', () => {
    expect(festivalOf(new Date('2026-11-30T16:59:00Z'))).toBeNull(); // 30 Nov 23:59 BKK
    expect(festivalOf(new Date('2026-11-30T17:00:00Z'))).toBe('christmas'); // 1 Dec 00:00 BKK
    expect(festivalOf(new Date('2027-01-06T12:00:00Z'))).toBe('christmas');
    expect(festivalOf(new Date('2027-01-07T12:00:00Z'))).toBeNull();
  });
  it('songkran 10–17 Apr', () => { expect(festivalOf(new Date('2027-04-13T05:00:00Z'))).toBe('songkran'); expect(festivalOf(new Date('2027-04-20T05:00:00Z'))).toBeNull(); });
});
