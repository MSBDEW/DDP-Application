import { useEffect, useState } from 'react';
import { DECORATIONS, deptById, DeptId, teamStage } from '../game/catalog';
import { bricksOf, decoRefund, teamLevel, User } from '../game/economy';
import { zoneSize } from '../game/zoneGrid';
import { fmt, fmtInt, nowIso, selectDeco, startPlacing, stopPlacing, useDecoSel, useGame, useNow, usePlacing, useStore } from './hooks';

/** Decoration mode (PC + mobile): only the zone floor and what the team can buy. Tap an item on the floor to move, store or sell it back. */
export function DecorMode({ user, dept: deptId, onExit, toast }: { user: User; dept: DeptId; onExit: () => void; toast: (t: string, g?: boolean) => void }) {
  const s = useGame(); const store = useStore(); const now = useNow(10000);
  const placing = usePlacing(); const sel = useDecoSel();
  const [tab, setTab] = useState<'shop' | 'box'>('shop'); const [confirmSell, setConfirmSell] = useState(false);
  const dept = deptById(deptId); const bricks = bricksOf(s, deptId); const lvl = teamLevel(s, deptId, now).level;
  const mine = s.decorations.filter(x => x.deptId === deptId);
  const boxed = mine.filter(x => x.stored); const onFloor = mine.filter(x => !x.stored);
  const shop = DECORATIONS.filter(d => d.minLevel <= lvl); const selected = mine.find(x => x.id === sel && !x.stored);
  const selDef = selected && DECORATIONS.find(d => d.id === selected.decoId);
  useEffect(() => { setConfirmSell(false); }, [sel]);
  useEffect(() => () => { selectDeco(null); stopPlacing(); }, []);

  const buy = (decoId: string) => {
    const e = store.dispatch({ type: 'buyDecoration', userId: user.id, decoId, at: nowIso() }); if (e) return toast(e);
    const inst = store.getState().decorations.filter(x => x.deptId === deptId && x.by === user.id).sort((a, b) => b.at.localeCompare(a.at))[0];
    if (inst?.stored) { setTab('box'); return toast('พื้นที่โซนเต็ม เก็บเข้าคลังให้แล้ว 📦', true); }
    if (inst) { selectDeco(inst.id); startPlacing(inst.id, deptId); }
    toast('ซื้อแล้ว! แตะช่องสีเขียวเพื่อวาง 🎉', true);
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

    {placing ? <div className="banner place decor-place">↔️ แตะช่องสีเขียวบนพื้นเพื่อวาง <button className="sm" onClick={stopPlacing}>ยกเลิก</button></div>
      : selected && selDef ? <section className="decor-sel">
        <div className="ds-head"><span className="emo">{selDef.emoji}</span><b>{selDef.nameTh}</b><button className="x" onClick={() => selectDeco(null)}>✕</button></div>
        <div className="ds-act">
          <button onClick={() => startPlacing(selected.id, deptId)}>↔️ ย้าย</button>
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
          {shop.map(d => <button key={d.id} className={'shop ' + d.tier} disabled={bricks < d.cost} onClick={() => buy(d.id)}><span className="emo">{d.emoji}</span>{d.nameTh}<b>🧱{d.cost}</b></button>)}
        </div> : <div className="decor-row">
          {boxed.map(x => { const d = DECORATIONS.find(y => y.id === x.decoId)!; return <button key={x.id} className={'shop ' + d.tier} onClick={() => { selectDeco(x.id); startPlacing(x.id, deptId); }}><span className="emo">{d.emoji}</span>{d.nameTh}<b>แตะเพื่อวาง</b></button>; })}
          {!boxed.length && <small className="muted">ยังไม่มีของในคลัง · แตะของบนพื้นแล้วกด 📦 เก็บ</small>}
        </div>}
        <small className="muted">แตะของบนพื้นเพื่อ ย้าย / เก็บ / ขายคืนราคาเดิม</small>
      </section>}
  </>;
}
