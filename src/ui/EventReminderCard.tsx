import { engagement, GameState } from '../game/economy';
import { EVENT_GAP_DAYS, eventReminder, lastEventAt } from '../game/eventReminder';

/** v0.26.5: replaces "สร้าง Quest" / "มอบรางวัล Quest". The Manager is reminded to create an event, designs it with อีวี่ in chat,
 *  อีวี่ codes it and it shows on the board under 🎯 กิจกรรมพิเศษ from its start to its end day. */
export function EventReminderCard({ s, now }: { s: GameState; now: Date }) {
  const r = eventReminder(s, now, engagement(s, now, 14)); const last = lastEventAt(s, now);
  const lastTxt = last ? new Date(last).toLocaleDateString('th-TH', { dateStyle: 'medium', timeZone: 'Asia/Bangkok' }) : 'ยังไม่เคยมี';
  return <div className={'evr' + (r.due ? ' due' : '')}>
    <b>{r.due ? '🎉 ถึงเวลาสร้างกิจกรรมใหม่แล้ว' : '🗓️ กิจกรรมส่งเสริมการเล่น'}</b>
    {r.due && <small>{r.reason === 'gap' ? `ไม่มีกิจกรรมมา ${r.daysSince} วัน (เกิน 2 เดือน)` : 'คนเข้าเกมลดลงอย่างมีนัยสำคัญ (ดูกราฟด้านล่าง)'} · คุยกับอีวี่เพื่อช่วยกันออกแบบกิจกรรมเป็นเคสๆ ไป</small>}
    <small className="muted">กิจกรรมล่าสุด: {lastTxt} · กิจกรรมพิเศษสร้างโดยอีวี่เท่านั้น ขึ้นบอร์ดหมวด 🎯 พร้อมกติกา วันเริ่ม–วันจบ · ระบบเตือนเมื่อไม่มีกิจกรรม {EVENT_GAP_DAYS} วัน หรือคนเข้าเกมลดลง ≥10 จุด / ต่ำกว่า 60%</small>
  </div>;
}
