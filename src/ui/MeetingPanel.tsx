import { useEffect, useState } from 'react';
import { DEPARTMENTS, deptById, DeptId, FIREWORKS_COST, PROFIT_TARGET } from '../game/catalog';
import { bricksOf, canHost, deptAvgPoints, deptScore, ranking, User, userById, weekFilter } from '../game/economy';
import { bkkDateKey, isoWeekKey } from '../game/time';
import { shiftWeek, weekDays, weekMonday } from '../game/scoreboard';
import { fmt, nowIso, uid, useGame, useNow, useStore } from './hooks';

const EMOJIS = ['👏', '📣', '🔥', '❤️', '🎉', '💪'];
const TABS = ['ป้ายแผนก', 'สรุป LM', 'คะแนน', 'ปัญหา', 'Quest', 'แท่นรางวัล', 'Commit'] as const;
const ST: Record<string, string> = { early: '⭐ ก่อนเวลา', on_time: '✅ ตรงเวลา', late: '🕓 เข้าช้า', shift: '🏭 เข้ากะ (นับเข้าประชุม)' };

export function MeetingPanel({ user, onLeave, toast }: { user: User; onLeave: () => void; toast: (t: string, g?: boolean) => void }) {
  const s = useGame(); const store = useStore(); const now = useNow(1000);
  const [tab, setTab] = useState<(typeof TABS)[number]>('ป้ายแผนก');
  const [text, setText] = useState('');
  const [hidden, setHidden] = useState(false);
  const [draftOrder, setDraftOrder] = useState<DeptId[]>([]);
  const [pick, setPick] = useState<Record<string, string>>({}); const isMgr = user.role === 'manager';
  useEffect(() => { const h = () => setHidden(x => !x); window.addEventListener('ddp:empty-click', h); return () => window.removeEventListener('ddp:empty-click', h); }, []);
  const att = s.attendance[bkkDateKey(now)] ?? {};
  const bkk = new Date(now.getTime() + 7 * 3600000);
  const clock = `${String(bkk.getUTCHours()).padStart(2, '0')}:${String(bkk.getUTCMinutes()).padStart(2, '0')}`;
  const elapsed = Math.max(0, (bkk.getUTCHours() * 60 + bkk.getUTCMinutes()) - 16 * 60);
  const host = canHost(s, user.id); const hostUser = s.meeting.hostId ? userById(s, s.meeting.hostId) : undefined;
  const run = (e: string | undefined, ok?: string) => (e ? toast(e) : ok && toast(ok, true));
  const emoji = (e: string) => run(store.dispatch({ type: 'emoji', userId: user.id, emoji: e, at: nowIso(), id: uid() }));
  const fire = () => run(store.dispatch({ type: 'buyFireworks', userId: user.id, at: nowIso(), id: uid() }), '🎆 พลุของทีมขึ้นฟ้าแล้ว!');
  const thisWeek = isoWeekKey(now); const lastWeek = isoWeekKey(new Date(now.getTime() - 7 * 86400000));
  const commit = () => { const e = store.dispatch({ type: 'commit', userId: user.id, text, at: nowIso(), id: uid() }); e ? toast(e) : (setText(''), toast('บันทึกคำมั่นแล้ว', true)); };
  const cur = s.meeting.current >= 0 ? deptById(s.meeting.order[s.meeting.current]) : undefined;
  const wf = weekFilter(now);
  const scrWeek = s.meeting.screenWeek || weekMonday(now); const scrDays = weekDays(scrWeek);
  const setScr = (week?: string, view?: string) => run(store.dispatch({ type: 'setScreen', by: user.id, week, view: view as any }));

  return (
    <>
      <div className="meet-top">
        <span>🎤 ประชุม WIG · {clock} {elapsed > 0 && <b className={elapsed > 15 ? 'warn' : ''}>⏱ {elapsed}/15 นาที</b>}</span>
        <span>👥 {s.inMeeting.length} คน · {ST[att[user.id]] ?? ''}</span>
        <button className="ghost sm" onClick={onLeave}>ออก</button>
      </div>
      {cur && <div className="spot-banner" style={{ borderColor: cur.color }}>กำลังนำเสนอ <b style={{ color: cur.color }}>{cur.nameTh}</b> ({s.meeting.current + 1}/4)</div>}
      {hidden ? <button className="meet-show" onClick={() => setHidden(false)}>📊 แสดงสรุปการประชุม</button> : <aside className="meet-panel">
        <div className="tabs scroll">{TABS.map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
        <div className="meet-body">
          {tab === 'ป้ายแผนก' && <>
            <small className="muted">ผู้ดำเนินการประชุม: <b>{hostUser ? hostUser.gameName : 'Manager'}</b>{host ? ' (คุณควบคุมป้ายได้)' : ''}</small>
            {host && <>
              <div className="order-row">{(draftOrder.length ? draftOrder : s.meeting.order).map((id, i) => <span key={id} className="pill" style={{ borderColor: deptById(id).color }}>{i + 1}. {deptById(id).nameTh}</span>)}</div>
              <small className="muted">แตะแผนกตามลำดับที่จะนำเสนอ</small>
              <div className="order-row">{DEPARTMENTS.map(d => <button key={d.id} disabled={draftOrder.includes(d.id)} style={{ borderColor: d.color }} onClick={() => { const n = [...draftOrder, d.id]; setDraftOrder(n); if (n.length === 4) { run(store.dispatch({ type: 'setMeetingOrder', by: user.id, order: n }), 'ตั้งลำดับแล้ว'); setDraftOrder([]); } }}>{d.nameTh}</button>)}</div>
              <div className="lm-act"><button onClick={() => run(store.dispatch({ type: 'showDept', by: user.id, index: s.meeting.current - 1 }))}>◀ ก่อนหน้า</button><button className="primary" onClick={() => run(store.dispatch({ type: 'showDept', by: user.id, index: s.meeting.current + 1 }))}>ขึ้นป้ายแผนกถัดไป ▶</button></div>
              <div className="screen-ctl">
                <b>📺 จอหน้าเวที</b>
                <div className="lm-act"><button onClick={() => setScr(shiftWeek(scrWeek, -1))}>◀</button><span>{scrDays[0].slice(5).split('-').reverse().join('/')} – {scrDays[4].slice(5).split('-').reverse().join('/')}</span><button disabled={scrWeek >= weekMonday(now)} onClick={() => setScr(shiftWeek(scrWeek, 1))}>▶</button><button className="ghost sm" onClick={() => setScr('')}>สัปดาห์นี้</button></div>
                <select value={s.meeting.screenView ?? ''} onChange={e => setScr(undefined, e.target.value)}>
                  <option value="">อัตโนมัติ (ตามแผนกที่นำเสนอ)</option><option value="overview">ภาพรวมทุกแผนก</option>
                  {DEPARTMENTS.map(d => <option key={d.id} value={d.id}>รายคน · {d.nameTh}</option>)}
                </select>
              </div>
              <button className="ghost" onClick={() => run(store.dispatch({ type: 'closeWeek', by: user.id, at: nowIso() }), '🏆 แจกคะแนนพิเศษประจำสัปดาห์แล้ว')}>🏆 ปิดสัปดาห์ แจกคะแนนพิเศษที่ 1</button>
            </>}
            {cur ? (() => { const sc = deptScore(s, cur.id, now); const avg = deptAvgPoints(s, cur.id, wf); const top = ranking(s, wf, cur.id).slice(0, 3); const iss = s.issues.filter(i => i.deptId === cur.id && i.status !== 'resolved'); return (
              <div className="spot" style={{ borderColor: cur.color }}>
                <h4 style={{ color: cur.color }}>{cur.nameTh}</h4>
                <div className="kpis"><div><small>LM</small><b>{sc.pct}%</b><small>{sc.done}/{sc.expected}</small></div><div><small>เฉลี่ย/คน</small><b>{avg.avg}</b><small>{avg.members} คน</small></div><div><small>WIG</small><b>{s.wigActual[cur.id] ?? '—'}</b><small>{cur.wig.from}→{cur.wig.to} {cur.wig.unit}</small></div></div>
                <small>🏆 {top.map(t => `${t.user.gameName} ${t.points}`).join(' · ') || '—'}</small>
                {iss.length > 0 && <small className="warn">⚠️ ปัญหาที่ต้องนำเสนอ {iss.length} เรื่อง (ดูแท็บปัญหา)</small>}
              </div>); })() : <small className="muted">ยังไม่ได้ขึ้นป้ายแผนก</small>}
          </>}
          {tab === 'สรุป LM' && [...DEPARTMENTS].sort((a, b) => deptScore(s, b.id, now).pct - deptScore(s, a.id, now).pct).map(d => { const sc = deptScore(s, d.id, now); return (
            <div key={d.id} className="bar-row"><span style={{ color: d.color }}>{d.nameTh}</span>
              <div className="bar"><i style={{ width: sc.pct + '%', background: d.color }} /></div><b>{sc.pct}%</b><small>{sc.done}/{sc.expected}</small></div>); })}
          {tab === 'คะแนน' && DEPARTMENTS.map(d => (
            <div key={d.id} className="rank-block"><h5 style={{ color: d.color }}>{d.nameTh} · LM {deptScore(s, d.id, now).pct}% · เฉลี่ย {deptAvgPoints(s, d.id, wf).avg}/คน</h5>
              <ol>{ranking(s, wf, d.id).slice(0, 5).map(r => <li key={r.user.id}><span>{r.user.gameName}</span><b>{r.points}</b></li>)}</ol></div>))}
          {tab === 'ปัญหา' && <>
            {s.issues.filter(i => i.status !== 'resolved').map(i => (
              <div key={i.id} className="quest"><div><b>⚠️ {i.title}</b><small>{deptById(i.deptId).nameTh} · โดย {userById(s, i.userId)?.gameName} · {i.status === 'presented' ? 'นำเสนอแล้ว' : 'รอนำเสนอ'}</small></div>
                {i.detail && <small>รายละเอียด: {i.detail}</small>}<small>💡 แนวทางแก้: {i.fix}</small>
                {host && <div className="lm-act"><button className="sm" onClick={() => run(store.dispatch({ type: 'setIssueStatus', by: user.id, issueId: i.id, status: 'presented' }))}>นำเสนอแล้ว</button><button className="sm primary" onClick={() => run(store.dispatch({ type: 'setIssueStatus', by: user.id, issueId: i.id, status: 'resolved' }), 'ปิดปัญหาแล้ว')}>แก้ไขแล้ว</button></div>}
              </div>))}
            {!s.issues.some(i => i.status !== 'resolved') && <small className="muted">ไม่มีปัญหาค้าง 🎉</small>}
          </>}
          {tab === 'Quest' && s.quests.map(q => (
            <div key={q.id} className="quest"><div><b>📜 {q.titleTh}</b><small>{q.deptId === 'all' ? 'ทุกแผนก' : deptById(q.deptId).nameTh} · รางวัล 🪙{q.rewardCoins} 🧱{q.rewardBricks}</small></div>
              <small>{q.completedBy.length ? '🏅 ' + q.completedBy.map(id => userById(s, id)?.gameName).join(', ') : 'ยังไม่มีผู้สำเร็จ'}</small>
              {isMgr && <div className="lm-act">
                <select value={pick[q.id] ?? ''} onChange={e => setPick({ ...pick, [q.id]: e.target.value })}>
                  <option value="">เลือกผู้รับรางวัล</option>
                  {s.users.filter(u => u.status === 'approved' && u.role === 'player' && (q.deptId === 'all' || u.deptId === q.deptId) && !q.completedBy.includes(u.id))
                    .sort((a, b) => Number(s.inMeeting.includes(b.id)) - Number(s.inMeeting.includes(a.id)))
                    .map(u => <option key={u.id} value={u.id}>{s.inMeeting.includes(u.id) ? '🎤 ' : ''}{u.gameName} · {deptById(u.deptId).nameTh}</option>)}
                </select>
                <button className="primary" disabled={!pick[q.id]} onClick={() => { run(store.dispatch({ type: 'completeQuest', by: user.id, questId: q.id, userId: pick[q.id], at: nowIso() }), `🏅 มอบรางวัลบนเวทีแล้ว!`); setPick({ ...pick, [q.id]: '' }); }}>🏅 มอบบนเวที</button>
              </div>}</div>))}
          {tab === 'แท่นรางวัล' && <div className="podiums">{DEPARTMENTS.map(d => { const top = ranking(s, wf, d.id)[0]; return (
            <div key={d.id} className="podium-card" style={{ borderColor: d.color }}><small>ที่ 1 สัปดาห์ · {d.nameTh}</small><b>🏆 {top?.points ? top.user.gameName : '—'}</b><small>{top?.points ?? 0} คะแนน</small></div>); })}</div>}
          {tab === 'Commit' && <>
            <h5>สัปดาห์ที่แล้วคุณตั้งใจว่า</h5>
            <ul className="members">{s.commitments.filter(c => c.userId === user.id && c.weekKey === lastWeek).map(c => <li key={c.id}>{c.text}</li>)}
              {!s.commitments.some(c => c.userId === user.id && c.weekKey === lastWeek) && <li className="muted">ยังไม่มีคำมั่นจากสัปดาห์ที่แล้ว</li>}</ul>
            <h5>สัปดาห์นี้จะทำอะไรเพื่อ WIG (1–2 ข้อ)</h5>
            <ul className="members">{s.commitments.filter(c => c.userId === user.id && c.weekKey === thisWeek).map(c => <li key={c.id}>✍️ {c.text}</li>)}</ul>
            <div className="lm-act"><input value={text} onChange={e => setText(e.target.value)} placeholder="เช่น ตรวจ RN ให้ครบก่อน 10 โมงทุกวัน" /><button className="primary" onClick={commit}>บันทึก</button></div>
          </>}
          <small className="muted">กำไรจริง {s.profitActual == null ? 'รอข้อมูลผลกำไรจริง' : `${fmt(+(s.profitActual / 1e6).toFixed(1))} / ${PROFIT_TARGET / 1e6} ล้าน`}</small>
        </div>
      </aside>}
      <div className="react-bar">
        {EMOJIS.map(e => <button key={e} onClick={() => emoji(e)}>{e}</button>)}
        <button className="fw" onClick={fire} disabled={bricksOf(s, user.deptId) < FIREWORKS_COST}>🎆<small>🧱{FIREWORKS_COST}</small></button>
      </div>
    </>
  );
}
