import { local } from './safeStorage';
import { Action, applyAction, GameState } from '../game/economy';
import { seedState } from './seed';
import { emptyState } from '../game/economy';
const start = (now: Date) => (new URLSearchParams(location.search).has('fresh') ? emptyState() : seedState(now));
import type { DataStore } from './store';

const KEY = 'ddpcity.v9';
export class LocalStore implements DataStore {
  readonly mode = 'local' as const;
  ready = true;
  private state: GameState;
  private subs = new Set<() => void>();
  private ch: BroadcastChannel | null = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('ddpcity') : null;
  constructor() {
    const raw = local.getItem(KEY);
    this.state = raw ? JSON.parse(raw) : start(new Date());
    if (!raw) this.save();
    this.ch?.addEventListener('message', () => { this.state = JSON.parse(local.getItem(KEY)!); this.emit(); });
    window.addEventListener('storage', e => { if (e.key === KEY && e.newValue) { this.state = JSON.parse(e.newValue); this.emit(); } });
  }
  getState() { return this.state; }
  dispatch(a: Action) {
    // re-read latest to avoid overwriting another tab's write
    const raw = local.getItem(KEY); if (raw) this.state = JSON.parse(raw);
    const r = applyAction(this.state, a);
    if (r.error) return r.error;
    this.state = r.state; this.save(); this.ch?.postMessage('changed'); this.emit();
    return undefined;
  }
  subscribe(fn: () => void) { this.subs.add(fn); return () => { this.subs.delete(fn); }; }
  reset() { this.state = start(new Date()); this.save(); this.ch?.postMessage('changed'); this.emit(); }
  private save() { local.setItem(KEY, JSON.stringify(this.state)); }
  private emit() { this.subs.forEach(f => f()); }
}
