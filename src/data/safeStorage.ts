/** localStorage/sessionStorage that never throws (sandboxed frames may block storage). */
const mem: Record<string, Record<string, string>> = { local: {}, session: {} };
function wrap(kind: 'local' | 'session') {
  const real = (): Storage | null => { try { const s = kind === 'local' ? window.localStorage : window.sessionStorage; s.getItem('x'); return s; } catch { return null; } };
  return {
    getItem(k: string): string | null { try { const s = real(); if (s) return s.getItem(k); } catch {} return mem[kind][k] ?? null; },
    setItem(k: string, v: string) { try { const s = real(); if (s) return s.setItem(k, v); } catch {} mem[kind][k] = v; },
    removeItem(k: string) { try { const s = real(); if (s) return s.removeItem(k); } catch {} delete mem[kind][k]; },
  };
}
export const local = wrap('local');
export const session = wrap('session');
