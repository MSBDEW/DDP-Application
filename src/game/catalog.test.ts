import { DEPARTMENTS, LMS } from './catalog';
test('4 departments and 11 LMs (2/4/3/2)', () => {
  expect(DEPARTMENTS).toHaveLength(4);
  expect(LMS).toHaveLength(11);
  const c = (d: string) => LMS.filter(l => l.deptId === d).length;
  expect([c('solution'), c('admin'), c('asset'), c('inventory')]).toEqual([2, 4, 3, 2]);
});
