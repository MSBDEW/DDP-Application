import { useState } from 'react';
import { deptById, DEPARTMENTS, DeptId, LEVEL_MULT, lmById, TEAM_MAX_LEVEL, lmCountOf, minLmsFor } from '../game/catalog';
import { activeOn, bricksOf, TRIAL_LEVEL_GIFT, whole, deptScore, headcountFactor, isOnline, lmDoneNow, pendingDailyLms, playerLevel, REWARD, streakOf, TEAM_PERKS, teamLevel, teamTitle, User } from '../game/economy';
import { bkkDateKey, nextMeetingDay } from '../game/time';
import { zoneSize } from '../game/zoneGrid';
import { fmt, fmtInt, nowIso, uid, useGame, useNow, useStore } from './hooks';

export function ZonePanel({ user, dept: deptId, onClose, onSwitch, onDecor, onHead, onDuel, toast }: { user: User; dept: DeptId; onClose: () => void; onSwitch: (d: DeptId) => void; onDecor: () => void; onHead: () => void; onDuel?: (userId: string) => void; toast: (t: string, g?: boolean) => void }) {
  const s = useGame(); const store = useStore(); const now = useNow(10000);
  const dept = deptById(deptId); const mine = deptId === user.deptId && user.role === 'player';
  const isMgr = user.role === 'manager'; const headId = s.deptHead?.[deptId]; const isHead = headId === user.id;
  const members = s.users.filter(u => u.deptId === deptId && u.status === 'approved' && u.role === 'player');
  const score = deptScore(s, deptId, now); const bricks = bricksOf(s, deptId);
  const wig = s.wigActual[deptId]; const team = teamLevel(s, deptId, now); const lvl = team.level;
  const minLms = minLmsFor(deptId, s.deptMinLms?.[deptId]);
  const [iss, setIss] = useState({ title: '', detail: '', fix: '' }); const [form, setForm] = useState(false);
  const issues = s.issues.filter(i => i.deptId === deptId && i.status !== 'resolved');
  const decos = s.decorations.filter(x => x.deptId === deptId);
  const report = () => { const e = store.dispatch({ type: 'reportIssue', issue: { id: uid(), userId: user.id, ...iss, at: nowIso() } }); if (e) return toast(e); toast('บันทึกปัญหาแล้ว จะขึ้นนำเสนอในประชุม ⚠️', true); setIss({ title: '', detail: '', fix: '' }); setForm(false); };
  const today = bkkDateKey(now);
  const [cs, setCs] = useState<{ day: string; n: number; note: string; fix: string } | null>(null);
  const casesMap = s.workCases?.[deptId] ?? {}; const caseDays = Object.keys(casesMap).sort().reverse().slice(0, 5);
  const saveCase = () => { if (!cs) return; const e = store.dispatch({ type: 'logCases', by: user.id, deptId, day: cs.day, n: cs.n, note: cs.note, fix: cs.fix, at: nowIso() }); if (e) return toast(e); toast(cs.n ? `📌 บันทึกเคสงาน ${cs.n} เคส · ขอบคุณที่กล้าบอก! +${REWARD.caseReport}🪙 (ครั้งแรกของวันนั้น)` : 'ล้างเคสของวันนั้นแล้ว', true); setCs(null); };
  const canNudge = (m: User) => (mine || isMgr) && m.id !== user.id && pendingDailyLms(s, m.id, today).length > 0 && !(s.nudges ?? []).some(n => n.from === user.id && n.to === m.id && bkkDateKey(new Date(n.at)) === today);
  const nudge = (m: User) => { const e = store.dispatch({ type: 'nudge', from: user.id, to: m.id, at: nowIso() }); e ? toast(e) : toast(`สะกิด ${m.gameName} แล้ว ถ้าเพื่อนทำ LM ครบวันนี้ คุณได้ +${REWARD.helpFriend} 🪙`, true); };
  const buy = (decoId: string) => { const e = store.dispatch({ type: 'buyDecoration', userId: user.id, decoId, at: nowIso() }); e ? toast(e) : toast('ซื้อแล้ว! วางให้อัตโนมัติ กด "ย้าย" เพื่อจัดวางเองบนพื้นโซน 🎉', true); };
  const setMin = (n: number) => { const e = store.dispatch({ type: 'setDeptMinLms', by: user.id, deptId, n }); e ? toast(e) : toast(`ตั้งให้สมาชิกเลือก LM อย่างน้อย ${n} ข้อแล้ว`, true); };
  const pct = team.need ? Math.round((team.into / team.need) * 100) : 100; const factor = headcountFactor(s, deptId);
  const [don, setDon] = useState('');
  const donate = (n: number) => { if (!(n > 0)) return; const e = store.dispatch({ type: 'donate', userId: user.id, coins: n, at: nowIso() }); if (e) return toast(e); setDon(''); toast(`💝 บริจาค ${n} เหรียญ = +${whole(n * factor)} แต้มกองทุนทีม ขอบคุณที่ช่วยทีม!`, true); };
  const levelUp = () => { const e = store.dispatch({ type: 'teamLevelUp', by: user.id, deptId, at: nowIso() }); e ? toast(e) : toast(`🎉 ทีม ${dept.nameTh} ขึ้น Lv${lvl + 1} แล้ว!`, true); };
  return (
    <aside className="sheet">
      <div className="sheet-head">
        <select value={deptId} onChange={e => onSwitch(e.target.value as DeptId)} style={{ color: dept.color }}>
          {DEPARTMENTS.map(d => <option key={d.id} value={d.id}>{d.nameTh}</option>)}
        </select>
        <button className="x" onClick={onClose}>✕</button>
      </div>
      {(isHead || isMgr) && <button className="primary big head-btn" onClick={onHead}>👔 หน้าหัวหน้า · ติดตามทีม + ขอเปลี่ยน LM{(s.lmRequests ?? []).some(r => r.deptId === deptId && r.status === 'pending') ? ' · 📨 รออนุมัติ' : ''}</button>}
      <div className="kpis">
        <div><small>LM สัปดาห์นี้</small><b>{score.pct}%</b><small>{score.done}/{score.expected} ครั้ง</small></div>
        <div><small>⭐ ระดับทีม</small><b>{lvl}/{TEAM_MAX_LEVEL}</b><small>คะแนน LM ×{LEVEL_MULT[lvl]}</small></div>
        <div><small>อิฐทีม</small><b>🧱 {fmtInt(bricks)}</b><small>ทุกคนซื้อของแต่งได้</small></div>
      </div>
      <div className="team-lv">
        <div className="tl-head"><b>⭐ {teamTitle(lvl)} · Lv {lvl}/{TEAM_MAX_LEVEL}</b><small>{team.max ? 'เลเวลสูงสุดแล้ว 🎉 กองทุนยังสะสมต่อได้' : `กองทุน ${fmt(team.fund)}/${fmt(team.need)}`}</small></div>
        {today >= TRIAL_LEVEL_GIFT.from && today <= TRIAL_LEVEL_GIFT.to && members.length > 0 && (() => {
          const got = (s.teamGiftDays?.[deptId] ?? []).includes(today);
          const left = members.filter(u => !activeOn(s, u.id, today) || pendingDailyLms(s, u.id, today).length > 0).length;
          return <small className="trial-gift">🎁 ช่วงทดลอง 14–18 ธ.ค.: ทุกคนในทีมเข้าเกมและทำ LM รายวันครบ = ทีม +1 Lv ฟรี · {got ? 'วันนี้ได้แล้ว ✅' : `วันนี้เหลืออีก ${left} คน`} · ได้แล้ว {(s.teamGiftDays?.[deptId] ?? []).length} Lv</small>;
        })()}
        <i className="xp big"><i style={{ width: `${pct}%`, background: dept.color }} /></i>
        {mine && <div className="donate"><span>💝 บริจาคเหรียญให้ทีม</span>{[10, 50, 100].map(n => <button key={n} className="sm" onClick={() => donate(n)}>{n}</button>)}
          <input type="number" min={1} inputMode="numeric" placeholder="จำนวน" value={don} onChange={e => setDon(e.target.value.replace(/\D/g, ''))} /><button className="sm primary" disabled={!don} onClick={() => donate(+don)}>บริจาค</button></div>}
        {(isHead || isMgr) && !team.max && <button className="primary" disabled={team.fund < team.need} onClick={levelUp}>⬆️ อัปทีมเป็น Lv{lvl + 1} (ใช้กองทุน {fmt(team.need)})</button>}
        <small className="muted">เลเวลทีมมาจากเหรียญที่สมาชิกช่วยกันบริจาค หัวหน้าแผนกเป็นคนกดอัป · เพื่อความเท่าเทียม 1 เหรียญของทีมนี้ = {factor.toFixed(2)} แต้มกองทุน (ขนาดทีมเฉลี่ย ÷ {members.length} คน) อิฐจากกิจกรรมก็ปรับแบบเดียวกัน ทีมที่ขยันเท่ากันจึงได้เท่ากันไม่ว่าคนมากหรือน้อย · บ้านและโซนโตทุก 5 เลเวล</small>
        <div className="perks">{TEAM_PERKS.map(p => <span key={p.level} className={team.stage >= p.level ? 'on' : ''}>{team.stage >= p.level ? '✅' : '🔒'} {p.titleTh} · {p.perkTh}</span>)}</div>
      </div>
      <div className="wig">
        <small>WIG: {dept.wig.titleTh}</small>
        <div>{dept.wig.from} → <b>{dept.wig.to}</b> {dept.wig.unit} · ล่าสุด <b>{wig ?? 'รอข้อมูล'}</b> {wig != null && dept.wig.unit} <span className="muted">({dept.wig.better === 'lower' ? 'ยิ่งต่ำยิ่งดี' : 'ยิ่งสูงยิ่งดี'} · {dept.wig.source})</span></div>
      </div>
      <div className="head-row">
        <span>👔 หัวหน้าแผนก: <b>{headId ? s.users.find(u => u.id === headId)?.gameName : 'ยังไม่ได้แต่งตั้ง'}</b></span>
        <span>LM ขั้นต่ำต่อคน: <b>{minLms}</b> / {lmCountOf(deptId)} ข้อ</span>
        {(isHead || isMgr) && lmCountOf(deptId) > 1 && <span className="stepper">
          <button className="sm" disabled={minLms <= 1} onClick={() => setMin(minLms - 1)}>−</button>
          <button className="sm" disabled={minLms >= lmCountOf(deptId)} onClick={() => setMin(minLms + 1)}>+</button></span>}
      </div>
      {(() => { const md = nextMeetingDay(now); const sh = s.shifts?.[md] ?? {}; const canMark = isHead || isMgr; const list = members.filter(m => sh[m.id]);
        return <div className="shift-box">
          <b>🏭 เข้ากะช่วงประชุมศุกร์ {md.slice(8)}/{md.slice(5, 7)}</b>
          <small className="muted">{canMark ? 'หัวหน้าแจ้งได้ภายในวันประชุม · คนที่เลือกจะไปยืนที่โซนคลัง HAVI หน้าบ้าน Inventory และนับว่าเข้าประชุม' : 'หัวหน้าแผนกเป็นคนแจ้ง · นับว่าเข้าประชุม'}</small>
          <div className="shift-chips">{(canMark ? members : list).map(m => { const on = !!sh[m.id]; const att = s.attendance[md]?.[m.id];
            return <button key={m.id} className={on ? 'on' : ''} disabled={!canMark || (!!att && att !== 'shift')} title={att && att !== 'shift' ? 'เข้าประชุมแล้ว' : ''}
              onClick={() => { const e = store.dispatch({ type: 'markShift', by: user.id, day: md, userId: m.id, on: !on, at: nowIso() }); e ? toast(e) : toast(on ? `ยกเลิกเข้ากะ ${m.gameName}` : `🏭 ${m.gameName} เข้ากะ · นับว่าเข้าประชุม`, true); }}>{on ? '🏭 ' : ''}{m.gameName}</button>; })}
            {!canMark && !list.length && <small className="muted">ยังไม่มีคนเข้ากะ</small>}</div>
        </div>; })()}
      <h4>📌 เคสงานรายวัน (นับเป็น BAD บนจอเวที)</h4>
      <small className="muted">เช่น {dept.wig.unit === 'เคส' ? 'Run Order error ที่เกิดขึ้น' : `วันที่ ${dept.wig.titleTh} ไม่ได้ตามเป้า`} · วันไหนมีเคส แผนกจะได้ 👎 BAD แม้ทุกคนทำ LM ครบ</small>
      <ul className="members">{caseDays.map(d => <li key={d}><span><b>{d.slice(8)}/{d.slice(5, 7)}</b> · {casesMap[d].n} เคส <small>{casesMap[d].note}{casesMap[d].fix ? ` · 💡 ${casesMap[d].fix}` : ''}</small></span>
        {(mine || isMgr) && <button className="sm ghost" onClick={() => setCs({ day: d, n: casesMap[d].n, note: casesMap[d].note, fix: casesMap[d].fix ?? '' })}>แก้</button>}</li>)}
        {!caseDays.length && <li className="muted">ยังไม่มีเคสงาน 👍</li>}</ul>
      {(mine || isMgr) && (cs ? <div className="form">
        <div className="head-row"><input type="date" value={cs.day} max={today} onChange={e => setCs({ ...cs, day: e.target.value })} style={{ width: 'auto' }} />
          <span className="stepper"><button className="sm" disabled={cs.n <= 0} onClick={() => setCs({ ...cs, n: cs.n - 1 })}>−</button><b>{cs.n} เคส</b><button className="sm" onClick={() => setCs({ ...cs, n: cs.n + 1 })}>+</button></span></div>
        <input placeholder="รายละเอียดสั้นๆ เช่น Order ซ้ำใน SOA 2 รายการ" value={cs.note} onChange={e => setCs({ ...cs, note: e.target.value })} />
        <input placeholder="💡 แนวทางแก้ เช่น เช็ก Plan Shipment ก่อน Runwave" value={cs.fix} onChange={e => setCs({ ...cs, fix: e.target.value })} />
        <small className="muted">บอกเคสพร้อมแนวทางแก้ รับ +{REWARD.caseReport}🪙 · กล้าบอกเคส = ทีมเก่งขึ้น ไม่มีการลงโทษคนบันทึก</small>
        <div className="lm-act"><button className="ghost" onClick={() => setCs(null)}>ยกเลิก</button><button className="primary" onClick={saveCase}>บันทึกเคส</button></div>
      </div> : <button onClick={() => setCs({ day: today, n: casesMap[today]?.n ?? 1, note: casesMap[today]?.note ?? '', fix: casesMap[today]?.fix ?? '' })}>📌 บันทึกเคสงาน</button>)}
      <h4>⚠️ ปัญหาที่แจ้ง ({issues.length})</h4>
      <ul className="members">{issues.map(i => <li key={i.id}><span><b>{i.title}</b> <small>💡 {i.fix}</small></span><small>{i.status === 'presented' ? 'นำเสนอแล้ว' : 'รอนำเสนอ'}</small></li>)}
        {!issues.length && <li className="muted">ไม่มีปัญหาค้าง</li>}</ul>
      {(mine || isMgr) && (form ? <div className="form">
        <input placeholder="ปัญหาที่พบ เช่น ข้อมูล WMS ไม่ตรง SOA" value={iss.title} onChange={e => setIss({ ...iss, title: e.target.value })} />
        <input placeholder="รายละเอียด (ไม่บังคับ)" value={iss.detail} onChange={e => setIss({ ...iss, detail: e.target.value })} />
        <input placeholder="แนวทางแก้ไขที่เสนอ" value={iss.fix} onChange={e => setIss({ ...iss, fix: e.target.value })} />
        <button className="primary" onClick={report}>บันทึกปัญหา</button></div>
        : <button className="ghost" onClick={() => setForm(true)}>⚠️ แจ้งปัญหา + แนวทางแก้ไข</button>)}
      <h4>สมาชิก ({members.length}) <small className="muted">· สะกิดเพื่อนที่ยังไม่ทำ LM วันนี้ ช่วยกันให้ทีมขึ้นเลเวล</small></h4>
      <ul className="members">
        {members.map(m => <li key={m.id}><span>{isOnline(s, m.id, now) && <i className="on-dot" title="ออนไลน์อยู่ในเกม" />}<b>{m.gameName}</b>{m.id === headId && ' 👔'}{canNudge(m) && <button className="sm nudge" onClick={() => nudge(m)}>🔔 สะกิด</button>}{onDuel && user.role === 'player' && m.deptId !== user.deptId && <button className="sm nudge" onClick={() => onDuel(m.id)}>⚔️ ท้า</button>} <small className="lv">Lv{playerLevel(s, m.id).level}</small> <small>{m.activeLmIds.map(id => { const l = lmById(id)!; return `${lmDoneNow(s, m.id, id, now) ? '✅' : '⏳'}${l.code}`; }).join('  ')}</small></span><span>🔥{streakOf(s, m.id, now)}</span></li>)}
      </ul>
      {(mine || isMgr) && <>
        <h4>🏡 ของตกแต่งในโซน <small className="muted">· วางแล้ว {decos.filter(x => !x.stored).length} · ในคลัง {decos.filter(x => x.stored).length} · พื้นที่ {zoneSize(team.stage)}×{zoneSize(team.stage)} ช่อง</small></h4>
        <button className="primary big" onClick={onDecor}>🎨 เข้าโหมดตกแต่ง (🧱 {fmtInt(bricks)})</button>
        <small className="muted">เห็นแค่พื้นที่โซนกับของที่ซื้อได้ · แตะของบนพื้นเพื่อย้าย เก็บเข้าคลัง หรือขายคืนราคาเดิม</small>
      </>}
    </aside>
  );
}
