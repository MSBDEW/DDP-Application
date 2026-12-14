import { Action, applyAction, GameState } from '../game/economy';
import { seedState } from './seed';
import { local } from './safeStorage';
import type { DataStore } from './store';

/** Minimal shape of the artifact `db` capability that this store uses (also implemented by the test fake). */
export type Snap = { id: string; exists: boolean; data(): any; metadata: { fromCache: boolean; hasPendingWrites: boolean } };
export type QSnap = { docs: Snap[]; metadata: { fromCache: boolean; hasPendingWrites: boolean } };
export interface DocRef { get(): Promise<Snap>; set(d: any): Promise<void>; delete(): Promise<void>; acquire(o: { holder: string; ttlMs?: number }): Promise<{ acquired: boolean }> }
export interface ColRef { doc(id: string): DocRef; onSnapshot(next: (q: QSnap) => void, err?: (e: { code: string }) => void): () => void }
export interface Db { doc(path: string): DocRef; collection(path: string): ColRef }

export type SyncStatus = 'loading' | 'live' | 'slow' | 'readonly' | 'error';
type Act = { id: string; a: Action; ts: number };

const CHUNK = 60_000;          // characters per snapshot part (Thai text ≤ 3 bytes/char → < 256 KiB)
const COMPACT_AGE = 2 * 3600_000; // fold actions older than 2 h into the snapshot
const COMPACT_MIN = 150;       // …once at least this many have piled up
const CACHE = 'ddpcity.shared.cache';
const pad = (n: number) => String(n).padStart(14, '0');

/**
 * One city for everyone: every change is an action document in `acts`; every device replays
 * snapshot + actions in id order through the same pure reducer, so phone and PC show identical data.
 * Old actions are folded into a chunked snapshot (`snap/head` + `snap/p<i>`).
 */
export class SharedStore implements DataStore {
  private base: GameState | null = null;
  private baseVer = '';
  private upto = '0';
  /** v0.21.1: act ids the current snapshot already contains. An act at or below `upto` that is NOT listed arrived late
   *  (written while another device compacted) and is applied on top instead of being silently dropped. */
  private folded: Set<string> | null = null;
  private acts = new Map<string, Act>();
  private pending = new Map<string, Act>();
  private applied: string[] = [];
  private state: GameState;
  private subs = new Set<() => void>();
  private client = Math.random().toString(36).slice(2, 8);
  private seq = 0;
  private lastTs = 0;
  private actsLoaded = false;
  private unsubs: (() => void)[] = [];
  readonly mode = 'shared' as const;
  status: SyncStatus = 'loading';
  onError?: (msg: string) => void;

  constructor(private db: Db, private opts: { compact?: boolean; now?: () => number; initial?: (now: Date) => GameState } = {}) {
    const cached = local.getItem(CACHE);
    this.state = cached ? safeParse(cached) ?? this.initial(new Date()) : this.initial(new Date());
    const slow = setTimeout(() => { if (this.status === 'loading') { this.status = 'slow'; this.emit(); } }, 10_000);
    this.unsubs.push(db.collection('snap').onSnapshot(q => { this.onSnap(q); if (!q.metadata.fromCache) clearTimeout(slow); }, () => { clearTimeout(slow); this.status = 'error'; this.emit(); }));
    this.unsubs.push(db.collection('acts').onSnapshot(q => this.onActs(q), () => { this.status = 'error'; this.emit(); }));
    if (opts.compact !== false) { const t = setInterval(() => this.compact(), 5 * 60_000); this.unsubs.push(() => clearInterval(t)); setTimeout(() => this.compact(), 20_000); }
  }
  private now() { return this.opts.now ? this.opts.now() : Date.now(); }
  get ready() { return !!this.base && this.actsLoaded; }
  getState() { return this.state; }
  subscribe(fn: () => void) { this.subs.add(fn); return () => { this.subs.delete(fn); }; }
  close() { this.unsubs.forEach(u => u()); }

  private onSnap(q: QSnap) {
    const head = q.docs.find(d => d.id === 'head' && d.exists)?.data();
    if (!head) { if (!q.metadata.fromCache) this.initEmpty(); return; }
    if (head.ver === this.baseVer) return;
    const parts = q.docs.filter(d => d.id.startsWith('p') && d.exists && d.data()?.ver === head.ver).map(d => d.data());
    if (parts.length < head.parts) return; // still being written — the next delivery completes it
    const json = parts.sort((x: any, y: any) => x.i - y.i).map((p: any) => p.s).join('');
    const st = safeParse(json); if (!st) return;
    this.base = st; this.baseVer = head.ver; this.upto = head.upto; this.folded = Array.isArray(head.folded) ? new Set(head.folded) : null;
    this.refold(true);
  }
  private onActs(q: QSnap) {
    const next = new Map<string, Act>();
    for (const d of q.docs) { if (!d.exists) continue; const v = d.data(); if (v?.a) next.set(d.id, { id: d.id, a: v.a, ts: v.ts ?? 0 }); }
    this.acts = next; if (!q.metadata.fromCache) this.actsLoaded = true;
    for (const id of next.keys()) this.pending.delete(id);
    for (const id of next.keys()) { const t = Number(id.slice(0, 14)); if (t > this.lastTs) this.lastTs = t; }
    this.refold(false);
  }
  /** Replays base + actions; only applies the tail when earlier actions are unchanged. */
  private refold(force: boolean) {
    if (!this.base) return;
    const all = new Map(this.acts); this.pending.forEach((v, k) => all.set(k, v));
    const ids = [...all.keys()].filter(id => this.unfolded(id)).sort();
    const prefixOk = !force && this.applied.length <= ids.length && this.applied.every((id, i) => ids[i] === id);
    let st = prefixOk ? this.state : this.base; const start = prefixOk ? this.applied.length : 0;
    for (let i = start; i < ids.length; i++) st = safeApply(st, all.get(ids[i])!.a);
    if (st !== this.state || !prefixOk) { this.state = st; }
    this.applied = ids;
    if (this.ready && this.status !== 'readonly') this.status = 'live';
    local.setItem(CACHE, JSON.stringify(this.state));
    this.emit();
  }
  private unfolded(id: string) { return id > this.upto || (!!this.folded && !this.folded.has(id)); }
  dispatch(a: Action) {
    if (this.status === 'readonly') return 'บัญชีนี้ดูได้อย่างเดียว (ขอสิทธิ์แก้ไขจาก Manager)';
    if (!this.ready) return 'กำลังโหลดข้อมูลเมือง ลองใหม่อีกครั้งนะ';
    let r; try { r = applyAction(this.state, a); } catch { return 'ข้อมูลไม่ถูกต้อง'; } if (r.error) return r.error;
    // v0.21.1: never write an id below the snapshot point, even if this device's clock is behind
    const ts = Math.max(this.now(), this.lastTs + 1, (Number(this.upto.slice(0, 14)) || 0) + 1); this.lastTs = ts;
    const id = `${pad(ts)}-${this.client}-${String(this.seq++).padStart(4, '0')}`;
    const act: Act = { id, a: clone(a), ts };
    this.pending.set(id, act); this.refold(false);
    this.db.collection('acts').doc(id).set({ a: act.a, ts }).catch((e: any) => {
      this.pending.delete(id); this.refold(true);
      if (e?.code === 'invalid_argument') { this.status = 'readonly'; this.emit(); this.onError?.('บันทึกไม่ได้: บัญชีนี้ยังไม่มีสิทธิ์แก้ไขข้อมูล (ให้ Manager แชร์แบบแก้ไขได้)'); }
      else this.onError?.('บันทึกไม่สำเร็จ (เครือข่าย) ลองใหม่อีกครั้ง');
    });
    return undefined;
  }
  /** Manager: start over from the demo city for everyone. */
  /** Start state: demo seed for previews, an empty city for the real release (first sign-up becomes Manager). */
  private initial(now: Date) { return (this.opts.initial ?? seedState)(now); }
  reset() { void this.writeBase(this.initial(new Date(this.now())), this.maxId()); }
  setReadonly() { this.status = 'readonly'; this.emit(); }

  private maxId() { const ids = [...this.acts.keys(), ...this.pending.keys()].sort(); return ids.length ? ids[ids.length - 1] : this.upto; }
  private async writeBase(st: GameState, upto: string, folded?: string[]) {
    const json = JSON.stringify(st); const ver = `${pad(this.now())}-${this.client}`;
    const n = Math.max(1, Math.ceil(json.length / CHUNK));
    for (let i = 0; i < n; i++) await this.db.doc(`snap/p${i}`).set({ ver, i, s: json.slice(i * CHUNK, (i + 1) * CHUNK) });
    await this.db.doc('snap/head').set({ ver, upto, parts: n, at: new Date(this.now()).toISOString(), ...(folded ? { folded } : {}) });
  }
  private initing = false;
  private async initEmpty() {
    if (this.initing) return; this.initing = true;
    try {
      const lock = await this.db.doc('meta/lock').acquire({ holder: this.client, ttlMs: 30_000 });
      if (!lock.acquired) return;
      if ((await this.db.doc('snap/head').get()).exists) return;
      await this.writeBase(this.initial(new Date(this.now())), '0');
    } catch (e: any) { if (e?.code === 'invalid_argument') this.setReadonly(); }
    finally { this.initing = false; }
  }
  /** Fold actions older than COMPACT_AGE into a new snapshot, then delete them. */
  async compact(force = false) {
    if (!this.ready || this.status === 'readonly' || !this.base) return;
    // v0.21.1: judge "old" by the newest action seen, not only this device's clock (a fast clock folded brand-new actions)
    const ref = this.lastTs ? Math.min(this.now(), this.lastTs) : this.now();
    const cutoff = force ? Infinity : ref - COMPACT_AGE;
    const old = [...this.acts.values()].filter(x => x.ts < cutoff).map(x => x.id).sort();
    if (!old.length || (!force && old.length < COMPACT_MIN)) return;
    const lock = await this.db.doc('meta/lock').acquire({ holder: this.client, ttlMs: 120_000 }).catch(() => ({ acquired: false }));
    if (!lock.acquired) return;
    // v0.21.1: only compact on top of the snapshot that is current in the database. A device that missed a newer snapshot
    // (phone asleep, network blip) used to write its stale snapshot back and erase hours of everyone's actions.
    const head = await this.db.doc('snap/head').get().catch(() => null);
    const h = head?.exists ? head.data() : null;
    if (!h || h.ver !== this.baseVer || h.upto !== this.upto) return;
    const newUpto = old[old.length - 1] > this.upto ? old[old.length - 1] : this.upto;
    let st = this.base;
    for (const id of [...this.acts.keys()].filter(id => this.unfolded(id) && id <= newUpto).sort()) st = safeApply(st, this.acts.get(id)!.a);
    const folded = [...this.acts.keys()].filter(id => id <= newUpto).sort();
    await this.writeBase(st, newUpto, folded);
    await new Promise(r => setTimeout(r, force ? 0 : 3000));
    for (const id of old) {
      const x = this.acts.get(id);
      if (x) await this.db.doc(`meta/arch-${id}`).set({ a: x.a, ts: x.ts }).catch(() => {}); // kept for recovery, never replayed
      await this.db.doc(`acts/${id}`).delete().catch(() => {});
    }
  }
  private emit() { this.subs.forEach(f => f()); }
}
/** A malformed action (bad data from any device) is skipped, never allowed to break the city for everyone. */
function safeApply(st: GameState, a: Action): GameState { try { const r = applyAction(st, clone(a)); return r.error ? st : r.state; } catch { return st; } }
function safeParse(s: string): GameState | null { try { return JSON.parse(s); } catch { return null; } }
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
