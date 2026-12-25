import { useEffect, useState } from 'react';
/** PROPOSAL ONLY (Dew 2026-12-25): Observer zone design, not live. Off unless a preview page switches it on. */
export type ObsVariant = 'balloon' | 'house';
let cur: ObsVariant | null = null;
export const getObsVariant = () => cur;
export function setObsVariant(v: ObsVariant | null) { cur = v; window.dispatchEvent(new Event('ddp:obs-variant')); }
export function useObsVariant() {
  const [v, setV] = useState(cur);
  useEffect(() => { const h = () => setV(cur); h(); window.addEventListener('ddp:obs-variant', h); return () => window.removeEventListener('ddp:obs-variant', h); }, []);
  return v;
}
