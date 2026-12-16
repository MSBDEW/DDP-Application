import { useState } from 'react';
import { deptById, DEPARTMENTS, DeptId } from '../game/catalog';
import { deptRankByPct, monthKey, monthPeriod, ranking, specialOf, User , monthStars } from '../game/economy';
import { hidingSpot } from '../game/quiz';
import { bkkDateKey } from '../game/time';
import { fmt, nowIso, uid, useGame, useNow, useStore } from './hooks';
import { LmRequestRow, memberWeek, todayDone } from './HeadPanel';
import { NoticeForm } from './NoticeForm';
import { NumInput } from './NumInput';
import { EngagementPanel } from './EngagementPanel';

/** Which month's award to prepare: last month during the first week, otherwise this month (prepare before the month-end meeting). */
export function awardMonth(now: Date) { const bkk = new Date(now.getTime() + 7 * 3600000); const d = bkk.getUTCDate(); if (d <= 7) { const p = new Date(Date.UTC(bkk.getUTCFullYear(), bkk.getUTCMonth() - 1, 15)); return p.toISOString().slice(0, 7); } return bkk.toISOString().slice(0, 7); }
const TH_MONTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
export const monthTh = (m: string) => `${TH_MONTH[+m.slice(5, 7) - 1]} ${+m.slice(0, 4) % 100}`;

export function ManagerPanel({ user, onClose, onTeam, toast }: { user: User; onClose: () => void; onTeam: (d: DeptId) => void; toast: (t: string, g?: boolean) => void }) {
  const s = useGame(); const store = useStore(); const now = useNow(10000);
  const pending = s.users.filter(u => u.status === 'pending');
  const players = s.users.filter(u => u.status === 'approved' && u.role === 'player');
  const [q, setQ] = useState({ title: '', dept: 'all' as DeptId | 'all', coins: 50, bricks: 30 });
  const [award, setAward] = useState({ quest: '', player: '' });
  const [delId, setDelId] = useState<string | null>(null);
  const [profit, setProfit] = useState(s.profitActual == null ? '' : String(s.profitActual));
  const [wig, setWig] = useState<Record<string, string>>(Object.fromEntries(DEPARTMENTS.map(d => [d.id, s.wigActual[d.id] == null ? '' : String(s.wigActual[d.id])])));
  const att = s.attendance[bkkDateKey(now)] ?? {};
  const [host, setHost] = useState(s.meeting.hostId ?? '');
  const d = (e?: string, ok = 'บันทึกแล้ว') => (e ? toast(e) : toast(ok, true));
  const am = awardMonth(now); const mf = (e: { at: string }) => e.at.slice(0, 7) === am || bkkDateKey(new Date(e.at)).slice(0, 7) === am;
  const star = monthStars(s, am)[0]; const starU = star && s.users.find(u => u.id === star.userId);
  const topP = starU ? { user: starU, points: star.pts, podiums: star.podiums } : (() => { const r = ranking(s, mf)[0]; return r && { ...r, podiums: 0 }; })(); const topR = deptRankByPct(s, now, monthPeriod(am), mf)[0]; const topD = topR && { x: topR.d, avg: topR.avg, pct: topR.pct };
  const done = (s.announcements ?? []).find(a => a.month === am);
  const [nt, setNt] = useState({ title: '', text: '' });
  const [ann, setAnn] = useState({ title: `ประกาศรางวัลประจำเดือน ${monthTh(am)}`, text: '', user: '', ucoins: 100, ubricks: 0, dept: '', dcoins: 20, dbricks: 100 });
  const sp = specialOf(s, now); const [spk, setSpk] = useState<{ kind: 'quiz' | 'hunt'; coins: number; bricks: number }>({ kind: 'hunt', coins: 50, bricks: 20 });
  const lmReqs = (s.lmRequests ?? []).filter(r => r.status === 'pending'); const [lmNote, setLmNote] = useState<Record<string, string>>({});
  const resets = (s.pwResets ?? []).filter(r => r.status === 'pending');
  const others = s.users.filter(u => u.status === 'approved' && u.role !== 'manager').sort((a, b) => a.deptId.localeCompare(b.deptId) || a.gameName.localeCompare(b.gameName));
  const num = (v: string) => { const t = v.replace(/[,\s฿%บาท]/g, ''); return t === '' ? null : Number(t); }; // accepts 20,100,000 or 99.5%
  return (
    <aside className="sheet">
      <div className="sheet-head"><h3>🛠️ Manager</h3><button className="x" onClick={onClose}>✕</button></div>
      <h4>📈 ความสนใจในเกม (ดูคนเดียว)</h4>
      <EngagementPanel s={s} now={now} />
      <h4>รออนุมัติ ({pending.length})</h4>
      <ul className="members">{pending.map(p => <li key={p.id}><span><b>{p.gameName}</b> <small>{p.firstName} {p.lastName} · {p.role === 'observer' ? '👁 ผู้สังเกตการณ์' : deptById(p.deptId).nameTh}</small></span>
        <button className="primary sm" onClick={() => d(store.dispatch({ type: 'approveUser', by: user.id, userId: p.id, day: bkkDateKey(new Date()) }), 'อนุมัติแล้ว')}>อนุมัติ</button></li>)}
        {!pending.length && <li className="muted">ไม่มีคำขอ</li>}</ul>
      <h4>🔑 คำขอตั้งรหัสผ่านใหม่ ({resets.length})</h4>
      <ul className="members">{resets.map(r => { const u = s.users.find(x => x.id === r.userId); return <li key={r.id}><span><b>{u?.gameName}</b> <small>{u?.firstName} {u?.lastName} · {u?.username} · ขอเมื่อ {new Date(r.at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Bangkok' })}</small></span>
        <span><button className="primary sm" onClick={() => d(store.dispatch({ type: 'decidePwReset', by: user.id, reqId: r.id, approve: true, at: nowIso() }), 'ยืนยันแล้ว รหัสใหม่ใช้ได้ทันที')}>ยืนยัน</button> <button className="sm" onClick={() => d(store.dispatch({ type: 'decidePwReset', by: user.id, reqId: r.id, approve: false, at: nowIso() }), 'ปฏิเสธคำขอแล้ว')}>ปฏิเสธ</button></span></li>; })}
        {!resets.length && <li className="muted">ไม่มีคำขอ · ยืนยันเฉพาะเมื่อเจ้าของบัญชีแจ้งเองจริง</li>}</ul>
      <h4>👥 จัดการผู้ใช้ ({others.length})</h4>
      <ul className="members users-mgmt">{others.map(u => <li key={u.id}><span><b>{u.gameName}</b> <small>{u.firstName} {u.lastName} · {u.username}{s.deptHead?.[u.deptId] === u.id ? ' · 👔 หัวหน้า' : ''}</small></span>
        <span>{u.role === 'player' && <select value={u.deptId} onChange={e => d(store.dispatch({ type: 'changeDept', by: user.id, userId: u.id, deptId: e.target.value as DeptId, at: nowIso() }), `ย้าย ${u.gameName} ไป ${deptById(e.target.value as DeptId).nameTh} แล้ว (ได้ LM ครบชุดของแผนกใหม่)`)}>
          {DEPARTMENTS.map(x => <option key={x.id} value={x.id}>{x.nameTh}</option>)}</select>}
          <select value={u.role} onChange={e => d(store.dispatch({ type: 'setUserRole', by: user.id, userId: u.id, role: e.target.value as 'player' | 'observer', at: nowIso() }), 'เปลี่ยนบทบาทแล้ว')}>
            <option value="player">พนักงาน</option><option value="observer">👁 ผู้สังเกตการณ์</option></select>
          {delId === u.id
            ? <><button className="sm danger" onClick={() => { d(store.dispatch({ type: 'removeUser', by: user.id, userId: u.id, at: nowIso(), reason: 'Manager ลบบัญชี' }), `ลบบัญชี ${u.username} แล้ว`); setDelId(null); }}>ยืนยันลบถาวร</button> <button className="sm" onClick={() => setDelId(null)}>ยกเลิก</button></>
            : <button className="sm" title="ลบบัญชีที่สมัครผิด/ซ้ำ" onClick={() => setDelId(u.id)}>🗑️</button>}</span></li>)}
        {!others.length && <li className="muted">ยังไม่มีผู้ใช้</li>}</ul>
      <small className="muted">ย้ายแผนก: ได้ LM ครบชุดของแผนกใหม่ คะแนนเดิมยังอยู่กับตัวคน · ถ้าเป็นหัวหน้าแผนกเดิมจะถูกถอดออก</small>
      <h4>📊 ภาพรวมแผนก + หัวหน้าแผนก</h4>
      <div className="dept-ov">{DEPARTMENTS.map(x => { const mem = players.filter(p => p.deptId === x.id); const full = mem.filter(m => m.activeLmIds.length && todayDone(s, m, now) === m.activeLmIds.length).length;
        const wk = Math.round(mem.reduce((a, m) => a + memberWeek(s, m, now).pct, 0) / Math.max(1, mem.length)); const pr = lmReqs.filter(r => r.deptId === x.id).length;
        return <div key={x.id} className="dov" style={{ borderColor: x.color }}>
          <b style={{ color: x.color }}>{x.nameTh}</b>
          <small>ครบวันนี้ {full}/{mem.length} คน · สัปดาห์ {wk}%{pr ? ` · 📨 ขอเปลี่ยน LM ${pr}` : ''}</small>
          <label>👔 หัวหน้า<select value={s.deptHead?.[x.id] ?? ''} onChange={e => e.target.value && d(store.dispatch({ type: 'setDeptHead', by: user.id, deptId: x.id, userId: e.target.value }), 'แต่งตั้งหัวหน้าแผนกแล้ว')}>
            <option value="">ยังไม่แต่งตั้ง</option>{mem.map(p => <option key={p.id} value={p.id}>{p.gameName}</option>)}</select></label>
          <button className="sm" onClick={() => onTeam(x.id)}>👥 ดูทีม</button>
        </div>; })}</div>
      <small className="muted">หัวหน้าแผนกเท่านั้นที่ขอเพิ่ม/ปรับ/ยกเลิก LM ได้ · Manager อนุมัติด้านล่าง</small>
      <h4>📨 คำขอเปลี่ยน LM ({lmReqs.length})</h4>
      <ul className="members">{lmReqs.map(r => <li key={r.id} className="lmreq-act"><ul className="members"><LmRequestRow r={r} s={s} /></ul>
        <div className="lm-act"><input placeholder="หมายเหตุถึงหัวหน้า (ไม่บังคับ)" value={lmNote[r.id] ?? ''} onChange={e => setLmNote({ ...lmNote, [r.id]: e.target.value })} />
          <button className="ghost sm" onClick={() => d(store.dispatch({ type: 'decideLm', by: user.id, reqId: r.id, approve: false, note: lmNote[r.id], at: nowIso() }), 'ไม่อนุมัติคำขอแล้ว')}>ไม่อนุมัติ</button>
          <button className="primary sm" onClick={() => d(store.dispatch({ type: 'decideLm', by: user.id, reqId: r.id, approve: true, note: lmNote[r.id], at: nowIso() }), '✅ อนุมัติแล้ว · ขึ้นบอร์ดประกาศจนถึงประชุมศุกร์ถัดไป')}>อนุมัติ</button></div></li>)}
        {!lmReqs.length && <li className="muted">ไม่มีคำขอ</li>}</ul>
      <h4>📣 ประกาศรางวัลประจำเดือน {monthTh(am)}</h4>
      {done ? <small className="muted">ประกาศแล้ว: {done.title}</small> : <div className="form">
        <small className="muted">แนะนำจากคะแนนเดือนนี้: 🥇 พนักงานดีเด่น {topP?.points ? (topP.podiums ? `${topP.user.gameName} (ติดท็อป 3 ประจำสัปดาห์ ${topP.podiums} ครั้ง · ${topP.points} แต้ม)` : `${topP.user.gameName} (${fmt(topP.points)} เหรียญ)`) : '—'} · 🏆 ทีม {topD?.x.nameTh} (ทำ LM {topD?.pct ?? 0}% ของเดือน)</small>
        <input value={ann.title} onChange={e => setAnn({ ...ann, title: e.target.value })} placeholder="หัวข้อประกาศ" />
        <textarea rows={3} value={ann.text} onChange={e => setAnn({ ...ann, text: e.target.value })} placeholder="ข้อความจาก Manager เช่น ขอบคุณทุกคน เดือนนี้..." />
        <div className="row3"><select value={ann.user} onChange={e => setAnn({ ...ann, user: e.target.value })}><option value="">คนที่ได้ที่ 1 (ไม่บังคับ)</option>{players.map(p => <option key={p.id} value={p.id}>{p.gameName} · {deptById(p.deptId).nameTh}</option>)}</select>
          <label>🪙<NumInput value={ann.ucoins} onChange={n => setAnn({ ...ann, ucoins: n })} /></label><label>🧱<NumInput value={ann.ubricks} onChange={n => setAnn({ ...ann, ubricks: n })} /></label></div>
        <div className="row3"><select value={ann.dept} onChange={e => setAnn({ ...ann, dept: e.target.value })}><option value="">ทีมยอดเยี่ยม (ไม่บังคับ)</option>{DEPARTMENTS.map(x => <option key={x.id} value={x.id}>{x.nameTh}</option>)}</select>
          <label>🪙/คน<NumInput value={ann.dcoins} onChange={n => setAnn({ ...ann, dcoins: n })} /></label><label>🧱<NumInput value={ann.dbricks} onChange={n => setAnn({ ...ann, dbricks: n })} /></label></div>
        <button className="ghost sm" onClick={() => setAnn({ ...ann, user: topP?.user.id ?? '', dept: topD?.x.id ?? '' })}>ใช้ผู้ชนะที่ระบบแนะนำ</button>
        <button className="primary" onClick={() => d(store.dispatch({ type: 'announce', by: user.id, ann: { id: uid(), month: am, title: ann.title, text: ann.text, at: nowIso(),
          winners: [...(ann.user ? [{ kind: 'user' as const, id: ann.user, coins: ann.ucoins, bricks: ann.ubricks }] : []), ...(ann.dept ? [{ kind: 'dept' as const, id: ann.dept, coins: ann.dcoins, bricks: ann.dbricks }] : [])] } }), 'ประกาศแล้ว ขึ้นป้ายที่ลานประชุม 📣')}>📣 ประกาศ + มอบคะแนนพิเศษ</button>
      </div>}
      <h4>📢 ลงประกาศ (เลือกหมวด + จำนวนวัน)</h4>
      <NoticeForm user={user} toast={toast} />
      <h4>🎯 กิจกรรมพิเศษประจำเดือน {monthTh(monthKey(now))}</h4>
      {sp ? <small className="muted">{sp.kind === 'hunt' ? `🔍 หาตัวละครลับ (คำใบ้: ${hidingSpot(sp.month).hintTh})` : '❓ ตอบคำถาม DDP 5 ข้อ'} · รางวัล 🪙{sp.coins} 🧱{sp.bricks} · ร่วมแล้ว {Object.keys(sp.done).length} คน</small> : <div className="form row3">
        <select value={spk.kind} onChange={e => setSpk({ ...spk, kind: e.target.value as any })}><option value="hunt">🔍 หาตัวละครลับในเมือง</option><option value="quiz">❓ ตอบคำถาม DDP 5 ข้อ</option></select>
        <label>🪙<NumInput value={spk.coins} onChange={n => setSpk({ ...spk, coins: n })} /></label><label>🧱<NumInput value={spk.bricks} onChange={n => setSpk({ ...spk, bricks: n })} /></label>
        <button className="primary" onClick={() => d(store.dispatch({ type: 'startSpecial', by: user.id, month: monthKey(now), kind: spk.kind, coins: spk.coins, bricks: spk.bricks, at: nowIso() }), 'เริ่มกิจกรรมพิเศษแล้ว 🎯')}>เริ่ม</button></div>}
      <h4>🎤 ผู้ดำเนินรายการประจำ (Default)</h4>
      <div className="form row3">
        <select value={host} onChange={e => setHost(e.target.value)}><option value="">เลือกพนักงาน</option>{players.map(p => <option key={p.id} value={p.id}>{p.gameName} · {deptById(p.deptId).nameTh}</option>)}</select>
        <button className="primary" disabled={!host} onClick={() => d(store.dispatch({ type: 'setHost', by: user.id, hostId: host, date: '' }), 'ตั้งผู้ดำเนินรายการประจำแล้ว')}>ตั้ง</button>
      </div>
      <small className="muted">ปัจจุบัน: {s.meeting.hostId ? s.users.find(u => u.id === s.meeting.hostId)?.gameName : 'Manager'} · ใช้ทุกประชุมจนกว่า Manager จะเปลี่ยน</small>
      <h4>สร้าง Quest</h4>
      <div className="form">
        <input placeholder="ชื่อ Quest เช่น ทำ LM ครบ 6 วัน" value={q.title} onChange={e => setQ({ ...q, title: e.target.value })} />
        <div className="row3">
          <select value={q.dept} onChange={e => setQ({ ...q, dept: e.target.value as any })}><option value="all">ทุกแผนก</option>{DEPARTMENTS.map(x => <option key={x.id} value={x.id}>{x.nameTh}</option>)}</select>
          <label>🪙<NumInput value={q.coins} onChange={n => setQ({ ...q, coins: n })} /></label>
          <label>🧱<NumInput value={q.bricks} onChange={n => setQ({ ...q, bricks: n })} /></label>
        </div>
        <button className="primary" disabled={!q.title.trim()} onClick={() => { d(store.dispatch({ type: 'createQuest', by: user.id, quest: { id: uid(), deptId: q.dept, titleTh: q.title.trim(), rewardCoins: q.coins, rewardBricks: q.bricks, at: nowIso() } }), 'สร้าง Quest แล้ว'); setQ({ ...q, title: '' }); }}>สร้าง Quest</button>
      </div>
      <h4>มอบรางวัล Quest</h4>
      <div className="form row3">
        <select value={award.quest} onChange={e => setAward({ ...award, quest: e.target.value })}><option value="">เลือก Quest</option>{s.quests.map(x => <option key={x.id} value={x.id}>{x.titleTh}</option>)}</select>
        <select value={award.player} onChange={e => setAward({ ...award, player: e.target.value })}><option value="">เลือกพนักงาน</option>{players.map(p => <option key={p.id} value={p.id}>{p.gameName} · {deptById(p.deptId).nameTh}</option>)}</select>
        <button className="primary" disabled={!award.quest || !award.player} onClick={() => d(store.dispatch({ type: 'completeQuest', by: user.id, questId: award.quest, userId: award.player, at: nowIso() }), 'มอบรางวัลแล้ว 🏅')}>มอบ</button>
      </div>
      <h4>ผลจริง (กำไร / WIG)</h4>
      <div className="form">
        <label>กำไรสะสม (บาท)<input inputMode="numeric" value={profit} onChange={e => setProfit(e.target.value)} placeholder="ว่าง = รอข้อมูล" /></label>
        {DEPARTMENTS.map(x => <label key={x.id}>{x.nameTh} ({x.wig.unit})<input inputMode="decimal" value={wig[x.id]} onChange={e => setWig({ ...wig, [x.id]: e.target.value })} /></label>)}
        <button className="primary" onClick={() => { const bad = [profit, ...Object.values(wig)].some(v => { const n = num(v); return n !== null && !Number.isFinite(n); }); if (bad) return toast('ใส่ได้เฉพาะตัวเลข เช่น 20,100,000'); d(store.dispatch({ type: 'setActuals', by: user.id, profit: num(profit), wig: Object.fromEntries(DEPARTMENTS.map(x => [x.id, num(wig[x.id])])) as any }), 'บันทึกผลจริงแล้ว เสากำไรอัปเดตทันที'); }}>บันทึกผลจริง</button>
      </div>
      <h4>เช็กชื่อประชุมวันนี้</h4>
      <ul className="members">{players.map(p => <li key={p.id}><span>{p.gameName} <small>{deptById(p.deptId).nameTh}</small></span><span>{att[p.id] === 'early' ? '⭐ ก่อนเวลา' : att[p.id] === 'on_time' ? '✅ ตรงเวลา' : att[p.id] === 'late' ? '🕓 ช้า' : '—'}</span></li>)}</ul>
    </aside>
  );
}
