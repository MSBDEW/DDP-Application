import { bkkDateKey, isoWeekKey, meetingStatus, occurrenceKey, prevDateKey } from './time';
test('Bangkok date boundary', () => {
  expect(bkkDateKey(new Date('2026-12-05T16:59:00Z'))).toBe('2026-12-05');
  expect(bkkDateKey(new Date('2026-12-05T17:01:00Z'))).toBe('2026-12-06');
});
test('iso week', () => {
  expect(isoWeekKey(new Date('2026-12-04T05:00:00Z'))).toBe('2026-W49');
  expect(isoWeekKey(new Date('2026-12-07T05:00:00Z'))).toBe('2026-W50');
  expect(occurrenceKey('weekly', new Date('2026-12-01T05:00:00Z'))).toBe('2026-W49');
});
test('meeting early / on time until 16:05 BKK', () => {
  expect(meetingStatus(new Date('2026-12-04T08:50:00Z'))).toBe('early');
  expect(meetingStatus(new Date('2026-12-04T09:04:00Z'))).toBe('on_time');
  expect(meetingStatus(new Date('2026-12-04T09:06:00Z'))).toBe('late');
});
test('prev date', () => { expect(prevDateKey('2027-01-01')).toBe('2026-12-31'); });
