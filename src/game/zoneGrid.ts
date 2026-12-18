import { BIG_DECOS } from './catalog';

/** Zone platform grows with team stage: 9×9 (stage 1–4), 11×11 (5–8), 13×13 (9–12), v0.27 15×15 from stage 13 (team Lv61+). One grid cell = 1 unit. */
export const ZONE_BIG_STAGE = 13;
export const zoneSize = (level: number) => (level >= ZONE_BIG_STAGE ? 15 : 9 + 2 * Math.floor((Math.min(10, Math.max(1, level)) - 1) / 4));
/** v0.27: a 15×15 zone grows outward (away from the plaza and the other row of zones) so the streets between zones stay as wide as before. */
export const zoneShift = (level: number) => (level >= ZONE_BIG_STAGE ? 1 : 0);
export const zoneHalf = (level: number) => (zoneSize(level) - 1) / 2;
/** House footprint (centered on x=0) grows a little every level. */
export function houseRect(level: number) {
  const l = Math.min(10, Math.max(1, level)) - 1;
  const w = 2.6 + l * 0.22, d = 2.4 + l * 0.15, z0 = -1.6 - l * 0.1;
  return { w, d, z0, x1: -w / 2, x2: w / 2, z1: z0 - d / 2, z2: z0 + d / 2 };
}
/** Where team members stand (front rows) — never covered by decorations. */
export const STAND_ROWS = [2.2, 3.2, 4.1];
export const ZONE_CAPACITY = 15; // 3 rows × 5 — biggest team today is System Admin with 12
export const standSpot = (i: number): [number, number] => [-2 + (i % 5), STAND_ROWS[Math.floor(i / 5) % STAND_ROWS.length]];

/** Meeting crowd in front of the stage: rows follow the round plaza (radius 7.5) so nobody stands outside it. */
export const PLAZA_RADIUS = 7.5;
export function plazaSpots(n: number): [number, number][] {
  const out: [number, number][] = []; let row = 0;
  while (out.length < n) {
    const dz = 1.2 + row * 1.1; const inside = PLAZA_RADIUS - 0.7;
    const half = dz < inside ? Math.min(4.4, Math.sqrt(inside * inside - dz * dz) - 0.3) : 4.4; // beyond the plaza: full rows on the road side
    const k = Math.max(1, Math.floor(half / 1.0) * 2 + 1); const step = k > 1 ? (2 * Math.min(half, (k - 1) / 2)) / (k - 1) : 0;
    const m = Math.min(k, n - out.length); const w = (m - 1) * (step || 1); // a short last row stands in the middle, facing the stage
    for (let j = 0; j < m; j++) out.push([m > 1 ? -w / 2 + j * (step || 1) : 0, dz]);
    row++;
  }
  return out;
}
export const plazaCapacity = () => { let n = 0; for (let row = 0; ; row++) { const dz = 1.2 + row * 1.1; const inside = PLAZA_RADIUS - 0.7; if (dz >= inside) return n; const half = Math.min(4.4, Math.sqrt(inside * inside - dz * dz) - 0.3); n += Math.max(1, Math.floor(half) * 2 + 1); } };

const key = (x: number, z: number) => `${x},${z}`;
export function reservedCells(level: number) {
  const h = zoneHalf(level); const r = houseRect(level); const out = new Set<string>();
  for (let x = -h; x <= h; x++) for (let z = -h; z <= h; z++) {
    const house = x + 0.5 > r.x1 - 0.3 && x - 0.5 < r.x2 + 0.3 && z + 0.5 > r.z1 - 0.3 && z - 0.5 < r.z2 + 0.3;
    const stand = Math.abs(x) <= 2 && z >= 2 && z <= 4;
    const path = x === 0 && z > r.z2 && z < 2;
    const corner = Math.abs(x) === h && Math.abs(z) === h; // street lamps
    if (house || stand || path || corner) out.add(key(x, z));
  }
  return out;
}
export const cellsOf = (decoId: string, gx: number, gz: number): [number, number][] =>
  BIG_DECOS.has(decoId) ? [[gx, gz], [gx + 1, gz], [gx, gz + 1], [gx + 1, gz + 1]] : [[gx, gz]];
export const decoPos = (decoId: string, gx: number, gz: number): [number, number] => (BIG_DECOS.has(decoId) ? [gx + 0.5, gz + 0.5] : [gx, gz]);

export interface Placed { id: string; decoId: string; gx?: number; gz?: number; stored?: boolean; rot?: number }
/** Resolve every decoration to a cell: keep valid saved positions, auto-place the rest in the first free spot (back rows first). */
export function layoutZone(decos: Placed[], level: number) {
  const h = zoneHalf(level); const taken = reservedCells(level); const out: (Placed & { gx: number; gz: number })[] = [];
  const fits = (decoId: string, gx: number, gz: number) => cellsOf(decoId, gx, gz).every(([x, z]) => Math.abs(x) <= h && Math.abs(z) <= h && !taken.has(key(x, z)));
  const take = (d: Placed, gx: number, gz: number) => { cellsOf(d.decoId, gx, gz).forEach(([x, z]) => taken.add(key(x, z))); out.push({ ...d, gx, gz }); };
  const later: Placed[] = [];
  for (const d of decos) if (!d.stored) (d.gx != null && d.gz != null && fits(d.decoId, d.gx, d.gz) ? take(d, d.gx, d.gz) : later.push(d));
  for (const d of later) {
    let done = false;
    for (let z = -h; z <= h && !done; z++) for (const x of sideFirst(h)) { if (fits(d.decoId, x, z)) { take(d, x, z); done = true; break; } }
  }
  return { placed: out, free: (decoId: string) => { const f: [number, number][] = []; for (let x = -h; x <= h; x++) for (let z = -h; z <= h; z++) if (fits(decoId, x, z)) f.push([x, z]); return f; }, fits };
}
function sideFirst(h: number) { const xs: number[] = []; for (let x = h; x >= 0; x--) { xs.push(-x); if (x) xs.push(x); } return xs; }
