import { beforeEach, describe, expect, it } from 'vitest';
import { local } from './safeStorage';
import { FakeDb } from './fakeDb';
import { SharedStore } from './sharedStore';
import { coinsOf } from '../game/economy';

const tick = () => new Promise(r => setTimeout(r, 0));
async function settle(n = 6) { for (let i = 0; i < n; i++) await tick(); }
const strip = (s: any) => JSON.stringify(s);

describe('SharedStore (one city for every device)', () => {
  beforeEach(() => { local.removeItem('ddpcity.shared.outbox'); local.removeItem('ddpcity.shared.cache'); });
  it('seeds an empty database once and both devices load the same city', async () => {
    const db = new FakeDb();
    const pc = new SharedStore(db, { compact: false }); const phone = new SharedStore(db, { compact: false });
    await settle(10);
    expect(pc.ready && phone.ready).toBe(true);
    expect(strip(pc.getState())).toBe(strip(phone.getState()));
    expect([...db.docs.keys()].filter(k => k === 'snap/head').length).toBe(1);
  });
  it('a change on the phone appears on the PC with identical state', async () => {
    const db = new FakeDb();
    const pc = new SharedStore(db, { compact: false }); const phone = new SharedStore(db, { compact: false });
    await settle(10);
    expect(phone.dispatch({ type: 'setActuals', by: 'dew', profit: 12_345_678 })).toBeUndefined();
    expect(phone.dispatch({ type: 'postNotice', by: 'dew', notice: { id: 'n-x', title: 'ทดสอบ', text: 'ข้อความ', at: new Date().toISOString() } })).toBeUndefined();
    await settle();
    expect(pc.getState().profitActual).toBe(12_345_678);
    expect(strip(pc.getState())).toBe(strip(phone.getState()));
  });
  it('simultaneous changes from two devices are both kept, in the same order everywhere', async () => {
    const db = new FakeDb();
    const a = new SharedStore(db, { compact: false }); const b = new SharedStore(db, { compact: false });
    await settle(10);
    const at = new Date().toISOString();
    a.dispatch({ type: 'logLm', userId: 'oat', lmId: 'inv-1', at });
    b.dispatch({ type: 'logLm', userId: 'pim', lmId: 'inv-1', at });
    await settle();
    expect(strip(a.getState())).toBe(strip(b.getState()));
    expect(coinsOf(a.getState(), 'oat')).toBe(coinsOf(b.getState(), 'oat'));
    const c = new SharedStore(db, { compact: false }); await settle(10);
    expect(strip(c.getState())).toBe(strip(a.getState()));
  });
  it('compaction folds old actions into the snapshot without changing anything', async () => {
    const db = new FakeDb(); let t = Date.now();
    const a = new SharedStore(db, { compact: false, now: () => t }); const b = new SharedStore(db, { compact: false, now: () => t });
    await settle(10);
    for (let i = 0; i < 5; i++) a.dispatch({ type: 'setActuals', by: 'dew', profit: 1000 + i });
    await settle(); const before = strip(b.getState());
    t += 10; await a.compact(true); await settle(10);
    expect([...db.docs.keys()].some(k => k.startsWith('acts/'))).toBe(false);
    expect(strip(b.getState())).toBe(before);
    const late = new SharedStore(db, { compact: false }); await settle(10);
    expect(strip(late.getState())).toBe(before);
  });
  it('v0.21.1: a device with a stale snapshot cannot compact (it would erase newer actions)', async () => {
    const db = new FakeDb(); let t = Date.now();
    const a = new SharedStore(db, { compact: false, now: () => t }); const b = new SharedStore(db, { compact: false, now: () => t });
    await settle(10);
    const stale = { base: (b as any).base, baseVer: (b as any).baseVer, upto: (b as any).upto };
    a.dispatch({ type: 'setActuals', by: 'dew', profit: 1 }); await settle();
    t += 10; await a.compact(true); await settle(10);          // snapshot #2
    a.dispatch({ type: 'setActuals', by: 'dew', profit: 2 }); await settle();
    const head = () => JSON.stringify((db as any).docs.get('snap/head'));
    const before = head();
    Object.assign(b as any, stale); (db as any).leases.clear(); // b missed snapshot #2 (phone asleep)
    t += 10; await b.compact(true); await settle(10);
    expect(head()).toBe(before);                               // refused: snapshot untouched
    expect([...(db as any).docs.keys()].some((k: string) => k.startsWith('acts/'))).toBe(true); // newer action kept
    (db as any).leases.clear(); t += 10; await a.compact(true); await settle(10); // an up-to-date device compacts normally
    expect(head()).not.toBe(before);
  });
  it('v0.21.1: an action that lands below the snapshot point (late or slow clock) is still applied', async () => {
    const db = new FakeDb(); let t = Date.now();
    const a = new SharedStore(db, { compact: false, now: () => t }); await settle(10);
    a.dispatch({ type: 'setActuals', by: 'dew', profit: 1 }); await settle();
    t += 10; await a.compact(true); await settle(10);
    const upto = (a as any).upto as string;
    const lateId = String(Number(upto.slice(0, 14)) - 5).padStart(14, '0') + '-zzzzzz-0000';
    await db.collection('acts').doc(lateId).set({ a: { type: 'setActuals', by: 'dew', profit: 777 }, ts: t - 5 }); await settle(10);
    expect(a.getState().profitActual).toBe(777);
    const slow = new SharedStore(db, { compact: false, now: () => t - 3600_000 }); await settle(10);
    slow.dispatch({ type: 'setActuals', by: 'dew', profit: 888 }); await settle(10);
    expect(a.getState().profitActual).toBe(888);
  });
  it('v0.21.1: compaction keeps a recovery copy of every folded action', async () => {
    const db = new FakeDb(); let t = Date.now();
    const a = new SharedStore(db, { compact: false, now: () => t }); await settle(10);
    a.dispatch({ type: 'setActuals', by: 'dew', profit: 5 }); await settle();
    t += 10; await a.compact(true); await settle(10);
    expect([...db.docs.keys()].some(k => k.startsWith('meta/arch-'))).toBe(true);
  });
  it('a viewer without write access gets a clear message and the city is unchanged', async () => {
    const db = new FakeDb(); const a = new SharedStore(db, { compact: false }); await settle(10);
    db.denyWrites = true; let msg = '';
    a.onError = m => { msg = m; };
    const before = a.getState().profitActual;
    a.dispatch({ type: 'setActuals', by: 'dew', profit: 1 }); await settle();
    expect(a.getState().profitActual).toBe(before);
    expect(a.status).toBe('readonly'); expect(msg).toContain('สิทธิ์');
  });
  it('manager reset starts everyone from the demo city again', async () => {
    const db = new FakeDb(); const a = new SharedStore(db, { compact: false }); const b = new SharedStore(db, { compact: false }); await settle(10);
    const orig = a.getState().profitActual;
    a.dispatch({ type: 'setActuals', by: 'dew', profit: 5 }); await settle();
    a.reset(); await settle(12);
    expect(b.getState().profitActual).toBe(orig);
    expect(strip(a.getState())).toBe(strip(b.getState()));
  });

  it('v0.24.1: a click during a network drop stays on screen, is kept on the device and reaches everyone when the network is back', async () => {
    const db = new FakeDb();
    const a = new SharedStore(db, { compact: false }); const b = new SharedStore(db, { compact: false }); await settle(10);
    let msg = ''; a.onError = m => { msg = m; };
    db.network = false;
    expect(a.dispatch({ type: 'setActuals', by: 'dew', profit: 4242 })).toBeUndefined(); await settle();
    expect(a.getState().profitActual).toBe(4242);          // still shown on this device
    expect(a.offline).toBe(true); expect(a.pendingCount).toBe(1); expect(msg).toContain('อัตโนมัติ');
    expect(local.getItem('ddpcity.shared.outbox')).toContain('4242'); // survives a refresh
    db.network = true; a.flush(); await settle(10);
    expect(b.getState().profitActual).toBe(4242);
    expect(a.offline).toBe(false); expect(a.pendingCount).toBe(0);
    expect(local.getItem('ddpcity.shared.outbox')).toBeNull();
    expect([...db.docs.keys()].filter(k => k.startsWith('acts/')).length).toBe(1); // sent once, never doubled
    a.close(); b.close();
  });
  it('v0.24.1: an action saved on the device but never sent (tab closed while offline) is sent on the next visit', async () => {
    const db = new FakeDb();
    const a = new SharedStore(db, { compact: false }); await settle(10);
    db.network = false; a.dispatch({ type: 'setActuals', by: 'dew', profit: 5151 }); await settle(); a.close();
    db.network = true;
    const again = new SharedStore(db, { compact: false }); await settle(12);
    expect(again.getState().profitActual).toBe(5151);
    const other = new SharedStore(db, { compact: false }); await settle(10);
    expect(other.getState().profitActual).toBe(5151);
    again.close(); other.close();
  });
  it('v0.24.1: when compaction deletes actions before the new snapshot arrives, nothing disappears from the screen', async () => {
    const db = new FakeDb(); let t = Date.now();
    const a = new SharedStore(db, { compact: false, now: () => t }); const b = new SharedStore(db, { compact: false, now: () => t }); await settle(10);
    for (let i = 0; i < 3; i++) a.dispatch({ type: 'setActuals', by: 'dew', profit: 700 + i }); await settle();
    const before = strip(b.getState());
    db.mute.add('snap');                                    // the snapshot's live message is missed
    t += 10; await a.compact(true); await settle(10);
    expect([...db.docs.keys()].some(k => k.startsWith('acts/'))).toBe(false);
    expect(strip(b.getState())).toBe(before);               // no rollback while waiting
    expect(b.getState().profitActual).toBe(702);
    expect(db.resyncs).toBeGreaterThan(0);                  // and it asked for a reload
    db.mute.clear(); db.resync(); await settle(10);
    expect(strip(b.getState())).toBe(before);
    const late = new SharedStore(db, { compact: false }); await settle(10);
    expect(strip(late.getState())).toBe(before);
  });
});
