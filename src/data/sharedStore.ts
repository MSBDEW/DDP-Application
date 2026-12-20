import { Action, applyAction, GameState } from '../game/economy';
import { seedState } from './seed';
import { local } from './safeStorage';
import type { DataStore } from './store';
import { BUILD } from '../version';

/** Minimal shape of the artifact `db` capability that this store uses (also implemented by the test fake). */
export type Snap = { id: string; exists: boolean; data(): any; metadata: { fromCache: boolean; hasPendingWrites: boolean } };
export type QSnap = { docs: Snap[]; metadata: { fromCache: boolean; hasPendingWrites: boolean } };
export interface DocRef { get(): Promise<Snap>; set(d: any): Promise<void>; delete(): Promise<void>; acquire(o: { holder: string; ttlMs?: number }): Promise<{ acquired: boolean }> }
export interface ColRef { doc(id: string): DocRef; onSnapshot(next: (q: QSnap) => void, err?: (e: { code: string }) => void): () => void }
export interface Db { doc(path: string): DocRef; collection(path: string): ColRef; /** reload everything now (optional) */ resync?(): void }

export type SyncStatus = 'loading' | 'live' | 'slow' | 'readonly' | 'error' | 'outdated';
type Act = { id: string; a: Action; ts: number };

const CHUNK = 60_000;          // characters per snapshot part (Thai text ≤ 3 bytes/char → < 256 KiB)
const COMPACT_AGE = 2 * 3600_000; // fold actions older than 2 h into the snapshot
const COMPACT_MIN = 150;       // …once at least this many have piled up
const CACHE = 'ddpcity.shared.cache';
const OUTBOX = 'ddpcity.shared.outbox'; // v0.24.1: actions not yet confirmed by the server survive a refresh / closed tab
const OUTBOX_MAX_AGE = 3 * 86400_000;
const RETRY = [1_000, 2_000, 4_000, 8_000, 15_000, 30_000];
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
  /** v0.24.1: true while some of this device's actions are waiting for the network */
  offline = false;
  private retryTimer: any = null;
  private retryN = 0;
  private sending = new Set<string>();
  onError?: (msg: string) => void;

  constructor(private db: Db, private opts: { compact?: boolean; now?: () => number; initial?: (now: Date) => GameState } = {}) {
    const cached = local.getItem(CACHE);
    this.state = cached ? safeParse(cached) ?? this.initial(new Date()) : this.initial(new Date());
    const slow = setTimeout(() => { if (this.status === 'loading') { this.status = 'slow'; this.emit(); } }, 10_000);
    this.unsubs.push(db.collection('snap').onSnapshot(q => { this.onSnap(q); if (!q.metadata.fromCache) clearTimeout(slow); }, () => { clearTimeout(slow); this.status = 'error'; this.emit(); }));
    this.unsubs.push(db.collection('acts').onSnapshot(q => this.onActs(q), () => { this.status = 'error'; this.emit(); }));
    // v0.24.1: actions saved on this device but never confirmed (network dropped, tab closed) are shown and re-sent
    for (const act of this.loadOutbox()) this.pending.set(act.id, act);
    if (this.pending.size) { this.offline = true; this.scheduleRetry(0); }
    if (typeof window !== 'undefined' && window.addEventListener) { const go = () => this.flush(); window.addEventListener('online', go); this.unsubs.push(() => window.removeEventListener('online', go)); }
    if (opts.compact !== false) { const t = setInterval(() => this.compact(), 5 * 60_000); this.unsubs.push(() => clearInterval(t)); setTimeout(() => this.compact(), 20_000); }
  }
  private now() { return this.opts.now ? this.opts.now() : Date.now(); }
  get ready() { return !!this.base && this.actsLoaded; }
  getState() { return this.state; }
  subscribe(fn: () => void) { this.subs.add(fn); return () => { this.subs.delete(fn); }; }
  close() { this.unsubs.forEach(u => u()); clearTimeout(this.retryTimer); }
  /** Number of this device's actions not yet confirmed by the server. */
  get pendingCount() { return this.pending.size; }

  private onSnap(q: QSnap) {
    const head = q.docs.find(d => d.id === 'head' && d.exists)?.data();
    if (!head) { if (!q.metadata.fromCache) this.initEmpty(); return; }
    // v0.26: a newer version is live: this tab must refresh before it may write anything
    if (Number(head.minBuild ?? 0) > BUILD) { if (this.status !== 'outdated') { this.status = 'outdated'; this.emit(); } }
    this.minBuild = Math.max(this.minBuild, Number(head.minBuild ?? 0));
    if (head.ver === this.baseVer) return;
    this.partIds = q.docs.filter(d => d.id !== 'head' && d.exists).map(d => d.id);
    const parts = q.docs.filter(d => d.id !== 'head' && d.exists && d.data()?.ver === head.ver).map(d => d.data());
    if (parts.length < head.parts) return; // still being written — the next delivery completes it
    const json = parts.sort((x: any, y: any) => x.i - y.i).map((p: any) => p.s).join('');
    const st = safeParse(json); if (!st) return;
    this.base = st; this.baseVer = head.ver; this.upto = head.upto; this.folded = Array.isArray(head.folded) ? new Set(head.folded) : null;
    this.refold(true);
  }
  private onActs(q: QSnap) {
    const next = new Map<string, Act>();
    for (const d of q.docs) { if (!d.exists) continue; const v = d.data(); if (v?.a) next.set(d.id, { id: d.id, a: v.a, ts: v.ts ?? 0 }); }
    // v0.24.1: an action deleted by compaction before this device received the new snapshot stays applied until that
    // snapshot arrives; otherwise the city would briefly "lose" it (looks like data loss while playing)
    let missing = false;
    for (const [id, x] of this.acts) if (!next.has(id) && this.base && this.unfolded(id)) { next.set(id, x); missing = true; }
    if (missing && this.now() - this.lastResync > 3_000) { this.lastResync = this.now(); setTimeout(() => this.db.resync?.(), 0); }
    this.acts = next; if (!q.metadata.fromCache) this.actsLoaded = true;
    let confirmed = false;
    for (const id of next.keys()) if (this.pending.delete(id)) confirmed = true;
    if (confirmed) { this.saveOutbox(); if (!this.pending.size) { this.offline = false; this.retryN = 0; } }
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
    if (this.ready && this.status !== 'readonly' && this.status !== 'outdated') this.status = 'live';
    local.setItem(CACHE, JSON.stringify(this.state));
    this.emit();
  }
  private unfolded(id: string) { return id > this.upto || (!!this.folded && !this.folded.has(id)); }
  dispatch(a: Action) {
    if (this.status === 'readonly') return 'บัญชีนี้ดูได้อย่างเดียว (ขอสิทธิ์แก้ไขจาก Manager)';
    if (this.status === 'outdated') return 'มีเกมเวอร์ชันใหม่ กรุณารีเฟรชหน้าเว็บก่อนเล่นต่อ';
    if (!this.ready) return 'กำลังโหลดข้อมูลเมือง ลองใหม่อีกครั้งนะ';
    let r; try { r = applyAction(this.state, a); } catch { return 'ข้อมูลไม่ถูกต้อง'; } if (r.error) return r.error;
    // v0.21.1: never write an id below the snapshot point, even if this device's clock is behind
    const ts = Math.max(this.now(), this.lastTs + 1, (Number(this.upto.slice(0, 14)) || 0) + 1); this.lastTs = ts;
    // v0.32.0: an anonymous letter must not carry this tab's client id (it would link it to the sender's other actions)
    const anon = a.type === 'sendLetter';
    const id = anon ? `${pad(ts)}-${Math.random().toString(36).slice(2, 8)}-0000` : `${pad(ts)}-${this.client}-${String(this.seq++).padStart(4, '0')}`;
    const act: Act = { id, a: clone(a), ts };
    this.pending.set(id, act); this.saveOutbox(); this.refold(false);
    this.send(act);
    return undefined;
  }
  /** Writes one action. The id is fixed, so re-sending the same action can never apply it twice. */
  private send(act: Act) {
    if (this.sending.has(act.id)) return; this.sending.add(act.id);
    this.db.collection('acts').doc(act.id).set({ a: act.a, ts: act.ts }).then(() => {
      this.sending.delete(act.id);
    }).catch((e: any) => {
      this.sending.delete(act.id);
      if (e?.code === 'invalid_argument') {
        this.pending.delete(act.id); this.dropped.add(act.id); this.saveOutbox(); this.refold(true);
        this.status = 'readonly'; this.emit(); this.onError?.('บันทึกไม่ได้: บัญชีนี้ยังไม่มีสิทธิ์แก้ไขข้อมูล (ให้ Manager แชร์แบบแก้ไขได้)');
        return;
      }
      // v0.24.1: network problem: keep the action (on screen and on this device) and send it again automatically
      if (!this.offline) { this.offline = true; this.emit(); this.onError?.('เน็ตหลุด: เก็บข้อมูลไว้ในเครื่องแล้ว จะส่งให้อัตโนมัติเมื่อเน็ตกลับมา ไม่ต้องกดซ้ำ'); }
      this.scheduleRetry();
    });
  }
  private scheduleRetry(ms?: number) {
    clearTimeout(this.retryTimer);
    const wait = ms ?? RETRY[Math.min(this.retryN++, RETRY.length - 1)];
    this.retryTimer = setTimeout(() => this.flush(), wait);
  }
  /** Re-send every unconfirmed action (oldest first). */
  flush() {
    if (this.status === 'readonly' || this.status === 'outdated') return;
    const list = [...this.pending.values()].sort((x, y) => (x.id < y.id ? -1 : 1));
    if (!list.length) { this.offline = false; this.emit(); return; }
    for (const act of list) this.send(act);
    this.db.resync?.();
    this.scheduleRetry(); // if they land, onActs confirms them and this retry finds nothing to do
  }
  private loadOutbox(): Act[] {
    try {
      const raw = JSON.parse(local.getItem(OUTBOX) ?? '[]');
      const cut = this.now() - OUTBOX_MAX_AGE;
      return Array.isArray(raw) ? raw.filter((x: any) => x && typeof x.id === 'string' && x.a && x.ts > cut) : [];
    } catch { return []; }
  }
  /** Several tabs on one device share the outbox: keep their entries, drop only what the server already has. */
  private saveOutbox() {
    const all = new Map<string, Act>();
    for (const x of this.loadOutbox()) if (!this.acts.has(x.id) && !this.dropped.has(x.id) && (!this.base || this.unfolded(x.id))) all.set(x.id, x);
    this.pending.forEach((v, k) => all.set(k, v));
    if (all.size) local.setItem(OUTBOX, JSON.stringify([...all.values()])); else local.removeItem(OUTBOX);
  }
  private dropped = new Set<string>();
  private lastResync = 0;
  /** Manager: start over from the demo city for everyone. */
  /** Start state: demo seed for previews, an empty city for the real release (first sign-up becomes Manager). */
  private initial(now: Date) { return (this.opts.initial ?? seedState)(now); }
  reset() { this.writeBase(this.initial(new Date(this.now())), this.maxId()).catch(() => this.onError?.('รีเซ็ตไม่สำเร็จ ลองใหม่อีกครั้ง')); }
  setReadonly() { this.status = 'readonly'; this.emit(); }

  private maxId() { const ids = [...this.acts.keys(), ...this.pending.keys()].sort(); return ids.length ? ids[ids.length - 1] : this.upto; }
  /** v0.26: parts go to their own paths (snap/x-<ver>-<i>) so a snapshot never overwrites the live one's parts;
   *  the head names the snapshot it replaces (`prev`) and the server refuses it unless that is still the live one. */
  private async writeBase(st: GameState, upto: string, folded?: string[], prev: string | null = this.baseVer || null) {
    // prev is fixed before the first await: a snapshot arriving meanwhile must not make a stale write look current
    const json = JSON.stringify(st); const ver = `${pad(this.now())}-${this.client}`;
    const n = Math.max(1, Math.ceil(json.length / CHUNK));
    for (let i = 0; i < n; i++) await this.db.doc(`snap/x-${ver}-${i}`).set({ ver, i, s: json.slice(i * CHUNK, (i + 1) * CHUNK) });
    try {
      await this.db.doc('snap/head').set({ ver, upto, parts: n, at: new Date(this.now()).toISOString(), prev, minBuild: Math.max(BUILD, this.minBuild), ...(folded ? { folded } : {}) });
    } catch (e) {
      for (let i = 0; i < n; i++) await this.db.doc(`snap/x-${ver}-${i}`).delete().catch(() => {}); // refused: remove our orphan parts
      throw e;
    }
    for (const id of this.partIds) if (!id.startsWith(`x-${ver}-`)) await this.db.doc(`snap/${id}`).delete().catch(() => {}); // old snapshot's parts
  }
  private partIds: string[] = [];
  private minBuild = 0;
  private initing = false;
  private async initEmpty() {
    if (this.initing) return; this.initing = true;
    try {
      const lock = await this.db.doc('meta/lock').acquire({ holder: this.client, ttlMs: 30_000 });
      if (!lock.acquired) return;
      if ((await this.db.doc('snap/head').get()).exists) return;
      await this.writeBase(this.initial(new Date(this.now())), '0', undefined, null);
    } catch (e: any) { if (e?.code === 'invalid_argument') this.setReadonly(); }
    finally { this.initing = false; }
  }
  /** Fold actions older than COMPACT_AGE into a new snapshot, then delete them. */
  async compact(force = false) {
    if (!this.ready || this.status === 'readonly' || this.status === 'outdated' || !this.base) return;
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
    try { await this.writeBase(st, newUpto, folded, h.ver); } catch { return; } // v0.26: server refused (not the live snapshot): delete nothing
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
