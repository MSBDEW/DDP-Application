import { useState } from 'react';
import type { DeptId } from '../game/catalog';
import { CASE_MIN, caseTextError, REWARD, User } from '../game/economy';
import { casesOf, shiftWeek, weekDays, weekMonday } from '../game/scoreboard';
import { bkkDateKey } from '../game/time';
import { bkkTime, openCaseDetail, thDay } from './CaseDetail';
const shiftDay = (k: string, n: number) => { const d = new Date(k + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
import { nowIso, uid, useGame, useNow, useStore } from './hooks';

/** v0.31 (Dew 20 Dec 2026): work cases kept per person per week. Anyone in the team adds as many cases as they have,
 *  each with a required fix (minimum length); the form clears after saving for the next one. Everyone can browse any past week. */
export function CaseLog({ user, deptId, canAdd, toast }: { user: User; deptId: DeptId; canAdd: boolean; toast: (t: string, g?: boolean) => void }) {
  const s = useGame(); const store = useStore(); const now = useNow(30000); const today = bkkDateKey(now);
  const [week, setWeek] = useState(weekMonday(now)); const days = weekDays(week);
  const [form, setForm] = useState<{ id?: string; day: string; note: string; fix: string } | null>(null);
  const [del, setDel] = useState('');
  // Sunday is the rest day and not on the board, so a new case defaults to Saturday then
  const workday = new Date(today + 'T00:00:00Z').getUTCDay() === 0 ? shiftDay(today, -1) : today;
  const rows = days.flatMap(d => casesOf(s, deptId, d));
  const total = rows.reduce((t, c) => t + (c.legacyN ?? 1), 0);
  const people = [...new Set(rows.map(c => c.userId))].map(id => ({ id, name: s.users.find(u => u.id === id)?.gameName ?? 'ไม่ทราบชื่อ', cases: rows.filter(c => c.userId === id) }));
  const canEdit = (userId: string) => userId === user.id || user.role === 'manager' || s.deptHead?.[deptId] === user.id;
  const err = form ? caseTextError(form.note, form.fix) : '';
  const len = (t: string) => [...t.trim()].length;
  const save = () => {
    if (!form || err) return;
    const e = form.id ? store.dispatch({ type: 'editCase', id: form.id, by: user.id, note: form.note, fix: form.fix, at: nowIso() })
      : store.dispatch({ type: 'addCase', id: uid(), by: user.id, deptId, day: form.day, note: form.note, fix: form.fix, at: nowIso() });
    if (e) return toast(e);
    toast(form.id ? 'แก้ไขเคสแล้ว' : `📌 บันทึกเคสแล้ว ขอบคุณที่กล้าบอก!${user.role === 'player' ? ` +${REWARD.caseReport}🪙 (ครั้งแรกของวันนั้น)` : ''} · เพิ่มเคสถัดไปได้เลย`, true);
    if (!form.id && weekMonday(form.day) !== week) setWeek(weekMonday(form.day));
    setForm(form.id ? null : { day: form.day, note: '', fix: '' });
  };
  const remove = (id: string) => { const e = store.dispatch({ type: 'removeCase', id, by: user.id, at: nowIso() }); e ? toast(e) : toast('ลบเคสแล้ว', true); setDel(''); };
  return <>
    <h4>📌 เคสงานรายสัปดาห์ (นับเป็น BAD บนจอเวที)</h4>
    <div className="gb-ctl"><button className="sm" onClick={() => setWeek(shiftWeek(week, -1))}>◀</button>
      <b>{thDay(days[0])} – {thDay(days[5])}</b>
      <button className="sm" disabled={week >= weekMonday(now)} onClick={() => setWeek(shiftWeek(week, 1))}>▶</button>
      <small className="muted">{total} เคส · {people.length} คน</small>
      {!!total && <button className="sm ghost" onClick={() => openCaseDetail({ deptId, days: days.filter(d => d <= today) })}>ดูแบบรายวัน</button>}</div>
    <ul className="members">{people.map(p => <li key={p.id} style={{ display: 'block' }}>
      <b>{p.name}</b> <small className="muted">· {p.cases.reduce((t, c) => t + (c.legacyN ?? 1), 0)} เคส</small>
      {p.cases.map(c => <div key={c.id} className="case-card">
        <div className="case-meta"><small><b>{thDay(c.day)}</b> · {bkkTime(c.at)} น.{c.legacyN ? ` · บันทึกแบบเดิม ${c.legacyN} เคส` : ''}</small>
          {!c.legacyN && canEdit(c.userId) && <span className="case-act">
            <button className="sm ghost" onClick={() => setForm({ id: c.id, day: c.day, note: c.note, fix: c.fix })}>แก้</button>
            {del === c.id ? <button className="sm" onClick={() => remove(c.id)}>ยืนยันลบ</button> : <button className="sm ghost" onClick={() => setDel(c.id)}>ลบ</button>}</span>}</div>
        <p>{c.note}</p><p className="fix">💡 {c.fix || <span className="muted">(ไม่ได้ระบุแนวทางแก้)</span>}</p>
      </div>)}</li>)}
      {!people.length && <li className="muted">สัปดาห์นี้ไม่มีเคสงาน 👍</li>}</ul>
    {canAdd && (form ? <div className="form">
      {form.id ? <b>✏️ แก้ไขเคส · {thDay(form.day)}</b> : <label>วันที่เกิดเคส <input type="date" value={form.day} max={workday} onChange={e => setForm({ ...form, day: e.target.value })} style={{ width: 'auto' }} /></label>}
      <label><span>รายละเอียดเคส <b className="req">*</b></span>
        <textarea rows={2} placeholder="เช่น Order ซ้ำใน SOA 2 รายการ" value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></label>
      <div className={`case-count ${len(form.note) >= CASE_MIN.note ? 'ok' : ''}`}>{len(form.note)}/{CASE_MIN.note}+</div>
      <label><span>💡 แนวทางการแก้ไข <b className="req">* ต้องกรอกทุกครั้ง</b></span>
        <textarea rows={2} placeholder="เช่น เช็ก Plan Shipment ก่อน Runwave ทุกรอบ" value={form.fix} onChange={e => setForm({ ...form, fix: e.target.value })} /></label>
      <div className={`case-count ${len(form.fix) >= CASE_MIN.fix ? 'ok' : ''}`}>{len(form.fix)}/{CASE_MIN.fix}+</div>
      {err && <small className="req">{err}</small>}
      <small className="muted">1 เคส = 1 รายการ มีหลายเคสก็บันทึกเพิ่มได้ · บอกเคสพร้อมแนวทางแก้ รับ +{REWARD.caseReport}🪙 · ไม่มีการลงโทษคนบันทึก</small>
      <div className="lm-act"><button className="ghost" onClick={() => setForm(null)}>ปิด</button><button className="primary" disabled={!!err} onClick={save}>{form.id ? 'บันทึกการแก้ไข' : 'บันทึกเคส'}</button></div>
    </div> : <button onClick={() => setForm({ day: workday, note: '', fix: '' })}>📌 เพิ่มเคสงาน</button>)}
  </>;
}
