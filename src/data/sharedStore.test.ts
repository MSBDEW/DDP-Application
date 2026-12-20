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

describe('v0.26 a tab left open on an old version can never write old data over the city', () => {
  beforeEach(() => { local.removeItem('ddpcity.shared.outbox'); local.removeItem('ddpcity.shared.cache'); });
  it('an old-style snapshot write (legacy part paths, head without prev) is refused and the city is unchanged', async () => {
    const db = new FakeDb(); let t = Date.now();
    const a = new SharedStore(db, { compact: false, now: () => t }); await settle(10);
    a.dispatch({ type: 'setActuals', by: 'dew', profit: 111 }); await settle();
    t += 10; await a.compact(true); await settle(10);
    const head = JSON.stringify(db.docs.get('snap/head'));
    await expect(db.doc('snap/p0').set({ ver: 'old', i: 0, s: '{}' })).rejects.toBeTruthy();
    await expect(db.doc('snap/head').set({ ver: 'old', upto: '9', parts: 1 })).rejects.toBeTruthy();
    a.dispatch({ type: 'setActuals', by: 'dew', profit: 222 }); await settle();
    const id = [...db.docs.keys()].find(k => k.startsWith('acts/'))!;
    await expect(db.doc(id).delete()).rejects.toBeTruthy();     // deleting an action without its archive copy is refused
    expect(JSON.stringify(db.docs.get('snap/head'))).toBe(head);
    const fresh = new SharedStore(db, { compact: false }); await settle(10);
    expect(fresh.getState().profitActual).toBe(222);
  });
  it('a device that missed the newest snapshot is refused by the server even if its own check passes', async () => {
    const db = new FakeDb(); let t = Date.now();
    const a = new SharedStore(db, { compact: false, now: () => t }); const b = new SharedStore(db, { compact: false, now: () => t }); await settle(10);
    a.dispatch({ type: 'setActuals', by: 'dew', profit: 1 }); await settle();
    t += 10; await a.compact(true); await settle(10);
    a.dispatch({ type: 'setActuals', by: 'dew', profit: 2 }); await settle();
    t += 10; await a.compact(true); await settle(10);
    const head = JSON.stringify(db.docs.get('snap/head'));
    (b as any).baseVer = 'stale-ver'; (db as any).leases.clear();   // b thinks an older snapshot is live
    (b as any).writeBase((b as any).base, '99999999999999').catch(() => {}); await settle(10);
    expect(JSON.stringify(db.docs.get('snap/head'))).toBe(head);
    expect([...db.docs.keys()].filter(k => k.startsWith('snap/x-')).every(k => db.docs.get(k).ver === JSON.parse(head).ver)).toBe(true); // no orphan parts
  });
  it('when a newer version has written the city, an older tab stops writing and asks for a refresh', async () => {
    const db = new FakeDb(); let t = Date.now();
    const a = new SharedStore(db, { compact: false, now: () => t }); await settle(10);
    const h = db.docs.get('snap/head'); db.docs.set('snap/head', { ...h, minBuild: 9999 });
    db.resync(); await settle(10);
    expect(a.status).toBe('outdated');
    expect(a.dispatch({ type: 'setActuals', by: 'dew', profit: 5 })).toContain('รีเฟรช');
    expect([...db.docs.keys()].some(k => k.startsWith('acts/'))).toBe(false);
  });
  it('compaction stores the build number and removes the previous snapshot parts', async () => {
    const db = new FakeDb(); let t = Date.now();
    const a = new SharedStore(db, { compact: false, now: () => t }); await settle(10);
    a.dispatch({ type: 'setActuals', by: 'dew', profit: 3 }); await settle();
    t += 10; await a.compact(true); await settle(10);
    a.dispatch({ type: 'setActuals', by: 'dew', profit: 4 }); await settle();
    t += 10; await a.compact(true); await settle(10);
    const head = db.docs.get('snap/head');
    expect(head.minBuild).toBeGreaterThanOrEqual(26);
    const parts = [...db.docs.keys()].filter(k => k.startsWith('snap/') && k !== 'snap/head');
    expect(parts.every(k => db.docs.get(k).ver === head.ver)).toBe(true);
    expect(a.getState().profitActual).toBe(4);
  });
  it('v0.32.0: an anonymous letter is written without this tab\'s client id and without any user id', async () => {
    const db = new FakeDb(); const pc = new SharedStore(db, { compact: false }); await settle(10);
    const at = new Date().toISOString();
    expect(pc.dispatch({ type: 'chat', userId: 'oat', text: 'สวัสดี', at, id: 'c1' })).toBeUndefined();
    expect(pc.dispatch({ type: 'sendLetter', id: 'L-anon', title: 'หัวเรื่อง', detail: 'รายละเอียด', at })).toBeUndefined();
    await settle();
    const acts = [...db.docs.entries()].filter(([k]) => k.startsWith('acts/'));
    const lm = acts.find(([, v]) => v.a.type === 'chat')!; const letter = acts.find(([, v]) => v.a.type === 'sendLetter')!;
    expect(letter[0].split('-')[1]).not.toBe(lm[0].split('-')[1]);
    expect(JSON.stringify(letter[1])).not.toContain('oat');
    expect(pc.getState().letters?.[0].title).toBe('หัวเรื่อง');
  });
});
