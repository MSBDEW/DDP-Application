import { describe, expect, it } from 'vitest';
import { FakeDb } from './fakeDb';
import { SharedStore } from './sharedStore';
import { coinsOf } from '../game/economy';

const tick = () => new Promise(r => setTimeout(r, 0));
async function settle(n = 6) { for (let i = 0; i < n; i++) await tick(); }
const strip = (s: any) => JSON.stringify(s);

describe('SharedStore (one city for every device)', () => {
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
});
