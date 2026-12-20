import { useEffect, useState } from 'react';
import { deptById, DeptId } from '../game/catalog';
import { caseDetail } from '../game/scoreboard';
import { bkkDateKey } from '../game/time';
import { useGame, useNow } from './hooks';

/** v0.31 (Dew 20 Dec 2026): tap a scoreboard stamp inside the board's Good/Bad tab (the stage screen only opens the board) to see that team's
 *  work cases with their fixes, and who missed daily LMs. A small side window so the meeting board stays visible. */
export type CaseDetailReq = { deptId: DeptId; days: string[] };
export const openCaseDetail = (req: CaseDetailReq) => window.dispatchEvent(new CustomEvent('ddp:case-detail', { detail: req }));

const TH_MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const TH_DAY = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
export const thDay = (k: string) => `${TH_DAY[new Date(k + 'T00:00:00Z').getUTCDay()]} ${Number(k.slice(8))} ${TH_MON[Number(k.slice(5, 7)) - 1]}`;
export const bkkTime = (iso: string) => new Date(Date.parse(iso) + 7 * 3600000).toISOString().slice(11, 16);
const STAMP: Record<string, string> = { good: '👍 GOOD', bad: '👎 BAD', pending: '⏳ วันนี้', none: '—', future: '' };

export function CaseDetailHost() {
  const [req, setReq] = useState<CaseDetailReq | null>(null);
  useEffect(() => { const h = (e: Event) => setReq((e as CustomEvent).detail); window.addEventListener('ddp:case-detail', h); return () => window.removeEventListener('ddp:case-detail', h); }, []);
  return req ? <CaseDetail req={req} onClose={() => setReq(null)} /> : null;
}

function CaseDetail({ req, onClose }: { req: CaseDetailReq; onClose: () => void }) {
  const s = useGame(); const now = useNow(30000); const dept = deptById(req.deptId);
  const rows = caseDetail(s, req.deptId, req.days, bkkDateKey(now));
  const name = (id: string) => s.users.find(u => u.id === id)?.gameName ?? 'ไม่ทราบชื่อ';
  const total = rows.reduce((t, r) => t + r.cases.reduce((a, c) => a + (c.legacyN ?? 1), 0), 0);
  const span = req.days.length === 1 ? thDay(req.days[0]) : `${thDay(req.days[0])} – ${thDay(req.days[req.days.length - 1])}`;
  return <div className="case-pop" role="dialog" aria-label="รายละเอียดเคสงาน">
    <header style={{ borderColor: dept.color }}>
      <div><b style={{ color: dept.color }}>📌 {dept.nameTh}</b><small className="muted"> · {span} · เคสงาน {total}</small></div>
      <button className="case-x ghost" onClick={onClose} aria-label="ปิด">✕</button>
    </header>
    <div className="case-body">
      {!rows.length && <p className="muted">ยังไม่ถึงวันนี้</p>}
      {rows.map(r => <section key={r.day} className="case-day">
        {rows.length > 1 || req.days.length > 1 ? <h5>{thDay(r.day)} <small className={r.stamp === 'bad' ? 'bad' : 'muted'}>{STAMP[r.stamp]}</small></h5> : <h5><small className={r.stamp === 'bad' ? 'bad' : 'muted'}>{STAMP[r.stamp]}</small></h5>}
        {r.cases.map((c, i) => <div key={c.id} className="case-card">
          <div className="case-meta"><b>#{i + 1} {name(c.userId)}</b><small className="muted">{bkkTime(c.at)} น.{c.legacyN ? ` · บันทึกแบบเดิม ${c.legacyN} เคส` : ''}</small></div>
          <p>{c.note}</p>
          <p className="fix">💡 {c.fix || <span className="muted">(ไม่ได้ระบุแนวทางแก้)</span>}</p>
        </div>)}
        {!!r.missed.length && <p className="case-missed">⚠️ พลาด LM รายวัน ({r.missed.length}): {r.missed.map(u => u.gameName).join(', ')}</p>}
        {!r.cases.length && !r.missed.length && <p className="muted">{r.stamp === 'good' ? 'ไม่มีเคส ไม่มีใครพลาด LM 👍' : 'ไม่มีเคสงาน'}</p>}
      </section>)}
    </div>
  </div>;
}
