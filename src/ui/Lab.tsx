import { useEffect, useState } from 'react';
import * as eco from '../game/economy';

/** v0.26 recovery lab (Manager/maintainer only, read-only): loads every stored document and exposes the reducer
 *  as window.__lab so a past state can be rebuilt and compared. It never writes. */
export function Lab() {
  const [msg, setMsg] = useState('loading…');
  useEffect(() => { (async () => {
    const env = (import.meta as any).env ?? {};
    const { createClient } = await import('@supabase/supabase-js');
    const sb = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY);
    const rows: { path: string; data: any }[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from('ddp_docs').select('path,data').order('path').range(from, from + 999);
      if (error) { setMsg('error ' + error.message); return; }
      rows.push(...(data ?? [])); if (!data || data.length < 1000) break;
    }
    (window as any).__lab = { rows, eco };
    setMsg(`ready: ${rows.length} rows`);
  })(); }, []);
  return <div style={{ padding: 20, color: '#fff' }}>🧪 recovery lab (read-only) · {msg}</div>;
}
