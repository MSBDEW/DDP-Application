import type { Db, QSnap, Snap } from './sharedStore';
/** In-memory stand-in for the artifact `db` capability (tests + local QA). Deliveries are async like the real store. */
export class FakeDb implements Db {
  docs = new Map<string, any>();
  private listeners = new Map<string, Set<(q: QSnap) => void>>();
  private leases = new Map<string, { holder: string; until: number }>();
  denyWrites = false;
  /** v0.24.1 tests: simulate a dropped network (writes fail with 'unavailable') */
  network = true;
  /** v0.24.1 tests: collections whose live updates are not delivered (missed realtime message) */
  mute = new Set<string>();
  resyncs = 0;
  /** v0.26: same rules as the database trigger `ddp_guard` (supabase/schema.sql). */
  guard = true;
  private check(op: 'set' | 'delete', path: string, d?: any) {
    if (!this.guard) return;
    const head = this.docs.get('snap/head');
    if (op === 'set' && /^snap\/p\d+$/.test(path)) throw { code: 'unavailable', message: 'legacy snapshot path refused' };
    if (op === 'set' && path === 'snap/head' && head && d?.prev !== head.ver) throw { code: 'unavailable', message: 'stale snapshot refused' };
    if (op === 'delete' && path.startsWith('acts/') && !this.docs.has('meta/arch-' + path.slice(5))) throw { code: 'unavailable', message: 'delete without archive refused' };
    if (op === 'delete' && path.startsWith('snap/') && head && this.docs.get(path)?.ver === head.ver) throw { code: 'unavailable', message: 'live snapshot part' };
  }
  writes = 0;
  private snapOf(col: string): QSnap {
    const docs: Snap[] = [...this.docs.entries()].filter(([p]) => p.startsWith(col + '/') && p.split('/').length === col.split('/').length + 1)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([p, v]) => ({ id: p.split('/').pop()!, exists: true, data: () => v, metadata: { fromCache: false, hasPendingWrites: false } }));
    return { docs, metadata: { fromCache: false, hasPendingWrites: false } };
  }
  private notify(path: string) {
    const col = path.split('/').slice(0, -1).join('/');
    const ls = this.listeners.get(col); if (!ls || this.mute.has(col)) return;
    const q = this.snapOf(col); ls.forEach(f => queueMicrotask(() => f(q)));
  }
  doc(path: string) {
    return {
      get: async () => { const v = this.docs.get(path); return { id: path.split('/').pop()!, exists: v !== undefined, data: () => v, metadata: { fromCache: false, hasPendingWrites: false } }; },
      set: async (d: any) => { if (!this.network) throw { code: 'unavailable' }; this.check('set', path, d); if (this.denyWrites) throw { code: 'invalid_argument' }; this.writes++; this.docs.set(path, JSON.parse(JSON.stringify(d))); this.notify(path); },
      delete: async () => { this.check('delete', path); this.docs.delete(path); this.notify(path); },
      acquire: async ({ holder, ttlMs = 30000 }: { holder: string; ttlMs?: number }) => {
        const l = this.leases.get(path); const now = Date.now();
        if (l && l.until > now && l.holder !== holder) return { acquired: false };
        this.leases.set(path, { holder, until: now + ttlMs }); return { acquired: true };
      },
    };
  }
  resync() { this.resyncs++; for (const col of this.listeners.keys()) this.notify(col + '/x'); }
  collection(col: string) {
    return {
      doc: (id: string) => this.doc(`${col}/${id}`),
      onSnapshot: (next: (q: QSnap) => void) => {
        if (!this.listeners.has(col)) this.listeners.set(col, new Set());
        this.listeners.get(col)!.add(next); const q = this.snapOf(col); queueMicrotask(() => next(q));
        return () => { this.listeners.get(col)!.delete(next); };
      },
    };
  }
}
