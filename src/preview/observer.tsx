/** Observer zone preview (v0.33): the real city with sample people, in memory only (no database). */
import { useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import '../styles.css';
import { Action, applyAction, GameState, userById } from '../game/economy';
import { seedState } from '../data/seed';
import type { DataStore } from '../data/store';
import { setSkyOverride, StoreCtx } from '../ui/hooks';
import CityScene from '../three/CityScene';
import { Hud } from '../ui/Hud';
import type { View } from '../ui/App';

const q = new URLSearchParams(location.search); const now = new Date(); const ME = q.get('me') ?? 'o1'; // ?me=nok staff · ?me=dew Manager
let s: GameState = seedState(now);
const act = (a: Action) => { const r = applyAction(s, a); if (r.error) console.log('act', a.type, r.error); s = r.state; };
const OBS = [['o1', 'Observer 1', 'm', 1, 'tie'], ['o2', 'Observer 2', 'f', 2, ''], ['o3', 'Observer 3', 'm', 3, ''], ['o4', 'Observer 4', 'f', 5, ''], ['o5', 'Observer 5', 'm', 6, '']] as const;
OBS.forEach(([id, name, body, hair], i) => {
  act({ type: 'register', user: { id, username: id, passHash: 'x', firstName: 'ผู้สังเกตการณ์', lastName: String(i + 1), gameName: name, deptId: 'solution', role: 'observer', avatar: { body, hair, skin: ['#f2c9a1', '#e8b996', '#c98f63'][i % 3], hairColor: i % 4, eyes: i % 3, mouth: i % 3, face: i % 2 ? undefined : 'glasses' } } } as Action);
  act({ type: 'approveUser', by: 'dew', userId: id });
});
s = { ...s, teamLv: q.has('max') ? { asset: 80, solution: 80, admin: 80, inventory: 80 } : { asset: 51, solution: 42, admin: 39, inventory: 36 }, seen: { ...(s.seen ?? {}), ...Object.fromEntries(['o1', 'o2', 'o3', ...(q.has('all') ? ['o4', 'o5'] : []), 'dew', 'nok', 'fah'].map(id => [id, new Date(Date.now() + 86400000).toISOString()])) } };
act({ type: 'sendReport', id: 'pr1', userId: 'o2', kind: 'idea', title: 'อยากให้มีสรุปรายสัปดาห์', detail: 'ให้ผู้บริหารดูภาพรวมได้เร็วขึ้น', at: now.toISOString() });
const subs = new Set<() => void>();
const store: DataStore = { mode: 'local', ready: true, getState: () => s, dispatch: (a: Action) => { if (a.type === 'seen') return undefined; const r = applyAction(s, a); if (r.error) return r.error; s = r.state; subs.forEach(f => f()); return undefined; }, subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; }, reset: () => {} } as any;

function Page() {
  const [night, setNight] = useState(q.get('t') === 'night');
  const [view, setView] = useState<View>({ kind: (q.get('view') ?? 'observer') as any, box: (q.get('box') ?? 'report') as any } as View);
  useSyncExternalStore(store.subscribe, store.getState);
  const time = (n: boolean) => { setSkyOverride({ season: 'auto', time: n ? 'night' : 'day' }); setNight(n); };
  return <div className="game">
    <CityScene view={view} onView={setView} me={ME} />
    <Hud user={userById(s, ME)!} view={view} onView={setView} onLogout={() => {}} />
    {!q.has('shot') && <div className="obs-switch"><button onClick={() => time(!night)}>{night ? '☀️ ดูกลางวัน' : '🌙 ดูกลางคืน'}</button></div>}
  </div>;
}
setSkyOverride({ season: 'auto', time: q.get('t') === 'night' ? 'night' : 'day' });
createRoot(document.getElementById('root')!).render(<StoreCtx.Provider value={store}><Page /></StoreCtx.Provider>);
