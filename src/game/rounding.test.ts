import { describe, expect, it } from 'vitest';
import { whole } from './economy';

describe('v0.20.1 whole-number display of team bricks / fund', () => {
  it('rounds down to a whole number', () => {
    expect(whole(14.5)).toBe(14);
    expect(whole(1.2)).toBe(1);
    expect(whole(648)).toBe(648);
    expect(whole(0)).toBe(0);
  });
  it('ignores float noise so 99.99999 shows 100', () => {
    expect(whole(0.1 + 0.2 + 99.7)).toBe(100);
    expect(whole(99.9999999)).toBe(100);
  });
  it('a shown amount is never more than the exact amount (always affordable)', () => {
    for (const n of [0.6, 12.1, 99.6, 100.4, 652.5, 720.04]) expect(whole(n)).toBeLessThanOrEqual(n + 1e-6);
  });
});
