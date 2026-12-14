import { useEffect, useState } from 'react';
import { DECORATIONS, deptById, DeptId, teamStage } from '../game/catalog';
import { bricksOf, decoRefund, teamLevel, User } from '../game/economy';
import { zoneSize } from '../game/zoneGrid';
import { fmtInt, nowIso, selectDeco, setDecoTrial, startPlacing, stopPlacing, useDecoSel, useDecoTrial, useGame, useNow, usePlacing, useStore } from './hooks';

/** Decoration mode (PC + mobile): only the zone floor and what the team can buy. Tap an item on the floor to move, store or sell it back. */
export function DecorMode({ user, dept: deptId, onExit, toast }: { user: User; dept: DeptId; onExit: () => void; toast: (t: string, g?: boolean) => void }) {
  const s = useGame(); const store = useStore(); const now = useNow(10000);
  const placing = usePlacing(); const sel = useDecoSel(); const trial = useDecoTrial();
  const trialDef = trial && DECORATIONS.find(d => d.id === trial.decoId);
  const [tab, setTab] = useState<'shop' | 'box'>('shop'); const [confirmSell, setConfirmSell] = useState(false);
  const dept = deptById(deptId); const bricks = bricksOf(s, deptId); const lvl = teamLevel(s, deptId, now).level;
  const mine = s.decorations.filter(x => x.deptId === deptId);
  const boxed = mine.filter(x => x.stored); const onFloor = mine.filter(x => !x.stored);
  const shop = DECORATIONS.filter(d => d.minLevel <= lvl); const selected = mine.find(x => x.id === sel && !x.stored);
  const selDef = selected && DECORATIONS.find(d => d.id === selected.decoId);
  useEffect(() => { setConfirmSell(false); }, [sel]);
  useEffect(() => () => { selectDeco(null); stopPlacing(); setDecoTrial(null); }, []);

  // v0.23 (Dew): try on the floor first, then confirm to buy (bought item lands where it was tried)
  const buy = () => {
    if (!trial) return;
    const e = store.dispatch({ type: 'buyDecoration', userId: user.id, decoId: trial.decoId, at: nowIso() }); if (e) return toast(e);
    const inst = store.getState().decorations.filter(x => x.deptId === deptId && x.by === user.id).sort((a, b) => b.at.localeCompare(a.at))[0];
    const pos = trial.gx != null ? [trial.gx, trial.gz!] : null; setDecoTrial(null);
    if (inst?.stored) { setTab('box'); return toast('พื้นที่โซนเต็ม เก็บเข้าคลังให้แล้ว 📦', true); }
    if (inst && pos) store.dispatch({ type: 'placeDecoration', userId: user.id, instId: inst.id, gx: pos[0], gz: pos[1], at: nowIso(), rot: trial.rot ?? 0 });
    else if (inst && trial.rot) store.dispatch({ type: 'placeDecoration', userId: user.id, instId: inst.id, gx: inst.gx ?? 0, gz: inst.gz ?? 0, at: nowIso(), rot: trial.rot });
    toast('ซื้อแล้ว! วางตรงที่ลองไว้ 🎉 แตะของบนพื้นเพื่อย้ายได้', true);
  };
  const act = (type: 'storeDecoration' | 'sellDecoration') => {
    if (!selected || !selDef) return;
    if (type === 'sellDecoration' && !confirmSell) return setConfirmSell(true);
    const e = store.dispatch({ type, userId: user.id, instId: selected.id }); if (e) return toast(e);
    selectDeco(null);
    toast(type === 'sellDecoration' ? `💰 ขายคืน ${selDef.nameTh} ได้ 🧱${decoRefund(selected)} กลับเข้าทีม` : `📦 เก็บ ${selDef.nameTh} เข้าคลังแล้ว`, true);
  };

  return <>
    <header className="decor-top">
      <div><b>🎨 ตกแต่งโซน <span style={{ color: dept.color }}>{dept.nameTh}</span></b><small>พื้นที่ {zoneSize(teamStage(lvl))}×{zoneSize(teamStage(lvl))} · วางแล้ว {onFloor.length} · ในคลัง {boxed.length}</small></div>
      <span className="decor-bricks">🧱 {fmtInt(bricks)}</span>
      <button className="primary" onClick={onExit}>✅ เสร็จ</button>
    </header>

    {trial && trialDef ? <section className="decor-sel">
        <div className="ds-head"><span className="emo">{trialDef.emoji}</span><b>ลองวาง: {trialDef.nameTh}</b><button className="x" onClick={() => setDecoTrial(null)}>✕</button></div>
        <small className="muted">แตะช่องสีเขียวเพื่อลองย้ายตำแหน่ง ดูให้ถูกใจก่อนค่อยกดซื้อ</small>
        <div className="ds-act">
          <button onClick={() => setDecoTrial({ ...trial, rot: ((trial.rot ?? 0) + 1) % 4 })}>🔄 หมุน</button>
          <button className="primary" disabled={bricks < trialDef.cost} onClick={buy}>✅ ซื้อ 🧱{trialDef.cost}</button>
          <button onClick={() => setDecoTrial(null)}>ยกเลิก</button>
        </div>
      </section>
      : placing ? <div className="banner place decor-place">↔️ แตะช่องสีเขียวบนพื้นเพื่อวาง <button className="sm" onClick={stopPlacing}>ยกเลิก</button></div>
      : selected && selDef ? <section className="decor-sel">
        <div className="ds-head"><span className="emo">{selDef.emoji}</span><b>{selDef.nameTh}</b><button className="x" onClick={() => selectDeco(null)}>✕</button></div>
        <div className="ds-act">
          <button onClick={() => startPlacing(selected.id, deptId)}>↔️ ย้าย</button>
          <button onClick={() => { const e = store.dispatch({ type: 'rotateDecoration', userId: user.id, instId: selected.id, at: nowIso() }); if (e) toast(e); }}>🔄 หมุน</button>
          <button onClick={() => act('storeDecoration')}>📦 เก็บ</button>
          <button className={confirmSell ? 'danger' : ''} onClick={() => act('sellDecoration')}>{confirmSell ? `ยืนยันขาย 🧱${decoRefund(selected)}?` : `💰 ขายคืน 🧱${decoRefund(selected)}`}</button>
        </div>
      </section>
      : <section className="decor-tray">
        <div className="tabs">
          <button className={tab === 'shop' ? 'on' : ''} onClick={() => setTab('shop')}>🛒 ซื้อได้ ({shop.length})</button>
          <button className={tab === 'box' ? 'on' : ''} onClick={() => setTab('box')}>📦 คลังของทีม ({boxed.length})</button>
        </div>
        {tab === 'shop' ? <div className="decor-row">
          {shop.map(d => <button key={d.id} className={'shop ' + d.tier} onClick={() => { selectDeco(null); setDecoTrial({ decoId: d.id, deptId }); }}><span className="emo">{d.emoji}</span>{d.nameTh}<b>👀 ลอง · 🧱{d.cost}</b></button>)}
        </div> : <div className="decor-row">
          {boxed.map(x => { const d = DECORATIONS.find(y => y.id === x.decoId)!; return <button key={x.id} className={'shop ' + d.tier} onClick={() => { selectDeco(x.id); startPlacing(x.id, deptId); }}><span className="emo">{d.emoji}</span>{d.nameTh}<b>แตะเพื่อวาง</b></button>; })}
          {!boxed.length && <small className="muted">ยังไม่มีของในคลัง · แตะของบนพื้นแล้วกด 📦 เก็บ</small>}
        </div>}
        <small className="muted">แตะของบนพื้นเพื่อ ย้าย / หมุน / เก็บ / ขายคืนราคาเดิม</small>
      </section>}
  </>;
}
