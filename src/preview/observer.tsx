/** Observer zone proposal (Dew 2026-12-25): the real city with sample people, in memory only (no database). */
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
import { ObsVariant, setObsVariant } from '../ui/observerProposal';

const q = new URLSearchParams(location.search); const now = new Date();
let s: GameState = seedState(now);
const act = (a: Action) => { const r = applyAction(s, a); if (r.error) console.log('act', a.type, r.error); s = r.state; };
const OBS = [['o1', 'Observer 1', 'm', 1, 'tie'], ['o2', 'Observer 2', 'f', 2, ''], ['o3', 'Observer 3', 'm', 3, ''], ['o4', 'Observer 4', 'f', 5, ''], ['o5', 'Observer 5', 'm', 6, '']] as const;
OBS.forEach(([id, name, body, hair], i) => {
  act({ type: 'register', user: { id, username: id, passHash: 'x', firstName: 'ผู้สังเกตการณ์', lastName: String(i + 1), gameName: name, deptId: 'solution', role: 'observer', avatar: { body, hair, skin: ['#f2c9a1', '#e8b996', '#c98f63'][i % 3], hairColor: i % 4, eyes: i % 3, mouth: i % 3, face: i % 2 ? undefined : 'glasses' } } } as Action);
  act({ type: 'approveUser', by: 'dew', userId: id });
});
s = { ...s, teamLv: q.has('max') ? { asset: 80, solution: 80, admin: 80, inventory: 80 } : { asset: 51, solution: 42, admin: 39, inventory: 36 }, seen: { ...(s.seen ?? {}), ...Object.fromEntries(['o1', 'o2', 'o3', 'dew', 'nok', 'fah'].map(id => [id, new Date(Date.now() + 86400000).toISOString()])) } };
const subs = new Set<() => void>();
const store: DataStore = { mode: 'local', ready: true, getState: () => s, dispatch: (a: Action) => { if (a.type === 'seen') return undefined; const r = applyAction(s, a); if (r.error) return r.error; s = r.state; subs.forEach(f => f()); return undefined; }, subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; }, reset: () => {} } as any;

function Page() {
  const [v, setV] = useState<ObsVariant>((q.get('v') as ObsVariant) ?? 'balloon'); const [night, setNight] = useState(q.get('t') === 'night');
  const [view, setView] = useState<View>({ kind: (q.get('view') ?? 'observer') as any, box: (q.get('box') ?? 'report') as any } as View);
  useSyncExternalStore(store.subscribe, store.getState);
  const pick = (x: ObsVariant) => { setObsVariant(x); setV(x); setView(w => ({ ...w })); };
  const time = (n: boolean) => { setSkyOverride({ season: 'auto', time: n ? 'night' : 'day' }); setNight(n); };
  return <div className="game">
    <CityScene view={view} onView={setView} me="o1" />
    <Hud user={userById(s, 'o1')!} view={view} onView={setView} onLogout={() => {}} />
    {!q.has('shot') && <div className="obs-switch"><button className={v === 'balloon' ? 'on' : ''} onClick={() => pick('balloon')}>แบบ A 🎈 บอลลูน</button><button className={v === 'house' ? 'on' : ''} onClick={() => pick('house')}>แบบ B 🏡 บ้าน</button><button onClick={() => time(!night)}>{night ? '☀️ ดูกลางวัน' : '🌙 ดูกลางคืน'}</button></div>}
  </div>;
}
setObsVariant((q.get('v') as ObsVariant) ?? 'balloon');
setSkyOverride({ season: 'auto', time: q.get('t') === 'night' ? 'night' : 'day' });
createRoot(document.getElementById('root')!).render(<StoreCtx.Provider value={store}><Page /></StoreCtx.Provider>);
