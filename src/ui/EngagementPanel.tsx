import { DEPARTMENTS } from '../game/catalog';
import { activeOn, engagement, GameState } from '../game/economy';
import { bkkDateKey } from '../game/time';

const dm = (d: string) => `${+d.slice(8, 10)}/${+d.slice(5, 7)}`;

/** Manager-only dashboard: % of staff active in the game per day, with a nudge to launch an activity when it drops. */
export function EngagementPanel({ s, now }: { s: GameState; now: Date }) {
  const e = engagement(s, now, 14); const today = bkkDateKey(now);
  const drop = e.prev7 > 0 && e.avg7 <= e.prev7 - 10;
  const low = e.avg7 < 60;
  const peak = e.days.reduce((b, d, i) => (d.pct > e.days[b].pct ? i : b), 0);
  return <div className="eng">
    <div className="eng-kpis">
      <div><b>{e.today.pct}%</b><small>เข้าเกมวันนี้ ({e.today.active}/{e.today.total} คน)</small></div>
      <div><b>{e.avg7}%</b><small>เฉลี่ย 7 วัน {e.prev7 ? <span className={e.avg7 >= e.prev7 ? 'up' : 'down'}>{e.avg7 >= e.prev7 ? '▲' : '▼'} {Math.abs(e.avg7 - e.prev7)} จุด</span> : ''}</small></div>
      <div><b>{e.today.total ? Math.round((e.today.lmAll / e.today.total) * 100) : 0}%</b><small>ทำ LM รายวันครบวันนี้</small></div>
      <div><b>{e.today.total ? Math.round((e.today.play15 / e.today.total) * 100) : 0}%</b><small>อยู่ในเกมครบ 15 นาที</small></div>
    </div>
    {(drop || low) && <div className="eng-alert">⚠️ {drop ? `ความสนใจลดลง ${e.prev7 - e.avg7} จุดจากสัปดาห์ก่อน` : 'เฉลี่ย 7 วันต่ำกว่า 60%'} · ถึงเวลาปล่อยกิจกรรมแล้ว (คุยกับอีวี่เพื่อออกแบบ)</div>}
    <div className="eng-chart" role="img" aria-label="เปอร์เซ็นต์คนเข้าเกมรายวัน 14 วันล่าสุด">
      {e.days.map((d, i) => <div key={d.day} className={'eng-col' + (d.day === today ? ' today' : '')} title={`${dm(d.day)}: ${d.pct}% (${d.active}/${d.total} คน)`}>
        <span className="eng-val">{d.day === today || i === peak ? `${d.pct}%` : ''}</span>
        <i style={{ height: `${Math.max(2, d.pct)}%` }} /><small>{dm(d.day)}</small></div>)}
    </div>
    <div className="eng-dept">{DEPARTMENTS.map(x => { const mem = e.staff.filter(u => u.deptId === x.id); const a = mem.filter(u => activeOn(s, u.id, today)).length;
      return <div key={x.id}><span style={{ color: x.color }}>●</span> {x.nameTh}<b>{mem.length ? Math.round((a / mem.length) * 100) : 0}%</b><small>{a}/{mem.length}</small></div>; })}</div>
    <small className="muted">นับว่า "เข้าเกม" เมื่อเปิดเกมหรือบันทึก LM ในวันนั้น · ไม่รวม Manager และผู้สังเกตการณ์</small>
  </div>;
}
