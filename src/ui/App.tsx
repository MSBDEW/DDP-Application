import { Lab } from './Lab';
import { emptyState } from '../game/economy';
import { session } from '../data/safeStorage';
import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { SharedStore } from '../data/sharedStore';
import type { DataStore } from '../data/store';
import { LocalStore } from '../data/localStore';
import { userById } from '../game/economy';
import { StoreCtx, useGame, useStore } from './hooks';
import { AuthScreen } from './AuthScreen';
import { SetupScreen } from './SetupScreen';
import { Hud } from './Hud';
import type { DeptId } from '../game/catalog';

const CityScene = lazy(() => import('../three/CityScene'));
export type View = { kind: 'city' } | { kind: 'zone'; dept: DeptId } | { kind: 'decor'; dept: DeptId } | { kind: 'meeting' } | { kind: 'hq' } | { kind: 'thanks' } | { kind: 'observer' } | { kind: 'lookout' } | { kind: 'mail'; box: 'letter' | 'report' };
const SESSION = 'ddpcity.session';

/** In the published artifact every device shares one database; elsewhere (local preview/tests) data stays in this browser. */
async function pickStore(): Promise<DataStore> {
  const w = window as any;
  // Full release: own server (Supabase). Set VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY at build time.
  const env = (import.meta as any).env ?? {};
  if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY && !new URLSearchParams(location.search).has('local')) {
    const { SupabaseDb } = await import('../data/supabaseDb');
    const st = new SharedStore(new SupabaseDb(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY), { initial: () => emptyState() });
    st.onError = text => window.dispatchEvent(new CustomEvent('ddp:toast', { detail: { text } }));
    if (isPreview()) st.setReadonly();
    return st;
  }
  for (let i = 0; i < 15 && !w.claude?.use; i++) await new Promise(r => setTimeout(r, 100));
  if (!w.claude?.use || new URLSearchParams(location.search).has('local')) return new LocalStore();
  const within = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<null>(r => setTimeout(() => r(null), ms))]);
  const db = await within(w.claude.use('db'), 12_000).catch(() => null);
  if (!db) { const ls = new LocalStore(); (ls as any).offline = true; return ls; }
  const st = new SharedStore(db as any);
  st.onError = text => window.dispatchEvent(new CustomEvent('ddp:toast', { detail: { text } }));
  w.claude.use('user').then((u: any) => u?.can?.('data.write')).then((can: unknown) => { if (can === false) st.setReadonly(); }).catch(() => {});
  return st;
}

/** Maintenance switch (Dew 2026-12-15): while true the live game opens no data connection at all. Local preview (?local) still works. */
export const MAINTENANCE = false;
const inMaintenance = () => MAINTENANCE && !new URLSearchParams(location.search).has('local') && !isPreview();
/** ?preview during maintenance: Dew checks the restored city read-only before it reopens (nothing can be written). */
const isPreview = () => MAINTENANCE && new URLSearchParams(location.search).has('preview');

export function App() {
  if (inMaintenance() && new URLSearchParams(location.search).has('lab')) return <Lab />;
  if (inMaintenance()) return <div className="screen center"><div className="card sync-card">
    <h2>🛠️ ปิดปรับปรุงชั่วคราว</h2>
    <p>HAVI Solution DDP City กำลังตรวจสอบและแก้ไขระบบข้อมูลอย่างละเอียด</p>
    <p>ข้อมูลทุกอย่างถูกเก็บไว้ปลอดภัย ระหว่างนี้ยังเข้าเกมไม่ได้ เปิดให้เล่นอีกครั้งเมื่อ Manager ประกาศ ขอบคุณที่รอครับ 🙏</p>
  </div></div>;
  return <AppInner />;
}
function AppInner() {
  const [store, setStore] = useState<DataStore | null>(null);
  useEffect(() => { pickStore().then(setStore); }, []);
  useEffect(() => { if (store) (window as any).__ddp = store; }, [store]);
  if (!store) return <div className="screen center"><div className="card sync-card"><h2>🏙️ HAVI Solution DDP City</h2><p>กำลังเชื่อมต่อข้อมูลเมือง…</p></div></div>;
  return <StoreCtx.Provider value={store}><Gate /></StoreCtx.Provider>;
}

/** Wait for the shared city to load so every device starts from the same data. */
function Gate() {
  const store = useStore();
  const status = useSyncExternalStore(cb => store.subscribe(cb), () => `${store.ready ? 1 : 0}${store.status ?? ''}`);
  if (store.ready === false) return (
    <div className="screen center"><div className="card sync-card">
      <h2>🏙️ กำลังโหลดเมืองกลาง…</h2>
      <p>{status.endsWith('slow') ? 'เชื่อมต่อช้า กำลังลองต่อให้อัตโนมัติ (ตรวจอินเทอร์เน็ตหรือการล็อกอิน Claude)' : status.endsWith('error') ? 'เชื่อมต่อฐานข้อมูลไม่ได้ ปิดแล้วเปิดหน้านี้ใหม่อีกครั้ง' : 'ทุกเครื่องจะเห็นข้อมูลชุดเดียวกัน'}</p>
    </div></div>
  );
  return <><SyncBanner /><Root /></>;
}
function SyncBanner() {
  const store = useStore() as DataStore & { offline?: boolean; pendingCount?: number; mode?: string };
  useSyncExternalStore(cb => store.subscribe(cb), () => `${store.status ?? ''}${store.offline ? 1 : 0}${store.pendingCount ?? 0}`);
  // v0.24.1: shared city: say plainly when this device's actions are waiting for the network (they are kept and re-sent)
  if (store.mode === 'shared' && store.offline) return <div className="sync-banner">📶 เน็ตหลุด: เก็บไว้ในเครื่อง {store.pendingCount ?? 0} รายการ กำลังส่งให้อัตโนมัติ (ไม่ต้องกดซ้ำ)</div>;
  if (store.offline) return <div className="sync-banner">⚠️ โหมดออฟไลน์: ยังไม่ได้ล็อกอิน Claude ข้อมูลอยู่ในเครื่องนี้เท่านั้น</div>;
  if (store.status === 'readonly') return <div className="sync-banner">👀 ดูได้อย่างเดียว: ขอให้ Manager แชร์แบบแก้ไขได้ เพื่อบันทึก LM</div>;
  return null;
}

function Root() {
  const s = useGame();
  const store = useStore();
  const [me, setMe] = useState<string | null>(() => session.getItem(SESSION));
  const [view, setView] = useState<View>({ kind: 'city' });
  const login = (id: string | null) => { if (!id && me) store.dispatch({ type: 'goOffline', userId: me, at: new Date().toISOString() }); id ? session.setItem(SESSION, id) : session.removeItem(SESSION); setMe(id); setView({ kind: 'city' }); };
  const user = me ? userById(s, me) : undefined;
  if (!user) return <AuthScreen onLogin={login} />;
  if (user.status === 'resigned') return (
    <div className="screen center"><div className="card">
      <h2>✈️ ขอบคุณที่ร่วมเดินทางกับ HAVI Solution</h2>
      <p>บัญชีของ <b>{user.gameName}</b> ปิดแล้ว ชื่อของคุณอยู่บนบอร์ดที่ Thank-you Station ขอให้ก้าวต่อไปอย่างสดใส 🚀</p>
      <button className="ghost" onClick={() => login(null)}>ออกจากระบบ</button>
    </div></div>
  );
  if (user.status === 'pending') return (
    <div className="screen center"><div className="card">
      <h2>รอ Manager อนุมัติ ⏳</h2>
      <p>สวัสดี <b>{user.gameName}</b> บัญชีของคุณสมัครเข้าแผนกเรียบร้อยแล้ว เมื่อ Manager กดอนุมัติ คุณจะเข้าเมืองได้ทันที</p>
      <button className="ghost" onClick={() => login(null)}>ออกจากระบบ</button>
    </div></div>
  );
  if (user.role === 'player' && !user.activeLmIds.length) return <SetupScreen user={user} />;
  return (
    <div className="game">
      <Suspense fallback={<div className="scene-loading">กำลังสร้างเมือง… 🏗️</div>}>
        <CityScene view={view} onView={setView} me={user.id} />
      </Suspense>
      <Hud user={user} view={view} onView={setView} onLogout={() => login(null)} />
    </div>
  );
}
