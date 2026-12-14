import { whole } from '../game/economy';
import { setLmRegistry } from '../game/catalog';
import { local, session } from '../data/safeStorage';
// Previews (sky, team level, Friday rehearsal) last only for this visit, so a device never stays stuck on a preview.
['ddpcity.skyOverride', 'ddpcity.levelPreview', 'ddpcity.clockOffset'].forEach(k => local.removeItem(k));
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import type { DataStore } from '../data/store';
import type { GameState } from '../game/economy';
import { Season, skyState, SkyState } from '../game/sky';

export const StoreCtx = createContext<DataStore>(null as any);
export const useStore = () => useContext(StoreCtx);
export function useGame(): GameState {
  const st = useStore();
  const s = useSyncExternalStore(cb => st.subscribe(cb), () => st.getState());
  setLmRegistry(s.lmCustom); // approved LM changes (added / edited / retired) used by lmById everywhere
  return s;
}
/** Demo clock: real time, or a simulated Friday 16:00 (Bangkok) for meeting rehearsal. */
const OFFSET_KEY = 'ddpcity.clockOffset';
export function getOffset() { return Number(session.getItem(OFFSET_KEY) ?? 0); }
export function setFridayRehearsal(on: boolean) {
  if (!on) { session.setItem(OFFSET_KEY, '0'); return; }
  const now = new Date(); const bkk = new Date(now.getTime() + 7 * 3600000);
  // most recent Friday (today if Friday), so the week's data is on screen
  const back = (bkk.getUTCDay() - 5 + 7) % 7;
  const target = Date.UTC(bkk.getUTCFullYear(), bkk.getUTCMonth(), bkk.getUTCDate() - back, 16 - 7, 0, 0) - 60_000;
  session.setItem(OFFSET_KEY, String(target - now.getTime()));
}
export function useNow(intervalMs = 1000): Date {
  const [t, setT] = useState(() => new Date(Date.now() + getOffset()));
  useEffect(() => { const h = setInterval(() => setT(new Date(Date.now() + getOffset())), intervalMs); return () => clearInterval(h); }, [intervalMs]);
  return t;
}
export const nowIso = () => new Date(Date.now() + getOffset()).toISOString();
export const uid = () => Math.random().toString(36).slice(2, 10);
export async function sha256(s: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
export const fmt = (n: number) => n.toLocaleString('th-TH');
/** Whole-number display for team bricks / fund (exact value kept in the ledger). */
export const fmtInt = (n: number) => fmt(whole(n));

/** Sky follows Bangkok time and month; a preview override lets the team see other seasons. */
export type SkyOverride = { season: Season | 'auto'; time: 'auto' | 'day' | 'night' };
const SKY_KEY = 'ddpcity.skyOverride';
export function getSkyOverride(): SkyOverride { try { return JSON.parse(session.getItem(SKY_KEY) ?? '') } catch { return { season: 'auto', time: 'auto' }; } }
export function setSkyOverride(o: SkyOverride) { session.setItem(SKY_KEY, JSON.stringify(o)); window.dispatchEvent(new Event('ddp:sky')); }
export function useSky(now: Date): SkyState {
  const [o, setO] = useState(getSkyOverride);
  useEffect(() => { const h = () => setO(getSkyOverride()); window.addEventListener('ddp:sky', h); return () => window.removeEventListener('ddp:sky', h); }, []);
  const real = skyState(now);
  return { ...real, preview: o.season !== 'auto' || o.time !== 'auto', season: o.season === 'auto' ? real.season : o.season, isDay: o.time === 'auto' ? real.isDay : o.time === 'day', hour: o.time === 'day' && !real.isDay ? 12 : real.hour };
}

/** Decoration placement mode (zone grid). */
export type Placing = { instId: string; deptId: string } | null;
export function startPlacing(instId: string, deptId: string) { window.dispatchEvent(new CustomEvent('ddp:place', { detail: { instId, deptId } })); }
export function stopPlacing() { window.dispatchEvent(new CustomEvent('ddp:place', { detail: null })); }
export function usePlacing(): Placing {
  const [p, setP] = useState<Placing>(null);
  useEffect(() => { const h = (e: Event) => setP((e as CustomEvent).detail); window.addEventListener('ddp:place', h); return () => window.removeEventListener('ddp:place', h); }, []);
  return p;
}
/** Local preview of a team level (visual only, this device). */
const TL_KEY = 'ddpcity.levelPreview';
export function getLevelPreview(): number { return Number(session.getItem(TL_KEY) ?? 0); }
export function setLevelPreview(n: number) { session.setItem(TL_KEY, String(n)); window.dispatchEvent(new Event('ddp:lvpreview')); }
export function useLevelPreview() {
  const [v, setV] = useState(getLevelPreview());
  useEffect(() => { const h = () => setV(getLevelPreview()); window.addEventListener('ddp:lvpreview', h); return () => window.removeEventListener('ddp:lvpreview', h); }, []);
  return v;
}

/** v0.23: try a shop decoration on the zone floor before buying (this device only). */
export type DecoTrial = { decoId: string; deptId: string; gx?: number; gz?: number; rot?: number } | null;
let trialNow: DecoTrial = null;
export function setDecoTrial(t: DecoTrial) { trialNow = t; window.dispatchEvent(new Event('ddp:trial')); }
export function useDecoTrial(): DecoTrial {
  const [t, setT] = useState<DecoTrial>(trialNow);
  useEffect(() => { const h = () => setT(trialNow); window.addEventListener('ddp:trial', h); return () => window.removeEventListener('ddp:trial', h); }, []);
  return t;
}
/** Decoration mode: which placed item is selected (tapped on the zone floor). */
export function selectDeco(instId: string | null) { window.dispatchEvent(new CustomEvent('ddp:decor-sel', { detail: instId })); }
export function useDecoSel(): string | null {
  const [p, setP] = useState<string | null>(null);
  useEffect(() => { const h = (e: Event) => setP((e as CustomEvent).detail); window.addEventListener('ddp:decor-sel', h); return () => window.removeEventListener('ddp:decor-sel', h); }, []);
  return p;
}
