import { activeLms, deptById, minLmsFor } from '../game/catalog';
import type { User } from '../game/economy';
import { useGame } from './hooks';

export function LmPicker({ user, value, onChange }: { user: User; value: string[]; onChange: (ids: string[]) => void }) {
  const dept = deptById(user.deptId); const lms = activeLms(user.deptId); const min = minLmsFor(user.deptId, useGame().deptMinLms?.[user.deptId]);
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter(x => x !== id) : [...value, id]);
  return (
    <>
      <p className="muted">แผนก <b style={{ color: dept.color }}>{dept.nameTh}</b> · เลือก<b>อย่างน้อย {min} ข้อ</b> (เลือกแล้ว {value.length}/{lms.length}) · ทำแต่ละข้อได้ 10 คะแนน (รายสัปดาห์ส่งก่อนประชุม 15) และ 🧱10 ให้ทีม คูณตามเลเวลโซน</p>
      <div className="missions">
        {lms.map(l => (
          <button key={l.id} className={'mission ' + (value.includes(l.id) ? 'on' : '')} onClick={() => toggle(l.id)}>
            <span>{value.includes(l.id) ? '☑️' : '⬜'} <b>{l.code}</b> {l.titleTh}</span>
            <span className="tag">{l.frequency === 'daily' ? 'ทุกวัน' : l.frequency === 'weekly' ? 'ทุกสัปดาห์ (ก่อนศุกร์ 16:00)' : 'เมื่อมีเหตุการณ์'}{l.kind === 'quantity' ? ` · กรอกจำนวน (${l.unit})` : ' · กดครั้งเดียว'}</span>
          </button>
        ))}
      </div>
    </>
  );
}
