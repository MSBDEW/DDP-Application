import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Db, DocRef, QSnap, Snap } from './sharedStore';

/**
 * The same tiny document API the game uses inside Claude, backed by Supabase (Postgres + Realtime).
 * Table `ddp_docs(path, col, data)`; leases through the `ddp_acquire` function. See supabase/schema.sql.
 */
const meta = { fromCache: false, hasPendingWrites: false };
const snapOf = (path: string, data: any): Snap => ({ id: path.split('/').pop()!, exists: data != null, data: () => data ?? undefined, metadata: meta });

const FAST_POLL = 4_000;   // v0.24.1: while the live channel is down, check every 4 s
const SLOW_POLL = 15_000;  // safety net even when the live channel is up

export class SupabaseDb implements Db {
  private sb: SupabaseClient;
  private loaders = new Set<() => void>();
  constructor(url: string, key: string) {
    this.sb = createClient(url, key, { realtime: { params: { eventsPerSecond: 20 }, heartbeatIntervalMs: 15_000 } });
    // v0.24.1: a phone that slept or lost signal reloads the moment it is back (realtime messages sent meanwhile are not replayed)
    if (typeof window !== 'undefined') {
      const now = () => this.resync();
      window.addEventListener('online', now); window.addEventListener('focus', now);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') now(); });
    }
  }
  /** Reload every open collection now. */
  resync() { this.loaders.forEach(f => f()); }
  doc(path: string): DocRef {
    const col = path.split('/').slice(0, -1).join('/');
    return {
      get: async () => { const { data, error } = await this.sb.from('ddp_docs').select('data').eq('path', path).maybeSingle(); if (error) throw { code: 'unavailable', message: error.message }; return snapOf(path, data?.data); },
      set: async (d: any) => { const { error } = await this.sb.from('ddp_docs').upsert({ path, col, data: d, updated_at: new Date().toISOString() }); if (error) throw { code: error.code === '42501' ? 'invalid_argument' : 'unavailable', message: error.message }; },
      delete: async () => { const { error } = await this.sb.from('ddp_docs').delete().eq('path', path); if (error) throw { code: 'unavailable', message: error.message }; },
      acquire: async ({ holder, ttlMs = 30000 }) => { const { data, error } = await this.sb.rpc('ddp_acquire', { p_path: path, p_holder: holder, p_ttl_ms: ttlMs }); if (error) throw { code: 'unavailable', message: error.message }; return { acquired: !!data }; },
    };
  }
  collection(col: string) {
    return {
      doc: (id: string) => this.doc(`${col}/${id}`),
      onSnapshot: (next: (q: QSnap) => void, err?: (e: { code: string }) => void) => {
        let alive = true; let timer: any = null; let failures = 0; let loading = false; let again = false;
        const load = async () => {
          if (loading) { again = true; return; } loading = true;
          try { await loadOnce(); } finally { loading = false; if (again && alive) { again = false; void load(); } }
        };
        let sig = '';
        const loadOnce = async () => {
          // v0.24.1: cheap check first (paths + update times only); download the data only when something changed
          const peek = await this.sb.from('ddp_docs').select('path,updated_at').eq('col', col).order('path').range(0, 999);
          if (peek.error) { if (++failures > 5) err?.({ code: 'unavailable' }); return; }
          const nextSig = (peek.data ?? []).map((r: any) => `${r.path}@${r.updated_at}`).join('|');
          if (nextSig === sig && (peek.data?.length ?? 0) < 1000) { failures = 0; return; } // a full page may hide newer rows: always download then
          const rows: any[] = []; let from = 0;
          for (;;) { // page through the collection (Supabase returns at most 1000 rows per request)
            const { data, error } = await this.sb.from('ddp_docs').select('path,data').eq('col', col).order('path').range(from, from + 999);
            if (error) { if (++failures > 5) err?.({ code: 'unavailable' }); return; }
            rows.push(...(data ?? [])); if (!data || data.length < 1000) break; from += 1000;
          }
          failures = 0; sig = nextSig; if (alive) next({ docs: rows.map(r => snapOf(r.path, r.data)), metadata: meta });
        };
        const soon = () => { clearTimeout(timer); timer = setTimeout(load, 120); };
        let live = false; let lastPoll = 0;
        const ch = this.sb.channel(`ddp:${col}:${Math.random().toString(36).slice(2, 7)}`)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'ddp_docs', filter: `col=eq.${col}` }, soon)
          .subscribe(st => { live = st === 'SUBSCRIBED'; if (live) void load(); }); // (re)joined: catch up on anything missed
        // v0.24.1: poll fast while the live channel is down, slower as a safety net while it is up
        const poll = setInterval(() => { const t = Date.now(); if (t - lastPoll >= (live ? SLOW_POLL : FAST_POLL)) { lastPoll = t; void load(); } }, 1_000);
        const kick = () => { if (alive) void load(); };
        this.loaders.add(kick);
        void load();
        return () => { alive = false; this.loaders.delete(kick); clearTimeout(timer); clearInterval(poll); this.sb.removeChannel(ch); };
      },
    };
  }
}
