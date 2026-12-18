import { engagement, GameState } from '../game/economy';
import { EVENT_GAP_DAYS, eventReminder, lastEventAt } from '../game/eventReminder';

/** v0.27: replaces "สร้าง Quest" / "มอบรางวัล Quest". The Manager is reminded to create an event, then designs it with อีวี่ in chat. */
export function EventReminderCard({ s, now, title, setTitle, onDone }: { s: GameState; now: Date; title: string; setTitle: (t: string) => void; onDone: () => void }) {
  const e = engagement(s, now, 14); const r = eventReminder(s, now, e); const last = lastEventAt(s);
  const lastTxt = last ? new Date(last).toLocaleDateString('th-TH', { dateStyle: 'medium', timeZone: 'Asia/Bangkok' }) : 'ยังไม่เคยมี';
  return <div className={'evr' + (r.due ? ' due' : '')}>
    <b>{r.due ? '🎉 ถึงเวลาสร้างกิจกรรมใหม่แล้ว' : '🗓️ กิจกรรม'}</b>
    {r.due && <small>{r.reason === 'gap' ? `ไม่มีกิจกรรมใหม่มา ${r.daysSince} วัน` : 'ความสนใจในเกมลดลง (ดูกราฟด้านล่าง)'} · คุยกับอีวี่เพื่อช่วยกันออกแบบกิจกรรมเป็นเคสๆ ไป</small>}
    <small className="muted">กิจกรรมล่าสุด: {lastTxt} · ระบบเตือนเมื่อไม่มีกิจกรรมใหม่ {EVENT_GAP_DAYS} วัน หรือความสนใจลดลง</small>
    <div className="form row3">
      <input placeholder="ชื่อกิจกรรมที่ปล่อย (ไม่บังคับ)" value={title} onChange={ev => setTitle(ev.target.value)} />
      <button className="primary" onClick={onDone}>✅ สร้างกิจกรรมแล้ว</button>
    </div>
  </div>;
}
