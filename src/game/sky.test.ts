import { skyState } from './sky';
test('day 06:00–18:00 Bangkok, night after 18:00', () => {
  expect(skyState(new Date('2026-12-05T23:00:00Z')).isDay).toBe(true);   // 06:00
  expect(skyState(new Date('2026-12-05T22:59:00Z')).isDay).toBe(false);  // 05:59
  expect(skyState(new Date('2026-12-06T11:00:00Z')).isDay).toBe(true);   // 18:00
  expect(skyState(new Date('2026-12-06T11:01:00Z')).isDay).toBe(false);  // 18:01
});
test('Thai seasons by Bangkok month', () => {
  expect(skyState(new Date('2027-01-15T05:00:00Z')).season).toBe('cold');
  expect(skyState(new Date('2027-02-28T18:00:00Z')).season).toBe('hot'); // already 1 Mar in Bangkok
  expect(skyState(new Date('2027-06-30T05:00:00Z')).season).toBe('hot');
  expect(skyState(new Date('2027-07-01T05:00:00Z')).season).toBe('rainy');
  expect(skyState(new Date('2027-10-31T05:00:00Z')).season).toBe('rainy');
  expect(skyState(new Date('2026-11-01T05:00:00Z')).season).toBe('cold');
});
