import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Db, DocRef, QSnap, Snap } from './sharedStore';

/**
 * The same tiny document API the game uses inside Claude, backed by Supabase (Postgres + Realtime).
 * Table `ddp_docs(path, col, data)`; leases through the `ddp_acquire` function. See supabase/schema.sql.
 */
const meta = { fromCache: false, hasPendingWrites: false };
const snapOf = (path: string, data: any): Snap => ({ id: path.split('/').pop()!, exists: data != null, data: () => data ?? undefined, metadata: meta });

export class SupabaseDb implements Db {
  private sb: SupabaseClient;
  constructor(url: string, key: string) { this.sb = createClient(url, key, { realtime: { params: { eventsPerSecond: 20 } } }); }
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
        let alive = true; let timer: any = null; let failures = 0;
        const load = async () => {
          const rows: any[] = []; let from = 0;
          for (;;) { // page through the collection (Supabase returns at most 1000 rows per request)
            const { data, error } = await this.sb.from('ddp_docs').select('path,data').eq('col', col).order('path').range(from, from + 999);
            if (error) { if (++failures > 5) err?.({ code: 'unavailable' }); return; }
            rows.push(...(data ?? [])); if (!data || data.length < 1000) break; from += 1000;
          }
          failures = 0; if (alive) next({ docs: rows.map(r => snapOf(r.path, r.data)), metadata: meta });
        };
        const soon = () => { clearTimeout(timer); timer = setTimeout(load, 120); };
        const ch = this.sb.channel(`ddp:${col}:${Math.random().toString(36).slice(2, 7)}`)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'ddp_docs', filter: `col=eq.${col}` }, soon)
          .subscribe(st => { if (st === 'SUBSCRIBED') load(); });
        const poll = setInterval(load, 30_000); // safety net if a realtime message is missed
        void load();
        return () => { alive = false; clearTimeout(timer); clearInterval(poll); this.sb.removeChannel(ch); };
      },
    };
  }
}
