import { describe, expect, test } from 'vitest';
import { BIG_DECOS, COSMETICS, DECORATIONS, LEVEL_MULT, PET_LEVEL, PETS, TEAM_MAX_LEVEL, TEAM_MAX_STAGE, teamLevelCost, teamStage } from './catalog';
import { emptyState, TEAM_PERKS, teamLevel, teamTitle } from './economy';
import { layoutZone, zoneShift, zoneSize } from './zoneGrid';

describe('v0.27 (Dew 2026-12-18): team Lv80, character Lv30, more items and pets', () => {
  test('team levels go to 80; Lv1→50 unchanged, Lv50→80 = 325 + 18×(L−49) whole numbers → ~July 2027 at 50–60% donation', () => {
    expect(TEAM_MAX_LEVEL).toBe(80);
    let to50 = 0, to80 = 0; for (let l = 1; l < 80; l++) { to80 += teamLevelCost(l); if (l < 50) to50 += teamLevelCost(l); expect(Number.isInteger(teamLevelCost(l))).toBe(true); }
    expect(to50).toBe(9800); expect(to80 - to50).toBe(18120); expect(to80).toBe(27920);
    expect(teamLevelCost(49)).toBe(320); expect(teamLevelCost(50)).toBe(343); expect(teamLevelCost(79)).toBe(865);
    const perMonth30 = 9800 / 5; // v0.19 estimate: 30% donation → Lv50 in ~5 months
    const months = (pct: number) => to80 / (perMonth30 * pct / 0.3);
    expect(months(0.55)).toBeGreaterThan(7); expect(months(0.55)).toBeLessThan(8.5); // Dec 2026 + ~7.8 months ≈ late July 2027
    expect(months(0.6)).toBeGreaterThan(6.5); expect(months(0.5)).toBeLessThan(9);
    const s = { ...emptyState(), teamLv: { solution: 99 } } as any;
    expect(teamLevel(s, 'solution')).toMatchObject({ level: 80, max: true, need: 0 });
  });
  test('LM coin bonus stays capped at ×1.49 from Lv50 (no coin inflation)', () => {
    expect(LEVEL_MULT).toHaveLength(81); expect(LEVEL_MULT[50]).toBe(1.49); expect(LEVEL_MULT[80]).toBe(1.49); expect(LEVEL_MULT[25]).toBe(1.24);
  });
  test('16 team stages with a title each; stage 16 at Lv76–80', () => {
    expect(TEAM_MAX_STAGE).toBe(16); expect(TEAM_PERKS).toHaveLength(16);
    expect(teamStage(50)).toBe(10); expect(teamStage(51)).toBe(11); expect(teamStage(80)).toBe(16);
    expect(teamTitle(80)).toBe('ทีมในตำนาน DDP');
  });
  test('zone grows to 15×15 from team Lv61 (stage 13) and shifts outward by one', () => {
    expect(zoneSize(teamStage(60))).toBe(13); expect(zoneSize(teamStage(61))).toBe(15);
    expect(zoneShift(12)).toBe(0); expect(zoneShift(13)).toBe(1);
    const big = layoutZone([], 13).free('asrs'), old = layoutZone([], 10).free('asrs');
    expect(big.length).toBeGreaterThan(old.length);
  });
  test('31 new character items for Lv16–30 in every slot, whole-number prices 260–600', () => {
    const c = COSMETICS.filter(x => x.added === '0.27');
    expect(c).toHaveLength(31);
    expect(new Set(c.map(x => x.slot))).toEqual(new Set(['hat', 'face', 'back', 'suit', 'hand']));
    expect(Math.min(...c.map(x => x.minLevel))).toBe(16); expect(Math.max(...c.map(x => x.minLevel))).toBe(30);
    for (const x of c) { expect(Number.isInteger(x.price)).toBe(true); expect(x.price).toBeGreaterThanOrEqual(260); expect(x.price).toBeLessThanOrEqual(600); }
    for (let l = 16; l <= 30; l++) expect(c.some(x => x.minLevel === l)).toBe(true);
  });
  test('30 new team decorations for Lv51–80, one per level, prices rise with level', () => {
    const d = DECORATIONS.filter(x => x.added === '0.27');
    expect(d).toHaveLength(30);
    expect(d.map(x => x.minLevel)).toEqual(Array.from({ length: 30 }, (_, i) => 51 + i));
    expect(d.every(x => x.tier === 'mythic')).toBe(true);
    expect(d.find(x => x.minLevel === 80)!.id).toBe('legendstatue');
    expect(d.filter(x => BIG_DECOS.has(x.id)).length).toBeGreaterThanOrEqual(18);
    const bigs = d.filter(x => BIG_DECOS.has(x.id)); bigs.forEach((x, i) => i && expect(x.cost).toBeGreaterThan(bigs[i - 1].cost));
  });
  test('ids stay unique across all items', () => {
    expect(new Set(COSMETICS.map(x => x.id)).size).toBe(COSMETICS.length);
    expect(new Set(DECORATIONS.map(x => x.id)).size).toBe(DECORATIONS.length);
    expect(new Set(PETS.map(x => x.id)).size).toBe(PETS.length);
  });
  test('18 pets (6 old + 12 new), from Lv20, priced 200–800', () => {
    expect(PET_LEVEL).toBe(20); expect(PETS).toHaveLength(18); expect(PETS.filter(p => p.added === '0.27')).toHaveLength(12);
    for (const p of PETS) { expect(p.minLevel).toBeGreaterThanOrEqual(20); expect(p.minLevel).toBeLessThanOrEqual(30); expect(p.price).toBeGreaterThanOrEqual(200); expect(p.price).toBeLessThanOrEqual(800); }
    for (const id of ['dog', 'cat', 'bird', 'robot', 'ship', 'drone']) expect(PETS.some(p => p.id === id)).toBe(true);
  });
});
