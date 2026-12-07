import { describe, expect, it } from 'vitest';
import { plazaCapacity, plazaSpots, PLAZA_RADIUS, standSpot, ZONE_CAPACITY, reservedCells } from './zoneGrid';
describe('standing room (Dew 2026-12-07: 29 staff + 5 observers)', () => {
  it('plaza holds everyone inside the circle', () => {
    expect(plazaCapacity()).toBeGreaterThanOrEqual(40);
    const spots = plazaSpots(plazaCapacity());
    spots.forEach(([x, dz]) => expect(Math.hypot(x, dz)).toBeLessThan(PLAZA_RADIUS));
    const keys = new Set(spots.map(p => p.join())); expect(keys.size).toBe(spots.length);
  });
  it('each zone fits the biggest team (System Admin 12)', () => {
    expect(ZONE_CAPACITY).toBeGreaterThanOrEqual(12);
    const res = reservedCells(1);
    for (let i = 0; i < ZONE_CAPACITY; i++) { const [x, z] = standSpot(i); expect(res.has(`${x},${Math.round(z)}`) || res.has(`${x},${Math.floor(z)}`)).toBe(true); }
    expect(new Set(Array.from({ length: ZONE_CAPACITY }, (_, i) => standSpot(i).join())).size).toBe(ZONE_CAPACITY);
  });
});
