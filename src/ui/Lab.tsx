import { useEffect, useState } from 'react';
import * as eco from '../game/economy';
import { DEPARTMENTS } from '../game/catalog';

type Row = { path: string; data: any };
const safe = (st: eco.GameState, a: eco.Action) => { try { const r = eco.applyAction(st, JSON.parse(JSON.stringify(a))); return r.error ? st : r.state; } catch { return st; } };

/** v0.26 recovery lab (read-only, never writes): rebuilds the live city from the stored documents exactly like a
 *  device does, then shows what it would look like with the archived actions that the stale-tab overwrite dropped.
 *  ?lab&from=<id prefix>&to=<id prefix> chooses the archived range to replay. */
export function Lab() {
  const [out, setOut] = useState('loading…');
  useEffect(() => { (async () => {
    const env = (import.meta as any).env ?? {};
    const { createClient } = await import('@supabase/supabase-js');
    const sb = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY);
    const rows: Row[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from('ddp_docs').select('path,data').order('path').range(from, from + 999);
      if (error) { setOut('error ' + error.message); return; }
      rows.push(...(data ?? [])); if (!data || data.length < 1000) break;
    }
    const q = new URLSearchParams(location.search);
    const lo = q.get('from') ?? '01797249734530', hi = q.get('to') ?? '01797286683743~';
    const head = rows.find(r => r.path === 'snap/head')!.data;
    const parts = rows.filter(r => r.path.startsWith('snap/') && r.path !== 'snap/head' && r.data?.ver === head.ver).sort((a, b) => a.data.i - b.data.i);
    const base: eco.GameState = JSON.parse(parts.map(p => p.data.s).join(''));
    const folded = Array.isArray(head.folded) ? new Set<string>(head.folded) : null;
    const acts = rows.filter(r => r.path.startsWith('acts/')).map(r => ({ id: r.path.slice(5), a: r.data.a })).filter(x => x.id > head.upto || (folded && !folded.has(x.id))).sort((x, y) => (x.id < y.id ? -1 : 1));
    let cur = base; for (const x of acts) cur = safe(cur, x.a);
    const lost = rows.filter(r => r.path.startsWith('meta/arch-')).map(r => ({ id: r.path.slice(10), a: r.data.a })).filter(x => x.id >= lo && x.id <= hi).sort((x, y) => (x.id < y.id ? -1 : 1));
    let res = cur; let applied = 0; const skipped: Record<string, number> = {};
    for (const x of lost) { const r = (() => { try { return eco.applyAction(res, JSON.parse(JSON.stringify(x.a))); } catch { return { error: 'throw' } as any; } })(); if (r.error) skipped[x.a.type] = (skipped[x.a.type] ?? 0) + 1; else { res = r.state; applied++; } }
    const at = new Date().toISOString();
    const lines: string[] = [];
    lines.push(`rows ${rows.length} · head ${head.ver} upto ${head.upto} · live acts applied ${acts.length} · archived in range ${lost.length}, applied ${applied}, skipped ${JSON.stringify(skipped)}`);
    lines.push('DEPT | Lv now → after replay | fund now → after | bricks now → after | decorations now → after');
    for (const d of DEPARTMENTS) {
      const t0 = eco.teamLevel(cur, d.id), t1 = eco.teamLevel(res, d.id);
      lines.push(`${d.id} | ${t0.level} → ${t1.level} | ${Math.floor(eco.fundOf(cur, d.id))} → ${Math.floor(eco.fundOf(res, d.id))} | ${Math.floor(eco.bricksOf(cur, d.id))} → ${Math.floor(eco.bricksOf(res, d.id))} | ${cur.decorations.filter(x => x.deptId === d.id).length} → ${res.decorations.filter(x => x.deptId === d.id).length}`);
    }
    lines.push('USER | dept | coins now → after | owned now → after | Lv now → after');
    for (const u of res.users) {
      const u0 = cur.users.find(x => x.id === u.id);
      lines.push(`${u.gameName} (${u.id}) | ${u.deptId} | ${u0 ? eco.coinsOf(cur, u.id) : '-'} → ${eco.coinsOf(res, u.id)} | ${u0?.owned.length ?? '-'} → ${u.owned.length} [${u.owned.filter(i => !u0?.owned.includes(i)).join(',')}] | ${u0 ? eco.playerLevel(cur, u.id).level : '-'} → ${eco.playerLevel(res, u.id).level}`);
    }
    lines.push(`notices now: ${(cur.notices ?? []).map(n => n.id).join(',')}`);
    lines.push(`computed ${at}`);
    (window as any).__lab = { rows, eco, cur, res, lost };
    setOut(lines.join('\n'));
  })(); }, []);
  return <pre style={{ padding: 16, color: '#fff', whiteSpace: 'pre-wrap', fontSize: 12, userSelect: 'text', overflow: 'auto', height: '100vh' }}>🧪 recovery lab (read-only)\n{out}</pre>;
}
