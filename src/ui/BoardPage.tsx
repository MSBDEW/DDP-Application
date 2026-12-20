import { bkkDateKey } from '../game/time';
import { RoundTable } from './MeetingPanel';
import { monthStars } from '../game/economy';
import { useEffect, useRef, useState } from 'react';
import { allDeptSummary, monthLabel, personSummary, rangeOf, seasonMonths } from '../game/summary';
import { shiftWeek, weekDays, weekMonday } from '../game/scoreboard';
import { drawScoreboard, scoreboardHit, ScreenView } from '../three/StageBoard';
import { openCaseDetail } from './CaseDetail';
import type { DeptId } from '../game/catalog';
import { activeLms, DEPARTMENTS, deptById, lmById } from '../game/catalog';
import { deptAvgPoints, deptDailyStrip, deptLmPct, deptScore, monthPeriod, weekPeriod, levelMult, ranking, streakOf, weekFilter, weeklyStreakOf, playerLevel, teamLevel } from '../game/economy';
import { isoWeekKey } from '../game/time';
import { fmt, useGame, useNow } from './hooks';

/** Full-screen scoreboard opened from the city billboard. */
type Tab = 'overview' | 'top3' | 'goodbad' | 'summary' | 'players';
const TAB_TH: Record<Tab, string> = { overview: 'ภาพรวม 4 แผนก', top3: '🏆 ท็อป 3 ประจำสัปดาห์', goodbad: '👍👎 Good/Bad', summary: '📅 สรุปรายเดือน', players: 'ตารางคะแนนรายบุคคล' };

/** Stage scoreboard as a full-screen picture (same drawing as the 3D screen), with its own week/view pickers. */
function GoodBadView() {
  const s = useGame(); const now = useNow(30000); const ref = useRef<HTMLCanvasElement>(null);
  const [week, setWeek] = useState(weekMonday(now)); const [view, setView] = useState<ScreenView>('overview'); const d = weekDays(week);
  useEffect(() => { const c = ref.current?.getContext('2d'); if (c) drawScoreboard(c, s, now, { week, view }); }, [s, week, view, now.getTime() >> 16]);
  return <div className="gb-wrap">
    <div className="gb-ctl"><button onClick={() => setWeek(shiftWeek(week, -1))}>◀</button><b>{d[0].slice(8)}/{d[0].slice(5, 7)} – {d[4].slice(8)}/{d[4].slice(5, 7)}</b>
      <button disabled={week >= weekMonday(now)} onClick={() => setWeek(shiftWeek(week, 1))}>▶</button>
      <select value={view} onChange={e => setView(e.target.value as ScreenView)}><option value="overview">ภาพรวมทุกแผนก</option>{DEPARTMENTS.map(x => <option key={x.id} value={x.id}>รายคน · {x.nameTh}</option>)}</select></div>
    <canvas ref={ref} width={1280} height={720} className="gb-canvas" style={{ cursor: 'pointer' }} onClick={e => {
      const r = e.currentTarget.getBoundingClientRect(); const hit = scoreboardHit(s, now, { week, view }, ((e.clientX - r.left) / r.width) * 1280, ((e.clientY - r.top) / r.height) * 720);
      if (hit) openCaseDetail(hit); }} />
    <p className="hint">👍 GOOD รายคน = ทำ LM รายวันครบ · แผนก GOOD = ไม่มีใครพลาด LM และไม่มีเคสงาน · 🔴 ตัวเลขแดง = จำนวนเคสงาน · 👆 แตะวงวันหรือตัวเลขเคสงาน เพื่อดูรายละเอียดเคสและแนวทางแก้</p>
  </div>;
}

const Bar = ({ pct, label }: { pct: number; label: string }) => <div className="kbar" title={label}><i style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /><span>{label}</span></div>;

/** Month (or whole season) summary: meetings attended + LM done per department and per person. */
function SummaryView() {
  const s = useGame(); const now = useNow(30000); const [key, setKey] = useState(now.toISOString().slice(0, 7) < '2026-12' ? 'season' : new Date(now.getTime() + 7 * 3600000).toISOString().slice(0, 7));
  const r = rangeOf(key, now); const today = new Date(now.getTime() + 7 * 3600000).toISOString().slice(0, 7);
  const depts = allDeptSummary(s, r, now); const [dept, setDept] = useState<DeptId | 'all'>('all');
  const people = s.users.filter(u => u.status === 'approved' && u.role === 'player' && (dept === 'all' || u.deptId === dept)).map(u => ({ u, p: personSummary(s, u.id, r, now) }))
    .sort((a, b) => b.p.attPct + b.p.lmPct - (a.p.attPct + a.p.lmPct) || a.u.gameName.localeCompare(b.u.gameName));
  return <div className="sum-wrap">
    <div className="gb-ctl"><span>ช่วงข้อมูล</span><select value={key} onChange={e => setKey(e.target.value)}><option value="season">ตลอดกิจกรรม (ธ.ค. 69 – ก.ย. 70)</option>{seasonMonths().filter(m => m <= today).map(m => <option key={m} value={m}>{monthLabel(m)}</option>)}</select>
      <small className="muted">นับถึงวันนี้ · {r.label}</small></div>
    <div className="sum-grid">{depts.map(d => <section key={d.dept.id} className="sum-card" style={{ borderColor: d.dept.color }}>
      <h4><i className="chip" style={{ background: d.dept.color }} /> {d.dept.nameTh} <small className="muted">{d.members} คน</small></h4>
      <div className="sum-kpi"><small>👥 เข้าประชุม</small><Bar pct={d.attPct} label={`${d.attPct}%${d.shift ? ` (เข้ากะ ${d.shift})` : ''}`} /></div>
      <div className="sum-kpi"><small>✅ ทำ LM</small><Bar pct={d.lmPct} label={`${d.lmPct}%`} /></div>
      <div className="sum-kpi"><small>👍/👎 วัน</small><b>👍 {d.good} · 👎 {d.bad}</b><small className="muted">GOOD {d.goodPct}%{d.cases ? ` · เคสงาน ${d.cases}` : ''}</small></div>
      <div className="sum-kpi"><small>🎯 WIG</small>{d.wig ? <><Bar pct={d.wig.pct} label={`${d.wig.pct}% สู่เป้า`} /><small className="muted">ล่าสุด {d.wig.actual} ({d.dept.wig.from}→{d.dept.wig.to} {d.dept.wig.unit}){d.wig.reached ? ' ✔ ถึงเป้า' : ''}</small></> : <small className="muted">รอข้อมูล</small>}</div>
    </section>)}</div>
    <div className="gb-ctl"><b>รายคน</b><select value={dept} onChange={e => setDept(e.target.value as any)}><option value="all">ทุกแผนก</option>{DEPARTMENTS.map(x => <option key={x.id} value={x.id}>{x.nameTh}</option>)}</select></div>
    <div className="scroll"><table className="players">
      <thead><tr><th>ชื่อ</th><th>แผนก</th><th className="num">🎤 เข้าประชุม</th><th>%</th><th className="num">✅ LM</th><th>%</th><th className="num">👍</th><th className="num">👎</th></tr></thead>
      <tbody>{people.map(({ u, p }) => { const d = deptById(u.deptId); return <tr key={u.id}><td><b>{u.gameName}</b></td><td><i className="chip" style={{ background: d.color }} /> {d.nameTh}</td>
        <td className="num">{p.attended}/{p.fridays}{p.shift ? ` 🏭${p.shift}` : ''}</td><td><Bar pct={p.attPct} label={`${p.attPct}%`} /></td>
        <td className="num">{p.lmDone}/{p.lmExp}</td><td><Bar pct={p.lmPct} label={`${p.lmPct}%`} /></td><td className="num">{p.good}</td><td className="num">{p.bad}</td></tr>; })}</tbody>
    </table></div>
    <p className="hint">🏭 = เข้ากะ (หัวหน้าแจ้ง นับว่าเข้าประชุม) · LM รวมรายวันและรายสัปดาห์ (รายสัปดาห์นับครบกำหนดทุกศุกร์)</p>
  </div>;
}

export function BoardPage({ onClose, initialTab, me = '' }: { onClose: () => void; initialTab?: Tab; me?: string }) {
  const s = useGame(); const now = useNow(5000);
  const [tab, setTab] = useState<Tab>(initialTab ?? 'overview');
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const month = now.toISOString().slice(0, 7);
  const filter = period === 'week' ? weekFilter(now) : (e: { at: string }) => new Date(Date.parse(e.at) + 7 * 3600000).toISOString().slice(0, 7) === month;
  const per = period === 'week' ? weekPeriod(isoWeekKey(now)) : monthPeriod(new Date(now.getTime() + 7 * 3600000).toISOString().slice(0, 7));
  // departments are ranked by LM completion % — team size and number of LMs never decide the rank
  const depts = DEPARTMENTS.map(d => ({ d, sc: deptScore(s, d.id, now), pp: deptLmPct(s, d.id, now, per), avg: deptAvgPoints(s, d.id, filter), strip: deptDailyStrip(s, d.id, now, 10) }))
    .sort((a, b) => b.pp.pct - a.pp.pct || b.avg.avg - a.avg.avg);
  const players = ranking(s, filter);
  const attendCount = (id: string) => Object.values(s.attendance).filter(day => day[id]).length;
  const openIssues = (d: string) => s.issues.filter(i => i.deptId === d && i.status !== 'resolved').length;
  return (
    <div className="board">
      <header>
        <h2>📊 บอร์ด HAVI Solution DDP City</h2>
        <div className="tabs scroll">{(Object.keys(TAB_TH) as Tab[]).map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{TAB_TH[t]}</button>)}</div>
        {(tab === 'overview' || tab === 'players') && <div className="tabs small"><button className={period === 'week' ? 'on' : ''} onClick={() => setPeriod('week')}>สัปดาห์นี้ ({isoWeekKey(now)})</button><button className={period === 'month' ? 'on' : ''} onClick={() => setPeriod('month')}>เดือนนี้</button></div>}
        <button className="x" onClick={onClose} aria-label="ปิด">✕</button>
      </header>
      {tab === 'top3' ? <Top3View me={me} /> : tab === 'goodbad' ? <GoodBadView /> : tab === 'summary' ? <SummaryView /> : tab === 'overview' ? (
        <div className="dept-grid">
          {depts.map(({ d, pp, avg, strip }, rank) => (
            <section key={d.id} className="dept-card" style={{ borderColor: d.color }}>
              <div className="dc-head"><span className="rank">#{rank + 1}</span><b style={{ color: d.color }}>{d.nameTh}</b><small>⭐ ทีม Lv{teamLevel(s, d.id, now).level} · LM ×{levelMult(s, d.id, now)}{openIssues(d.id) ? ` · ⚠️ ${openIssues(d.id)} ปัญหา` : ''}</small></div>
              <div className="dc-kpis">
                <div><small>🏁 LM {period === 'week' ? 'สัปดาห์นี้' : 'เดือนนี้'} (ใช้จัดอันดับ)</small><b>{pp.pct}%</b><small>{pp.done}/{pp.exp} ครั้ง</small></div>
                <div><small>คะแนนเฉลี่ย/คน</small><b>{fmt(avg.avg)}</b><small>{avg.members} คน</small></div>
                <div><small>WIG ล่าสุด</small><b>{s.wigActual[d.id] ?? '—'}</b><small>{d.wig.from}→{d.wig.to} {d.wig.unit}</small></div>
              </div>
              <small className="muted">ความต่อเนื่อง 10 วันทำงานล่าสุด</small>
              <div className="strip">{strip.map(x => <i key={x.date} title={`${x.date}: ${x.pct ?? '-'}%`} style={{ background: x.pct == null ? '#1e293b' : `color-mix(in srgb, ${d.color} ${Math.max(12, x.pct)}%, #0b1230)` }}>{x.pct == null ? '' : x.pct}</i>)}</div>
              <table className="lm-table"><tbody>
                {activeLms(d.id).map(l => {
                  const takers = s.users.filter(u => u.status === 'approved' && u.activeLmIds.includes(l.id));
                  const doneWeek = s.logs.filter(x => x.lmId === l.id && isoWeekKey(new Date(x.at)) === isoWeekKey(now)).length;
                  return <tr key={l.id}><td><b>{l.code}</b> {l.titleTh}</td><td className="num">{takers.length ? `${takers.length} คน` : <span className="warn">ไม่มีคนเลือก</span>}</td><td className="num">{doneWeek} ครั้ง</td></tr>;
                })}
              </tbody></table>
            </section>
          ))}
        </div>
      ) : (
        <div className="scroll"><table className="players">
          <thead><tr><th>#</th><th>ชื่อในเกม</th><th className="num">Lv</th><th>แผนก</th><th className="num">คะแนน</th><th className="num">🔥 รายวัน</th><th className="num">📅 รายสัปดาห์</th><th className="num">🎤 ประชุม</th><th>LM</th></tr></thead>
          <tbody>{players.map((r, i) => { const d = deptById(r.user.deptId); return (
            <tr key={r.user.id}><td>{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td><td><b>{r.user.gameName}</b></td><td className="num">{playerLevel(s, r.user.id).level}</td><td style={{ color: d.color }}>{d.nameTh}</td><td className="num"><b>{fmt(r.points)}</b></td>
              <td className="num">{streakOf(s, r.user.id, now)} วัน</td><td className="num">{weeklyStreakOf(s, r.user.id, now)} สัปดาห์</td><td className="num">{attendCount(r.user.id)} ครั้ง</td>
              <td><small>{r.user.activeLmIds.map(id => lmById(id)?.code).join(', ')}</small></td></tr>); })}</tbody>
        </table></div>
      )}
      <p className="hint">คะแนนแผนกใช้ค่าเฉลี่ยต่อคน เพื่อให้แผนกที่มีคนน้อยแข่งได้ยุติธรรม · ข้อมูลตัวอย่าง</p>
    </div>
  );
}

/** v0.20: live round ranking + past weekly podiums + employee of the month (most top-3 places). */
function Top3View({ me }: { me: string }) {
  const s = useGame(); const now = useNow(10000);
  const month = bkkDateKey(now).slice(0, 7); const stars = monthStars(s, month);
  const name = (id: string) => s.users.find(u => u.id === id)?.gameName ?? '?';
  const rounds = [...(s.rounds ?? [])].reverse().slice(0, 6);
  return <div className="top3">
    <h3>🏆 อันดับรอบนี้ (ประกาศตอนประชุม · รีเซ็ตเมื่อปิดประชุม)</h3>
    <RoundTable now={now} me={me} limit={15} />
    <h3>⭐ ลุ้นพนักงานดีเด่นประจำเดือน {month}</h3>
    <small className="muted">นับจากอันดับประจำสัปดาห์ในเดือนนี้: ที่ 1 = 3 แต้ม · ที่ 2 = 2 · ที่ 3 = 1 (แต้มเท่ากัน ดูจำนวนครั้งที่ได้ที่ 1)</small>
    <ol>{stars.slice(0, 5).map(x => <li key={x.userId}><b>{name(x.userId)}</b> · {x.pts} แต้ม · ติดท็อป 3 {x.podiums} ครั้ง · ที่ 1 {x.firsts} ครั้ง</li>)}{!stars.length && <li className="muted">ยังไม่มีการปิดประชุมในเดือนนี้</li>}</ol>
    <h3>📜 ผลประจำสัปดาห์ที่ผ่านมา</h3>
    <ul>{rounds.map(r => <li key={r.id}>{bkkDateKey(new Date(r.closedAt))}: {r.top.map((t, i) => `${['🥇', '🥈', '🥉'][i]} ${name(t.userId)} (${t.total})`).join(' · ') || '—'}</li>)}{!rounds.length && <li className="muted">ยังไม่มี</li>}</ul>
  </div>;
}
