import { useEffect, useState } from 'react';
import { deptById, DEPARTMENTS } from '../game/catalog';
import { coinsOf, User, userById } from '../game/economy';
import { Duel, DUEL, duelLog, duelStatus, Hand, HAND_INFO, HANDS, handOf } from '../game/duel';
import { isRestDay } from '../game/time';
import { local } from '../data/safeStorage';
import { sfx } from '../audio/sound';
import { nowIso, uid, useGame, useNow, useStore } from './hooks';

const seenKey = (userId: string) => 'ddp:duelSeen:' + userId;
/** Incoming duels since this player last opened the duel sheet (red dot). */
export function useDuelUnread(userId: string, open: boolean) {
  const s = useGame(); const [seen, setSeen] = useState(() => local.getItem(seenKey(userId)) ?? '');
  const incoming = (s.duels ?? []).filter(d => d.to === userId && d.at > seen);
  useEffect(() => { if (open && incoming.length) { const at = incoming[incoming.length - 1].at; local.setItem(seenKey(userId), at); setSeen(at); } }, [open, incoming.length]);
  return open ? 0 : incoming.length;
}

const RESULT_TH = (d: Duel, me: string) => {
  const att = d.from === me;
  if (d.result === 'draw') return { text: 'เสมอ', cls: 'draw', coins: 0 };
  const myCoins = att ? d.coins : -d.coins;
  const iWon = myCoins > 0;
  const text = d.result === 'reflect' ? (att ? 'เจอโล่! กลายเป็นแพ้' : 'โล่กันไว้ได้ 🛡️') : iWon ? 'ชนะ' : 'แพ้';
  return { text, cls: iWon ? 'win' : 'lose', coins: myCoins };
};

export function DuelPanel({ user, target: initTarget, onClose, toast }: { user: User; target?: string; onClose: () => void; toast: (t: string, g?: boolean) => void }) {
  const s = useGame(); const store = useStore(); const now = useNow(5000); const at = now.toISOString();
  const st = duelStatus(s, user.id, at); const myHand = handOf(s, user.id, at); const chosen = !!s.rpsHand?.[user.id];
  const coins = coinsOf(s, user.id); const rest = isRestDay(now);
  const [target, setTarget] = useState<string | undefined>(initTarget); const [stake, setStake] = useState(DUEL.stakes[1]);
  const [fight, setFight] = useState<{ duel?: Duel; hand: Hand } | null>(null);
  const t = target ? userById(s, target) : undefined;
  const others = s.users.filter(u => u.role === 'player' && u.status === 'approved' && u.deptId !== user.deptId);
  const can = (u: User) => !rest && st.left > 0 && !st.targets.includes(u.id) && duelStatus(s, u.id, at).incoming < DUEL.incomingPerDay;
  const setHand = (h: Hand) => { const e = store.dispatch({ type: 'setHand', userId: user.id, hand: h, at: nowIso() }); e ? toast(e) : toast(`ตั้งท่าประจำตัวเป็น ${HAND_INFO[h].emoji} ${HAND_INFO[h].th} แล้ว (คนอื่นไม่เห็น)`, true); };
  const buyShield = () => { const e = store.dispatch({ type: 'buyShield', userId: user.id, at: nowIso() }); e ? toast(e) : toast(`🛡️ ได้โล่แล้ว กันการท้าได้ ${DUEL.shieldCharges} ครั้ง`, true); };
  const go = (h: Hand) => {
    if (!t) return; const id = uid();
    const e = store.dispatch({ type: 'duel', id, from: user.id, to: t.id, hand: h, stake, at: nowIso() }); if (e) return toast(e);
    const d = (store.getState().duels ?? []).find(x => x.id === id); setFight({ hand: h }); sfx('tap');
    setTimeout(() => { setFight({ hand: h, duel: d }); if (d) { const c = RESULT_TH(d, user.id).coins; sfx(c > 0 ? 'award' : c < 0 ? 'error' : 'notify'); } }, 1300);
  };
  const log = duelLog(s, user.id);
  const name = (id: string) => userById(s, id)?.gameName ?? '(ออกจากเกมแล้ว)';
  return (
    <aside className="sheet tall duel">
      <div className="sheet-head"><h3>⚔️ ท้าดวลเป่ายิงฉุบ</h3><button className="x" onClick={onClose}>✕</button></div>
      <p className="muted">ท้าคนทีมอื่นเพื่อชิงเหรียญส่วนตัว · ท้าได้วันละ {DUEL.perDay} ครั้ง ไม่ซ้ำคน · แต่ละคนถูกท้าได้วันละ {DUEL.incomingPerDay} ครั้ง · ไม่มีผลกับคะแนน LM หรือทีม</p>
      {rest && <div className="duel-note">วันอาทิตย์เป็นวันพัก ปิดการท้าดวล 😴 ตั้งท่าและซื้อโล่ได้ตามปกติ</div>}
      <div className="kpis">
        <div><small>ท้าได้อีกวันนี้</small><b>{st.left}/{DUEL.perDay}</b></div>
        <div><small>ถูกท้าวันนี้</small><b>{st.incoming}/{DUEL.incomingPerDay}</b></div>
        <div><small>เหรียญ</small><b>🪙 {coins}</b></div>
      </div>
      {(t || fight) ? <>
      {t && !fight && <div className="duel-card">
        <div className="tl-head"><b>ท้า {t.gameName}</b><small style={{ color: deptById(t.deptId).color }}>{deptById(t.deptId).nameTh}</small><button className="sm" onClick={() => setTarget(undefined)}>เปลี่ยนคน</button></div>
        <div className="chips">{DUEL.stakes.map(n => <button key={n} className={stake === n ? 'on' : ''} disabled={coins < n || coinsOf(s, t.id) < n} onClick={() => setStake(n)}>เดิมพัน {n}🪙</button>)}</div>
        <small className="muted">ชนะได้ {stake} · แพ้เสีย {stake} · เสมอไม่เสีย · ถ้าเขามีโล่และเราชนะ จะกลายเป็นแพ้ เสีย {stake / 2}</small>
        {can(t) ? <><p>เลือกท่าที่จะออก</p><div className="hands big">{HANDS.map(h => <button key={h} onClick={() => go(h)}><span>{HAND_INFO[h].emoji}</span>{HAND_INFO[h].th}</button>)}</div></>
          : <p className="muted">{rest ? 'วันนี้ปิดการท้าดวล' : st.left <= 0 ? 'วันนี้ท้าครบแล้ว' : st.targets.includes(t.id) ? 'วันนี้ท้าคนนี้ไปแล้ว' : 'คนนี้ถูกท้าครบแล้ววันนี้'}</p>}
      </div>}

      {fight && t && <div className="duel-card fight">
        <div className="vs">
          <div><span className={fight.duel ? '' : 'shake'}>{fight.duel ? HAND_INFO[fight.duel.a].emoji : '✊'}</span><small>คุณ</small></div>
          <b>VS</b>
          <div><span className={fight.duel ? '' : 'shake'}>{fight.duel ? HAND_INFO[fight.duel.d].emoji : '✊'}</span><small>{t.gameName}{fight.duel?.shield ? ' 🛡️' : ''}</small></div>
        </div>
        {fight.duel ? (() => { const r = RESULT_TH(fight.duel, user.id); return <p className={'result ' + r.cls}>{r.text}{r.coins ? ` ${r.coins > 0 ? '+' : ''}${r.coins}🪙` : ''}</p>; })() : <p className="result">เป่า ยิ้ง ฉุบ!</p>}
        {fight.duel && <button className="primary" onClick={() => { setFight(null); setTarget(undefined); }}>ตกลง</button>}
      </div>}

      </> : <>
      <h4>✋ ท่าประจำตัว (ใช้ตอนมีคนมาท้าเรา){!chosen && <small className="muted"> · ยังไม่ได้ตั้ง วันนี้ระบบสุ่มให้</small>}</h4>
      <div className="hands">{HANDS.map(h => <button key={h} className={myHand === h && chosen ? 'on' : ''} onClick={() => setHand(h)}><span>{HAND_INFO[h].emoji}</span>{HAND_INFO[h].th}</button>)}</div>
      <h4>🛡️ โล่ป้องกัน</h4>
      <div className="shield-row">
        {st.shield > 0 ? <span>🛡️ มีโล่ กันได้อีก <b>{st.shield}</b> ครั้ง</span> : <span className="muted">ยังไม่มีโล่</span>}
        <button className="sm primary" disabled={st.shield > 0 || coins < DUEL.shieldCost} onClick={buyShield}>ซื้อโล่ {DUEL.shieldCost}🪙</button>
      </div>
      <small className="muted">โล่ 1 อันกันได้ {DUEL.shieldCharges} ครั้ง (ใช้ไป 1 ครั้งทุกครั้งที่ถูกท้า ไม่ว่าผลจะออกอย่างไร) · ถ้าคนท้าจะชนะ ผลจะกลับเป็นแพ้ และต้องจ่ายครึ่งหนึ่งของเดิมพันให้เรา</small>

      </>}
      {!t && !fight && <>
        <h4>🎯 เลือกคนที่จะท้า</h4>
        {DEPARTMENTS.filter(d => d.id !== user.deptId).map(d => { const list = others.filter(u => u.deptId === d.id); return list.length ? <div key={d.id}>
          <small style={{ color: d.color, fontWeight: 700 }}>{d.nameTh}</small>
          <ul className="members">{list.map(u => <li key={u.id}><span><b>{u.gameName}</b> <small>🪙 {coinsOf(s, u.id)}</small></span>
            <button className="sm" disabled={!can(u) || coinsOf(s, u.id) < DUEL.stakes[0] || coins < DUEL.stakes[0]} onClick={() => setTarget(u.id)}>{st.targets.includes(u.id) ? 'ท้าแล้ว' : '⚔️ ท้า'}</button></li>)}</ul>
        </div> : null; })}
      </>}

      <h4>📜 บันทึกการดวลของฉัน</h4>
      {log.length === 0 ? <p className="muted">ยังไม่มีการดวล</p> : <ul className="members duel-log">{log.map(d => { const r = RESULT_TH(d, user.id); const att = d.from === user.id; return (
        <li key={d.id} className={att ? '' : 'in'}><span><small>{new Date(d.at).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small><br />
          {att ? <>คุณท้า <b>{name(d.to)}</b></> : <><b>{name(d.from)}</b> ท้าคุณ</>} · {HAND_INFO[att ? d.a : d.d].emoji} vs {HAND_INFO[att ? d.d : d.a].emoji} · เดิมพัน {d.stake}{d.shield ? ' · 🛡️' : ''}</span>
          <span className={'result ' + r.cls}>{r.text}<br />{r.coins ? `${r.coins > 0 ? '+' : ''}${r.coins}🪙` : '±0'}</span></li>); })}</ul>}
    </aside>
  );
}
