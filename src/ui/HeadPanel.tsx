import { useState } from 'react';
import { activeLms, deptById, DeptId, lmById } from '../game/catalog';
import { GameState, isOnline, lmDoneNow, LmRequest, playerLevel, playerLmPct, streakOf, User, weekPeriod } from '../game/economy';
import { bkkDateKey, isoWeekKey } from '../game/time';
import { nowIso, sha256, uid, useGame, useNow, useStore } from './hooks';
import { coinsOf } from '../game/economy';
import { NoticeForm } from './NoticeForm';

const d2 = (iso: string) => { const d = new Date(Date.parse(iso) + 7 * 3600000).toISOString(); return `${d.slice(8, 10)}/${d.slice(5, 7)} ${d.slice(11, 16)}`; };
const ATT: Record<string, string> = { early: '⭐ ก่อนเวลา', on_time: '✅ ตรงเวลา', late: '⏰ สาย', shift: '🏭 เข้ากะ', absent: '❌ ขาด' };

/** Week-to-date LM % for one member — same rule as the team ranking (daily every workday, weekly once by Friday). */
export const memberWeek = (s: GameState, u: User, now: Date) => playerLmPct(s, u, now, weekPeriod(isoWeekKey(now)));
export const todayDone = (s: GameState, u: User, now: Date) => u.activeLmIds.filter(id => lmDoneNow(s, u.id, id, now)).length;
const lastMeeting = (s: GameState, now: Date) => Object.keys(s.attendance).filter(k => k <= bkkDateKey(now)).sort().pop();

export function LmRequestRow({ r, s }: { r: LmRequest; s: GameState }) {
  const name = (id?: string) => s.users.find(u => u.id === id)?.gameName ?? '';
  const op = r.op === 'add' ? '➕ เพิ่ม' : r.op === 'edit' ? '✏️ ปรับ' : '🗑️ ยกเลิก';
  const st = r.status === 'pending' ? '⏳ รอ Manager อนุมัติ' : r.status === 'approved' ? `✅ อนุมัติ ${d2(r.decidedAt!)}` : `❌ ไม่อนุมัติ ${d2(r.decidedAt!)}`;
  return <li className={'lmreq ' + r.status}><span><b>{op}</b> {r.op === 'edit' && r.before ? <><s>{r.before}</s> → </> : ''}{r.titleTh}
    <small>ขอโดย {name(r.by)} {d2(r.at)} · เหตุผล: {r.reason}{r.note ? ` · Manager: ${r.note}` : ''}</small></span><small className="st">{st}</small></li>;
}

/** Department head's page in their own zone: monitor members today/this week and request LM changes (Manager approves). */export function HeadPanel({ user, dept: deptId, onClose, toast }: { user: User; dept: DeptId; onClose: () => void; toast: (t: string, g?: boolean) => void }) {
  const s = useGame(); const store = useStore(); const now = useNow(10000);
  const dept = deptById(deptId); const isHead = s.deptHead?.[deptId] === user.id;
  const members = s.users.filter(u => u.deptId === deptId && u.status === 'approved' && u.role === 'player');
  const lms = activeLms(deptId); const lm = lastMeeting(s, now);
  const reqs = (s.lmRequests ?? []).filter(r => r.deptId === deptId).sort((a, b) => b.at.localeCompare(a.at));
  const [form, setForm] = useState<null | { op: LmRequest['op']; lmId?: string; titleTh: string; kind: 'check' | 'quantity'; unit: string; frequency: 'daily' | 'weekly'; reason: string }>(null);
  const canAssign = isHead || user.role === 'manager'; const [edit, setEdit] = useState<{ id: string; lms: string[] } | null>(null);
  const saveAssign = () => { if (!edit) return; const e = store.dispatch({ type: 'assignLms', by: user.id, userId: edit.id, lmIds: edit.lms, at: nowIso() }); if (e) return toast(e); toast('กำหนด LM ให้สมาชิกแล้ว ✅', true); setEdit(null); };
  const [bye, setBye] = useState<{ id: string; step: 1 | 2; pw: string } | null>(null);
  const doResign = async () => {
    if (!bye) return; const m = members.find(x => x.id === bye.id); if (!m) return setBye(null);
    const e = store.dispatch({ type: 'resignUser', by: user.id, userId: m.id, passHash: await sha256(bye.pw), at: nowIso() });
    if (e) return toast(e); toast(`✈️ แจ้งลาออก ${m.gameName} แล้ว ชื่อขึ้นบอร์ด Thank-you Station`, true); setBye(null);
  };
  const allDone = members.filter(m => m.activeLmIds.length && todayDone(s, m, now) === m.activeLmIds.length).length;
  const send = () => {
    if (!form) return;
    const e = store.dispatch({ type: 'requestLm', req: { id: uid(), deptId, by: user.id, at: nowIso(), op: form.op, lmId: form.lmId, titleTh: form.titleTh, kind: form.kind, unit: form.kind === 'quantity' ? form.unit : undefined, frequency: form.frequency, reason: form.reason } });
    if (e) return toast(e); toast('ส่งคำขอให้ Manager อนุมัติแล้ว 📨', true); setForm(null);
  };
  return (
    <aside className="sheet tall">
      <div className="sheet-head"><h3>👔 หน้าหัวหน้า · <span style={{ color: dept.color }}>{dept.nameTh}</span></h3><button className="x" onClick={onClose}>✕</button></div>
      <div className="kpis">
        <div><small>ทำ LM ครบวันนี้</small><b>{allDone}/{members.length}</b><small>คน</small></div>
        <div><small>LM สัปดาห์นี้</small><b>{Math.round(members.reduce((a, m) => a + memberWeek(s, m, now).pct, 0) / Math.max(1, members.length))}%</b><small>เฉลี่ยต่อคน</small></div>
        <div><small>ประชุมล่าสุด</small><b>{lm ? members.filter(m => s.attendance[lm]?.[m.id]).length : 0}/{members.length}</b><small>{lm ? `${lm.slice(8)}/${lm.slice(5, 7)}` : '—'}</small></div>
      </div>
      <h4>👥 ติดตามสมาชิก</h4>
      <div className="mon-wrap"><table className="mon">
        <thead><tr>{canAssign && <th></th>}<th>สมาชิก</th><th>วันนี้</th><th>สัปดาห์</th><th>🔥</th><th>ประชุม</th><th>ทำ LM ล่าสุด</th></tr></thead>
        <tbody>{members.map(m => { const w = memberWeek(s, m, now); const last = s.logs.filter(l => l.userId === m.id).reduce<string | undefined>((a, l) => (!a || l.at > a ? l.at : a), undefined);
          const t = todayDone(s, m, now); const n = m.activeLmIds.length;
          return <tr key={m.id} className={n && t === n ? 'ok' : t === 0 ? 'bad' : ''}>
            {canAssign && <td className="nowrap"><button className="sm" title="กำหนด LM ของคนนี้" onClick={() => setEdit({ id: m.id, lms: [...m.activeLmIds] })}>🎯</button>
              {m.id !== user.id && <button className="sm" title="แจ้งลาออก" onClick={() => setBye({ id: m.id, step: 1, pw: '' })}>✈️</button>}</td>}
            <td>{isOnline(s, m.id, new Date()) && <i className="on-dot" title="ออนไลน์อยู่ในเกม" />}<b>{m.gameName}</b>{s.deptHead?.[deptId] === m.id && ' 👔'}<small> Lv{playerLevel(s, m.id).level}</small></td>
            <td title={(m.lmSetBy ? '🔒 หัวหน้ากำหนด · ' : '') + m.activeLmIds.map(id => `${lmDoneNow(s, m.id, id, now) ? '✅' : '⏳'} ${lmById(id)?.code}`).join(' ')}>{m.activeLmIds.map(id => <span key={id}>{lmDoneNow(s, m.id, id, now) ? '✅' : '⏳'}</span>)} {t}/{n}{m.lmSetBy ? ' 🔒' : ''}</td>
            <td>{w.pct}%</td><td>{streakOf(s, m.id, now)}</td>
            <td>{lm ? ATT[s.attendance[lm]?.[m.id] ?? 'absent'] : '—'}</td>
            <td>{last ? d2(last) : 'ยังไม่เคย'}</td></tr>; })}
        </tbody></table></div>
      {bye && (() => { const m = members.find(x => x.id === bye.id); if (!m) return null; const c = Math.floor(coinsOf(s, m.id)); const left = members.length - 1;
        return <div className="form resign">
          {bye.step === 1 ? <>
            <b>✈️ แจ้งลาออก: {m.gameName} ({m.firstName} {m.lastName})</b>
            <small className="muted">สิ่งที่จะเกิดขึ้นทันทีเมื่อยืนยัน<br />• ปิดบัญชี {m.gameName} เข้าเกมไม่ได้อีก<br />• 🪙 {c} เหรียญส่วนตัว โอนเข้ากองทุนทีม {dept.nameTh} ({c} แต้ม)<br />• ทีมนับเป็น {left} คนตั้งแต่ตอนนี้ (% LM, BAD และตัวคูณทีมคิดใหม่ทันที)<br />• ประวัติที่ผ่านมาเก็บไว้ ไม่ลบ · ชื่อขึ้นบอร์ดที่ Thank-you Station</small>
            <div className="lm-act"><button className="ghost" onClick={() => setBye(null)}>ยกเลิก</button><button className="primary" onClick={() => setBye({ ...bye, step: 2 })}>ถัดไป →</button></div>
          </> : <>
            <b>🔒 ยืนยันด้วยรหัสผ่านของคุณ ({user.gameName})</b>
            <small className="muted">ทำย้อนกลับไม่ได้ · ลาออก {m.gameName} · โอน 🪙 {c} เข้าทีม</small>
            <input type="password" autoFocus placeholder="รหัสผ่านที่ใช้เข้าเกมของคุณ" value={bye.pw} onChange={e => setBye({ ...bye, pw: e.target.value })} onKeyDown={e => { if (e.key === 'Enter' && bye.pw) doResign(); }} />
            <div className="lm-act"><button className="ghost" onClick={() => setBye({ ...bye, step: 1, pw: '' })}>ย้อนกลับ</button><button className="primary" disabled={!bye.pw} onClick={doResign}>✅ ยืนยันลาออก</button></div>
          </>}
        </div>; })()}
      {edit && (() => { const m = members.find(x => x.id === edit.id)!; return <div className="form assign">
        <b>🎯 กำหนด LM ของ {m.gameName}</b>
        <small className="muted">พนักงานเลือกไว้: {m.activeLmIds.map(id => lmById(id)?.code).join(', ') || '—'}{m.lmSetBy ? ` · กำหนดล่าสุดโดย ${s.users.find(u => u.id === m.lmSetBy)?.gameName} ${d2(m.lmSetAt!)}` : ''}</small>
        <div className="assign-chips">{lms.map(l => { const on = edit.lms.includes(l.id); return <button key={l.id} className={on ? 'on' : ''} onClick={() => setEdit({ ...edit, lms: on ? edit.lms.filter(x => x !== l.id) : [...edit.lms, l.id] })}>{on ? '✅' : '⬜'} {l.code} {l.titleTh}</button>; })}</div>
        <small className="muted">หลังหัวหน้ากำหนดแล้ว พนักงานจะเปลี่ยนเองไม่ได้</small>
        <div className="lm-act"><button className="ghost" onClick={() => setEdit(null)}>ยกเลิก</button><button className="primary" disabled={!edit.lms.length} onClick={saveAssign}>บันทึก LM ของ {m.gameName}</button></div>
      </div>; })()}
      <small className="muted">แถวเขียว = ทำครบวันนี้ · แดง = ยังไม่ทำเลย · ใช้ปุ่ม 🔔 สะกิด ในหน้าโซนทีมเพื่อเตือนเพื่อน</small>

      <h4>🎯 LM ของแผนก</h4>
      <ul className="members">{lms.map(l => <li key={l.id}><span><span className="tag" style={{ background: dept.color, color: "#0b1230" }}>{l.code}</span> {l.titleTh}{l.kind === 'quantity' ? <small> · กรอกจำนวน ({l.unit})</small> : ''}<small> · {l.frequency === 'daily' ? '📅 รายวัน' : l.frequency === 'weekly' ? '🗓️ รายสัปดาห์' : '⚡ เมื่อมีเหตุการณ์'}</small></span>
        {isHead && <span className="stepper"><button className="sm" onClick={() => setForm({ op: 'edit', lmId: l.id, titleTh: l.titleTh, kind: l.kind, unit: l.unit ?? '', frequency: l.frequency === 'weekly' ? 'weekly' : 'daily', reason: '' })}>✏️</button>
          <button className="sm" disabled={lms.length <= 1} onClick={() => setForm({ op: 'remove', lmId: l.id, titleTh: l.titleTh, kind: l.kind, unit: l.unit ?? '', frequency: l.frequency === 'weekly' ? 'weekly' : 'daily', reason: '' })}>🗑️</button></span>}</li>)}</ul>
      {isHead ? (form ? <div className="form">
        <b>{form.op === 'add' ? '➕ ขอเพิ่ม LM ใหม่' : form.op === 'edit' ? `✏️ ขอปรับ ${lmById(form.lmId!)?.code}` : `🗑️ ขอยกเลิก ${lmById(form.lmId!)?.code}: ${form.titleTh}`}</b>
        {form.op !== 'remove' && <>
          <input placeholder="ชื่อ LM เช่น ตรวจ ASN ก่อนรับสินค้า" value={form.titleTh} onChange={e => setForm({ ...form, titleTh: e.target.value })} />
          <div className="head-row"><select value={form.frequency} onChange={e => setForm({ ...form, frequency: e.target.value as any })} style={{ width: 'auto' }}><option value="daily">📅 รายวัน (ทุกวันทำงาน)</option><option value="weekly">🗓️ รายสัปดาห์ (ก่อนศุกร์ 16:00)</option></select>
            <select value={form.kind} onChange={e => setForm({ ...form, kind: e.target.value as any })} style={{ width: 'auto' }}><option value="check">กดครั้งเดียว (ทำแล้ว)</option><option value="quantity">กรอกจำนวน</option></select>
            {form.kind === 'quantity' && <input placeholder="หน่วย เช่น พาเลท" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} style={{ width: 140 }} />}</div></>}
        <input placeholder="เหตุผลที่ขอเปลี่ยน (Manager ใช้พิจารณา + ขึ้นประกาศ)" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} />
        <small className="muted">% ของทุกคนคิดแบบเดียวกัน: รายวัน = ทุกวันทำงาน จ-ส (อาทิตย์พัก), รายสัปดาห์ = สัปดาห์ละครั้ง · Manager อนุมัติแล้วจะมีผลทันที และขึ้นบอร์ดประกาศให้ทุกคนเห็นจนถึงประชุมศุกร์ถัดไป</small>
        <div className="lm-act"><button className="ghost" onClick={() => setForm(null)}>ยกเลิก</button><button className="primary" onClick={send}>📨 ส่งให้ Manager อนุมัติ</button></div>
      </div> : <button onClick={() => setForm({ op: 'add', titleTh: '', kind: 'check', unit: '', frequency: 'daily', reason: '' })}>➕ ขอเพิ่ม LM ใหม่</button>)
        : <small className="muted">{user.role === 'manager' ? 'อนุมัติคำขอได้ที่ 🛠️ Manager → คำขอเปลี่ยน LM' : 'เฉพาะหัวหน้าแผนกที่ Manager แต่งตั้งขอเปลี่ยน LM ได้'}</small>}

      {s.deptHead?.[deptId] === user.id && <><h4>📢 ลงประกาศ (ชื่อคุณจะแสดงในประกาศ)</h4><NoticeForm user={user} toast={toast} /></>}
      <h4>🗂️ ประวัติการขอเปลี่ยน LM ({reqs.length})</h4>
      <ul className="members">{reqs.map(r => <LmRequestRow key={r.id} r={r} s={s} />)}{!reqs.length && <li className="muted">ยังไม่มีการขอเปลี่ยน</li>}</ul>
    </aside>
  );
}
